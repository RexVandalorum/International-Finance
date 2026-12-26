import { baronActive } from './rivals';
import { BOARD, PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { exchangeOf, instrument } from './exchange';
import { interestOf } from './interest';
import { sellAssets } from './legal';
import { personalLoan } from './loans';
import { marginLoan, pledged } from './margin';
import { coin } from './money';
import { bondRoom, floatingDebt, putInReceiver, worldOf, type RailGameState, type RailNews } from './railGame';
import { fileApart } from './worthBook';

// The finance companies, 1863 to 1866. A dozen of them were got up in the
// City on the French pattern to do what no banker would, which was to lend on
// railway shares nobody wanted and buy the paper of companies that had
// already borrowed all the law allowed. That paper was Lloyd's bonds, a
// lawyer's invention. A company may not borrow past its powers, but it may
// admit under seal that it owes its contractor for work done, and he may sell
// the admission. All of it was good while everybody lent. On May 10, 1866
// Overend, Gurney and Company stopped payment, and all of it fell due.

export interface FinanceBooks {
  /** What each road has out in Lloyd's bonds. */
  lloyds?: Record<string, number>;
  /** What a finance company has lent you on your shares. */
  advance?: number;
  /** The last month to pay it back in, once it is called. */
  advanceDue?: number;
  /** Calls you have paid on the shares of finance companies that failed. */
  callsPaid?: number;
}

const on = (state: RailGameState): boolean => isInterest(state.scenarioId) && historyOn(state);

/** The finance companies open their doors, and the day they shut them. */
export const HOUSES_FROM = monthAt(1863, 5);
/** Overend, Gurney and Company stops payment. */
export const OVEREND = monthAt(1866, 5);
/** Mr. Lloyd's opinion goes round the boardrooms. */
export const LLOYDS_FROM = monthAt(1860, 6);

export const housesOpen = (state: RailGameState): boolean => on(state) && calendarNow(state) >= HOUSES_FROM && calendarNow(state) < OVEREND;
export const lloydsOpen = (state: RailGameState): boolean => on(state) && calendarNow(state) >= LLOYDS_FROM && calendarNow(state) < OVEREND;

// Lloyd's bonds.

export const LLOYDS_RATE = 0.06;
/** What they fetch, before the finance companies and with them. */
const LLOYDS_PRICE = 0.8;
const LLOYDS_PRICE_HOUSES = 0.88;
/** The least they are cut into. */
export const LLOYDS_STEP = 5_000;
/** The part of the work in hand that the engineer will certify. */
const CERTIFIED = 0.75;
/** After the crash the holders want a part of the whole every month. */
const LLOYDS_MONTHS = 5;
/** Give the holders debentures instead, and they want this much more of them, at this rate. */
export const FUNDED = 1.1;
export const FUNDED_RATE = 0.065;

export const lloydsOut = (state: Pick<RailGameState, 'interest'>, id: string): number => state.interest?.lloyds?.[id] ?? 0;
export const lloydsPrice = (state: RailGameState): number => (housesOpen(state) ? LLOYDS_PRICE_HOUSES : LLOYDS_PRICE);

/** What more a road could put out against the work in hand. */
export function lloydsRoom(state: RailGameState, id: string): number {
  const work = state.projects.filter((p) => p.railroad === id && p.stage === 'building').reduce((t, p) => t + p.cost, 0);
  return Math.max(0, Math.floor((work * CERTIFIED - lloydsOut(state, id)) / LLOYDS_STEP) * LLOYDS_STEP);
}

export function lloydsProblem(state: RailGameState, id: string, amount: number): string | null {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER || state.finished) return 'You do not run the company.';
  if (!lloydsOpen(state)) return calendarNow(state) >= OVEREND ? 'Nobody will touch them now.' : 'Nobody has thought of them yet.';
  if (c.receivership > 0) return 'The road is with a receiver.';
  const room = lloydsRoom(state, id);
  if (room <= 0) return 'They acknowledge work done, and the road has none in hand to certify.';
  if (!(amount >= LLOYDS_STEP)) return `They come in sums of ${coin(LLOYDS_STEP)}.`;
  return amount > room ? `The engineer will certify ${coin(room)} more.` : null;
}

