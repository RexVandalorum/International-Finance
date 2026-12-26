import { publicShares } from './control';
import { coin } from './money';
import { buyCost, printTrade, recordDeal, sellProceeds, worldOf, type RailGameState, type RailNews } from './railGame';
import { hash } from './executives';
import { noteIncome } from './yearbook';
import { SQUEEZE_BASE, SQUEEZE_PER_FLOAT, SQUEEZE_RISE, thin, THIN_BORROW, THIN_FEE } from './prospects';
import { barredReason, SHORT_FEE, SHORT_MAINTAIN, SHORT_MARGIN } from './street';

// Selling a railroad's shares short: your broker borrows the shares from a
// holder and sells them for you, and keeps what they bring with half as much
// again of your own money until you buy them back. You pay for the loan of the
// shares each month, and pay their dividends to the man who lent them. If the
// price runs too far against you, the broker buys you in.

export interface RailShort {
  shares: number;
  /** What the sale brought, held by the broker. */
  proceeds: number;
  /** Your own money held with it. */
  deposit: number;
}

const money = (x: number) => `${coin(Math.abs(x))}`;
const sharesWord = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'share' : 'shares'}`;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

export function railShortOf(state: Pick<RailGameState, 'railShorts'>, id: string): RailShort | undefined {
  return state.railShorts?.[id];
}

/** What the loan of a road's shares costs a year, against their value: more costly for a road not yet open, whose stock is closely held. */
export function railShortFee(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return SHORT_FEE * (c && thin(c) ? THIN_FEE : 1);
}

/** What buying the shares back would cost at the quoted price. */
export function railShortValue(state: RailGameState, id: string): number {
  const p = state.railShorts?.[id];
  const c = state.companies[id];
  return p && c ? p.shares * c.price : 0;
}

/** What a short is worth to you now: the money held against it, less what buying it back would cost. */
export function railShortEquity(state: RailGameState, id: string): number {
  const p = state.railShorts?.[id];
  return p ? p.deposit + p.proceeds - railShortValue(state, id) : 0;
}

/** The price at which the broker would buy you in. */
export function railBuyInPrice(state: RailGameState, id: string): number {
  const p = state.railShorts?.[id];
  return p ? (p.deposit + p.proceeds) / ((1 + SHORT_MAINTAIN) * p.shares) : 0;
}

/** What the broker wants put up to sell so many short. */
export function railShortDeposit(state: RailGameState, id: string, n: number): number {
  const c = state.companies[id];
  return c ? sellProceeds(c, n) * SHORT_MARGIN : 0;
}

export function railShortProblem(state: RailGameState, id: string, n: number): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (state.finished) return 'The game is over.';
  if (!Number.isInteger(n) || n <= 0) return 'Name a number of shares.';
  if (c.controller === 'player') return 'You cannot sell short a road you run.';
  const barred = barredReason(state);
  if (barred) return barred;
  if ((state.holdings[id] ?? 0) > 0) return 'Sell what you hold before you go short.';
  if (state.orders?.some((o) => o.market === 'rail' && o.asset === id && o.side === 'buy')) return 'You have an order on the book to buy it, so cancel that before you go short.';
  const already = state.railShorts?.[id]?.shares ?? 0;
  // A new road is closely held: there is little of its stock about to borrow.
  const close = thin(c);
  if (already + n > Math.floor(publicShares(state, id) * (close ? THIN_BORROW : 0.25))) return close ? 'The stock of a new road is closely held, and your broker cannot find so many shares to borrow.' : 'Your broker cannot find so many shares to borrow.';
  const deposit = railShortDeposit(state, id, n);
  if (state.cash < deposit) return `Your broker wants ${money(deposit)} of your own money put up, and you have not got it.`;
  return null;
}

/** Sell short. Mutates the state; the caller checks railShortProblem first. */
export function sellRailShort(state: RailGameState, id: string, n: number, news: RailNews[]): void {
  const c = state.companies[id]!;
  const proceeds = sellProceeds(c, n);
  const deposit = proceeds * SHORT_MARGIN;
  state.cash -= deposit;
  const p = (state.railShorts ??= {})[id] ?? { shares: 0, proceeds: 0, deposit: 0 };
  state.railShorts[id] = { shares: p.shares + n, proceeds: p.proceeds + proceeds, deposit: p.deposit + deposit };
  printTrade(c, n, 'sell');
  recordDeal(state, { side: 'sell', id, qty: n, amount: proceeds, short: true });
  news.push({ kind: 'market', railroad: id, text: `You sell ${sharesWord(n)} of the ${short(state, id)} short for ${money(proceeds)}. Your broker holds it, and ${money(deposit)} of your own, against the day you buy them back.` });
}

export function railCoverProblem(state: RailGameState, id: string, n: number): string | null {
  const p = state.railShorts?.[id];
  if (!p) return 'You are not short of it.';
  if (state.finished) return 'The game is over.';
  if (!Number.isInteger(n) || n <= 0) return 'Name a number of shares.';
  if (n > p.shares) return `You are short only ${sharesWord(p.shares)}.`;
  return null;
}

/** Buy back shares sold short. Mutates the state; a forced one is the broker's doing. */
export function coverRailShort(state: RailGameState, id: string, n: number, news: RailNews[], forced = false): void {
  const c = state.companies[id]!;
  const p = state.railShorts![id]!;
  const cost = buyCost(c, n);
  const part = n / p.shares;
  const sold = p.proceeds * part;
  const back = p.deposit * part;
  state.cash += back + sold - cost;
  if (n >= p.shares) delete state.railShorts![id];
  else state.railShorts![id] = { shares: p.shares - n, proceeds: p.proceeds - sold, deposit: p.deposit - back };
  printTrade(c, n, 'buy');
  recordDeal(state, { side: 'buy', id, qty: n, amount: cost, short: true });
  const gain = sold - cost;
  const result = `${gain >= 0 ? 'a profit' : 'a loss'} of ${money(gain)}`;
  news.push(forced
    ? { kind: 'market', railroad: id, pop: 'margin', text: `The ${short(state, id)} has run against you. Your broker buys in your ${sharesWord(n)} without waiting to be asked (${result}).` }
    : { kind: 'market', railroad: id, text: `You buy in ${sharesWord(n)} of the ${short(state, id)} and close ${n >= p.shares ? 'your short' : 'part of your short'} (${result}).` });
}

/** The chance this month that the insiders of a new road call in the stock lent to you. */
export function squeezeChance(state: RailGameState, id: string): number {
  const c = state.companies[id];
  const n = state.railShorts?.[id]?.shares ?? 0;
  if (!c || n <= 0 || !thin(c)) return 0;
  return Math.min(0.5, SQUEEZE_BASE + (SQUEEZE_PER_FLOAT * n) / Math.max(1, publicShares(state, id)));
}

/** The insiders of a thinly held road call in the stock they lent, and run the price up on the bears who must buy it back. Mutates the state. */
function squeeze(state: RailGameState, id: string, news: RailNews[]): void {
  const p = state.railShorts?.[id];
  if (!p) return;
  const odds = squeezeChance(state, id);
  if (!(odds > 0) || hash(`${state.seed}|squeeze|${id}|${state.year}|${state.month}`) >= odds) return;
  const c = state.companies[id]!;
  c.price = Math.round(c.price * (1 + SQUEEZE_RISE) * 8) / 8;
  news.push({ kind: 'market', railroad: id, pop: 'margin', text: `The ${short(state, id)} insiders call in the stock they lent and bid for what is left. There is none to be had. The bears are cornered, and the price runs up ${Math.round(SQUEEZE_RISE * 100)}% before your broker can buy you in.` });
  coverRailShort(state, id, p.shares, news, true);
}

/** A road pays its dividend: you owe it on every share you have sold short. Mutates the state. */
export function railShortDividend(state: RailGameState, id: string, dividend: number): void {
  const n = state.railShorts?.[id]?.shares ?? 0;
  if (!(n > 0 && dividend > 0)) return;
  state.cash -= n * dividend;
  noteIncome(state, `owed:${id}`, -n * dividend);
}

/** The month's reckoning: the loan of the shares, and the broker's patience. Mutates the state. */
export function railShortMonth(state: RailGameState, news: RailNews[]): void {
  const s = state.railShorts;
  if (!s || !Object.keys(s).length) return;
  for (const id of Object.keys(s)) {
    if (!state.companies[id]) {
      delete s[id];
      continue;
    }
    state.cash -= (railShortValue(state, id) * railShortFee(state, id)) / 12;
  }
  for (const id of Object.keys(s)) squeeze(state, id, news);
  for (const id of Object.keys(s)) {
    if (railShortEquity(state, id) < railShortValue(state, id) * SHORT_MAINTAIN) coverRailShort(state, id, s[id]!.shares, news, true);
  }
}

/** All your shorts in railroad shares, counted at what they would leave you if closed at the quoted price. */
export function railShortsWorth(state: RailGameState): number {
  return Object.keys(state.railShorts ?? {}).reduce((s, id) => s + railShortEquity(state, id), 0);
}
