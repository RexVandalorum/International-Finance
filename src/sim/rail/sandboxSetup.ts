import { familyName, inNation, isWorldMap, nationOf, worldExchange } from './era';
import { survey, MAX_SURVEY_MILES } from './building';
import { hash } from './executives';
import { buildNetwork } from './network';
import { NAME_POOLS, officerName } from './officerNames';
import type { Baron, BaronAims, City, Railroad, RailScenario, Segment } from './types';

// What a sandbox makes up for itself: railroads no history laid, barons no
// history knew, and the dates the rivals come to the Street. Everything is
// drawn from the seed, so the same seed makes the same world.

/** The most rival barons a sandbox may hold. */
export const MAX_RIVALS = 20;
/** The most railroads a sandbox may open with. */
export const MAX_ROADS = 50;
/** The shortest and longest least interval between new barons, in years. */
export const INTERVAL_MIN = 1;
export const INTERVAL_MAX = 5;

const luck = (seed: number, what: string) => hash(`${seed}|sandbox|${what}`);

/** Miles as the crow flies. */
function crow(a: City, b: City): number {
  const r = Math.PI / 180;
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 3959;
}

/** Inks for the barons a sandbox makes up, apart from any a scenario's own barons use. */
const INKS = ['#9c2f6b', '#2d6f8f', '#7d5a12', '#3c7d3a', '#a0461c', '#4f3d8f', '#1f8577', '#8f2f2f', '#5f6f1a', '#b0602a', '#33518f', '#7a2f8a', '#2f7f55', '#946b2d', '#5a2f45', '#2a5f6f', '#8a4a6a', '#4a6a2a', '#6a4a2a', '#2a4a8a', '#a33b5c', '#3f8f8f'];

function aimsFor(seed: number, id: string): BaronAims {
  const roll = (k: string) => Math.round((0.2 + 0.65 * luck(seed, `${id}|${k}`)) * 100) / 100;
  const aims = { aggression: roll('aggression'), raiding: roll('raiding'), building: roll('building'), pooling: roll('pooling') };
  const top = (Object.entries(aims) as [keyof typeof aims, number][]).sort((a, b) => b[1] - a[1])[0]![0];
  const summary = {
    aggression: 'He cuts rates to ruin a rival, whatever it costs him.',
    raiding: 'He buys into other men\'s roads to take them over.',
    building: 'He means to lay track wherever a town will have it.',
    pooling: 'He would rather divide the traffic than fight for it.',
  }[top];
  return { ...aims, summary };
}

/** Barons of no history, for a sandbox with more rivals than its map has: the i-th of them is always the same man for the same seed. */
export function madeBarons(scenario: RailScenario, count: number, seed: number, year: number): Baron[] {
  const { AMERICAN_FIRST: first, AMERICAN_LAST: last } = NAME_POOLS;
  const taken = new Set(scenario.barons.map((b) => familyName(b.name)));
  const inks = INKS.filter((c) => !scenario.barons.some((b) => b.color.toLowerCase() === c));
  const out: Baron[] = [];
  for (let i = 0; i < count; i++) {
    const id = `rival-${i + 1}`;
    let name: string;
    if (nationOf(scenario.id) === 'us' && !isWorldMap(scenario.id)) {
      let surname = last[Math.floor(luck(seed, `${id}|last`) * last.length)]!;
      for (let k = 1; taken.has(surname); k++) surname = last[(Math.floor(luck(seed, `${id}|last`) * last.length) + k * 7) % last.length]!;
      taken.add(surname);
      const given = first[Math.floor(luck(seed, `${id}|first`) * first.length)]!;
      name = luck(seed, `${id}|initial`) < 0.4 ? `${given} ${'ABCDEFGHJKLMNPRSTW'[Math.floor(luck(seed, `${id}|letter`) * 18)]}. ${surname}` : `${given} ${surname}`;
    } else {
      // Abroad, a man of the country, with a name its offices would have had.
      name = officerName(scenario.id, `sandbox-baron|${seed}`, i, year);
      for (let k = 1; taken.has(familyName(name)) && k < 40; k++) name = officerName(scenario.id, `sandbox-baron|${seed}|${k}`, i, year);
      taken.add(familyName(name));
    }
    // Fortunes in the scenario's own money, scaled with the barons of history.
    const cash = Math.round((300_000 + 2_700_000 * luck(seed, `${id}|cash`) ** 2) / 50_000) * 50_000;
    const born = year - 30 - Math.floor(luck(seed, `${id}|born`) * 25);
    const aims = aimsFor(seed, id);
    out.push({ id, name, born, color: inks[i % inks.length]!, cash, aims, blurb: `A newcomer to ${worldExchange(scenario.id) ?? inNation(scenario.id, 'the Street', 'Capel Court', 'the Exchange', 'Kabutocho')}. ${aims.summary}` });
  }
  return out;
}

