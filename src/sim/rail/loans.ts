import { creditProblem, loanLimitBackground, loanRateBackground, uncalledDebt } from './backgrounds';
import { pledgedToBank, signedRate } from './barings';
import { strainPremium } from './cycle';
import { sellAssets } from './legal';
import { marginLoan, pledged } from './margin';
import { possessionsValue, standingLoanLimit, standingLoanRate } from './personal';
import { railNetWorth, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { difficultyOf } from './difficulty';

// A loan on your own note. A banker lends against what you own: your shares,
// less what your broker has already lent on them, and your houses, yacht and
// pictures. He charges more to a man the papers call a scoundrel, and more
// to anyone when money is tight. If your collateral shrinks until the loan is
// too large for it, he calls the difference and sells you up to get it.

/** The share of your shares' value, net of the broker's loan, a banker will lend. */
export const LOAN_ON_SHARES = 0.5;
/** The share of your possessions' value he will lend. */
export const LOAN_ON_GOODS = 0.6;
/** The loan may run this far over the limit before he calls it. */
export const LOAN_CALL = 1.2;
export const LOAN_RATE = 0.08;
export const LOAN_STEP = 10_000;

export function personalLoan(state: RailGameState): number {
  return state.personalLoan ?? 0;
}

/** What your banker counts as security. */
export function collateral(state: RailGameState): { shares: number; goods: number } {
  return { shares: Math.max(0, pledged(state) - marginLoan(state)), goods: possessionsValue(state) };
}

/** The most he will have out to you at once. */
export function loanLimit(state: RailGameState): number {
  const c = collateral(state);
  const most = (c.shares * LOAN_ON_SHARES + c.goods * LOAN_ON_GOODS) * loanLimitBackground(state) * standingLoanLimit(state) * difficultyOf(state).credit;
  // Your name is on the Bank's paper for so much already.
  return Math.floor(Math.max(0, most - pledgedToBank(state)) / LOAN_STEP) * LOAN_STEP;
}

/** Interest a year: more costly for the notorious, when money is tight, and most costly in a crunch; cheaper for a man society receives. */
export function loanRate(state: RailGameState): number {
  return Math.max(0.03, LOAN_RATE + standingLoanRate(state) + (state.notoriety / 100) * 0.06 + (state.creditCrunch > 0 ? 0.06 : strainPremium(state)) + loanRateBackground(state) + difficultyOf(state).rate - signedRate(state));
}

/** What more you could borrow today. */
export function loanRoom(state: RailGameState): number {
  return Math.max(0, loanLimit(state) - personalLoan(state));
}

export function loanProblem(state: RailGameState, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  if (!(amount > 0)) return 'Name a sum.';
  if (state.legal?.judgments?.some((j) => j.contempt)) return 'No banker lends to a man in contempt of court.';
  const unknown = creditProblem(state, railNetWorth(state));
  if (unknown) return unknown;
  if (amount > loanRoom(state) + 0.5) return loanRoom(state) > 0 ? `Your banker will lend ${coin(loanRoom(state))} more on what you own, and no further.` : 'Your banker will lend no more on what you own.';
  return null;
}

/** Mutates the state; the caller checks loanProblem first. */
export function takeLoan(state: RailGameState, amount: number): void {
  state.personalLoan = personalLoan(state) + amount;
  state.cash += amount;
}

/** Pay the loan down from cash. Mutates the state. */
export function repayLoan(state: RailGameState, amount: number): void {
  const paid = Math.max(0, Math.min(amount, state.cash, personalLoan(state)));
  state.cash -= paid;
  state.personalLoan = personalLoan(state) - paid;
  if (state.personalLoan < 1) delete state.personalLoan;
}

/** The month's interest, and a call if the collateral no longer covers the loan. Mutates the state. */
export function loanMonth(state: RailGameState, news: RailNews[]): void {
  const loan = personalLoan(state);
  if (loan <= 0) return;
  const interest = (loan * loanRate(state)) / 12;
  if (state.cash >= interest) state.cash -= interest;
  else state.personalLoan = loan + interest;
  // A debt no banker holds is not his to call.
  const limit = loanLimit(state) + uncalledDebt(state);
  if (personalLoan(state) <= limit * LOAN_CALL + 1) return;

  const call = personalLoan(state) - limit;
  if (state.cash >= call) {
    repayLoan(state, call);
    news.push({ kind: 'finance', text: `Your banker finds your security has shrunk and calls ${coin(call)} of your loan. You pay it from cash.` });
    return;
  }
  // Selling shrinks the security too, so he keeps selling until the loan fits what is left, or nothing is left.
  const sold: string[] = [];
  for (let guard = 0; guard < 12; guard++) {
    const over = personalLoan(state) - loanLimit(state) - uncalledDebt(state);
    if (over <= 1) break;
    const got = sellAssets(state, state.cash + over);
    for (const s of got) if (!sold.includes(s)) sold.push(s);
    repayLoan(state, Math.max(0, personalLoan(state) - loanLimit(state) - uncalledDebt(state)));
    if (!got.length) break;
  }
  news.push({
    kind: 'finance',
    text: sold.length
      ? `Your banker calls your loan. You have not the cash, and he sells ${sold.join(', ')} to cover it.${personalLoan(state) > 1 ? ` ${coin(personalLoan(state))} still stands against you.` : ''}`
      : `Your banker calls your loan and finds nothing left to sell. ${coin(personalLoan(state))} still stands against you.`,
  });
}
