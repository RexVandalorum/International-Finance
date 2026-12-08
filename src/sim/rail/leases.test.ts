import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { LEASE_FLOOR, leaseAsk, leasedBy, leaseProblem, leasesMonth, surrenderCost } from './leases';
import { electBoard } from './board';

/** You run the Erie; the Buffalo and State Line, an independent road, meets it at Buffalo. */
function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.cash = 5_000_000;
  g.companies.erie!.controller = PLAYER;
  g.companies.erie!.treasury = 3_000_000;
  return g;
}

describe('leases', () => {
  it('lets a road you run lease a connecting line, not a rival baron\'s', () => {
    const g = game();
    expect(leaseProblem(g, 'erie', 'buffalo-state-line')).toBeNull();
    expect(leaseProblem(g, 'erie', 'hudson-river')).toMatch(/rival/);
    expect(leaseAsk(g, 'buffalo-state-line')).toBeGreaterThanOrEqual(100 * LEASE_FLOOR);
  });

  it('hands the line to the lessee, which keeps its net and pays the rental', () => {
    const g = railStep(game(), { type: 'lease', lessee: 'erie', lessor: 'buffalo-state-line' });
    const l = g.companies['buffalo-state-line']!;
    expect(l.lease?.to).toBe('erie');
    expect(l.controller).toBe(PLAYER);
    expect(leasedBy(g, 'erie')).toEqual(['buffalo-state-line']);
    // A month's earnings on the leased line go to the Erie, less the rental.
    l.results.push({ ...l.results[l.results.length - 1]!, net: 50_000 });
    const e0 = g.companies.erie!.treasury;
    const l0 = l.treasury;
    leasesMonth(g, []);
    const rent = Math.round(l.lease!.rental / 12);
    expect(g.companies.erie!.treasury).toBe(e0 + 50_000 - rent);
    expect(l.treasury).toBe(l0 - 50_000 + rent);
  });

  it('keeps the lessee in charge whoever wins the lessor\'s meeting', () => {
    const g = railStep(game(), { type: 'lease', lessee: 'erie', lessor: 'buffalo-state-line' });
    g.companies['buffalo-state-line']!.controller = 'vanderbilt';
    leasesMonth(g, []);
    expect(g.companies['buffalo-state-line']!.controller).toBe(PLAYER);
    electBoard(g, 'buffalo-state-line', []);
    expect(g.companies['buffalo-state-line']!.controller).toBe(PLAYER);
  });

  it('pays the rental as the lessor\'s dividend', () => {
    let g = railStep(game(), { type: 'lease', lessee: 'erie', lessor: 'buffalo-state-line' });
    const l = g.companies['buffalo-state-line']!;
    const perShare = l.lease!.rental / l.shares;
    while (g.month !== 7) g = railStep(g, { type: 'endTurn' });
    expect(g.companies['buffalo-state-line']!.dividend).toBeCloseTo(perShare, 1);
  });

  it('can be given up for a year\'s rental', () => {
    const g = railStep(game(), { type: 'lease', lessee: 'erie', lessor: 'buffalo-state-line' });
    const cost = surrenderCost(g, 'buffalo-state-line');
    const n = railStep(g, { type: 'surrenderLease', lessor: 'buffalo-state-line' });
    expect(n.companies['buffalo-state-line']!.lease).toBeUndefined();
    expect(n.companies['buffalo-state-line']!.controller).toBe('board');
    expect(n.companies.erie!.treasury).toBe(g.companies.erie!.treasury - cost);
  });
});
