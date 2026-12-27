import { describe, expect, it } from 'vitest';
import { newRailGame } from '../../sim/rail/railGame';
import type { Speculator } from '../../sim/rail/speculators';
import { nyCentral1853 } from '../../sim/rail/scenarios/nyCentral1853';
import { baronFaces, plungerFaces, PLUNGER_SITTERS } from './plungerFaces';

const man = (id: number, extra: Partial<Speculator> = {}): Speculator => ({ id, name: `Stranger ${id}`, style: 'value', cash: 1, start: 1, positions: [], face: 0, ...extra });

describe('the plungers\' painted faces', () => {
  it('give no two plungers one face, and none a face you wear', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const list = Array.from({ length: 7 }, (_, k) => man(k + 1));
    const faces = plungerFaces(g, list);
    const worn = [...faces.values()].map((p) => p?.sitter).filter(Boolean);
    expect(worn.length).toBe(list.length);
    expect(new Set(worn).size).toBe(worn.length);
    for (const s of worn) expect(PLUNGER_SITTERS).toContain(s);
    // Wear one of their faces yourself, and no plunger may.
    const yours = faces.get(1)!;
    g.player = { ...g.player!, baron: undefined, portrait: { ...g.player!.portrait!, painted: yours } };
    expect(baronFaces(g).has(yours.sitter)).toBe(true);
    expect([...plungerFaces(g, list).values()].map((p) => p?.sitter)).not.toContain(yours.sitter);
  });

  it('keep an old hand\'s face when a newcomer arrives', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const old = man(5, { face: 2 });
    const before = plungerFaces(g, [old]).get(5);
    const after = plungerFaces(g, [old, man(9, { face: 2 })]);
    expect(after.get(5)).toEqual(before);
    expect(after.get(9)?.sitter).not.toBe(before?.sitter);
  });

  it('give men of history painted faces too, and show initials once the faces run out', () => {
    const g = newRailGame(nyCentral1853.id, 3);
    const little = man(1, { name: 'Jacob Little', note: 'x' });
    expect(plungerFaces(g, [little]).get(1)?.sitter).toBeDefined();
    const crowd = Array.from({ length: PLUNGER_SITTERS.length + 3 }, (_, k) => man(k + 1, { face: k }));
    expect([...plungerFaces(g, crowd).values()].some((p) => !p)).toBe(true);
  });
});
