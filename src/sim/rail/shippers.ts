import { PLAYER } from './control';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { citiesServed, type Network } from './network';
import { lawfulStandard } from './rivals';
import { goesOver, nameFactor, NEUTRAL, SHIPPERS, standingAfter, type Shippers, type ShipperTerms } from './shipperRules';
import type { Rates } from './traffic';

// The game's own count of what shippers make of each road, by the rules in
// shipperRules.ts.

/** What a road charges against the tariff its shippers think fair. */
export function chargeOf(state: RailGameState, id: string, rate = state.companies[id]!.rateIndex): number {
  const r = rate / Math.max(0.01, lawfulStandard(state, id));
  return Math.abs(r - 1) <= SHIPPERS.near ? 1 : r;
}

export const shippersOf = (state: Pick<RailGameState, 'companies'>, id: string): Shippers => state.companies[id]?.shippers ?? NEUTRAL;

const besides = new WeakMap<Network, Map<string, Map<string, number>>>();
/** Which roads run beside each road between towns of its own, and how much of its line each of them could serve instead. */
function roadsBeside(network: Network): Map<string, Map<string, number>> {
  let out = besides.get(network);
  if (out) return out;
  out = new Map();
  const at = new Map<string, string[]>();
  const towns = new Map([...network.railroads.values()].map((rr) => [rr.id, citiesServed(rr)]));
  for (const [id, cities] of towns) for (const city of cities) at.set(city, [...(at.get(city) ?? []), id]);
  for (const [id, cities] of towns) {
    const shared = new Map<string, number>();
    for (const city of cities) for (const k of at.get(city)!) if (k !== id) shared.set(k, (shared.get(k) ?? 0) + 1);
    // One town in common is where two lines meet. It takes two for either to do the other's work.
    out.set(id, new Map([...shared].filter(([, n]) => n > 1).map(([k, n]) => [k, (n - 1) / (cities.length - 1)])));
  }
  besides.set(network, out);
  return out;
}

/**
 * What the month needs to know of every road that is off the standard tariff
 * or is still remembered for it, and of the roads that gain by it. With
 * `other` a road is taken as charging something else, or as having another
 * standing, to see what would come of it.
 */
export function shipperTerms(state: RailGameState, other: Record<string, Shippers & { charge: number }> = {}): Record<string, ShipperTerms> | undefined {
  const at = new Map<string, Shippers & { charge: number }>();
  for (const id of Object.keys(state.companies)) {
    const t = other[id] ?? { ...shippersOf(state, id), charge: chargeOf(state, id) };
    if (t.charge !== 1 || t.used !== 1 || t.name !== 0) at.set(id, t);
  }
  if (!at.size) return undefined;
  const rivals = roadsBeside(worldOf(state).network);
  const looks = (id: string) => { const t = at.get(id); return t ? t.charge * nameFactor(t.name) : 1; };
  const out: Record<string, ShipperTerms> = {};
  const near = new Set(at.keys());
  for (const id of at.keys()) for (const k of rivals.get(id)?.keys() ?? []) near.add(k);
  for (const id of near) {
    let lost = 0;
    let won = 0;
    for (const [k, share] of rivals.get(id) ?? []) {
      lost = Math.max(lost, share * goesOver(looks(id), looks(k)));
      won = Math.max(won, share * goesOver(looks(k), looks(id)));
    }
    const pull = 1 + SHIPPERS.atStake * (won - lost);
    const t = at.get(id);
    if (t || pull !== 1) out[id] = { ...(t ?? { ...NEUTRAL, charge: 1 }), pull };
  }
  return out;
}

/** Every road's rates as they look to a shipper with a choice. */
export function ratesSeen(state: RailGameState): Rates {
  return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, c.rateIndex * nameFactor(shippersOf(state, id).name)]));
}

/** What the papers say of a road of yours as its shippers turn on it. */
const TURNING = [
  { name: -0.6, text: (road: string) => `Farmers and merchants along the ${road} hate it for what it has charged them, and say so in every town. They will take any other road or boat that will have their freight.` },
  { name: -0.3, text: (road: string) => `Shippers on the ${road} have come to resent its rates. Those with another road or a boat to turn to are turning to it, and they will be slow to come back.` },
];

const round = (x: number): number => Math.round(x * 10000) / 10000;

/** A month of getting used to the rates, and of thinking better or worse of the road. Mutates the state. */
export function shippersMonth(state: RailGameState, news: RailNews[] = []): void {
  for (const [id, c] of Object.entries(state.companies)) {
    const charge = chargeOf(state, id);
    if (charge === 1 && !c.shippers) continue;
    const was = shippersOf(state, id);
    const { used, name } = standingAfter(was, charge, 1);
    const worse = c.controller === PLAYER && TURNING.find((t) => was.name > t.name && name <= t.name);
    if (worse) news.push({ kind: 'event', railroad: id, text: worse.text(worldOf(state).network.railroads.get(id)?.short ?? 'railroad') });
    if (charge === 1 && Math.abs(used - 1) < 0.005 && Math.abs(name) < 0.02) delete c.shippers;
    else c.shippers = { used: round(used), name: round(name) };
  }
}

