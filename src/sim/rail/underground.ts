import { isInterest } from './era';
import type { Network } from './network';
import { LONDON_STOPS, type LondonStop } from './scenarios/londonStops';
import type { City, Railroad, Segment } from './types';

// The lines under London, and what they carry. They are built between the
// stops of the London frame (scenarios/londonStops.ts) and earn by the
// passenger, not by the mile: people go from any stop to any other that the
// lines join, more of them between the busy ones, and each company has the
// part of the fare that was ridden on its own rails. Sums are the real ones,
// as the companies' capital is.

const STOPS = new Map(LONDON_STOPS.map((s) => [s.id, s]));
export const londonStop = (id: string): LondonStop | undefined => STOPS.get(id);
export const isLondonStop = (id: string): boolean => STOPS.has(id);
/** Whether a stretch of line is one of London's own. */
export const inLondon = (seg: Pick<Segment, 'from' | 'to'>): boolean => STOPS.has(seg.from) && STOPS.has(seg.to);

/** Miles between two stops as the line would run, at London's own scale. */
export function londonMiles(a: Pick<City, 'inset'>, b: Pick<City, 'inset'>): number {
  const [alon, alat] = a.inset!;
  const [blon, blat] = b.inset!;
  const x = (alon - blon) * 69.17 * Math.cos((alat * Math.PI) / 180);
  const y = (alat - blat) * 69.05;
  return Math.hypot(x, y) * 1.2;
}

/** What a mile of double line costs, in pounds of 1848: through market gardens, under a road, and under the City with a hundred claims for damages. The Metropolitan's first four miles came to £1.3 million. */
const GROUND = { fields: 130_000, streets: 270_000, city: 800_000 };
const groundAt = (s: LondonStop): number => (s.ring || s.city > 0.5 || s.west > 0.8 ? GROUND.city : s.people <= 3 ? GROUND.fields : GROUND.streets);
/** Another line under the Thames, or a bridge over it. */
const THAMES_COST = 500_000;
/** From this year a line can be a tube, driven through the clay with a shield. It costs the same wherever it goes, and passes under the river without noticing it. */
export const TUBE_YEAR = 1886;
const TUBE = 480_000;
/** From this year a new line is worked by electricity. */
export const ELECTRIC_YEAR = 1890;

/** What a line between two stops costs at the prices of 1848, over so many miles: in a trench, or in a tube when there are tubes and it is cheaper. */
export function londonCost(from: string, to: string, miles: number, year = 1850): number {
  const [a, b] = [STOPS.get(from), STOPS.get(to)];
  if (!a || !b) return 0;
  const trench = Math.round((miles * (groundAt(a) + groundAt(b))) / 2 + (!!a.south !== !!b.south ? THAMES_COST : 0));
  const tube = Math.round(miles * TUBE);
  // The new stops are at the bottom of a lift.
  return a.from || b.from ? tube : year >= TUBE_YEAR ? Math.min(trench, tube) : trench;
}

/** Months to dig a mile. The first four took three years. */
const MONTHS_A_MILE = 14;
export const londonMonths = (miles: number): number => Math.max(8, Math.round(6 + miles * MONTHS_A_MILE));

/** The part of the trade between two stops that goes by a line this long: most of it over two or three miles, less when an omnibus would do or the way is long. */
const pull = (miles: number): number => (miles / (miles + 0.35)) / (1 + (miles / 9) ** 2);
/** Set so that the first line carries nine and a half million in its first year, as it did. */
const TRIPS = 2.7;
/** Pounds a passenger pays, taking the three classes together: threepence halfpenny. In life it was nearer threepence, but the companies here all earn more on their capital than they did. */
export const LONDON_FARE = 0.0145;
/** The part of the fares that running the trains takes. */
export const LONDON_WORKING = 0.4;
/** How London's traveling grows in a year. */
const LONDON_GROWTH = 0.015;
/** A main line's terminus at a stop brings the Underground this much more there. */
const TERMINUS_PULL = 0.2;
/** A change from one company's train to another's puts some people on an omnibus instead. */
const CHANGE = 0.8;
/** Changing to or from a tube is a lift, a passage and another ticket. */
const DEEP_CHANGE = 0.4;
/** An electric line is quicker, and clean, and people ride on it for the ride. */
const ELECTRIC_PULL = 1.2;
/** Once there are electric lines to compare it with, fewer and fewer care to go down a steam one, to the least by the second year. */
const STEAM_LEAST = 0.62;
const STEAM_YEARS: readonly [number, number] = [1900, 1908];
/** The electric tram, and then the motor omnibus, take this much from every line by the second year. */
const STREET_LEAST = 0.6;
const STREET_YEARS: readonly [number, number] = [1902, 1909];
const slide = (year: number, [a, b]: readonly [number, number], least: number) => 1 - (1 - least) * Math.min(1, Math.max(0, (year - a) / (b - a)));
/** What the street above leaves the lines under it. */
export const streetShare = (year: number): number => slide(year, STREET_YEARS, STREET_LEAST);

