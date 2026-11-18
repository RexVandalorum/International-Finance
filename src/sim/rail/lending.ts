import { PLAYER } from './control';
import { isMania } from './era';
import { defaulted, instrument, instrumentsOf, listed } from './exchange';
import { cur } from './money';
import { CONGRESS, LEGISLATURES } from './politics';
import { floatingDebt, PAR, receivershipLimit, worldOf, type RailGameState, type RailNews } from './railGame';
import { FLOATING_RATE } from './building';
import type { Rng } from '../rng';

// Lending as a financier: you offer a rival railroad, a government or another
// company money on a note for so many years at a rate of your choosing. The
// borrower takes it if the rate is no dearer than it could get elsewhere and it
// has room to borrow. Interest comes to you each month and the principal at the
// end. A road that goes to a receiver pays nothing until it is reorganised, and
// then settles for part of the note; a government or company may default.

export type BorrowerKind = 'road' | 'government' | 'company';

export interface LoanOut {
  id: number;
  kind: BorrowerKind;
  /** A railroad's id, a legislature's name, or an Exchange stock's id. */
  borrower: string;
  principal: number;
  /** A year. */
  rate: number;
  /** Months until the principal is due. */
  months: number;
  made: { year: number; month: number };
  /** Paid nothing while its road is with a receiver. */
  frozen?: boolean;
  /** Interest received so far. */
  earned?: number;
}

export interface Borrower {
  kind: BorrowerKind;
  id: string;
  name: string;
  /** The dearest rate it will pay, a year. */
  ceiling: number;
  /** The most it will borrow more from you. */
  room: number;
  /** Chance in a year that it fails to pay, roughly, for the tooltip. */
  risk: string;
}

export const LOAN_YEARS = [1, 2, 3, 5] as const;
export const LOAN_STEP_OUT = 10_000;
/** Rates you can offer, a year. */
export const LOAN_RATES = [0.04, 0.045, 0.05, 0.055, 0.06, 0.065, 0.07, 0.075, 0.08, 0.085, 0.09, 0.095];
/** What a road's note fetches when it comes out of receivership. */
export const RECEIVER_SETTLES = 0.6;
/** What a government or company that defaults pays on the note. */
export const DEFAULT_SETTLES = 0.35;

const money = (x: number) => `${cur()}${Math.round(Math.abs(x)).toLocaleString('en-US')}`;
const pct = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;
const round = (x: number) => Math.max(0, Math.floor(x / LOAN_STEP_OUT) * LOAN_STEP_OUT);

export function loansOut(state: Pick<RailGameState, 'loansOut'>): LoanOut[] {
  return state.loansOut ?? [];
}

function owedBy(state: RailGameState, kind: BorrowerKind, id: string): number {
  return loansOut(state).filter((l) => l.kind === kind && l.borrower === id).reduce((s, l) => s + l.principal, 0);
}

function governmentName(state: RailGameState, id: string): string {
  if (id === CONGRESS) return isMania(state.scenarioId) ? 'The Exchequer' : 'The United States';
  return `The state of ${id}`;
}

/** Who would borrow from you, and on what terms. */
export function borrowers(state: RailGameState): Borrower[] {
  const crunch = state.creditCrunch > 0;
  const { scenario } = worldOf(state);
  const roads: Borrower[] = scenario.railroads.flatMap((rr) => {
    const c = state.companies[rr.id];
    if (!c || c.controller === PLAYER || c.receivership > 0) return [];
    const floating = floatingDebt(c);
    const strain = floating / Math.max(1, receivershipLimit(c));
    const bondRate = c.bonds > 0 ? c.bondInterest / c.bonds : 0.07;
    // A road with floating debt pays near the floating rate; a sound one only what its bonds cost.
    const ceiling = Math.min(FLOATING_RATE - 0.005, floating > 0 ? 0.075 + strain * 0.02 : bondRate + 0.005) + (crunch ? 0.01 : 0);
    const room = round(Math.max(floating * 1.1, (c.shares * PAR) / (c.split ?? 1) * 0.08) - owedBy(state, 'road', rr.id));
    return [{ kind: 'road' as const, id: rr.id, name: rr.name, ceiling, room, risk: strain > 0.5 ? 'In difficulties: a receiver may take it' : floating > 0 ? 'Carries floating debt' : 'Sound' }];
  });
  const governments: Borrower[] = Object.keys(LEGISLATURES).filter((n) => state.legislatures?.[n] && (n === CONGRESS || !isMania(state.scenarioId))).map((n) => {
    const federal = n === CONGRESS;
    const ceiling = (federal ? 0.05 : 0.06) + (crunch ? 0.005 : 0);
    const room = round((federal ? 2_000_000 : LEGISLATURES[n]!.price * 6) - owedBy(state, 'government', n));
    return { kind: 'government' as const, id: n, name: governmentName(state, n), ceiling, room, risk: federal ? 'As safe as money can be' : 'Safe, unless hard times bring repudiation' };
  });
  const companies: Borrower[] = instrumentsOf(state).filter((i) => i.kind === 'stock' && listed(state, i) && !defaulted(state, i)).map((i) => ({
    kind: 'company' as const, id: i.id, name: i.name, ceiling: 0.075 + (crunch ? 0.01 : 0), room: round(300_000 - owedBy(state, 'company', i.id)),
    risk: 'Fails now and then, more often in a panic',
  }));
  return [...roads, ...governments, ...companies];
}

