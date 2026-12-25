import { BOARD, controllerName, PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { hash } from './executives';
import { interestOf } from './interest';
import { paidInCapital, PAY_MONTHS } from './legal';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The shareholders' committees. When Hudson fell in the spring of 1849 every
// company in the country asked what its own directors had been doing, and
// committees of shareholders with accountants behind them went through the
// books. They looked for the two things he had done: paid dividends that had
// not been earned, and taken the company's money for himself. A chairman they
// found out could pay it back, or stand on his dignity and be put out.

/** The committee sitting on a company of yours, or one you have asked for on somebody else's. */
export interface Committee {
  railroad: string;
  /** The month it reports, on the scenario's calendar. */
  reports: number;
  /** You sent for it. */
  yours?: boolean;
  /** What it says you must answer for. */
  dividends: number;
  taken: number;
  /** You have refused to pay, and it goes to the vote. */
  stood?: boolean;
}

export interface CommitteeBooks {
  committees: Record<string, Committee>;
  /** The month each road's books were last gone through. */
  audited?: Record<string, number>;
}

/** Hudson's fall, the first round of committees after it, and the last. */
export const HUDSON_FALLS = monthAt(1849, 4);
export const COMMITTEES_FROM = monthAt(1849, 5);
export const COMMITTEES_TO = monthAt(1853, 12);
/** Months a committee gives you to answer, and months it takes over another man's books. */
export const ANSWER_IN = 2;
export const SITS_FOR = 2;
/** Of a dividend nobody earned, the part the chairman has to find himself. */
export const DIVIDEND_PART = 0.25;
/** What the accountants find is not worth a report below this part of the company's capital. */
const TRIFLE = 0.004;
/** The chance a board that has given no sign of it has been at the same game. */
const COOKED_ODDS = 0.3;
/** What a committee of your own costs you, and the shares you must hold to ask for one. */
export const COMMITTEE_FEE = 2_000;
export const COMMITTEE_STAKE = 0.02;
export const STAND_NOTORIETY = 12;
export const REPAY_NOTORIETY = 3;
/** Holders of at least half the shares cannot be put out of their own company. */
const OWN_IT = 0.5;

/** The roads Hudson kept the books of. */
export const HUDSON_ROADS = ['midland', 'york-newcastle-berwick', 'york-north-midland', 'eastern-counties'];
/** What he had to answer for at each, as a part of its capital: shares sold to it at his price, and iron. */
const HUDSON_SUMS: Record<string, { dividends: number; taken: number }> = {
  midland: { dividends: 0, taken: 0.001 }, 'york-newcastle-berwick': { dividends: 0.04, taken: 0.012 }, 'york-north-midland': { dividends: 0.05, taken: 0.01 }, 'eastern-counties': { dividends: 0.06, taken: 0.003 },
};

/** The part of a road's shares you hold. */
export const yourPart = (state: RailGameState, id: string) => (state.holdings[id] ?? 0) / Math.max(1, state.companies[id]?.shares ?? 1);

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const thousands = (x: number) => Math.round(x / 1000) * 1000;

/** Dividends a road has paid beyond what it earned, since a month on the scenario's calendar. */
export function unearned(state: RailGameState, id: string, since: number): number {
  const c = state.companies[id];
  if (!c) return 0;
  const shift = state.sandbox?.shift ?? 0;
  return c.accounts.filter((a) => monthAt(a.year - shift, a.half === 1 ? 6 : 12) >= since).reduce((t, a) => t + Math.max(0, a.dividend - Math.max(0, a.earningsPerShare)), 0) * c.shares;
}

/** What the accountants would find in a road of yours today. */
export function findings(state: RailGameState, id: string): Pick<Committee, 'dividends' | 'taken'> {
  const c = state.companies[id]!;
  const g = interestOf(state);
  const since = g.audited?.[id] ?? monthAt(1848, 1);
  const hudson = state.playingAs === 'hudson' && g.audited?.[id] === undefined ? HUDSON_SUMS[id] : undefined;
  const capital = paidInCapital(state, id);
  return {
    dividends: thousands(unearned(state, id, since) + capital * (hudson?.dividends ?? 0)),
    taken: thousands((c.looted ?? 0) + capital * (hudson?.taken ?? 0)),
  };
}

/** What would satisfy the committee: all of what you took, and a part of what you gave away. */
export const repaySum = (q: Pick<Committee, 'dividends' | 'taken'>): number => Math.max(1000, thousands(q.taken + q.dividends * DIVIDEND_PART));

/** Your road's committee, still waiting for its answer. */
export const committeeOn = (state: RailGameState, id: string): Committee | undefined => state.interest?.committees[id];

/** The chance the meeting puts you out if you stand on your dignity. */
export function ousterOdds(state: RailGameState, id: string): number {
  const q = committeeOn(state, id);
  const share = yourPart(state, id);
  if (!q || share >= OWN_IT) return 0;
  const weight = (q.taken * 3 + q.dividends) / Math.max(1, paidInCapital(state, id));
  return Math.min(0.95, Math.max(0.15, 0.45 + weight * 5 - share));
}

/** The committees sit down with the books of your companies. Mutates the state. */
function audit(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0 || g.committees[id] || now - (g.audited?.[id] ?? 0) < 11) continue;
    const running = (worldOf(state).network.railroads.get(id)?.segments.length ?? 0) > 0;
    if (!running) continue;
    const first = g.audited?.[id] === undefined;
    const q = findings(state, id);
    (g.audited ??= {})[id] = now;
    if (q.dividends + q.taken < paidInCapital(state, id) * TRIFLE) {
      if (!first) continue;
      delete c.disaffection;
      delete c.looted;
      c.price = Math.round(c.price * 1.03 * 8) / 8;
      news.push({ kind: 'control', railroad: id, text: `A committee of shareholders has been through the books of the ${shortOf(state, id)}, and finds that they are true. It is thought remarkable enough to be printed.` });
      continue;
    }
    g.committees[id] = { railroad: id, reports: now + ANSWER_IN, ...q };
    news.push({
      pop: 'inquiry', kind: 'scandal', railroad: id,
      text: `The shareholders of the ${shortOf(state, id)} have appointed a committee, and the committee has appointed accountants. It would like to see you.`,
      reasons: [
        ...(q.dividends > 0 ? [`${coin(q.dividends)} in dividends was never earned, and came out of capital`] : []),
        ...(q.taken > 0 ? [`${coin(q.taken)} of the company's money went to you or your firms`] : []),
      ],
    });
  }
}

