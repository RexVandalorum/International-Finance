import type { City, Railroad, RailScenario, Route, RouteLeg, Segment } from './types';
import { beyondRoad, isBeyond } from './edgeTowns';

/** Extra cost, in equivalent miles, of handing freight to another company. */
export const INTERCHANGE_PENALTY = 10;
/** Extra cost, in equivalent miles, of unloading and reloading at a break of gauge. */
export const GAUGE_BREAK_PENALTY = 60;

export interface Edge {
  railroad: Railroad;
  segment: Segment;
  /** The far end of the segment, seen from the city the edge leaves. */
  to: string;
  /** Miles between the two cities over it: a spur's own miles and the main line's to the junction. */
  miles: number;
}

export interface Network {
  scenario: RailScenario;
  cities: Map<string, City>;
  railroads: Map<string, Railroad>;
  /** Edges leaving each city, in both directions along every segment. */
  edges: Map<string, Edge[]>;
  /**
   * What handing freight between two particular roads costs over the usual,
   * in equivalent miles, keyed "a|b" with the ids in order: less where one is
   * bound by contract to send its cars to the other, more where it may not.
   */
  interchange?: Record<string, number>;
  /** Roads of different gauges take none of each other's cars. */
  gaugeShut?: boolean;
  /** The connecting lines beyond the map that no road on it owns (edgeTowns.ts): in the edges, but not among the railroads, for they are no company. */
  beyond?: Railroad[];
}

/** The key of a pair of roads in a network's interchange costs, the same whichever way the freight goes. */
export const roadPair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function buildNetwork(scenario: RailScenario, interchange?: Record<string, number>, gaugeShut = false): Network {
  const cities = new Map(scenario.cities.map((c) => [c.id, c]));
  const railroads = new Map(scenario.railroads.map((r) => [r.id, r]));
  const edges = new Map<string, Edge[]>(scenario.cities.map((c) => [c.id, []]));
  // Lines beyond the map that no road on it owns carry freight to the edge towns, as a road of their own that is no company.
  const beyond = (scenario.edgeLines ?? []).filter((l) => !l.road && !l.opens).map(beyondRoad);
  for (const railroad of [...scenario.railroads, ...beyond]) {
    for (const segment of railroad.segments) {
      const j = segment.junction;
      if (!j) {
        edges.get(segment.from)?.push({ railroad, segment, to: segment.to, miles: segment.miles });
        edges.get(segment.to)?.push({ railroad, segment, to: segment.from, miles: segment.miles });
        continue;
      }
      // A spur joins its town to both stations of the line it leaves, by way of the junction.
      j.on.forEach((end, i) => {
        if (end === segment.to) return;
        const miles = segment.miles + j.along[i]!;
        edges.get(end)?.push({ railroad, segment, to: segment.to, miles });
        edges.get(segment.to)?.push({ railroad, segment, to: end, miles });
      });
    }
  }
  return { scenario, cities, railroads, edges, ...(beyond.length ? { beyond } : {}), ...(interchange && Object.keys(interchange).length ? { interchange } : {}), ...(gaugeShut ? { gaugeShut } : {}) };
}

export function routeMiles(railroad: Railroad): number {
  return railroad.segments.reduce((sum, s) => sum + s.miles, 0);
}

export function doubleTrackMiles(railroad: Railroad): number {
  return railroad.segments.reduce((sum, s) => sum + (s.double ? s.miles : 0), 0);
}

/** Cities a railroad reaches, in the order its segments list them. */
export function citiesServed(railroad: Railroad): string[] {
  const seen: string[] = [];
  for (const s of railroad.segments) {
    for (const id of [s.from, s.to]) if (!seen.includes(id)) seen.push(id);
  }
  return seen;
}

/** A road of the network by id: one on the map, or a connecting line beyond it. */
export function roadIn(network: Network, id: string): Railroad | undefined {
  return network.railroads.get(id) ?? network.beyond?.find((r) => r.id === id);
}

