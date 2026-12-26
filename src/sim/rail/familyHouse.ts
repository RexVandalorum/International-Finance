import { PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { isJapan } from './era';
import { coin } from './money';
import { priced } from './prices';
import { fileApart } from './worthBook';
import { markPrice, worldOf, type RailGameState, type RailNews } from './railGame';

// The house. The Mitsui put their bank, their mines and their trading company
// under a partnership of the eleven families in 1909, and sat on top of it.
// Mitsubishi, Sumitomo and Yasuda did the same, and every rich man after them.
// The head company holds the shares, and the family holds the head company, so
// a part of it can be sold to strangers without any of them having a word to
// say about a single one of the companies below.
//
// Yours takes in the railroad shares you hold. It may sell a little less than
// half of itself to the public, and borrow on the rest. What the strangers have
// in it goes up and down as the shares under it do, whatever you buy or sell
// afterward, and draws its part of every dividend. The bank asks for money back
// when the shares fall. Roads under one roof buy their coal and copper together.

export interface House {
  since: number;
  /** What the strangers' part of it is worth. */
  claim: number;
  /** The shares under it when the month closed, and their prices before any split, to carry the claim along. */
  marks: Record<string, { n: number; p: number }>;
  debt: number;
  /** Paid to the strangers and to the bank so far. */
  paid: number;
}

/** Its line in the cash book, and the line the month in Japan is booked under. */
export const HOUSE_LINE = 'Your family house';
const MONTH_LINE = 'Mergers and foreclosures';
/** The Mitsui signed theirs in October 1909. */
export const HOUSE_FROM = monthAt(1909, 10);
export const HOUSE_COST = 12_000;
/** What there must be to put into it. */
const HOUSE_ROADS = 2;
const HOUSE_LEAST = 400_000;
/** What is sold at a time and in all, what the public gives for it, and what it wants to be bought out. */
export const TRANCHE = 0.1;
export const SOLD_MOST = 0.45;
export const ISSUE_AT = 0.88;
export const REDEEM_AT = 1.05;
/** What the bank lends on your part of the shares, at what rate, and where it begins to ask for it back. */
export const LENDS = 0.4;
export const HOUSE_RATE = 0.065;
export const ASKS = 0.6;
const ASKED = 0.1;
/** Saved by buying together, on the running costs of each road under it. */
export const HOUSE_SAVES = 0.03;

export const houseOf = (state: Pick<RailGameState, 'japan'>): House | undefined => state.japan?.house;

/** The railroad shares you hold, at the market. */
export const houseShares = (state: RailGameState): number => Object.entries(state.holdings).reduce((s, [id, n]) => s + n * (state.companies[id] ? markPrice(state.companies[id]!) : 0), 0);
const roads = (state: RailGameState) => Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER);

/** What the strangers and the bank have in what you hold. */
export const houseOwes = (state: Pick<RailGameState, 'japan'>): number => (houseOf(state)?.claim ?? 0) + (houseOf(state)?.debt ?? 0);
/** The part of the house that is in strangers' hands. */
export function soldPart(state: RailGameState): number {
  const h = houseOf(state);
  return h && h.claim > 0 ? Math.min(1, h.claim / Math.max(1, houseShares(state))) : 0;
}
/** What more the bank would lend. */
export function houseRoom(state: RailGameState): number {
  const h = houseOf(state);
  return h && state.creditCrunch <= 0 ? Math.max(0, Math.floor((Math.max(0, houseShares(state) - h.claim) * LENDS - h.debt) / 1000) * 1000) : 0;
}
export const trancheBrings = (state: RailGameState): number => Math.round(houseShares(state) * TRANCHE * ISSUE_AT);
const trancheBack = (state: RailGameState): number => Math.min(houseOf(state)?.claim ?? 0, Math.max(10_000, houseShares(state) * TRANCHE));
export const trancheCosts = (state: RailGameState): number => Math.round(trancheBack(state) * REDEEM_AT);

/** Whether a road of yours is under it, with another beside it. */
export const underHouse = (state: RailGameState, id: string): boolean => !!houseOf(state) && state.companies[id]?.controller === PLAYER && roads(state).length >= HOUSE_ROADS;
export const houseSaving = (state: RailGameState, id: string): number => (underHouse(state, id) ? 1 - HOUSE_SAVES : 1);

export type HouseMove = 'found' | 'sell' | 'redeem' | 'borrow' | 'repay';
export const HOUSE_MOVES: readonly HouseMove[] = ['found', 'sell', 'redeem', 'borrow', 'repay'];

export function houseProblem(state: RailGameState, move: HouseMove): string | null {
  if (!isJapan(state.scenarioId)) return 'There is nothing of the kind here.';
  if (state.finished) return 'The game is over.';
  const h = houseOf(state);
  if (move === 'found') {
    if (h) return 'You have one.';
    if (calendarNow(state) < HOUSE_FROM) return 'Nobody has thought of it yet. The Mitsui are asking a lawyer in Hamburg.';
    if (roads(state).length < HOUSE_ROADS) return 'A house wants two companies under it. Run two railroads.';
    if (houseShares(state) < priced(state, HOUSE_LEAST)) return `Have ${coin(priced(state, HOUSE_LEAST))} of railroad shares to put into it.`;
    return state.cash < priced(state, HOUSE_COST) ? `Takes ${coin(priced(state, HOUSE_COST))}.` : null;
  }
  if (!h) return 'You have no house.';
  if (move === 'sell') {
    if (soldPart(state) + TRANCHE > SOLD_MOST) return 'Any more and it would be somebody else\'s house.';
    if (state.creditCrunch > 0) return 'Nobody is buying anything this month.';
    return houseShares(state) <= 0 ? 'There is nothing in it.' : null;
  }
  if (move === 'redeem') return h.claim <= 0 ? 'No stranger has any of it.' : state.cash < trancheCosts(state) ? `Takes ${coin(trancheCosts(state))}.` : null;
  if (move === 'borrow') return state.creditCrunch > 0 ? 'The bank is lending nothing.' : houseRoom(state) < 1000 ? 'The bank has lent all that it will.' : null;
  return h.debt <= 0 ? 'The house owes nothing.' : state.cash < Math.min(h.debt, 1000) ? 'You do not have the cash.' : null;
}

