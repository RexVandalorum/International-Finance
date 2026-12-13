import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { BOARD } from './control';
import { madeRoads, MAX_RIVALS } from './sandboxSetup';

const ID = trunkLines1865.id;
const all = (g: RailGameState) => g.news.concat(g.archive.flatMap((a) => a.items));
const run = (g: RailGameState, months: number) => {
  for (let i = 0; i < months; i++) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('the sandbox setup', () => {
  it('fills the table past the map\'s own barons with newcomers', () => {
    const g = newRailGame(ID, 7, { sandbox: { rivals: MAX_RIVALS } });
    const barons = worldOf(g).scenario.barons.filter((b) => !b.heirOf);
    expect(barons.length).toBe(MAX_RIVALS);
    const made = barons.filter((b) => b.id.startsWith('rival-'));
    expect(made.length).toBeGreaterThan(0);
    expect(new Set(barons.map((b) => b.name)).size).toBe(barons.length);
    for (const b of made) expect(g.baronCash[b.id]).toBeGreaterThan(0);
  });

  it('lays railroads of chance on the map, up to fifty', () => {
    const roads = madeRoads(nyCentral1853, 50, 3);
    expect(roads.length).toBeGreaterThan(30);
    expect(roads.length).toBeLessThanOrEqual(50);
    const g = newRailGame(nyCentral1853.id, 3, { sandbox: { roadKind: 'random', roads: 20 } });
    const ids = Object.keys(g.companies);
    expect(ids.length).toBe(20);
    expect(ids.every((id) => id.startsWith('made-'))).toBe(true);
    for (const id of ids) expect(worldOf(g).network.railroads.get(id)!.segments.length).toBeGreaterThan(0);
  });

  it('brings the rest of the rivals in later, at least the interval apart, founding or taking a road', () => {
    let g = newRailGame(ID, 11, { sandbox: { rivals: 8, starters: 2, interval: 2, roads: 6 } });
    const arrivals = Object.values(g.sandbox!.arrivals!);
    expect(arrivals.length).toBe(6);
    const years = arrivals.map(([y, m]) => y + (m - 1) / 12).sort((a, b) => a - b);
    for (let i = 1; i < years.length; i++) expect(years[i]! - years[i - 1]!).toBeGreaterThanOrEqual(2 - 1 / 12);
    // Only the two starters hold roads at first.
    const holders = new Set(Object.values(g.companies).map((c) => c.controller).filter((c) => c !== BOARD));
    expect(holders.size).toBeLessThanOrEqual(2);
    const first = Math.min(...years);
    g = run(g, Math.ceil((first - 1865) * 12) + 2);
    expect(all(g).some((n) => n.kind === 'rivals' && /arrives on Wall Street/.test(n.text))).toBe(true);
  }, 240000);

  it('lets the dice choose who starts and how often the rest come', () => {
    const g = newRailGame(ID, 5, { sandbox: { rivals: 10, starts: 'random' } });
    expect(g.sandbox!.arrivals).toBeDefined();
    expect(Object.keys(g.sandbox!.arrivals!).length).toBeLessThanOrEqual(10);
  });

  it('runs history on the calendar\'s dates wherever it is set, or the dice\'s', () => {
    const early = run(newRailGame(ID, 3, { sandbox: { calendar: 1836, roads: 0 } }), 16);
    expect(all(early).some((n) => /Specie Circular/.test(n.text) || /New York banks stop paying specie/.test(n.text))).toBe(true);
    const dice = newRailGame(ID, 3, { sandbox: { history: 'random' } });
    expect(dice.sandbox!.chance).toBe(true);
    expect(dice.sandbox!.history).toBe(false);
  }, 240000);
});
