import type { LegislatureInfo } from '../politics';
import type { StateFacts } from '../states';
import type { City, Industry, Railroad, RailScenario, Segment } from '../types';
import type { WorldWaters } from './waters';
import { WORLD_COINS } from '../money';

// The maps of the wider world, for the sandbox. Each is written as short
// tables (europe.ts and its neighbors) and turned into a scenario here: the
// freight a town sends out is reckoned from its size and what it is known
// for, on the same footing as the trunk line map, and each railroad of
// history gets its miles from the map and its capital from its miles.

/** The years the towns' populations are given for. */
export const WORLD_CENSUS_YEARS = [1850, 1870, 1890, 1910];

export interface WorldStateSource {
  /** What its government is called. */
  house: string;
  price: number;
  base: number;
  /** State aid a mile, where a government gave it. */
  aid?: number;
  /** Thousands of people about 1860, 1870 and 1880. */
  people: [number, number, number];
  foreign: number;
  towns: number;
  trades: string;
  /** Who held the seats, as in partyRecord.ts. */
  parties: string;
}

/** A town: id, name, state, latitude, longitude, thousands of people in its map's census years, what it is known for (see traits below), and a note. */
export type WorldCity = [string, string, string, number, number, number[], string, string];
/** A railroad: id, name, short name, gauge, year chartered, and its lines, as "a>b>c b>d". */
export type WorldRoad = [string, string, string, 'standard' | 'broad', number, string];

export interface WorldMapSource {
  id: string;
  /** Put before every town's id, so no two maps share one. */
  prefix: string;
  region: string;
  startYear: number;
  endYear: number;
  /** The years its towns are counted for, where they are not WORLD_CENSUS_YEARS. */
  censusYears?: number[];
  /** What the grain cars carry here. */
  freight: string;
  /** How much people travel, against the American East. */
  passengers: number;
  /** The body that stands where Congress does. */
  national: LegislatureInfo;
  /** The money its railroads were paid in (money.ts). */
  coin?: keyof typeof WORLD_COINS;
  gauge: { standard: string; broad: string; standardLabel?: string; broadLabel: string };
  states: Record<string, WorldStateSource>;
  cities: WorldCity[];
  roads: WorldRoad[];
}

const INDUSTRIES: Industry[] = ['oil', 'coal', 'iron', 'lumber', 'salt', 'stockyards', 'phosphate', 'tobacco', 'mills', 'resort'];
/** What each kind of works sends out when no figure is given, in thousands of tons. */
const WORKS_SHIP: Record<Industry, City['ships']> = {
  oil: { merchandise: 90 }, coal: { coal: 250 }, iron: { merchandise: 90 }, lumber: { merchandise: 60 }, salt: { merchandise: 40 },
  stockyards: { livestock: 120 }, phosphate: { merchandise: 60 }, tobacco: { merchandise: 25 }, mills: { merchandise: 40 }, resort: { passengers: 60 },
};
const TOKENS = { grain: 'grain', live: 'livestock', coal: 'coal', goods: 'merchandise', passengers: 'passengers' } as const;

/** Railroads wind more than the straight line between towns. */
const WINDING = 1.2;
const STOCK_PER_MILE = 25_000;
const BONDS_PER_MILE = 18_000;

function miles(a: City, b: City): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

/** Thousands of people in a year, drawn between the counts. */
function peopleAt(row: number[], year: number, counts: number[]): number {
  let from = 0;
  while (from < counts.length - 2 && counts[from + 1]! <= year) from++;
  const t = (year - counts[from]!) / (counts[from + 1]! - counts[from]!);
  return row[from]! * Math.pow(row[from + 1]! / row[from]!, t);
}

const DEGREES_TO_BANK = 0.35;
/** The navigable river a town stands on, by its system, so boats run between towns of one river and not of two. */
function waterway(lon: number, lat: number, waters: WorldWaters): string | undefined {
  let best: { system: string; d: number } | undefined;
  for (const r of waters.rivers) {
    if (!r.system) continue;
    for (let i = 1; i < r.points.length; i++) {
      const [ax, ay] = r.points[i - 1]!;
      const [bx, by] = r.points[i]!;
      const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((lon - ax) * (bx - ax) + (lat - ay) * (by - ay)) / l2));
      const d = Math.hypot(lon - ax - t * (bx - ax), lat - ay - t * (by - ay));
      if (d < DEGREES_TO_BANK && (!best || d < best.d)) best = { system: r.system, d };
    }
  }
  return best?.system;
}