/** The caller checks houseProblem. Mutates the state. */
export function moveHouse(state: RailGameState, move: HouseMove, news: RailNews[]): void {
  const say = (text: string) => news.push({ kind: 'finance', text });
  if (move === 'found') {
    state.cash -= priced(state, HOUSE_COST);
    state.japan!.house = { since: calendarNow(state), claim: 0, marks: {}, debt: 0, paid: 0 };
    mark(state);
    if (state.personal) state.personal.base = Math.min(100, (state.personal.base ?? 0) + 2);
    say(`Your railroad shares are put into a house of your own, with a seal, a head clerk and a set of family rules in eleven articles. The first article says that nobody may sell. It is the most respectable thing you have ever owned.`);
    return;
  }
  const h = houseOf(state)!;
  if (move === 'sell') {
    const got = trancheBrings(state);
    state.cash += got;
    h.claim += Math.round(houseShares(state) * TRANCHE);
    say(`The public takes ${Math.round(TRANCHE * 100)}% of your house for ${coin(got)}. They may come to one meeting a year, and there will be tea.`);
  } else if (move === 'redeem') {
    const cost = trancheCosts(state);
    state.cash -= cost;
    h.claim = Math.max(0, Math.round(h.claim - trancheBack(state)));
    say(h.claim > 0 ? `You buy back some of your house for ${coin(cost)}.` : `You buy back the last of your house for ${coin(cost)}. There will be no tea.`);
  } else if (move === 'borrow') {
    const sum = houseRoom(state);
    h.debt += sum;
    state.cash += sum;
    say(`Your house borrows ${coin(sum)} on its shares, at ${HOUSE_RATE * 100}%.`);
  } else {
    const sum = Math.round(Math.min(h.debt, Math.max(0, state.cash)));
    h.debt -= sum;
    state.cash -= sum;
    say(h.debt > 0 ? `Your house pays off ${coin(sum)} of what it owes.` : 'Your house owes nobody anything.');
  }
}

/** A share as it would stand if it had never been split. */
const whole = (state: RailGameState, id: string) => markPrice(state.companies[id]!) * (state.companies[id]!.split ?? 1);
function mark(state: RailGameState): void {
  const h = houseOf(state)!;
  h.marks = Object.fromEntries(Object.entries(state.holdings).filter(([id, n]) => n > 0 && state.companies[id]).map(([id, n]) => [id, { n: n / (state.companies[id]!.split ?? 1), p: whole(state, id) }]));
}
/** The claim goes the way of the shares that were under the house a month ago. */
function carry(state: RailGameState, h: House): void {
  let [then, now] = [0, 0];
  for (const [id, { n, p }] of Object.entries(h.marks)) {
    if (!state.companies[id]) continue;
    then += n * p;
    now += n * whole(state, id);
  }
  if (h.claim > 0 && then > 0) h.claim = Math.round(h.claim * (now / then));
  mark(state);
}

/** Interest by the month, the strangers' part of the dividends by the half, and the bank when the shares have fallen. Mutates the state. */
export function houseMonth(state: RailGameState, news: RailNews[]): void {
  const h = houseOf(state);
  if (!h || state.finished) return;
  const had = state.cash;
  carry(state, h);
  if (h.debt > 0) {
    const due = Math.round((h.debt * HOUSE_RATE) / 12);
    state.cash -= due;
    h.paid += due;
  }
  if (h.claim > 0 && (state.month === 6 || state.month === 12)) {
    const half = state.month === 6 ? 1 : 2;
    const got = Object.entries(state.holdings).reduce((s, [id, n]) => {
      const a = state.companies[id]?.accounts.at(-1);
      return s + (a && a.year === state.year && a.half === half ? a.dividend * n : 0);
    }, 0);
    const theirs = Math.round(got * soldPart(state));
    if (theirs > 0) {
      state.cash -= theirs;
      h.paid += theirs;
      news.push({ kind: 'dividend', text: `The strangers in your house have their part of the half year's dividends, ${coin(theirs)}.` });
    }
  }
  const base = Math.max(0, houseShares(state) - h.claim);
  if (h.debt > 0 && h.debt > base * ASKS) {
    const want = Math.round(Math.max(1000, Math.min(h.debt, Math.max(h.debt * ASKED, h.debt - base * ASKS))));
    const pay = Math.min(want, Math.round(Math.max(0, state.cash)));
    state.cash -= pay;
    h.debt -= pay;
    news.push({ kind: 'finance', text: `The shares under your house have fallen, and the bank has asked for ${coin(want)} back. ${pay < want ? `It has had ${coin(pay)}, and will be asking again.` : 'It has had it.'}` });
  }
  fileApart(state, HOUSE_LINE, state.cash - had, MONTH_LINE);
}

/** What a house of yours has brought in and keeps, for the goals. */
export const houseRoads = (state: RailGameState): string[] => (houseOf(state) ? roads(state).map((id) => worldOf(state).network.railroads.get(id)?.short ?? id) : []);
