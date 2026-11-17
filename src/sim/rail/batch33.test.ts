import { describe, expect, it } from 'vitest';
import { splitShares } from './board';
import { CHARTER_COST, surveyRoute } from './building';
import { newRailGame, railStep, worldOf } from './railGame';

const SCENARIO = 'trunk-lines-1865';

describe('chartering a road with a line through several cities', () => {
  it('lets a leg for each pair of cities, and charges each state once', () => {
    const g = newRailGame(SCENARIO, 1);
    const id = `own-${g.nextId}`;
    const after = railStep(g, { type: 'found', name: 'Lake Shore and Western', capital: 1_000_000, home: 'Ohio', publicShares: 0, route: { from: 'detroit', via: ['toledo'], to: 'sandusky' } });
    expect(after.projects.filter((p) => p.railroad === id).map((p) => [p.from, p.to])).toEqual([['detroit', 'toledo'], ['toledo', 'sandusky']]);
    // Ohio is the home state; only Michigan needs a charter.
    expect(after.companies[id]!.treasury).toBeCloseTo(1_000_000 - CHARTER_COST, 0);
  });

  it('surveys the route as the sum of its legs, built at once', () => {
    const { network } = worldOf(newRailGame(SCENARIO, 1));
    const r = surveyRoute(network, ['detroit', 'toledo', 'sandusky'])!;
    expect(r.legs).toHaveLength(2);
    expect(r.total.cost).toBeCloseTo(r.legs[0]!.cost + r.legs[1]!.cost);
    expect(r.total.months).toBe(Math.max(r.legs[0]!.months, r.legs[1]!.months));
  });
});

describe('a split', () => {
  it('doubles the shares held back in the treasury, and the orders on the book', () => {
    const g = structuredClone(newRailGame(SCENARIO, 1));
    const id = Object.keys(g.companies)[0]!;
    const c = g.companies[id]!;
    c.treasuryStock = 1_000;
    g.orders = [{ id: 'o1', placed: 0, market: 'rail', asset: id, side: 'sell', qty: 100, type: 'limit', limit: c.price * 2, good: 'gtc' }];
    const limit = g.orders[0]!.limit!;
    splitShares(g, id);
    expect(c.treasuryStock).toBe(2_000);
    expect(g.orders[0]!.qty).toBe(200);
    expect(g.orders[0]!.limit).toBeCloseTo(limit / 2);
  });
});
