import { cityNumber, railroadsAt, type Network } from './network';
import { pointMiles } from './towns';
import { BASE_RATE } from './traffic';
import type { City } from './types';

// How well a town reaches its markets. What draws people to a place is not
// how many railroads come to it but what they do for it: how cheaply its
// farms and mills can send to the big cities and the ports, and how cheaply
// the cities' goods come back. A town's access is the size of every other
// place on the map, each weighed by what a ton costs to carry between them:
// by rail at the roads' own charges, by boat in the open season where the
// water joins them, or by wagon where nothing else goes. Competing roads hold
// a town's charges down; a road that gouges its towns starves them.
//
// The sizes are each place's people when the game opened, so a town's access
// moves only with the track, the boats and the charges, never with the
// growth it is meant to explain.

/** Dollars a ton-mile by wagon over the country roads. */
export const WAGON_RATE = 0.15;
/** Dollars a ton-mile by boat on the lakes, the canals and the rivers, against the railroads' standard. */
export const WATER_RATE = 0.35;
/** Dollars a ton for loading at one end and unloading at the other, whatever the haul. */
const TERMINAL = 1;
/** Each road more than one that serves a town takes this off its charges, to the most roads counted. */
export const COMPETITION = 0.1;
const MOST_ROADS = 4;
/** Freight weighs merchandise, the trade that makes a town. */
export const RATE = BASE_RATE.merchandise / 100;
/** Straight miles stretch this much along the roads and the rivers. */
export const WINDING = 1.2;

/** Both ends can be reached by boat on the same waters. */
export function waterLinked(a: City, b: City): boolean {
  if (!a.water || !b.water) return false;
  return (a.water === 'ohio') === (b.water === 'ohio') && a.waterway === b.waterway;
}

/** What a ton costs to send from one city to every other by rail, at each road's charges: Infinity where no track goes. */
export function chargesFrom(network: Network, from: string, rates: Record<string, number>): Float64Array {
  const ids = [...network.cities.keys()];
  const n = ids.length;
  const cost = new Float64Array(n).fill(Infinity);
  const start = cityNumber(network, from);
  if (start === undefined || !network.edges.get(from)?.length) return cost;
  cost[start] = 0;
  const done = new Uint8Array(n);
  // The maps are small: a plain scan for the cheapest open city does.
  for (;;) {
    let here = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) if (!done[i] && cost[i]! < best) { best = cost[i]!; here = i; }
    if (here < 0) break;
    done[here] = 1;
    for (const e of network.edges.get(ids[here]!) ?? []) {
      const j = cityNumber(network, e.to);
      if (j === undefined || done[j]) continue;
      const c = best + e.miles * RATE * (rates[e.railroad.id] ?? e.railroad.rateIndex ?? 1);
      if (c < cost[j]!) cost[j] = c;
    }
  }
  return cost;
}

/** How much a town's own roads compete for its business: 1 for one road, less for more. */
export function competitionFactor(roads: number): number {
  return 1 - COMPETITION * Math.max(0, Math.min(roads, MOST_ROADS) - 1);
}

/**
 * A town's access to markets: the people of every other place, in thousands,
 * over the dollars a ton between them by the cheapest way. Where the water
 * joins them the boats carry two thirds of the year, which counts for that share.
 */
export function marketAccess(network: Network, cityId: string, rates: Record<string, number>, sizes?: (c: City) => number): number {
  const here = network.cities.get(cityId);
  if (!here) return 0;
  const rail = chargesFrom(network, cityId, rates);
  const comp = competitionFactor(railroadsAt(network, cityId).length);
  let sum = 0;
  for (const c of network.scenario.cities) {
    if (c.id === cityId) continue;
    const miles = pointMiles([here.lon, here.lat], [c.lon, c.lat]) * WINDING;
    const i = cityNumber(network, c.id);
    const byRail = i === undefined ? Infinity : rail[i]! * comp;
    let cost = Math.min(byRail, miles * WAGON_RATE);
    if (waterLinked(here, c)) {
      const byWater = miles * RATE * WATER_RATE;
      if (byWater < cost) cost = (2 / 3) * byWater + (1 / 3) * cost;
    }
    sum += (sizes ? sizes(c) : c.population) / 1000 / (cost + TERMINAL);
  }
  return sum;
}

/** Every city's access to markets at once. */
export function accessTable(network: Network, rates: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of network.cities.keys()) out[id] = Math.round(marketAccess(network, id, rates) * 1000) / 1000;
  return out;
}
