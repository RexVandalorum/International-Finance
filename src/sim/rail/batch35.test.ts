import { describe, expect, it } from 'vitest';
import { exchangeOf } from './exchange';
import { orderProblem, runOrders, trimSellOrders, type StandingOrder } from './orders';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { shortProblem } from './street';
import { siteProblem, WORK_KINDS } from './works';
import { worldOf } from './railGame';

const fresh = (): RailGameState => {
  const g = structuredClone(newRailGame('trunk-lines-1865', 5, { name: 'Josiah Harkness' }));
  g.cash = 5e6;
  return g;
};
const order = (o: Partial<StandingOrder>) => ({ market: 'exchange' as const, asset: 'gold', side: 'buy' as const, qty: 1, type: 'limit' as const, good: 'gtc' as const, ...o });

describe('a short on the Exchange', () => {
  it('cannot sit beside an order to buy the same thing', () => {
    let g = fresh();
    const p = exchangeOf(g).prices['gold']!;
    g = railStep(g, { type: 'placeOrder', order: order({ limit: p * 0.9 }) });
    expect(g.orders).toHaveLength(1);
    expect(shortProblem(g, 'gold', 2)).toMatch(/cancel that/);
    g.orders = [];
    g = railStep(g, { type: 'sellShort', id: 'gold', lots: 2 });
    expect(exchangeOf(g).short?.['gold']?.lots).toBe(2);
    expect(orderProblem(g, order({ limit: p * 0.9 }))).toMatch(/cover order/);
  });

  it('is bought back by a cover order when the price comes to it, and the order goes with the short', () => {
    let g = fresh();
    g = railStep(g, { type: 'sellShort', id: 'gold', lots: 3 });
    const p = exchangeOf(g).prices['gold']!;
    expect(orderProblem(g, order({ side: 'cover', qty: 4, limit: p * 0.9 }))).toMatch(/short only 3/);
    expect(orderProblem(g, order({ side: 'cover', qty: 3, limit: p * 1.1 }))).toMatch(/already at or below/);
    g = railStep(g, { type: 'placeOrder', order: order({ side: 'cover', qty: 3, limit: p * 0.9 }) });
    expect(g.orders).toHaveLength(1);
    g.exchange = structuredClone(exchangeOf(g));
    g.exchange.prices['gold'] = p * 0.85;
    runOrders(g, g.news);
    expect(exchangeOf(g).short?.['gold']).toBeUndefined();
    expect(g.orders).toHaveLength(0);
    expect(g.news.at(-1)!.text).toMatch(/close your short/);
  });

  it('a stop cover waits for the price to rise, and is struck if the short is closed by hand', () => {
    let g = fresh();
    g = railStep(g, { type: 'sellShort', id: 'gold', lots: 2 });
    const p = exchangeOf(g).prices['gold']!;
    g = railStep(g, { type: 'placeOrder', order: order({ side: 'cover', qty: 2, type: 'stop', stop: p * 1.1 }) });
    expect(g.orders).toHaveLength(1);
    g = railStep(g, { type: 'coverShort', id: 'gold', lots: 2 });
    trimSellOrders(g, g.news);
    expect(g.orders).toHaveLength(0);
    expect(g.news.at(-1)!.text).toMatch(/strikes the cover order/);
  });

  it('a cover is refused on something you are not short of', () => {
    const g = fresh();
    expect(orderProblem(g, order({ side: 'cover', limit: 1 }))).toMatch(/not short/);
  });
});

describe('works along the line', () => {
  it('no longer offer mills and factories', () => {
    expect(WORK_KINDS).not.toContain('mills');
    const city = [...worldOf(fresh()).network.cities.values()][0]!;
    expect(siteProblem(city, 'mills')).toMatch(/do not build/);
  });
});
