import type { Network } from './network';

// The towns and villages between the cities. They are not stations of their
// own, but a line can be bent to stop at them: more miles and more cost, local
// business that grows or shrinks with the town, and sometimes aid bonds voted
// by the citizens. Towns have characters. A booster town votes aid, though not
// every promise is kept; a grasping one holds out for a high price for its
// right of way; a fading one loses people every year.

type Pt = [number, number];

/** Towns on the map that are not stations in the game: for the look of a period map. */
export const PLACES: { name: string; at: Pt }[] = [
  { name: 'Washington', at: [-77.04, 38.9] }, { name: 'Utica', at: [-75.23, 43.1] }, { name: 'Schenectady', at: [-73.94, 42.81] },
  { name: 'Poughkeepsie', at: [-73.92, 41.7] }, { name: 'Newark', at: [-74.17, 40.73] }, { name: 'Trenton', at: [-74.76, 40.22] },
  { name: 'Wilmington', at: [-75.55, 39.74] }, { name: 'Lancaster', at: [-76.31, 40.04] }, { name: 'Reading', at: [-75.93, 40.34] },
  { name: 'Altoona', at: [-78.4, 40.52] }, { name: 'Johnstown', at: [-78.92, 40.33] }, { name: 'Steubenville', at: [-80.63, 40.36] },
  { name: 'Zanesville', at: [-82.01, 39.94] }, { name: 'Dayton', at: [-84.19, 39.76] }, { name: 'Mansfield', at: [-82.52, 40.76] },
  { name: 'Lima', at: [-84.1, 40.74] }, { name: 'Terre Haute', at: [-87.41, 39.47] }, { name: 'Evansville', at: [-87.57, 37.97] },
  { name: 'Louisville', at: [-85.76, 38.25] }, { name: 'Richmond', at: [-84.89, 39.83] }, { name: 'South Bend', at: [-86.25, 41.68] },
  { name: 'Joliet', at: [-88.08, 41.53] }, { name: 'Bloomington', at: [-88.99, 40.48] }, { name: 'Jackson', at: [-84.4, 42.25] },
  { name: 'Ann Arbor', at: [-83.74, 42.28] }, { name: 'Ithaca', at: [-76.5, 42.44] }, { name: 'Auburn', at: [-76.56, 42.93] },
  { name: 'Lockport', at: [-78.69, 43.17] }, { name: 'Meadville', at: [-80.15, 41.64] }, { name: 'Wilkes-Barre', at: [-75.88, 41.25] },
  { name: 'Frederick', at: [-77.41, 39.41] }, { name: 'Hagerstown', at: [-77.72, 39.64] }, { name: 'Parkersburg', at: [-81.56, 39.27] },
  { name: 'Chillicothe', at: [-82.98, 39.33] }, { name: 'Vincennes', at: [-87.53, 38.68] }, { name: 'Galesburg', at: [-90.37, 40.95] },
];

