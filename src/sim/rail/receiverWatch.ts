import { postedConstruction, postedPaper } from './constructionAccrual';
import { postedLocal } from './localAccrual';
import { BOND_COMMISSION, MAX_STOCK_ISSUE, RECEIVERSHIP_LIMIT, STOCK_ISSUE_DISCOUNT } from './building';
import { PLAYER } from './control';
import { DIRECTOR_DEFAULT_TERM, DIRECTOR_MIN, directorLoanProblem, directorRate } from './directorLoans';
import { executive } from './executives';
import { cur } from './money';
import { bondRoom, bondTerms, PAR, receivershipLimit, trailing, worldOf, type CompanyState, type RailAction, type RailGameState, type RailNews } from './railGame';

// The treasurer watches the till. When a road you run looks set to pass the
// limit of its floating debt at the next month's settlement, and so go to a
// receiver, he writes to you with what would carry it through: pass the
// dividend, sell bonds, sell stock, or lend it the money yourself.

/** Months of cash flow the treasurer goes by. */
const FLOW_MONTHS = 3;
/** He wants the floating debt brought back under this share of the limit, not just under it. */
export const SAFE_SHARE = 0.85;

/** A warning for one road, made at the month's settlement for the month to come. */
export interface ReceiverWarning {
  railroad: string;
  /** What the treasury is expected to gain (or lose, below zero) over the month, before any dividend. */
  flow: number;
  /** The turn it was made in: worthHistory.length after the settlement. */
  turn: number;
}

/** A road's treasury at the start of the month, to reckon its cash flow by. */
export interface TillSnap {
  treasury: number;
  bonds: number;
}

export function snapTills(state: RailGameState): Record<string, TillSnap> {
  return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, { treasury: c.treasury - postedLocal(state, id) - postedConstruction(state, id), bonds: c.bonds - postedPaper(state, id).bonds }]));
}

/** The dividend a road would pay at the end of this month, in dollars: nothing outside June and December. */
export function dividendDue(state: RailGameState, c: CompanyState): number {
  if (state.month !== 6 && state.month !== 12) return 0;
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
    const w: ReceiverWarning = { railroad: id, flow: Math.round(Math.min(flow, avg)), turn };
    const f = receiverForecast(state, w);
    if (f && f.debt > f.limit) {
      warnings.push(w);
      const rr = worldOf(state).network.railroads.get(id);
      news.push({ kind: 'finance', railroad: id, text: `${treasurerName(c)} warns that the ${rr?.short ?? id} will owe ${cur()}${Math.round(f.debt).toLocaleString('en-US')} at the end of the month, past the ${cur()}${Math.round(f.limit).toLocaleString('en-US')} its creditors will stand, and go to a receiver unless money is found.` });
    }
  }
  if (warnings.length) state.receiverWarnings = warnings;
  else delete state.receiverWarnings;
}

/** Who signs the letter: the treasurer you hired, or the road's cashier if you keep the books yourself or no one does. */
export function treasurerName(c: CompanyState): string {
  const e = executive(c, 'treasurer');
  return e && !e.self ? e.name : 'The cashier';
}

export interface ReceiverForecast {
  /** Floating debt expected at the month's end. */
  debt: number;
  /** The floating debt that would send the road to a receiver. */
  limit: number;
  /** The dividend due this month, in dollars. */
  dividend: number;
  /** Money still to find to bring the debt to the safe share of the limit; 0 once safe. */
  gap: number;
}

/** Where the road will stand at the month's end on the treasurer's reckoning, as things are now. Null once it is no longer yours to save. */
export function receiverForecast(state: RailGameState, w: ReceiverWarning): ReceiverForecast | null {
  const c = state.companies[w.railroad];
  if (!c || c.controller !== PLAYER || c.receivership > 0) return null;
  const dividend = dividendDue(state, c);
  // The forecast is a full month's flow: remove the slice already in cash.
  const debt = Math.max(0, -(c.treasury + w.flow - postedLocal(state, w.railroad) - postedConstruction(state, w.railroad) - dividend));
  const limit = receivershipLimit(c);
  return { debt, limit, dividend, gap: Math.max(0, Math.round(debt - SAFE_SHARE * limit)) };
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
  if (f.dividend > 0) out.push({ kind: 'dividend', amount: Math.round(f.dividend), covers: f.dividend >= f.gap, action: { type: 'setLever', railroad: id, lever: 'payout', value: 0 } });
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

/** The warnings that still want an answer this turn. */
export function liveWarnings(state: RailGameState): ReceiverWarning[] {
  if (state.finished) return [];
  return (state.receiverWarnings ?? []).filter((w) => w.turn === state.worthHistory.length && receiverForecast(state, w) !== null);
}
