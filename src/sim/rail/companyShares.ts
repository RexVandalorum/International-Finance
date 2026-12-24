import { headPay, refitHeads } from './corpOfficers';
import { SEVERANCE } from './executives';
import { companyWorth, estimateYear, monthIndex, SALE_DISCOUNT, worksDebt, worksValue, type WorksKind } from './industry';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { estimateLineYear, FLOATING_RATE, lineOf, lineWorth, logLine, PAYOUTS, vesselCost, type LineKind, type Payout, type ShippingLine, type VesselClass } from './shipping';
import { companiesOf, companyById, COMPANY_BOOK_MONTHS, HEAD_POSTS, logCompany, PAR, worksIn, yourPart, type CompanyMonth, type IndustryCo } from './worksCompany';

// The shares of your industrial companies and shipping lines, and a company's
// month. None of these shares is on the Exchange. They change hands privately:
// friends and small investors take them a little under what they are worth, and
// want a little over it to part with them. What a share is worth is the
// company's worth over the shares out, so it follows the treasury, the plant,
// the bonds and what the works earn. New money buys shares at that same price,
// so nobody's part is watered unawares.
//
// You must keep more than half the shares. Private investors come in behind
// the man who runs the company, not to fight him for it.

/** An industrial company, or a shipping line. */
export type FirmKind = 'company' | 'line';
export type Firm = IndustryCo | ShippingLine;

/** What private investors pay for a share against its worth, and what they ask to part with one. */
export const SHARE_BID = 0.92;
export const SHARE_ASK = 1.08;
/** What they pay in a panic, against the usual bid. */
const PANIC_BID = 0.75;
/** Taken off the bid at full notoriety. */
const SHADY_BID = 0.15;
/** Months of accounts investors want to see before they buy. */
export const SHARE_RECORD = 6;
/** The least a share is reckoned at, however poor the company. */
const LEAST = 1;
/** The most others will take of a new company, and the yearly return that brings none and all of them in. */
export const MOST_OUTSIDE = 0.49;
const RETURN_NONE = 0.06;
const RETURN_ALL = 0.14;
/** Months of costs kept in the treasury when a dividend is paid. */
const RESERVE = 1;

export function firmOf(state: Pick<RailGameState, 'industryCos' | 'shippingLines'>, firm: FirmKind, id: number): Firm | undefined {
  return firm === 'company' ? companyById(state, id) : lineOf(state, id);
}

/** What a company or a line is worth to its shareholders. */
export function firmWorth(state: RailGameState, f: Firm): number {
  return 'fleet' in f ? lineWorth(f, monthIndex(state.year, state.month)) : companyWorth(state, f);
}

/** What one share stands for. */
export function shareWorth(state: RailGameState, f: Firm): number {
  return Math.max(LEAST, firmWorth(state, f) / Math.max(1, f.shares ?? 1));
}

/** What investors would pay you for a share, and what they would ask. */
export function sharePrices(state: RailGameState, f: Firm): { worth: number; bid: number; ask: number } {
  const worth = shareWorth(state, f);
  const mood = (state.creditCrunch > 0 ? PANIC_BID : 1) * (1 - (state.notoriety / 100) * SHADY_BID);
  const cents = (x: number) => Math.round(x * 100) / 100;
  return { worth: cents(worth), bid: cents(worth * SHARE_BID * mood), ask: cents(worth * SHARE_ASK) };
}

/** The fewest shares that are more than half. */
export const majority = (shares: number): number => Math.floor(shares / 2) + 1;

/** The part of a new company that others will take, 0 to 0.49, by the yearly return they expect of it and your name. */
export function outsideDemand(state: Pick<RailGameState, 'creditCrunch' | 'notoriety'>, yearlyReturn: number): number {
  if (state.creditCrunch > 0) return 0;
  const keen = Math.max(0, Math.min(1, (yearlyReturn - RETURN_NONE) / (RETURN_ALL - RETURN_NONE)));
  return Math.floor(MOST_OUTSIDE * keen * (1 - (state.notoriety / 100) * 0.5) * 100) / 100;
}

/** The part others will take of a new works here. */
export function worksDemand(state: RailGameState, kind: WorksKind, city: string): number {
  const e = estimateYear(state, worldOf(state), kind, city);
  return outsideDemand(state, e.net / Math.max(1, e.cost));
}