/** Which companies have done away with steam under London, and which have the omnibuses in their own hands. */
export interface LondonPower { electric?: readonly string[]; buses?: string }
/** Whether a stretch of a company's line under London is worked by electricity. */
export const isElectric = (road: string, seg: Pick<Segment, 'from' | 'to' | 'opened'>, power: LondonPower = {}): boolean =>
  !!power.electric?.includes(road) || (seg.opened ?? 0) >= ELECTRIC_YEAR || !!STOPS.get(seg.from)?.from || !!STOPS.get(seg.to)?.from;
/** Of those who would go by an ordinary line, how many go by this one. */
const pullOf = (road: string, seg: Segment, year: number, power: LondonPower): number =>
  (isElectric(road, seg, power) ? ELECTRIC_PULL : slide(year, STEAM_YEARS, STEAM_LEAST)) * (power.buses === road ? 1 : streetShare(year));

export interface LondonTraffic {
  /** Millions of journeys a year. */
  trips: number;
  /** Millions a year that ride each road's lines, by road. */
  riders: Record<string, number>;
  /** Pounds a year at the year's trade, by road and stretch ("from>to"). */
  fares: Record<string, Record<string, number>>;
  /** Millions a year who get in or out at each stop. */
  stops: Record<string, number>;
}

interface Hop { to: string; miles: number; /** Dug as a tube, not a trench. */ deep: boolean; owners: { road: string; key: string; pull: number }[] }

let last: { network: Network; key: string; traffic: LondonTraffic } | undefined;

/** Who rides under London in a year, for the lines there are. `termini` counts the main lines' termini at each stop. */
export function londonTraffic(network: Network, year: number, termini: Record<string, number> = {}, power: LondonPower = {}): LondonTraffic {
  const key = `${year}|${JSON.stringify(termini)}|${JSON.stringify(power)}`;
  if (last?.network === network && last.key === key) return last.traffic;
  const traffic = reckon(network, year, termini, power);
  last = { network, key, traffic };
  return traffic;
}

