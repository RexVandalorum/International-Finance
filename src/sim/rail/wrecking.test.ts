import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { BOARD, PLAYER } from './control';
import { newRailGame, railNetWorth, railStep, type RailGameState, type RailNews } from './railGame';
import {
  BOND_COMMISSION_STREET, bondQuote, bondsAvailable, COMMITTEE_SHARE, foreclosureSale, MILK_SHARE, milkExposure, milkRate, NEW_BOND_SHARE,
  passCouponProblem, PURCHASER_STOCK, upsetPrice, wreckingMonth, yourBondShare,
} from './wrecking';

const SCENARIO = 'trunk-lines-1865';
// Columbus & Indianapolis: heavily bonded for its size, with no baron behind it.
const ROAD = 'columbus-indianapolis';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run the road and hold a fifth of its stock. */
function running(seed = 1): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  g.holdings[ROAD] = Math.round(c.shares * 0.2);
  g.cash = 20_000_000;
  return g;
}

/** A rng whose every draw is the same number. */
function fixed(x: number): Rng {
  const r = new Rng(1);
  r.next = () => x;
  return r;
}

describe('buying a road\'s bonds', () => {
  it('buys at the Street price with a commission, and the coupons come in each month', () => {
    const g = running();
    const quote = bondQuote(g, ROAD);
    const b = railStep(g, { type: 'tradeBonds', railroad: ROAD, face: 1_000_000, side: 'buy' });
    expect(b.bondsHeld?.[ROAD]?.face).toBe(1_000_000);
    const paid = g.cash - b.cash;
    expect(paid).toBeGreaterThan(1_000_000 * quote);
    expect(paid).toBeLessThan(1_000_000 * quote * 1.2 * (1 + BOND_COMMISSION_STREET));
    // The bonds count in your net worth at the Street's price.
    expect(railNetWorth(b)).toBeGreaterThan(railNetWorth(g) - paid);

    const s = structuredClone(b);
    const before = s.cash;
    wreckingMonth(s, new Rng(1), []);
    const c = s.companies[ROAD]!;
    expect(s.cash - before).toBeCloseTo((1_000_000 * c.bondInterest) / c.bonds / 12, 0);
  });

  it('will not sell more than the Street has, and sells back what you hold', () => {
    const g = running();
    const all = bondsAvailable(g, ROAD);
    expect(railStep(g, { type: 'tradeBonds', railroad: ROAD, face: all + 10_000, side: 'buy' })).toBe(g);
    const b = railStep(g, { type: 'tradeBonds', railroad: ROAD, face: 500_000, side: 'buy' });
    const s = railStep(b, { type: 'tradeBonds', railroad: ROAD, face: 500_000, side: 'sell' });
    expect(s.bondsHeld?.[ROAD]).toBeUndefined();
    expect(s.cash).toBeLessThan(g.cash);
  });

  it('prices a road in trouble lower, and lower again with a receiver', () => {
    const g = running();
    const sound = bondQuote(g, ROAD);
    const c = g.companies[ROAD]!;
    c.treasury = -c.bonds * 0.1;
    const strained = bondQuote(g, ROAD);
    expect(strained).toBeLessThan(sound);
    c.receivership = 6;
    expect(bondQuote(g, ROAD)).toBeLessThan(strained);
  });

  it('retires your bonds pro rata when the road pays some off', () => {
    const g = railStep(running(), { type: 'tradeBonds', railroad: ROAD, face: 1_000_000, side: 'buy' });
    const s = structuredClone(g);
    s.companies[ROAD]!.bonds *= 0.9;
    const before = s.cash;
    wreckingMonth(s, new Rng(1), []);
    expect(s.bondsHeld![ROAD]!.face).toBe(900_000);
    expect(s.cash - before).toBeGreaterThanOrEqual(100_000);
  });
});