/** Villages and small towns, shown only when zoomed well in. Track is drawn through those on its way. */
export const VILLAGES: { name: string; at: Pt }[] = [
  { name: 'Amsterdam', at: [-74.19, 42.94] },
  { name: 'Little Falls', at: [-74.86, 43.04] },
  { name: 'Rome', at: [-75.46, 43.21] },
  { name: 'Canastota', at: [-75.75, 43.08] },
  { name: 'Lyons', at: [-76.99, 43.06] },
  { name: 'Palmyra', at: [-77.23, 43.06] },
  { name: 'Batavia', at: [-78.19, 43.0] },
  { name: 'Canandaigua', at: [-77.28, 42.89] },
  { name: 'Geneva', at: [-76.98, 42.87] },
  { name: 'Peekskill', at: [-73.92, 41.29] },
  { name: 'Hudson', at: [-73.79, 42.25] },
  { name: 'Kingston', at: [-74.0, 41.93] },
  { name: 'Newburgh', at: [-74.01, 41.5] },
  { name: 'Port Jervis', at: [-74.69, 41.38] },
  { name: 'Owego', at: [-76.26, 42.1] },
  { name: 'Corning', at: [-77.05, 42.14] },
  { name: 'Olean', at: [-78.43, 42.08] },
  { name: 'Salamanca', at: [-78.72, 42.16] },
  { name: 'Susquehanna', at: [-75.6, 41.94] },
  { name: 'Westfield', at: [-79.58, 42.32] },
  { name: 'Coatesville', at: [-75.82, 39.98] },
  { name: 'Huntingdon', at: [-78.01, 40.48] },
  { name: 'Tyrone', at: [-78.24, 40.67] },
  { name: 'Greensburg', at: [-79.54, 40.3] },
  { name: 'Latrobe', at: [-79.38, 40.32] },
  { name: 'Lewistown', at: [-77.57, 40.6] },
  { name: 'Ellicott City', at: [-76.8, 39.27] },
  { name: 'Harpers Ferry', at: [-77.74, 39.32] },
  { name: 'Martinsburg', at: [-77.96, 39.46] },
  { name: 'Grafton', at: [-80.02, 39.34] },
  { name: 'Fairmont', at: [-80.14, 39.48] },
  { name: 'Ashtabula', at: [-80.79, 41.87] },
  { name: 'Painesville', at: [-81.25, 41.72] },
  { name: 'Elyria', at: [-82.11, 41.37] },
  { name: 'Norwalk', at: [-82.62, 41.24] },
  { name: 'Fremont', at: [-83.12, 41.35] },
  { name: 'Bryan', at: [-84.55, 41.47] },
  { name: 'Elkhart', at: [-85.98, 41.68] },
  { name: 'La Porte', at: [-86.72, 41.61] },
  { name: 'Alliance', at: [-81.1, 40.92] },
  { name: 'Canton', at: [-81.38, 40.8] },
  { name: 'Wooster', at: [-81.94, 40.8] },
  { name: 'Crestline', at: [-82.74, 40.79] },
  { name: 'Bucyrus', at: [-82.98, 40.81] },
  { name: 'Upper Sandusky', at: [-83.28, 40.83] },
  { name: 'Plymouth', at: [-86.31, 41.34] },
  { name: 'Valparaiso', at: [-87.06, 41.47] },
  { name: 'Warsaw', at: [-85.85, 41.24] },
  { name: 'Newark', at: [-82.4, 40.06] },
  { name: 'Springfield', at: [-83.81, 39.92] },
  { name: 'Urbana', at: [-83.75, 40.11] },
  { name: 'Xenia', at: [-83.93, 39.68] },
  { name: 'Hamilton', at: [-84.56, 39.4] },
  { name: 'Delaware', at: [-83.07, 40.3] },
  { name: 'Marion', at: [-83.13, 40.59] },
  { name: 'Muncie', at: [-85.39, 40.19] },
  { name: 'Anderson', at: [-85.68, 40.11] },
  { name: 'Kokomo', at: [-86.13, 40.49] },
  { name: 'Logansport', at: [-86.36, 40.75] },
  { name: 'Crawfordsville', at: [-86.87, 40.04] },
  { name: 'Greencastle', at: [-86.86, 39.64] },
  { name: 'Columbus', at: [-85.92, 39.2] },
  { name: 'Seymour', at: [-85.89, 38.96] },
  { name: 'Madison', at: [-85.38, 38.74] },
  { name: 'Lawrenceburg', at: [-84.85, 39.09] },
  { name: 'Aurora', at: [-88.32, 41.76] },
  { name: 'Ottawa', at: [-88.84, 41.35] },
  { name: 'La Salle', at: [-89.09, 41.33] },
  { name: 'Kankakee', at: [-87.86, 41.12] },
  { name: 'Champaign', at: [-88.24, 40.12] },
  { name: 'Decatur', at: [-88.95, 39.84] },
  { name: 'Danville', at: [-87.63, 40.12] },
  { name: 'Lincoln', at: [-89.36, 40.15] },
  { name: 'Jacksonville', at: [-90.23, 39.73] },
  { name: 'Alton', at: [-90.18, 38.89] },
  { name: 'Effingham', at: [-88.54, 39.12] },
  { name: 'Mattoon', at: [-88.37, 39.48] },
  { name: 'Mendota', at: [-89.12, 41.55] },
  { name: 'Princeton', at: [-89.46, 41.37] },
  { name: 'Kewanee', at: [-89.92, 41.25] },
  { name: 'Monmouth', at: [-90.65, 40.91] },
  { name: 'Rockford', at: [-89.09, 42.27] },
  { name: 'Elgin', at: [-88.28, 42.04] },
  { name: 'Freeport', at: [-89.62, 42.3] },
  { name: 'Ypsilanti', at: [-83.61, 42.24] },
  { name: 'Battle Creek', at: [-85.18, 42.32] },
  { name: 'Niles', at: [-86.25, 41.83] },
  { name: 'Adrian', at: [-84.04, 41.9] },
  { name: 'Hillsdale', at: [-84.63, 41.92] },
  { name: 'Coldwater', at: [-85.0, 41.94] },
  { name: 'Pontiac', at: [-83.29, 42.64] },
  { name: 'Flint', at: [-83.69, 43.01] },
  { name: 'Pottsville', at: [-76.2, 40.69] },
  { name: 'Allentown', at: [-75.49, 40.6] },
  { name: 'Bethlehem', at: [-75.37, 40.62] },
  { name: 'Easton', at: [-75.22, 40.69] },
  { name: 'Sunbury', at: [-76.79, 40.86] },
  { name: 'Lock Haven', at: [-77.45, 41.14] },
  { name: 'Bellefonte', at: [-77.78, 40.91] },
  { name: 'Carlisle', at: [-77.19, 40.2] },
  { name: 'Chambersburg', at: [-77.66, 39.94] },
  { name: 'York', at: [-76.73, 39.96] },
  { name: 'Norristown', at: [-75.34, 40.12] },
  { name: 'Oil City', at: [-79.71, 41.43] },
  { name: 'Franklin', at: [-79.83, 41.4] },
  { name: 'Corry', at: [-79.64, 41.92] },
  { name: 'Warren', at: [-79.14, 41.84] },
  { name: 'New Castle', at: [-80.35, 41.0] },
  { name: 'Sharon', at: [-80.49, 41.23] },
  { name: 'Beaver', at: [-80.3, 40.69] },
  { name: 'Washington', at: [-80.25, 40.17] },
  { name: 'Uniontown', at: [-79.72, 39.9] },
  { name: 'Connellsville', at: [-79.59, 40.02] },
  { name: 'Paterson', at: [-74.17, 40.92] },
  { name: 'Elizabeth', at: [-74.21, 40.66] },
  { name: 'New Brunswick', at: [-74.45, 40.49] },
  { name: 'Princeton', at: [-74.66, 40.35] },
  { name: 'Camden', at: [-75.12, 39.93] },
  { name: 'Havre de Grace', at: [-76.09, 39.55] },
  { name: 'Elkton', at: [-75.83, 39.61] },
  { name: 'Annapolis', at: [-76.49, 38.98] },
  { name: 'Westminster', at: [-76.99, 39.58] },
  { name: 'Massillon', at: [-81.52, 40.8] },
  { name: 'Warren', at: [-80.82, 41.24] },
  { name: 'Ravenna', at: [-81.24, 41.16] },
  { name: 'Bellaire', at: [-80.75, 40.02] },
  { name: 'Cambridge', at: [-81.59, 40.03] },
  { name: 'Marietta', at: [-81.45, 39.42] },
  { name: 'Athens', at: [-82.1, 39.33] },
  { name: 'Lancaster', at: [-82.6, 39.71] },
  { name: 'Circleville', at: [-82.95, 39.6] },
  { name: 'Portsmouth', at: [-83.0, 38.73] },
];
export type TownCharacter = 'booster' | 'growing' | 'steady' | 'grasping' | 'fading';

