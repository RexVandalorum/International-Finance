import { cityNumber, findRoute, roadIn, routeFinderForOrigin, GAUGE_BREAK_PENALTY, INTERCHANGE_PENALTY, milesFrom, type Network } from './network';
import type { City, Freight, Route } from './types';
import { isSouth, onEra } from './era';
import { worldMap } from './worldMaps';
import { WORLD_SEASONS } from './worldMaps/seasons';

// How freight and passengers move across the network.
//
// Each city sends out a yearly volume of each freight. A gravity model shares
// it among the cities that want it, weighted by size, special draw and
// distance. Each shipment then chooses among the competing routes by price:
// the cheapest route gets the most, a more costly one still gets some. In open
// season the lakes, the Erie Canal and the Hudson take part of the traffic
// that water can reach.

/** Iron goes as its own freight only on maps with regional markets. Elsewhere no town ships any, and it is part of the merchandise. */
export const FREIGHTS: Freight[] = ['grain', 'livestock', 'coal', 'iron', 'merchandise', 'passengers'];

export const FREIGHT_LABEL: Record<Freight, string> = {
  grain: 'Grain and flour',
  livestock: 'Livestock',
  coal: 'Coal',
  iron: 'Ore and iron',
  merchandise: 'Merchandise',
  passengers: 'Passengers',
};
// In the South the grain cars carry cotton: the bale moves at the grain rate.
onEra((id) => { FREIGHT_LABEL.grain = worldMap(id)?.freight ?? (isSouth(id) ? 'Cotton and grain' : 'Grain and flour'); });

/** Standard charges in cents per ton-mile (passengers: per passenger-mile). */
export const BASE_RATE: Record<Freight, number> = {
  grain: 2.4,
  livestock: 2.8,
  coal: 1.6,
  iron: 2.4,
  merchandise: 3.6,
  passengers: 2.4,
};

/** Running cost in cents per ton-mile (per passenger-mile) on a typical line. */
export const BASE_COST: Record<Freight, number> = {
  grain: 1.5,
  livestock: 1.8,
  coal: 1.1,
  iron: 1.5,
  merchandise: 1.9,
  passengers: 1.7,
};

/** Dollars a ton (or a passenger) for handing over to another company or reloading at a break of gauge. */
export const INTERCHANGE_COST = 0.3;
export const GAUGE_BREAK_COST = 1.5;
/** The part of the first that two members of the Clearing House are saved. */
export const CLEARED_PART = 0.5;

/** How sharply shippers favour the cheapest route. Smaller is sharper. */
const ROUTE_SPREAD = 0.1;
/** Routes more costly than this multiple of the cheapest are not considered. */
const ROUTE_CUTOFF = 1.3;
/** How quickly the pull of a destination falls with distance. */
const DISTANCE_DECAY = 0.6;
/** Scales the cities' shipping figures to the share that goes by rail between the cities on the map. */
export const VOLUME_SCALE: Record<Freight, number> = { grain: 0.65, livestock: 0.65, coal: 0.65, iron: 0.65, merchandise: 0.6, passengers: 0.35 };

/** Share of traffic that goes by water between water-connected cities in open season. */
export const WATER_SHARE: Record<Freight, number> = {
  grain: 0.65,
  livestock: 0.15,
  coal: 0.45,
  iron: 0.45,
  merchandise: 0.35,
  passengers: 0.25,
};

/** Months when the lakes, the canal and the Hudson are open to boats. */
export function waterOpen(month: number): boolean {
  return month >= 4 && month <= 11;
}

/** Months when the Rhine, the Elbe and the Oder carry boats: the ice stops them for the turn of the year. */
export function riversOpen(month: number): boolean {
  return month >= 3;
}

