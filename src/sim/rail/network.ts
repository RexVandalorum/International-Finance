import type { City, Gauge, Railroad, RailScenario, Route, RouteLeg, Segment } from './types';
import { beyondRoad, isBeyond } from './edgeTowns';

/** Extra cost, in equivalent miles, of handing freight to another company. */
export const INTERCHANGE_PENALTY = 10;
/** Extra cost, in equivalent miles, of unloading and reloading at a break of gauge. */
export const GAUGE_BREAK_PENALTY = 60;
/** What the Clearing House takes off the first of these, when both companies are in it. */
export const CLEARING_SAVES = 5;

/** Whether two lines take one another's cars: the same gauge, or a third rail that makes up the difference. */
export const gaugesMeet = (a: Gauge, b: Gauge): boolean => a === b || (a === 'mixed' && b !== 'provincial') || (b === 'mixed' && a !== 'provincial');

export interface Edge {
  railroad: Railroad;
  segment: Segment;
  /** The far end of the segment, seen from the city the edge leaves. */
  to: string;
  /** Miles between the two cities over it: a spur's own miles and the main line's to the junction. */
  miles: number;
  /** The company whose rails they are, when the railroad only has running powers over them. */
  over?: string;
}

/** One company's right to run its trains over another's rails. */
export interface TrackRight {
  /** Whose trains. */
  road: string;
  /** Whose rails. */
  over: string;
  from: string;
  to: string;
}

/** What Britain's companies have agreed among themselves that changes which way traffic goes. */
export interface Agreements {
  rights?: readonly TrackRight[];
  /** Members of the Railway Clearing House. */
  clearing?: readonly string[];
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
  /** Members of the Clearing House. */
  clearing?: ReadonlySet<string>;
  /** The connecting lines beyond the map that no road on it owns (edgeTowns.ts): in the edges, but not among the railroads, for they are no company. */
  beyond?: Railroad[];
}

/** The key of a pair of roads in a network's interchange costs, the same whichever way the freight goes. */
export const roadPair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** The shortest way between two towns on one company's own rails, or null when it has none. */
export function pathOn(road: Railroad, from: string, to: string): { segment: Segment; from: string; to: string; miles: number }[] | null {
  const best = new Map<string, number>([[from, 0]]);
  const via = new Map<string, { segment: Segment; from: string; to: string; miles: number }>();
  const open = [from];
  while (open.length) {
    open.sort((a, b) => best.get(a)! - best.get(b)!);
    const at = open.shift()!;
    if (at === to) break;
    for (const segment of road.segments) {
      if (segment.junction || (segment.from !== at && segment.to !== at)) continue;
      const next = segment.from === at ? segment.to : segment.from;
      const d = best.get(at)! + segment.miles;
      if (d >= (best.get(next) ?? Infinity)) continue;
      best.set(next, d);
      via.set(next, { segment, from: at, to: next, miles: segment.miles });
      if (!open.includes(next)) open.push(next);
    }
  }
  if (from === to || !via.has(to)) return null;
  const out: { segment: Segment; from: string; to: string; miles: number }[] = [];
  for (let at = to; at !== from; at = out[0]!.from) out.unshift(via.get(at)!);
  return out;
}

