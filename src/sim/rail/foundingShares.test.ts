import { describe, expect, it } from 'vitest';
import { bondSizes, leveragePremium } from './building';
import { bankOffers, bondRoom, foundingProblem, newRailGame, PAR, railStep } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

describe('setting a new road\'s shares and your part of them', () => {
  const g0 = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });

  it('lets you take as little as 5% of the stock', () => {
    // 10,000 shares worth $1,000,000 at par; you take 500 of them.
    expect(foundingProblem(g0, 'Small Stake Railroad', 500 * PAR, 9_500)).toBeNull();
    expect(foundingProblem(g0, 'Small Stake Railroad', 400 * PAR, 9_600)).toMatch(/5%/);
    const id = `own-${g0.nextId}`;
    const g = railStep(g0, { type: 'found', name: 'Small Stake Railroad', capital: 500 * PAR, publicShares: 9_500 });
    expect(g.companies[id]!.shares).toBe(10_000);
    expect(g.holdings[id]).toBe(500);
    expect(g.cash).toBe(g0.cash - 50_000);
  });

  it('wants at least 10,000 shares, $1,000,000 at par', () => {
    expect(foundingProblem(g0, 'Tiny Railroad', 5_000 * PAR, 4_900)).toMatch(/10,000 shares/);
    expect(foundingProblem(g0, 'Tiny Railroad', 5_000 * PAR, 5_000)).toBeNull();
  });

  it('lets a $1,000,000 road borrow no more than its charter allows', () => {
    const id = `own-${g0.nextId}`;
    const g = railStep(g0, { type: 'found', name: 'Million Dollar Railroad', capital: 1_000 * PAR, publicShares: 9_000, route: { from: 'toledo', to: 'fort-wayne' } });
    const c = g.companies[id]!;
    expect(c.shares * PAR).toBe(1_000_000);
    expect(bondRoom(c)).toBe(2_000_000);
    expect(bondSizes(bondRoom(c)).at(-1)).toBe(2_000_000);
    expect(bondSizes(bondRoom(c))).not.toContain(5_000_000);
    // Past the charter month only the charter's room is left.
    const later = structuredClone(g);
    later.month = later.month === 12 ? 1 : later.month + 1;
    if (later.month === 1) later.year++;
    expect(bankOffers(later, id, 5_000_000).every((o) => !o.offer)).toBe(true);
  });

  it('charges more for bonds beyond the share capital', () => {
    expect(leveragePremium(1_000_000, 800_000)).toBe(0);
    expect(leveragePremium(1_000_000, 1_500_000)).toBeCloseTo(0.0075);
    expect(leveragePremium(1_000_000, 2_000_000)).toBeCloseTo(0.015);
    const id = `own-${g0.nextId}`;
    const g = railStep(g0, { type: 'found', name: 'Million Dollar Railroad', capital: 1_000 * PAR, publicShares: 9_000, route: { from: 'toledo', to: 'fort-wayne' } });
    const rate = (amount: number) => Math.min(...bankOffers(g, id, amount).flatMap((o) => (o.offer ? [o.offer.rate] : [])));
    expect(rate(500_000)).toBeLessThan(rate(1_500_000));
  });
});