/** Railroads with track into a city. */
export function railroadsAt(network: Network, cityId: string): Railroad[] {
  const out: Railroad[] = [];
  for (const edge of network.edges.get(cityId) ?? []) {
    // The connecting lines beyond the map are no company: they carry freight, but no road on the map is at a town by them.
    if (!out.includes(edge.railroad) && !isBeyond(edge.railroad.id)) out.push(edge.railroad);
  }
  return out;
}

/** Cities one segment away, with the railroads that join them. */
export function neighbours(network: Network, cityId: string): { city: string; railroads: string[]; miles: number }[] {
  const byCity = new Map<string, { city: string; railroads: string[]; miles: number }>();
  for (const edge of network.edges.get(cityId) ?? []) {
    const entry = byCity.get(edge.to) ?? { city: edge.to, railroads: [], miles: edge.miles };
    entry.railroads.push(edge.railroad.id);
    entry.miles = Math.min(entry.miles, edge.miles);
    byCity.set(edge.to, entry);
  }
  return [...byCity.values()];
}

/**
 * The cheapest way to ship between two cities. Cost is miles, plus a penalty
 * each time freight changes company and a larger one at a break of gauge.
 * Returns null when no track joins them. Railroads in `exclude` are not used.
 */
export function findRoute(network: Network, from: string, to: string, exclude?: ReadonlySet<string>): Route | null {
  return findRouteIn(network, from, to, exclude);
}

/** The traffic planner needs all of one origin's trees, but never another
 * origin's. Keep these private to that origin, so a route book retains routes,
 * not the intermediate Dijkstra states used to discover them. */
export function routeFinderForOrigin(network: Network, from: string): (to: string, exclude?: ReadonlySet<string>) => Route | null {
  const trees = new Map<string, RouteTree>();
  return (to, exclude) => findRouteIn(network, from, to, exclude, trees);
}

function findRouteIn(network: Network, from: string, to: string, exclude?: ReadonlySet<string>, scope?: Map<string, RouteTree>): Route | null {
  if (!network.cities.has(from) || !network.cities.has(to)) return null;
  if (from === to) return { from, to, miles: 0, legs: [], gaugeBreaks: [], interchanges: [] };
  // A place no track reaches has no route, and searching for one costs the whole map.
  if (!network.edges.get(from)?.length || !network.edges.get(to)?.length) return null;
  const tree = routeTree(network, from, exclude, scope);
  const end = tree.reached[indexOf(network).city.get(to)!]!;
  return end >= 0 ? buildRoute(network, tree, end) : null;
  function buildRoute(net: Network, t: RouteTree, end: number): Route {
    const steps: { from: string; edge: Edge }[] = [];
    for (let s = end; t.prev[s]! >= 0; s = t.prev[s]!) steps.push({ from: t.city[t.prev[s]!]!, edge: t.via[s]! });
    steps.reverse();
    const legs: RouteLeg[] = [];
    const gaugeBreaks: string[] = [];
    const interchanges: string[] = [];
    for (const { from: stepFrom, edge } of steps) {
      const last = legs[legs.length - 1];
      if (last && last.railroad === edge.railroad.id) {
        last.to = edge.to;
        last.miles += edge.miles;
        last.cities.push(edge.to);
      } else {
        if (last) {
          interchanges.push(stepFrom);
          if (roadIn(net, last.railroad)!.gauge !== edge.railroad.gauge) gaugeBreaks.push(stepFrom);
        }
        legs.push({ railroad: edge.railroad.id, from: stepFrom, to: edge.to, miles: edge.miles, cities: [stepFrom, edge.to] });
      }
    }
    return { from, to, miles: t.miles[end]!, legs, gaugeBreaks, interchanges };
  }
}

/**
 * The cheapest way into every city from one origin, kept as flat lists of search
 * states: each state's city, miles so far, the state it came from (-1 at the
 * origin) and the edge it came by. `reached` gives each numbered city's state, or -1.
 */
