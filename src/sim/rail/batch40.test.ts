import { describe, expect, it } from 'vitest';
import { borrowerOf, borrowers, lendingMonth, lendProblem, loansOutWorth, RECEIVER_SETTLES, REQUEST_MONTHS, requestsMonth, type LoanRequest } from './lending';
import { CONGRESS } from './politics';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { Rng } from '../rng';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
const rival = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller !== 'player' && g.companies[id]!.receivership === 0)!;
const never = { next: () => 0.99 } as unknown as Rng;
const always = { next: () => 0 } as unknown as Rng;
/** Put a request on the Street directly, on the borrower's own terms. */
const ask = (g: RailGameState, kind: LoanRequest['kind'], borrower: string, amount: number, years = 1): number => {
  const b = borrowerOf(g, kind, borrower)!;
  const id = g.nextLoanRequest ?? 1;
  (g.loanRequests ??= []).push({ id, kind, borrower, amount, rate: b.ceiling, years, months: REQUEST_MONTHS, why: 'test' });
  g.nextLoanRequest = id + 1;
  return id;
};

describe('lending as a financier', () => {
  it('only roads short of money ask, and requests lapse after a few months', () => {
    const g = fresh();
    const id = rival(g);
    g.companies[id]!.treasury = -200_000;
    const news: RailGameState['news'] = [];
    requestsMonth(g, always, news);
    const mine = g.loanRequests!.find((r) => r.borrower === id)!;
    expect(mine.why).toMatch(/floating debt/);
    expect(news.some((n) => /seeks a loan/.test(n.text))).toBe(true);
    // A sound road with money in hand does not ask.
    const sound = Object.keys(g.companies).find((k) => g.companies[k]!.treasury > 0 && g.companies[k]!.controller !== 'player' && !g.projects.some((p) => p.railroad === k && p.stalled))!;
    expect(g.loanRequests!.some((r) => r.kind === 'road' && r.borrower === sound)).toBe(false);
    for (let m = 0; m < REQUEST_MONTHS; m++) requestsMonth(g, never, news);
    expect(g.loanRequests!.some((r) => r.id === mine.id)).toBe(false);
  });

  it('lends on a road request: cash to its treasury, interest monthly, principal at the end', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    g.companies[id]!.treasury = -100_000;
    const req = ask(g, 'road', id, 50_000);
    const rate = g.loanRequests![0]!.rate;
    const worth = railNetWorth(g);
    const after = structuredClone(railStep(g, { type: 'lend', request: req, amount: 50_000 }));
    expect(after.cash).toBe(g.cash - 50_000);
    expect(after.companies[id]!.treasury).toBe(-50_000);
    expect(after.loanRequests).toEqual([]);
    expect(railNetWorth(after)).toBeCloseTo(worth);
    const news: RailGameState['news'] = [];
    for (let m = 0; m < 12; m++) lendingMonth(after, never, news);
    expect(after.loansOut).toEqual([]);
    expect(after.cash).toBeCloseTo(g.cash + 50_000 * rate);
  });

  it('refuses more than is asked or than you have, and part of a request leaves the rest open', () => {
    const g = fresh();
    g.cash = 30_000;
    const req = ask(g, 'government', CONGRESS, 100_000);
    expect(lendProblem(g, req, 200_000)).toMatch(/asks for/);
    expect(lendProblem(g, req, 50_000)).toMatch(/cash/);
    expect(lendProblem(g, 999, 10_000)).toMatch(/filled or withdrawn/);
    const after = railStep(g, { type: 'lend', request: req, amount: 20_000 });
    expect(after.loanRequests![0]!.amount).toBe(80_000);
  });

  it('stops payment while a road is with a receiver and settles for part when it is reorganised', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    g.companies[id]!.treasury = -50_000;
    const after = structuredClone(railStep(g, { type: 'lend', request: ask(g, 'road', id, 10_000, 5), amount: 10_000 }));
    after.companies[id]!.receivership = 3;
    const news: RailGameState['news'] = [];
    lendingMonth(after, never, news);
    expect(after.loansOut![0]!.frozen).toBe(true);
    expect(loansOutWorth(after)).toBeCloseTo(10_000 * RECEIVER_SETTLES);
    const cash = after.cash;
    after.companies[id]!.receivership = 0;
    lendingMonth(after, never, news);
    expect(after.loansOut).toEqual([]);
    expect(after.cash - cash).toBe(Math.round(10_000 * RECEIVER_SETTLES));
  });

  it('a loan to a state warms its legislature', () => {
    const g = fresh();
    g.cash = 5_000_000;
    const state = borrowers(g).find((b) => b.kind === 'government' && b.id !== CONGRESS)!;
    const mood = g.legislatures![state.id]!.mood;
    const after = railStep(g, { type: 'lend', request: ask(g, 'government', state.id, 100_000, 3), amount: 100_000 });
    expect(after.loansOut).toHaveLength(1);
    expect(after.legislatures![state.id]!.mood).toBeGreaterThan(mood);
  });
});
