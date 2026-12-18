import { describe, expect, it } from 'vitest';
import { CHARTER_COST, CONSTRUCTION_BOND_SHARE, COST_PER_MILE, DEFAULT_SPEC, HILL_FACTOR, MAX_SURVEY_MILES, RECEIVERSHIP_MONTHS, survey, surveyProblem } from './building';
import { PLAYER } from './control';
import { findRoute } from './network';
import { bondRoom, bondTerms, foundingProblem, newRailGame, railStep, receivershipLimit, worldOf, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A new game with a company of your own, founded with $1,000,000: every share yours. */
function withCompany(seed = 1): { game: RailGameState; id: string } {
  const g = railStep(newRailGame(SCENARIO, seed), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 1_000_000 });
  return { game: g, id: g.founded[0]!.id };
}

/** Charter a line and run until the legislature passes it (seeds where it fails are skipped). */
function chartered(game: RailGameState, id: string, from: string, to: string): RailGameState | null {
  const g = run(railStep(game, { type: 'charter', railroad: id, from, to }), 2);
  return g.projects.some((p) => p.railroad === id && p.stage === 'building') ? g : null;
}

describe('surveying', () => {
  const { network } = worldOf({ scenarioId: SCENARIO });

  it('measures a line with some wander and prices it by the mile', () => {
    const s = survey(network, 'cleveland', 'columbus', { ...DEFAULT_SPEC, stops: 'direct' })!;
    expect(s.miles).toBeGreaterThan(130);
    expect(s.miles).toBeLessThan(160);
    expect(s.hilly).toBe(false);
    expect(s.cost).toBeCloseTo(s.miles * COST_PER_MILE, -4);
  });

  it('charges more through the hills', () => {
    const both = survey(network, 'pittsburgh', 'wheeling')!;
    const one = survey(network, 'pittsburgh', 'cleveland')!;
    expect(both.cost / both.miles).toBeCloseTo(COST_PER_MILE * HILL_FACTOR, -3);
    expect(one.cost / one.miles).toBeCloseTo(COST_PER_MILE * (1 + (HILL_FACTOR - 1) / 2), -3);
  });

  it('refuses lines that are too long, already built, or out of reach', () => {
    const nyc = network.railroads.get('ny-central')!;
    expect(surveyProblem(network, nyc, [], 'new-york', 'chicago')).toContain(`${MAX_SURVEY_MILES}`);
    expect(surveyProblem(network, nyc, [], 'cincinnati', 'indianapolis')).toContain('already reaches');
    expect(surveyProblem(network, nyc, [], 'albany', 'albany')).toBeTruthy();
    expect(surveyProblem(network, nyc, [], 'syracuse', 'binghamton')).toBeNull();
  });
});

describe('founding a company', () => {
  it('turns your cash into its treasury and gives you all the shares', () => {
    const before = newRailGame(SCENARIO, 1);
    const { game, id } = withCompany();
    const c = game.companies[id]!;
    expect(game.cash).toBe(before.cash - 1_000_000);
    expect(c.treasury).toBe(1_000_000);
    expect(game.holdings[id]).toBe(c.shares);
    expect(c.controller).toBe(PLAYER);
    expect(worldOf(game).network.railroads.get(id)!.short).toBe('Lake Erie & Western');
  });

  it('refuses a company you cannot pay for, or one with a taken name', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(foundingProblem(g, 'Big Line', 5_000_000)).toBeTruthy();
    expect(foundingProblem(g, 'Erie Railway', 200_000)).toBeTruthy();
    expect(railStep(g, { type: 'found', name: '', capital: 200_000 })).toBe(g);
  });

  it('keeps its shares near what it owns while it has no traffic', () => {
    const { game, id } = withCompany();
    const later = run(game, 3);
    expect(later.companies[id]!.price).toBeGreaterThan(70);
  });
});

