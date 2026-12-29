import { usualCoupon } from './creditRule';
import { interestLevel } from './regionMarkets';
import { creditReport } from './credit';
import { priced } from './prices';
import { PLAYER } from './control';
import { isBritain, inNation, isGermany, isJapan } from './era';
import { defaulted, fundamentals, instrument, instrumentsOf, listed } from './exchange';
import { coin } from './money';
import { claimName, fileClaim } from './claims';
import { CONGRESS, LEGISLATURES } from './politics';
import { floatingDebt, PAR, receivershipLimit, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { FLOATING_RATE } from './building';
import type { Rng } from '../rng';
import { budgetOf, HARD_UP, isBroke, PINCHED, strainIn, treasuryWord } from './budgets';

// Lending as a financier: rival railroads short of money, governments and
// other companies now and then ask the Street for a loan, at a rate and for so
// many years. You may take up all of a request or part of it while it stands.
// Interest comes to you each month and the principal at the end. A road that goes to a receiver pays nothing until it is reorganised, and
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

/** A borrower asking the Street for money. */
export interface LoanRequest {
  id: number;
  kind: BorrowerKind;
  borrower: string;
  /** Still wanted. */
  amount: number;
  rate: number;
  years: number;
  /** Months it stays open. */
  months: number;
  why: string;
}

export interface Borrower {
  kind: BorrowerKind;
  id: string;
  name: string;
  /** The highest rate it will pay, a year. */
  ceiling: number;
  /** The most it will borrow more from you. */
  room: number;
  /** Chance in a year that it fails to pay, roughly, for the tooltip. */
  risk: string;
}

export const LOAN_STEP_OUT = 10_000;
/** Months a request for a loan stays open. */
export const REQUEST_MONTHS = 3;
/** Most requests open at once. */
export const MAX_REQUESTS = 8;
/** What a road's note fetches when it comes out of receivership. */
export const RECEIVER_SETTLES = 0.6;
/** What a government or company that defaults pays on the note. */
export const DEFAULT_SETTLES = 0.35;

const money = (x: number) => `${coin(Math.abs(x))}`;
const pct = (x: number) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;
const round = (x: number) => Math.max(0, Math.floor(x / LOAN_STEP_OUT) * LOAN_STEP_OUT);

export function loansOut(state: Pick<RailGameState, 'loansOut'>): LoanOut[] {
  return state.loansOut ?? [];
}

function owedBy(state: RailGameState, kind: BorrowerKind, id: string): number {
  return loansOut(state).filter((l) => l.kind === kind && l.borrower === id).reduce((s, l) => s + l.principal, 0);
}

function governmentName(state: RailGameState, id: string): string {
  if (id === CONGRESS) return inNation(state.scenarioId, 'The United States', 'The Exchequer', 'The Prussian Treasury', 'The Finance Ministry');
  return isGermany(state.scenarioId) || isJapan(state.scenarioId) ? `The government of ${id}` : `The state of ${id}`;
}

/** Who would borrow from you, and on what terms. */
export function borrowers(state: RailGameState): Borrower[] {
  const crunch = state.creditCrunch > 0;
  const { scenario } = worldOf(state);
  const level = interestLevel(state);
  const roads: Borrower[] = scenario.railroads.flatMap((rr) => {
    const c = state.companies[rr.id];
    if (!c || c.controller === PLAYER || c.receivership > 0) return [];
    const floating = floatingDebt(c);
    const strain = floating / Math.max(1, receivershipLimit(c));
    const bondRate = creditReport(state, rr.id)?.rate ?? (c.bonds > 0 ? c.bondInterest / c.bonds : usualCoupon(level));
    // A road with floating debt pays near the floating rate; a sound one only what its bonds cost.
    const ceiling = Math.min(FLOATING_RATE * level - 0.005, floating > 0 ? (0.075 + strain * 0.02) * level : bondRate + 0.005) + (crunch ? 0.01 : 0);
    const room = round(Math.max(floating * 1.1, (c.shares * PAR) / (c.split ?? 1) * 0.08) - owedBy(state, 'road', rr.id));
    return [{ kind: 'road' as const, id: rr.id, name: rr.name, ceiling, room, risk: strain > 0.5 ? 'In difficulties, and a receiver may take it' : floating > 0 ? 'Carries floating debt' : 'Sound' }];
  });
  const governments: Borrower[] = Object.keys(LEGISLATURES).filter((n) => state.legislatures?.[n] && (n === CONGRESS || !isBritain(state.scenarioId))).map((n) => {
    const federal = n === CONGRESS;
    const strain = strainIn(state, n);
    const ceiling = (federal ? 0.05 : 0.06) * level + (crunch ? 0.005 : 0) + strain * 0.02;
    const room = isBroke(state, n) ? 0 : round((federal ? 2_000_000 : priced(state, LEGISLATURES[n]!.price * 6)) - owedBy(state, 'government', n));
    return { kind: 'government' as const, id: n, name: governmentName(state, n), ceiling, room, risk: federal ? 'As safe as money can be' : isBroke(state, n) ? 'It has stopped paying its bondholders' : strain >= HARD_UP ? 'It has run short for years, and may stop paying' : 'Safe, unless hard times bring repudiation' };
  });
  const companies: Borrower[] = instrumentsOf(state).filter((i) => i.kind === 'stock' && listed(state, i) && !defaulted(state, i)).map((i) => ({
    kind: 'company' as const, id: i.id, name: i.name, ceiling: 0.075 * level + (crunch ? 0.01 : 0), room: round(300_000 - owedBy(state, 'company', i.id)),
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

/** A short name for a narrow table. */
export function borrowerShort(state: RailGameState, kind: BorrowerKind, id: string): string {
  if (kind === 'road') return worldOf(state).network.railroads.get(id)?.short ?? id;
  if (kind === 'government') return id === CONGRESS ? inNation(state.scenarioId, 'United States', 'The Exchequer', 'Prussian Treasury', 'Finance Ministry') : id;
  return instrument(id)?.short ?? id;
}

export function loanRequests(state: Pick<RailGameState, 'loanRequests'>): LoanRequest[] {
  return state.loanRequests ?? [];
}

/** Why you can't lend this much on this request, or null. */
export function lendProblem(state: RailGameState, request: number, amount: number): string | null {
  if (state.finished) return 'The game is over.';
  const r = loanRequests(state).find((x) => x.id === request);
  if (!r) return 'That request has been filled or withdrawn.';
  if (amount < LOAN_STEP_OUT) return `Lend at least ${money(LOAN_STEP_OUT)}.`;
  if (amount > r.amount) return `It asks for ${money(r.amount)}.`;
  if (amount > state.cash) return 'You do not have the cash.';
  return null;
}

/** Lend on a request, on its terms. Mutates the state. */
export function lend(state: RailGameState, request: number, amount: number, news: RailNews[]): void {
  const r = loanRequests(state).find((x) => x.id === request)!;
  const { kind, borrower: id, rate, years } = r;
  state.cash -= amount;
  const loan: LoanOut = { id: (state.nextLoanOut ?? 1), kind, borrower: id, principal: amount, rate, months: years * 12, made: { year: state.year, month: state.month }, earned: 0 };
  state.nextLoanOut = loan.id + 1;
  (state.loansOut ??= []).push(loan);
  r.amount -= amount;
  if (r.amount < LOAN_STEP_OUT) state.loanRequests = loanRequests(state).filter((x) => x.id !== request);
  if (kind === 'road') state.companies[id]!.treasury += amount;
  if (kind === 'government') {
    // A legislature remembers the man who lent the state money when the banks would not.
    const l = state.legislatures?.[id];
    if (l) l.mood = Math.min(1, l.mood + 0.1 * Math.min(1, amount / (priced(state, LEGISLATURES[id]?.price ?? 100_000) * 4)));
  }
  news.push({ kind: 'finance', text: `You lend ${borrowerName(state, kind, id)} ${money(amount)} for ${years} ${years === 1 ? 'year' : 'years'} at ${pct(rate)}.` });
}

/** Requests age and lapse, and new borrowers come to the Street. Mutates the state. */
export function requestsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const able = borrowers(state);
  const can = (r: { kind: BorrowerKind; borrower: string }) => able.some((b) => b.kind === r.kind && b.id === r.borrower);
  state.loanRequests = loanRequests(state).filter((r) => --r.months > 0 && can(r));
  const crunch = state.creditCrunch > 0;
  const step = (x: number) => Math.max(LOAN_STEP_OUT, Math.round(x / 50_000) * 50_000);
  for (const b of able) {
    if (state.loanRequests.length >= MAX_REQUESTS) break;
    if (b.room < 50_000 || state.loanRequests.some((r) => r.kind === b.kind && r.borrower === b.id)) continue;
    let chance = 0;
    let why = '';
    let amount = 0;
    let years = 2;
    if (b.kind === 'road') {
      const c = state.companies[b.id]!;
      const floating = floatingDebt(c);
      const stalled = state.projects.some((p) => p.railroad === b.id && p.stalled);
      if (floating > 0) [chance, why, amount] = [0.25, 'to clear its floating debt', floating * 1.1];
      else if (stalled) [chance, why, amount] = [0.25, 'to pay the contractors on a line they have stopped', 250_000];
      else continue;
      years = rng.next() < 0.5 ? 2 : 3;
    } else if (b.kind === 'government') {
      const federal = b.id === CONGRESS;
      const short = (budgetOf(state, b.id)?.short ?? 0) > 0;
      chance = (federal ? 0.008 : 0.012) * (crunch ? 3 : 1) * (short ? 4 : 1);
      why = federal ? 'to refund the war debt' : crunch || short ? 'to meet the interest on its debt' : isJapan(state.scenarioId) ? 'for its roads, schools and police stations' : 'for its canals, asylums and schools';
      amount = b.room * (0.3 + 0.7 * rng.next());
      years = rng.next() < 0.5 ? 3 : 5;
    } else {
      chance = 0.015 * (crunch ? 2 : 1);
      why = crunch ? 'to see it through the hard times' : 'for new works';
      amount = b.room * (0.3 + 0.7 * rng.next());
      years = 1 + Math.floor(rng.next() * 3);
    }
    if (rng.next() >= chance) continue;
    const r: LoanRequest = { id: state.nextLoanRequest ?? 1, kind: b.kind, borrower: b.id, amount: Math.min(b.room, step(amount)), rate: Math.round(b.ceiling * 200) / 200, years, months: REQUEST_MONTHS, why };
    state.nextLoanRequest = r.id + 1;
    state.loanRequests.push(r);
    news.push({ kind: 'finance', ...(b.kind === 'road' ? { railroad: b.id } : {}), text: `${b.name} seeks a loan of ${money(r.amount)} for ${years} years at ${pct(r.rate)}, ${why}.` });
  }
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
        if (!l.frozen) news.push({ kind: 'finance', railroad: l.borrower, text: `The receiver of the ${name} stops payment on your note of ${money(l.principal)}. You will get what the court allows when the road is reorganized.` });
        l.frozen = true;
        keep.push(l);
        continue;
      }
      if (l.frozen) {
        const got = Math.round(l.principal * RECEIVER_SETTLES);
        state.cash += got;
        news.push({ kind: 'finance', railroad: l.borrower, text: `The ${name} is reorganized and settles your note at ${Math.round(RECEIVER_SETTLES * 100)} cents on the dollar, ${money(got)} of ${money(l.principal)}.` });
        fileClaim(state, { kind: 'road', against: l.borrower, name: claimName(state, 'road', l.borrower), amount: l.principal - got, cause: 'the rest of the note its receiver would not pay' });
        continue;
      }
    } else {
      const inst = l.kind === 'company' ? instrument(l.borrower) : undefined;
      const chance = l.kind === 'government' ? (l.borrower === CONGRESS ? 0 : isBroke(state, l.borrower) ? 1 : budgetOf(state, l.borrower) ? 0 : 0.0005) : 0.002;
      if ((inst && defaulted(state, inst)) || rng.next() < chance * (crunch ? 4 : 1)) {
        const got = Math.round(l.principal * DEFAULT_SETTLES);
        state.cash += got;
        news.push({ kind: 'finance', text: `${name} cannot pay. ${l.kind === 'government' ? 'The legislature repudiates its debts' : 'Its creditors meet'}, and your note of ${money(l.principal)} is settled for ${money(got)}.` });
        fileClaim(state, { kind: l.kind, against: l.borrower, name: claimName(state, l.kind, l.borrower), amount: l.principal - got, cause: l.kind === 'government' ? 'the debt its legislature repudiated' : 'the rest of the note it defaulted on' });
        continue;
      }
    }
    const interest = (l.principal * l.rate) / 12;
    state.cash += interest;
    // A game saved before the total was kept starts it from what its notes have paid so far.
    state.lendingEarned = (state.lendingEarned ?? loansOut(state).reduce((s, x) => s + (x.earned ?? 0), 0)) + interest;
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

/** What your notes pay you in a year at their rates; a road with a receiver pays nothing. */
export function noteYearly(l: LoanOut): number {
  return l.frozen ? 0 : l.principal * l.rate;
}

/** Interest your lending has brought in, on notes still held and those repaid. */
export function lendingEarned(state: RailGameState): number {
  return state.lendingEarned ?? loansOut(state).reduce((s, l) => s + (l.earned ?? 0), 0);
}

export interface BorrowerReport {
  title: string;
  lines: { label: string; value: string; bad?: boolean }[];
  note?: string;
}

/** A borrower's books, as far as the Street can see them. */
export function borrowerReport(state: RailGameState, kind: BorrowerKind, id: string): BorrowerReport {
  const name = borrowerName(state, kind, id);
  const yours = owedBy(state, kind, id);
  const owes = { label: 'Owes you already', value: money(yours) };
  const risk = borrowerOf(state, kind, id)?.risk;
  if (kind === 'road') {
    const c = state.companies[id];
    if (!c) return { title: name, lines: [owes] };
    const t = trailing(c.results);
    const working = t.gross - t.expenses;
    const cover = t.interest > 0 ? working / t.interest : Infinity;
    const floating = floatingDebt(c);
    const limit = receivershipLimit(c);
    const barons = worldOf(state).scenario.barons;
    const who = c.controller === PLAYER ? 'You' : barons.find((b) => b.id === c.controller)?.name ?? 'An independent board';
    return {
      title: `The ${name}`,
      lines: [
        { label: 'Gross receipts, last 12 months', value: money(t.gross) },
        { label: 'Working expenses', value: money(t.expenses) },
        { label: 'Interest on its debt', value: money(t.interest) },
        { label: 'Net earnings', value: `${t.net < 0 ? '−' : ''}${money(t.net)}`, bad: t.net < 0 },
        { label: 'Interest covered', value: Number.isFinite(cover) ? `${cover.toFixed(1)} times` : 'No interest due', bad: cover < 1.2 },
        { label: 'Bonds outstanding', value: money(c.bonds) },
        { label: 'Floating debt', value: money(floating), bad: floating > limit * 0.5 },
        { label: 'Floating debt a receiver steps in at', value: money(limit) },
        { label: 'Cash in its treasury', value: `${c.treasury < 0 ? '−' : ''}${money(c.treasury)}`, bad: c.treasury < 0 },
        { label: 'Dividend a share, a year', value: `${coin(c.dividend, 2)}` },
        { label: 'Share price', value: `${coin(c.price, 2)}` },
        { label: 'In the chair', value: who },
        owes,
      ],
      ...(risk ? { note: `${risk}.` } : {}),
    };
  }
  if (kind === 'government') {
    const l = state.legislatures?.[id];
    const books = budgetOf(state, id);
    const mood = l ? (l.mood > 0.6 ? 'Well disposed to you' : l.mood > 0.3 ? 'Indifferent to you' : 'Hostile to you') : 'Unknown';
    return {
      title: name,
      lines: [
        ...(id !== CONGRESS ? [{ label: 'The legislature', value: mood }] : []),
        { label: 'Times', value: state.creditCrunch > 0 ? 'Hard, with money tight' : 'Ordinary' },
        ...(books ? [
          { label: 'The treasury', value: treasuryWord(state, id).replace(/^./, (c) => c.toUpperCase()), bad: strainIn(state, id) >= PINCHED },
          { label: 'Debt of the state', value: money(books.debt) },
          { label: 'Years short, one after another', value: String(books.short), bad: books.short > 0 },
        ] : [{ label: 'Chance of default', value: id === CONGRESS ? 'None' : state.creditCrunch > 0 ? 'About 2 in 100 a year' : 'About 1 in 200 a year', bad: id !== CONGRESS && state.creditCrunch > 0 }]),
        owes,
      ],
      ...(risk ? { note: `${risk}.` } : {}),
    };
  }
  const i = instrument(id);
  const price = state.exchange?.prices[id] ?? i?.base ?? 0;
  const h = state.exchange?.history[id] ?? [];
  const yearAgo = h.length > 12 ? h[h.length - 13]! : h[0];
  const change = yearAgo ? price / yearAgo - 1 : 0;
  const f = i ? fundamentals(state, i) : undefined;
  const books = f?.revenue !== undefined && f.eps !== undefined && i?.books
    ? [
        { label: 'Revenue, a year', value: money(f.revenue) },
        { label: 'Net earnings, a year', value: money(f.eps * i.books.shares) },
        { label: 'Bonded debt', value: money(f.debt ?? 0) },
        { label: 'Worth at the market', value: money(f.cap ?? 0) },
        { label: 'Earnings a share', value: `${coin(f.eps, 2)}` },
      ]
    : [];
  return {
    title: name,
    lines: [
      ...books,
      { label: 'Share price', value: `${coin(price, 2)}` },
      { label: 'Over the year', value: `${change >= 0 ? '+' : '−'}${Math.round(Math.abs(change) * 100)}%`, bad: change < -0.15 },
      { label: 'Dividend a share, a year', value: i?.income ? `${coin(i.income, 2)}` : 'None' },
      { label: 'Yield at the price', value: i?.income && price > 0 ? pct(i.income / price) : '—' },
      { label: 'Chance of default', value: state.creditCrunch > 0 ? 'About 1 in 10 a year' : 'About 2 in 100 a year', bad: state.creditCrunch > 0 },
      owes,
    ],
    note: [i?.blurb, risk ? `${risk}.` : ''].filter(Boolean).join(' '),
  };
}
