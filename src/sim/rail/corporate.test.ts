import { describe, expect, it } from 'vitest';
import { findRoute, routeMiles } from './network';
import { REGAUGE_MONTHS, regaugeProblem } from './gauge';
import { mergerProblem, mergerTerms } from './merger';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { WORKS } from './works';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run the given roads, hold most of their shares, and they have money. */
function running(ids: string[], seed = 4): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  for (const id of ids) {
    const c = g.companies[id]!;
    c.controller = 'player';
    c.treasury = 30_000_000;
    c.stakes = {};
    g.holdings[id] = Math.round(c.shares * 0.6);
  }
  g.cash = 5_000_000;
  return g;
}

describe('one of your roads buys another', () => {
  it('takes the track, the debts and the treasury, and the other company is gone', () => {
    const g = running(['ny-central', 'hudson-river']);
    const before = worldOf(g).network;
    const centralMiles = routeMiles(before.railroads.get('ny-central')!);
    const hudsonMiles = routeMiles(before.railroads.get('hudson-river')!);
    const bonds = g.companies['ny-central']!.bonds + g.companies['hudson-river']!.bonds;
    const terms = mergerTerms(g, 'ny-central', 'hudson-river')!;
    const next = railStep(g, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'shares' });
    expect(next).not.toBe(g);
    expect(next.companies['hudson-river']).toBeUndefined();
    expect(next.holdings['hudson-river']).toBeUndefined();
    const { network } = worldOf(next);
    expect(network.railroads.has('hudson-river')).toBe(false);
    expect(routeMiles(network.railroads.get('ny-central')!)).toBe(centralMiles + hudsonMiles);
    expect(next.companies['ny-central']!.bonds).toBe(bonds);
    expect(next.companies['ny-central']!.shares).toBe(g.companies['ny-central']!.shares + terms.newShares);
    // New York to Utica is now one company's road.
    expect(findRoute(network, 'new-york', 'utica')!.legs.map((l) => l.railroad)).toEqual(['ny-central']);
    // And the game carries on without it.
    expect(run(next, 3).finished).toBe(false);
  });

  it('pays you cash for your own shares when it pays in cash', () => {
    const g = running(['ny-central', 'hudson-river']);
    const terms = mergerTerms(g, 'ny-central', 'hudson-river')!;
    const next = railStep(g, { type: 'absorb', buyer: 'ny-central', target: 'hudson-river', payment: 'cash' });
    expect(next.cash).toBe(g.cash + terms.toYou);
    expect(next.companies['ny-central']!.treasury).toBeCloseTo(g.companies['ny-central']!.treasury - terms.price + g.companies['hudson-river']!.treasury, -1);
    expect(next.notoriety).toBeGreaterThan(g.notoriety);
  });

  it('refuses roads you do not run, roads of another gauge, and cash it does not have', () => {
    const g = running(['ny-central', 'hudson-river']);
    expect(mergerProblem(g, 'ny-central', 'harlem', 'shares')).toMatch(/both/);
    const erie = running(['ny-central', 'erie']);
    expect(mergerProblem(erie, 'ny-central', 'erie', 'shares')).toMatch(/gauge/);
    g.companies['ny-central']!.treasury = 0;
    expect(mergerProblem(g, 'ny-central', 'hudson-river', 'cash')).toMatch(/cash/);
  });
});

describe('changing gauge', () => {
  it('moves the Erie to standard gauge after months of work, ending its gauge breaks', () => {
    let g = running(['erie']);
    expect(worldOf(g).network.railroads.get('erie')!.gauge).toBe('broad');
    expect(regaugeProblem(g, 'erie', 'broad')).toMatch(/Already/);
    g = railStep(g, { type: 'regauge', railroad: 'erie', gauge: 'standard' });
    expect(g.regauges).toHaveLength(1);
    const treasury = g.companies['erie']!.treasury;
    g = run(g, REGAUGE_MONTHS - 1);
    expect(worldOf(g).network.railroads.get('erie')!.gauge).toBe('broad');
    g = run(g, 1);
    expect(worldOf(g).network.railroads.get('erie')!.gauge).toBe('standard');
    expect(g.regauges).toHaveLength(0);
    expect(g.companies['erie']!.treasury).toBeLessThan(treasury);
    expect(findRoute(worldOf(g).network, 'new-york', 'cleveland')?.gaugeBreaks ?? []).not.toContain('dunkirk');
  });
});

describe('your construction company takes any contract', () => {
  it('bills works, upgrades and gauge changes at a markup and pays you the margin', () => {
    let g = running(['erie', 'ny-central', 'harlem']);
    g = railStep(g, { type: 'organizeShell', name: 'Credit Mobilier' });
    const cash = g.cash;
    const seg = worldOf(g).network.railroads.get('harlem')!.segments[0]!;
    g = railStep(g, { type: 'upgrade', railroad: 'harlem', from: seg.from, to: seg.to, kind: 'double', markup: '20' });
    g = railStep(g, { type: 'orderWork', railroad: 'ny-central', city: 'buffalo', kind: 'yard', markup: '20' });
    g = railStep(g, { type: 'regauge', railroad: 'erie', gauge: 'standard', markup: '20' });
    expect(g.projects.at(-1)!.spec?.contractor).toBe('shell');
    expect(g.works!.at(-1)!.markup).toBe('20');
    expect(g.regauges!.at(-1)!.markup).toBe('20');
    g = run(g, 2);
    expect(g.cash).toBeGreaterThan(cash);
    expect(Object.keys(g.shell!.skimmed).sort()).toEqual(['erie', 'harlem', 'ny-central']);
    expect(WORKS.yard).toBeDefined();
  });

  it('refuses a markup without a company', () => {
    const g = running(['ny-central']);
    expect(railStep(g, { type: 'orderWork', railroad: 'ny-central', city: 'buffalo', kind: 'yard', markup: '20' })).toBe(g);
  });
});