/** Grain moves after the harvest; passengers travel more in summer. Each averages 1 over the year. */
export const SEASON: Record<Freight, number[]> = {
  grain: [0.75, 0.65, 0.65, 0.7, 0.8, 0.8, 0.9, 1.1, 1.3, 1.5, 1.6, 1.25],
  livestock: [0.9, 0.85, 0.9, 0.95, 1, 1, 1, 1.05, 1.1, 1.15, 1.1, 1],
  coal: [1.15, 1.1, 1, 0.9, 0.9, 0.9, 0.9, 0.95, 1, 1.05, 1.1, 1.15],
  // The ore comes down the lakes while they are open.
  iron: [0.85, 0.85, 0.95, 1.05, 1.1, 1.1, 1.05, 1.05, 1.05, 1.05, 1, 0.9],
  merchandise: [0.9, 0.9, 1, 1.05, 1.05, 1, 0.95, 0.95, 1.05, 1.1, 1.05, 1],
  passengers: [0.8, 0.8, 0.9, 1, 1.05, 1.15, 1.2, 1.2, 1.05, 1, 0.9, 0.95],
};
/** In the South the harvest is cotton: at the depots in September, over by spring, and nothing in the summer. It averages 1 as well. */
const COTTON_SEASON = [1.5, 1.25, 0.95, 0.7, 0.5, 0.4, 0.35, 0.4, 0.9, 1.6, 1.8, 1.65];
const GRAIN_SEASON = SEASON.grain;
/** Coal is burned most in the cold months. The South's winters are short and mild, so its year swings less. */
const SOUTH_COAL_SEASON = [1.08, 1.06, 1, 0.95, 0.95, 0.95, 0.95, 0.97, 1, 1.02, 1.04, 1.08];
/** The coal year of the northern maps, which the others replace. */
export const NORTH_COAL_SEASON = SEASON.coal;
onEra((id) => {
  SEASON.grain = isSouth(id) ? COTTON_SEASON : WORLD_SEASONS[id]?.grain ?? GRAIN_SEASON;
  SEASON.coal = WORLD_SEASONS[id]?.coal ?? (isSouth(id) ? SOUTH_COAL_SEASON : NORTH_COAL_SEASON);
});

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
export function draw(city: City, freight: Freight): number {
  const size = city.population / 100_000;
  const special = city.draws?.[freight] ?? 0;
  switch (freight) {
    case 'grain':
    case 'livestock':
      // Food goes east to the big cities and the export ports.
      return special + (city.west ? 0.05 : 0.3) * size;
    case 'coal':
      return special + 0.5 * size;
    case 'iron':
      // Ore goes to the furnaces, and pig, bar and rails to the shops and the railroads.
      return special + (city.west ? 0.6 : 0.4) * size;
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
  return (a.water === 'ohio') === (b.water === 'ohio') && a.waterway === b.waterway;
}

export function routeCost(network: Network, route: Route, freight: Freight, rates: Rates): number {
  let cost = 0;
  for (const leg of route.legs) {
    const rr = roadIn(network, leg.railroad)!;
    cost += (leg.miles * BASE_RATE[freight] * (rates[rr.id] ?? rr.rateIndex ?? 1)) / 100;
  }
  return cost + (route.interchanges.length - (route.cleared ?? 0) * CLEARED_PART) * INTERCHANGE_COST + route.gaugeBreaks.length * GAUGE_BREAK_COST;
}

/** A handful of distinct routes between two cities: the best, then the best avoiding each railroad it uses. */
export function candidateRoutes(network: Network, from: string, to: string): Route[] {
  return candidates(to, (dest, exclude) => findRoute(network, from, dest, exclude));
}

function candidates(to: string, find: (to: string, exclude?: ReadonlySet<string>) => Route | null): Route[] {
  const best = find(to);
  if (!best) return [];
  const routes = [best];
  const seen = new Set([signature(best)]);
  const queue = [best];
  // Each road is avoided once: asking again finds the same route, already taken or turned away.
  const tried = new Set<string>();
  while (queue.length && routes.length < 5) {
    const base = queue.shift()!;
    for (const leg of base.legs) {
      if (tried.has(leg.railroad)) continue;
      tried.add(leg.railroad);
      const exclude = new Set([leg.railroad]);
      const alt = find(to, exclude);
      if (alt && !seen.has(signature(alt)) && alt.miles < best.miles * 1.6) {
        seen.add(signature(alt));
        routes.push(alt);
        queue.push(alt);
      }
    }
  }
  return routes;
}

const signature = (r: Route) => r.legs.map((l) => `${l.railroad}:${l.from}-${l.to}${l.over ? '*' : ''}`).join('/');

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
/** How far under the smallest flow a pair may look, at its most, and still have its routes traced. */
const TRACE_MARGIN = 0.5;

/** The routes found between each pair of cities, keyed "from>to". */
export type RouteBook = Map<string, Route[]>;

/**
 * Which of an older network's routes still stand once new track opens. A pair
 * keeps its routes unless a path over the new track could displace one of them
 * or join them as an alternate. Most pairs on a big map are nowhere near a new
 * branch line, so most routes carry over.
 */
export function routesStillGood(book: RouteBook, network: Network, added: { from: string; to: string; miles: number }[]): RouteBook {
  const near = new Map<string, Float64Array>();
  const from = (id: string) => {
    let d = near.get(id);
    if (!d) near.set(id, (d = milesFrom(network, id)));
    return d;
  };
  const kept: RouteBook = new Map();
  for (const [k, routes] of book) {
    const [a, b] = k.split('>') as [string, string];
    const ia = cityNumber(network, a), ib = cityNumber(network, b);
    if (ia === undefined || ib === undefined) continue;
    // A route over the new track matters only if it could beat one of the routes found, or be
    // let in as an alternate (under 1.6 times the best route's miles). Either needs it shorter
    // than the most costly route kept or that 1.6 times, and it is at least as long as its miles.
    const cost = (r: Route) => r.miles + r.interchanges.length * INTERCHANGE_PENALTY + r.gaugeBreaks.length * GAUGE_BREAK_PENALTY;
    const limit = routes.length ? Math.max(1.6 * routes[0]!.miles, ...routes.map(cost)) + 1 : Infinity;
    let touched = false;
    for (const s of added) {
      const du = from(s.from), dv = from(s.to);
      const through = Math.min(du[ia]! + s.miles + dv[ib]!, dv[ia]! + s.miles + du[ib]!);
      if (through <= limit) {
        touched = true;
        break;
      }
    }
    if (!touched) kept.set(k, routes);
  }
  return kept;
}

/** The year's flows across the network, reusing any routes already known to stand. */
export function buildFlows(network: Network, known?: RouteBook): Flow[] {
  return planFlows(network, known).flows;
}

export function planFlows(network: Network, known?: RouteBook): { flows: Flow[]; book: RouteBook } {
  const cities = network.scenario.cities;
  const minFlow = network.scenario.minFlow ?? MIN_FLOW;
  const { coasters } = network.scenario;
  const routeCache: RouteBook = new Map();
  const flows: Flow[] = [];
  for (const origin of cities) {
    if (!FREIGHTS.some((f) => (origin.ships?.[f] ?? 0) > 0)) continue;
    const find = routeFinderForOrigin(network, origin.id);
    const routesFor = (to: string) => {
      const k = `${origin.id}>${to}`;
      let r = routeCache.get(k);
      if (!r) routeCache.set(k, (r = known?.get(k) ?? candidates(to, find)));
      return r;
    };
    // The shortest track miles to every town bound each pair's pull from above (the route taken
    // is never shorter), so the pairs too far apart to trade are known before any route is found.
    const miles = milesFrom(network, origin.id);
    for (const freight of FREIGHTS) {
      const supply = (origin.ships?.[freight] ?? 0) * VOLUME_SCALE[freight];
      if (supply <= 0) continue;
      const reach: { city: City; most: number }[] = [];
      let most = 0;
      for (const dest of cities) {
        if (dest.id === origin.id) continue;
        const pull = draw(dest, freight);
        if (pull <= 0) continue;
        const d = miles[cityNumber(network, dest.id)!]!;
        if (!Number.isFinite(d)) continue;
        const w = pull * Math.pow(Math.max(d, 40), -DISTANCE_DECAY);
        if (w <= 0) continue;
        reach.push({ city: dest, most: w });
        most += w;
      }
      const targets: { city: City; weight: number; routes: Route[] }[] = [];
      // What the pairs left untraced would have drawn, counted at their most.
      let untraced = 0;
      for (const r of reach) {
        if ((supply * r.most) / most < minFlow * TRACE_MARGIN) {
          untraced += r.most;
          continue;
        }
        const routes = routesFor(r.city.id);
        if (!routes.length) continue;
        const pull = draw(r.city, freight);
        const w = pull * Math.pow(Math.max(routes[0]!.miles, 40), -DISTANCE_DECAY);
        if (w > 0) targets.push({ city: r.city, weight: w, routes });
      }
      // Trickles too small to matter are left out, and their share goes to the rest.
      const total = targets.reduce((s, t) => s + t.weight, 0) + untraced;
      const kept = targets.filter((t) => (supply * t.weight) / total >= minFlow);
      const keptTotal = kept.reduce((s, t) => s + t.weight, 0);
      for (const t of kept) {
        const bySea = coasters && origin.port === 'sea' && t.city.port === 'sea' && t.routes[0]!.miles > coasters.over ? coasters.share[freight] : 0;
        const volume = ((supply * t.weight) / keptTotal) * (1 - bySea);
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
  return { flows, book: routeCache };
}
