import { describe, expect, it } from 'vitest';
import { endYearOf, newRailGame, railNetWorth, railStep, startYearOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { backgroundsFor } from './backgrounds';

const ID = trunkLines1865.id;
const all = (g: RailGameState) => g.news.concat(g.archive.flatMap((a) => a.items));

describe('the sandbox', () => {
  it('leaves an ordinary game as it was', () => {
    const g = newRailGame(ID, 4);
    expect(g.sandbox).toBeUndefined();
    expect(startYearOf(g)).toBe(1865);
    expect(endYearOf(g)).toBe(1880);
    expect(newRailGame(ID, 4, { sandbox: {} }).companies).toEqual(g.companies);
  });

  it('sets the money you bring, whoever you are', () => {
    expect(newRailGame(ID, 1, { sandbox: { cash: 20_000_000 } }).cash).toBe(20_000_000);
    const agent = newRailGame(ID, 1, { background: 'consortium', sandbox: { cash: 250_000 } });
    expect(agent.cash).toBe(250_000);
    expect(agent.backers!.capital).toBe(3_600_000);
    expect(agent.worthHistory[0]).toBeCloseTo(railNetWorth(agent), 6);
    expect(newRailGame(ID, 1, { baron: 'vanderbilt', sandbox: { cash: 5_000_000 } }).cash).toBe(5_000_000);
  });

  it('lets a man of your own making arrive after the barons have had a start', () => {
    const g = newRailGame(ID, 2, { name: 'Late Comer', background: 'speculator', sandbox: { startYear: 1867 } });
    expect(g.year).toBe(1867);
    expect(g.month).toBe(1);
    expect(startYearOf(g)).toBe(1867);
    // A speculator's winnings are in the money of the year he arrives.
    expect(g.cash).toBe(backgroundsFor(1867).speculator.cash);
    expect(g.worthHistory).toEqual([railNetWorth(g)]);
    expect(g.archive.length).toBeGreaterThanOrEqual(24);
    expect(g.news[0]!.text).toMatch(/January 1867\. The barons have had 2 years' start/);
    expect(g.player!.name).toBe('Late Comer');
    // The world moved while you were away.
    const fresh = newRailGame(ID, 2);
    expect(Object.values(g.companies).some((c, i) => c.price !== Object.values(fresh.companies)[i]!.price)).toBe(true);
    // A baron of history is at his desk from the first.
    expect(newRailGame(ID, 2, { baron: 'vanderbilt', sandbox: { startYear: 1869 } }).year).toBe(1865);
  }, 120000);

  it('can be played without the events of history', () => {
    const run = (history: boolean) => {
      let g = newRailGame(ID, 3, { sandbox: { history } });
      for (let i = 0; i < 18; i++) g = railStep(g, { type: 'endTurn' });
      return g;
    };
    expect(all(run(true)).some((n) => /Overend, Gurney/.test(n.text))).toBe(true);
    const quiet = run(false);
    expect(all(quiet).some((n) => /Overend, Gurney/.test(n.text))).toBe(false);
    expect(quiet.events).toEqual([]);
  }, 120000);

  it('ends when you say, or never', () => {
    const at = (endYear: number | null, year: number) => {
      const g = structuredClone(newRailGame(ID, 5, { sandbox: { endYear } })) as RailGameState;
      g.year = year;
      g.month = 12;
      return railStep(g, { type: 'endTurn' });
    };
    expect(endYearOf(at(1890, 1870))).toBe(1890);
    expect(at(1890, 1880).finished).toBe(false);
    expect(at(1890, 1890).finished).toBe(true);
    const open = at(null, 1899);
    expect(open.finished).toBe(false);
    expect(open.year).toBe(1900);
  }, 120000);
});