describe('milking the road', () => {
  it('skims the receipts into your pocket and starves the road', () => {
    const g = railStep(running(), { type: 'milkRoad', railroad: ROAD, on: true });
    expect(g.companies[ROAD]!.milking).toBe(true);
    const s = structuredClone(g);
    const c = s.companies[ROAD]!;
    const gross = c.results[c.results.length - 1]!.gross;
    const [cash, treasury, condition] = [s.cash, c.treasury, c.condition];
    wreckingMonth(s, fixed(0.99), []);
    expect(s.cash - cash).toBe(Math.round(gross * MILK_SHARE));
    expect(c.treasury).toBe(treasury - Math.round(gross * MILK_SHARE));
    expect(c.condition).toBeLessThan(condition);
    expect(s.notoriety).toBeGreaterThan(g.notoriety);
    expect(c.milked).toBe(Math.round(gross * MILK_SHARE));
  });

  it('can be found out, which brings a suit and ends the contract', () => {
    const s = railStep(running(), { type: 'milkRoad', railroad: ROAD, on: true });
    // A year's skimming: enough for the shareholders to go to law.
    s.companies[ROAD]!.milked = 500_000;
    const news: RailNews[] = [];
    wreckingMonth(s, fixed(0), news);
    expect(s.companies[ROAD]!.milking).toBeUndefined();
    expect(s.legal?.suits.some((x) => x.cause === 'milking the road')).toBe(true);
    expect(s.notoriety).toBeGreaterThanOrEqual(15);
  });

  it('is refused on a road you do not run', () => {
    const g = running();
    expect(railStep(g, { type: 'milkRoad', railroad: 'erie', on: true })).toBe(g);
  });

  it('skims at the level you choose, and a heavier skim wears faster and is likelier found out', () => {
    let g = railStep(running(), { type: 'milkRoad', railroad: ROAD, on: true, rate: 0.05 });
    expect(milkRate(g.companies[ROAD]!)).toBe(0.05);
    expect(railStep(g, { type: 'milkRoad', railroad: ROAD, on: true, rate: 0.12 })).toBe(g);
    expect(railStep(g, { type: 'milkRoad', railroad: ROAD, on: true, rate: 0.05 })).toBe(g);
    const light = structuredClone(g);
    g = railStep(g, { type: 'milkRoad', railroad: ROAD, on: true, rate: 0.2 });
    expect(milkRate(g.companies[ROAD]!)).toBe(0.2);
    const heavy = structuredClone(g);
    const gross = heavy.companies[ROAD]!.results.at(-1)!.gross;
    const before = { light: light.cash, heavy: heavy.cash, lc: light.companies[ROAD]!.condition, hc: heavy.companies[ROAD]!.condition };
    wreckingMonth(light, fixed(0.99), []);
    wreckingMonth(heavy, fixed(0.99), []);
    expect(light.cash - before.light).toBe(Math.round(gross * 0.05));
    expect(heavy.cash - before.heavy).toBe(Math.round(gross * 0.2));
    expect(before.hc - heavy.companies[ROAD]!.condition).toBeGreaterThan(before.lc - light.companies[ROAD]!.condition);
    expect(heavy.companies[ROAD]!.looted).toBeGreaterThan(light.companies[ROAD]!.looted ?? 0);
    expect(milkExposure(0.2)).toBeGreaterThan(milkExposure(0.05) * 4);
    expect(milkExposure(MILK_SHARE)).toBeCloseTo(0.04);
    const off = railStep(g, { type: 'milkRoad', railroad: ROAD, on: false });
    expect(off.companies[ROAD]!.milking).toBeUndefined();
    expect(off.companies[ROAD]!.milkRate).toBeUndefined();
  });
});

describe('passing the coupon', () => {
  it('is refused while the road can plainly pay', () => {
    const g = running();
    const c = g.companies[ROAD]!;
    c.bondInterest = 1;
    c.distress = false;
    expect(passCouponProblem(g, ROAD)).toBeTruthy();
    expect(railStep(g, { type: 'passCoupon', railroad: ROAD })).toBe(g);
  });

  it('hands a distressed road to a receiver and orders it sold', () => {
    const g = running();
    g.companies[ROAD]!.distress = true;
    const p = railStep(g, { type: 'passCoupon', railroad: ROAD });
    const c = p.companies[ROAD]!;
    expect(c.receivership).toBeGreaterThan(0);
    expect(c.controller).toBe(BOARD);
    expect(c.sale?.forced).toBe(true);
    expect(c.sale?.upset).toBe(upsetPrice(g, ROAD, false));
    expect(p.notoriety).toBeGreaterThan(g.notoriety);
  });

  it('a judge of your own names your man receiver, sooner and cheaper', () => {
    const g = running();
    g.companies[ROAD]!.distress = true;
    const p0 = railStep(g, { type: 'passCoupon', railroad: ROAD });
    g.judges = { Indiana: 12, Ohio: 12 };
    const p1 = railStep(g, { type: 'passCoupon', railroad: ROAD });
    expect(p1.companies[ROAD]!.sale?.friendly).toBe(true);
    expect(p1.companies[ROAD]!.receivership).toBeLessThan(p0.companies[ROAD]!.receivership);
    expect(p1.companies[ROAD]!.sale!.upset).toBeLessThan(p0.companies[ROAD]!.sale!.upset);
  });
});