/** The part others will take of a new line with this first boat. */
export function lineDemand(state: RailGameState, a: { kind: LineKind; home: string; calls: string[]; cls: VesselClass }): number {
  const cost = vesselCost(state, a.cls);
  const year = estimateLineYear(state, worldOf(state).network, {
    kind: a.kind, home: a.home, calls: a.calls, rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, treasury: 0,
    fleet: [{ id: 1, cls: a.cls, name: '', built: monthIndex(state.year, state.month), cost }],
  });
  return outsideDemand(state, year.net / Math.max(1, cost));
}

/** Sell some of yours, sell new ones for the treasury, buy others' for yourself, or have the company buy them in. */
export type ShareDeal = 'sell' | 'issue' | 'buy' | 'retire';
export const SHARE_DEALS: ShareDeal[] = ['sell', 'issue', 'buy', 'retire'];

/** The most shares a deal may cover now. */
export function dealRoom(state: RailGameState, f: Firm, deal: ShareDeal): number {
  const shares = f.shares ?? 0;
  const mine = f.mine ?? 0;
  const { ask } = sharePrices(state, f);
  const most = deal === 'sell' ? mine - majority(shares) : deal === 'issue' ? 2 * mine - 1 - shares
    : Math.min(shares - mine, Math.floor((deal === 'buy' ? state.cash : f.treasury) / ask));
  return Math.max(0, most);
}

export interface ShareQuote {
  shares: number;
  price: number;
  total: number;
  /** The shares out and yours, once it is done. */
  after: { shares: number; mine: number };
}

/** What a deal in shares would come to, or why it cannot be done. */
export function shareQuote(state: RailGameState, firm: FirmKind, id: number, deal: ShareDeal, n: number): ShareQuote | string {
  if (state.finished) return 'The game is over.';
  const f = firmOf(state, firm, id);
  if (!f?.shares) return 'It has no shares.';
  const shares = Math.round(n);
  const mine = f.mine ?? 0;
  const selling = deal === 'sell' || deal === 'issue';
  if (selling) {
    if (f.books.length < SHARE_RECORD) return 'Investors want to see half a year of its accounts first.';
    if (firmWorth(state, f) <= 0) return 'It owes more than it is worth, so no one would buy.';
  } else if (mine >= f.shares) return 'You hold every share.';
  const room = dealRoom(state, f, deal);
  if (room < 1) return selling ? 'You must keep more than half the shares.' : deal === 'buy' ? 'You have not the cash.' : 'Its treasury has not the money.';
  if (!(shares >= 1)) return 'Name a number of shares.';
  if (shares > room) return `No more than ${room.toLocaleString('en-US')} shares.`;
  const { bid, ask } = sharePrices(state, f);
  const price = selling ? bid : ask;
  return {
    shares, price, total: Math.round(shares * price),
    after: { shares: f.shares + (deal === 'issue' ? shares : deal === 'retire' ? -shares : 0), mine: mine + (deal === 'buy' ? shares : deal === 'sell' ? -shares : 0) },
  };
}

function note(state: RailGameState, f: Firm, text: string): void {
  if ('fleet' in f) logLine(f, state, text);
  else logCompany(f, state, text);
}

const count = (n: number) => `${n.toLocaleString('en-US')} share${n === 1 ? '' : 's'}`;

/** Deal in a firm's shares. Mutates the state; returns false if it cannot be done. */
export function dealShares(state: RailGameState, firm: FirmKind, id: number, deal: ShareDeal, n: number): boolean {
  const q = shareQuote(state, firm, id, deal, n);
  if (typeof q === 'string') return false;
  const f = firmOf(state, firm, id)!;
  if (deal === 'sell') state.cash += q.total;
  else if (deal === 'buy') state.cash -= q.total;
  else if (deal === 'issue') {
    f.treasury += q.total;
    f.capital += q.total;
  } else f.treasury -= q.total;
  f.shares = q.after.shares;
  f.mine = q.after.mine;
  const at = `at ${coin(q.price, 2)}`;
  note(state, f, deal === 'sell' ? `You sell ${count(q.shares)} ${at}.` : deal === 'buy' ? `You buy ${count(q.shares)} ${at}.` : deal === 'issue' ? `Sells ${count(q.shares)} of new stock ${at}, for ${coin(q.total)}.` : `Buys in ${count(q.shares)} ${at}, for ${coin(q.total)}.`);
  return true;
}

/** The new shares you would get for a sum paid in: at par while every share is yours, else at what a share is worth. */
export function sharesFor(state: RailGameState, f: Firm, amount: number): number {
  return Math.max(1, Math.round(amount / (yourPart(f) >= 1 ? PAR : shareWorth(state, f))));
}