/** Seal so much in Lloyd's bonds and sell them. The caller checks lloydsProblem. Mutates the state. */
export function sellLloyds(state: RailGameState, id: string, amount: number, news: RailNews[]): void {
  const books = (interestOf(state).lloyds ??= {});
  const got = Math.round(amount * lloydsPrice(state));
  books[id] = (books[id] ?? 0) + amount;
  state.companies[id]!.treasury += got;
  news.push({ kind: 'finance', railroad: id, text: `The ${short(state, id)} admits under its seal that it owes ${coin(amount)} for work done, and the admission is sold in Lombard Street for ${coin(got)}. It is not a loan. Mr. Lloyd has given his opinion that it is not a loan.` });
}

export function fundLloydsProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  const out = lloydsOut(state, id);
  if (!c || c.controller !== PLAYER || state.finished) return 'You do not run the company.';
  if (out <= 0) return 'The road has none out.';
  return bondRoom(c) < out * FUNDED ? 'The charter does not allow so much in debentures.' : null;
}

/** The holders take debentures for what they are owed. Mutates the state. */
export function fundLloyds(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const face = Math.round((lloydsOut(state, id) * FUNDED) / 1000) * 1000;
  c.bonds += face;
  c.bondInterest += face * FUNDED_RATE;
  delete interestOf(state).lloyds![id];
  news.push({ kind: 'finance', railroad: id, text: `The holders of the ${short(state, id)}'s Lloyd's bonds take ${coin(face)} of its debentures instead, and it can breathe.` });
}

/** Pay some off out of the treasury. Mutates the state. */
export function redeemLloyds(state: RailGameState, id: string, amount: number): void {
  const books = interestOf(state).lloyds!;
  const n = Math.min(amount, books[id] ?? 0);
  state.companies[id]!.treasury -= n;
  books[id] = books[id]! - n;
  if (books[id]! < 1) delete books[id];
}

export function redeemLloydsProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER || state.finished) return 'You do not run the company.';
  if (lloydsOut(state, id) <= 0) return 'The road has none out.';
  return c.treasury < lloydsOut(state, id) ? 'The treasury does not hold so much.' : null;
}

function lloydsMonth(state: RailGameState, news: RailNews[]): void {
  const books = state.interest?.lloyds;
  if (!books) return;
  const now = calendarNow(state);
  for (const id of Object.keys(books)) {
    // A company that is joined to another brings its debts.
    const by = state.merged?.[id];
    if (!state.companies[id] && by && state.companies[by]) {
      books[by] = (books[by] ?? 0) + books[id]!;
      delete books[id];
      continue;
    }
    const c = state.companies[id];
    if (!c || c.receivership > 0) {
      // Under the court's scheme they are funded with the rest.
      if (c) {
        c.bonds += books[id]!;
        c.bondInterest += books[id]! * 0.04;
      }
      delete books[id];
      continue;
    }
    c.treasury -= (books[id]! * LLOYDS_RATE) / 12;
    if (now <= OVEREND) continue;
    // What is owed is asked for in equal parts until it is gone.
    const left = Math.max(1, OVEREND + LLOYDS_MONTHS + 1 - now);
    redeemLloyds(state, id, Math.ceil(books[id]! / left));
    if (c.controller === PLAYER && now === OVEREND + 1) {
      news.push({
        pop: 'lloyds', kind: 'finance', railroad: id,
        text: `The finance companies that held the ${short(state, id)}'s Lloyd's bonds are being wound up, and their liquidators want the money. The first fifth has been paid. ${floatingDebt(c) > 0 ? 'The treasury did not have it, and it is owed to the bank.' : `There is ${coin(lloydsOut(state, id))} to come by October.`}`,
      });
    }
  }
}

// Advances on shares.

/** The part of your shares' worth a finance company lends, counting in what your broker and your banker have lent already. */
export const ADVANCE_PART = 0.75;
export const ADVANCE_RATE = 0.1;
export const ADVANCE_STEP = 5_000;
/** Shares may fall until the debts on them are this part of their worth. */
const ADVANCE_CALL = 0.88;
/** Months you have to find it, once the doors are shut. */
const ADVANCE_GRACE = 2;

export const advanceOut = (state: Pick<RailGameState, 'interest'>): number => state.interest?.advance ?? 0;

/** What the finance companies will count: your shares, and those your construction company was paid in. No banker looks at the second. */
export function advanceSecurity(state: RailGameState): number {
  const own = Object.entries(state.shell?.stock ?? {}).reduce((t, [id, n]) => t + n * (state.companies[id]?.price ?? 0), 0);
  return Math.max(0, pledged(state) - marginLoan(state)) + own;
}

