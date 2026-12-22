import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from '../../sim/rail/railGame';
import { parseSave, SAVE_FORMAT, stringifySave } from '../../sim/rail/saveGame';
import { AUTO_KEY, BACKUP_KEY, clearOldSaves, loadAutoSave, loadSlots, previousAutosave, RECOVERY_KEY, SLOTS_KEY, storeSlots, writeAutoSave } from './saveStorage';

const fresh = () => newRailGame('trunk-lines-1865', 3);
const storage = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
};

describe('browser save recovery', () => {
  it('saves in the current key and rotates the backup at month boundaries only', () => {
    const s = storage(), g = fresh();
    expect(writeAutoSave(g, s)).toBeUndefined();
    const traded = railStep(g, { type: 'buy', railroad: 'hudson-river', shares: 10 });
    expect(writeAutoSave(traded, s)).toBeUndefined();
    expect(s.getItem(BACKUP_KEY)).toBeNull();
    const advanced = railStep(traded, { type: 'endTurn' });
    expect(writeAutoSave(advanced, s)).toBeUndefined();
    expect(previousAutosave(s).state).toEqual(JSON.parse(JSON.stringify(traded)));
    expect(parseSave(s.getItem(AUTO_KEY)!)).toEqual(JSON.parse(JSON.stringify(advanced)));
    s.setItem(AUTO_KEY, '{damaged');
    const recovered = loadAutoSave(s);
    expect(recovered.state).toEqual(JSON.parse(JSON.stringify(traded)));
    expect(recovered.notice).toContain('Recovered the previous autosave');
    expect(s.getItem(AUTO_KEY)).toBe('{damaged');
    expect(writeAutoSave(recovered.state!, s)).toBeUndefined();
    expect(s.getItem(RECOVERY_KEY)).toBe('{damaged');
  });

  it('clears what older versions left behind and nothing else', () => {
    const data = new Map([[AUTO_KEY, 'now'], [SLOTS_KEY, 'now'], ['international-finance:rail:drawer', 'x'],
      ['international-finance:rail:v6', 'old'], ['international-finance:rail:saves', 'old'], ['international-finance:rail:save:v3', 'old'], ['international-finance:rail:backup:v6', 'old']]);
    clearOldSaves({ removeItem: (k) => { data.delete(k); } });
    expect([...data.keys()]).toEqual([AUTO_KEY, SLOTS_KEY, 'international-finance:rail:drawer']);
  });

  it('preserves a newer-version save rather than reverting to the backup or overwriting it', () => {
    const s = storage(), g = fresh();
    const future = JSON.stringify({ format: SAVE_FORMAT, version: 99, state: g });
    s.setItem(AUTO_KEY, future);
    s.setItem(BACKUP_KEY, stringifySave(g));
    expect(loadAutoSave(s).state).toBeNull();
    expect(loadAutoSave(s).notice).toContain('newer version');
    expect(writeAutoSave(g, s)).toContain('Autosaving is paused');
    expect(s.getItem(AUTO_KEY)).toBe(future);
  });

  it('reports storage errors without replacing a corrupt autosave when quarantine fails', () => {
    const s = storage();
    s.setItem(AUTO_KEY, '{broken');
    const full = { getItem: s.getItem, setItem: () => { throw new Error('quota'); } };
    expect(loadAutoSave(full).state).toBeNull();
    expect(writeAutoSave(fresh(), full)).toContain('Autosaving is paused');
    expect(s.getItem(AUTO_KEY)).toBe('{broken');
  });

  it('writes and reads slots, and damaged slots are not silently removed', () => {
    const s = storage(), g = fresh();
    const saved = { name: 'Campaign', savedAt: '2026-12-18T00:00:00.000Z', year: g.year, month: g.month, worth: 1234, state: g };
    expect(storeSlots([saved], s)).toBeUndefined();
    expect(loadSlots(s).saves[0]!.state).toEqual(g);
    const good = s.getItem(SLOTS_KEY)!;
    expect(JSON.parse(good)[0].state.version).toBe(7);
    s.setItem(SLOTS_KEY, JSON.stringify([...JSON.parse(good), { name: 'bad', state: null }]));
    const damaged = s.getItem(SLOTS_KEY);
    expect(loadSlots(s).saves).toHaveLength(1);
    expect(loadSlots(s).notice).toContain('save list is locked');
    expect(storeSlots([], s)).toContain('save list is locked');
    expect(s.getItem(SLOTS_KEY)).toBe(damaged);
  });
});
