import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { WATER_PRICE } from './darkArts';
import { averageCost, healFoundersBasis, newRailGame, PAR, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('the cost of shares in a road you found', () => {
  it('counts your own subscription as bought at par, so the Holdings show a gain', () => {
    const g = structuredClone(newRailGame(trunkLines1865.id, 1, { name: 'Josiah Harkness', background: 'foreign' })) as RailGameState;
    const id = `own-${g.nextId}`;
    const next = railStep(g, { type: 'found', name: 'London Capital Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000 });
    expect(next.holdings[id]).toBe(5_000);
    expect(averageCost(next, id)).toBe(PAR);
  });
  it('counts watered stock at the price you paid for it', () => {
    const g = structuredClone(newRailGame(trunkLines1865.id, 1));
    const c = g.companies['ccc']!;
    c.controller = PLAYER;
    g.holdings['ccc'] = Math.round(c.shares * 0.2);
    g.shareBasis = { ccc: { shares: g.holdings['ccc'], cost: g.holdings['ccc'] * 50 } };
    g.cash = 5_000_000;
    const w = railStep(g, { type: 'waterStock', railroad: 'ccc' });
    const n = w.holdings['ccc']! - g.holdings['ccc'];
    expect(w.shareBasis!['ccc']).toEqual({ shares: g.holdings['ccc'] + n, cost: g.holdings['ccc'] * 50 + n * WATER_PRICE });
  });
  it('mends an old save whose founder shares have no price', () => {
    const g = structuredClone(newRailGame(trunkLines1865.id, 1, { name: 'Josiah Harkness', background: 'foreign' })) as RailGameState;
    const id = `own-${g.nextId}`;
    const next = railStep(g, { type: 'found', name: 'London Capital Railroad', capital: 500_000, home: 'Ohio' , publicShares: 5_000});
    delete next.shareBasis![id];
    expect(averageCost(next, id)).toBeUndefined();
    expect(averageCost(healFoundersBasis(next), id)).toBe(PAR);
  });
});