describe('the foreclosure sale', () => {
  /** You hold half the bonds of a road in receivership with a sale ordered, and still hold its old stock. */
  function forSale(): RailGameState {
    let g = running();
    g = railStep(g, { type: 'tradeBonds', railroad: ROAD, face: 2_500_000, side: 'buy' });
    g.companies[ROAD]!.distress = true;
    g = railStep(g, { type: 'passCoupon', railroad: ROAD });
    return g;
  }

  it('takes bids only at or over the upset price', () => {
    const g = forSale();
    const upset = g.companies[ROAD]!.sale!.upset;
    expect(railStep(g, { type: 'foreclosureBid', railroad: ROAD, amount: upset - 10_000 })).toBe(g);
    const b = railStep(g, { type: 'foreclosureBid', railroad: ROAD, amount: upset });
    expect(b.companies[ROAD]!.sale!.bid).toBe(upset);
  });

  it('knocks the road down to you: old stock wiped, your bonds pay for their share of the bid', () => {
    let g = forSale();
    const c0 = g.companies[ROAD]!;
    const bid = c0.sale!.upset + 500_000;
    g = railStep(g, { type: 'foreclosureBid', railroad: ROAD, amount: bid });
    const h = yourBondShare(g, ROAD);
    expect(h).toBeCloseTo(0.5, 2);
    const s = structuredClone(g);
    const cash = s.cash;
    const bonds = s.companies[ROAD]!.bonds;
    // No baron bids.
    foreclosureSale(s, fixed(0.99), ROAD, []);
    const c = s.companies[ROAD]!;
    expect(c.controller).toBe(PLAYER);
    expect(c.sale).toBeUndefined();
    expect(cash - s.cash).toBe(Math.round(bid - h * Math.min(bid, bonds)));
    expect(s.holdings[ROAD]).toBe(Math.round(c.shares * PURCHASER_STOCK));
    expect(c.bonds).toBe(Math.floor((bid * NEW_BOND_SHARE) / 10_000) * 10_000);
    expect(s.bondsHeld![ROAD]!.face).toBe(c.bonds);
    expect(c.treasury).toBeGreaterThan(0);
    expect(Object.keys(c.stakes)).toHaveLength(0);
    expect(s.shareBasis?.[ROAD]?.shares).toBe(s.holdings[ROAD]);
  });

  it('runs to the end of the receivership in play, and you take the chair', () => {
    let g = forSale();
    g = railStep(g, { type: 'foreclosureBid', railroad: ROAD, amount: g.companies[ROAD]!.sale!.upset * 2 });
    const later = run(g, g.companies[ROAD]!.receivership);
    const c = later.companies[ROAD]!;
    expect(c.receivership).toBe(0);
    expect(c.sale).toBeUndefined();
    // You win unless a baron outbid you; either way the old stock is gone.
    expect(later.holdings[ROAD] ?? 0).not.toBe(g.holdings[ROAD]);
    if (c.controller === PLAYER) expect(later.holdings[ROAD]).toBe(Math.round(c.shares * PURCHASER_STOCK));
  });

  it('a baron can outbid you, and your bonds are paid off at their share of his price', () => {
    let g = forSale();
    const upset = g.companies[ROAD]!.sale!.upset;
    g = railStep(g, { type: 'foreclosureBid', railroad: ROAD, amount: upset });
    const s = structuredClone(g);
    const h = yourBondShare(s, ROAD);
    const cash = s.cash;
    const news: RailNews[] = [];
    foreclosureSale(s, fixed(0), ROAD, news);
    const c = s.companies[ROAD]!;
    // With every draw at zero each hungry baron bids, at least 5% over the upset.
    expect(c.controller).not.toBe(PLAYER);
    expect(c.controller).not.toBe(BOARD);
    expect(s.holdings[ROAD]).toBeUndefined();
    expect(s.bondsHeld?.[ROAD]).toBeUndefined();
    expect(s.cash - cash).toBeGreaterThan(h * upset);
  });

  it('with no bid over the upset price the bondholders take the road, you among them', () => {
    const g = forSale();
    const s = structuredClone(g);
    const h = yourBondShare(s, ROAD);
    foreclosureSale(s, fixed(0.99), ROAD, []);
    const c = s.companies[ROAD]!;
    expect(s.holdings[ROAD]).toBe(Math.round(h * c.shares));
    expect(c.controller).toBe(PLAYER);
    expect(s.bondsHeld![ROAD]!.face).toBeGreaterThan(0);
  });

  it('closes a short on the old stock for its whole proceeds', () => {
    const g = forSale();
    const s = structuredClone(g);
    s.railShorts = { [ROAD]: { shares: 1000, proceeds: 15_000, deposit: 7_500 } };
    const cash = s.cash;
    foreclosureSale(s, fixed(0.99), ROAD, []);
    expect(s.railShorts[ROAD]).toBeUndefined();
    expect(s.cash - cash).toBe(22_500);
  });
});

