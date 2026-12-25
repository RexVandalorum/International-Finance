import { tradeEdge } from './backgrounds';
import { CLOSE_HELD, buyCost, dealingCost, printTrade, RAIL_PULL, recordDeal, round8, sellProceeds, worldOf, type RailGameState, type RailNews, type Stock } from './railGame';
import { chance, RAIL_WEEK_PULL } from './exchange';
import { noteIncome } from './yearbook';
import { companyWorth, monthIndex, planContext, planWorks, stakeWorth, worksDebt, worksValue, type PlanContext, type Works } from './industry';
import { theirContext } from './capitalists';
import { marginTerms, repayFromSale } from './margin';
import { coin } from './money';
import type { RailShort } from './railShort';
import { lineWorth, linesOf, otherLinesOf, type ShippingLine } from './shipping';
import { barredReason, SHORT_FEE, SHORT_MAINTAIN, SHORT_MARGIN } from './street';
import { anyCompany, companiesOf, otherCosOf, shareFirms, worksIn, type IndustryCo } from './worksCompany';
import { baronDividend } from './baronInterests';

// Industrial shares on the Exchange. A company or a shipping line of some size,
// with shares in the public's hands and accounts to show, is dealt in beside
// the railroads and under their rules. Your own dealing moves the price along
// the same curve, your broker lends on the shares and sells them when he
// calls, and they can be sold short.
//
// A share is worth its part of the treasury, the plant and a few years'
// earnings, less the bonds, with something added or taken off for what the
// company's goods fetch today against the usual. The price is drawn toward
// that, times the temper of the stock market, and thrown about by the week's
// noise. The noise comes from a hash, so it disturbs nobody else's dice.

export type FirmKind = 'company' | 'line';
export type Firm = IndustryCo | ShippingLine;

/** What a firm must be worth to come on to the Exchange, whatever prices do. One already there may fall below it. */
export const LISTING_SIZE = 500_000;
/** Months of accounts, and the part of the shares in the public's hands, that the Exchange asks. */
export const LISTING_RECORD = 6;
export const LISTING_FLOAT = 0.1;
/** Shares to a lot on the Exchange's own list. */
export const FIRM_LOT = 10;
/** The most of its stock a listed firm may sell at one time. */
export const ISSUE_MOST = 0.25;
/** Noise in a month's price, and in a week's. Small companies are thrown about more than railroads. */
const MONTH_NOISE = 0.045;
const WEEK_NOISE = 0.0225;
const HISTORY = 25;
/** Years' earnings a buyer pays for, and how much of today's prices he believes will last. */
const YEARS = 4;
const LASTS = 0.5;

export const isLine = (f: Firm): f is ShippingLine => 'fleet' in f;
export const firmKey = (kind: FirmKind, id: number): string => `${kind}:${id}`;

/** A firm's name in a sentence: the Cambria Iron Company, but Hopewell Forge. */
export function firmName(f: Pick<Firm, 'name'>, start = false): string {
  if (/^the /i.test(f.name)) return start ? f.name : `the ${f.name.slice(4)}`;
  return /(Company|Line|Works|Mills?|Co\.|Corporation|Association)$/.test(f.name) ? `${start ? 'The' : 'the'} ${f.name}` : f.name;
}

export interface FirmEntry {
  key: string;
  kind: FirmKind;
  f: Firm;
  /** Whether you run it. */
  yours: boolean;
}

/** Every company and shipping line, yours first. */
export function firmEntries(state: Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>): FirmEntry[] {
  const row = (kind: FirmKind, yours: boolean) => (f: Firm): FirmEntry => ({ key: firmKey(kind, f.id), kind, f, yours });
  return [...companiesOf(state).map(row('company', true)), ...linesOf(state).map(row('line', true)), ...otherCosOf(state).map(row('company', false)), ...otherLinesOf(state).map(row('line', false))];
}

