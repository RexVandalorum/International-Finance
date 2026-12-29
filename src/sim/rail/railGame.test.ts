import { homeOf, possessionsValue } from './personal';
import { describe, expect, it } from 'vitest';
import { playMonths } from './testYield';
import { buildNetwork } from './network';
import { haulTaper, operateMonth } from './operations';
import { buyCost, earningsPerShare, newRailGame, operatingRatio, railNetWorth, railStep, trailing, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { buildFlows, candidateRoutes, shareRoutes, waterOpen } from './traffic';

const SCENARIO = 'trunk-lines-1865';
const net = buildNetwork(trunkLines1865);
const flows = buildFlows(net);
const flat = { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 };
const month = (m: number, rates = {}) =>
  operateMonth({ network: net, flows, rates, year: 1865, month: m, years: 0, economy: 1, noise: flat, costLevel: 1 });

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('traffic', () => {
  it('sends Chicago grain east and Pittsburgh coal out', () => {
    const chicagoGrain = flows.filter((f) => f.from === 'chicago' && f.freight === 'grain');
    const toNewYork = chicagoGrain.find((f) => f.to === 'new-york')!;
    const toStLouis = chicagoGrain.find((f) => f.to === 'st-louis');
    expect(toNewYork.volume).toBeGreaterThan(toStLouis?.volume ?? 0);
    expect(flows.some((f) => f.from === 'pittsburgh' && f.freight === 'coal')).toBe(true);
  });

  it('offers competing routes from Chicago to New York and shares them by price', () => {
    const routes = candidateRoutes(net, 'chicago', 'new-york');
    expect(routes.length).toBeGreaterThan(1);
    const shares = shareRoutes(net, routes, 'grain', {});
    expect(shares.reduce((s, o) => s + o.share, 0)).toBeCloseTo(1, 6);
    // Cutting one line's rates wins it more of the traffic.
    const firstRoad = shares[shares.length - 1]!.route.legs[0]!.railroad;
    const before = shares.filter((o) => o.route.legs.some((l) => l.railroad === firstRoad)).reduce((s, o) => s + o.share, 0);
    const cut = shareRoutes(net, routes, 'grain', { [firstRoad]: 0.7 });
    const after = cut.filter((o) => o.route.legs.some((l) => l.railroad === firstRoad)).reduce((s, o) => s + o.share, 0);
    expect(after).toBeGreaterThan(before);
  });

  it('loses through grain to the boats in summer and wins it back in winter', () => {
    expect(waterOpen(1)).toBe(false);
    expect(waterOpen(7)).toBe(true);
    const winter = month(1).results['ny-central']!.revenue.grain / 0.75;
    const summer = month(7).results['ny-central']!.revenue.grain / 0.9;
    // Grain for Boston and New England goes by rail all year, so the boats take a little less than half.
    expect(summer).toBeLessThan(winter * 0.8);
  });

  it('charges less per mile on a long haul', () => {
    expect(haulTaper(100)).toBe(1);
    expect(haulTaper(1000)).toBeLessThan(0.65);
  });

  it('wins traffic for a railroad that cuts its rates', () => {
    const base = month(1).results['erie']!;
    const cut = month(1, { erie: 0.75 }).results['erie']!;
    expect(cut.tonMiles).toBeGreaterThan(base.tonMiles);
  });
});

describe('railroad game', () => {
  it('opens in January 1865 with a year of results and sensible prices', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(g.year).toBe(1865);
    expect(g.month).toBe(1);
    for (const [id, c] of Object.entries(g.companies)) {
      expect(c.results.length, id).toBe(12);
      expect(c.accounts.length, id).toBe(2);
      expect(c.price, id).toBeGreaterThan(5);
      expect(c.price, id).toBeLessThan(300);
      const or = operatingRatio(c.results);
      expect(or, id).toBeGreaterThan(0.5);
      expect(or, id).toBeLessThan(0.95);
    }
    // The Central earns more than the struggling Erie per share.
    expect(earningsPerShare(g.companies['ny-central']!)).toBeGreaterThan(earningsPerShare(g.companies['erie']!));
    // The cash, and the house a man of a million keeps.
    expect(railNetWorth(g)).toBe(1_000_000 + possessionsValue(g));
    expect(homeOf(g.personal!)).toBe('townhouse');
  });

  it('is deterministic for a seed', () => {
    const a = run(newRailGame(SCENARIO, 7), 8);
    const b = run(newRailGame(SCENARIO, 7), 8);
    expect(a).toEqual(b);
  });

  it('buys and sells shares, paying commission and moving the price', () => {
    const g = newRailGame(SCENARIO, 3);
    const price = g.companies['ny-central']!.price;
    const cost = buyCost(g.companies['ny-central']!, 1000);
    const bought = railStep(g, { type: 'buy', railroad: 'ny-central', shares: 1000 });
    expect(bought.holdings['ny-central']).toBe(1000);
    expect(bought.cash).toBeCloseTo(g.cash - cost, 6);
    expect(cost).toBeGreaterThan(price * 1000);
    expect(bought.companies['ny-central']!.price).toBeGreaterThanOrEqual(price);
    const sold = railStep(bought, { type: 'sell', railroad: 'ny-central', shares: 1000 });
    expect(sold.holdings['ny-central']).toBeUndefined();
    expect(sold.cash).toBeLessThan(g.cash);
    // Refused trades return the same state.
    expect(railStep(g, { type: 'sell', railroad: 'ny-central', shares: 10 })).toBe(g);
    expect(railStep(g, { type: 'buy', railroad: 'ny-central', shares: 1_000_000 })).toBe(g);
  });

  it('publishes half-yearly accounts and pays dividends on shares held', () => {
    let g = newRailGame(SCENARIO, 5);
    g = railStep(g, { type: 'buy', railroad: 'pennsylvania', shares: 500 });
    // No private life, so no evening at the faro table muddies the cash.
    g = { ...g, personal: undefined };
    const cashBefore = g.cash;
    g = run(g, 6); // January to June, closing the half after June
    const c = g.companies['pennsylvania']!;
    expect(c.accounts.length).toBe(3);
    const last = c.accounts[c.accounts.length - 1]!;
    expect(last.year).toBe(1865);
    expect(last.half).toBe(1);
    expect(last.net).toBeCloseTo(trailing(c.results, 6).net, -1);
    expect(g.cash).toBeCloseTo(cashBefore + 500 * last.dividend, 6);
  });

  it('runs to December 1880 and stops', async () => {
    const g = await playMonths(newRailGame(SCENARIO, 9), 200);
    expect(g.finished).toBe(true);
    expect(g.year).toBe(1880);
    expect(g.month).toBe(12);
    expect(railStep(g, { type: 'endTurn' })).toBe(g);
    for (const c of Object.values(g.companies)) expect(Number.isFinite(c.price)).toBe(true);
    // Sixteen years take 58 to 86 seconds on GitHub's machines, so the limit leaves room for a slow one.
  }, 150_000);
});