export type CommitteeAnswer = 'repay' | 'stand';

export function committeeProblem(state: RailGameState, id: string, answer: CommitteeAnswer): string | null {
  const q = committeeOn(state, id);
  if (!q || q.yours || q.stood || state.finished) return 'There is nothing to answer.';
  return answer === 'repay' && state.cash < repaySum(q) ? 'You do not have the cash.' : null;
}

/** Answer the committee. The caller checks committeeProblem. Mutates the state. */
export function answerCommittee(state: RailGameState, id: string, answer: CommitteeAnswer, news: RailNews[]): void {
  const g = interestOf(state);
  const q = g.committees[id]!;
  const c = state.companies[id];
  if (answer === 'repay') {
    const sum = repaySum(q);
    state.cash -= sum;
    if (c) {
      c.treasury += sum;
      delete c.looted;
    }
    state.notoriety = Math.min(100, state.notoriety + REPAY_NOTORIETY);
    delete g.committees[id];
    news.push({ kind: 'scandal', railroad: id, text: `You pay ${coin(sum)} to the ${shortOf(state, id)}, and the committee reports that there were irregularities and that they have been put right. Nobody asks whose they were.` });
    return;
  }
  q.stood = true;
  state.notoriety = Math.min(100, state.notoriety + STAND_NOTORIETY);
  if (c) c.price = Math.max(2, Math.round(c.price * 0.92 * 8) / 8);
  news.push({ kind: 'scandal', railroad: id, text: `You tell the committee that you have never kept the accounts, and that everyone was glad enough of the dividends. It will report to a special meeting of the ${shortOf(state, id)}.` });
}

/** Why you cannot call for a committee on another man's board, or null. */
export function askProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  const now = calendarNow(state);
  if (!c || !state.interest || now < COMMITTEES_FROM || now > COMMITTEES_TO) return 'The shareholders are not asking questions.';
  if (state.finished || c.controller === PLAYER) return 'You keep these books yourself.';
  if (!(worldOf(state).network.railroads.get(id)?.segments.length)) return 'It has no accounts to look at yet.';
  if (state.interest.committees[id]) return 'A committee is sitting already.';
  if (state.interest.audited?.[id] !== undefined) return 'Its books have been gone through.';
  if (yourPart(state, id) < COMMITTEE_STAKE) return `You must hold ${Math.round(COMMITTEE_STAKE * 100)}% of the shares to ask for one.`;
  return state.cash < COMMITTEE_FEE ? 'You do not have the cash.' : null;
}

