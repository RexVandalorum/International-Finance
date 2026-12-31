import { BEYOND } from './edgeTowns';
import type { Railroad } from './types';

// Boats across the Great Lakes. A road that ends at a lake port can put boats
// on to a port across the water, as the Detroit and Milwaukee did from Grand
// Haven to Milwaukee in 1858. The boats are bought and their slips built as
// one of the road's works at its own port. Once they run, freight and
// passengers go over the lake by them as by a line of the road's own. The road
// earns on the boat miles and pays to work them, more cheaply than track.
//
// Packet steamers come first. Every car is unloaded onto the boat at one shore
// and loaded again at the other, which costs time and money and puts shippers
// off. The first car ferry on Lake Michigan, the Ann Arbor's, crossed from
// Frankfort to Kewaunee in 1892. A road may build one sooner, at a price that
// grows the further it runs ahead of the art, as with the bridges.

/** The kinds of lake boats a road may put on, as works at its port. */
export type FerryKind = 'ferry' | 'carferry';
export const FERRY_KINDS: readonly FerryKind[] = ['ferry', 'carferry'];
export const isFerryKind = (k: string): k is FerryKind => k === 'ferry' || k === 'carferry';

/** A run across a lake between two ports on the map. */
export interface LakeCrossing {
  /** The port the boats sail from, where the road builds its slips. */
  from: string;
  /** The port across the water. */
  to: string;
  miles: number;
  water: string;
}

/** The crossings each map has. Both ports must be cities on it. */
const CROSSINGS: Record<string, LakeCrossing[]> = {
  'trunk-lines-1865': [{ from: 'grand-haven', to: 'milwaukee', miles: 80, water: 'Lake Michigan' }],
};

/** The crossings on a scenario's map. */
export function lakeCrossings(scenarioId: string): LakeCrossing[] {
  return CROSSINGS[scenarioId] ?? [];
}

/** The crossing boats from this port would run, on this map. */
export function crossingFrom(scenarioId: string, city: string): LakeCrossing | undefined {
  return lakeCrossings(scenarioId).find((x) => x.from === city);
}

/** The year the first car ferry crossed Lake Michigan. */
export const CAR_FERRY_YEAR = 1892;
/** What a car ferry costs over the usual for each year it is built ahead of the first. */
const EARLY_CAR_FERRY = 0.06;

/** What a car ferry costs this year against the usual: more for each year ahead of the first. */
export function carFerryFactor(year: number): number {
  return year < CAR_FERRY_YEAR ? 1 + EARLY_CAR_FERRY * (CAR_FERRY_YEAR - year) : 1;
}

/**
 * What handing freight to the boats costs over the usual handing between roads, in equivalent miles. Steamers
 * break bulk at both shores, and the road's own steamers meet its trains on the dock. A car ferry takes the cars
 * as they come, and the road that runs it sends its trains straight on board.
 */
const HANDING: Record<FerryKind, { own: number; other: number }> = {
  ferry: { own: 20, other: 30 },
  carferry: { own: -8, other: 2 },
};

/**
 * What a shipper reckons a mile by the boats costs him against a mile by rail, with the handling at both shores and
 * the insurance on the lake. Steamers carry little but passengers, flour and the grain the elevators load into them.
 */
const BOAT_PRICE: Record<FerryKind, number> = { ferry: 2.5, carferry: 1.05 };
/** Working the boats against working trains over the same miles: steamers pay gangs to load and unload every car. */
export const BOAT_COST: Record<FerryKind, number> = { ferry: 1, carferry: 0.6 };

/** The id of a road's boats on a crossing, as the network knows them. */
export const boatsId = (road: string, x: Pick<LakeCrossing, 'from' | 'to'>) => `${BEYOND}boats:${road}:${x.from}~${x.to}`;

/** A road's boats as the network carries them: a line across the lake that is no company, worked on the road's account. */
export interface BoatLine extends Railroad {
  /** The road whose boats they are. */
  boatsOf: string;
  kind: FerryKind;
}

/** Whether a road of the network is boats on a lake. */
export const isBoats = (r: Railroad | undefined): r is BoatLine => !!r && 'boatsOf' in r && typeof (r as BoatLine).boatsOf === 'string';

/**
 * The boats running on the lakes, from the roads' works: one line for each road and crossing, a car ferry in place
 * of steamers where the road has both. Roads no longer on the map run none.
 */
export function boatLines(scenarioId: string, works: readonly { railroad: string; city: string; kind: string }[] | undefined, roads: ReadonlyMap<string, Railroad>): BoatLine[] {
  const out = new Map<string, BoatLine>();
  for (const f of works ?? []) {
    if (!isFerryKind(f.kind)) continue;
    const x = crossingFrom(scenarioId, f.city);
    const rr = roads.get(f.railroad);
    if (!x || !rr || !rr.segments.some((s) => s.from === x.from || s.to === x.from)) continue;
    const id = boatsId(rr.id, x);
    if (out.get(id)?.kind === 'carferry') continue;
    const name = `${rr.short} ${f.kind === 'carferry' ? 'car ferry' : 'steamers'}`;
    out.set(id, {
      id, name, short: name, gauge: rr.gauge, chartered: 0, control: rr.name, stock: 0, bonds: 0, blurb: '', rateIndex: BOAT_PRICE[f.kind],
      segments: [{ from: x.from, to: x.to, miles: x.miles }], boatsOf: rr.id, kind: f.kind,
    });
  }
  return [...out.values()];
}

/** The extra cost of handing freight to each road's boats, keyed as the network keys pairs of roads. */
export function boatHanding(boats: readonly BoatLine[], roads: Iterable<Railroad>, pairKey: (a: string, b: string) => string): Record<string, number> {
  const out: Record<string, number> = {};
  const all = [...roads];
  for (const b of boats) {
    const ends = new Set([b.segments[0]!.from, b.segments[0]!.to]);
    const h = HANDING[b.kind];
    for (const r of all) {
      if (!r.segments.some((s) => ends.has(s.from) || ends.has(s.to))) continue;
      out[pairKey(r.id, b.id)] = r.id === b.boatsOf ? h.own : h.other;
    }
  }
  return out;
}

/** The works the Detroit and Milwaukee began with: its steamers from Grand Haven. */
export const FIRST_BOATS: Record<string, { railroad: string; city: string; kind: FerryKind }[]> = {
  'trunk-lines-1865': [{ railroad: 'detroit-milwaukee', city: 'grand-haven', kind: 'ferry' }],
};
