import { describe, expect, it } from 'vitest';
import { citiesServed } from './network';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { siteProblem, workCost, workProblem, worksBoost, worksCostFactor, WORKS } from './works';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run the first railroad, with a year of results and money in its treasury. */
function yours(): { g: RailGameState; id: string; big: string } {
  let g = run(newRailGame(SCENARIO, 5), 12);
  g = structuredClone(g);
  const { network } = worldOf(g);
  const rr = network.scenario.railroads.find((r) => r.segments.length > 2)!;
  g.companies[rr.id]!.controller = 'player';
  g.companies[rr.id]!.treasury = 3_000_000;
  const big = [...citiesServed(rr)].sort((a, b) => network.cities.get(b)!.population - network.cities.get(a)!.population)[0]!;
  return { g, id: rr.id, big };
}

describe('works along the line', () => {
  it('only goes where the place suits it', () => {
    const { network } = worldOf(newRailGame(SCENARIO, 1));
    const inland = network.scenario.cities.find((c) => !c.port)!;
    expect(siteProblem(inland, 'docks')).toMatch(/water/);
    const small = network.scenario.cities.find((c) => c.population < 20_000)!;
    expect(siteProblem(small, 'station')).not.toBeNull();
  });

  it('prices a work by the business it brings, with a floor', () => {
    const { g, id, big } = yours();
    expect(workCost(g, id, big, 'station')).toBeGreaterThanOrEqual(WORKS.station.floor);
    expect(workCost(g, id, big, 'yard')).toBeGreaterThanOrEqual(WORKS.yard.floor);
  });

  it('builds a station over months and then lifts passenger revenue', () => {
    const { g, id, big } = yours();
    expect(workProblem(g, id, big, 'station')).toBeNull();
    let s = railStep(g, { type: 'orderWork', railroad: id, city: big, kind: 'station' });
    expect(s.works!.filter((w) => w.railroad === id && !w.owner)).toHaveLength(1);
    expect(workProblem(s, id, big, 'station')).toMatch(/under way/);
    s = run(s, WORKS.station.months + 1);
    expect((s.works ?? []).filter((w) => w.railroad === id)).toHaveLength(0);
    // Another road may have come in on it before it was done.
    expect(s.facilities).toContainEqual(expect.objectContaining({ railroad: id, city: big, kind: 'station' }));
    expect(worksBoost(s, worldOf(s).network, id).passengers).toBeGreaterThan(1);
    expect(workProblem(s, id, big, 'station')).toMatch(/built/);
  });

  it('caps yards on a road and saves running costs', () => {
    const { g, id } = yours();
    const s = structuredClone(g);
    const cities = citiesServed(worldOf(s).network.railroads.get(id)!);
    s.facilities = cities.slice(0, 3).map((city) => ({ railroad: id, city, kind: 'yard' as const }));
    expect(worksCostFactor(s, id)).toBeCloseTo(1 - 3 * WORKS.yard.saving!);
    const fourth = cities[3];
    if (fourth) expect(workProblem(s, id, fourth, 'yard')).toMatch(/no more than/);
  });

  it('refuses works on a road you do not run', () => {
    const { g, id, big } = yours();
    g.companies[id]!.controller = 'someone-else';
    expect(railStep(g, { type: 'orderWork', railroad: id, city: big, kind: 'station' })).toBe(g);
  });
});
