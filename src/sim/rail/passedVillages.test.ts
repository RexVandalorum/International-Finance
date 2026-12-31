import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { enterScenario, getRailScenario, newRailGame, WRITTEN_SCENARIOS, worldOf } from './railGame';
import { VILLAGE_STOPS } from './scenarios/villageStops';
import { deriveVillageStops, type ScenarioStops } from './villageStops';
import { GROWTH, TOWNS, townByName, townsLocal } from './towns';
import { villagePeople } from './promotion';

// The old roads of every map stop at the villages they run by. The table in
// scenarios/villageStops.ts is worked out from the map; when towns, villages,
// rivers or the roads themselves change, write it again with
//   UPDATE_VILLAGE_STOPS=1 npx vitest run src/sim/rail/passedVillages.test.ts

const FILE = new URL('./scenarios/villageStops.ts', import.meta.url);
const round = (n: number) => Math.round(n * 1000) / 1000;

function derived(): Record<string, ScenarioStops> {
  const all: Record<string, ScenarioStops> = {};
  for (const [id, s] of Object.entries(WRITTEN_SCENARIOS)) {
    if (!s.railroads.length) continue;
    enterScenario(id);
    const stops = deriveVillageStops(s);
    for (const road of Object.values(stops)) for (const st of Object.values(road)) st.via = st.via.map(([x, y]) => [round(x), round(y)]);
    if (Object.keys(stops).length) all[id] = stops;
  }
  return all;
}

function source(all: Record<string, ScenarioStops>): string {
  const lines = [
    "import type { ScenarioStops } from '../villageStops';",
    '',
    '// The villages the roads of each map already stop at when a game opens, by road and stretch (from>to),',
    '// with the line bent through them. Written by passedVillages.test.ts from the map: do not edit by hand.',
    'export const VILLAGE_STOPS: Record<string, ScenarioStops> = {',
  ];
  for (const [id, roads] of Object.entries(all)) {
    lines.push(`  '${id}': {`);
    for (const [road, stretches] of Object.entries(roads)) {
      lines.push(`    '${road}': {`);
      for (const [key, st] of Object.entries(stretches)) {
        lines.push(`      '${key}': { stops: ${JSON.stringify(st.stops).replace(/'/g, "\\'").replace(/"/g, "'")}, via: ${JSON.stringify(st.via)} },`);
      }
      lines.push('    },');
    }
    lines.push('  },');
  }
  lines.push('};', '');
  return lines.join('\n');
}

describe('old roads stop at the villages they pass', () => {
  it('the written table matches the map', () => {
    const now = derived();
    if (process.env.UPDATE_VILLAGE_STOPS) {
      writeFileSync(FILE, source(now));
      expect(readFileSync(FILE, 'utf8')).toBe(source(now));
      return;
    }
    expect(VILLAGE_STOPS, 'scenarios/villageStops.ts is out of date: run with UPDATE_VILLAGE_STOPS=1').toEqual(now);
  }, 120_000);

  it('the Detroit and Milwaukee stops at Pontiac and Owosso in the trunk line wars', () => {
    const game = newRailGame('trunk-lines-1865', 1);
    const rr = worldOf(game).network.railroads.get('detroit-milwaukee')!;
    const stops = rr.segments.flatMap((s) => s.stops ?? []);
    expect(stops).toEqual(expect.arrayContaining(['Pontiac', 'Owosso']));
  });

  it('every stop is read back as the village by its own line, and earns its local trade', () => {
    for (const id of Object.keys(VILLAGE_STOPS)) {
      const s = getRailScenario(id);
      const at = new Map(s.cities.map((c) => [c.id, [c.lon, c.lat] as [number, number]]));
      for (const road of s.railroads) for (const seg of road.segments) {
        const listed = VILLAGE_STOPS[id]![road.id]?.[`${seg.from}>${seg.to}`];
        if (!listed) continue;
        expect(seg.stops).toEqual(listed.stops);
        const ends: [[number, number], [number, number]] = [seg.junction?.at ?? at.get(seg.from)!, at.get(seg.to)!];
        for (const [i, name] of listed.stops.entries()) {
          const t = townByName(name, ends);
          expect(t, `${id} ${road.id} ${name}`).toBeDefined();
          // The namesake chosen is the very village the line was bent through.
          expect(listed.via.some((p) => Math.abs(p[0] - t!.at[0]) < 0.01 && Math.abs(p[1] - t!.at[1]) < 0.01), `${id} ${road.id} ${name} #${i}`).toBe(true);
        }
        expect(townsLocal(seg.stops, 0, ends)).toBeGreaterThan(0);
      }
    }
  });
});