export const CHARACTER_WORD: Record<TownCharacter, string> = {
  booster: 'boosters, keen for a railroad',
  growing: 'growing fast',
  steady: 'steady',
  grasping: 'grasping: dear right of way',
  fading: 'fading',
};

/** Growth a year, by character. */
const GROWTH: Record<TownCharacter, number> = { booster: 0.03, growing: 0.055, steady: 0.02, grasping: 0.02, fading: -0.015 };

/** Known 1860 populations for the bigger places; the rest are estimated. */
const KNOWN: Record<string, number> = {
  Washington: 61_000, Louisville: 68_000, Newark: 72_000, Dayton: 20_000, Utica: 22_000, Reading: 23_000, Trenton: 17_000,
  Wilmington: 21_000, Lancaster: 17_000, Evansville: 11_000, Poughkeepsie: 14_000, Schenectady: 9_600, 'Terre Haute': 8_600,
};

export type StopLevel = 'direct' | 'towns' | 'all';

export interface Town {
  name: string;
  at: Pt;
  /** 1 a town, 2 a village. */
  tier: 1 | 2;
  population: number;
  character: TownCharacter;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

function character(name: string): TownCharacter {
  const r = hash(`${name}|character`);
  if (r < 0.3) return 'booster';
  if (r < 0.5) return 'growing';
  if (r < 0.8) return 'steady';
  if (r < 0.9) return 'grasping';
  return 'fading';
}

export const TOWNS: Town[] = [
  ...PLACES.map((p) => ({ ...p, tier: 1 as const, population: KNOWN[p.name] ?? Math.round((5_000 + hash(p.name) * 15_000) / 100) * 100, character: character(p.name) })),
  ...VILLAGES.map((p) => ({ ...p, tier: 2 as const, population: Math.round((800 + hash(p.name) * 3_200) / 50) * 50, character: character(p.name) })),
];

const BY_NAME = new Map(TOWNS.map((t) => [t.name, t]));

export function townByName(name: string): Town | undefined {
  return BY_NAME.get(name);
}

/** A town's people after some years of growth or decline. */
export function townPopulation(t: Town, years: number): number {
  return t.population * (1 + GROWTH[t.character]) ** Math.max(0, years);
}

const MILES_PER_DEG = 69;

/** Flat miles east and north, good enough at this scale. */
function toMiles([lon, lat]: Pt, lat0: number): [number, number] {
  return [lon * Math.cos((lat0 * Math.PI) / 180) * MILES_PER_DEG, lat * MILES_PER_DEG];
}

/** Towns a line between two cities could stop at, in order, with how far each lies off the straight line. */
export function townsOnRoute(network: Network, from: string, to: string, level: StopLevel): { town: Town; off: number }[] {
  if (level === 'direct') return [];
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b) return [];
  const lat0 = (a.lat + b.lat) / 2;
  const [ax, ay] = toMiles([a.lon, a.lat], lat0);
  const [bx, by] = toMiles([b.lon, b.lat], lat0);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const len = Math.sqrt(len2);
  if (len < 15) return [];
  const limit = Math.min(18, Math.max(6, len * 0.1));
  const cities = [...network.cities.values()].map((c) => toMiles([c.lon, c.lat], lat0));
  return TOWNS
    .filter((t) => level === 'all' || t.tier === 1)
    .map((town) => {
      const [x, y] = toMiles(town.at, lat0);
      const t = ((x - ax) * dx + (y - ay) * dy) / len2;
      const off = Math.abs((x - ax) * dy - (y - ay) * dx) / len;
      const nearCity = cities.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 8);
      return { town, t, off, nearCity };
    })
    .filter(({ t, off, nearCity }) => t > 0.04 && t < 0.96 && off < limit && !nearCity)
    .sort((p, q) => p.t - q.t)
    .slice(0, 10)
    .map(({ town, off }) => ({ town, off }));
}

