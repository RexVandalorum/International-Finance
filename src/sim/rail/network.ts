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
      edges.get(segment.from)?.push({ railroad, segment, to: segment.to });
      edges.get(segment.to)?.push({ railroad, segment, to: segment.from });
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
    const entry = byCity.get(edge.to) ?? { city: edge.to, railroads: [], miles: edge.segment.miles };
    entry.railroads.push(edge.railroad.id);
    entry.miles = Math.min(entry.miles, edge.segment.miles);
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
        last.miles += edge.segment.miles;
        last.cities.push(edge.to);
      } else {
        if (last) {
          interchanges.push(stepFrom);
          if (net.railroads.get(last.railroad)!.gauge !== edge.railroad.gauge) gaugeBreaks.push(stepFrom);
        }
        legs.push({ railroad: edge.railroad.id, from: stepFrom, to: edge.to, miles: edge.segment.miles, cities: [stepFrom, edge.to] });
      }
    }
    return { from, to, miles: end.miles, legs, gaugeBreaks, interchanges };
  }
}

type RouteState = { city: string; railroad: string | null; cost: number; miles: number; prev: RouteState | null; via: Edge | null };
const routeTrees = new WeakMap<Network, Map<string, Map<string, RouteState>>>();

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
  const key = (city: string, railroad: string | null) => `${city}|${railroad ?? ''}`;
  const best = new Map<string, number>();
  const reached = new Map<string, RouteState>();
  // A binary heap on cost, ties going to the state found first.
  type Entry = { s: RouteState; n: number };
  const heap: Entry[] = [];
  let seq = 0;
  const less = (a: Entry, b: Entry) => a.s.cost < b.s.cost || (a.s.cost === b.s.cost && a.n < b.n);
  const push = (s: RouteState) => {
    heap.push({ s, n: seq++ });
    for (let i = heap.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!less(heap[i]!, heap[p]!)) break;
      [heap[i], heap[p]] = [heap[p]!, heap[i]!];
      i = p;
    }
  };
  const pop = (): RouteState => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && less(heap[l]!, heap[m]!)) m = l;
        if (r < heap.length && less(heap[r]!, heap[m]!)) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m]!, heap[i]!];
        i = m;
      }
    }
    return top.s;
  };
  push({ city: from, railroad: null, cost: 0, miles: 0, prev: null, via: null });
  best.set(key(from, null), 0);
  while (heap.length) {
    const current = pop();
    if (!reached.has(current.city)) reached.set(current.city, current);
    if ((best.get(key(current.city, current.railroad)) ?? Infinity) < current.cost) continue;
    const arrivedOn = current.railroad ? network.railroads.get(current.railroad)! : null;
    for (const edge of network.edges.get(current.city) ?? []) {
      if (exclude?.has(edge.railroad.id)) continue;
      let cost = current.cost + edge.segment.miles;
      if (arrivedOn && arrivedOn.id !== edge.railroad.id) {
        cost += INTERCHANGE_PENALTY;
        if (arrivedOn.gauge !== edge.railroad.gauge) cost += GAUGE_BREAK_PENALTY;
      }
      const k = key(edge.to, edge.railroad.id);
      if (cost < (best.get(k) ?? Infinity)) {
        best.set(k, cost);
        push({ city: edge.to, railroad: edge.railroad.id, cost, miles: current.miles + edge.segment.miles, prev: current, via: edge });
      }
    }
  }
  trees.set(treeKey, reached);
  return reached;
}
