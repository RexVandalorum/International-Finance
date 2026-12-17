import { describe, expect, it } from 'vitest';
import { injunctionChance, motionChance, openMeetings, opposition, seatTable } from './board';
import { baronActive } from './rivals';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { absorb, ALL_STOCK } from './merger';
import { shellSellProblem } from './shell';

const SCENARIO = 'trunk-lines-1865';

/** A road of your own and a construction company, with money to spare. */
function ownRoad(seed = 3): { g: RailGameState; id: string } {
  let g = newRailGame(SCENARIO, seed);
  g.cash = 5_000_000;
  g = railStep(g, { type: 'found', name: 'Lake Erie & Western Railroad', capital: 2_500_000 });
  const id = g.founded[0]!.id;
  g = railStep(g, { type: 'organizeShell', name: 'Crédit Lacustre' });
  return { g, id };
}

/** A baron in the game today. */
function activeBaron(g: RailGameState): string {
  const { scenario } = worldOf(g);
  return scenario.barons.find((b) => baronActive(g, b))!.id;
}

/** Hand a baron part of your road's stock, so he stands for its board. */
function giveBaron(g: RailGameState, id: string, baron: string, share: number): void {
  const c = g.companies[id]!;
  const n = Math.round(c.shares * share);
  g.holdings[id] = Math.max(0, (g.holdings[id] ?? 0) - n);
  c.stakes[baron] = (c.stakes[baron] ?? 0) + n;
}

describe('a construction company with paper in a road', () => {
  it('cannot sell shares in a road that no longer exists', () => {
    const { g } = ownRoad();
    g.shell!.stock = { gone: 500 };
    expect(shellSellProblem(g, 'gone', 100)).toMatch(/no longer exists/);
  });
});

describe('a merger pays the construction company like any holder', () => {
  it('turns its shares in the target into the buyer\'s and moves its bonds', () => {
    const { g, id } = ownRoad();
    const target = Object.keys(g.companies).find((k) => k !== id)!;
    g.shell!.stock = { [target]: 1_000 };
    g.shell!.bonds = { [target]: 50_000 };
    absorb(g, id, target, ALL_STOCK, []);
    expect(g.companies[target]).toBeUndefined();
    expect(g.shell!.stock![target]).toBeUndefined();
    expect(g.shell!.stock![id] ?? 0).toBeGreaterThan(0);
    expect(g.shell!.bonds![id]).toBe(50_000);
  });
});

describe('the board is elected first, and barons fight for it', () => {
  it('gives a baron with a fifth of the stock seats of his own', () => {
    const { g, id } = ownRoad();
    const baron = activeBaron(g);
    giveBaron(g, id, baron, 0.2);
    const table = seatTable(g, id);
    expect(table.reduce((s, t) => s + t.seats, 0)).toBe(9);
    expect(table.find((t) => t.who === baron)?.seats ?? 0).toBeGreaterThan(0);
  });

  it('a baron close to the chair canvasses against you', () => {
    const { g, id } = ownRoad();
    const baron = activeBaron(g);
    giveBaron(g, id, baron, 0.4);
    const c = g.companies[id]!;
    // A quarter of the stock in the hands of the public, whose proxies are worth canvassing.
    g.holdings[id] = (g.holdings[id] ?? 0) - Math.round(c.shares * 0.25);
    g.baronCash[baron] = 5_000_000;
    c.meetingMonth = g.month;
    // A road with a year of trains behind it: past the founders' grace.
    c.openMonths = 12;
    const cash = g.baronCash[baron]!;
    const news: RailNews[] = [];
    openMeetings(g, news);
    expect(c.rivalCanvass).toBe(baron);
    expect(g.baronCash[baron]).toBeLessThan(cash);
    expect(news.some((n) => /proxies/.test(n.text))).toBe(true);
  });

  it('a poor or distant baron does not canvass', () => {
    const { g, id } = ownRoad();
    const baron = activeBaron(g);
    giveBaron(g, id, baron, 0.06);
    g.baronCash[baron] = 0;
    g.companies[id]!.meetingMonth = g.month;
    openMeetings(g, []);
    expect(g.companies[id]!.rivalCanvass).toBeUndefined();
  });

  it('barons on the board vote against a split and may go to court', () => {
    const { g, id } = ownRoad();
    const baron = activeBaron(g);
    giveBaron(g, id, baron, 0.3);
    g.baronCash[baron] = 1_000_000;
    expect(opposition(g, id, 'split').map((o) => o.who)).toContain(baron);
    expect(opposition(g, id, 'dividend')).toHaveLength(0);
    expect(injunctionChance(g, id, 'split')).toBeGreaterThan(0);
    g.baronCash[baron] = 0;
    expect(injunctionChance(g, id, 'split')).toBe(0);
  });

  it('opposing seats lower the chance a motion carries', () => {
    const { g, id } = ownRoad();
    const c = g.companies[id]!;
    // A road whose chair you do not hold, where you have four seats.
    c.controller = 'board';
    c.directors = 4;
    const before = motionChance(g, id, 'split');
    const baron = activeBaron(g);
    giveBaron(g, id, baron, 0.3);
    expect(motionChance(g, id, 'split')).toBeLessThan(before);
  });
});
