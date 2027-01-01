import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { citiesServed } from './network';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { facilitiesOf, rivalWorks, stakeIn, stationSharePrice, stationShareProblem, unionStationAt, workProblem, worksBoost, worksMonth, worksUpkeep, WORKS, moveStationShares } from './works';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Two roads you run that both reach one big city, with a year of business and money to spend. */
function twoRoads(): { g: RailGameState; a: string; b: string; city: string } {
  const g = structuredClone(run(newRailGame(SCENARIO, 5), 12));
  const { network } = worldOf(g);
  const roads = network.scenario.railroads;
  for (const ra of roads) {
    for (const rb of roads) {
      if (ra.id >= rb.id) continue;
      const shared = citiesServed(network.railroads.get(ra.id)!).filter((c) => citiesServed(network.railroads.get(rb.id)!).includes(c) && (network.cities.get(c)?.population ?? 0) > 60_000);
      if (!shared.length) continue;
      g.facilities = [];
      g.works = [];
      for (const id of [ra.id, rb.id]) {
        g.companies[id]!.controller = 'player';
        g.companies[id]!.treasury = 3_000_000;
        g.companies[id]!.receivership = 0;
      }
      return { g, a: ra.id, b: rb.id, city: shared[0]! };
    }
  }
  throw new Error('no two roads share a city');
}

describe('union stations', () => {
  it('lets a second road buy an equal share instead of building its own', () => {
    const { g, a, b, city } = twoRoads();
    g.facilities = [{ railroad: a, city, kind: 'station', members: { [a]: 200_000 } }];
    expect(workProblem(g, b, city, 'station')).toMatch(/Buy a share/);
    expect(stationShareProblem(g, b, city)).toBeNull();
    expect(stationSharePrice(g, city)).toBe(100_000);
    const before = { a: g.companies[a]!.treasury, b: g.companies[b]!.treasury };
    const s = railStep(g, { type: 'shareStation', railroad: b, city });
    expect(s).not.toBe(g);
    expect(s.companies[a]!.treasury - before.a).toBeCloseTo(100_000);
    expect(before.b - s.companies[b]!.treasury).toBeCloseTo(100_000);
    const hall = unionStationAt(s, city)!;
    expect(stakeIn(hall, a)).toBeCloseTo(0.5);
    expect(stakeIn(hall, b)).toBeCloseTo(0.5);
    expect(facilitiesOf(s, b)).toHaveLength(1);
    expect(worksBoost(s, worldOf(s).network, b).passengers).toBeGreaterThan(1);
    // Upkeep is split by share.
    const alone = structuredClone(s);
    alone.facilities = [{ railroad: a, city, kind: 'station' }];
    expect(worksUpkeep(s, worldOf(s).network, a)).toBeCloseTo(worksUpkeep(alone, worldOf(alone).network, a) / 2);
    expect(workProblem(s, b, city, 'station')).toMatch(/built/);
    expect(railStep(s, { type: 'shareStation', railroad: b, city })).toBe(s);
  });

  it('keeps the seller\'s invested sum at nothing or more when its station was built before the books counted it', () => {
    const { g, a, b, city } = twoRoads();
    g.facilities = [{ railroad: a, city, kind: 'station', members: { [a]: 200_000 } }];
    g.companies[a]!.invested = 20_000;
    const s = railStep(g, { type: 'shareStation', railroad: b, city });
    expect(s.companies[a]!.invested).toBe(0);
    expect(s.companies[b]!.invested).toBeCloseTo(g.companies[b]!.invested + 100_000);
  });

  it('lets roads build one together and split the bills', () => {
    const { g, a, b, city } = twoRoads();
    let s = railStep(g, { type: 'orderWork', railroad: a, city, kind: 'station' });
    expect(workProblem(s, b, city, 'station')).toMatch(/Join it/);
    s = railStep(s, { type: 'shareStation', railroad: b, city });
    expect(s.works!.find((w) => w.city === city)!.partners).toEqual([b]);
    const cost = s.works!.find((w) => w.city === city)!.cost;
    const news = [] as typeof s.news;
    s = structuredClone(s);
    for (let i = 0; i < WORKS.station.months + 2; i++) worksMonth(s, news, 'month');
    const hall = unionStationAt(s, city)!;
    expect(hall).toBeTruthy();
    expect(hall.members![a]! + hall.members![b]!).toBeCloseTo(cost, -2);
    expect(stakeIn(hall, b)).toBeGreaterThan(0.45);
    expect(stakeIn(hall, b)).toBeLessThan(0.55);
  });

  it('a third road pays the two already in it', () => {
    const { g, a, b, city } = twoRoads();
    g.facilities = [{ railroad: a, city, kind: 'station', members: { [a]: 150_000, [b]: 150_000 } }];
    expect(stationSharePrice(g, city)).toBe(100_000);
    moveStationShares(g, b, a);
    expect(g.facilities[0]!.members).toBeUndefined();
  });

  it('brings rival roads into a station that pays them', () => {
    const { g, a, b, city } = twoRoads();
    g.companies[b]!.controller = 'rival';
    g.facilities = [{ railroad: a, city, kind: 'station' }];
    let joined = false;
    for (let seed = 1; seed < 200 && !joined; seed++) {
      const s = structuredClone(g);
      rivalWorks(s, new Rng(seed), []);
      joined = !!unionStationAt(s, city)?.members?.[b];
    }
    expect(joined).toBe(true);
  });
});

describe('halting a work', () => {
  it('takes the string id a work carries', () => {
    const { g, a, city } = twoRoads();
    const s = railStep(g, { type: 'orderWork', railroad: a, city, kind: 'station' });
    const id = s.works!.find((w) => w.city === city)!.id;
    const halted = railStep(s, { type: 'cancelWork', id });
    expect(halted.works!.some((w) => w.id === id)).toBe(false);
  });
});
