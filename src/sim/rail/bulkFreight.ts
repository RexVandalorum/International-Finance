import { densityKey, trackCapacity } from './operations';
import { routeCost, type Rates, type RouteOption } from './traffic';
import type { Network } from './network';
import type { Freight, Railroad, Route, RouteLeg, Segment } from './types';

// Grain, coal and iron on maps with regional markets. The other freight goes
// where it is sent however full the line. These go in the room that is left: each shipper tries the roads he would choose by price, then the next
// way round if a line is full, a bridge is down or the men are out, then the
// boats where the water joins the two towns. What still cannot go waits where
// it is, and the markets feel it (regionMarkets.ts).

/** How far past its capacity a division can be pushed before it takes no more grain, coal or iron. */
export const JAM = 1.25;
/** Share of the grain, coal and iron over a lost bridge that still crosses, in hired boats. */
export const HIRED_BOATS = 0.4;
/** The most a way round may cost, against the cheapest way, before a shipper would sooner wait. */
const DETOUR = 1.8;
/** Times the freight turned away looks for another way. */
const TRIES = 3;
/** Tons too few to look for another way. */
const TRIFLE = 1;

export interface BulkInput {
  /** Whose market each town trades in. */
  region: (city: string) => string | undefined;
  /** What a shipment between two towns comes to against the usual, by the markets at each end and the freight between them. */
  pull: (from: string, to: string, freight: Freight) => number;
  /** The same between each two regions, keyed "from>to". */
  lanes?: Partial<Record<Freight, Record<string, number>>>;
  /** Tons a month each stretch of track takes at the most, by density key. */
  limit: Record<string, number>;
  /** Share of what is offered that gets over a stretch whose bridge is down or whose track is under water. */
  broken: Record<string, number>;
}

/** Tons offered to a road, tons it carried, and tons offered to it that it could not take. */
export type BulkTally = [wanted: number, carried: number, turned: number];

export interface BulkMonth {
  roads: Record<string, Partial<Record<Freight, BulkTally>>>;
  /** Tons wanted between each two regions, and tons left waiting, keyed "from>to". */
  lanes: Partial<Record<Freight, Record<string, [number, number]>>>;
}

/** One shipper's month: how much, by which routes he would choose, and by which he could go. */
export interface BulkLot<S> {
  from: string;
  to: string;
  freight: Freight;
  /** Tons. */
  volume: number;
  options: RouteOption[];
  routes: Route[];
  /** Share of what is turned away that boats can take. */
  boats: number;
  slices?: S;
}

export const isBulk = (f: Freight): boolean => f === 'grain' || f === 'coal' || f === 'iron';

/** The density keys of a stretch of track: a spur has one from each end of the line it leaves. */
export function segmentKeys(railroad: string, seg: Pick<Segment, 'from' | 'to' | 'junction'>): string[] {
  const ends = seg.junction ? seg.junction.on.filter((e) => e !== seg.to) : [seg.from];
  return ends.map((e) => densityKey(railroad, e, seg.to));
}

/** What each stretch of the map's track takes a month, with each road's plant. */
export function trackLimits(railroads: Railroad[], plant: (id: string) => number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const rr of railroads) for (const seg of rr.segments) for (const k of segmentKeys(rr.id, seg)) out[k] = Math.max(out[k] ?? 0, trackCapacity(seg, plant(rr.id)) * JAM);
  return out;
}

/** Each route's roads, and its stretches of track by number, worked out once for a map. */
interface Paths {
  keys: string[];
  number: Map<string, number>;
  routes: WeakMap<Route, { roads: string[]; track: Int32Array }>;
}
const pathsOf = new WeakMap<Network, Paths>();

/**
 * Load the month's grain, coal and iron. `density` holds what the other freight and
 * the passengers already put on each stretch, and `carry` puts tons on a route
 * and adds them to it.
 */