function city(src: WorldMapSource, waters: WorldWaters, [id, name, state, lat, lon, people, traits, note]: WorldCity): City {
  const c: City = { id: `${src.prefix}-${id}`, name, state, lat, lon, population: 0, note };
  const k = peopleAt(people, src.startYear, src.censusYears ?? WORLD_CENSUS_YEARS);
  c.population = Math.round(k * 1000 / (k < 20 ? 100 : 1000)) * (k < 20 ? 100 : 1000);
  const ships: NonNullable<City['ships']> = {
    merchandise: Math.round(5.5 * Math.pow(k, 0.72)),
    passengers: Math.round(14 * Math.pow(k, 0.72) * src.passengers),
  };
  const add = (f: keyof typeof ships, n: number) => { ships[f] = (ships[f] ?? 0) + n; };
  const draws: NonNullable<City['draws']> = {};
  for (const t of traits.split(/\s+/).filter(Boolean)) {
    const [word, n] = t.split(':') as [string, string | undefined];
    if (n !== undefined) {
      if (word === 'terminal') c.terminal = Number(n) * 1000;
      else add(TOKENS[word as keyof typeof TOKENS], Number(n));
    } else if (word === 'sea') { c.port = 'sea'; draws.grain = 2; }
    else if (word === 'river') {
      const system = waterway(lon, lat, waters);
      c.port ??= 'river';
      if (system) { c.water = 'river'; c.waterway = system; }
    } else if (word === 'hilly') c.hilly = true;
    else if (word === 'west') c.west = true;
    else if (word === 'town') c.town = true;
    else if ((INDUSTRIES as string[]).includes(word)) {
      const kind = word as Industry;
      c.industry ??= kind;
      if (kind === 'iron') draws.coal = 2;
      for (const [f, tons] of Object.entries(WORKS_SHIP[kind]!) as [keyof typeof ships, number][]) {
        const named = Object.entries(TOKENS).find(([, v]) => v === f)?.[0];
        if (!traits.includes(`${named}:`)) add(f, tons);
      }
    } else throw new Error(`${src.id}: ${id} has an unknown trait ${word}`);
  }
  c.ships = ships;
  if (Object.keys(draws).length) c.draws = draws;
  return c;
}

function railroad(src: WorldMapSource, cities: Map<string, City>, [id, name, short, gauge, chartered, lines]: WorldRoad): Railroad {
  const segments: Segment[] = [];
  const ends = new Set<string>();
  for (const line of lines.split(/\s+/)) {
    const stops = line.split('>').map((s) => `${src.prefix}-${s}`);
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [cities.get(stops[i - 1]!), cities.get(stops[i]!)];
      if (!a || !b) throw new Error(`${src.id}: ${id} runs to a town not on the map, ${stops[i - 1]} to ${stops[i]}`);
      segments.push({ from: a.id, to: b.id, miles: Math.round(miles(a, b) * WINDING) });
    }
    ends.add(stops[0]!).add(stops[stops.length - 1]!);
  }
  const length = segments.reduce((m, s) => m + s.miles, 0);
  const [from, to] = [...ends].slice(0, 2).map((e) => cities.get(e)!.name);
  const round = (n: number) => Math.max(200_000, Math.round(n / 100_000) * 100_000);
  return {
    id: `${src.prefix}-${id}`, name, short, gauge, chartered, control: 'An independent board',
    stock: round(length * STOCK_PER_MILE), bonds: round(length * BONDS_PER_MILE), insiders: 0.15, condition: 0.7, segments,
    blurb: `Chartered in ${chartered}. It runs ${length} miles, between ${from} and ${to}${segments.length > 2 ? ' with its branches' : ''}.`,
  };
}

/** A sandbox map made ready to play. */
export function worldScenario(src: WorldMapSource, waters: WorldWaters): RailScenario {
  const cities = src.cities.map((c) => city(src, waters, c));
  const byId = new Map(cities.map((c) => [c.id, c]));
  return {
    id: src.id, name: src.region, region: src.region, sandboxOnly: true, startYear: src.startYear, endYear: src.endYear, startingCash: 1_000_000,
    census: src.startYear, minFlow: 0.55, ...(src.coin ? { coin: WORLD_COINS[src.coin] } : {}), cities, railroads: src.roads.map((r) => railroad(src, byId, r)), barons: [],
    opening: 'The country is wide and most of it is still to be reached by rail.',
    sourceNote: 'The towns, their sizes, the borders and the railroads follow history in round figures. What each road is worth and what each town ships is reckoned from its miles and its size.',
  };
}

/** The states as the politics desk tells them, with the whole map's under the name of the national body. */
export function worldFacts(src: WorldMapSource, national = 'Congress'): Record<string, StateFacts> {
  const states = Object.entries(src.states);
  const sum = (i: 0 | 1 | 2) => states.reduce((n, [, s]) => n + s.people[i], 0);
  const share = (k: 'foreign' | 'towns') => Math.round(states.reduce((n, [, s]) => n + s[k] * s.people[1], 0) / sum(1));
  return {
    ...Object.fromEntries(states.map(([name, s]) => [name, { people: s.people, foreign: s.foreign, towns: s.towns, trades: s.trades, lean: 0 }])),
    [national]: { people: [sum(0), sum(1), sum(2)], foreign: share('foreign'), towns: share('towns'), trades: 'Everything on the map', lean: 0 },
  };
}

export function worldHouses(src: WorldMapSource, national: Record<string, LegislatureInfo> = { Congress: src.national }): Record<string, LegislatureInfo> {
  return {
    ...Object.fromEntries(Object.entries(src.states).map(([name, s]) => [name, { name: s.house, price: s.price, base: s.base, ...(s.aid ? { aid: s.aid } : {}) }])),
    ...national,
  };
}

/** States opened up lately, by their towns: those a national land grant would serve. */
export function newCountry(src: WorldMapSource): string[] {
  return Object.keys(src.states).filter((s) => {
    const towns = src.cities.filter((c) => c[2] === s);
    return towns.filter((c) => /\bwest\b/.test(c[6])).length * 2 > towns.length;
  });
}