/** Depot and right of way at each stop. */
export const DEPOT_COST: Record<1 | 2, number> = { 1: 18_000, 2: 5_000 };
/** What a grasping town adds for its right of way. */
export const GRASPING_COST: Record<1 | 2, number> = { 1: 30_000, 2: 9_000 };
/** Aid bonds a booster town promises, a resident. */
export const AID_PER_PERSON = 6;
/** Chance a booster town pays what it promised. */
export const AID_PAID = 0.7;
/** Local business a resident of a town on the line brings each year, in dollars. */
export const TOWN_LOCAL_PER_PERSON = 12;

export interface StopsSurvey {
  stops: { town: Town; off: number }[];
  /** Miles the line bends out of its way. */
  extraMiles: number;
  /** Depots and right of way, before the contractor's terms. */
  extraCost: number;
  /** Aid bonds promised by booster towns, if they keep their word. */
  aidPromised: number;
  /** People at the stops when the line is surveyed. */
  people: number;
}

export function stopsSurvey(network: Network, from: string, to: string, level: StopLevel): StopsSurvey {
  const stops = townsOnRoute(network, from, to, level);
  const extraMiles = Math.round(stops.reduce((s, x) => s + x.off * 0.9 + 1, 0));
  const extraCost = stops.reduce((s, { town }) => s + DEPOT_COST[town.tier] + (town.character === 'grasping' ? GRASPING_COST[town.tier] : 0), 0);
  const aidPromised = Math.round(stops.reduce((s, { town }) => s + (town.character === 'booster' ? town.population * AID_PER_PERSON : 0), 0) / 1000) * 1000;
  const people = stops.reduce((s, { town }) => s + town.population, 0);
  return { stops, extraMiles, extraCost, aidPromised, people };
}

/** Local business a year from the towns a segment stops at. */
export function townsLocal(stops: string[] | undefined, years: number): number {
  let s = 0;
  for (const name of stops ?? []) {
    const t = townByName(name);
    if (t) s += townPopulation(t, years) * TOWN_LOCAL_PER_PERSON;
  }
  return s;
}