describe('old roads run through the stations on their way', () => {
  it('the Cleveland, Painesville and Ashtabula stops at both its namesakes in 1853', () => {
    const game = newRailGame('ny-central-1853', 1);
    const rr = worldOf(game).network.railroads.get('cpa')!;
    expect(rr.segments.map((s) => [s.from, s.to])).toEqual([['erie', 'ashtabula'], ['ashtabula', 'painesville'], ['painesville', 'cleveland']]);
    expect(rr.segments.reduce((t, s) => t + s.miles, 0)).toBe(95);
  });

  it('a second track laid on the whole stretch in an older save is on every piece', () => {
    const game = newRailGame('ny-central-1853', 1);
    const old = { ...game, upgrades: [{ railroad: 'cpa', from: 'erie', to: 'cleveland', double: true, opened: 1853 }] } as typeof game;
    const rr = worldOf(old).network.railroads.get('cpa')!;
    expect(rr.segments.every((s) => s.double)).toBe(true);
  });

  it('a stretch cut away in an older save takes its pieces with it', () => {
    const game = newRailGame('ny-central-1853', 1);
    const old = { ...game, cut: { cpa: ['cleveland~erie'] } } as typeof game;
    const rr = worldOf(old).network.railroads.get('cpa');
    expect(rr?.segments ?? []).toHaveLength(0);
  });
});

describe('villages on the old roads grow as on new ones', () => {
  it('a village the Detroit and Milwaukee stops at counts as served from the first day', () => {
    const g = newRailGame('trunk-lines-1865', 1);
    const owosso = TOWNS.find((t) => t.name === 'Owosso')!;
    const now = { ...g, year: 1875, month: 1 };
    const served = villagePeople(now, owosso, 1865, worldOf(g).network);
    // Without a railroad it would grow at half its pace.
    const unserved = owosso.population * (1 + GROWTH[owosso.character] / 2) ** 10;
    expect(served).toBeGreaterThan(unserved * 1.2);
  });

  it('a village grown into a town breaks the old road there, and the road stops at the new station', () => {
    const g = newRailGame('trunk-lines-1865', 1);
    const owosso = TOWNS.find((t) => t.name === 'Owosso')!;
    const before = worldOf(g).network.railroads.get('detroit-milwaukee')!.segments;
    const miles = before.reduce((s, x) => s + x.miles, 0);
    const grown = { ...g, upgrades: [{ railroad: 'detroit-milwaukee', from: 'detroit', to: 'grand-rapids', double: true, opened: 1866 }], promoted: [{ id: 'v-owosso', name: 'Owosso', at: owosso.at, population: 3_500, state: 'Michigan', trade: owosso.trade, year: 1872 }] } as typeof g;
    const after = worldOf(grown).network.railroads.get('detroit-milwaukee')!.segments;
    expect(after.map((s) => [s.from, s.to])).toEqual([['detroit', 'v-owosso'], ['v-owosso', 'grand-rapids'], ['grand-rapids', 'grand-haven']]);
    expect(after[0]!.stops).toEqual(['Pontiac']);
    expect(after[1]!.stops).toEqual(['Ionia']);
    expect(after.reduce((s, x) => s + x.miles, 0)).toBe(miles);
    // A second track laid before the town rose is on both halves.
    expect(after.slice(0, 2).every((s) => s.double)).toBe(true);
  });
});