export function firmAt(state: Pick<RailGameState, 'industryCos' | 'otherCos' | 'shippingLines' | 'otherLines'>, key: string): FirmEntry | undefined {
  const [kind, id] = key.split(':');
  const n = Number(id);
  if (kind === 'company') {
    const f = anyCompany(state, n);
    return f && { key, kind, f, yours: companiesOf(state).includes(f) };
  }
  if (kind !== 'line') return undefined;
  const mine = linesOf(state).find((l) => l.id === n);
  const f = mine ?? otherLinesOf(state).find((l) => l.id === n);
  return f && { key, kind, f, yours: !!mine };
}

export const listedFirms = (state: RailGameState): FirmEntry[] => firmEntries(state).filter((e) => e.f.quote);

/** Shares in the hands of the public. */
export const firmFloat = (f: Firm): number => Math.max(0, (f.shares ?? 0) - (f.mine ?? 0) - (f.block ?? 0));

/** What a company or a line is worth to its shareholders. */
export function firmWorth(state: RailGameState, f: Firm): number {
  return isLine(f) ? lineWorth(f, monthIndex(state.year, state.month)) : companyWorth(state, f);
}

/** A firm's shares as the tape sees them. */
export function stockOf(f: Firm): Stock {
  return { shares: f.shares ?? 1, price: f.quote!.price, ...(f.quote!.tape ? { tape: f.quote!.tape } : {}) };
}

/** What a firm's bonds come to. */
export function firmDebt(state: RailGameState, f: Firm): number {
  return isLine(f) ? (f.bonds ?? []).reduce((s, b) => s + b.amount, 0) : worksIn(state, f.id).reduce((s, w) => s + worksDebt(w), 0);
}

/** Cleared over its last twelve months, on a yearly footing where there are fewer. */
export function firmEarnings(f: Firm): number {
  const last = (f.books as { net: number }[]).slice(-12);
  return last.length ? (last.reduce((s, b) => s + b.net, 0) * 12) / last.length : 0;
}

/** Dividends paid over the last twelve months, to every shareholder. */
export function firmDividends(f: Firm): number {
  return (f.books as { dividend?: number; others?: number }[]).slice(-12).reduce((s, b) => s + (b.dividend ?? 0) + (b.others ?? 0), 0);
}

// ---- What a share is worth, and the price ----

/** What a year at today's prices would clear a works beyond a year at the usual ones. */
export function priceEdge(ctx: PlanContext, w: Works): number {
  if (!ctx.usualGoods || w.building > 0 || w.output === 'shut') return 0;
  // By the fixed season, whatever this month's ice.
  const open: PlanContext = { ...ctx };
  delete open.water;
  const usual: PlanContext = { ...open, goods: ctx.usualGoods, rails: 1 };
  let edge = 0;
  for (const month of [3, 9]) edge += (planWorks({ ...open, month }, w).net - planWorks({ ...usual, month }, w).net) * 6;
  return edge;
}

/** What a share of a firm is worth today. */
export function fairShare(state: RailGameState, e: FirmEntry, ctx?: PlanContext): number {
  const { f } = e;
  const shares = Math.max(1, f.shares ?? 1);
  if (isLine(f)) return Math.max(1, firmWorth(state, f) / shares);
  const c = ctx ?? (e.yours ? planContext : theirContext)(state, worldOf(state));
  const plant = worksIn(state, f.id).reduce((s, w) => s + Math.max(w.invested * 0.35, worksValue(w) + YEARS * LASTS * priceEdge(c, w)) - worksDebt(w), 0);
  return Math.max(1, (f.treasury + plant) / shares);
}

const wild = (state: RailGameState) => state.sandbox?.volatility ?? 1;
const target = (state: RailGameState, f: Firm) => Math.max(0.5, f.quote!.fair * state.market);

/** Every share of a firm is worth this much less, as when it pays the money out. Mutates the firm. */
export function markDown(f: Firm, each: number): void {
  const q = f.quote;
  if (!q || !(each > 0)) return;
  const before = q.price;
  q.fair = Math.max(1, q.fair - each);
  q.price = Math.max(0.5, round8(q.price - each));
  if (q.tape) q.tape.base *= q.price / before;
}

