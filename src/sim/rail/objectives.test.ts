import { describe, expect, it } from 'vitest';
import { newRailGame, RAIL_SCENARIOS, worldOf, type RailNews } from './railGame';
import { hasWrittenObjectives, objectivesOf, progressOf } from './objectives';
import { movesOf, rivalBooks } from './rivalMoves';

const TRUNK = 'trunk-lines-1865';

describe('rival objectives', () => {
  it('writes down the Trunk Line barons and measures each from 0 to 1', () => {
    const g = newRailGame(TRUNK, 1);
    expect(hasWrittenObjectives(TRUNK)).toBe(true);
    for (const b of worldOf(g).scenario.barons) {
      const all = progressOf(g, b);
      expect(all.length).toBeGreaterThan(0);
      for (const p of all) {
        expect(p.value).toBeGreaterThanOrEqual(0);
        expect(p.value).toBeLessThanOrEqual(1);
        expect(p.detail).not.toMatch(/[;:]/);
      }
    }
  });

  it('counts the miles Vanderbilt already runs toward Chicago', () => {
    const g = newRailGame(TRUNK, 1);
    const v = worldOf(g).scenario.barons.find((b) => b.id === 'vanderbilt')!;
    const through = progressOf(g, v)[0]!;
    expect(through.objective.kind).toBe('through');
    expect(through.value).toBeGreaterThan(0);
    expect(through.value).toBeLessThan(1);
    // Handing him every road finishes it.
    for (const c of Object.values(g.companies)) c.controller = 'vanderbilt';
    expect(progressOf(g, v)[0]!.value).toBe(1);
  });

  it('reads objectives off the aims on every other map', () => {
    for (const s of RAIL_SCENARIOS) {
      const g = newRailGame(s.id, 1);
      for (const b of worldOf(g).scenario.barons.slice(0, 4)) {
        expect(objectivesOf(g, b).length).toBeGreaterThan(0);
        for (const p of progressOf(g, b)) expect(Number.isFinite(p.value)).toBe(true);
      }
    }
  });
});

describe('rival record', () => {
  it('keeps his moves, newest first, and leaves out routine bond buying', () => {
    const g = newRailGame(TRUNK, 1);
    const v = worldOf(g).scenario.barons.find((b) => b.id === 'vanderbilt')!;
    const item = (text: string, extra: Partial<RailNews> = {}): RailNews => ({ kind: 'rivals', text, ...extra });
    g.archive = [
      { year: 1865, month: 3, items: [item('The Harlem and the Hudson River form a pool.', { kind: 'pool', barons: ['vanderbilt'] })] },
      { year: 1865, month: 2, items: [item('Cornelius Vanderbilt is buying NY Central shares.')] },
    ];
    g.news = [item('Cornelius Vanderbilt takes $30,000 of the Erie bonds Drexel & Co. was offering, at 90.', { kind: 'finance', barons: [] })];
    const moves = movesOf(g, v);
    expect(moves.map((m) => m.month)).toEqual([3, 2]);
    expect(moves.some((m) => m.text.includes('bonds'))).toBe(false);
  });

  it('splits his fortune under the same heads as yours', () => {
    const g = newRailGame(TRUNK, 1);
    const v = worldOf(g).scenario.barons.find((b) => b.id === 'vanderbilt')!;
    const books = rivalBooks(g, v);
    expect(books.cash + books.shares + books.bonds + books.firms).toBeCloseTo(books.worth, -1);
    expect(books.cash).toBeGreaterThan(0);
  });
});
