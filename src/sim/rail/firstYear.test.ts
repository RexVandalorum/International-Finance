import { describe, expect, it } from 'vitest';
import { surveyRoute } from './building';
import { firstYearEstimate, newRailGame, railStep, worldOf } from './railGame';

describe('cost sheet for a new charter', () => {
  const g0 = railStep(newRailGame('trunk-lines-1865', 4), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, home: 'Ohio' , publicShares: 2_000});
  const id = g0.founded[0]!.id;

  it('runs a year of traffic on the new line without touching the game', () => {
    expect(firstYearEstimate(g0, id)!.gross).toBe(0);
    expect(firstYearEstimate(g0, 'nowhere')).toBeNull();
    const g = railStep(g0, { type: 'charter', railroad: id, from: 'toledo', to: 'cleveland' });
    const before = JSON.stringify(g);
    const y = firstYearEstimate(g, id)!;
    expect(JSON.stringify(g)).toBe(before);
    expect(y.gross).toBeGreaterThan(0);
    expect(y.net).toBeCloseTo(y.gross - y.expenses - y.interest, -3);
    expect(firstYearEstimate(g, id)).toEqual(y);
  });

  it('splits the bid into track, bridges and depots that add up to it', () => {
    const { network } = worldOf(g0);
    const r = surveyRoute(network, ['toledo', 'cleveland', 'pittsburgh'], undefined, 1865)!;
    for (const l of r.legs) {
      const parts = l.parts!;
      const sum = parts.track + parts.bridges.reduce((t, b) => t + b.cost, 0) + parts.stops;
      expect(Math.abs(sum - l.cost)).toBeLessThanOrEqual(1000);
    }
    expect(r.total.parts!.track).toBe(r.legs.reduce((t, l) => t + l.parts!.track, 0));
  });
});