export function loadBulk<S>(
  network: Network, input: BulkInput, lots: BulkLot<S>[], density: Record<string, number>, rates: Rates,
  working: (road: string) => number, keysOf: (leg: RouteLeg) => string[],
  carry: (lot: BulkLot<S>, route: Route, tons: number) => void,
): BulkMonth {
  const month: BulkMonth = { roads: {}, lanes: {} };
  let paths = pathsOf.get(network);
  if (!paths) pathsOf.set(network, (paths = { keys: [], number: new Map(), routes: new WeakMap() }));
  const { keys, number, routes } = paths;
  const path = (route: Route) => {
    let p = routes.get(route);
    if (!p) {
      const track = route.legs.flatMap((leg) => keysOf(leg).map((k) => {
        let n = number.get(k);
        if (n === undefined) { n = keys.length; number.set(k, n); keys.push(k); }
        return n;
      }));
      // A route that comes back to a road counts as one shipment on it.
      routes.set(route, (p = { roads: [...new Set(route.legs.map((l) => l.railroad))], track: Int32Array.from(track) }));
    }
    return p;
  };
  const count = (roads: string[], f: Freight, at: 0 | 1 | 2, tons: number) => { for (const id of roads) ((month.roads[id] ??= {})[f] ??= [0, 0, 0])[at] += tons; };
  const broken = Object.keys(input.broken).length > 0;
  /** How much of what is offered a route can pass, room aside: the worst of its roads' strikes and its lost bridges. */
  const sound = (route: Route) => {
    const p = path(route);
    let s = 1;
    for (const id of p.roads) s = Math.min(s, working(id));
    if (broken) for (const n of p.track) s = Math.min(s, input.broken[keys[n]!] ?? 1);
    return s;
  };

  let offers = lots.flatMap((lot, i) => lot.options.map((o) => ({ i, route: o.route, tons: lot.volume * o.share })));
  const left = lots.map(() => 0);
  for (let round = 0; round <= TRIES && offers.length; round++) {
    for (const o of offers) path(o.route);
    const want = new Float64Array(keys.length);
    for (const o of offers) for (const n of path(o.route).track) want[n]! += o.tons;
    // The room is what stood open when the round began, shared alike among all who ask for it.
    const share = want.map((w, n) => (w > 0 ? Math.min(1, Math.max(0, (input.limit[keys[n]!] ?? Infinity) - (density[keys[n]!] ?? 0)) / w) : 1));
    for (const o of offers) {
      const lot = lots[o.i]!;
      const p = path(o.route);
      let pass = round === 0 ? sound(o.route) : 1;
      for (const n of p.track) if (share[n]! < pass) pass = share[n]!;
      const go = o.tons * pass;
      if (round === 0) count(p.roads, lot.freight, 0, o.tons);
      if (go > 0) { carry(lot, o.route, go); count(p.roads, lot.freight, 1, go); }
      const over = o.tons - go;
      left[o.i]! += over;
      if (round === 0 && over > 0) count(p.roads, lot.freight, 2, over);
    }
    offers = [];
    if (round < TRIES) lots.forEach((lot, i) => {
      if (left[i]! < TRIFLE) return;
      const costs = lot.routes.map((r) => routeCost(network, r, lot.freight, rates));
      const most = Math.min(...costs) * DETOUR;
      let best = -1;
      costs.forEach((c, k) => {
        const r = lot.routes[k]!;
        if (c > most || (best >= 0 && c >= costs[best]!) || sound(r) < 1) return;
        if (path(r).track.some((n) => (input.limit[keys[n]!] ?? Infinity) - (density[keys[n]!] ?? 0) < TRIFLE)) return;
        best = k;
      });
      if (best < 0) return;
      offers.push({ i, route: lot.routes[best]!, tons: left[i]! });
      left[i] = 0;
    });
  }
  lots.forEach((lot, i) => {
    const a = input.region(lot.from);
    const b = input.region(lot.to);
    if (!a || !b) return;
    const row = ((month.lanes[lot.freight] ??= {})[`${a}>${b}`] ??= [0, 0]);
    row[0] += lot.volume;
    row[1] += left[i]! * (1 - lot.boats);
  });
  return month;
}
