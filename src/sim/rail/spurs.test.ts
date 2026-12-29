import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, spurJunction, spurProblem, survey, surveySpur, type BuildSpec } from './building';
import { findRoute } from './network';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { HAMLET_PEOPLE, hamletsLocal, STOP_LEVELS, STOP_RULES, TOWNS, townsOnRoute } from './towns';
import { promotedCities, readyToRise, villagePeople } from './promotion';
import { stopLevel } from './building';

const TRUNK = 'trunk-lines-1865';
const NY = 'ny-central-1853';
const spec = (s: Partial<BuildSpec>): BuildSpec => ({ ...DEFAULT_SPEC, ...s });

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Your own company with a Toledo to Detroit line open. */
function withLine(): { game: RailGameState; id: string } {
  let g = railStep(newRailGame(TRUNK, 3), { type: 'found', name: 'Lake Shore Spur Railroad', capital: 800_000, publicShares: 8_000 });
  const id = g.founded[0]!.id;
  g = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit', spec: spec({ stops: 'direct' }) });
  const p = g.projects.find((x) => x.railroad === id)!;
  g = railStep(g, { type: 'bribe', project: p.id });
  g.companies[id]!.treasury += 3_000_000;
  for (let i = 0; i < 30 && g.projects.some((x) => x.railroad === id); i++) g = run(g, 1);
  return { game: g, id };
}

describe('the route slider', () => {
  it('runs from an air line to every hamlet, each dearer and slower than the last', () => {
    const { network } = worldOf({ scenarioId: NY });
    const surveys = STOP_LEVELS.map((l) => survey(network, 'albany', 'syracuse', spec({ stops: l }), 1855)!);
    for (let i = 1; i < surveys.length; i++) {
      expect(surveys[i]!.cost, STOP_LEVELS[i]).toBeGreaterThanOrEqual(surveys[i - 1]!.cost);
      expect(surveys[i]!.months, STOP_LEVELS[i]).toBeGreaterThanOrEqual(surveys[i - 1]!.months);
    }
    expect(surveys[0]!.towns.stops).toEqual([]);
    expect(surveys[4]!.cost).toBeGreaterThan(surveys[0]!.cost * 1.1);
    expect(surveys[4]!.towns.hamlets).toBeGreaterThan(surveys[3]!.towns.hamlets);
    expect(surveys[3]!.towns.stops.length).toBeGreaterThanOrEqual(surveys[2]!.towns.stops.length);
    expect(STOP_RULES.every.pace).toBeLessThan(STOP_RULES.country.pace);
  });

  it('lets the trunk line wars take in villages again, but only when asked', () => {
    const { network } = worldOf({ scenarioId: TRUNK });
    expect(TOWNS.length).toBeGreaterThan(50);
    expect(stopLevel(DEFAULT_SPEC)).toBe('direct');
    expect(survey(network, 'albany', 'syracuse', DEFAULT_SPEC, 1866)!.towns.stops).toEqual([]);
    expect(townsOnRoute(network, 'albany', 'syracuse', 'villages').length).toBeGreaterThan(0);
  });

  it('makes hamlets a gamble on the region', () => {
    const seg = { hamlets: 10, from: 'a', to: 'b', opened: 1866 };
    const start = hamletsLocal(seg, 1866, 1);
    expect(start).toBeCloseTo(10 * HAMLET_PEOPLE * 12, -1);
    expect(hamletsLocal(seg, 1880, 1.5)).toBeGreaterThan(hamletsLocal(seg, 1880, 1));
    expect(hamletsLocal(seg, 1880, 0.8)).toBeLessThan(hamletsLocal(seg, 1880, 1));
  });
});

