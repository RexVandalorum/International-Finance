import { describe, expect, it } from 'vitest';
import { newRailGame, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { committeeHears } from './street';
import { dealingsReasons } from './darkArts';
import { noteIllicit } from './illicit';
import { PLAYER } from './control';

const fresh = (): RailGameState => {
  const g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  return g;
};

describe('a committee summons lists why you are called', () => {
  it('names the wash sales, and a second offense', () => {
    const g = fresh();
    let tries = 0;
    while ((g.exchangeBan?.strikes ?? 0) < 2 && tries++ < 100) {
      g.month = (g.month % 12) + 1;
      committeeHears(g, g.news, 'wash sales in Erie');
    }
    const pops = g.news.filter((n) => n.pop === 'inquiry');
    expect(pops[0]!.reasons).toEqual(['Wash sales in Erie']);
    expect(pops[1]!.reasons).toEqual(['Wash sales in Erie', 'Second offense']);
  });

  it('a legislature on your dealings lists your name, cooked books and the year\'s takings', () => {
    const g = fresh();
    g.notoriety = 75;
    const id = Object.keys(g.companies)[0]!;
    g.companies[id]!.controller = PLAYER;
    g.companies[id]!.cooked = 3;
    noteIllicit(g, 'rebates', 120_000);
    const r = dealingsReasons(g);
    expect(r[0]).toMatch(/^Infamous name \(75\)/);
    expect(r.some((x) => x.startsWith('Cooked books on'))).toBe(true);
    expect(r.some((x) => /Secret rebates.*120,000/.test(x))).toBe(true);
  });
});