interface RouteTree {
  reached: Int32Array;
  city: string[];
  miles: number[];
  prev: number[];
  via: (Edge | null)[];
}
// Interactive and reachability queries reuse recent origins, but must not
// pin an ever-growing set of exclusion trees for a live world. The bulk
// traffic planner has its own origin-scoped cache, so this limit cannot
// cause repeated searches inside the planner.
const routeTrees = new WeakMap<Network, Map<string, RouteTree>>();
export const ROUTE_TREE_CACHE_LIMIT = 32;

/** Diagnostic counts only; no search internals or mutable cache are exposed. */
export function routeTreeCacheStats(network: Network): { trees: number; states: number } {
  const trees = routeTrees.get(network);
  let states = 0;
  for (const tree of trees?.values() ?? []) states += tree.prev.length;
  return { trees: trees?.size ?? 0, states };
}

/** The network with its cities and roads numbered, so the route search can keep its books in plain arrays. */
interface NetworkIndex {
  city: Map<string, number>;
  road: Map<string, number>;
  roads: Railroad[];
  /** Edges leaving each numbered city: far city, road number, miles, and the edge itself. */
  out: { to: number; road: number; miles: number; edge: Edge }[][];
  /** The extra cost of handing freight from one numbered road to another, road * roads + road; missing when there is none. */
  extra?: Float64Array;
}
const indexes = new WeakMap<Network, NetworkIndex>();

function indexOf(network: Network): NetworkIndex {
  let ix = indexes.get(network);
  if (ix) return ix;
  const ids = [...network.cities.keys()];
  const city = new Map(ids.map((id, i) => [id, i]));
  const roads = [...network.railroads.values(), ...(network.beyond ?? [])];
  const road = new Map(roads.map((r, i) => [r.id, i]));
  const out = ids.map((id) => (network.edges.get(id) ?? []).map((edge) => ({ to: city.get(edge.to)!, road: road.get(edge.railroad.id)!, miles: edge.miles, edge })));
  let extra: Float64Array | undefined;
  if (network.interchange) {
    extra = new Float64Array(roads.length * roads.length);
    for (const [k, v] of Object.entries(network.interchange)) {
      const [a, b] = k.split('|') as [string, string];
      const ia = road.get(a), ib = road.get(b);
      if (ia === undefined || ib === undefined) continue;
      extra[ia * roads.length + ib] = v;
      extra[ib * roads.length + ia] = v;
    }
  }
  ix = { city, road, roads, out, ...(extra ? { extra } : {}) };
  indexes.set(network, ix);
  return ix;
}

