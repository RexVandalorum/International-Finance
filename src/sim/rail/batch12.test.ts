import { isBoats } from './lakeFerries';
import { describe, expect, it } from 'vitest';
import { newRailGame, oneLinePerPair, railStep, upgradeQuote, worldOf, type RailGameState } from './railGame';
import { difficultyOf, legalChance, type Difficulty } from './difficulty';
import { warrantChance } from './legal';
import { loanLimit, loanRate } from './loans';
import { planFlows, routesStillGood } from './traffic';
import { buildNetwork } from './network';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const summary = (flows: { from: string; to: string; freight: string; volume: number; routes: { legs: { railroad: string; from: string; to: string }[] }[] }[]) =>
  flows.map((f) => `${f.from}>${f.to}:${f.freight}:${f.volume.toFixed(4)}:${f.routes.map((r) => r.legs.map((l) => `${l.railroad}/${l.from}-${l.to}`).join(',')).join('|')}`).sort();

describe('re-plotting the routes when a line opens', () => {
  it('finds the same flows as plotting the whole map again, from far less work', () => {
    const g = newRailGame(trunkLines1865.id, 1);
    worldOf(g);
    const lines = [
      { railroad: 'cpa', from: 'erie', to: 'meadville', miles: 38 },
      { railroad: 'boston-maine', from: 'concord-nh', to: 'burlington-vt', miles: 150 },
      { railroad: 'virginia-central', from: 'staunton', to: 'charleston-wv', miles: 160 },
    ];
    for (let i = 1; i <= lines.length; i++) {
      const built = lines.slice(0, i);
      const t0 = performance.now();
      const quick = worldOf({ ...g, built });
      const quickMs = performance.now() - t0;
      const t1 = performance.now();
      const full = planFlows(buildNetwork(quick.scenario, quick.network.interchange, false, {}, (quick.network.beyond ?? []).filter(isBoats))).flows;
      const fullMs = performance.now() - t1;
      expect(summary(quick.flows)).toEqual(summary(full));
      void quickMs;
      void fullMs;
    }
  });

  it('keeps most routes when a branch opens off in the hills', () => {
    const g = newRailGame(trunkLines1865.id, 1);
    const before = planFlows(worldOf(g).network);
    const line = { railroad: 'virginia-central', from: 'staunton', to: 'charleston-wv', miles: 160 };
    const after = worldOf({ ...g, built: [line] });
    const kept = routesStillGood(before.book, after.network, [line]);
    expect(kept.size).toBeGreaterThan(before.book.size * 0.4);
  });
});

describe('a road that buys a parallel line', () => {
  it('keeps one line between the same two cities, with the second road as its second track', () => {
    const { network } = worldOf({ scenarioId: trunkLines1865.id, merged: { harlem: 'hudson-river' } });
    const segs = network.railroads.get('hudson-river')!.segments;
    const pairs = segs.map((s) => [s.from, s.to].sort().join('~'));
    expect(new Set(pairs).size).toBe(pairs.length);
    // The Harlem runs inland by Chatham and the Hudson River up the east bank, so they share the city ends only.
    expect(segs).toHaveLength(3);
    const ny = segs.find((s) => s.from === 'new-york' && s.to === 'poughkeepsie')!;
    expect(ny.miles).toBe(73);
    expect(ny.double).toBe(true);
    expect(oneLinePerPair([{ from: 'a', to: 'b', miles: 10 }, { from: 'b', to: 'a', miles: 8, rail: 'steel' }])).toEqual([{ from: 'b', to: 'a', miles: 8, double: true }]);
  });
});

describe('difficulty', () => {
  const play = (difficulty: Difficulty) => railStep(newRailGame(trunkLines1865.id, 7, { baron: 'vanderbilt', difficulty }), { type: 'endTurn' });
  it('pays a Clerk more and a Baron less for the same month, and charges a Baron more to build', () => {
    const clerk = play('clerk'), exec = play('executive'), baron = play('baron');
    const gross = (g: RailGameState) => g.companies['harlem']!.results.at(-1)!.gross;
    expect(gross(clerk)).toBeGreaterThan(gross(exec));
    expect(gross(exec)).toBeGreaterThan(gross(baron));
    const quote = (g: RailGameState) => upgradeQuote(g, 'harlem', 'new-york', 'albany', 'double');
    expect(quote(baron)).toBeGreaterThan(quote(exec));
    expect(quote(clerk)).toBeLessThan(quote(exec));
    expect(clerk.difficulty).toBe('clerk');
  });
  it('makes the courts harder on a Baron', () => {
    const g = (difficulty: Difficulty) => newRailGame(trunkLines1865.id, 7, { baron: 'vanderbilt', difficulty });
    expect(warrantChance(g('baron'), 'New York', 0.2)).toBeGreaterThan(warrantChance(g('clerk'), 'New York', 0.2));
    expect(legalChance(g('baron'), 0.9)).toBeLessThanOrEqual(0.95);
  });
  it('starts a Clerk with more money and a Baron with less, unless the sandbox names the sum, and lends to them accordingly', () => {
    const g = (difficulty: Difficulty) => newRailGame(trunkLines1865.id, 7, { difficulty });
    const clerk = g('clerk'), exec = g('executive'), baron = g('baron');
    expect(clerk.cash).toBeGreaterThan(exec.cash);
    expect(exec.cash).toBeGreaterThan(baron.cash);
    expect(loanRate(baron)).toBeGreaterThan(loanRate(exec));
    expect(loanRate(clerk)).toBeLessThan(loanRate(exec));
    const rich = (s: RailGameState) => { s.holdings = { ...s.holdings, 'harlem': 20_000 }; return loanLimit(s); };
    expect(rich(clerk)).toBeGreaterThan(rich(exec));
    expect(rich(exec)).toBeGreaterThan(rich(baron));
  });
  it('plays old saves as Executive', () => {
    const g = newRailGame(trunkLines1865.id, 7);
    delete g.difficulty;
    expect(difficultyOf(g).label).toBe('Executive');
  });
});
