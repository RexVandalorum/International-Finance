import type { Network } from './network';
import { shipperShares } from './operations';
import type { RailGameState } from './railGame';
import type { Freight, Route } from './types';
import type { Rates, RouteOption } from './traffic';

// The private terms a works ships on, as they are kept and as the traffic
// uses them. How they are asked for, given and found out is in
// freightSchemes.ts. This file only knows the terms, so that the works and
// the traffic can read them without the rest.
//
// A works is known by its number: yours as it stands, another man's with a
// minus sign before it, as asWorks() gives it.

/** A works' freight promised to one road, for part of the charges back. */
export interface FreightDeal {
  id: number;
  works: number;
  railroad: string;
  /** Share of the posted tariff paid back. */
  cut: number;
  /** The months it was signed and runs out, counted from the year nought. */
  since: number;
  until: number;
  /** Paid back under it, all told. */
  paid: number;
  last?: { paid: number; kept: number };
  /** A town's own works ships in its town's trade: the part of that trade that is its own. */
  part?: number;
  /** The road that had the most of the freight before. */
  from?: string;
  /** You know of it, though it has not come out. */
  known?: true;
}

/** A road's letter to one of your works: what it would pay back, if you will sign. */
export interface FreightOffer { works: number; railroad: string; cut: number; at: number }

/** A works owner waits on you: for terms from a road of yours, or for you to come into an agreement of his trade. */
export interface FreightAsk {
  id: number;
  made: number;
  works: number;
  /** The road of yours it is asked of. */
  railroad: string;
  /** What he asks for. */
  cut: number;
  /** Another road that would have the freight, and what it has offered. */
  rival?: string;
  bid?: number;
  /** An agreement he is getting up, with the others who have said yes. */
  even?: { trade: Trade; works: number[]; roads: string[]; drawback?: number };
}

/** An agreement of the works of a trade with the roads that carry for them: so much of the freight to each road, at the standard tariff, and a part of it back. */
export interface Evener {
  id: number;
  trade: Trade;
  /** The works whose owner got it up. */
  lead: number;
  works: number[];
  /** Each road's part of the freight, adding up to 1. */
  roads: Record<string, number>;
  cut: number;
  /** What the works get besides of everyone else's charges on the same freight from their towns. */
  drawback?: number;
  since: number;
  until: number;
  paid: number;
  last?: number;
  known?: true;
}

export type Trade = 'iron' | 'coal' | 'lumber' | 'oil' | 'flour' | 'cattle';

export interface FreightBooks {
  next: number;
  deals: FreightDeal[];
  offers: FreightOffer[];
  asks: FreightAsk[];
  eveners: Evener[];
  /** When each thing was last asked or tried, by key, so that nobody asks every month. */
  seen: Record<string, number>;
}

/** What a works ships on: the part of its freight promised to each road, and what it gets back from them. */
export interface ShipTerms { roads: Record<string, number>; cut: number }

type Holder = Pick<RailGameState, 'freight'>;

export const dealFor = (state: Holder, works: number): FreightDeal | undefined => state.freight?.deals.find((d) => d.works === works);
export const evenerFor = (state: Holder, works: number): Evener | undefined => state.freight?.eveners.find((e) => e.works.includes(works));

/** Whether two roads share out a trade's freight between them, and so have made their peace over it. */
export const evenTogether = (state: Holder, a: string, z: string): boolean => !!state.freight?.eveners.some((e) => e.roads[a] !== undefined && e.roads[z] !== undefined);
export const evenersOf = (state: Holder, road: string): Evener[] => (state.freight?.eveners ?? []).filter((e) => e.roads[road] !== undefined);

/** The terms every works ships on, by its number, or nothing where nobody has any. */
export function termsOf(state: Holder): Map<number, ShipTerms> | undefined {
  const f = state.freight;
  if (!f || (!f.deals.length && !f.eveners.length)) return undefined;
  const out = new Map<number, ShipTerms>();
  for (const d of f.deals) out.set(d.works, { roads: { [d.railroad]: 1 }, cut: d.cut });
  for (const e of f.eveners) for (const w of e.works) out.set(w, { roads: e.roads, cut: e.cut });
  return out;
}

/** What a works pays each road under its terms. */
export function ratesUnder(rates: Rates, t: ShipTerms): Rates {
  const out = { ...rates };
  for (const id of Object.keys(t.roads)) out[id] = (rates[id] ?? 1) * (1 - t.cut);
  return out;
}

/** The ways a works sends its freight under its terms, at the rates it pays under them: by the roads it has promised it to, wherever they go its way. */
export function sharesUnder(network: Network, routes: Route[], freight: Freight, rates: Rates, t: ShipTerms): RouteOption[] {
  const roads = Object.entries(t.roads);
  if (roads.length === 1) return shipperShares(network, routes, freight, rates, roads[0]![0], 0);
  const out = new Map<Route, number>();
  for (const [id, part] of roads) for (const o of shipperShares(network, routes, freight, rates, id, 0)) out.set(o.route, (out.get(o.route) ?? 0) + part * o.share);
  return [...out].map(([route, share]) => ({ route, share }));
}
