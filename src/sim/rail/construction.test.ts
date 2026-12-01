import { townsOnRoute } from './towns';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, PAYMENT_PREMIUM, QUALITY, specProblem, steelPremium, survey, type BuildSpec } from './building';
import { newRailGame, railStep, upgradeProblem, upgradeQuote, worldOf, type RailGameState } from './railGame';
import { operateMonth } from './operations';

const SCENARIO = 'trunk-lines-1865';
const { network } = worldOf({ scenarioId: SCENARIO });
const spec = (s: Partial<BuildSpec>): BuildSpec => ({ ...DEFAULT_SPEC, ...s });

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Your own company, with a Toledo–Detroit line chartered and building under this spec. */
function building(s: Partial<BuildSpec>, seed = 3): { game: RailGameState; id: string } | null {
  let g = railStep(newRailGame(SCENARIO, seed), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 8_000 });
  const id = g.founded[0]!.id;
  g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit', spec: spec(s) });
  const p = g.projects.find((x) => x.railroad === id)!;
  g = railStep(g, { type: 'bribe', project: p.id });
  g = run(g, 2);
  return g.projects.some((x) => x.railroad === id && x.stage === 'building') ? { game: g, id } : null;
}

describe('contractors and construction choices', () => {
  it('prices the options', () => {
    const base = survey(network, 'cleveland', 'columbus')!;
    expect(survey(network, 'cleveland', 'columbus', spec({ double: true }))!.cost).toBeGreaterThan(base.cost * 1.5);
    expect(survey(network, 'cleveland', 'columbus', spec({ quality: 'cheap' }))!.cost).toBeCloseTo(base.cost * QUALITY.cheap.cost, -4);
    expect(survey(network, 'cleveland', 'columbus', spec({ payment: 'stock' }))!.cost).toBeCloseTo(base.cost * PAYMENT_PREMIUM.stock, -4);
    const direct = survey(network, 'albany', 'syracuse', spec({ stops: 'direct' }))!;
    const towns = survey(network, 'albany', 'syracuse', spec({ stops: 'villages' }))!;
    // The trunk line wars run straight unless the builder chooses the villages, which bend and dear the line.
    expect(direct.towns.stops).toEqual([]);
    expect(towns.towns.stops.length).toBeGreaterThan(0);
    expect(towns.miles).toBeGreaterThan(direct.miles);
    expect(towns.cost).toBeGreaterThan(direct.cost);
  });

  it('makes steel dear at first and cheaper every year', () => {
    expect(specProblem(spec({ rail: 'steel' }), 1866)).toMatch(/steel/);
    expect(specProblem(spec({ rail: 'steel' }), 1868)).toBeNull();
    expect(steelPremium(1867)).toBeGreaterThan(steelPremium(1875));
    expect(steelPremium(1880)).toBeGreaterThan(0);
  });

  it('lets mountain men through the hills for less, and fast gangs build faster', () => {
    const local = survey(network, 'pittsburgh', 'wheeling')!;
    const crocker = survey(network, 'pittsburgh', 'wheeling', spec({ contractor: 'crocker' }))!;
    const casement = survey(network, 'cleveland', 'columbus', spec({ contractor: 'casement' }))!;
    expect(crocker.cost).toBeLessThan(local.cost);
    expect(casement.months).toBeLessThan(survey(network, 'cleveland', 'columbus')!.months);
  });

  it('pays contractors in bonds without touching the treasury', () => {
    const b = building({ payment: 'bonds' });
    expect(b).not.toBeNull();
    const before = b!.game.companies[b!.id]!;
    const after = run(b!.game, 1).companies[b!.id]!;
    expect(after.bonds).toBeGreaterThan(before.bonds);
    expect(after.bondInterest).toBeGreaterThan(before.bondInterest);
  });

  it('pays contractors in new stock', () => {
    const b = building({ payment: 'stock' });
    expect(b).not.toBeNull();
    const before = b!.game.companies[b!.id]!.shares;
    expect(run(b!.game, 1).companies[b!.id]!.shares).toBeGreaterThan(before);
  });

  it('opens a line in the state it was built to', () => {
    for (const [quality, below] of [['cheap', 0.55], ['first-class', 1.01]] as const) {
      const b = building({ quality, payment: 'bonds', contractor: 'casement' });
      expect(b).not.toBeNull();
      const g = run(b!.game, 12);
      expect(g.built.some((x) => x.railroad === b!.id)).toBe(true);
      expect(g.companies[b!.id]!.condition).toBeLessThan(below);
      if (quality === 'first-class') expect(g.companies[b!.id]!.condition).toBeGreaterThan(0.8);
    }
  });

  it('lets a crooked contractor pad the bill', () => {
    let padded = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const b = building({ contractor: 'bascom', payment: 'bonds' }, seed);
      if (!b) continue;
      const g = run(b.game, 5);
      padded += g.projects.find((x) => x.railroad === b.id)?.padded ?? 0;
    }
    expect(padded).toBeGreaterThan(0);
  });

  it('records the options on the track, and steel costs less to keep up', () => {
    // Bonds carry only so much of a line: the rest in cash.
    const b = building({ rail: 'iron', double: true, stops: 'villages', payment: 'cash', mix: { cash: 0.5, bonds: 0.5, stock: 0 }, contractor: 'casement' });
    expect(b).not.toBeNull();
    // Money enough for a double line: this is about what is built, not how it is paid for.
    b!.game.companies[b!.id]!.treasury += 5_000_000;
    const g = run(b!.game, 14);
    const seg = g.built.find((x) => x.railroad === b!.id)!;
    expect(seg.double).toBe(true);
    expect(seg.stops?.length ?? 0).toBe(townsOnRoute(network, seg.from, seg.to, 'villages').length);
    const rr = worldOf(g).network.railroads.get(b!.id)!;
    const withSteel = { ...rr, segments: rr.segments.map((s) => ({ ...s, rail: 'steel' as const })) };
    const month = (r: typeof rr) => {
      const scen = { ...network.scenario, railroads: [r] };
      const net = { ...network, scenario: scen, railroads: new Map([[r.id, r]]) };
      return operateMonth({ network: net, flows: [], rates: {}, year: 1870, month: 6, years: 5, economy: 1, noise: { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 }, costLevel: 1 }).results[r.id]!;
    };
    expect(month(withSteel).upkeep).toBeLessThan(month(rr).upkeep);
  });
});