export function borrowerOf(state: RailGameState, kind: BorrowerKind, id: string): Borrower | undefined {
  return borrowers(state).find((b) => b.kind === kind && b.id === id);
}

export function borrowerName(state: RailGameState, kind: BorrowerKind, id: string): string {
  if (kind === 'road') return worldOf(state).network.railroads.get(id)?.name ?? id;
  if (kind === 'government') return governmentName(state, id);
  return instrument(id)?.name ?? id;
}

/** Why the borrower will not take this loan, or null if it will. */
export function lendProblem(state: RailGameState, kind: BorrowerKind, id: string, amount: number, rate: number, years: number): string | null {
  if (state.finished) return 'The game is over.';
  const b = borrowerOf(state, kind, id);
  if (!b) return 'It will not borrow from you now.';
  if (!(LOAN_YEARS as readonly number[]).includes(years)) return 'Choose a term.';
  if (amount < LOAN_STEP_OUT) return `Lend at least ${money(LOAN_STEP_OUT)}.`;
  if (amount > state.cash) return 'You do not have the cash.';
  if (amount > b.room) return b.room > 0 ? `It will borrow at most ${money(b.room)} from you.` : 'It will borrow no more from you.';
  if (rate > b.ceiling + 1e-9) return `Too dear: it will pay at most ${pct(b.ceiling)}.`;
  return null;
}

/** Lend the money. Mutates the state. */
export function lend(state: RailGameState, kind: BorrowerKind, id: string, amount: number, rate: number, years: number, news: RailNews[]): void {
  state.cash -= amount;
  const loan: LoanOut = { id: (state.nextLoanOut ?? 1), kind, borrower: id, principal: amount, rate, months: years * 12, made: { year: state.year, month: state.month }, earned: 0 };
  state.nextLoanOut = loan.id + 1;
  (state.loansOut ??= []).push(loan);
  if (kind === 'road') state.companies[id]!.treasury += amount;
  if (kind === 'government') {
    // A legislature remembers the man who lent the state money when the banks would not.
    const l = state.legislatures?.[id];
    if (l) l.mood = Math.min(1, l.mood + 0.1 * Math.min(1, amount / ((LEGISLATURES[id]?.price ?? 100_000) * 4)));
  }
  news.push({ kind: 'finance', text: `You lend ${borrowerName(state, kind, id)} ${money(amount)} for ${years} ${years === 1 ? 'year' : 'years'} at ${pct(rate)}.` });
}

/** What the notes are worth to you: their principal, less the part a road in receivership will not pay. */
export function loansOutWorth(state: Pick<RailGameState, 'loansOut'>): number {
  return loansOut(state).reduce((s, l) => s + l.principal * (l.frozen ? RECEIVER_SETTLES : 1), 0);
}

/** Interest the notes bring in a year. */
export function loansOutIncome(state: Pick<RailGameState, 'loansOut'>): number {
  return loansOut(state).filter((l) => !l.frozen).reduce((s, l) => s + l.principal * l.rate, 0);
}

/** A month of interest in, notes falling due, receivers and defaults. Mutates the state. */
export function lendingMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  if (!state.loansOut?.length) return;
  const crunch = state.creditCrunch > 0;
  const keep: LoanOut[] = [];
  for (const l of state.loansOut) {
    const name = borrowerName(state, l.kind, l.borrower);
    if (l.kind === 'road') {
      const c = state.companies[l.borrower];
      if (!c) continue;
      if (c.receivership > 0) {
        if (!l.frozen) news.push({ kind: 'finance', railroad: l.borrower, text: `The receiver of the ${name} stops payment on your note of ${money(l.principal)}. You will get what the court allows when the road is reorganised.` });
        l.frozen = true;
        keep.push(l);
        continue;
      }
      if (l.frozen) {
        const got = Math.round(l.principal * RECEIVER_SETTLES);
        state.cash += got;
        news.push({ kind: 'finance', railroad: l.borrower, text: `The ${name} is reorganised and settles your note at ${Math.round(RECEIVER_SETTLES * 100)} cents on the dollar: ${money(got)} of ${money(l.principal)}.` });
        continue;
      }
    } else {
      const inst = l.kind === 'company' ? instrument(l.borrower) : undefined;
      const chance = l.kind === 'government' ? (l.borrower === CONGRESS ? 0 : 0.0005) : 0.002;
      if ((inst && defaulted(state, inst)) || rng.next() < chance * (crunch ? 4 : 1)) {
        const got = Math.round(l.principal * DEFAULT_SETTLES);
        state.cash += got;
        news.push({ kind: 'finance', text: `${name} cannot pay. ${l.kind === 'government' ? 'The legislature repudiates its debts' : 'Its creditors meet'}, and your note of ${money(l.principal)} is settled for ${money(got)}.` });
        continue;
      }
    }
    const interest = (l.principal * l.rate) / 12;
    state.cash += interest;
    l.earned = (l.earned ?? 0) + interest;
    if (l.kind === 'road') state.companies[l.borrower]!.treasury -= interest;
    l.months -= 1;
    if (l.months <= 0) {
      state.cash += l.principal;
      if (l.kind === 'road') state.companies[l.borrower]!.treasury -= l.principal;
      news.push({ kind: 'finance', ...(l.kind === 'road' ? { railroad: l.borrower } : {}), text: `${name} repays your note of ${money(l.principal)}, having paid you ${money(l.earned)} in interest.` });
      continue;
    }
    keep.push(l);
  }
  state.loansOut = keep;
}