export function advanceRoom(state: RailGameState): number {
  return Math.max(0, Math.floor((advanceSecurity(state) * ADVANCE_PART - personalLoan(state) - advanceOut(state)) / ADVANCE_STEP) * ADVANCE_STEP);
}

export function advanceProblem(state: RailGameState, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!housesOpen(state)) return calendarNow(state) >= OVEREND ? 'They have all stopped payment.' : 'There are no finance companies yet.';
  if (!(amount >= ADVANCE_STEP)) return `They lend no less than ${coin(ADVANCE_STEP)}.`;
  return amount > advanceRoom(state) ? 'They will lend no more on what you hold.' : null;
}

export function takeAdvance(state: RailGameState, amount: number): void {
  const g = interestOf(state);
  g.advance = (g.advance ?? 0) + amount;
  state.cash += amount;
}

/** Pay so much of it back, or as much as there is cash for. Returns what was paid. */
export function repayAdvance(state: RailGameState, amount: number): number {
  const g = interestOf(state);
  const n = Math.max(0, Math.min(amount, state.cash, g.advance ?? 0));
  state.cash -= n;
  g.advance = (g.advance ?? 0) - n;
  if (g.advance < 1) {
    delete g.advance;
    delete g.advanceDue;
  }
  return n;
}

/** Sell what must be sold to pay so much of it. What cannot be found stands against you at your banker's. Mutates the state. */
function sellUp(state: RailGameState, sum: number): string[] {
  // Your construction company's shares are in their strongroom, and go first.
  const sold: string[] = [];
  const s = state.shell;
  for (const id of Object.keys(s?.stock ?? {})) {
    const c = state.companies[id];
    if (state.cash >= sum || !c) continue;
    const n = Math.min(s!.stock![id]!, Math.ceil((sum - state.cash) / Math.max(1, c.price * 0.7)));
    state.cash += Math.round(n * c.price * 0.7);
    c.price = Math.max(1, Math.round(c.price * (1 - Math.min(0.25, n / c.shares)) * 8) / 8);
    s!.stock![id]! -= n;
    if (s!.stock![id]! <= 0) delete s!.stock![id];
    sold.push(`your company's ${short(state, id)} shares`);
  }
  for (let guard = 0; guard < 6 && state.cash < sum; guard++) {
    const got = sellAssets(state, sum);
    if (!got.length) break;
    for (const x of got) if (!sold.includes(x)) sold.push(x);
  }
  return sold;
}

function advanceMonth(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  if (!g.advance) return;
  const now = calendarNow(state);
  const interest = (g.advance * ADVANCE_RATE) / 12;
  if (state.cash >= interest) {
    state.cash -= interest;
    fileApart(state, 'Interest to your banker', -interest);
  }
  else g.advance += interest;
  if (now >= OVEREND && g.advanceDue === undefined) {
    g.advanceDue = now + ADVANCE_GRACE;
    news.push({ pop: 'advance', kind: 'finance', text: `The finance company that lent you ${coin(g.advance)} on your shares has stopped payment. The liquidator is an accountant with a cold, and wants it back in ${ADVANCE_GRACE} months. If he does not have it he will sell the shares for whatever they bring.` });
    return;
  }
  if (g.advanceDue !== undefined) {
    if (now < g.advanceDue) return;
    const owed = g.advance;
    const sold = state.cash < owed ? sellUp(state, owed) : [];
    fileApart(state, 'An advance on your shares', -repayAdvance(state, owed));
    const rest = g.advance ?? 0;
    if (rest > 0) {
      state.personalLoan = personalLoan(state) + rest;
      delete g.advance;
      delete g.advanceDue;
    }
    news.push({ kind: 'finance', text: sold.length ? `The liquidator sells ${sold.join(', ')} to pay what you owe the finance company.${rest > 0 ? ` It is not enough, and ${coin(rest)} still stands against you.` : ''}` : `You pay the liquidator the ${coin(owed)}.` });
    return;
  }
  const debts = g.advance + personalLoan(state);
  const worth = advanceSecurity(state);
  if (debts <= worth * ADVANCE_CALL + 1) return;
  const call = Math.min(g.advance, Math.ceil(debts - worth * ADVANCE_PART));
  const sold = state.cash < call ? sellUp(state, call) : [];
  fileApart(state, 'An advance on your shares', -repayAdvance(state, call));
  news.push({ kind: 'finance', text: `Your shares have fallen, and the finance company asks for ${coin(call)} of its advance.${sold.length ? ` You do not have it, and it sells ${sold.join(', ')}.` : ' You pay it.'}` });
}

