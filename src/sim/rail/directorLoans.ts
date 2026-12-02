import type { BondIssue } from './banks';
import { lendingEarned } from './lending';
import { cur } from './money';
import { canManage, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// A director's loan: money out of your own pocket into a road you run, when
// the banking houses want too much for it or will not take it at all. The road
// owes it as it owes any bond, on its books at a fair rate, with no commission
// taken; the interest comes to you each month and the principal when it falls
// due, out of the road's treasury. A road with a receiver pays you nothing
// until it is reorganised, and a foreclosure cuts your note with the rest.

/** The bank id a director's loan goes by in a road's ledger. */
export const DIRECTOR = 'director';
export const DIRECTOR_NAME = 'You, as director';
/** Years until the principal falls due. */
export const DIRECTOR_TERM = 5;
/** The steps the amount moves by. */
export const DIRECTOR_STEPS = [10_000, 25_000, 50_000, 100_000];
/** The least you may lend. */
export const DIRECTOR_MIN = 10_000;

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;

export const isDirectorLoan = (issue: Pick<BondIssue, 'bank'>) => issue.bank === DIRECTOR;

/**
 * The rate the road pays you: what its bonds cost it on the average, rounded
 * to the quarter, and no less than 5% nor more than 9%. A board lending to
 * its own road at a usurer's rate would be in court by Monday.
 */
export function directorRate(c: Pick<CompanyState, 'bonds' | 'bondInterest'>): number {
  const avg = c.bonds > 0 ? c.bondInterest / c.bonds : 0.06;
  return Math.min(0.09, Math.max(0.05, Math.round(avg * 400) / 400));
}

/** Why you cannot lend this road this sum, or null. */
export function directorLoanProblem(state: RailGameState, railroad: string, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!canManage(state, railroad)) return 'You lend only to a road you run.';
  if (!Number.isFinite(amount) || amount < DIRECTOR_MIN) return `Lend at least ${money(DIRECTOR_MIN)}.`;
  if (amount > state.cash) return `You have ${money(Math.max(0, state.cash))} in hand.`;
  return null;
}

/** Lend the road the sum. Mutates the state; the caller checks directorLoanProblem first. */
export function lendToRoad(state: RailGameState, railroad: string, amount: number, news: RailNews[]): void {
  const c = state.companies[railroad]!;
  const rate = directorRate(c);
  state.cash -= amount;
  c.treasury += amount;
  c.bonds += amount;
  c.bondInterest += amount * rate;
  (c.issues ??= []).push({ bank: DIRECTOR, lender: DIRECTOR_NAME, amount, rate, year: state.year + DIRECTOR_TERM, month: state.month, sinking: 0 });
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'finance', railroad, text: `You lend the ${short} ${money(amount)} out of your own pocket at ${(rate * 100).toFixed(2).replace(/0$/, '')}%, due in ${DIRECTOR_TERM} years.` });
}

/** What the roads owe you on directors' loans. */
export function directorLoansOwed(state: Pick<RailGameState, 'companies'>, railroad?: string): number {
  let s = 0;
  for (const [id, c] of Object.entries(state.companies)) {
    if (railroad && id !== railroad) continue;
    for (const i of c.issues ?? []) if (isDirectorLoan(i)) s += i.amount;
  }
  return s;
}

/** What a year of interest on them brings you, leaving out roads with a receiver. */
export function directorLoansIncome(state: Pick<RailGameState, 'companies'>): number {
  let s = 0;
  for (const c of Object.values(state.companies)) {
    if (c.receivership > 0) continue;
    for (const i of c.issues ?? []) if (isDirectorLoan(i)) s += i.amount * i.rate;
  }
  return s;
}

/**
 * A month of directors' loans: the interest comes to you, and a loan falling due
 * is paid you out of the treasury. Runs before the bond ledger's own month, which
 * takes the principal off the road's books. Mutates the state.
 */
export function directorLoansMonth(state: RailGameState, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    for (const issue of c.issues ?? []) {
      if (!isDirectorLoan(issue) || issue.amount <= 0 || c.receivership > 0) continue;
      const interest = (issue.amount * issue.rate) / 12;
      state.cash += interest;
      state.lendingEarned = lendingEarned(state) + interest;
      if (state.year !== issue.year || state.month !== issue.month) continue;
      const due = Math.min(issue.amount, c.bonds);
      state.cash += due;
      const short = worldOf(state).network.railroads.get(id)?.short ?? id;
      news.push({ kind: 'finance', railroad: id, text: `The ${short} repays your loan of ${money(due)} out of its treasury.` });
    }
  }
}

/** What you are paid when the road calls in this much of an issue early, at the premium: nothing unless the issue is yours. */
export function directorRepaid(c: Pick<CompanyState, 'issues'>, index: number, amount: number, premium: number): number {
  const issue = index >= 0 ? c.issues?.[index] : undefined;
  return issue && isDirectorLoan(issue) ? Math.min(amount, issue.amount) * (1 + premium) : 0;
}
