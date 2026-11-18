import { describe, expect, it } from 'vitest';
import { borrowerOf, borrowers, lendingMonth, lendProblem, loansOutWorth, RECEIVER_SETTLES } from './lending';
import { CONGRESS } from './politics';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { Rng } from '../rng';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));
const rival = (g: RailGameState) => Object.keys(g.companies).find((id) => g.companies[id]!.controller !== 'player' && g.companies[id]!.receivership === 0)!;
const never = { next: () => 0.99 } as unknown as Rng;

describe('lending as a financier', () => {
  it('lends to a rival road: cash to its treasury, interest monthly, principal at the end', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    const b = borrowerOf(g, 'road', id)!;
    const rate = Math.floor(b.ceiling * 200) / 200;
    const amount = Math.min(50_000, b.room);
    expect(amount).toBeGreaterThan(0);
    const treasury = g.companies[id]!.treasury;
    const worth = railNetWorth(g);
    const after = structuredClone(railStep(g, { type: 'lend', kind: 'road', borrower: id, amount, rate, years: 1 }));
    expect(after.cash).toBe(g.cash - amount);
    expect(after.companies[id]!.treasury).toBe(treasury + amount);
    expect(railNetWorth(after)).toBeCloseTo(worth);
    const news: RailGameState['news'] = [];
    for (let m = 0; m < 12; m++) lendingMonth(after, never, news);
    expect(after.loansOut).toEqual([]);
    expect(after.cash).toBeCloseTo(g.cash + amount * rate);
    expect(news.some((n) => /repays your note/.test(n.text))).toBe(true);
  });

  it('refuses a rate dearer than the borrower will pay, and more than it will take', () => {
    const g = fresh();
    g.cash = 50_000_000;
    const id = rival(g);
    const b = borrowerOf(g, 'road', id)!;
    expect(lendProblem(g, 'road', id, 10_000, b.ceiling + 0.01, 2)).toMatch(/Too dear/);
    expect(lendProblem(g, 'road', id, b.room + 10_000, 0.04, 2)).toMatch(/at most|no more/);
    g.cash = 0;
    expect(lendProblem(g, 'road', id, 10_000, 0.04, 2)).toMatch(/cash/);
  });

  it('stops payment while a road is with a receiver and settles for part when it is reorganised', () => {
    const g = fresh();
    g.cash = 1_000_000;
    const id = rival(g);
    const after = structuredClone(railStep(g, { type: 'lend', kind: 'road', borrower: id, amount: 10_000, rate: 0.04, years: 5 }));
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

  it('lends to governments and companies, and a loan to a state warms its legislature', () => {
    const g = fresh();
    g.cash = 5_000_000;
    expect(borrowers(g).some((b) => b.kind === 'government' && b.id === CONGRESS)).toBe(true);
    const state = borrowers(g).find((b) => b.kind === 'government' && b.id !== CONGRESS)!;
    const mood = g.legislatures![state.id]!.mood;
    const after = railStep(g, { type: 'lend', kind: 'government', borrower: state.id, amount: Math.min(100_000, state.room), rate: 0.05, years: 3 });
    expect(after.loansOut).toHaveLength(1);
    expect(after.legislatures![state.id]!.mood).toBeGreaterThan(mood);
    const firm = borrowers(g).find((b) => b.kind === 'company');
    if (firm) expect(railStep(after, { type: 'lend', kind: 'company', borrower: firm.id, amount: 10_000, rate: 0.06, years: 2 }).loansOut).toHaveLength(2);
  });
});