function reckon(network: Network, year: number, termini: Record<string, number>, power: LondonPower): LondonTraffic {
  const out: LondonTraffic = { trips: 0, riders: {}, fares: {}, stops: {} };
  if (!isInterest(network.scenario.id)) return out;
  const hops = new Map<string, Hop[]>();
  const link = (from: string, to: string, miles: number, road: string, key: string, pull: number, deep: boolean) => {
    const list = hops.get(from) ?? [];
    hops.set(from, list);
    const h = list.find((x) => x.to === to);
    if (h) h.owners.push({ road, key, pull });
    else list.push({ to, miles, deep, owners: [{ road, key, pull }] });
  };
  for (const rr of network.scenario.railroads) for (const seg of rr.segments) {
    if (!inLondon(seg)) continue;
    const miles = londonMiles(network.cities.get(seg.from)!, network.cities.get(seg.to)!);
    const key = `${seg.from}>${seg.to}`;
    const goes = pullOf(rr.id, seg, year, power);
    const deep = (seg.opened ?? 0) >= TUBE_YEAR || !!STOPS.get(seg.from)?.from || !!STOPS.get(seg.to)?.from;
    link(seg.from, seg.to, miles, rr.id, key, goes, deep);
    link(seg.to, seg.from, miles, rr.id, key, goes, deep);
  }
  if (!hops.size) return out;
  const people = (id: string) => STOPS.get(id)!.people * (1 + TERMINUS_PULL * Math.min(3, termini[id] ?? 0));
  // The tubes' stops count from the day a line reaches them: people who live there have to choose where to go like anybody else.
  const all = LONDON_STOPS.reduce((n, s) => n + (s.from && !hops.has(s.id) ? 0 : s.people), 0);
  const grown = (1 + LONDON_GROWTH) ** (year - 1863);
  const ids = [...hops.keys()].sort();
  for (const from of ids) {
    // The shortest way from here to every stop the lines reach.
    const far = new Map<string, number>([[from, 0]]);
    const back = new Map<string, { at: string; hop: Hop }>();
    const open = new Set([from]);
    while (open.size) {
      let at = '';
      for (const id of open) if (!at || far.get(id)! < far.get(at)!) at = id;
      open.delete(at);
      for (const hop of hops.get(at)!) {
        const d = far.get(at)! + hop.miles;
        if (d < (far.get(hop.to) ?? Infinity) - 1e-9) { far.set(hop.to, d); back.set(hop.to, { at, hop }); open.add(hop.to); }
      }
    }
    for (const [to, miles] of far) {
      if (to <= from) continue;
      const way: Hop[] = [];
      for (let at = to; at !== from;) { const b = back.get(at)!; way.push(b.hop); at = b.at; }
      // Where the companies along the way are not the same, they change trains.
      let put = 1;
      let on = new Set(way[0]!.owners.map((o) => o.road));
      way.slice(1).forEach((h, i) => {
        const same = h.owners.filter((o) => on.has(o.road)).map((o) => o.road);
        if (!same.length) put *= h.deep || way[i]!.deep ? DEEP_CHANGE : CHANGE;
        on = new Set(same.length ? same : h.owners.map((o) => o.road));
      });
      const trips = ((TRIPS * people(from) * people(to)) / all) * pull(miles) * put * grown * (way.reduce((n, h) => n + h.miles * Math.max(...h.owners.map((o) => o.pull)), 0) / miles);
      out.trips += trips;
      out.stops[from] = (out.stops[from] ?? 0) + trips;
      out.stops[to] = (out.stops[to] ?? 0) + trips;
      const rode = new Set<string>();
      for (const h of way) for (const o of h.owners) {
        const part = trips / h.owners.length;
        const mine = (out.fares[o.road] ??= {});
        mine[o.key] = (mine[o.key] ?? 0) + part * 1e6 * LONDON_FARE * (h.miles / miles);
        if (!rode.has(o.road)) { rode.add(o.road); out.riders[o.road] = (out.riders[o.road] ?? 0) + part; }
      }
    }
  }
  return out;
}

/** A year's fares on a road's lines under London. */
export function londonFares(network: Network, road: string, year: number, termini?: Record<string, number>, power?: LondonPower): number {
  return Object.values(londonTraffic(network, year, termini, power).fares[road] ?? {}).reduce((n, x) => n + x, 0);
}

/** What a line not yet built would add to the road's fares in a year. */
export function londonProspect(network: Network, rr: Pick<Railroad, 'id' | 'segments'>, route: readonly string[], year: number, termini?: Record<string, number>, power: LondonPower = {}): { fares: number; riders: number } {
  const more: Segment[] = route.slice(1).map((to, i) => ({ from: route[i]!, to, miles: 1, opened: year }));
  const roads = network.scenario.railroads;
  const with_ = { ...rr, segments: [...rr.segments, ...more] } as Railroad;
  const railroads = roads.some((r) => r.id === rr.id) ? roads.map((r) => (r.id === rr.id ? with_ : r)) : [...roads, with_];
  const then = reckon({ ...network, scenario: { ...network.scenario, railroads } }, year, termini ?? {}, power);
  const now = londonTraffic(network, year, termini, power);
  const sum = (t: LondonTraffic) => Object.values(t.fares[rr.id] ?? {}).reduce((n, x) => n + x, 0);
  return { fares: sum(then) - sum(now), riders: (then.riders[rr.id] ?? 0) - (now.riders[rr.id] ?? 0) };
}
