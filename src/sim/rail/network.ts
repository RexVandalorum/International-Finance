import type { City, Railroad, RailScenario, Route, RouteLeg, Segment } from './types';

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
}

export function buildNetwork(scenario: RailScenario): Network {
  const cities = new Map(scenario.cities.map((c) => [c.id, c]));
  const railroads = new Map(scenario.railroads.map((r) => [r.id, r]));
  const edges = new Map<string, Edge[]>(scenario.cities.map((c) => [c.id, []]));
  for (const railroad of scenario.railroads) {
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
  return { scenario, cities, railroads, edges };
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

/** Railroads with track into a city. */
export function railroadsAt(network: Network, cityId: string): Railroad[] {
  const out: Railroad[] = [];
  for (const edge of network.edges.get(cityId) ?? []) {
    if (!out.includes(edge.railroad)) out.push(edge.railroad);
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
  if (!network.cities.has(from) || !network.cities.has(to)) return null;
  if (from === to) return { from, to, miles: 0, legs: [], gaugeBreaks: [], interchanges: [] };
  // A place no track reaches has no route, and searching for one costs the whole map.
  if (!network.edges.get(from)?.length || !network.edges.get(to)?.length) return null;
  const end = routeTree(network, from, exclude).get(to);
  return end ? buildRoute(network, end) : null;
  function buildRoute(net: Network, end: RouteState): Route {
    const steps: { from: string; edge: Edge }[] = [];
    for (let s: RouteState | null = end; s?.prev && s.via; s = s.prev) steps.unshift({ from: s.prev.city, edge: s.via });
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
          if (net.railroads.get(last.railroad)!.gauge !== edge.railroad.gauge) gaugeBreaks.push(stepFrom);
        }
        legs.push({ railroad: edge.railroad.id, from: stepFrom, to: edge.to, miles: edge.miles, cities: [stepFrom, edge.to] });
      }
    }
    return { from, to, miles: end.miles, legs, gaugeBreaks, interchanges };
  }
}

type RouteState = { city: string; railroad: string | null; cost: number; miles: number; prev: RouteState | null; via: Edge | null };
const routeTrees = new WeakMap<Network, Map<string, Map<string, RouteState>>>();

/** The network with its cities and roads numbered, so the route search can keep its books in plain arrays. */
interface NetworkIndex {
  city: Map<string, number>;
  road: Map<string, number>;
  roads: Railroad[];
  /** Edges leaving each numbered city: far city, road number, miles, and the edge itself. */
  out: { to: number; road: number; miles: number; edge: Edge }[][];
}
const indexes = new WeakMap<Network, NetworkIndex>();

function indexOf(network: Network): NetworkIndex {
  let ix = indexes.get(network);
  if (ix) return ix;
  const ids = [...network.cities.keys()];
  const city = new Map(ids.map((id, i) => [id, i]));
  const roads = [...network.railroads.values()];
  const road = new Map(roads.map((r, i) => [r.id, i]));
  const out = ids.map((id) => (network.edges.get(id) ?? []).map((edge) => ({ to: city.get(edge.to)!, road: road.get(edge.railroad.id)!, miles: edge.miles, edge })));
  ix = { city, road, roads, out };
  indexes.set(network, ix);
  return ix;
}

/** A binary heap of numbers ordered by a cost array, ties going to the one pushed first. */
class Heap {
  private items: number[] = [];
  private order: number[] = [];
  private seq = 0;
  constructor(private cost: (n: number) => number) {}
  get size(): number {
    return this.items.length;
  }
  private less(i: number, j: number): boolean {
    const a = this.cost(this.items[i]!), b = this.cost(this.items[j]!);
    return a < b || (a === b && this.order[i]! < this.order[j]!);
  }
  private swap(i: number, j: number): void {
    [this.items[i], this.items[j]] = [this.items[j]!, this.items[i]!];
    [this.order[i], this.order[j]] = [this.order[j]!, this.order[i]!];
  }
  push(n: number): void {
    this.items.push(n);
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
    const lastOrder = this.order.pop()!;
    if (this.items.length) {
      this.items[0] = last;
      this.order[0] = lastOrder;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < this.items.length && this.less(l, m)) m = l;
        if (r < this.items.length && this.less(r, m)) m = r;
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
function routeTree(network: Network, from: string, exclude?: ReadonlySet<string>): Map<string, RouteState> {
  let trees = routeTrees.get(network);
  if (!trees) routeTrees.set(network, (trees = new Map()));
  const treeKey = `${from}|${exclude ? [...exclude].sort().join(',') : ''}`;
  const cached = trees.get(treeKey);
  if (cached) return cached;
  const ix = indexOf(network);
  const roadsN = ix.roads.length + 1;
  // A state is a city and the road arrived on (0 for none), numbered city * roadsN + road + 1.
  const best = new Float64Array(ix.out.length * roadsN).fill(Infinity);
  const states: RouteState[] = [];
  const heap = new Heap((n) => states[n]!.cost);
  const done = new Uint8Array(ix.out.length);
  const barred = new Uint8Array(ix.roads.length);
  for (const id of exclude ?? []) {
    const r = ix.road.get(id);
    if (r !== undefined) barred[r] = 1;
  }
  const reached = new Map<string, RouteState>();
  const origin = ix.city.get(from)!;
  states.push({ city: from, railroad: null, cost: 0, miles: 0, prev: null, via: null });
  best[origin * roadsN] = 0;
  heap.push(0);
  const roadNum: number[] = [-1];
  while (heap.size) {
    const n = heap.pop();
    const current = states[n]!;
    const here = ix.city.get(current.city)!;
    const on = roadNum[n]!;
    if (!done[here]) {
      done[here] = 1;
      reached.set(current.city, current);
    }
    if (best[here * roadsN + on + 1]! < current.cost) continue;
    const arrivedOn = on >= 0 ? ix.roads[on]! : null;
    for (const e of ix.out[here]!) {
      if (barred[e.road]) continue;
      let cost = current.cost + e.miles;
      if (arrivedOn && on !== e.road) {
        cost += INTERCHANGE_PENALTY;
        if (arrivedOn.gauge !== e.edge.railroad.gauge) cost += GAUGE_BREAK_PENALTY;
      }
      const k = e.to * roadsN + e.road + 1;
      if (cost < best[k]!) {
        best[k] = cost;
        roadNum.push(e.road);
        states.push({ city: e.edge.to, railroad: e.edge.railroad.id, cost, miles: current.miles + e.miles, prev: current, via: e.edge });
        heap.push(states.length - 1);
      }
    }
  }
  trees.set(treeKey, reached);
  return reached;
}

/** Shortest distance in miles from one city to every other, ignoring changes of company. Unreached cities are Infinity. */
export function milesFrom(network: Network, from: string): Float64Array {
  const ix = indexOf(network);
  const dist = new Float64Array(ix.out.length).fill(Infinity);
  const start = ix.city.get(from);
  if (start === undefined) return dist;
  dist[start] = 0;
  const heap = new Heap((n) => dist[n]!);
  heap.push(start);
  const done = new Uint8Array(ix.out.length);
  while (heap.size) {
    const here = heap.pop();
    if (done[here]) continue;
    done[here] = 1;
    for (const e of ix.out[here]!) {
      const d = dist[here]! + e.miles;
      if (d < dist[e.to]!) {
        dist[e.to] = d;
        heap.push(e.to);
      }
    }
  }
  return dist;
}

/** A city's number in the network's index, for reading the arrays milesFrom returns. */
export function cityNumber(network: Network, id: string): number | undefined {
  return indexOf(network).city.get(id);
}