export function payInProblem(state: RailGameState, firm: FirmKind, id: number, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!firmOf(state, firm, id)) return 'No such company.';
  if (!(Math.round(amount) >= 1)) return 'Name a sum.';
  return Math.round(amount) > state.cash ? 'You have not the cash.' : null;
}

/** Pay your own money into the treasury, for new shares. Mutates the state. */
export function payInto(state: RailGameState, firm: FirmKind, id: number, amount: number): boolean {
  if (payInProblem(state, firm, id, amount)) return false;
  const f = firmOf(state, firm, id)!;
  const sum = Math.round(amount);
  const n = f.shares ? sharesFor(state, f, sum) : 0;
  state.cash -= sum;
  f.treasury += sum;
  f.capital += sum;
  if (f.shares) {
    f.shares += n;
    f.mine = (f.mine ?? 0) + n;
  }
  note(state, f, `You pay in ${coin(sum)}${n ? ` for ${count(n)}` : ''}.`);
  return true;
}

/** Pay a dividend of this much in all: your part to you and the rest to the others. Mutates; returns your part. */
function payOut(state: RailGameState, f: Firm, sum: number): { mine: number; others: number } {
  const mine = Math.round(sum * yourPart(f));
  f.treasury -= sum;
  f.paid += mine;
  state.cash += mine;
  return { mine, others: sum - mine };
}

/** Pay a dividend now, out of the treasury, besides the half-yearly one. Mutates the state. */
export function extraDividend(state: RailGameState, firm: FirmKind, id: number, amount: number): boolean {
  const f = firmOf(state, firm, id);
  const sum = Math.round(amount);
  if (state.finished || !f?.shares || sum < 1 || sum > f.treasury) return false;
  const { mine, others } = payOut(state, f, sum);
  const book = f.books.at(-1);
  if (book) {
    book.dividend = (book.dividend ?? 0) + mine;
    if (others) book.others = (book.others ?? 0) + others;
  }
  note(state, f, `Pays an extra dividend of ${coin(sum)}, ${coin(sum / f.shares, 2)} a share.`);
  return true;
}

export function setCompanyPayout(state: RailGameState, id: number, payout: Payout): boolean {
  const co = companyById(state, id);
  if (!co || !(payout in PAYOUTS)) return false;
  co.payout = payout;
  return true;
}

// ---- One company out of two ----

export interface CombineQuote {
  /** New shares the company that stays gives for the other. */
  issue: number;
  after: { shares: number; mine: number };
  /** Paid to officers the joined company has no room for. */
  severance: number;
}

/** What joining one company into another would come to, or why it cannot be done. Each side's holders keep the worth they had. */
export function combineQuote(state: RailGameState, id: number, into: number): CombineQuote | string {
  const from = companyById(state, id);
  const to = companyById(state, into);
  if (state.finished) return 'The game is over.';
  if (!from || !to || from === to) return 'Choose two of your companies.';
  const [a, b] = [companyWorth(state, from), companyWorth(state, to)];
  if (a <= 0 || b <= 0) return `${a <= 0 ? from.name : to.name} owes more than it is worth.`;
  const issue = Math.max(1, Math.round((a / b) * to.shares));
  const mine = to.mine + Math.round(issue * yourPart(from));
  const severance = HEAD_POSTS.reduce((s, p) => s + (from.officers?.[p] && to.officers?.[p] ? Math.round(from.officers[p]!.salary * SEVERANCE) : 0), 0);
  return { issue, after: { shares: to.shares + issue, mine }, severance };
}

/** Join a company into another: its works, its treasury and its shareholders. Mutates the state. */
export function combineCompanies(state: RailGameState, id: number, into: number, name: string | undefined, news: RailNews[]): boolean {
  const q = combineQuote(state, id, into);
  if (typeof q === 'string') return false;
  const from = companyById(state, id)!;
  const to = companyById(state, into)!;
  const [before, joined] = [headPay(worksIn(state, into)), headPay(worksIn(state, id))];
  for (const w of worksIn(state, id)) w.co = into;
  const now = headPay(worksIn(state, into));
  refitHeads(to, before, now);
  refitHeads(from, joined, now);
  for (const p of HEAD_POSTS) if (from.officers?.[p] && !to.officers?.[p]) to.officers = { ...to.officers, [p]: from.officers[p] };
  to.treasury += from.treasury - q.severance;
  to.capital += from.capital;
  to.paid += from.paid;
  to.shares = q.after.shares;
  to.mine = q.after.mine;
  // Their accounts run together from here, month by month.
  const books = new Map<string, CompanyMonth>();
  for (const b of [...to.books, ...from.books]) {
    const k = `${b.year}|${b.month}`;
    const x = books.get(k);
    if (!x) books.set(k, { ...b });
    else for (const f of ['revenue', 'net', 'interest', 'dividend', 'others', 'treasury'] as const) if (b[f]) x[f] = (x[f] ?? 0) + b[f]!;
  }
  to.books = [...books.values()].sort((a, b) => a.year * 12 + a.month - b.year * 12 - b.month).slice(-COMPANY_BOOK_MONTHS);
  state.industryCos = companiesOf(state).filter((c) => c !== from);
  const old = to.name;
  if (name?.trim()) to.name = name.trim().slice(0, 48);
  logCompany(to, state, `${from.name} joins ${old}${to.name !== old ? ` as ${to.name}` : ''}, for ${count(q.issue)} of new stock.`);
  news.push({ kind: 'personal', tab: 'industry', text: `${from.name} and ${old} become one company${to.name !== old ? `, ${to.name}` : ''}.` });
  return true;
}

