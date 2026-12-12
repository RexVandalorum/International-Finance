import { isDirectorLoan } from './directorLoans';
import { cur } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { BOND_COMMISSION_STREET, BOND_LOT, BOND_STEPS, bondFill, leanOnBonds } from './wrecking';

// Reselling a director's note. What you lent a road out of your own pocket is
// a bond like any other, and the Street will buy it from you: at the price
// the road's bonds fetch, better for a note that pays more than they do and
// worse for one that pays less, less the broker's commission. The road owes
// the buyers what it owed you, on the same terms; you hold no more of it. You
// may sell a note whether or not you still run the road.

/** The bank id a resold director's note goes by in a road's ledger. */
export const RESOLD = 'resold';
export const RESOLD_NAME = 'Holders of your old note';
/** How far a note's own rate may carry its price from the road's other bonds. */
export const NOTE_RATE_FLOOR = 0.5;
export const NOTE_RATE_CEILING = 1.25;

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;

/** A road's director's note by its index in the ledger, or undefined. */
function note(state: RailGameState, railroad: string, index: number) {
  const issue = state.companies[railroad]?.issues?.[index];
  return issue && isDirectorLoan(issue) && issue.amount > 0 ? issue : undefined;
}

/** How the note's own rate moves its price against the road's bonds: its coupon over theirs, within bounds. */
export function noteRateFactor(state: RailGameState, railroad: string, rate: number): number {
  const c = state.companies[railroad];
  const avg = c && c.bonds > 0 ? c.bondInterest / c.bonds : 0;
  if (avg <= 0) return 1;
  return Math.max(NOTE_RATE_FLOOR, Math.min(NOTE_RATE_CEILING, rate / avg));
}

/** What the Street pays for this much of the note, each hundred of face, before the commission. */
export function notePrice(state: RailGameState, railroad: string, index: number, face: number): number {
  const issue = note(state, railroad, index);
  if (!issue) return 0;
  return bondFill(state, railroad, face, 'sell') * noteRateFactor(state, railroad, issue.rate);
}

/** What you get for selling this much of the note, after the commission. */
export function noteSaleProceeds(state: RailGameState, railroad: string, index: number, face: number): number {
  return Math.round(face * notePrice(state, railroad, index, face) * (1 - BOND_COMMISSION_STREET));
}

/** The sums you may sell of a note: parcels of the Street's lot, and the whole of it. */
export function noteSaleSizes(amount: number): number[] {
  const out = BOND_STEPS.filter((f) => f < amount);
  if (amount >= BOND_LOT) out.push(amount);
  return out;
}

/** Why you cannot sell this much of the note, or null. */
export function noteSaleProblem(state: RailGameState, railroad: string, index: number, face: number): string | null {
  if (state.finished) return 'The game is over.';
  const issue = note(state, railroad, index);
  if (!issue) return 'You hold no such note.';
  if (!Number.isFinite(face) || face <= 0) return 'Sell something.';
  if (face > issue.amount + 1e-6) return 'You do not hold so much of it.';
  if (face !== issue.amount && (face < BOND_LOT || face % BOND_LOT)) return `The Street deals in parcels of ${money(BOND_LOT)}.`;
  return null;
}

/**
 * Sell this much of a director's note on the Street: the cash comes to you
 * and the road owes the buyers instead, at the same rate and to the same
 * day. Mutates the state; the caller checks noteSaleProblem first.
 */
export function sellNote(state: RailGameState, railroad: string, index: number, face: number, news: RailNews[]): void {
  const c = state.companies[railroad]!;
  const issue = c.issues![index]!;
  const price = notePrice(state, railroad, index, face);
  const got = noteSaleProceeds(state, railroad, index, face);
  state.cash += got;
  if (face >= issue.amount) {
    Object.assign(issue, { bank: RESOLD, lender: RESOLD_NAME });
  } else {
    issue.amount -= face;
    c.issues!.push({ ...issue, bank: RESOLD, lender: RESOLD_NAME, amount: face });
  }
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'finance', railroad, text: `You sell ${money(face)} of your note on the ${short} to the Street at ${Math.round(price * 100)} for ${money(got)}. The road owes the buyers now.` });
  leanOnBonds(state, railroad, -face);
}
