import { describe, expect, it } from 'vitest';
import { CROPS, cropFigures, harvest } from './economy';
import { assetIncome, defaulted, exchangeOf, GROUPS, instrument, INSTRUMENTS, listed } from './exchange';
import { orderProblem, runOrders } from './orders';
import { drawRoads, newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const SCENARIO = trunkLines1865.id;
const fresh = (): RailGameState => structuredClone(newRailGame(SCENARIO, 5, { name: 'Josiah Harkness' }));

describe('a sandbox draw of roads', () => {
  it('is random, repeatable, and is the roads the game opens with', () => {
    const a = drawRoads(trunkLines1865, 6, 11);
    expect(a).toHaveLength(6);
    expect(drawRoads(trunkLines1865, 6, 11)).toEqual(a);
    expect(drawRoads(trunkLines1865, 6, 12)).not.toEqual(a);
    const g = newRailGame(SCENARIO, 3, { sandbox: { roads: 6, roadIds: a } });
    expect(Object.keys(g.companies).sort()).toEqual([...a].sort());
  });
});

describe('the Exchange list', () => {
  it('puts every instrument in one group, with corporate bonds apart from governments', () => {
    for (const i of INSTRUMENTS) expect(GROUPS.filter((g) => g.has(i)), i.id).toHaveLength(1);
    expect(INSTRUMENTS.filter((i) => i.kind === 'corporate').length).toBeGreaterThanOrEqual(5);
    expect(new Set(INSTRUMENTS.map((i) => i.id)).size).toBe(INSTRUMENTS.length);
  });

  it('lists an issue only from its year, and a bond in default pays nothing', () => {
    const g = fresh();
    const np = instrument('np-73')!;
    expect(listed(g, np)).toBe(false);
    g.year = 1871;
    expect(listed(g, np)).toBe(true);
    g.cash = 1e7;
    g.exchange = structuredClone(exchangeOf(g));
    g.exchange.held['np-73'] = 10;
    expect(assetIncome(g)).toBeGreaterThan(0);
    g.year = 1875;
    expect(defaulted(g, np)).toBe(true);
    expect(assetIncome(g)).toBe(0);
  });
});

describe('the farm economy', () => {
  it('gives each crop a harvest, and a bigger harvest more to export', () => {
    const g = fresh();
    const wheat = CROPS.find((c) => c.id === 'wheat')!;
    const years = [1865, 1866, 1867, 1868, 1869, 1870, 1871, 1872];
    const figs = years.map((y) => cropFigures(g, wheat, y));
    for (const f of figs) {
      expect(f.production).toBeGreaterThan(0);
      expect(f.harvest).toBeGreaterThanOrEqual(0.7);
      expect(f.harvest).toBeLessThanOrEqual(1.3);
    }
    expect(new Set(figs.map((f) => f.harvest.toFixed(3))).size).toBeGreaterThan(1);
    const coffee = CROPS.find((c) => c.id === 'coffee')!;
    expect(harvest(g, coffee, 1870)).toBe(1);
    expect(cropFigures(g, coffee, 1870).imports).toBeGreaterThan(0);
  });
});

describe('your broker', () => {
  it('fills a limit order when the price comes to it, and not before', () => {
    let g = fresh();
    g.cash = 1e6;
    const gold = exchangeOf(g).prices['gold']!;
    g = railStep(g, { type: 'placeOrder', order: { market: 'exchange', asset: 'gold', side: 'buy', qty: 2, type: 'limit', limit: gold * 0.9, good: 'gtc' } });
    expect(g.orders).toHaveLength(1);
    g.exchange = structuredClone(exchangeOf(g));
    runOrders(g, g.news);
    expect(g.orders).toHaveLength(1);
    g.exchange.prices['gold'] = gold * 0.85;
    runOrders(g, g.news);
    expect(g.orders).toHaveLength(0);
    expect(g.exchange!.held['gold']).toBe(2);
  });

  it('sells on a stop-loss and follows a trailing stop', () => {
    let g = fresh();
    g.cash = 5e6;
    const road = Object.keys(g.companies).find((id) => g.companies[id]!.price > 10)!;
    g = railStep(g, { type: 'buy', railroad: road, shares: 200 });
    const p = g.companies[road]!.price;
    g = railStep(g, { type: 'placeOrder', order: { market: 'rail', asset: road, side: 'sell', qty: 100, type: 'stop', stop: p * 0.9, good: 'gtc' } });
    g = railStep(g, { type: 'placeOrder', order: { market: 'rail', asset: road, side: 'sell', qty: 100, type: 'trailing', trail: 0.1, good: 'month' } });
    expect(g.orders).toHaveLength(2);
    // The price rises: the trail's mark goes up with it, and nothing sells.
    g.companies[road]!.price = p * 1.2;
    runOrders(g, g.news);
    expect(g.orders).toHaveLength(2);
    expect(g.orders![1]!.mark).toBeCloseTo(p * 1.2);
    // It falls back 12% from the top: the trailing stop sells, the stop-loss below still waits.
    g.companies[road]!.price = p * 1.2 * 0.88;
    runOrders(g, g.news);
    expect(g.orders).toHaveLength(1);
    expect(g.holdings[road]).toBe(100);
    g.companies[road]!.price = p * 0.85;
    runOrders(g, g.news);
    expect(g.orders).toHaveLength(0);
    expect(g.holdings[road] ?? 0).toBe(0);
  });

  it('refuses orders that would fill at once or sell what you have not', () => {
    const g = fresh();
    const gold = exchangeOf(g).prices['gold']!;
    expect(orderProblem(g, { market: 'exchange', asset: 'gold', side: 'buy', qty: 1, type: 'limit', limit: gold * 1.1, good: 'gtc' })).toMatch(/market/);
    expect(orderProblem(g, { market: 'exchange', asset: 'gold', side: 'sell', qty: 1, type: 'stop', stop: gold * 0.8, good: 'gtc' })).toMatch(/hold none/);
  });

  it('lets month-only orders lapse at the close', () => {
    let g = fresh();
    g.cash = 1e6;
    const gold = exchangeOf(g).prices['gold']!;
    g = railStep(g, { type: 'placeOrder', order: { market: 'exchange', asset: 'gold', side: 'buy', qty: 1, type: 'limit', limit: gold * 0.5, good: 'month' } });
    g = railStep(g, { type: 'endTurn' });
    expect(g.orders ?? []).toHaveLength(0);
  });
});
