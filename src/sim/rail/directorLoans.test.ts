import { describe, expect, it } from 'vitest';
import { RETIRE_PREMIUM } from './banks';
import { DIRECTOR, DIRECTOR_TERM, directorLoansOwed, directorRate } from './directorLoans';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';
const ID = 'ny-central';

function yours(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 2));
  g.companies[ID]!.controller = 'player';
  g.cash = 1_000_000;
  return g;
}

describe('a director\'s loan to a road you run', () => {
  it('moves your cash into the treasury and onto the road\'s bonded debt, at its own bond rate', () => {
    const g = yours();
    const c = g.companies[ID]!;
    const worth = railNetWorth(g);
    const next = railStep(g, { type: 'lendToRoad', railroad: ID, amount: 250_000 });
    const n = next.companies[ID]!;
    expect(next.cash).toBe(g.cash - 250_000);
    expect(n.treasury).toBeCloseTo(c.treasury + 250_000, 0);
    expect(n.bonds).toBeCloseTo(c.bonds + 250_000, 0);
    const issue = n.issues!.at(-1)!;
    expect(issue.bank).toBe(DIRECTOR);
    expect(issue.rate).toBe(directorRate(c));
    expect(issue.year).toBe(g.year + DIRECTOR_TERM);
    expect(n.bondInterest).toBeCloseTo(c.bondInterest + 250_000 * issue.rate, 0);
    expect(directorLoansOwed(next)).toBe(250_000);
    // Money moved from pocket to note: what you are worth hardly moves (the road's share price is untouched).
    expect(railNetWorth(next)).toBeCloseTo(worth, 0);
  });

  it('refuses a road you do not run, too small a sum, or more than you have', () => {
    const g = yours();
    expect(railStep(g, { type: 'lendToRoad', railroad: 'erie', amount: 100_000 })).toBe(g);
    expect(railStep(g, { type: 'lendToRoad', railroad: ID, amount: 5_000 })).toBe(g);
    expect(railStep(g, { type: 'lendToRoad', railroad: ID, amount: 2_000_000 })).toBe(g);
  });

  it('pays you interest each month and the principal when it falls due', () => {
    let g = railStep(yours(), { type: 'lendToRoad', railroad: ID, amount: 100_000 });
    const issue = g.companies[ID]!.issues!.at(-1)!;
    const n = g.companies[ID]!.issues!.length;
    // Bring the due date to the month now closing.
    g.companies[ID]!.issues![n - 1] = { ...issue, year: g.year, month: g.month };
    const before = g.cash;
    const bonds = g.companies[ID]!.bonds;
    g = railStep(g, { type: 'endTurn' });
    expect(g.companies[ID]!.issues!.some((i) => i.bank === DIRECTOR)).toBe(false);
    expect(g.companies[ID]!.bonds).toBeLessThan(bonds - 99_000);
    expect(directorLoansOwed(g)).toBe(0);
    expect(g.news.some((x) => x.text.includes('repays your loan'))).toBe(true);
    // Principal and a month's interest came in, whatever else the month brought.
    expect(g.cash).toBeGreaterThan(before + 100_000 - 50_000);
  });

  it('pays you the premium when the road calls the loan in early', () => {
    const g = railStep(yours(), { type: 'lendToRoad', railroad: ID, amount: 100_000 });
    const index = g.companies[ID]!.issues!.length - 1;
    g.companies[ID]!.treasury = 5_000_000;
    const next = railStep(g, { type: 'retireBonds', railroad: ID, issue: index, amount: 100_000 });
    expect(next.cash).toBeCloseTo(g.cash + 100_000 * (1 + RETIRE_PREMIUM), 0);
    expect(directorLoansOwed(next)).toBe(0);
  });
});