// ---- The month ----

/** How far a company may run on notes before its creditors take its works. */
export function companyCredit(state: RailGameState, co: IndustryCo): number {
  return Math.round(25_000 + Math.max(0, worksIn(state, co.id).reduce((s, w) => s + w.invested * 0.55 - worksDebt(w), 0)) * 0.4);
}

/** Each company's month, once its works have had theirs: interest on its notes, the half-yearly dividend, its books and its creditors. Mutates the state. */
export function companiesMonth(state: RailGameState, news: RailNews[]): void {
  for (const co of [...companiesOf(state)]) {
    const works = worksIn(state, co.id);
    const months = works.map((w) => w.books.at(-1)).filter((b) => b && b.year === state.year && b.month === state.month);
    if (!months.length) continue;
    const book: CompanyMonth = {
      year: state.year, month: state.month, revenue: months.reduce((s, b) => s + b!.revenue, 0), net: months.reduce((s, b) => s + b!.net, 0), treasury: 0,
    };
    if (co.treasury < 0) {
      const due = Math.round((-co.treasury * FLOATING_RATE) / 12);
      book.interest = due;
      book.net -= due;
      co.treasury -= due;
    }
    if (state.month === 6 || state.month === 12) {
      const past = co.books.slice(-5);
      const half = [...past, book].reduce((s, b) => s + b.net, 0);
      const costs = [...past, book].reduce((s, b) => s + b.revenue - b.net, 0) / (past.length + 1);
      const sum = Math.round(Math.max(0, Math.min(half * PAYOUTS[co.payout].share, co.treasury - RESERVE * Math.max(0, costs))) / 100) * 100;
      if (sum > 0) {
        const { mine, others } = payOut(state, co, sum);
        book.dividend = mine;
        if (others) book.others = others;
        const each = `${coin(sum / co.shares, 2)} a share`;
        news.push({ kind: 'dividend', tab: 'industry', text: others ? `${co.name} pays a dividend of ${each}, ${coin(mine)} of it to you.` : `${co.name} pays you a dividend of ${coin(mine)}.` });
        logCompany(co, state, `Pays a dividend of ${coin(sum)}, ${each}.`);
      }
    }
    book.treasury = Math.round(co.treasury);
    co.books.push(book);
    if (co.books.length > COMPANY_BOOK_MONTHS) co.books.splice(0, co.books.length - COMPANY_BOOK_MONTHS);

    if (co.treasury >= 0) continue;
    const limit = companyCredit(state, co);
    if (-co.treasury > limit) {
      const fetched = works.reduce((s, w) => s + Math.round(worksValue(w) * SALE_DISCOUNT * 0.7) - worksDebt(w), 0);
      const left = Math.round(Math.max(0, fetched + co.treasury) * yourPart(co));
      state.cash += left;
      state.industries = state.industries!.filter((w) => w.co !== co.id);
      state.industryCos = companiesOf(state).filter((c) => c !== co);
      news.push({ kind: 'finance', tab: 'industry', text: `${co.name} cannot meet its notes, and its creditors sell ${works.length === 1 ? 'the works' : 'its works'} at auction. ${left > 0 ? `${coin(left)} is left over for you.` : 'Nothing is left over for you.'}` });
    } else if (-co.treasury > limit * 0.6 && state.month % 3 === 1) {
      news.push({ kind: 'finance', tab: 'industry', text: `${co.name} owes ${coin(-co.treasury)} on its notes. Past ${coin(limit)} its creditors will sell its works, so pay in money, sell bonds or cut its costs.` });
    }
  }
}