/** Call for a committee on another man's board. The caller checks askProblem. Mutates the state. */
export function askCommittee(state: RailGameState, id: string, news: RailNews[]): void {
  state.cash -= COMMITTEE_FEE;
  interestOf(state).committees[id] = { railroad: id, reports: calendarNow(state) + SITS_FOR, yours: true, dividends: 0, taken: 0 };
  news.push({ kind: 'control', railroad: id, text: `You move at a meeting of the ${shortOf(state, id)} for a committee of inquiry, and it is carried with a good deal of stamping. The accountants will want ${SITS_FOR} months.` });
}

/** Whether another man's board has something to hide. */
function cooked(state: RailGameState, id: string): boolean {
  const c = state.companies[id]!;
  return unearned(state, id, monthAt(1848, 1)) > paidInCapital(state, id) * TRIFLE || (c.cooked ?? 0) > 0 || hash(`${state.seed}|books|${id}`) < COOKED_ODDS;
}

/** The committee on your own company goes to the vote. Mutates the state. */
function vote(state: RailGameState, q: Committee, news: RailNews[]): void {
  const id = q.railroad;
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER) return;
  const sum = repaySum(q) + thousands(q.dividends * DIVIDEND_PART);
  const out = hash(`${state.seed}|committee|${id}|${q.reports}`) < ousterOdds(state, id);
  // Chancery gives judgment for the company, to be paid like any other or not at all.
  const law = (state.legal ??= { suits: [], warrants: [] });
  (law.judgments ??= []).push({ railroad: id, amount: sum, state: worldOf(state).network.cities.get(worldOf(state).network.railroads.get(id)?.segments[0]?.from ?? '')?.state ?? 'England', cause: 'the committee of inquiry', months: PAY_MONTHS });
  delete c.looted;
  if (out) {
    c.controller = BOARD;
    c.payout = 0.75;
    c.directors = 0;
    news.push({ pop: 'lost', kind: 'control', railroad: id, text: `The committee's report is read to a full meeting of the ${shortOf(state, id)}, and you are put out of the chair on a show of hands. The company has judgment against you for ${coin(sum)}.` });
  } else news.push({ pop: 'verdict', kind: 'scandal', railroad: id, text: `The committee's report is read, and there is an uproar, but the ${shortOf(state, id)} keeps you. Its solicitor does not. The company has judgment against you for ${coin(sum)}.` });
}

/** The committee you asked for reports. Mutates the state. */
function report(state: RailGameState, q: Committee, news: RailNews[]): void {
  const id = q.railroad;
  const c = state.companies[id];
  if (!c || c.controller === PLAYER) return;
  const who = controllerName(worldOf(state).scenario, c.controller);
  if (!cooked(state, id)) {
    c.price = Math.round(c.price * 1.03 * 8) / 8;
    news.push({ kind: 'control', railroad: id, text: `The committee you asked for can find nothing wrong with the ${shortOf(state, id)}. ${c.controller === BOARD ? 'Its directors look' : `${who} looks`} at you across the room for some time.` });
    return;
  }
  c.price = Math.max(2, Math.round((c.price * 0.86 * 8)) / 8);
  c.dividend = Math.round(c.dividend * 0.6 * 100) / 100;
  const had = c.controller !== BOARD;
  c.controller = BOARD;
  news.push({ pop: 'exposed', kind: 'scandal', railroad: id, text: `The committee you asked for finds that the ${shortOf(state, id)} has been paying its dividends out of capital. ${had ? `${who} is out of the chair` : 'Half the board resigns'}, and the shares have fallen. There will be places to fill at the next meeting.` });
}

/** Hudson's own companies, the month he goes. Mutates the state. */
function hudsonFalls(state: RailGameState): void {
  for (const id of HUDSON_ROADS) {
    const c = state.companies[id];
    if (!c || c.controller === PLAYER) continue;
    (interestOf(state).audited ??= {})[id] = calendarNow(state);
    c.price = Math.max(2, Math.round(c.price * 0.82 * 8) / 8);
    c.dividend = Math.round(c.dividend * 0.6 * 100) / 100;
  }
}

/** The committees' month. Mutates the state. */
export function committeesMonth(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  if (now >= HUDSON_FALLS && !g.done.includes('hudson-falls')) {
    g.done.push('hudson-falls');
    hudsonFalls(state);
  }
  for (const [id, q] of Object.entries(g.committees)) {
    if (now < q.reports) continue;
    delete g.committees[id];
    if (q.yours) {
      (g.audited ??= {})[id] = now;
      report(state, q, news);
    } else vote(state, q, news);
  }
  if (now === COMMITTEES_FROM || (now > COMMITTEES_FROM && now <= COMMITTEES_TO && state.month === 2)) audit(state, news);
}
