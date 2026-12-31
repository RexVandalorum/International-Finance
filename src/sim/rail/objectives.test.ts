import { describe, expect, it } from 'vitest';
import { getRailScenario, newRailGame, RAIL_SCENARIOS, worldOf, type RailNews } from './railGame';
import { parseSave, stringifySave } from './saveGame';
import { FOUNDINGS } from './indiana';
import { GATEWAY_HISTORY } from './gateway';
import { madeAimsMonth } from './madeAims';
import { objectivesOf, progressOf, progressOn } from './objectives';
import { NEXT, WRITTEN } from './objectivesBook';
import { BRITISH_FOUNDINGS } from './scenarios/britishCalendar';
import { GERMAN_FOUNDINGS } from './scenarios/germanCalendar';
import { JAPANESE_CALENDAR } from './scenarios/japaneseCalendar';
import { movesOf, rivalBooks } from './rivalMoves';

const TRUNK = 'trunk-lines-1865';

describe('rival objectives', () => {
  it('writes down the Trunk Line barons and measures each from 0 to 1', () => {
    const g = newRailGame(TRUNK, 1);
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

  it('knows what every man of history is after, by roads and towns that are on his map', () => {
    const coming = [FOUNDINGS, GATEWAY_HISTORY.foundings, BRITISH_FOUNDINGS, GERMAN_FOUNDINGS, JAPANESE_CALENDAR.foundings].flatMap((all) => all.map((f) => f.id));
    for (const s of RAIL_SCENARIOS) {
      const g = newRailGame(s.id, 1);
      const men = worldOf(g).scenario.barons.filter((b) => !b.firm);
      const towns = new Set(s.cities.map((c) => c.id));
      const roads = new Set([...s.railroads.map((r) => r.id), ...coming]);
      const ids = new Set(men.map((b) => b.id));
      for (const book of [WRITTEN, NEXT]) for (const id of Object.keys(book[s.id] ?? {})) expect(ids.has(id), `${s.id} ${id}`).toBe(true);
      for (const b of men) {
        const at = `${s.id} ${b.id}`;
        expect(WRITTEN[s.id]?.[b.id], at).toBeDefined();
        const all = [...WRITTEN[s.id]![b.id]!, ...(NEXT[s.id]?.[b.id] ?? [])];
        expect(new Set(all.map((o) => o.label)).size, at).toBe(all.length);
        for (const o of all) {
          expect(`${o.label} ${o.why ?? ''}`, at).not.toMatch(/[;:\u2014]/);
          for (const r of o.roads ?? []) expect(roads.has(r), `${at} ${r}`).toBe(true);
          for (const c of [o.from, o.to]) if (c) expect(towns.has(c), `${at} ${c}`).toBe(true);
          if (o.kind === 'build') expect(b.aims?.plans?.length, `${at} has plans to build`).toBeGreaterThan(0);
          if (o.kind === 'roads' || o.kind === 'keep') expect(o.why, at).toMatch(/\.$/);
          if (o.kind === 'fortune') expect(o.target!, at).toBeGreaterThan((b.cash ?? 0) * 1.2);
        }
        for (const p of progressOf(g, b)) {
          expect(p.value, at).toBeGreaterThanOrEqual(0);
          expect(p.value, at).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('reads them off the aims for a man nobody has written about', () => {
    const g = newRailGame('world-europe', 1, { sandbox: { rivals: 5 } });
    const men = worldOf(g).scenario.barons;
    expect(men.length).toBeGreaterThan(0);
    for (const b of men) expect(objectivesOf(g, b).length, b.id).toBeGreaterThan(0);
  });

  it('settles a man of no history on things his map has for him, once', () => {
    for (const [id, sandbox] of [['world-europe', { rivals: 6, roads: 20, starters: 4 }], [TRUNK, { rivals: 6, roads: 20, roadKind: 'random', starters: 4 }]] as const) {
      const g = structuredClone(newRailGame(id, 2, { sandbox }));
      madeAimsMonth(g);
      const { network, scenario } = worldOf(g);
      const men = scenario.barons.filter((b) => g.baronAims?.[b.id]);
      expect(men.length, id).toBeGreaterThan(2);
      for (const b of men) {
        const all = objectivesOf(g, b);
        expect(all).toEqual(g.baronAims![b.id]);
        expect(all.length, b.id).toBe(2);
        for (const o of all) {
          for (const r of o.roads ?? []) expect(g.companies[r], r).toBeDefined();
          for (const c of [o.from, o.to]) if (c) expect(network.cities.has(c), c).toBe(true);
          expect(progressOn(g, b, o).value).toBeLessThan(1);
        }
      }
      expect(men.some((b) => objectivesOf(g, b).some((o) => o.kind === 'through' || o.kind === 'roads')), id).toBe(true);
      const settled = structuredClone(g.baronAims);
      for (const c of Object.values(g.companies)) c.controller = 'board';
      madeAimsMonth(g);
      expect(g.baronAims).toEqual(settled);
      expect(parseSave(stringifySave(g)).baronAims).toEqual(settled);
    }
  });

  it('leaves out what a smaller map does not have', () => {
    const all = getRailScenario(TRUNK).railroads.map((r) => r.id);
    const g = newRailGame(TRUNK, 1, { sandbox: { rivals: 11, roadIds: all.filter((r) => r !== 'erie') } });
    const drew = worldOf(g).scenario.barons.find((b) => b.id === 'drew')!;
    expect(objectivesOf(g, drew).map((o) => o.kind)).toEqual(['fortune']);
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