/** One week's dealing in industrial shares. Mutates the state. */
export function firmsWeek(state: RailGameState, week: number): void {
  for (const { key, f } of listedFirms(state)) {
    const q = f.quote!;
    delete q.tape;
    const to = target(state, f);
    q.price = firmFloat(f) / f.shares! < CLOSE_HELD ? Math.max(0.5, round8(to))
      : Math.max(0.5, round8(q.price + RAIL_WEEK_PULL * (to - q.price) + q.price * WEEK_NOISE * wild(state) * chance(state, `firm-${key}`, week)));
  }
}

/** The month's close in industrial shares, on the accounts to the end of last month and today's prices. Mutates the state. */
export function firmsClose(state: RailGameState): void {
  const listed = listedFirms(state);
  if (!listed.length) return;
  // Weeks already traded this month have done part of the month's moving, as for the railroads.
  const weeks = state.exchange?.week ?? 0;
  const pull = RAIL_PULL - RAIL_WEEK_PULL * weeks;
  const noise = MONTH_NOISE * Math.sqrt(1 - 0.25 * weeks);
  const [mine, theirs] = [planContext(state, worldOf(state)), theirContext(state, worldOf(state))];
  for (const e of listed) {
    const { f, key } = e;
    const q = f.quote!;
    delete q.tape;
    q.fair = Math.round(fairShare(state, e, e.yours ? mine : theirs) * 100) / 100;
    const to = target(state, f);
    q.price = firmFloat(f) / f.shares! < CLOSE_HELD ? Math.max(0.5, round8(to))
      : Math.max(0.5, round8(q.price + pull * (to - q.price) + q.price * noise * wild(state) * chance(state, `firm-${key}`)));
    q.history.push(q.price);
    if (q.history.length > HISTORY) q.history.splice(0, q.history.length - HISTORY);
  }
}

/** Why a firm is not dealt in on the Exchange yet, or null when it may be. */
export function listingProblem(state: RailGameState, f: Firm): string | null {
  if (!f.shares) return 'It has no shares.';
  if (f.books.length < LISTING_RECORD) return 'The Exchange wants half a year of its accounts.';
  if (firmWorth(state, f) < LISTING_SIZE) return `The Exchange lists companies worth ${coin(LISTING_SIZE)} or more.`;
  if (firmFloat(f) / f.shares < LISTING_FLOAT) return `The Exchange wants ${Math.round(LISTING_FLOAT * 100)}% of the shares in other hands.`;
  return null;
}

/** Open a market in a firm's shares at what they are worth. Mutates the firm. */
export function listFirm(state: RailGameState, e: FirmEntry): void {
  const fair = Math.round(fairShare(state, e) * 100) / 100;
  const price = Math.max(0.5, round8(fair * state.market));
  e.f.quote = { price, fair, history: [price], since: [state.year, state.month] };
}

/** Firms come on to the Exchange as they grow, and leave it when nobody but you holds a share. Mutates the state. */
export function listingsMonth(state: RailGameState, news: RailNews[]): void {
  for (const e of firmEntries(state)) {
    const { f, yours } = e;
    if (f.quote) {
      if ((f.mine ?? 0) >= f.shares!) {
        delete f.quote;
        news.push({ kind: 'market', tab: 'industry', text: `Every share of ${firmName(f)} is yours, and it leaves the Exchange.` });
      }
      continue;
    }
    if (listingProblem(state, f)) continue;
    listFirm(state, e);
    news.push({ kind: 'market', ...(yours ? { tab: 'industry' as const } : {}), text: `${firmName(f, true)} is listed on the Exchange, at ${coin(f.quote!.price, 2)} a share.` });
  }
}

// ---- Dealing ----

/** What buying shares on the Exchange would cost you, and what selling them would bring, with your own effect on the price. */
export const firmCost = (state: RailGameState, f: Firm, n: number): number => buyCost(stockOf(f), n) * (1 - tradeEdge(state));
export const firmProceeds = (state: RailGameState, f: Firm, n: number): number => sellProceeds(stockOf(f), n) * (1 + tradeEdge(state));

