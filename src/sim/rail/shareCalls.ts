import { PLAYER } from './control';
import { calendarNow, calendarOf, historyOn, monthAt, onPaper } from './datedHistory';
import { isInterest } from './era';
import { interestOf } from './interest';
import { coin } from './money';
import { unopened } from './prospects';
import { PAR, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';

// Shares that are not paid up. A man who signed for a hundred-pound share in
// 1845 paid ten pounds down and owes the rest whenever the directors call for
// it. So such a share is cheap to buy, and is bought with its debts. The
// boards call every quarter while they build. A holder who does not pay loses
// the shares and all he has put into them, and the company cancels them. In
// 1848 a quarter of the money called does not come.

/** The holders of a call you have still to answer. */
export interface ShareCall {
  railroad: string;
  /** Asked for on each share. */
  each: number;
  /** Shares of yours it was made on. */
  shares: number;
  /** The last month to pay in, on the scenario's calendar. */
  until: number;
}

export interface CallBooks {
  due: ShareCall[];
  /** The month each road last made a call. */
  called: Record<string, number>;
}

/** What the holders of a road with no trains yet had paid by January 1848, as part of the whole. */
const PAID: Record<string, number> = {
  'chester-holyhead': 0.8, 'shrewsbury-birmingham': 0.5, 'shrewsbury-hereford': 0.1, 'north-staffordshire': 0.6, blackburn: 0.75, furness: 0.8, 'leeds-thirsk': 0.6, 'south-yorkshire': 0.2,
  'great-northern': 0.4, cornwall: 0.15, 'west-cornwall': 0.4, 'south-wales': 0.45, 'oxford-worcester': 0.7, 'newport-hereford': 0.1, 'glasgow-dumfries': 0.5, 'scottish-central': 0.85, 'scottish-midland': 0.75,
  'great-north-scotland': 0.08, 'north-western-little': 0.45,
};
/** Their shares were taken up in the boom, and have come down with everything else. */
const MANIA_MARKET = 1.08;

/** The least a call asks on a share, and the most. */
export const CALL_LEAST = 2;
export const CALL_MOST = 10;
/** Boards call every third month. */
const QUARTER = 3;
/** A board begins to call this long before its first trains, and means to be paid in full this long after them. */
const CALLS_BEFORE = 24;
const CALLS_AFTER = 30;
/** Of the shares whose holders do not pay a call, the part given up for good. */
const GIVEN_UP = 0.15;

/** The part of a call that does not come in, by the year: a quarter in 1848, and next to nothing once money is easy. */
export function arrears(state: RailGameState): number {
  const y = calendarNow(state) / 12;
  return y >= 1852 ? 0.05 : Math.max(0.05, 0.25 - ((y - 1848) * 0.2) / 4);
}

/** What is still to pay on each share of a road. */
export function unpaidEach(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c && c.shares > 0 ? (state.interest?.subscribed[id] ?? 0) / c.shares : 0;
}

/** What has been paid on each share, against its face. */
export const paidEach = (state: RailGameState, id: string): number => Math.max(0, PAR - unpaidEach(state, id));

/** Every company with no track yet has its subscribers. Mutates the state. */
export function seedCalls(state: RailGameState): void {
  for (const rr of worldOf(state).scenario.railroads) {
    const c = state.companies[rr.id];
    if (!c || rr.segments.length) continue;
    onPaper(state, rr.id, rr.stock, PAID[rr.id] ?? 0.2);
    c.floated = MANIA_MARKET;
  }
}

/** The months a board has to collect the rest in, or null while there is no hurry. */
function monthsToCollect(state: RailGameState, id: string): number | null {
  const now = calendarNow(state);
  const dates = (calendarOf(state.scenarioId)?.openings ?? []).filter((o) => o[0] === id).map((o) => monthAt(o[4], o[5]));
  if (!dates.length || !historyOn(state)) return 24;
  const first = Math.min(...dates);
  if (now < first - CALLS_BEFORE) return null;
  const last = Math.max(...dates.filter((d) => d <= first + CALLS_AFTER));
  return Math.max(QUARTER, last - now);
}

/** What another man's board calls for on each share this quarter. */
function boardCall(state: RailGameState, id: string): number {
  const left = unpaidEach(state, id);
  const months = monthsToCollect(state, id);
  if (months === null || left <= 0) return 0;
  return Math.min(left, Math.max(CALL_LEAST, Math.min(CALL_MOST, Math.ceil(left / Math.max(1, months / QUARTER)))));
}

/** What a road you run needs from its holders for the work in hand, on each share. */
function yourCall(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  const left = unpaidEach(state, id);
  const work = state.projects.filter((p) => p.railroad === id && p.stage === 'building' && !p.held).reduce((t, p) => t + Math.max(0, p.cost - p.spent), 0);
  const need = Math.max(0, work - c.treasury);
  if (left <= 0 || need <= 0) return 0;
  return Math.min(left, CALL_MOST, Math.max(CALL_LEAST, Math.ceil(need / c.shares / (1 - arrears(state)))));
}

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

/** A board, or you, call on the holders of a road. Mutates the state. */
function makeCall(state: RailGameState, id: string, each: number, news: RailNews[]): void {
  const g = interestOf(state);
  const c = state.companies[id]!;
  const mine = Math.min(c.shares, state.holdings[id] ?? 0);
  const others = c.shares - mine;
  const late = arrears(state);
  const got = Math.round(others * each * (1 - late));
  g.called[id] = calendarNow(state);
  g.subscribed[id] = Math.max(0, (g.subscribed[id] ?? 0) - got);
  c.treasury += got;
  // The share is worth what has been put into it, and that has gone up.
  if (unopened(c)) c.price = Math.round((c.price + each * (1 - late) * (1 - (c.doubt ?? 0))) * 8) / 8;
  if (mine > 0) {
    g.due.push({ railroad: id, each, shares: mine, until: calendarNow(state) + 1 });
    news.push({
      pop: 'call', kind: 'finance', railroad: id,
      text: `The ${shortOf(state, id)} calls ${coin(each)} a share. On your ${mine.toLocaleString('en-US')} it comes to ${coin(mine * each)}, to be paid by the end of next month.`,
    });
  }
  if (c.controller !== PLAYER) return;
  const gone = Math.round(others * late * GIVEN_UP);
  if (gone > 0) {
    c.shares -= gone;
    g.subscribed[id] = Math.max(0, g.subscribed[id]! * (1 - gone / (c.shares + gone)));
  }
  news.push({
    kind: 'building', railroad: id,
    text: `You call ${coin(each)} a share from the holders of the ${shortOf(state, id)}, and ${coin(got)} comes in. ${late > 0.08 ? `One holder in ${Math.round(1 / late)} has not paid.` : 'Nearly all of them pay.'}${gone > 0 ? ` ${gone.toLocaleString('en-US')} shares are given up to the company and canceled.` : ''}`,
  });
}

/** Your answer to a call is late or never. */
export type CallAnswer = 'pay' | 'forfeit';

export const callSum = (state: RailGameState, d: ShareCall): number => Math.round(Math.min(d.shares, state.holdings[d.railroad] ?? 0) * d.each);

export function callProblem(state: RailGameState, railroad: string, answer: CallAnswer): string | null {
  const d = state.interest?.due.find((x) => x.railroad === railroad);
  if (!d || state.finished) return 'There is no call to answer.';
  return answer === 'pay' && state.cash < callSum(state, d) ? 'You do not have the cash.' : null;
}

/** Pay a call, or let the shares go. The caller checks callProblem. Mutates the state. */
export function answerCall(state: RailGameState, railroad: string, answer: CallAnswer, news: RailNews[]): void {
  const g = interestOf(state);
  const k = g.due.findIndex((x) => x.railroad === railroad);
  const d = g.due.splice(k, 1)[0]!;
  const c = state.companies[railroad];
  const n = Math.min(d.shares, state.holdings[railroad] ?? 0);
  if (!c || n <= 0) return;
  if (answer === 'pay') {
    const sum = Math.round(n * d.each);
    state.cash -= sum;
    c.treasury += sum;
    g.subscribed[railroad] = Math.max(0, (g.subscribed[railroad] ?? 0) - sum);
    const b = state.shareBasis?.[railroad];
    if (b) b.cost += sum;
    return;
  }
  // The company keeps what has been paid and cancels the shares, and what was still owed on them goes too.
  const owed = unpaidEach(state, railroad) * n;
  recordDeal(state, { side: 'sell', id: railroad, qty: n, amount: 0 });
  const left = (state.holdings[railroad] ?? 0) - n;
  if (left > 0) state.holdings[railroad] = left;
  else delete state.holdings[railroad];
  c.shares = Math.max(1, c.shares - n);
  g.subscribed[railroad] = Math.max(0, (g.subscribed[railroad] ?? 0) - owed);
  news.push({ kind: 'finance', railroad, text: `You let the call go by. The ${shortOf(state, railroad)} takes back your ${n.toLocaleString('en-US')} shares and keeps the ${coin(Math.round(n * Math.max(0, PAR - owed / n)))} that had been paid on them.` });
}

/** The month's calls, and the answers that never came. Mutates the state. */
export function callsMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId)) return;
  const g = interestOf(state);
  const now = calendarNow(state);
  for (const d of [...g.due]) {
    if (!state.companies[d.railroad] || !state.holdings[d.railroad]) g.due = g.due.filter((x) => x !== d);
    else if (now >= d.until) answerCall(state, d.railroad, state.cash >= callSum(state, d) ? 'pay' : 'forfeit', news);
  }
  for (const id of Object.keys(g.subscribed)) {
    const c = state.companies[id];
    if (!c) {
      delete g.subscribed[id];
      continue;
    }
    if (g.subscribed[id]! < 1 || c.receivership > 0 || g.due.some((d) => d.railroad === id) || now - (g.called[id] ?? 0) < QUARTER) continue;
    const mine = c.controller === PLAYER;
    if (!mine && state.month % QUARTER !== 0) continue;
    const each = mine ? yourCall(state, id) : boardCall(state, id);
    if (each > 0) makeCall(state, id, Math.round(each * 100) / 100, news);
  }
}
