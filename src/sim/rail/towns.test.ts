import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, survey } from './building';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { CITY_SIZE, hasVillageStops, placeKind, stopsSurvey, townPopulation, TOWNS, townsLocal, townsOnRoute, VILLAGES } from './towns';

const TRUNK = 'trunk-lines-1865';
// The trunk line wars run straight between stations; the Central of 1853 still stops at the villages.
const SCENARIO = 'ny-central-1853';
const trunk = () => worldOf(newRailGame(TRUNK, 1)).network;
let network = worldOf(newRailGame(SCENARIO, 1)).network;

/** A short pair of stations with villages between them. */
function routeWithVillages(): [string, string] {
  network = worldOf(newRailGame(SCENARIO, 1)).network;
  const ids = network.scenario.cities.map((c) => c.id);
  for (const a of ids) for (const b of ids) {
    if (a >= b) continue;
    const s = survey(network, a, b);
    if (!s || s.miles > 200) continue;
    if (townsOnRoute(network, a, b, 'villages').length >= 2) return [a, b];
  }
  throw new Error('no route with villages');
}

describe('cities and towns of the trunk line wars', () => {
  it('sorts stations into cities and towns by size', () => {
    const network = trunk();
    const kinds = network.scenario.cities.map((c) => placeKind(c));
    expect(kinds).toContain('city');
    expect(kinds).toContain('town');
    expect(placeKind(network.cities.get('new-york')!)).toBe('city');
    expect(placeKind(network.cities.get('titusville')!)).toBe('town');
    for (const c of network.scenario.cities) expect(placeKind(c) === 'city').toBe(c.population >= CITY_SIZE);
  });

  it('makes the towns on the old map into stations a road can build to', () => {
    const network = trunk();
    for (const id of ['altoona', 'dayton', 'utica', 'joliet', 'parkersburg']) expect(network.cities.get(id)).toBeDefined();
    expect(network.cities.get('parkersburg')!.industry).toBe('oil');
  });

  it('stops at villages only when asked, and makes the biggest of them stations', () => {
    const network = trunk();
    expect(hasVillageStops(TRUNK)).toBe(true);
    expect(TOWNS.length).toBeGreaterThan(0);
    expect(survey(network, 'albany', 'syracuse', DEFAULT_SPEC)!.towns.stops).toEqual([]);
    expect(survey(network, 'albany', 'syracuse', { ...DEFAULT_SPEC, stops: 'villages' })!.towns.stops.length).toBeGreaterThan(0);
    for (const id of ['troy', 'pottsville', 'martinsburg', 'logansport', 'rockford', 'alton', 'ottawa', 'guelph']) expect(network.cities.get(id), id).toBeDefined();
    // A village that became a station leaves the map's village list.
    for (const name of ['Troy', 'Pottsville', 'Logansport', 'Rockford', 'Guelph']) expect(VILLAGES.some((v) => v.name === name), name).toBe(false);
    // Auburn, New York, is off the map: the Central runs by Syracuse and Rochester, not the old Auburn road.
    // Wilmington, Delaware and Trenton, New Jersey are stations on the roads from Philadelphia.
    // And five edge towns stand off the map: Kansas City, Omaha, St. Paul, Nashville and Quebec.
    expect(trunkLines1865.cities.length).toBe(129);
  });

  it('has the county seats of northern Indiana for a line to take in when asked', () => {
    const network = trunk();
    for (const name of ['LaGrange', 'Ligonier', 'Auburn', 'Columbia City', 'Bluffton', 'Hartford City', 'Delphi', 'Winamac', 'Knox', 'Crown Point']) expect(VILLAGES.some((v) => v.name === name), name).toBe(true);
    expect(survey(network, 'logansport', 'lafayette', DEFAULT_SPEC)!.towns.stops).toEqual([]);
    expect(townsOnRoute(network, 'logansport', 'lafayette', 'villages').map((t) => t.town.name)).toContain('Delphi');
    expect(townsOnRoute(network, 'chicago', 'lafayette', 'villages').map((t) => t.town.name)).toContain('Crown Point');
    expect(townsOnRoute(network, 'fort-wayne', 'chicago', 'country').map((t) => t.town.name)).toEqual(expect.arrayContaining(['Columbia City', 'Ligonier', 'Knox']));
  });
});

