import { postedConstruction } from './constructionAccrual';
import { postedLocal } from './localAccrual';
import { BOND_COMMISSION, MAX_STOCK_ISSUE, RECEIVERSHIP_LIMIT, STOCK_ISSUE_DISCOUNT } from './building';
import { PLAYER } from './control';
import { DIRECTOR_DEFAULT_TERM, DIRECTOR_MIN, directorLoanProblem, directorRate, isDirectorLoan } from './directorLoans';
import { executive } from './executives';
import { cur } from './money';
import { bondRoom, bondTerms, MONTH_NAMES, PAR, receivershipLimit, refundOffer, trailing, worldOf, type CompanyState, type RailAction, type RailGameState, type RailNews } from './railGame';

// The treasurer watches the till. When a road you run looks set to pass the
// limit of its floating debt, and so go to a receiver, he writes to you with
// what would carry it through: pass the dividend, sell bonds, sell stock, or
// lend it the money yourself. He also tells you of bonds coming due. How far
// ahead he sees depends on how good he is: a fine treasurer three or four
// months, a poor one, or none, only the month to come.

/** Months of cash flow the treasurer goes by. */
const FLOW_MONTHS = 3;
/** He wants the floating debt brought back under this share of the limit, not just under it. */
export const SAFE_SHARE = 0.85;

/** Bonds falling due within the treasurer's sight. */
export interface DueNote {
  /** Who holds them: the house or the lender. */
  holder: string;
  amount: number;
  year: number;
  month: number;
  /** Months from the opening of this month: 1 means at this month's end. */
  months: number;
  /** The house will refund them on today's terms; otherwise the road pays them from the treasury. */
  refunded: boolean;
}

/** A warning for one road, made at the month's settlement, looking ahead from the month to come. */
export interface ReceiverWarning {
  railroad: string;
  /** What the treasury is expected to gain (or lose, below zero) over a month, before any dividend. */
  flow: number;
  /** The turn it was made in: worthHistory.length after the settlement. */
  turn: number;
  /** Months ahead the treasurer looked; 1 when missing (older saves). */
  ahead?: number;
  /** Bonds he writes of that fall due within his sight. */
  dues?: DueNote[];
  /** He expects a receiver within his sight. */
  danger?: boolean;
  /** Worth stopping the clock for: false when he only repeats last month's warning. */
  pop?: boolean;
}

/**
 * How many months ahead a road's treasurer sees trouble coming: a first-rate man four, a good one three,
 * a middling one two, and a poor one, the cashier, or you while still learning the books, only the month to come.
 */
export function treasurerSight(c: CompanyState): number {
  const e = executive(c, 'treasurer');
  if (!e) return 1;
  return e.skill >= 0.8 ? 4 : e.skill >= 0.65 ? 3 : e.skill >= 0.5 ? 2 : 1;
}

const ym = (year: number, month: number) => year * 12 + month - 1;
const dateOf = (n: number) => ({ year: Math.floor(n / 12), month: (n % 12) + 1 });
/** The name of the month k months on, counting this month as 1. */
export function monthAhead(state: Pick<RailGameState, 'year' | 'month'>, k: number): string {
  return MONTH_NAMES[dateOf(ym(state.year, state.month) + k - 1).month - 1]!;
}

/** Bonds of a road falling due within the next `ahead` months, this one first. Your own loans to it are left out. */
export function duesAhead(state: RailGameState, railroad: string, ahead: number, withLoans = false): DueNote[] {
  const c = state.companies[railroad];
  if (!c?.issues?.length) return [];
  const now = ym(state.year, state.month);
  const out: DueNote[] = [];
  for (const issue of c.issues) {
    const k = ym(issue.year, issue.month) - now + 1;
    if (k < 1 || k > ahead || issue.amount < 1) continue;
    if (!withLoans && isDirectorLoan(issue)) continue;
    const amount = Math.min(issue.amount, c.bonds);
    out.push({
      holder: issue.lender ?? (issue.bank === 'street' ? 'the Street' : issue.bank),
      amount: Math.round(amount), year: issue.year, month: issue.month, months: k,
      refunded: !isDirectorLoan(issue) && !!refundOffer(state, railroad, issue, amount),
    });
  }
  return out.sort((a, b) => a.months - b.months);
}

/** A road's treasury at the start of the month, to reckon its cash flow by. */
export interface TillSnap {
  treasury: number;
  bonds: number;
}

export function snapTills(state: RailGameState): Record<string, TillSnap> {
  return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, { treasury: c.treasury - postedLocal(state, id) - postedConstruction(state, id), bonds: c.bonds }]));
}

/** The dividend a road would pay at the end of this month (or the given one), in dollars: nothing outside June and December. */
export function dividendDue(state: RailGameState, c: CompanyState, month = state.month): number {
  if (month !== 6 && month !== 12) return 0;
  if (c.receivership > 0) return 0;
  const perShare = c.parRate !== undefined
    ? Math.round(PAR * c.parRate * 50) / 100
    : Math.max(0, Math.floor(((trailing(c.results, 6).net / c.shares) * c.payout) * 2) / 2);
  return perShare * c.shares;
}