describe('building a line', () => {
  it('charters, builds month by month, and opens the track to traffic', () => {
    let found = false;
    for (let seed = 1; seed < 8 && !found; seed++) {
      const { game, id } = withCompany(seed);
      const passed = chartered(game, id, 'toledo', 'detroit');
      if (!passed) continue;
      found = true;
      const p = passed.projects.find((x) => x.railroad === id)!;
      expect(passed.companies[id]!.treasury).toBeLessThanOrEqual(1_000_000 - CHARTER_COST);
      // The capital alone won't pay for it: the contractors stop when the money runs out.
      const stalled = run(passed, Math.ceil(p.miles / 10) + 1);
      expect(stalled.projects.find((x) => x.railroad === id)!.stalled).toBe(true);
      expect(stalled.companies[id]!.receivership).toBe(0);
      // Construction bonds carry it through.
      // Under the charter's limit of twice the share capital: sell stock to the public first, then the bonds.
      const sold = railStep(passed, { type: 'issueStock', railroad: id, shares: 4_000 });
      const g = railStep(sold, { type: 'issueBonds', railroad: id, amount: Math.min(Math.floor((p.cost * CONSTRUCTION_BOND_SHARE) / 1000) * 1000, Math.floor(bondRoom(sold.companies[id]!) / 1000) * 1000) });
      expect(g.companies[id]!.bonds).toBeGreaterThan(0);
      const done = run(g, Math.ceil(p.miles / 10) + 1);
      expect(done.projects.filter((x) => x.railroad === id)).toHaveLength(0);
      expect(done.built.filter((b) => b.railroad === id)).toMatchObject([{ railroad: id, from: 'toledo', to: 'detroit', miles: p.miles }]);
      const c = done.companies[id]!;
      // Everything the contractors billed went into the property, the survey's price and any extras they found.
      expect(c.invested).toBeGreaterThanOrEqual(p.cost);
      expect(c.invested).toBeLessThan(p.cost * 1.3);
      const { network } = worldOf(done);
      expect(network.railroads.get(id)!.segments).toHaveLength(1);
      expect(findRoute(network, 'toledo', 'detroit')).not.toBeNull();
      const after = run(done, 2);
      expect(after.companies[id]!.results.at(-1)!.gross).toBeGreaterThan(0);
    }
    expect(found).toBe(true);
  });

  it('sells construction bonds on a line being built, but not on an empty company past its charter month', () => {
    const { game, id } = withCompany(2);
    game.companies[id]!.charteredAt! -= 1;
    expect(bondTerms(game, id, 500_000)).toBeNull();
    const g = railStep(game, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    const offer = bondTerms(g, id, 1_000_000);
    expect(offer?.security).toBe('construction');
    const sold = railStep(g, { type: 'issueBonds', railroad: id, amount: 1_000_000 });
    expect(sold.companies[id]!.bonds).toBe(1_000_000);
    expect(sold.companies[id]!.treasury).toBeGreaterThan(g.companies[id]!.treasury + 950_000);
    expect(bondTerms(sold, id, 10_000_000)).toBeNull();
  });

  it('lends cheaply against strong earnings', () => {
    const g = newRailGame(SCENARIO, 1);
    const offer = bondTerms(g, 'ny-central', 1_000_000);
    expect(offer?.security).toBe('earnings');
    expect(offer!.rate).toBeLessThanOrEqual(0.08);
  });
});

describe('receivership', () => {
  it('takes a line that cannot carry its floating debt, then reorganises it', () => {
    const { game, id } = withCompany();
    const broke = structuredClone(game);
    const c = broke.companies[id]!;
    c.treasury = -receivershipLimit(c) - 50_000;
    // A line more than half built is worth finishing.
    broke.projects.push({ id: 'p-half', railroad: id, from: 'toledo', to: 'detroit', miles: 60, cost: 1_000_000, spent: 600_000, stage: 'building', monthsLeft: 0 });
    const g = run(broke, 1);
    expect(g.companies[id]!.receivership).toBe(RECEIVERSHIP_MONTHS);
    expect(g.companies[id]!.controller).not.toBe(PLAYER);
    expect(railStep(g, { type: 'issueBonds', railroad: id, amount: 100_000 })).toBe(g);
    const out = run(g, RECEIVERSHIP_MONTHS);
    const oc = out.companies[id]!;
    expect(oc.receivership).toBe(0);
    expect(oc.treasury).toBeGreaterThanOrEqual(0);
    expect(oc.bonds).toBeGreaterThan(receivershipLimit(c));
  });

  it('winds up a company with nothing but a charter when its receivership ends', () => {
    const { game, id } = withCompany();
    const broke = structuredClone(game);
    const c = broke.companies[id]!;
    c.treasury = -receivershipLimit(c) - 50_000;
    const out = run(broke, RECEIVERSHIP_MONTHS + 1);
    expect(out.companies[id]).toBeUndefined();
    expect(out.founded.some((r) => r.id === id)).toBe(false);
  });

  it('never bankrupts the established lines when left alone', () => {
    const g = run(newRailGame(SCENARIO, 3), 60);
    for (const c of Object.values(g.companies)) expect(c.receivership).toBe(0);
  });
});