describe('upgrading track the line already has', () => {
  it('lays a second track on an existing stretch', () => {
    let g = newRailGame(SCENARIO, 5);
    g.companies['harlem']!.controller = 'player';
    g.companies['harlem']!.treasury = 5_000_000;
    g.companies['harlem']!.stakes = {};
    g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.6);
    const seg = worldOf(g).network.railroads.get('harlem')!.segments[0]!;
    expect(seg.double).toBeFalsy();
    expect(upgradeQuote(g, 'harlem', seg.from, seg.to, 'double')).toBeGreaterThan(0);
    g = railStep(g, { type: 'upgrade', railroad: 'harlem', from: seg.from, to: seg.to, kind: 'double' });
    expect(upgradeProblem(g, 'harlem', seg.from, seg.to, 'double')).toMatch(/under way/);
    g = run(g, 24);
    const after = worldOf(g).network.railroads.get('harlem')!.segments.find((s) => s.from === seg.from && s.to === seg.to)!;
    expect(after.double).toBe(true);
  });

  it('waits for steel until 1867', () => {
    const g = newRailGame(SCENARIO, 5);
    const seg = worldOf(g).network.railroads.get('harlem')!.segments[0]!;
    expect(upgradeProblem(g, 'harlem', seg.from, seg.to, 'steel')).toMatch(/1867/);
  });
});