/**
 * At the end of a month's settlement, once the calendar has moved on: record each of your roads' cash flow
 * and warn of any that will pass its limit next month. Mutates the state.
 */
export function watchTills(state: RailGameState, before: Record<string, TillSnap>, paidMonth: number, news: RailNews[]): void {
  const warnings: ReceiverWarning[] = [];
  const turn = state.worthHistory.length + 1;
  const last = new Map((state.receiverWarnings ?? []).filter((w) => w.turn === turn - 1).map((w) => [w.railroad, w]));
  const noted = new Set(state.dueNoted ?? []);
  const stillDue = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) {
    const was = before[id];
    if (c.controller !== PLAYER || c.receivership > 0 || !was) {
      delete c.cashFlow;
      continue;
    }
    // Leave out money raised on bonds and the half-year's dividend: neither comes round every month.
    const raised = Math.max(0, c.bonds - was.bonds) * (1 - BOND_COMMISSION);
    const paid = paidMonth === 6 || paidMonth === 12 ? (c.accounts.at(-1)?.dividend ?? 0) * c.shares : 0;
    const flow = Math.round(c.treasury - was.treasury - raised + paid);
    c.cashFlow = [...(c.cashFlow ?? []), flow].slice(-FLOW_MONTHS);
    // He goes by the worse of last month and the average, as a careful man would.
    const avg = c.cashFlow.reduce((s, x) => s + x, 0) / c.cashFlow.length;
    const ahead = treasurerSight(c);
    const w: ReceiverWarning = { railroad: id, flow: Math.round(Math.min(flow, avg)), turn, ahead };
    const rr = worldOf(state).network.railroads.get(id);
    const short = rr?.short ?? id;
    const who = treasurerName(c);
    // Bonds coming due: he writes of each once, as it comes into his sight.
    const dues = duesAhead(state, id, ahead);
    const fresh: DueNote[] = [];
    for (const d of dues) {
      const key = `${id}:${d.holder}:${d.year}:${d.month}`;
      stillDue.add(key);
      if (!noted.has(key)) fresh.push(d);
    }
    const f = receiverForecast(state, w);
    const danger = !!f && f.debt > f.limit;
    if (!danger && !fresh.length) continue;
    // A fresh warning stops the clock; one he only repeats does so again in the last month.
    const pop = fresh.length > 0 || (danger && (!last.get(id)?.danger || f!.months === 1));
    warnings.push({ ...w, danger, pop, ...(fresh.length ? { dues: fresh } : {}) });
    for (const d of fresh) {
      noted.add(`${id}:${d.holder}:${d.year}:${d.month}`);
      const when = d.months === 1 ? 'at the end of this month' : `in ${MONTH_NAMES[d.month - 1]}`;
      news.push({ kind: 'finance', railroad: id, text: `${who} warns that ${cur()}${d.amount.toLocaleString('en-US')} of ${short} bonds held by ${d.holder} fall due ${when}. ${d.refunded ? 'The house will refund them on today\'s terms.' : 'The house will not refund them as things stand, and the road must pay them from the treasury.'}` });
    }
    if (danger && pop) {
      const when = f!.months === 1 ? 'at the end of the month' : `by the end of ${monthAhead(state, f!.months)}`;
      news.push({ kind: 'finance', railroad: id, text: `${who} warns that the ${short} will owe ${cur()}${Math.round(f!.debt).toLocaleString('en-US')} ${when}, past the ${cur()}${Math.round(f!.limit).toLocaleString('en-US')} its creditors will stand, and go to a receiver unless money is found.` });
    }
  }
  if (warnings.length) state.receiverWarnings = warnings;
  else delete state.receiverWarnings;
  // Forget bonds once paid or refunded, so a refunded issue is written of again when it next falls due.
  const keep = [...noted].filter((k) => stillDue.has(k));
  if (keep.length) state.dueNoted = keep;
  else delete state.dueNoted;
}

/** Who signs the letter: the treasurer you hired, or the road's cashier if you keep the books yourself or no one does. */
export function treasurerName(c: CompanyState): string {
  const e = executive(c, 'treasurer');
  return e && !e.self ? e.name : 'The cashier';
}

export interface ReceiverForecast {
  /** Floating debt expected at the end of the worst month in sight. */
  debt: number;
  /** The floating debt that would send the road to a receiver then. */
  limit: number;
  /** Dividends due up to then, in dollars. */
  dividend: number;
  /** Bonds falling due up to then that the road must pay from the treasury. */
  due: number;
  /** Which month that is, counting this month as 1. */
  months: number;
  /** Money still to find to keep the debt under the safe share of the limit through every month in sight; 0 once safe. */
  gap: number;
}

