import { describe, expect, it } from 'vitest';
import { BOARD } from './control';
import { fairPrice, fillPrice, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { BOOK_FLOOR, bookTrust, CHARTER_HOLD, charterHold, chartering, FLOOR_MONTHS, MAX_DOUBT, MAX_EXTRAS_HIT, PANIC_SHOCK, paidIn, prospectsMonth, prospectValue, RIVAL_SHOCK, SEASONING_MONTHS, extrasShock, stallShock, THIN_BORROW, unopened } from './prospects';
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
    c.floated = 1;
    const hope = fairPrice(c, 1);
    c.openMonths = SEASONING_MONTHS / 2;
    const half = fairPrice(c, 1);
    // Half on hope, half on what it has earned or else what was paid in, as far as the Street still trusts the books.
    expect(half).toBeCloseTo((hope + paidIn(c) * bookTrust(c)) / 2, 5);
    // With earnings to show, it rests on them.
    c.openMonths = SEASONING_MONTHS;
    c.results = Array.from({ length: 12 }, () => ({ gross: 0, expenses: 0, interest: 0, net: (c.shares * 20) / 12 }) as (typeof c.results)[number]);
    expect(fairPrice(c, 1)).toBeGreaterThan(hope * 1.5);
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
    s.projects.find((p) => p.railroad === id)!.stage = 'building';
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
    mine.stage = 'building';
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

  it('stays closely held through its first year of trains, then is like any other', () => {
    const { g, id } = newRoad();
    const s = giveAway(g, id);
    s.railShorts = { [id]: { shares: 100, proceeds: 10_000, deposit: 5_000 } };
    s.companies[id]!.openMonths = 3;
    expect(railShortFee(s, id)).toBeCloseTo(SHORT_FEE * 3, 5);
    expect(squeezeChance(s, id)).toBeGreaterThan(0);
    s.companies[id]!.openMonths = SEASONING_MONTHS;
    expect(railShortFee(s, id)).toBe(SHORT_FEE);
    expect(squeezeChance(s, id)).toBe(0);
  });
});

describe('no slide for a bear to sell ahead of', () => {
  it('floats at par in a dull market, not at a discount it then slides to', () => {
    const g0 = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    g0.market = 0.8;
    const id = `own-${g0.nextId}`;
    const g = railStep(g0, { type: 'found', name: 'Wabash Test Railroad', capital: 2_000_000, home: 'Ohio', publicShares: 5_000, route: { from: 'toledo', to: 'fort-wayne' } });
    const s = structuredClone(g);
    prospectsMonth(s, []);
    const c = s.companies[id]!;
    expect(c.floated).toBeCloseTo(0.8, 5);
    expect(fairPrice(c, 0.8)).toBeCloseTo(paidIn(c), 5);
    // It still moves with the market from there.
    expect(fairPrice(c, 0.7)).toBeLessThan(paidIn(c) * 0.85);
  });

  it('does not glide from hope to a discount on its books in its first year open', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    prospectsMonth(s, []);
    const c = s.companies[id]!;
    c.floated = 1;
    const hope = fairPrice(c, 1);
    // A line that earns nothing yet: the price rests on what was paid in, and the Street's trust in that wears down slowly.
    for (let m = 0; m <= SEASONING_MONTHS; m++) {
      c.openMonths = m;
      expect(fairPrice(c, 1)).toBeGreaterThan(hope * 0.95);
    }
    c.openMonths = FLOOR_MONTHS;
    expect(fairPrice(c, 1)).toBeCloseTo(paidIn(c) * BOOK_FLOOR, 5);
    // Slower than the loan of the stock costs a bear.
    expect((1 - BOOK_FLOOR) / (FLOOR_MONTHS / 12)).toBeLessThan(SHORT_FEE);
  });

  it('marks it down for extras, but not by more than the bill could cost', () => {
    const { g, id } = newRoad();
    const c = structuredClone(g.companies[id]!);
    extrasShock(c, 1_000_000, 'W.T.', [], id);
    expect(c.doubt).toBeCloseTo(MAX_EXTRAS_HIT, 5);
  });
});

describe('a road waiting on its charter', () => {
  it('holds near what was paid in through a slump and a panic while the legislature sits', () => {
    let { g, id } = newRoad();
    g = structuredClone(g);
    g.projects.find((p) => p.railroad === id && !p.upgrade)!.monthsLeft = 5;
    g.cash += 5_000_000;
    let months = 0;
    while (chartering(g, id) && months < 8) {
      g = structuredClone(g);
      g.market = 0.7;
      g.creditCrunch = 3;
      g = railStep(g, { type: 'endTurn' });
      const c = g.companies[id]!;
      if (!chartering(g, id)) break;
      months++;
      expect(c.price).toBeGreaterThanOrEqual(Math.floor(paidIn(c) * CHARTER_HOLD * 8) / 8);
      expect(c.panicked).toBeFalsy();
      expect(c.doubt ?? 0).toBe(0);
    }
    expect(months).toBeGreaterThan(2);
  });

  it('counts a panic and a rival once the charter has passed, not before', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    s.creditCrunch = 6;
    const news: RailNews[] = [];
    prospectsMonth(s, news);
    expect(s.companies[id]!.doubt ?? 0).toBe(0);
    s.projects.find((p) => p.railroad === id)!.stage = 'building';
    prospectsMonth(s, news);
    expect(s.companies[id]!.doubt).toBeCloseTo(PANIC_SHOCK, 5);
  });

  it('eases the hold off over the first quarter of the work', () => {
    const { g, id } = newRoad();
    const s = structuredClone(g);
    const p = s.projects.find((q) => q.railroad === id && !q.upgrade)!;
    expect(charterHold(s, id)).toBe(1);
    p.stage = 'building';
    p.spent = p.cost * 0.125;
    expect(charterHold(s, id)).toBeCloseTo(0.5, 5);
    p.spent = p.cost * 0.3;
    expect(charterHold(s, id)).toBe(0);
  });
});
