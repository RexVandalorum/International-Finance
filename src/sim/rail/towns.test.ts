import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, survey } from './building';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { stopsSurvey, townPopulation, TOWNS, townsLocal, townsOnRoute } from './towns';

const SCENARIO = 'trunk-lines-1865';
const { network } = worldOf(newRailGame(SCENARIO, 1));

/** A pair of cities with towns between them at both levels. */
function routeWithTowns(): [string, string] {
  const ids = network.scenario.cities.map((c) => c.id);
  for (const a of ids) for (const b of ids) {
    if (a >= b) continue;
    const s = survey(network, a, b);
    if (!s || s.miles > 250) continue;
    if (townsOnRoute(network, a, b, 'towns').length >= 1 && townsOnRoute(network, a, b, 'all').length >= 3) return [a, b];
  }
  throw new Error('no route with towns');
}

describe('towns on the way', () => {
  it('gives every town a size and a character', () => {
    expect(TOWNS.length).toBeGreaterThan(100);
    for (const t of TOWNS) {
      expect(t.population).toBeGreaterThan(0);
      expect(['booster', 'growing', 'steady', 'grasping', 'fading']).toContain(t.character);
    }
  });

  it('adds miles and cost for each stop, more with the villages', () => {
    const [a, b] = routeWithTowns();
    const direct = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'direct' })!;
    const towns = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'towns' })!;
    const all = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'all' })!;
    expect(direct.towns.stops).toHaveLength(0);
    expect(towns.miles).toBeGreaterThan(direct.miles);
    expect(towns.cost).toBeGreaterThan(direct.cost);
    expect(all.towns.stops.length).toBeGreaterThan(towns.towns.stops.length);
    expect(all.cost).toBeGreaterThan(towns.cost);
  });

  it('grows a growing town and shrinks a fading one', () => {
    const growing = TOWNS.find((t) => t.character === 'growing')!;
    const fading = TOWNS.find((t) => t.character === 'fading')!;
    expect(townPopulation(growing, 10)).toBeGreaterThan(growing.population * 1.5);
    expect(townPopulation(fading, 10)).toBeLessThan(fading.population);
    expect(townsLocal([growing.name], 10)).toBeGreaterThan(townsLocal([growing.name], 0));
  });

  it('builds a line that stops at the towns, and earns more local business from them', () => {
    const [a, b] = routeWithTowns();
    const run = (stops: 'direct' | 'all') => {
      let g: RailGameState = newRailGame(SCENARIO, 9);
      g = railStep(g, { type: 'found', name: 'Test Line', capital: 500_000, home: network.cities.get(a)!.state } as never);
      const id = g.founded![0]!.id;
      g = structuredClone(g);
      g.companies[id]!.treasury = 20_000_000;
      g.charters = { ...g.charters, [id]: [network.cities.get(a)!.state, network.cities.get(b)!.state] };
      g = railStep(g, { type: 'charter', railroad: id, from: a, to: b, spec: { ...DEFAULT_SPEC, stops } });
      for (let i = 0; i < 60 && g.projects.some((p) => p.railroad === id); i++) g = railStep(g, { type: 'endTurn' });
      for (let i = 0; i < 2; i++) g = railStep(g, { type: 'endTurn' });
      const seg = worldOf(g).network.railroads.get(id)!.segments[0];
      return { seg, local: g.companies[id]!.results.at(-1)!.revenue.local };
    };
    const direct = run('direct');
    const stopping = run('all');
    expect(direct.seg?.stops).toBeUndefined();
    expect(stopping.seg?.stops?.length).toBe(stopsSurvey(network, a, b, 'all').stops.length);
    expect(stopping.seg?.via?.length).toBe(stopping.seg?.stops?.length);
    expect(stopping.local).toBeGreaterThan(direct.local);
  });
});
