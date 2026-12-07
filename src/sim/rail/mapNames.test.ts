import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { pointMiles, sameSpot, TOWNS, townByName } from './towns';
import { promotePlaces } from './promotion';

const TRUNK = 'trunk-lines-1865';
const SCENARIOS = ['trunk-lines-1865', 'indiana-1840', 'pacific-race-1864', 'railway-mania-1844', 'ny-central-1853'];
type Pt = [number, number];

// Two villages share the name Princeton: one in Illinois, one between Philadelphia and New York.
describe('villages of the same name', () => {
  it('a stop is read as the one by the line, not its namesake across the country', () => {
    const game = newRailGame(TRUNK, 1);
    const { network } = worldOf(game);
    const phila = network.cities.get('philadelphia')!;
    const ny = network.cities.get('new-york')!;
    const both = TOWNS.filter((t) => t.name === 'Princeton');
    expect(both).toHaveLength(2);
    const jersey = townByName('Princeton', [[phila.lon, phila.lat], [ny.lon, ny.lat]])!;
    expect(jersey.at[0]).toBeGreaterThan(-76);
    const illinois = townByName('Princeton', [-89.4, 41.4])!;
    expect(illinois.at[0]).toBeLessThan(-88);
  });

  it('a village rising in Illinois does not split a line stopping at Princeton, New Jersey', () => {
    let g: RailGameState = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const rr = [...network.railroads.values()][0]!;
    const illinois = TOWNS.find((t) => t.name === 'Princeton' && t.at[0] < -88)!;
    const jersey = TOWNS.find((t) => t.name === 'Princeton' && t.at[0] > -76)!;
    g = { ...g, year: 1870, built: [{ railroad: rr.id, from: 'philadelphia', to: 'new-york', miles: 90, stops: ['Princeton'], via: [jersey.at as Pt], opened: 1866 }] };
    const people = illinois.population;
    illinois.population = 9_000;
    try {
      promotePlaces(g, []);
      const risen = g.promoted?.find((p) => p.name === 'Princeton');
      expect(risen?.at).toEqual(illinois.at);
      // The Jersey line is left whole, still stopping at its own Princeton.
      expect(g.built).toHaveLength(1);
      expect(g.built[0]).toMatchObject({ from: 'philadelphia', to: 'new-york', stops: ['Princeton'] });
    } finally {
      illinois.population = people;
    }
  });

  it('a depot added at Princeton, New Jersey does not make the Illinois one grow as if served', () => {
    let g: RailGameState = newRailGame(TRUNK, 1);
    const { network } = worldOf(g);
    const seg = [...network.railroads.values()].flatMap((r) => r.segments.map((s) => ({ r, s }))).find(({ s }) => s.from === 'philadelphia' || s.to === 'philadelphia')!;
    const illinois = TOWNS.find((t) => t.name === 'Princeton' && t.at[0] < -88)!;
    g = { ...g, year: 1880, upgrades: [{ railroad: seg.r.id, from: seg.s.from, to: seg.s.to, stop: 'Princeton', opened: 1866 }] };
    const people = illinois.population;
    // Enough to rise if served (twice its start and 3,000), not enough on its own.
    illinois.population = 2_000;
    try {
      promotePlaces(g, []);
      expect(g.promoted?.some((p) => p.name === 'Princeton' && p.at[0] === illinois.at[0]) ?? false).toBe(false);
    } finally {
      illinois.population = people;
    }
  });
});

// Names are not ids (see the note in towns.ts). Every scenario is checked, so a village or station added later with a namesake is caught.
describe.each(SCENARIOS)('names on the %s map', (id) => {
  // Each test enters the scenario itself: the village lists change with the game in hand.
  const enter = () => [...worldOf(newRailGame(id, 1)).network.cities.values()];

  it('gives every station its own id', () => {
    const stations = enter();
    expect(new Set(stations.map((c) => c.id)).size).toBe(stations.length);
  });

  it('does not list a station as a village as well', () => {
    const stations = enter();
    const both = TOWNS.filter((t) => stations.some((c) => sameSpot(t, { name: c.name, at: [c.lon, c.lat] })));
    expect(both.map((t) => t.name)).toEqual([]);
  });

  it('keeps namesake villages far enough apart to be told apart by the line they are on', () => {
    enter();
    for (const t of TOWNS) {
      const namesakes = TOWNS.filter((u) => u !== t && u.name === t.name);
      for (const u of namesakes) expect(pointMiles(t.at, u.at), `${t.name}`).toBeGreaterThan(40);
      // Asked for by where it is, the name gives back this very village.
      if (namesakes.length) expect(townByName(t.name, t.at)?.at).toEqual(t.at);
    }
  });
});

describe('namesakes that grow', () => {
  it('both Princetons can become towns, each a station of its own', () => {
    const g: RailGameState = { ...newRailGame(TRUNK, 1), year: 1870 };
    const both = TOWNS.filter((t) => t.name === 'Princeton');
    const people = both.map((t) => t.population);
    for (const t of both) t.population = 9_000;
    try {
      promotePlaces(g, []);
      const risen = (g.promoted ?? []).filter((p) => p.name === 'Princeton');
      expect(risen).toHaveLength(2);
      expect(new Set(risen.map((p) => p.id)).size).toBe(2);
      const ids = [...worldOf(g).network.cities.keys()];
      expect(new Set(ids).size).toBe(ids.length);
    } finally {
      both.forEach((t, i) => { t.population = people[i]!; });
    }
  });
});