export function buildNetwork(scenario: RailScenario, interchange?: Record<string, number>, gaugeShut = false, agreed: Agreements = {}, boats: readonly Railroad[] = []): Network {
  const cities = new Map(scenario.cities.map((c) => [c.id, c]));
  const railroads = new Map(scenario.railroads.map((r) => [r.id, r]));
  const edges = new Map<string, Edge[]>(scenario.cities.map((c) => [c.id, []]));
  // Lines beyond the map that no road on it owns carry freight to the edge towns, as a road of their own that is no company.
  // Boats a road runs across a lake (lakeFerries.ts) go the same way: in the edges, worked on the road's account.
  const beyond = [...(scenario.edgeLines ?? []).filter((l) => !l.road && !l.opens).map(beyondRoad), ...boats];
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
  // A company with running powers has the other's rails in reach as if they were its own, except where it has rails of its own.
  for (const r of agreed.rights ?? []) {
    const railroad = railroads.get(r.road);
    const owner = railroads.get(r.over);
    if (!railroad || !owner || railroad === owner || !gaugesMeet(railroad.gauge, owner.gauge)) continue;
    for (const s of pathOn(owner, r.from, r.to) ?? []) {
      if (edges.get(s.from)!.some((e) => e.railroad === railroad && e.to === s.to)) continue;
      edges.get(s.from)!.push({ railroad, segment: s.segment, to: s.to, miles: s.miles, over: owner.id });
      edges.get(s.to)!.push({ railroad, segment: s.segment, to: s.from, miles: s.miles, over: owner.id });
    }
  }
  return { scenario, cities, railroads, edges, ...(agreed.clearing?.length ? { clearing: new Set(agreed.clearing) } : {}), ...(beyond.length ? { beyond } : {}), ...(interchange && Object.keys(interchange).length ? { interchange } : {}), ...(gaugeShut ? { gaugeShut } : {}) };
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
    if (!out.includes(edge.railroad) && !isBeyond(edge.railroad.id) && !edge.over) out.push(edge.railroad);
  }
  return out;
}

/** Cities one segment away, with the railroads that join them. */
export function neighbours(network: Network, cityId: string): { city: string; railroads: string[]; miles: number }[] {
  const byCity = new Map<string, { city: string; railroads: string[]; miles: number }>();
  for (const edge of network.edges.get(cityId) ?? []) {
    if (edge.over) continue;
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
    let cleared = 0;
    for (const { from: stepFrom, edge } of steps) {
      const last = legs[legs.length - 1];
      if (last && last.railroad === edge.railroad.id) {
        last.to = edge.to;
        last.miles += edge.miles;
        last.cities.push(edge.to);
      } else {
        if (last) {
          interchanges.push(stepFrom);
          if (net.clearing?.has(last.railroad) && net.clearing.has(edge.railroad.id)) cleared += 1;
          if (!gaugesMeet(roadIn(net, last.railroad)!.gauge, edge.railroad.gauge)) gaugeBreaks.push(stepFrom);
        }
        legs.push({ railroad: edge.railroad.id, from: stepFrom, to: edge.to, miles: edge.miles, cities: [stepFrom, edge.to] });
      }
      if (edge.over) {
        const leg = legs[legs.length - 1]!;
        (leg.over ??= []).push({ road: edge.over, from: stepFrom, to: edge.to, miles: edge.miles });
      }
    }
    return { from, to, miles: t.miles[end]!, legs, gaugeBreaks, interchanges, ...(cleared ? { cleared } : {}) };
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
  /** The cost of handing freight from one numbered road to another, road * roads + road, in equivalent miles. Infinite when it cannot be done. */
  hand: Float64Array;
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
  // Worked out once for each pair, since the search asks for it at every step.
  const n = roads.length;
  const hand = new Float64Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) {
    const [x, y] = [roads[a]!, roads[b]!];
    const meet = gaugesMeet(x.gauge, y.gauge);
    hand[a * n + b] = network.gaugeShut && !meet ? Infinity
      : INTERCHANGE_PENALTY + (meet ? 0 : GAUGE_BREAK_PENALTY) - (network.clearing?.has(x.id) && network.clearing.has(y.id) ? CLEARING_SAVES : 0);
  }
  if (network.interchange) {
    for (const [k, v] of Object.entries(network.interchange)) {
      const [a, b] = k.split('|') as [string, string];
      const ia = road.get(a), ib = road.get(b);
      if (ia === undefined || ib === undefined) continue;
      hand[ia * n + ib] = Math.max(0, hand[ia * n + ib]! + v);
      hand[ib * n + ia] = Math.max(0, hand[ib * n + ia]! + v);
    }
  }
  ix = { city, road, roads, out, hand };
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
  const hand = ix.hand;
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
    const m = tree.miles[n]!;
    for (const e of ix.out[here]!) {
      if (barred[e.road]) continue;
      const next = on >= 0 && on !== e.road ? c + e.miles + hand[on * roadsCount + e.road]! : c + e.miles;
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
