import type { BondIssue } from './banks';
import { lendingEarned } from './lending';
import { cur } from './money';
import { bankOffers, canManage, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// A director's loan: money out of your own pocket into a road you run. You set
// the terms: the rate, a commission kept back, and when it falls due. The road
// owes it as it owes any bond; the interest comes to you each month and the
// principal when it falls due, out of the road's treasury. A road with a
// receiver pays you nothing until it is reorganised, and a foreclosure cuts
// your note with the rest.
//
// Terms that favour you over the road are self-dealing. A rate more than two
// points more costly than a banking house would lend at, or a commission over 5%,
// gets into the papers and sours the shareholders against your board.

/** The bank id a director's loan goes by in a road's ledger. */
export const DIRECTOR = 'director';
export const DIRECTOR_NAME = 'You, as director';
/** The steps the amount moves by. */
export const DIRECTOR_STEPS = [10_000, 25_000, 50_000, 100_000];
/** The least you may lend. */
export const DIRECTOR_MIN = 10_000;
/** The highest rate you may set, a year. */
export const DIRECTOR_MAX_RATE = 0.25;
/** The largest commission you may keep back. */
export const DIRECTOR_MAX_COMMISSION = 0.1;
/** The step the rate and the commission move by. */
export const DIRECTOR_RATE_STEP = 0.0025;
export const DIRECTOR_COMMISSION_STEP = 0.005;
/** The terms you may set, in months: six months, then years. */
export const DIRECTOR_TERMS = [6, 12, 24, 36, 48, 60, 120, 180, 240, 300, 360];
export const DIRECTOR_DEFAULT_TERM = 60;
/** How far over the best bank's rate you may go before it counts as self-dealing. */
export const FAIR_RATE_MARGIN = 0.02;
/** The commission you may keep back before it counts as self-dealing. */
export const FAIR_COMMISSION = 0.05;
/** Notoriety for self-dealing, and more for each point over the line. */
export const SELF_DEALING_NOTORIETY = 2;
export const SELF_DEALING_NOTORIETY_A_POINT = 1;
/** Shareholders' loyalty lost for self-dealing, and more for each point over the line. */
export const SELF_DEALING_LOYALTY = 0.03;
export const SELF_DEALING_LOYALTY_A_POINT = 0.01;
/** The most loyalty the shareholders will hold against you. */
export const MAX_DISAFFECTION = 0.3;
/** What they forget each month. */
export const DISAFFECTION_FADE = 0.005;

export interface DirectorTerms {
  amount: number;
  /** A year. */
  rate: number;
  /** Kept back from the money lent. */
  commission: number;
  /** Months until the principal falls due. */
  months: number;
}

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const pct = (x: number) => `${(Math.round(x * 10000) / 100).toString()}%`;

export const isDirectorLoan = (issue: Pick<BondIssue, 'bank'>) => issue.bank === DIRECTOR;

/** Six months, or so many years, for a label. */
export function termWord(months: number): string {
  if (months < 12) return `${months} months`;
  const y = months / 12;
  return `${y} ${y === 1 ? 'year' : 'years'}`;
}

/** What the road's bonds cost it on the average, rounded to the quarter: the rate a fair director starts from. */
export function directorRate(c: Pick<CompanyState, 'bonds' | 'bondInterest'>): number {
  const avg = c.bonds > 0 ? c.bondInterest / c.bonds : 0.06;
  return Math.min(DIRECTOR_MAX_RATE, Math.max(0, Math.round(avg * 400) / 400));
}

/** The cheapest rate a banking house would lend the road this sum at, or null when none will. */
export function bestBankRate(state: RailGameState, railroad: string, amount: number): number | null {
  const rates = bankOffers(state, railroad, amount).flatMap((o) => (o.offer ? [o.offer.rate] : []));
  return rates.length ? Math.min(...rates) : null;
}

/** How the terms look to the shareholders and the press: the points over the line on the rate and the commission, and why. */
export function selfDealing(state: RailGameState, railroad: string, t: DirectorTerms): { points: number; reasons: string[] } {
  const reasons: string[] = [];
  let points = 0;
  const bank = bestBankRate(state, railroad, t.amount);
  if (bank !== null && t.rate > bank + FAIR_RATE_MARGIN + 1e-9) {
    points += (t.rate - bank - FAIR_RATE_MARGIN) * 100;
    reasons.push(`${pct(t.rate)} when the banks would lend at ${pct(bank)}`);
  }
  if (t.commission > FAIR_COMMISSION + 1e-9) {
    points += (t.commission - FAIR_COMMISSION) * 100;
    reasons.push(`a commission of ${pct(t.commission)}`);
  }
  return { points, reasons };
}

/** The notoriety and the shareholders' loyalty these terms would cost you. */
export function selfDealingCost(state: RailGameState, railroad: string, t: DirectorTerms): { notoriety: number; loyalty: number } {
  const { points, reasons } = selfDealing(state, railroad, t);
  if (!reasons.length) return { notoriety: 0, loyalty: 0 };
  return {
    notoriety: Math.round(SELF_DEALING_NOTORIETY + SELF_DEALING_NOTORIETY_A_POINT * points),
    loyalty: SELF_DEALING_LOYALTY + SELF_DEALING_LOYALTY_A_POINT * points,
  };
}

/** The loyalty a road's shareholders hold back from your board over self-dealing. */
export function disaffection(c: Pick<CompanyState, 'disaffection'>): number {
  return c.disaffection ?? 0;
}

/** Why you cannot lend this road on these terms, or null. */
export function directorLoanProblem(state: RailGameState, railroad: string, t: DirectorTerms): string | null {
  if (state.finished) return 'The game is over.';
  if (!canManage(state, railroad)) return 'You lend only to a road you run.';
  if (!Number.isFinite(t.amount) || t.amount < DIRECTOR_MIN) return `Lend at least ${money(DIRECTOR_MIN)}.`;
  if (!(t.rate >= 0 && t.rate <= DIRECTOR_MAX_RATE + 1e-9)) return `Set a rate from 0% to ${pct(DIRECTOR_MAX_RATE)}.`;
  if (!(t.commission >= 0 && t.commission <= DIRECTOR_MAX_COMMISSION + 1e-9)) return `Set a commission from 0% to ${pct(DIRECTOR_MAX_COMMISSION)}.`;
  if (!DIRECTOR_TERMS.includes(t.months)) return 'Choose a term.';
  const cost = Math.round(t.amount * (1 - t.commission));
  if (cost > state.cash) return `It takes ${money(cost)} and you have ${money(Math.max(0, state.cash))} in hand.`;
  return null;
}

/** Lend the road on these terms. Mutates the state; the caller checks directorLoanProblem first. */
export function lendToRoad(state: RailGameState, railroad: string, t: DirectorTerms, news: RailNews[]): void {
  const c = state.companies[railroad]!;
  const { amount, rate, commission, months } = t;
  const harm = selfDealing(state, railroad, t);
  const cost = selfDealingCost(state, railroad, t);
  const net = Math.round(amount * (1 - commission));
  state.cash -= net;
  c.treasury += net;
  c.bonds += amount;
  c.bondInterest += amount * rate;
  const at = state.year * 12 + (state.month - 1) + months;
  (c.issues ??= []).push({ bank: DIRECTOR, lender: DIRECTOR_NAME, amount, rate, year: Math.floor(at / 12), month: (at % 12) + 1, sinking: 0 });
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'finance', railroad, text: `You lend the ${short} ${money(amount)} out of your own pocket at ${pct(rate)}, due in ${termWord(months)}${commission > 0 ? `, keeping back ${money(amount - net)} as your commission` : ''}.` });
  if (harm.reasons.length) {
    state.notoriety = Math.min(100, state.notoriety + cost.notoriety);
    c.disaffection = Math.min(MAX_DISAFFECTION, disaffection(c) + cost.loyalty);
    news.push({ pop: 'exposed', kind: 'scandal', railroad, text: `The Herald asks why the president of the ${short} lends the road money on ${harm.reasons.join(' and ')}. The shareholders will remember it at the next meeting.` });
  }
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
 * A month of directors' loans: the interest comes to you, a loan falling due
 * is paid you out of the treasury, and the shareholders forget a little. Runs before the bond ledger's own month, which
 * takes the principal off the road's books. Mutates the state.
 */
export function directorLoansMonth(state: RailGameState, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.disaffection) c.disaffection = Math.max(0, c.disaffection - DISAFFECTION_FADE) || undefined;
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
