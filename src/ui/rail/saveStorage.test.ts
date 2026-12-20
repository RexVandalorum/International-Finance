import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from '../../sim/rail/railGame';
import { parseSave, SAVE_FORMAT, stringifySave } from '../../sim/rail/saveGame';
import { AUTO_KEY, V2_AUTO_KEY, V3_AUTO_KEY, V4_AUTO_KEY, V5_AUTO_KEY, V6_AUTO_KEY, BACKUP_KEY, LEGACY_AUTO_KEY, LEGACY_SLOTS_KEY, loadAutoSave, loadSlots, previousAutosave, RECOVERY_KEY, SLOTS_KEY, storeSlots, writeAutoSave } from './saveStorage';

const fresh = () => newRailGame('trunk-lines-1865', 3);
const storage = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
};

describe('browser save recovery', () => {
  it('keeps the legacy save, saves in the versioned key, and rotates the backup at month boundaries only', () => {
    const s = storage(), g = fresh();
    const raw = JSON.stringify(g);
    s.setItem(LEGACY_AUTO_KEY, raw);
    expect(loadAutoSave(s).state).toEqual(g);
    expect(writeAutoSave(g, s)).toBeUndefined();
    expect(s.getItem(LEGACY_AUTO_KEY)).toBe(raw);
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

  it('reads v2 autosaves without overwriting their storage key', () => {
    const s = storage(), g = fresh();
    const old = JSON.stringify({ format: SAVE_FORMAT, version: 2, state: g });
    s.setItem(V2_AUTO_KEY, old);
    const migrated = loadAutoSave(s).state!;
    expect(migrated.clock.events).toBe('legacy');
    expect(writeAutoSave(migrated, s)).toBeUndefined();
    expect(s.getItem(V2_AUTO_KEY)).toBe(old);
    expect(parseSave(s.getItem(AUTO_KEY)!).clock.events).toBe('legacy');
  });

  it('reads v3 autosaves without overwriting their storage key', () => {
    const s = storage(), g = fresh();
    const old = JSON.stringify({ format: SAVE_FORMAT, version: 3, state: g });
    s.setItem(V3_AUTO_KEY, old);
    const migrated = loadAutoSave(s).state!;
    expect(writeAutoSave(migrated, s)).toBeUndefined();
    expect(s.getItem(V3_AUTO_KEY)).toBe(old);
    expect(parseSave(s.getItem(AUTO_KEY)!).clock.day).toBe(1);
  });

  it('reads v4 autosaves without overwriting their storage key', () => {
    const s = storage(), g = fresh();
    const old = JSON.stringify({ format: SAVE_FORMAT, version: 4, state: g });
    s.setItem(V4_AUTO_KEY, old);
    const migrated = loadAutoSave(s).state!;
    expect(writeAutoSave(migrated, s)).toBeUndefined();
    expect(s.getItem(V4_AUTO_KEY)).toBe(old);
    expect(parseSave(s.getItem(AUTO_KEY)!).clock.day).toBe(1);
  });

  it('reads v5 autosaves without overwriting their storage key', () => {
    const s = storage(), g = fresh();
    const old = JSON.stringify({ format: SAVE_FORMAT, version: 5, state: g });
    s.setItem(V5_AUTO_KEY, old);
    const migrated = loadAutoSave(s).state!;
    expect(writeAutoSave(migrated, s)).toBeUndefined();
    expect(s.getItem(V5_AUTO_KEY)).toBe(old);
    expect(parseSave(s.getItem(AUTO_KEY)!).clock.day).toBe(1);
  });

  it('reads v6 autosaves without backfilling a close or overwriting their key', () => {
    const s = storage(), g = fresh();
    const old = JSON.stringify({ format: SAVE_FORMAT, version: 6, state: g });
    s.setItem(V6_AUTO_KEY, old);
    const migrated = loadAutoSave(s).state!;
    expect(migrated.monthClose).toBeUndefined();
    expect(writeAutoSave(migrated, s)).toBeUndefined();
    expect(s.getItem(V6_AUTO_KEY)).toBe(old);
    expect(parseSave(s.getItem(AUTO_KEY)!).clock.day).toBe(1);
  });

  it('preserves a newer-version save rather than reverting to the backup or overwriting it', () => {
    const s = storage(), g = fresh();
    const future = JSON.stringify({ format: SAVE_FORMAT, version: 99, state: g });
    s.setItem(AUTO_KEY, future);
    s.setItem(BACKUP_KEY, stringifySave(g));
    expect(loadAutoSave(s).state).toBeNull();
    expect(loadAutoSave(s).notice).toContain('unsupported version');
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

  it('loads valid legacy slots and writes versioned slots separately; damaged slots are not silently removed', () => {
    const s = storage(), g = fresh();
    const saved = { name: 'Campaign', savedAt: '2026-12-18T00:00:00.000Z', year: g.year, month: g.month, worth: 1234, state: g };
    const raw = JSON.stringify([saved]);
    s.setItem(LEGACY_SLOTS_KEY, raw);
    expect(loadSlots(s).saves[0]!.state).toEqual(g);
    expect(storeSlots([saved], s)).toBeUndefined();
    expect(s.getItem(LEGACY_SLOTS_KEY)).toBe(raw);
    const good = s.getItem(SLOTS_KEY)!;
    expect(JSON.parse(good)[0].state.version).toBe(7);
    s.setItem(SLOTS_KEY, JSON.stringify([...JSON.parse(good), { name: 'bad', state: null }]));
    const damaged = s.getItem(SLOTS_KEY);
    expect(loadSlots(s).saves).toHaveLength(1);
    expect(loadSlots(s).notice).toContain('read-only');
    expect(storeSlots([], s)).toContain('read-only');
    expect(s.getItem(SLOTS_KEY)).toBe(damaged);
  });
});
