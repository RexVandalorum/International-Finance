import { findRoute, type Network } from './network';
import type { City, Freight, Route } from './types';

// How freight and passengers move across the network.
//
// Each city sends out a yearly volume of each freight. A gravity model shares
// it among the cities that want it, weighted by size, special draw and
// distance. Each shipment then chooses among the competing routes by price:
// the cheapest route gets the most, a dearer one still gets some. In open
// season the lakes, the Erie Canal and the Hudson take part of the traffic
// that water can reach.

export const FREIGHTS: Freight[] = ['grain', 'livestock', 'coal', 'merchandise', 'passengers'];

export const FREIGHT_LABEL: Record<Freight, string> = {
  grain: 'Grain and flour',
  livestock: 'Livestock',
  coal: 'Coal',
  merchandise: 'Merchandise',
  passengers: 'Passengers',
};

/** Standard charges in cents per ton-mile (passengers: per passenger-mile). */
export const BASE_RATE: Record<Freight, number> = {
  grain: 2.4,
  livestock: 2.8,
  coal: 1.6,
  merchandise: 3.6,
  passengers: 2.4,
};

/** Running cost in cents per ton-mile (per passenger-mile) on a typical line. */
export const BASE_COST: Record<Freight, number> = {
  grain: 1.5,
  livestock: 1.8,
  coal: 1.1,
  merchandise: 1.9,
  passengers: 1.7,
};

/** Dollars a ton (or a passenger) for handing over to another company or reloading at a break of gauge. */
export const INTERCHANGE_COST = 0.3;
export const GAUGE_BREAK_COST = 1.5;

/** How sharply shippers favour the cheapest route. Smaller is sharper. */
const ROUTE_SPREAD = 0.1;
/** Routes dearer than this multiple of the cheapest are not considered. */
const ROUTE_CUTOFF = 1.3;
/** How quickly the pull of a destination falls with distance. */
const DISTANCE_DECAY = 0.6;
/** Scales the cities' shipping figures to the share that goes by rail between the cities on the map. */
export const VOLUME_SCALE: Record<Freight, number> = { grain: 0.65, livestock: 0.65, coal: 0.65, merchandise: 0.6, passengers: 0.35 };

/** Share of traffic that goes by water between water-connected cities in open season. */
export const WATER_SHARE: Record<Freight, number> = {
  grain: 0.65,
  livestock: 0.15,
  coal: 0.45,
  merchandise: 0.35,
  passengers: 0.25,
};

/** Months when the lakes, the canal and the Hudson are open to boats. */
export function waterOpen(month: number): boolean {
  return month >= 4 && month <= 11;
}

/** Grain moves after the harvest; passengers travel more in summer. Each averages 1 over the year. */
export const SEASON: Record<Freight, number[]> = {
  grain: [0.75, 0.65, 0.65, 0.7, 0.8, 0.8, 0.9, 1.1, 1.3, 1.5, 1.6, 1.25],
  livestock: [0.9, 0.85, 0.9, 0.95, 1, 1, 1, 1.05, 1.1, 1.15, 1.1, 1],
  coal: [1.15, 1.1, 1, 0.9, 0.9, 0.9, 0.9, 0.95, 1, 1.05, 1.1, 1.15],
  merchandise: [0.9, 0.9, 1, 1.05, 1.05, 1, 0.95, 0.95, 1.05, 1.1, 1.05, 1],
  passengers: [0.8, 0.8, 0.9, 1, 1.05, 1.15, 1.2, 1.2, 1.05, 1, 0.9, 0.95],
};

export interface RouteOption {
  route: Route;
  /** Share of this flow's rail traffic that takes the route. */
  share: number;
}

/** A yearly movement of one freight from one city to another, before seasons and growth. */
export interface Flow {
  from: string;
  to: string;
  freight: Freight;
  /** Thousands of tons (or of trips) a year. */
  volume: number;
  /** Whether water competes for this flow in open season. */
  water: boolean;
  /** Competing rail routes, cheapest by distance first. */
  routes: Route[];
}

export type Rates = Record<string, number>;

/** Each city's pull on a freight: its size, plus any special draw. */
function draw(city: City, freight: Freight): number {
  const size = city.population / 100_000;
  const special = city.draws?.[freight] ?? 0;
  switch (freight) {
    case 'grain':
    case 'livestock':
      // Food goes east to the big cities and the export ports.
      return special + (city.west ? 0.05 : 0.3) * size;
    case 'coal':
      return special + 0.5 * size;
    case 'merchandise':
      // Manufactured goods go west and to the interior.
      return special + (city.west ? 1.2 : 0.4) * size;
    case 'passengers':
      return Math.sqrt(size);
  }
}

