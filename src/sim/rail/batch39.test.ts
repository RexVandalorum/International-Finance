import { describe, expect, it } from 'vitest';
import { averageCost, newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { positionsSummary } from '../../ui/rail/Orders';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('what you paid for your shares', () => {
  it('keeps the average price through buys and sells, and leaves shorts out of it', () => {
    const g = fresh();
    g.cash = 5_000_000;
    const a = railStep(g, { type: 'buy', railroad: 'erie', shares: 1_000 });
    const avg = averageCost(a, 'erie')!;
    expect(avg).toBeGreaterThan(0);
    const b = railStep(a, { type: 'sell', railroad: 'erie', shares: 400 });
    expect(averageCost(b, 'erie')).toBeCloseTo(avg);
    expect(b.shareBasis!.erie!.shares).toBe(600);
    const c = railStep(b, { type: 'sell', railroad: 'erie', shares: 600 });
    expect(averageCost(c, 'erie')).toBeUndefined();
  });

  it('sums your positions, and flags a short near a buy-in', () => {
    const g = fresh();
    g.cash = 5_000_000;
    const id = Object.keys(g.companies).find((k) => g.companies[k]!.controller !== 'player' && !g.holdings[k])!;
    const s = structuredClone(railStep(g, { type: 'shortRail', railroad: id, shares: 100 }));
    expect(positionsSummary(s).atRisk).toEqual([]);
    s.companies[id]!.price *= 1.6;
    expect(positionsSummary(s).atRisk.length).toBe(1);
    expect(positionsSummary(s).gain).toBeLessThan(0);
  });
});