describe('spurs', () => {
  it('leaves the line where it passes nearest the town and books it to the nearer station', () => {
    const { game, id } = withLine();
    const { network } = worldOf(game);
    const rr = network.railroads.get(id)!;
    expect(rr.segments.length).toBe(1);
    // A town off the middle of the line: Ann Arbor lies west of the Toledo to Detroit road.
    const target = [...network.cities.values()].find((c) => {
      const j = spurJunction(network, rr, c.id);
      return j && Math.min(...j.junction.along) > 10 && j.miles < 60 && !spurProblem(network, rr, game.projects, c.id, game.year);
    });
    expect(target, 'a town near the middle of the line').toBeDefined();
    const s = surveySpur(network, rr, target!.id, spec({ stops: 'direct' }), game.year)!;
    expect(s.miles).toBeLessThan(survey(network, s.from, target!.id, spec({ stops: 'direct' }), game.year)!.miles);
    expect(['toledo', 'detroit']).toContain(s.from);
    expect(spurProblem(network, rr, game.projects, 'toledo', game.year)).toMatch(/already/);

    let g = railStep(game, { type: 'charterSpur', railroad: id, to: target!.id, spec: spec({ stops: 'direct' }) });
    const p = g.projects.find((x) => x.railroad === id)!;
    expect(p.junction).toBeDefined();
    if (p.stage === 'charter') g = railStep(g, { type: 'bribe', project: p.id });
    g.companies[id]!.treasury += 3_000_000;
    for (let i = 0; i < 30 && g.projects.some((x) => x.railroad === id); i++) g = run(g, 1);
    const built = g.built.find((b) => b.railroad === id && b.to === target!.id)!;
    expect(built.junction).toBeDefined();
    const net = worldOf(g).network;
    // The town is reached from both ends of the line by way of the junction, never doubling back.
    for (const end of ['toledo', 'detroit']) {
      const r = findRoute(net, end, target!.id)!;
      expect(r, end).not.toBeNull();
      expect(r.miles).toBeLessThan(built.miles + 60);
    }
  });
});

describe('villages that grow', () => {
  it('become towns at eight thousand, or sooner when a railroad stops there', () => {
    expect(readyToRise(8_200, 4_000, false)).toBe(true);
    expect(readyToRise(3_400, 1_500, false)).toBe(false);
    expect(readyToRise(3_400, 1_500, true)).toBe(true);
    const town = { name: 'Testville', at: [-80, 40] as [number, number], population: 2_000, character: 'growing' as const, trade: 'farming' as const };
    const alone = villagePeople({ built: [], year: 1880, month: 1 }, town, 1865);
    const served = villagePeople({ built: [{ railroad: 'x', from: 'a', to: 'b', miles: 10, stops: ['Testville'], opened: 1866 }], year: 1880, month: 1 }, town, 1865);
    expect(served).toBeGreaterThan(alone);
    const [city] = promotedCities([{ id: 'v-testville', name: 'Testville', at: [-80, 40], population: 5_000, state: 'Ohio', trade: 'farming', year: 1880 }]);
    expect(city!.ships?.grain).toBeGreaterThan(0);
  });

  it('turns a served village into a station on the line, in two divisions', () => {
    let g = newRailGame(NY, 2);
    const { network } = worldOf(g);
    // A line that stops at villages, with one of them ripe to grow.
    const rr = [...network.railroads.values()][0]!;
    const pair = (() => {
      for (const a of network.cities.values()) for (const b of network.cities.values()) {
        if (a.id >= b.id) continue;
        const t = townsOnRoute(network, a.id, b.id, 'villages');
        if (t.length >= 2) return { a: a.id, b: b.id, town: t[1]!.town };
      }
      return null;
    })()!;
    // Early in the game, before the villages on the old roads have grown enough to take the year's two risings.
    g = { ...g, year: 1856, built: [{ railroad: rr.id, from: pair.a, to: pair.b, miles: 80, stops: townsOnRoute(network, pair.a, pair.b, 'villages').map((x) => x.town.name), via: townsOnRoute(network, pair.a, pair.b, 'villages').map((x) => x.town.at), opened: 1854 }] };
    // Push it over the line.
    pair.town.population *= 10;
    try {
      g = run({ ...g, month: 12 }, 1);
      const promoted = g.promoted?.find((p) => p.name === pair.town.name);
      expect(promoted).toBeDefined();
      const net = worldOf(g).network;
      expect(net.cities.has(promoted!.id)).toBe(true);
      const halves = g.built.filter((b) => b.from === promoted!.id || b.to === promoted!.id);
      expect(halves).toHaveLength(2);
      // Other villages on the line may rise the same year; the line's miles are kept whatever the splits.
      expect(g.built.filter((b) => b.railroad === rr.id).reduce((s, b) => s + b.miles, 0)).toBe(80);
      expect(halves.every((b) => !b.stops?.includes(pair.town.name))).toBe(true);
    } finally {
      pair.town.population /= 10;
    }
  });
});