/** Both ends can be reached by boat: the lakes, the Erie Canal and the Hudson form one system, the Ohio another. */
function waterLinked(a: City, b: City): boolean {
  if (!a.water || !b.water) return false;
  return (a.water === 'ohio') === (b.water === 'ohio');
}

export function routeCost(network: Network, route: Route, freight: Freight, rates: Rates): number {
  let cost = 0;
  for (const leg of route.legs) {
    const rr = network.railroads.get(leg.railroad)!;
    cost += (leg.miles * BASE_RATE[freight] * (rates[rr.id] ?? rr.rateIndex ?? 1)) / 100;
  }
  return cost + route.interchanges.length * INTERCHANGE_COST + route.gaugeBreaks.length * GAUGE_BREAK_COST;
}

/** A handful of distinct routes between two cities: the best, then the best avoiding each railroad it uses. */
export function candidateRoutes(network: Network, from: string, to: string): Route[] {
  const best = findRoute(network, from, to);
  if (!best) return [];
  const routes = [best];
  const seen = new Set([signature(best)]);
  const queue = [best];
  while (queue.length && routes.length < 5) {
    const base = queue.shift()!;
    for (const leg of base.legs) {
      const exclude = new Set([leg.railroad]);
      const alt = findRoute(network, from, to, exclude);
      if (alt && !seen.has(signature(alt)) && alt.miles < best.miles * 1.6) {
        seen.add(signature(alt));
        routes.push(alt);
        queue.push(alt);
      }
    }
  }
  return routes;
}

const signature = (r: Route) => r.legs.map((l) => `${l.railroad}:${l.from}-${l.to}`).join('/');

/** Shares of a flow across its routes, by price. */
export function shareRoutes(network: Network, routes: Route[], freight: Freight, rates: Rates): RouteOption[] {
  if (!routes.length) return [];
  const costs = routes.map((r) => routeCost(network, r, freight, rates));
  const min = Math.min(...costs);
  const weights = costs.map((c) => (c <= min * ROUTE_CUTOFF ? Math.exp(-(c - min) / (ROUTE_SPREAD * Math.max(min, 1))) : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  return routes.map((route, i) => ({ route, share: weights[i]! / total })).filter((o) => o.share > 0.005);
}

/** The smallest flow worth tracing over the map, in thousands a year. */
const MIN_FLOW = 0.2;

/** The year's flows across the network at the given rates. */
export function buildFlows(network: Network): Flow[] {
  const cities = network.scenario.cities;
  const routeCache = new Map<string, Route[]>();
  const routesFor = (a: string, b: string) => {
    const k = `${a}>${b}`;
    if (!routeCache.has(k)) routeCache.set(k, candidateRoutes(network, a, b));
    return routeCache.get(k)!;
  };

  const flows: Flow[] = [];
  for (const origin of cities) {
    for (const freight of FREIGHTS) {
      const supply = (origin.ships?.[freight] ?? 0) * VOLUME_SCALE[freight];
      if (supply <= 0) continue;
      const targets: { city: City; weight: number; routes: Route[] }[] = [];
      for (const dest of cities) {
        if (dest.id === origin.id) continue;
        const pull = draw(dest, freight);
        if (pull <= 0) continue;
        const routes = routesFor(origin.id, dest.id);
        if (!routes.length) continue;
        const w = pull * Math.pow(Math.max(routes[0]!.miles, 40), -DISTANCE_DECAY);
        if (w > 0) targets.push({ city: dest, weight: w, routes });
      }
      // Trickles too small to matter are left out, and their share goes to the rest.
      const total = targets.reduce((s, t) => s + t.weight, 0);
      const kept = targets.filter((t) => (supply * t.weight) / total >= MIN_FLOW);
      const keptTotal = kept.reduce((s, t) => s + t.weight, 0);
      for (const t of kept) {
        const volume = (supply * t.weight) / keptTotal;
        flows.push({
          from: origin.id,
          to: t.city.id,
          freight,
          volume,
          water: waterLinked(origin, t.city),
          routes: t.routes,
        });
      }
    }
  }
  return flows;
}
