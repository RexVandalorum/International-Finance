import { describe, expect, it } from 'vitest';
import { newRailGame } from '../../sim/rail/railGame';
import { NEW_YORK } from '../../sim/rail/plungerCharacter';
import type { Speculator } from '../../sim/rail/speculators';
import { nyCentral1853 } from '../../sim/rail/scenarios/nyCentral1853';
import { baronFaces, NAMED_PLUNGERS, plungerFaces, STRANGERS } from './plungerFaces';
import { HISTORICAL_PHOTOS } from './photos';

const man = (id: number, extra: Partial<Speculator> = {}): Speculator => ({ id, name: `Stranger ${id}`, style: 'value', cash: 1, start: 1, positions: [], face: 0, ...extra });

describe('the plungers\' photographs', () => {
  it('never use a file the barons\' gallery holds, under any name', () => {
    const barons = new Set(Object.values(HISTORICAL_PHOTOS));
    const mine = [...STRANGERS, ...Object.values(NAMED_PLUNGERS)];
    expect(STRANGERS.length).toBeGreaterThan(0);
    for (const src of mine) expect(barons.has(src)).toBe(false);
    expect(new Set(mine).size).toBe(mine.length);
    // And a man of history's own photograph is named by his key.
    const keys = new Set(NEW_YORK.map((f) => f.key));
    for (const k of Object.keys(NAMED_PLUNGERS)) expect(keys.has(k), k).toBe(true);
  });

  it('give no two plungers one face, and none a face a baron or you wear', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const list = Array.from({ length: Math.min(STRANGERS.length, 7) }, (_, k) => man(k + 1));
    const faces = plungerFaces(g, list);
    const worn = [...faces.values()].filter(Boolean);
    expect(worn.length).toBe(list.length);
    expect(new Set(worn).size).toBe(worn.length);
    // Wear one of the strangers yourself, and no plunger may.
    const yours = faces.get(1)!;
    g.player = { ...g.player!, baron: undefined, portrait: { ...g.player!.portrait!, photo: { src: yours, zoom: 1, x: 0, y: 0 } } };
    expect(baronFaces(g).has(yours)).toBe(true);
    expect([...plungerFaces(g, list).values()]).not.toContain(yours);
  });

  it('keep an old hand\'s face when a newcomer arrives', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const old = man(5, { face: 2 });
    const before = plungerFaces(g, [old]).get(5);
    const after = plungerFaces(g, [old, man(9, { face: 2 })]);
    expect(after.get(5)).toBe(before);
    expect(after.get(9)).not.toBe(before);
  });

  it('give a man of history his own photograph, or a stranger\'s when none survives', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const little = man(1, { name: 'Jacob Little', note: 'x' });
    const morse = man(2, { name: 'Anthony W. Morse', note: 'x' });
    const faces = plungerFaces(g, [little, morse]);
    expect(faces.get(1)).toBe(NAMED_PLUNGERS['jacob-little']);
    expect(STRANGERS).toContain(faces.get(2));
  });
});