/** Print a deal in a firm's shares: the price moves as far as the deal took it. Mutates the firm. */
export function printFirm(f: Firm, n: number, side: 'buy' | 'sell', external = false): void {
  const s = stockOf(f);
  printTrade(s, n, side, external);
  f.quote!.price = Math.max(0.5, s.price);
  if (s.tape) f.quote!.tape = s.tape;
}

/** The dealers' prices for a share, before any effect of your own. */
export function firmBidAsk(f: Firm): { bid: number; ask: number } {
  const cost = dealingCost(stockOf(f));
  return { bid: f.quote!.price * (1 - cost), ask: f.quote!.price * (1 + cost) };
}

/** The most shares, up to a limit, that this much money buys on the Exchange. */
export function firmAffords(state: RailGameState, f: Firm, money: number, most: number, cost: (n: number) => number = (n) => firmCost(state, f, n)): number {
  let [lo, hi] = [0, Math.max(0, Math.floor(most))];
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (cost(mid) <= money) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Note what you paid, or what part of it left with the shares you sold. Mutates the firm; call it before `mine` changes. */
export function noteCost(f: Firm, n: number, paid: number): void {
  const held = f.mine ?? 0;
  if (n > 0) {
    if (held <= 0) f.cost = paid;
    else if (f.cost !== undefined) f.cost += paid;
  } else if (f.cost !== undefined) f.cost = held + n <= 0 ? 0 : Math.round((f.cost * (held + n)) / held);
}

export const shortOfFirm = (state: Pick<RailGameState, 'firmShorts'>, key: string): RailShort | undefined => state.firmShorts?.[key];

export function firmTradeProblem(state: RailGameState, key: string, side: 'buy' | 'sell', n: number, margin = false): string | null {
  if (state.finished) return 'The game is over.';
  const e = firmAt(state, key);
  if (!e?.f.quote) return 'It is not dealt in on the Exchange.';
  if (!Number.isInteger(n) || n <= 0) return 'Name a number of shares.';
  if (side === 'sell') return n > (e.f.mine ?? 0) ? ((e.f.mine ?? 0) > 0 ? `You hold only ${sharesWord(e.f.mine!)}.` : 'You hold none to sell.') : null;
  if (shortOfFirm(state, key)) return 'You are short of it, so buy back your short instead.';
  const float = firmFloat(e.f);
  if (n > float) return float > 0 ? `The public has only ${sharesWord(float)}.` : 'None of it is in the public\'s hands.';
  const cost = firmCost(state, e.f, n);
  if (margin) {
    const t = marginTerms(state, cost);
    return typeof t === 'string' ? t : null;
  }
  return cost > state.cash ? 'You have not the cash.' : null;
}

/** Deal in a firm's shares on the Exchange, buying on margin if asked. Mutates the state; returns the money, or 0 and nothing done where it cannot be. */
export function tradeFirm(state: RailGameState, key: string, side: 'buy' | 'sell', n: number, margin = false): number {
  if (firmTradeProblem(state, key, side, n, margin)) return 0;
  const { f } = firmAt(state, key)!;
  const amount = side === 'buy' ? firmCost(state, f, n) : firmProceeds(state, f, n);
  let loan = 0;
  if (side === 'buy') {
    const terms = margin ? marginTerms(state, amount) : { cash: amount, loan: 0 };
    if (typeof terms === 'string') return 0;
    state.cash -= terms.cash;
    loan = terms.loan;
    if (loan > 0) state.marginLoan = (state.marginLoan ?? 0) + loan;
  } else state.cash += repayFromSale(state, amount);
  noteCost(f, side === 'buy' ? n : -n, amount);
  f.mine = (f.mine ?? 0) + (side === 'buy' ? n : -n);
  recordDeal(state, { side, id: key, firm: f.name, qty: n, amount, ...(loan > 0 ? { margin: true } : {}) });
  printFirm(f, n, side);
  return amount;
}

/** The market value of your listed shares, which your broker lends against. */
export function firmHoldings(state: RailGameState): number {
  return listedFirms(state).reduce((s, { f }) => s + (f.mine ?? 0) * f.quote!.price, 0);
}

// ---- Short sales ----

/** The most of the public's shares a broker can find to borrow. */
const BORROW_MOST = 0.25;
const sharesWord = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'share' : 'shares'}`;

export function firmShortDeposit(f: Firm, n: number): number {
  return sellProceeds(stockOf(f), n) * SHORT_MARGIN;
}

export function firmShortProblem(state: RailGameState, key: string, n: number): string | null {
  if (state.finished) return 'The game is over.';
  const e = firmAt(state, key);
  if (!e?.f.quote) return 'It is not dealt in on the Exchange.';
  if (!Number.isInteger(n) || n <= 0) return 'Name a number of shares.';
  if (e.yours) return 'You cannot sell short a company you run.';
  const barred = barredReason(state);
  if (barred) return barred;
  if ((e.f.mine ?? 0) > 0) return 'Sell what you hold before you go short.';
  if (state.orders?.some((o) => o.market === 'firm' && o.asset === key && o.side === 'buy')) return 'You have an order on the book to buy it, so cancel that before you go short.';
  if ((shortOfFirm(state, key)?.shares ?? 0) + n > Math.floor(firmFloat(e.f) * BORROW_MOST)) return 'Your broker cannot find so many shares to borrow.';
  const deposit = firmShortDeposit(e.f, n);
  return state.cash < deposit ? `Your broker wants ${coin(deposit)} of your own money put up, and you have not got it.` : null;
}

export function shortFirm(state: RailGameState, key: string, n: number, news: RailNews[]): void {
  const { f } = firmAt(state, key)!;
  const proceeds = sellProceeds(stockOf(f), n);
  const deposit = proceeds * SHORT_MARGIN;
  state.cash -= deposit;
  const p = shortOfFirm(state, key) ?? { shares: 0, proceeds: 0, deposit: 0 };
  (state.firmShorts ??= {})[key] = { shares: p.shares + n, proceeds: p.proceeds + proceeds, deposit: p.deposit + deposit };
  printFirm(f, n, 'sell');
  recordDeal(state, { side: 'sell', id: key, firm: f.name, qty: n, amount: proceeds, short: true });
  news.push({ kind: 'market', text: `You sell ${sharesWord(n)} of ${firmName(f)} short for ${coin(proceeds)}. Your broker holds it, and ${coin(deposit)} of your own, against the day you buy them back.` });
}

export function firmCoverProblem(state: RailGameState, key: string, n: number): string | null {
  const p = shortOfFirm(state, key);
  if (!p) return 'You are not short of it.';
  if (state.finished) return 'The game is over.';
  if (!Number.isInteger(n) || n <= 0) return 'Name a number of shares.';
  return n > p.shares ? `You are short only ${sharesWord(p.shares)}.` : null;
}

export function coverFirm(state: RailGameState, key: string, n: number, news: RailNews[], forced = false): void {
  const { f } = firmAt(state, key)!;
  const p = shortOfFirm(state, key)!;
  const cost = buyCost(stockOf(f), n);
  const part = n / p.shares;
  state.cash += (p.deposit + p.proceeds) * part - cost;
  if (n >= p.shares) delete state.firmShorts![key];
  else state.firmShorts![key] = { shares: p.shares - n, proceeds: p.proceeds * (1 - part), deposit: p.deposit * (1 - part) };
  printFirm(f, n, 'buy');
  recordDeal(state, { side: 'buy', id: key, firm: f.name, qty: n, amount: cost, short: true });
  const gain = p.proceeds * part - cost;
  const result = `${gain >= 0 ? 'a profit' : 'a loss'} of ${coin(Math.abs(gain))}`;
  news.push(forced
    ? { kind: 'market', pop: 'margin', text: `${firmName(f, true)} has run against you. Your broker buys in your ${sharesWord(n)} without waiting to be asked (${result}).` }
    : { kind: 'market', text: `You buy in ${sharesWord(n)} of ${firmName(f)} and close ${n >= p.shares ? 'your short' : 'part of your short'} (${result}).` });
}

export function firmShortValue(state: RailGameState, key: string): number {
  return (shortOfFirm(state, key)?.shares ?? 0) * (firmAt(state, key)?.f.quote?.price ?? 0);
}

/** What a short is worth to you now: the money held against it, less what buying it back would cost. */
export function firmShortEquity(state: RailGameState, key: string): number {
  const p = shortOfFirm(state, key);
  return p ? p.deposit + p.proceeds - firmShortValue(state, key) : 0;
}

/** The price at which the broker would buy you in. */
export function firmBuyInPrice(state: RailGameState, key: string): number {
  const p = shortOfFirm(state, key);
  return p ? (p.deposit + p.proceeds) / ((1 + SHORT_MAINTAIN) * p.shares) : 0;
}

export const firmShortsWorth = (state: RailGameState): number => Object.keys(state.firmShorts ?? {}).reduce((s, k) => s + firmShortEquity(state, k), 0);

/** A firm is wound up with nothing for its shareholders: a short sale of it is all profit. Mutates the state. */
export function settleShort(state: RailGameState, key: string, name: string, news: RailNews[]): void {
  const p = shortOfFirm(state, key);
  if (!p) return;
  state.cash += p.deposit + p.proceeds;
  delete state.firmShorts![key];
  news.push({ kind: 'market', text: `The ${sharesWord(p.shares)} of ${name} you sold short are worth nothing, and the ${coin(p.proceeds)} they brought is yours to keep.` });
}

/** The month's reckoning of your shorts: the loan of the shares, and the broker's patience. Mutates the state. */
export function firmShortsMonth(state: RailGameState, news: RailNews[]): void {
  for (const key of Object.keys(state.firmShorts ?? {})) {
    state.cash -= (firmShortValue(state, key) * SHORT_FEE) / 12;
    if (firmShortEquity(state, key) < firmShortValue(state, key) * SHORT_MAINTAIN) coverFirm(state, key, shortOfFirm(state, key)!.shares, news, true);
  }
}

/** Pay a dividend out of a firm's treasury: your part to you, and the rest to the others. You owe it on shares you have sold short. Mutates the state. */
export function payDividend(state: RailGameState, kind: FirmKind, f: Firm, sum: number): { mine: number; others: number; each: number } {
  const shares = Math.max(1, f.shares ?? 1);
  const part = f.shares ? (f.mine ?? 0) / shares : 1;
  const mine = Math.round(sum * part);
  const each = sum / shares;
  f.treasury -= sum;
  f.paid += mine;
  state.cash += mine;
  noteIncome(state, firmKey(kind, f.id), mine);
  if (f.baron && f.block) baronDividend(state, f.baron, each * f.block);
  const short = shortOfFirm(state, firmKey(kind, f.id));
  if (short) state.cash -= short.shares * each;
  markDown(f, each);
  return { mine, others: sum - mine, each };
}

/** Your shares in firms other men run, and your shorts, at the market. */
export function otherFirmsWorth(state: RailGameState): number {
  return firmEntries(state).filter((e) => !e.yours && (e.f.mine ?? 0) > 0).reduce((s, { f }) => s + stakeIn(state, f), 0) + firmShortsWorth(state);
}

/** What one share of a firm would count for in a man's fortune: its price on the Exchange, or its part of what the firm is worth. */
export const sharePar = (state: RailGameState, f: Firm): number => f.quote?.price ?? Math.max(0, firmWorth(state, f)) / Math.max(1, f.shares ?? 1);

/** A baron's shares in industry and in ships, at the market. */
export function baronFirmsWorth(state: RailGameState, baron: string): number {
  return shareFirms(state).filter((f) => f.baron === baron).reduce((s, f) => s + (f.block ?? 0) * sharePar(state, f), 0);
}

/** What your shares in one firm count for. */
export function stakeIn(state: RailGameState, f: Firm): number {
  return stakeWorth(f, firmWorth(state, f));
}
