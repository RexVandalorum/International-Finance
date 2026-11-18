import { describe, expect, it } from 'vitest';
import { orderProblem, runOrders } from './orders';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { railShortEquity, railShortMonth, railShortProblem } from './railShort';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
const rival = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller !== 'player' && !(g.holdings[id] ?? 0))!;

describe('selling railroad shares short', () => {
  it('sells short, puts up half again, and buys back at a profit when the price falls', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    const after = railStep(g, { type: 'shortRail', railroad: id, shares: 100 });
    const p = after.railShorts![id]!;
    expect(p.shares).toBe(100);
    expect(g.cash - after.cash).toBeCloseTo(p.proceeds / 2);
    expect(railStep(after, { type: 'buy', railroad: id, shares: 100 })).toBe(after);
    const down = structuredClone(after);
    down.companies[id]!.price = after.companies[id]!.price * 0.7;
    expect(railShortEquity(down, id)).toBeGreaterThan(p.deposit);
    const closed = railStep(down, { type: 'coverRail', railroad: id, shares: 100 });
    expect(closed.railShorts?.[id]).toBeUndefined();
    expect(closed.cash).toBeGreaterThan(g.cash);
  });

  it('refuses a road you run or hold, and buys you in when the price runs away', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    g.holdings[id] = 10;
    expect(railShortProblem(g, id, 100)).toMatch(/Sell what you hold/);
    delete g.holdings[id];
    const after = structuredClone(railStep(g, { type: 'shortRail', railroad: id, shares: 100 }));
    after.companies[id]!.price *= 2;
    const news: RailGameState['news'] = [];
    railShortMonth(after, news);
    expect(after.railShorts?.[id]).toBeUndefined();
    expect(news.some((n) => /buys in/.test(n.text))).toBe(true);
  });

  it('takes a cover order and fills it when the price comes down', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    const s = structuredClone(railStep(g, { type: 'shortRail', railroad: id, shares: 100 }));
    const price = s.companies[id]!.price;
    const order = { market: 'rail' as const, asset: id, side: 'cover' as const, qty: 100, type: 'limit' as const, limit: Math.round(price * 0.8), good: 'gtc' as const };
    expect(orderProblem(s, order)).toBeNull();
    expect(orderProblem(s, { ...order, side: 'buy' })).toMatch(/short of it/);
    const placed = structuredClone(railStep(s, { type: 'placeOrder', order }));
    if (placed === s) throw new Error('order not placed');
    placed.companies[id]!.price = price * 0.75;
    const news: RailGameState['news'] = [];
    runOrders(placed, news);
    expect(placed.railShorts?.[id]).toBeUndefined();
  });
});
