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
  /** Which of the two it is on each broken stretch, where known. */
  brokenBy?: Record<string, 'bridge' | 'flood'>;
}

/** Tons offered to a road, tons it carried, and tons offered to it that it could not take. */
export type BulkTally = [wanted: number, carried: number, turned: number];

/**
 * Why a road turned freight away, and what became of it, in tons by cause. Causes are
 * `full:KEY` (a division with no room, by density key, on this road or one it hands to),
 * `out:ROAD` (that road's men are out), `bridge:KEY` and `flood:KEY`. What became of it is
 * `by:ROAD` (carried another way, on that road), `boats` and `waited`.
 */
export interface TurnedWhy { why: Record<string, number>; went: Record<string, number> }

export interface BulkMonth {
  roads: Record<string, Partial<Record<Freight, BulkTally>>>;
  /** For each road and good it turned away, why and where it went. */
  turned: Record<string, Partial<Record<Freight, TurnedWhy>>>;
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
  const month: BulkMonth = { roads: {}, turned: {}, lanes: {} };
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
  const sound = (route: Route) => soundWhy(route).s;
  /** The same, with what holds it back. */
  const soundWhy = (route: Route) => {
    const p = path(route);
    let s = 1;
    let cause = '';
    for (const id of p.roads) { const w = working(id); if (w < s) { s = w; cause = `out:${id}`; } }
    if (broken) for (const n of p.track) { const b = input.broken[keys[n]!] ?? 1; if (b < s) { s = b; cause = `${input.brokenBy?.[keys[n]!] ?? 'bridge'}:${keys[n]}`; } }
    return { s, cause };
  };
  const tally = (road: string, f: Freight, part: 'why' | 'went', key: string, tons: number) => {
    if (tons <= 0) return;
    const t = ((month.turned[road] ??= {})[f] ??= { why: {}, went: {} })[part];
    t[key] = (t[key] ?? 0) + tons;
  };
  /** Tons each lot had turned away in the first round, by the roads that turned them. */
  const turnedBy = lots.map(() => new Map<string, number>());
  const turnedAll = lots.map(() => 0);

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
      const held = round === 0 ? soundWhy(o.route) : { s: 1, cause: '' };
      let pass = held.s;
      let full = -1;
      for (const n of p.track) if (share[n]! < pass) { pass = share[n]!; full = n; }
      const go = o.tons * pass;
      if (round === 0) count(p.roads, lot.freight, 0, o.tons);
      if (go > 0) { carry(lot, o.route, go); count(p.roads, lot.freight, 1, go); }
      const over = o.tons - go;
      left[o.i]! += over;
      if (round === 0 && over > 0) {
        count(p.roads, lot.freight, 2, over);
        const lost = held.cause ? o.tons * (1 - held.s) : 0;
        for (const id of p.roads) {
          if (lost > 0) tally(id, lot.freight, 'why', held.cause, lost);
          if (full >= 0) tally(id, lot.freight, 'why', `full:${keys[full]}`, over - lost);
          turnedBy[o.i]!.set(id, (turnedBy[o.i]!.get(id) ?? 0) + over);
        }
        turnedAll[o.i]! += over;
      } else if (round > 0 && go > 0 && turnedBy[o.i]!.size) {
        // Freight that found another way: each road that turned it away hears where it went.
        for (const [id, t] of turnedBy[o.i]!) tally(id, lot.freight, 'went', `by:${p.roads.find((r) => r !== id) ?? id}`, (go * t) / turnedAll[o.i]!);
      }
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
  lots.forEach((lot, i) => {
    if (!turnedBy[i]!.size || left[i]! <= 0) return;
    for (const [id, t] of turnedBy[i]!) {
      tally(id, lot.freight, 'went', 'boats', (left[i]! * lot.boats * t) / turnedAll[i]!);
      tally(id, lot.freight, 'went', 'waited', (left[i]! * (1 - lot.boats) * t) / turnedAll[i]!);
    }
  });
  return month;
}

/** The most causes, and places it went, kept for each good. */
const KEPT = 6;

/** A road's month of turned freight as it is saved: whole tons, the largest few of each, nothing under a ton. */
export function keptTurned(t: Partial<Record<Freight, TurnedWhy>> | undefined): Partial<Record<Freight, TurnedWhy>> | undefined {
  if (!t) return undefined;
  const top = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v)] as const).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).slice(0, KEPT));
  const out = Object.fromEntries(Object.entries(t).map(([f, w]) => [f, { why: top(w.why), went: top(w.went) }] as const).filter(([, w]) => Object.keys(w.why).length > 0));
  return Object.keys(out).length ? out : undefined;
}