/**
 * Where the road will stand on the treasurer's reckoning, as things are now, at the worst month-end in his
 * sight: the first that would pass the limit, else the one nearest it. Null once it is no longer yours to save.
 */
export function receiverForecast(state: RailGameState, w: ReceiverWarning, opts: { noDividend?: boolean } = {}): ReceiverForecast | null {
  const c = state.companies[w.railroad];
  if (!c || c.controller !== PLAYER || c.receivership > 0) return null;
  const ahead = Math.max(1, w.ahead ?? 1);
  const dues = duesAhead(state, w.railroad, ahead, true).filter((d) => !d.refunded);
  // The forecast is whole months of flow: remove the slice of this one already in cash.
  const start = c.treasury - postedLocal(state, w.railroad) - postedConstruction(state, w.railroad);
  let dividend = 0, due = 0, gap = 0;
  let worst: ReceiverForecast | null = null;
  for (let k = 1; k <= ahead; k++) {
    dividend += opts.noDividend ? 0 : dividendDue(state, c, dateOf(ym(state.year, state.month) + k - 1).month);
    due += dues.filter((d) => d.months === k).reduce((s, d) => s + d.amount, 0);
    const debt = Math.max(0, -(start + k * w.flow - dividend - due));
    const limit = receivershipLimit({ ...c, bonds: Math.max(0, c.bonds - due) });
    const here = { debt, limit, dividend, due, months: k, gap: 0 };
    gap = Math.max(gap, debt - SAFE_SHARE * limit);
    // The first month past the limit, else the month that comes nearest it.
    const worstPasses = !!worst && worst.debt > worst.limit;
    if (!worst || (!worstPasses && debt - limit > worst.debt - worst.limit)) worst = here;
  }
  return { ...worst!, gap: Math.max(0, Math.round(gap)) };
}

export type RemedyKind = 'dividend' | 'bonds' | 'stock' | 'lend';

export interface Remedy {
  kind: RemedyKind;
  /** What it raises or saves. */
  amount: number;
  /** It alone brings the road back to safety. */
  covers: boolean;
  action: RailAction;
}

const up = (x: number, step: number) => Math.ceil(x / step) * step;

/**
 * What the treasurer recommends, in his order of preference: the cheapest first. Each is sized to close the gap
 * where it can, or as far as it will go. New bonds and stock raise the limit as well as the cash.
 */
export function receiverRemedies(state: RailGameState, w: ReceiverWarning): Remedy[] {
  const f = receiverForecast(state, w);
  if (!f || f.gap <= 0) return [];
  const id = w.railroad;
  const c = state.companies[id]!;
  const out: Remedy[] = [];
  if (f.dividend > 0) out.push({ kind: 'dividend', amount: Math.round(f.dividend), covers: receiverForecast(state, w, { noDividend: true })!.gap <= 0, action: { type: 'setLever', railroad: id, lever: 'payout', value: 0 } });
  // Each dollar of bonds sold brings in its price and lifts the limit by its share.
  const lift = RECEIVERSHIP_LIMIT * SAFE_SHARE;
  const room = Math.floor(bondRoom(c) / 10_000) * 10_000;
  const want = up(f.gap / (1 - BOND_COMMISSION + lift), 10_000);
  const bonds = Math.min(want, room);
  if (bonds >= 10_000 && bondTerms(state, id, bonds)) out.push({ kind: 'bonds', amount: bonds, covers: bonds >= want, action: { type: 'issueBonds', railroad: id, amount: bonds } });
  if (c.price >= 10) {
    const each = c.price * STOCK_ISSUE_DISCOUNT + (lift * PAR) / (c.split ?? 1);
    const wantN = up(f.gap / each, 100);
    const n = Math.min(wantN, Math.floor((c.shares * MAX_STOCK_ISSUE) / 100) * 100);
    if (n >= 100) out.push({ kind: 'stock', amount: Math.round(n * c.price * STOCK_ISSUE_DISCOUNT), covers: n >= wantN, action: { type: 'issueStock', railroad: id, shares: n } });
  }
  const wantLoan = Math.max(DIRECTOR_MIN, up(f.gap / (1 + lift), 10_000));
  const loan = Math.min(wantLoan, Math.floor(state.cash / 10_000) * 10_000);
  const terms = { amount: loan, rate: directorRate(c), commission: 0, months: DIRECTOR_DEFAULT_TERM };
  if (!directorLoanProblem(state, id, terms)) out.push({ kind: 'lend', amount: loan, covers: loan >= wantLoan, action: { type: 'lendToRoad', railroad: id, ...terms } });
  return out;
}

/** The warnings that still want an answer this turn: those worth stopping the clock for. */
export function liveWarnings(state: RailGameState): ReceiverWarning[] {
  if (state.finished) return [];
  return (state.receiverWarnings ?? []).filter((w) => w.turn === state.worthHistory.length && w.pop !== false && receiverForecast(state, w) !== null);
}