describe('villages, where a scenario stops at them', () => {
  beforeEach(() => { network = worldOf(newRailGame(SCENARIO, 1)).network; });

  it('gives every village a size, a character and a living from its region', () => {
    expect(TOWNS.length).toBeGreaterThan(100);
    const trades = new Set(TOWNS.map((t) => t.trade));
    expect(trades).toContain('farming');
    expect(trades).toContain('mining');
    for (const t of TOWNS) expect(t.population).toBeLessThan(5_000);
  });

  it('adds miles and cost for each village stop', () => {
    const [a, b] = routeWithVillages();
    const direct = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'direct' })!;
    const villages = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'villages' })!;
    expect(direct.towns.stops).toHaveLength(0);
    expect(villages.towns.stops.length).toBeGreaterThanOrEqual(2);
    expect(villages.miles).toBeGreaterThan(direct.miles);
    expect(villages.cost).toBeGreaterThan(direct.cost);
    expect(villages.towns.business).toBeGreaterThan(0);
  });

  it('details each village stop: people now, business, its own cost and outlook', () => {
    const [a, b] = routeWithVillages();
    const start = network.scenario.startYear;
    const now = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'villages' }, start)!;
    const later = survey(network, a, b, { ...DEFAULT_SPEC, stops: 'villages' }, start + 10)!;
    for (const x of now.towns.stops) {
      expect(x.cost).toBeGreaterThan(x.site);
      expect(x.business).toBeGreaterThan(0);
      expect(x.people).toBeCloseTo(x.town.population, -1);
    }
    const sum = now.towns.stops.reduce((t, x) => t + x.business, 0);
    expect(now.towns.business).toBeCloseTo(sum, 0);
    // Ten years on, a growing village is surveyed with more people than it started with.
    const grew = later.towns.stops.find((x) => x.growth > 0)!;
    expect(grew.people).toBeGreaterThan(grew.town.population);
  });

  it('grows a growing village and shrinks a fading one', () => {
    const growing = TOWNS.find((t) => t.character === 'growing')!;
    const fading = TOWNS.find((t) => t.character === 'fading')!;
    expect(townPopulation(growing, 10)).toBeGreaterThan(growing.population * 1.5);
    expect(townPopulation(fading, 10)).toBeLessThan(fading.population);
    expect(townsLocal([growing.name], 10)).toBeGreaterThan(townsLocal([growing.name], 0));
  });

  it('builds a line that stops at the villages, and earns more local business from them', () => {
    const [a, b] = routeWithVillages();
    const run = (stops: 'direct' | 'villages') => {
      let g: RailGameState = newRailGame(SCENARIO, 9);
      g = structuredClone(g);
      g.cash = 1_000_000;
      g = railStep(g, { type: 'found', name: 'Test Line', capital: 500_000, home: network.cities.get(a)!.state , publicShares: 5_000});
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
    const stopping = run('villages');
    expect(direct.seg?.stops).toBeUndefined();
    expect(stopping.seg?.stops?.length).toBe(stopsSurvey(network, a, b, 'villages').stops.length);
    expect(stopping.seg?.via?.length).toBe(stopping.seg?.stops?.length);
    expect(stopping.local).toBeGreaterThan(direct.local);
  });
});

describe('the Gateway to Chicago villages', () => {
  it('leaves the quarter cut in 2026 off the map, while an old stop at one keeps its village', async () => {
    const { setEra } = await import('./era');
    const { gateway1847 } = await import('./scenarios/gateway1847');
    const { GATEWAY_CUT_VILLAGES } = await import('./scenarios/gatewayTowns');
    const { townByName } = await import('./towns');
    setEra(gateway1847.id);
    const { west, east, south, north } = gateway1847.bounds!;
    const shown = VILLAGES.filter((v) => v.at[0] > west && v.at[0] < east && v.at[1] > south && v.at[1] < north).length;
    expect(shown).toBe(366);
    expect(GATEWAY_CUT_VILLAGES.length).toBe(122);
    for (const c of GATEWAY_CUT_VILLAGES) expect(VILLAGES.some((v) => v.name === c.name && v.at[0] === c.at[0] && v.at[1] === c.at[1])).toBe(false);
    const ypsilanti = townByName('Ypsilanti', [-83.6, 42.24]);
    expect(ypsilanti?.at).toEqual([-83.613, 42.241]);
    setEra(SCENARIO);
  });
});
