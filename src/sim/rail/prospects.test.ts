import { describe, expect, it } from 'vitest';
import { BOARD } from './control';
import { fairPrice, fillPrice, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { MAX_DOUBT, PANIC_SHOCK, paidIn, prospectsMonth, prospectValue, RIVAL_SHOCK, SEASONING_MONTHS, extrasShock, stallShock, THIN_BORROW, unopened } from './prospects';
import { railShortFee, railShortMonth, railShortProblem, squeezeChance } from './railShort';
import { SHORT_FEE } from './street';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A road founded with a line filed from Toledo to Fort Wayne, its stock all in the public's hands. */
function newRoad(seed = 3): { g: RailGameState; id: string } {
  const g0 = newRailGame(trunkLines1865.id, seed, { baron: 'vanderbilt' });
  const id = `own-${g0.nextId}`;
  const g = railStep(g0, { type: 'found', name: 'Wabash Test Railroad', capital: 2_000_000, home: 'Ohio', publicShares: 5_000, route: { from: 'toledo', to: 'fort-wayne' } });
  return { g, id };
}

/** Hand a road to its board and its stock to the public, so you may sell it short. */
function giveAway(g: RailGameState, id: string): RailGameState {
  const s = structuredClone(g);
  s.companies[id]!.controller = BOARD;
  delete s.holdings[id];
  s.cash = 10_000_000;
  return s;
}

describe('the price of a road not yet open', () => {
  it('trades near what was paid in, not at a discount to its books', () => {
    const { g, id } = newRoad();
    const c = g.companies[id]!;
    expect(unopened(c)).toBe(true);
    // What the subscribers paid, less only the promotion costs, which go into the cost of the road.
    const s = structuredClone(g);
    prospectsMonth(s, []);
    expect(paidIn(s.companies[id]!)).toBeGreaterThan(95);
    expect(fairPrice(s.companies[id]!, 1)).toBeCloseTo(paidIn(s.companies[id]!), 5);
  });

  it('does not slide while the contractors work', () => {
    let { g, id } = newRoad();
    const start = (() => { const s = structuredClone(g); prospectsMonth(s, []); return paidIn(s.companies[id]!); })();
    let building = 0;
    for (let m = 0; m < 12; m++) {
      g = railStep(g, { type: 'endTurn' });
      const c = g.companies[id]!;
      if (!unopened(c)) break;
      if (g.projects.some((p) => p.railroad === id && p.stage === 'building' && p.spent > 0)) building++;
      // Interest and the office are carried to the cost of the road: what was paid in holds, bar a shock.
      if (!c.doubt) expect(paidIn(c)).toBeGreaterThan(start * 0.97);
    }
    expect(building).toBeGreaterThan(3);
  });

  it('rises and falls with the market harder than a seasoned road', () => {
    const { g, id } = newRoad();
    const c = structuredClone(g.companies[id]!);
    expect(prospectValue(c, 1.2) / prospectValue(c, 1)).toBeGreaterThan(1.2);
    expect(prospectValue(c, 0.8) / prospectValue(c, 1)).toBeLessThan(0.8);
  });

  it('opens and comes to rest on its earnings over a year', () => {
    const { g, id } = newRoad();
    const c = structuredClone(g.companies[id]!);
    c.carried = 0;
    const hope = fairPrice(c, 1);
    c.openMonths = SEASONING_MONTHS / 2;
    const half = fairPrice(c, 1);
    c.openMonths = SEASONING_MONTHS;
    const settled = fairPrice(c, 1);
    expect(half).toBeCloseTo((hope + settled) / 2, 5);
  });
});

describe('the shocks that move a new road', () => {
  it('marks it down on a bill for extras, and the doubt fades', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    const c = s.companies[id]!;
    const news: RailNews[] = [];
    const before = c.price;
    extrasShock(c, 100_000, 'W.T.', news, id);
    expect(c.price).toBeLessThan(before);
    expect(c.doubt).toBeGreaterThan(0);
    expect(news.some((n) => /extras/.test(n.text))).toBe(true);
    const d = c.doubt!;
    prospectsMonth(s, []);
    expect(s.companies[id]!.doubt!).toBeLessThan(d);
  });

  it('marks it down when work stops, without end only to a limit', () => {
    const { g, id } = newRoad();
    const c = structuredClone(g.companies[id]!);
    for (let k = 0; k < 20; k++) stallShock(c, 'W.T.', [], id);
    expect(c.doubt).toBeLessThanOrEqual(MAX_DOUBT);
  });

  it('throws it over in a panic, once', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    s.creditCrunch = 6;
    const news: RailNews[] = [];
    prospectsMonth(s, news);
    expect(s.companies[id]!.doubt).toBeCloseTo(PANIC_SHOCK, 5);
    prospectsMonth(s, news);
    expect(news.filter((n) => /money tight/.test(n.text))).toHaveLength(1);
  });

  it('marks it down when a rival files over the same ground', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    const mine = s.projects.find((p) => p.railroad === id)!;
    s.projects.push({ ...structuredClone(mine), id: 'rival-1', railroad: 'ccc', from: mine.to, to: mine.from });
    const news: RailNews[] = [];
    prospectsMonth(s, news);
    expect(s.companies[id]!.doubt).toBeCloseTo(RIVAL_SHOCK, 5);
    prospectsMonth(s, news);
    expect(news.filter((n) => /same ground/.test(n.text))).toHaveLength(1);
  });

  it('leaves a road with track already down to its earnings', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    for (const c of Object.values(g.companies)) expect(unopened(c)).toBe(false);
  });
});

describe('selling short a road not yet open', () => {
  it('finds little stock to borrow, charges dear for it, and trades thin', () => {
    const { g, id } = newRoad();
    const s = giveAway(g, id);
    const c = s.companies[id]!;
    expect(railShortFee(s, id)).toBeCloseTo(SHORT_FEE * 3, 5);
    const most = Math.floor(c.shares * THIN_BORROW);
    expect(railShortProblem(s, id, most)).toBeNull();
    expect(railShortProblem(s, id, most + 1)).toMatch(/closely held/);
    const seasoned = { ...c, openMonths: 12 };
    const impact = (x: typeof c) => 1 - fillPrice(x, 500, 'sell') / x.price;
    expect(impact(c)).toBeGreaterThan(impact(seasoned) * 1.9);
  });

  it('runs the risk of a corner, the more so the larger the short', () => {
    const { g, id } = newRoad();
    let s = giveAway(g, id);
    s = railStep(s, { type: 'shortRail', railroad: id, shares: 100 });
    const small = squeezeChance(s, id);
    expect(small).toBeGreaterThan(0);
    s = railStep(s, { type: 'shortRail', railroad: id, shares: 600 });
    expect(squeezeChance(s, id)).toBeGreaterThan(small);
    // Over enough months the insiders call it in, and the bear is bought in at a run-up price.
    let squeezed = false;
    for (let m = 0; m < 36 && !squeezed; m++) {
      const t = structuredClone(s);
      t.month = (m % 12) + 1;
      t.year = 1865 + Math.floor(m / 12);
      const news: RailNews[] = [];
      railShortMonth(t, news);
      squeezed = news.some((n) => /cornered/.test(n.text));
      if (squeezed) expect(t.railShorts?.[id]).toBeUndefined();
    }
    expect(squeezed).toBe(true);
  });

  it('is no harder than any other once the line is open', () => {
    const { g, id } = newRoad();
    const s = giveAway(g, id);
    s.companies[id]!.openMonths = 3;
    expect(railShortFee(s, id)).toBe(SHORT_FEE);
    expect(squeezeChance(s, id)).toBe(0);
  });
});
