import { describe, expect, it } from 'vitest';
import { RETIRE_PREMIUM } from './banks';
import { countVotes } from './control';
import { bestBankRate, DIRECTOR, directorLoansOwed, directorRate, disaffection, FAIR_RATE_MARGIN } from './directorLoans';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';
const ID = 'ny-central';

function yours(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 2));
  g.companies[ID]!.controller = 'player';
  g.cash = 1_000_000;
  return g;
}

const fair = (g: RailGameState, amount: number) => ({ type: 'lendToRoad' as const, railroad: ID, amount, rate: directorRate(g.companies[ID]!), commission: 0, months: 60 });

describe('a director\'s loan to a road you run', () => {
  it('moves your cash into the treasury and onto the road\'s bonded debt, at the rate you set', () => {
    const g = yours();
    const c = g.companies[ID]!;
    const worth = railNetWorth(g);
    const next = railStep(g, fair(g, 250_000));
    const n = next.companies[ID]!;
    expect(next.cash).toBe(g.cash - 250_000);
    expect(n.treasury).toBeCloseTo(c.treasury + 250_000, 0);
    expect(n.bonds).toBeCloseTo(c.bonds + 250_000, 0);
    const issue = n.issues!.at(-1)!;
    expect(issue.bank).toBe(DIRECTOR);
    expect(issue.rate).toBe(directorRate(c));
    expect(issue.year * 12 + issue.month).toBe(g.year * 12 + g.month + 60);
    expect(n.bondInterest).toBeCloseTo(c.bondInterest + 250_000 * issue.rate, 0);
    expect(directorLoansOwed(next)).toBe(250_000);
    expect(railNetWorth(next)).toBeCloseTo(worth, 0);
    expect(next.notoriety).toBe(g.notoriety);
  });

  it('keeps a commission back from the money you put up, and sets a six-month term', () => {
    const g = yours();
    const next = railStep(g, { ...fair(g, 100_000), commission: 0.04, months: 6 });
    expect(next.cash).toBe(g.cash - 96_000);
    const issue = next.companies[ID]!.issues!.at(-1)!;
    expect(issue.amount).toBe(100_000);
    expect(issue.year * 12 + issue.month).toBe(g.year * 12 + g.month + 6);
    expect(next.notoriety).toBe(g.notoriety);
  });

  it('refuses a road you do not run, too small a sum, more than you have, or terms out of bounds', () => {
    const g = yours();
    expect(railStep(g, { ...fair(g, 100_000), railroad: 'erie' })).toBe(g);
    expect(railStep(g, fair(g, 5_000))).toBe(g);
    expect(railStep(g, fair(g, 2_000_000))).toBe(g);
    expect(railStep(g, { ...fair(g, 100_000), rate: 0.26 })).toBe(g);
    expect(railStep(g, { ...fair(g, 100_000), commission: 0.11 })).toBe(g);
    expect(railStep(g, { ...fair(g, 100_000), months: 7 })).toBe(g);
    expect(railStep(g, { ...fair(g, 100_000), rate: 0 })).not.toBe(g);
    expect(railStep(g, { ...fair(g, 100_000), rate: 0.25, commission: 0.1, months: 360 })).not.toBe(g);
  });

  it('calls a rate well over the banks\' or a fat commission self-dealing: notoriety, and the shareholders turn', () => {
    const g = yours();
    const bank = bestBankRate(g, ID, 100_000);
    expect(bank).not.toBeNull();
    const within = railStep(g, { ...fair(g, 100_000), rate: bank! + FAIR_RATE_MARGIN });
    expect(within.notoriety).toBe(g.notoriety);
    const dear = railStep(g, { ...fair(g, 100_000), rate: bank! + 0.05 });
    expect(dear.notoriety).toBeGreaterThan(g.notoriety);
    expect(disaffection(dear.companies[ID]!)).toBeGreaterThan(0);
    expect(countVotes(dear, ID).loyalty).toBeLessThan(countVotes(g, ID).loyalty);
    const fee = railStep(g, { ...fair(g, 100_000), commission: 0.08 });
    expect(fee.notoriety).toBeGreaterThan(g.notoriety);
    expect(fee.news.some((x) => x.kind === 'scandal')).toBe(true);
    // The shareholders forget, a little each month.
    const later = railStep(dear, { type: 'endTurn' });
    expect(disaffection(later.companies[ID]!)).toBeLessThan(disaffection(dear.companies[ID]!));
  });

  it('pays you the principal when it falls due', () => {
    let g = railStep(yours(), fair(yours(), 100_000));
    const n = g.companies[ID]!.issues!.length;
    const issue = g.companies[ID]!.issues![n - 1]!;
    g.companies[ID]!.issues![n - 1] = { ...issue, year: g.year, month: g.month };
    const bonds = g.companies[ID]!.bonds;
    g = railStep(g, { type: 'endTurn' });
    expect(g.companies[ID]!.issues!.some((i) => i.bank === DIRECTOR)).toBe(false);
    expect(g.companies[ID]!.bonds).toBeLessThan(bonds - 99_000);
    expect(directorLoansOwed(g)).toBe(0);
    expect(g.news.some((x) => x.text.includes('repays your loan'))).toBe(true);
  });

  it('pays you the premium when the road calls the loan in early', () => {
    const g = railStep(yours(), fair(yours(), 100_000));
    const index = g.companies[ID]!.issues!.length - 1;
    g.companies[ID]!.treasury = 5_000_000;
    const next = railStep(g, { type: 'retireBonds', railroad: ID, issue: index, amount: 100_000 });
    expect(next.cash).toBeCloseTo(g.cash + 100_000 * (1 + RETIRE_PREMIUM), 0);
    expect(directorLoansOwed(next)).toBe(0);
  });
});