/** A name for a made-up road between two towns. */
function madeName(a: City, b: City, taken: Set<string>, american = true): string {
  // Abroad they were railways, named the way the country's own were.
  const forms = american
    ? [`${a.name} & ${b.name} Railroad`, `${a.name} and ${b.name} Rail Road`, `${a.name}, ${b.name} & Western Railroad`, `${b.name} & ${a.name} Railroad`, `${a.name} & ${b.name} Air Line`]
    : [`${a.name} and ${b.name} Railway`, `${a.name}-${b.name} Railway`, `${b.name} and ${a.name} Railway`, `${a.name} and ${b.name} Junction Railway`];
  const name = forms.find((n) => !taken.has(n)) ?? `${a.name} and ${b.name} ${american ? 'Railroad' : 'Railway'} No. ${taken.size + 1}`;
  taken.add(name);
  return name;
}

function short(name: string): string {
  const s = name.trim().replace(/\s+(Rail ?Road|Railway|R\.R\.|RR)$/i, '');
  return s.length > 22 ? `${s.slice(0, 21)}…` : s;
}

/**
 * Railroads no history laid: each a line of one to four stretches from a town
 * the dice pick, the bigger the likelier, to near neighbours not yet joined.
 * Priced as the map's own roads are, in its opening year.
 */
export function madeRoads(scenario: RailScenario, count: number, seed: number): Railroad[] {
  const network = buildNetwork({ ...scenario, railroads: [] });
  const cities = [...network.cities.values()].filter((c) => !c.edge);
  const weight = cities.map((c) => Math.sqrt(c.population));
  const total = weight.reduce((s, w) => s + w, 0);
  const joined = new Set<string>();
  const pair = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);
  const names = new Set<string>();
  const out: Railroad[] = [];
  for (let i = 0; out.length < count && i < count * 4; i++) {
    const key = `road${i}`;
    let pick = luck(seed, `${key}|start`) * total;
    let at = cities.find((_, k) => (pick -= weight[k]!) <= 0) ?? cities[0]!;
    const length = 1 + Math.floor(luck(seed, `${key}|length`) * 4);
    const visited = new Set([at.id]);
    const segments: Segment[] = [];
    let cost = 0;
    for (let leg = 0; leg < length; leg++) {
      const near = cities
        .filter((c) => !visited.has(c.id) && !joined.has(pair(at.id, c.id)))
        .map((c) => ({ c, d: crow(at, c) }))
        .filter((x) => x.d >= 12 && x.d <= Math.min(160, MAX_SURVEY_MILES))
        .sort((a, b) => a.d - b.d)
        .slice(0, 6);
      if (!near.length) break;
      // The bigger and nearer, the likelier, with a good deal of chance in it.
      const scored = near.map((x) => ({ ...x, s: Math.sqrt(x.c.population) / x.d * (0.4 + luck(seed, `${key}|${leg}|${x.c.id}`)) })).sort((a, b) => b.s - a.s);
      const next = scored[0]!.c;
      const s = survey(network, at.id, next.id, undefined, scenario.startYear);
      if (!s || s.barred) break;
      segments.push({ from: at.id, to: next.id, miles: s.miles });
      joined.add(pair(at.id, next.id));
      cost += s.cost;
      visited.add(next.id);
      at = next;
    }
    if (!segments.length) continue;
    const a = network.cities.get(segments[0]!.from)!;
    const b = network.cities.get(segments[segments.length - 1]!.to)!;
    const name = madeName(a, b, names, nationOf(scenario.id) === 'us');
    const stock = Math.max(300_000, Math.round((cost * 0.6) / 100_000) * 100_000);
    out.push({
      id: `made-${out.length + 1}`, name, short: short(name), gauge: 'standard',
      chartered: scenario.startYear - 1 - Math.floor(luck(seed, `${key}|chartered`) * 8),
      control: 'An independent board', stock, bonds: Math.round((cost * 0.45) / 100_000) * 100_000,
      insiders: Math.round((0.1 + 0.2 * luck(seed, `${key}|insiders`)) * 100) / 100,
      condition: Math.round((0.5 + 0.4 * luck(seed, `${key}|condition`)) * 100) / 100,
      segments, blurb: `A road between ${a.name} and ${b.name}, ${segments.reduce((m, x) => m + x.miles, 0)} miles.`,
    });
  }
  return out;
}

/** When each late baron comes to the Street, and how: [year, month, debut]. */
export type Arrivals = Record<string, [number, number, 'found' | 'takeover']>;

/**
 * Who of the rivals is at work from the first, and when the rest arrive: one
 * after another, at least the interval apart and up to twice it, each in a
 * month of chance. A baron with a road of his own on the map comes to take it;
 * the others found a road or buy one, as the dice say.
 */
export function arrivalPlan(rivals: Baron[], starters: number, interval: number, opening: number, seed: number, hasRoad: (id: string) => boolean): Arrivals {
  const out: Arrivals = {};
  let t = opening;
  for (const b of rivals.slice(Math.max(0, starters))) {
    t += interval + luck(seed, `gap|${b.id}`) * interval;
    const year = Math.floor(t);
    const month = 1 + Math.min(11, Math.floor((t - year) * 12));
    out[b.id] = [year, month, hasRoad(b.id) || luck(seed, `debut|${b.id}`) < 0.5 ? 'takeover' : 'found'];
  }
  return out;
}

/** The rivals in a random order of the seed's. */
export function shuffled<T extends { id: string }>(list: T[], seed: number): T[] {
  return [...list].sort((a, b) => luck(seed, `order|${a.id}`) - luck(seed, `order|${b.id}`));
}

export { luck as sandboxLuck };