// The shares of the finance companies themselves had a small part paid and a
// great part owing. When one failed its holders were called on for the rest.

/** What the liquidators called for on each share, and when. Set down from memory. */
const FAILED_CALLS: readonly (readonly [id: string, year: number, month: number, each: number])[] = [
  ['overend-gurney', 1866, 8, 10], ['overend-gurney', 1866, 12, 15],
  ['imperial-mercantile', 1866, 7, 5], ['imperial-mercantile', 1866, 11, 5],
  ['joint-stock-discount', 1866, 8, 5],
];

/** What a share of it could still be called on for, for the note on the Exchange. */
export function callsToCome(state: RailGameState, id: string): number {
  if (!on(state)) return 0;
  return FAILED_CALLS.filter((c) => c[0] === id && monthAt(c[1], c[2]) >= calendarNow(state)).reduce((t, c) => t + c[3], 0);
}

function failedCalls(state: RailGameState, news: RailNews[]): void {
  const now = calendarNow(state);
  for (const [id, year, month, each] of FAILED_CALLS) {
    if (monthAt(year, month) !== now) continue;
    const i = instrument(id);
    const lots = exchangeOf(state).held[id] ?? 0;
    if (!i || lots <= 0) continue;
    const sum = Math.round(lots * i.lot * each);
    if (state.cash < sum) sellAssets(state, sum);
    const paid = Math.min(sum, Math.max(0, state.cash));
    state.cash -= paid;
    if (paid < sum) state.personalLoan = personalLoan(state) + sum - paid;
    const g = interestOf(state);
    g.callsPaid = (g.callsPaid ?? 0) + sum;
    news.push({ kind: 'finance', text: `The liquidators of ${i.name} call ${coin(each)} on every share, for the part that was never paid up. On your ${(lots * i.lot).toLocaleString('en-US')} it comes to ${coin(sum)}. A limited company limits what you can lose, and this is the limit.` });
  }
}

const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

/** Roads that history put into Chancery, and what they owed in paper nobody had voted for. */
const CHANCERY: readonly { id: string; at: number; owed: number; text: string }[] = [
  {
    id: 'london-chatham', at: monthAt(1866, 7), owed: 1_400_000,
    text: 'The London, Chatham and Dover cannot pay the half year\'s interest on its debentures, and it turns out that there are more of the debentures than there should be. Peto and Betts were paid in its shares, lent it money on them, and took them back as security. A committee of the shareholders says that it cannot follow the accounts, and that it does not believe it was intended to.',
  },
];

function chancery(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  for (const x of CHANCERY) {
    const key = `chancery-${x.id}`;
    const c = state.companies[x.id];
    if (g.done.includes(key) || calendarNow(state) < x.at) continue;
    g.done.push(key);
    // A road you have, or have had put in order, answers for its own debts.
    if (!c || c.controller === PLAYER || c.receivership > 0) continue;
    const was = c.controller;
    c.treasury = Math.min(c.treasury, 0) - x.owed;
    news.push({ kind: 'scandal', railroad: x.id, text: x.text });
    putInReceiver(state, x.id, news);
    if (was === 'forbes') g.done.push('forbes-receiver');
  }
  // The court had made the manager its receiver, since nobody else could find anything, and he never left.
  const c = state.companies['london-chatham'];
  if (g.done.includes('forbes-receiver') && !g.done.includes('forbes-stays') && c?.receivership === 0) {
    g.done.push('forbes-stays');
    if (c.controller !== BOARD || !worldOf(state).scenario.barons.some((b) => b.id === 'forbes' && baronActive(state, b))) return;
    c.controller = 'forbes';
    news.push({ kind: 'finance', railroad: 'london-chatham', text: 'The Chatham is out of Chancery. The receiver was Mr. Forbes, who was the manager before, and he is the manager again.' });
  }
}

/** The month with the finance companies. Mutates the state. */
export function financeMonth(state: RailGameState, news: RailNews[]): void {
  if (!isInterest(state.scenarioId)) return;
  if (on(state)) {
    failedCalls(state, news);
    chancery(state, news);
  }
  lloydsMonth(state, news);
  advanceMonth(state, news);
}
