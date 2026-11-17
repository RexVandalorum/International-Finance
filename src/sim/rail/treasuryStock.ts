import { publicShares } from './control';
import type { CompanyState, RailGameState, RailNews } from './railGame';
import { cur } from './money';

// A road may buy its own shares back from the public out of its surplus and
// hold them in its treasury. Shares in the treasury are not outstanding: they
// carry no vote and draw no dividend. They can be sold again later, more
// quietly than a new issue.

/** Over the market a road must bid to draw its shares out of the public's hands. */
export const BUY_IN_PREMIUM = 1.05;
/** What a quiet resale through the brokers fetches, against the market. */
export const RESALE_DISCOUNT = 0.95;
/** The most of its outstanding shares a road buys in at one go. */
export const MAX_BUY_IN = 0.1;
/** How hard a block bought or sold moves the price, per share of the whole. */
const PRICE_PULL = 0.25;

const eighth = (x: number) => Math.round(x * 8) / 8;
const money = (x: number) => `${cur()}${Math.round(x).toLocaleString('en-US')}`;

/** The shares a new company may hold back in its treasury at its charter, as a share of all it authorizes. */
export const RESERVE_CHOICES = [0, 0.1, 0.2, 0.3];
export const MAX_RESERVE = 0.3;

/** How many shares a charter reserves, for so many subscribed, to make the reserve this share of the whole. */
export function reservedShares(subscribed: number, reserve: number): number {
  if (!(reserve > 0)) return 0;
  return Math.round((subscribed * Math.min(reserve, MAX_RESERVE)) / (1 - Math.min(reserve, MAX_RESERVE)));
}

export function treasuryShares(c: CompanyState): number {
  return c.treasuryStock ?? 0;
}

/** What buying in n shares costs the treasury. */
export function buyInCost(c: CompanyState, n: number): number {
  return Math.round(n * c.price * BUY_IN_PREMIUM);
}

/** What selling n treasury shares brings in. */
export function resaleProceeds(c: CompanyState, n: number): number {
  return Math.round(n * c.price * RESALE_DISCOUNT);
}

export function buyInProblem(state: RailGameState, id: string, n: number): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (!Number.isFinite(n) || n <= 0) return 'Choose how many shares to buy in.';
  if (n > c.shares * MAX_BUY_IN) return `A road buys in at most ${Math.round(MAX_BUY_IN * 100)}% of its shares at one go.`;
  if (n > publicShares(state, id) * 0.5) return 'Too few shares are in the public\'s hands to buy in so many.';
  const cost = buyInCost(c, n);
  if (c.treasury < cost) return `Shares are bought in only out of surplus, and the treasury holds ${money(Math.max(0, c.treasury))} against ${money(cost)}.`;
  return null;
}

/** Buy n shares back from the public into the road's treasury. Mutates the state. */
export function buyIn(state: RailGameState, id: string, n: number, short: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const cost = buyInCost(c, n);
  c.treasury -= cost;
  // The road's own bid lifts the price of what is left.
  c.price = eighth(c.price * (1 + (PRICE_PULL * n) / c.shares));
  c.shares -= n;
  c.treasuryStock = treasuryShares(c) + n;
  news.push({ kind: 'finance', railroad: id, text: `The ${short} buys in ${n.toLocaleString('en-US')} of its own shares for ${money(cost)} and holds them in its treasury. ${c.shares.toLocaleString('en-US')} shares are now outstanding, and the price firms to ${cur()}${c.price.toFixed(2)}.` });
}

export function resaleProblem(state: RailGameState, id: string, n: number): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (treasuryShares(c) <= 0) return 'The road holds none of its own shares.';
  if (!Number.isFinite(n) || n <= 0) return 'Choose how many shares to sell.';
  if (n > treasuryShares(c)) return `The treasury holds only ${treasuryShares(c).toLocaleString('en-US')} shares.`;
  if (c.price < 2) return 'The shares are too low to sell.';
  return null;
}

/** Sell n of the road's treasury shares back to the public. Mutates the state. */
export function resell(state: RailGameState, id: string, n: number, short: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const got = resaleProceeds(c, n);
  c.treasury += got;
  c.shares += n;
  c.treasuryStock = treasuryShares(c) - n;
  c.price = Math.max(2, eighth(c.price * (1 - (PRICE_PULL * n) / c.shares)));
  news.push({ kind: 'finance', railroad: id, text: `The ${short} quietly sells ${n.toLocaleString('en-US')} shares out of its treasury through the brokers and takes in ${money(got)}.` });
}