describe('foreclosure pop-ups', () => {
  it('a sale ordered comes as a picture, and so does the sale you had a stake in', () => {
    const g = railStep(running(), { type: 'tradeBonds', railroad: ROAD, face: 2_500_000, side: 'buy' });
    g.companies[ROAD]!.distress = true;
    const p = railStep(g, { type: 'passCoupon', railroad: ROAD });
    expect(p.news.some((n) => n.pop === 'foreclosure' && n.railroad === ROAD)).toBe(true);
    const s = structuredClone(p);
    const news: RailNews[] = [];
    foreclosureSale(s, fixed(0.99), ROAD, news);
    expect(news.filter((n) => n.pop === 'auction')).toHaveLength(1);
  });

  it('a sale you had no part in stays in the Gazette', () => {
    const g = structuredClone(newRailGame(SCENARIO, 1));
    const c = g.companies[ROAD]!;
    delete g.holdings[ROAD];
    c.receivership = 3;
    c.sale = { upset: upsetPrice(g, ROAD) };
    const news: RailNews[] = [];
    foreclosureSale(g, fixed(0.99), ROAD, news);
    expect(news.some((n) => n.pop)).toBe(false);
  });
});

describe('the bondholders\' committee', () => {
  it('petitions for a sale of a rival road in receivership once you hold a quarter of its bonds', () => {
    const g = structuredClone(newRailGame(SCENARIO, 1));
    g.cash = 20_000_000;
    const c = g.companies[ROAD]!;
    const face = Math.ceil((c.bonds * COMMITTEE_SHARE) / 10_000) * 10_000;
    const b = railStep(g, { type: 'tradeBonds', railroad: ROAD, face, side: 'buy' });
    const s = structuredClone(b);
    s.companies[ROAD]!.receivership = 6;
    wreckingMonth(s, new Rng(1), []);
    expect(s.companies[ROAD]!.sale?.upset).toBe(upsetPrice(s, ROAD));
    expect(s.companies[ROAD]!.sale?.forced).toBeUndefined();
  });

  it('an ordinary foreclosure writes your bonds down with everyone else\'s', () => {
    const g = railStep(running(), { type: 'tradeBonds', railroad: ROAD, face: 500_000, side: 'buy' });
    const c = g.companies[ROAD]!;
    c.receivership = 1;
    c.results = c.results.map((r) => ({ ...r, gross: 0, expenses: 0 }));
    const s = railStep(g, { type: 'endTurn' });
    expect(s.bondsHeld![ROAD]!.face).toBe(Math.round(500_000 * 0.65));
  });
});
