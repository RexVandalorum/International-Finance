import { beforeAll, describe, expect, it } from 'vitest';
import { BOARD, PLAYER } from './control';
import { holdingOf, holdingsMonth, holdingStockWorth, HOLDING_MAX, isPartner, outbid, outbidFor, saleOf, SELF_SALE_NOTORIETY, stockDeal, tenderFor } from './holding';
import { railNetWorth, newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { makeSave, readSave } from './saveGame';
import { standings } from './ending';

const FIRM = 'security-co';
const ROAD = 'richmond-danville';
const OTHER = 'charlotte-sc';

let base: RailGameState;
/** The spring of 1871 in the South, with the Security Company's first six millions in hand. */
beforeAll(() => {
  base = newRailGame('south-1865', 7, { baron: 'mahone' });
  Object.assign(base, { year: 1871, month: 3, cash: 20_000_000, creditCrunch: 0 });
  holdingsMonth(base, []);
});
const game = () => structuredClone(base);
const month = (g: RailGameState) => { g.month += 1; if (g.month > 12) { g.month = 1; g.year += 1; } const news: RailNews[] = []; holdingsMonth(g, news); return news; };
/** A bid out for a road with an independent board. */
function bidding(premium = 0.2): RailGameState {
  const g = game();
  const c = g.companies[ROAD]!;
  c.controller = BOARD;
  c.stakes = { [BOARD]: Math.round(c.shares * 0.3) };
  holdingOf(g, FIRM)!.bid = { railroad: ROAD, premium, since: g.year * 12 + g.month - 1, raises: 0 };
  return g;
}

describe('holding companies', () => {
  it('opens with its subscribers\' money, and is no baron in the standings', () => {
    const co = holdingOf(base, FIRM)!;
    expect(co.status).toBe('buying');
    expect(base.baronCash[FIRM]).toBe(6_000_000);
    expect(standings(base).some((s) => s.id === FIRM)).toBe(false);
  });

  it('pays the directors for their block and takes the chair', () => {
    const g = bidding();
    const cash = g.baronCash[FIRM]!;
    month(g);
    const c = g.companies[ROAD]!;
    expect(c.controller).toBe(FIRM);
    expect(c.stakes[FIRM]! / c.shares).toBeGreaterThan(0.25);
    expect(g.baronCash[FIRM]!).toBeLessThan(cash);
  });

  it('raises you while it will, and then lets you have the block and the chair', () => {
    const low = bidding();
    const cash = low.cash;
    outbid(low, FIRM, []);
    if (holdingOf(low, FIRM)!.bid) expect(low.cash).toBe(cash);
    // Past any premium it would give.
    const g = bidding(0.6);
    const o = outbidFor(g, FIRM)!;
    const news: RailNews[] = [];
    outbid(g, FIRM, news);
    expect(g.companies[ROAD]!.controller).toBe(PLAYER);
    expect(g.holdings[ROAD]).toBe(o.shares);
    expect(g.cash).toBe(cash - o.cost);
    expect(news[0]!.pop).toBe('won');
    expect(holdingOf(g, FIRM)!.bid).toBeUndefined();
  });

  it('buys your shares, and gives no more for what you bid the price up to', () => {
    const g = game();
    const c = g.companies[OTHER]!;
    g.holdings[OTHER] = Math.round(c.shares * 0.1);
    const t = tenderFor(g, FIRM, OTHER);
    if (typeof t === 'string') throw new Error(t);
    c.price *= 1.5;
    expect((tenderFor(g, FIRM, OTHER) as { price: number }).price).toBeLessThanOrEqual(Math.max(t.price, c.priceHistory.at(-1) ?? 0) + 0.125);
    c.price /= 1.5;
    const next = railStep(g, { type: 'holdingTender', firm: FIRM, railroad: OTHER });
    expect(next.cash - g.cash).toBe(Math.round(t.shares * t.price));
    expect(next.companies[OTHER]!.stakes[FIRM]).toBe((c.stakes[FIRM] ?? 0) + t.shares);
  });

  it('makes a partner of a man with a tenth of it, hears the road he names, and buys his own from him', () => {
    let g = game();
    const n = Math.ceil(holdingOf(g, FIRM)!.shares * 0.1);
    expect(g.companies[OTHER]).toBeDefined();
    expect(railStep(g, { type: 'holdingSteer', firm: FIRM, railroad: OTHER })).toBe(g);
    g = railStep(g, { type: 'holdingStock', firm: FIRM, shares: n });
    expect(isPartner(g, FIRM)).toBe(true);
    expect(holdingStockWorth(g)).toBeGreaterThan(0);
    expect(typeof stockDeal(g, FIRM, Math.ceil(holdingOf(g, FIRM)!.shares * HOLDING_MAX))).toBe('string');
    const c = g.companies[OTHER]!;
    c.controller = PLAYER;
    g.holdings[OTHER] = Math.round(c.shares * 0.4);
    c.stakes = {};
    const notoriety = g.notoriety;
    g = railStep(g, { type: 'holdingTender', firm: FIRM, railroad: OTHER });
    expect(g.companies[OTHER]!.controller).toBe(FIRM);
    expect(g.notoriety).toBe(notoriety + SELF_SALE_NOTORIETY);
  });

  it('cannot be milked by buying its stock and selling it back', () => {
    const g = game();
    const bought = railStep(g, { type: 'holdingStock', firm: FIRM, shares: 5000 });
    const sold = railStep(bought, { type: 'holdingStock', firm: FIRM, shares: -5000 });
    expect(sold.cash).toBeLessThan(g.cash);
    expect(railNetWorth(sold)).toBeLessThan(railNetWorth(g));
  });

  it('stops with the panic, sells its roads cheap, and pays its holders what is left', () => {
    const g = bidding();
    month(g);
    g.creditCrunch = 6;
    month(g);
    expect(holdingOf(g, FIRM)!.status).toBe('holding');
    Object.assign(g, { year: 1875, month: 3, creditCrunch: 0 });
    holdingsMonth(g, []);
    expect(holdingOf(g, FIRM)!.status).toBe('selling');
    // The offer comes the month after the news that it is selling.
    expect(saleOf(g, FIRM)).toBeNull();
    month(g);
    const s = saleOf(g, FIRM)!;
    expect(s.price).toBeLessThan(g.companies[s.railroad]!.price);
    const next = railStep(g, { type: 'holdingBlock', firm: FIRM });
    expect(next.companies[s.railroad]!.controller).toBe(PLAYER);
    expect(next.holdings[s.railroad]).toBe((g.holdings[s.railroad] ?? 0) + s.shares);
    const co = holdingOf(next, FIRM)!;
    for (let i = 0; i < 40 && !co.ended; i++) month(next);
    expect(co.ended).toBe(true);
    expect(next.companies[OTHER]!.stakes[FIRM] ?? 0).toBe(0);
  });

  it('comes through a save', () => {
    const g = bidding();
    const back = readSave(JSON.parse(JSON.stringify(makeSave(g))));
    expect(back!.holdingCos).toEqual(g.holdingCos);
  });
});