/** A binary heap of numbers ordered by a cost given with each, ties going to the one pushed first. */
class Heap {
  private items: number[] = [];
  private keys: number[] = [];
  private order: number[] = [];
  private seq = 0;
  get size(): number {
    return this.items.length;
  }
  private less(i: number, j: number): boolean {
    const a = this.keys[i]!, b = this.keys[j]!;
    return a < b || (a === b && this.order[i]! < this.order[j]!);
  }
  private swap(i: number, j: number): void {
    const it = this.items[i]!, k = this.keys[i]!, o = this.order[i]!;
    this.items[i] = this.items[j]!;
    this.keys[i] = this.keys[j]!;
    this.order[i] = this.order[j]!;
    this.items[j] = it;
    this.keys[j] = k;
    this.order[j] = o;
  }
  push(n: number, cost: number): void {
    this.items.push(n);
    this.keys.push(cost);
    this.order.push(this.seq++);
    for (let i = this.items.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.items[0]!;
    const last = this.items.pop()!;
    const lastKey = this.keys.pop()!;
    const lastOrder = this.order.pop()!;
    const size = this.items.length;
    if (size) {
      this.items[0] = last;
      this.keys[0] = lastKey;
      this.order[0] = lastOrder;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < size && this.less(l, m)) m = l;
        if (r < size && this.less(r, m)) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }
}

/**
 * Every city's cheapest arrival from one origin, found once and kept for the
 * network. State = (city, railroad arrived on); the first time a city is
 * taken off the open list is its cheapest way in.
 */
function routeTree(network: Network, from: string, exclude?: ReadonlySet<string>, scope?: Map<string, RouteTree>): RouteTree {
  let trees = scope ?? routeTrees.get(network);
  if (!trees) routeTrees.set(network, (trees = new Map()));
  const treeKey = JSON.stringify([from, exclude?.size ? [...exclude].sort() : []]);
  const cached = trees.get(treeKey);
  if (cached) {
    if (!scope) {
      trees.delete(treeKey);
      trees.set(treeKey, cached);
    }
    return cached;
  }
  const ix = indexOf(network);
  const roadsN = ix.roads.length + 1;
  const extra = ix.extra;
  const roadsCount = ix.roads.length;
  // A state is a city and the road arrived on (0 for none), numbered city * roadsN + road + 1.
  const best = new Float64Array(ix.out.length * roadsN).fill(Infinity);
  const tree: RouteTree = { reached: new Int32Array(ix.out.length).fill(-1), city: [], miles: [], prev: [], via: [] };
  const cost: number[] = [];
  const at: number[] = [];
  const roadNum: number[] = [];
  const heap = new Heap();
  const barred = new Uint8Array(ix.roads.length);
  for (const id of exclude ?? []) {
    const r = ix.road.get(id);
    if (r !== undefined) barred[r] = 1;
  }
  const origin = ix.city.get(from)!;
  tree.city.push(from);
  tree.miles.push(0);
  tree.prev.push(-1);
  tree.via.push(null);
  cost.push(0);
  at.push(origin);
  roadNum.push(-1);
  best[origin * roadsN] = 0;
  heap.push(0, 0);
  while (heap.size) {
    const n = heap.pop();
    const here = at[n]!;
    const c = cost[n]!;
    const on = roadNum[n]!;
    if (tree.reached[here]! < 0) tree.reached[here] = n;
    if (best[here * roadsN + on + 1]! < c) continue;
    const arrivedOn = on >= 0 ? ix.roads[on]! : null;
    const m = tree.miles[n]!;
    for (const e of ix.out[here]!) {
      if (barred[e.road]) continue;
      if (network.gaugeShut && arrivedOn && on !== e.road && arrivedOn.gauge !== e.edge.railroad.gauge) continue;
      let next = c + e.miles;
      if (arrivedOn && on !== e.road) {
        next += INTERCHANGE_PENALTY;
        if (arrivedOn.gauge !== e.edge.railroad.gauge) next += GAUGE_BREAK_PENALTY;
        if (extra) next = Math.max(c + e.miles, next + extra[on * roadsCount + e.road]!);
      }
      const k = e.to * roadsN + e.road + 1;
      if (next < best[k]!) {
        best[k] = next;
        const s = cost.length;
        cost.push(next);
        at.push(e.to);
        roadNum.push(e.road);
        tree.city.push(e.edge.to);
        tree.miles.push(m + e.miles);
        tree.prev.push(n);
        tree.via.push(e.edge);
        heap.push(s, next);
      }
    }
  }
  if (!scope && trees.size >= ROUTE_TREE_CACHE_LIMIT) trees.delete(trees.keys().next().value!);
  trees.set(treeKey, tree);
  return tree;
}

/** Shortest distance in miles from one city to every other, ignoring changes of company. Unreached cities are Infinity. */
export function milesFrom(network: Network, from: string): Float64Array {
  const ix = indexOf(network);
  const dist = new Float64Array(ix.out.length).fill(Infinity);
  const start = ix.city.get(from);
  if (start === undefined) return dist;
  dist[start] = 0;
  const heap = new Heap();
  heap.push(start, 0);
  const done = new Uint8Array(ix.out.length);
  while (heap.size) {
    const here = heap.pop();
    if (done[here]) continue;
    done[here] = 1;
    for (const e of ix.out[here]!) {
      const d = dist[here]! + e.miles;
      if (d < dist[e.to]!) {
        dist[e.to] = d;
        heap.push(e.to, d);
      }
    }
  }
  return dist;
}

/** A city's number in the network's index, for reading the arrays milesFrom returns. */
export function cityNumber(network: Network, id: string): number | undefined {
  return indexOf(network).city.get(id);
}
