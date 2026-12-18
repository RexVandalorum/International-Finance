import { describe, expect, it } from 'vitest';
import { bankOffers, bondRoom, newRailGame, PAR, payContract, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const founded = (): { g: RailGameState; id: string } => {
  const g0 = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
  const id = `own-${g0.nextId}`;
  const g = railStep(g0, { type: 'found', name: 'Thin Capital Railroad', capital: 500_000, home: 'Ohio', publicShares: 5_000, route: { from: 'new-york', to: 'philadelphia' } });
  return { g: structuredClone(g), id };
};

describe('the charter limit on bonds', () => {
  it('allows bonds up to twice the share capital, and no house takes more', () => {
    const { g, id } = founded();
    const c = g.companies[id]!;
    // A month after the charter, when the promoter's charter credit is spent.
    c.charteredAt! -= 1;
    expect(bondRoom(c)).toBe(2 * c.shares * PAR - c.bonds);
    expect(bankOffers(g, id, bondRoom(c)).some((o) => o.offer)).toBe(true);
    expect(bankOffers(g, id, bondRoom(c) + 100_000).some((o) => o.offer)).toBe(false);
  });

  it('pays the contractors in cash for any bonds past the limit', () => {
    const { g, id } = founded();
    const c = g.companies[id]!;
    c.bonds = 2 * c.shares * PAR - 10_000;
    const treasury = c.treasury;
    payContract(g, id, { contractor: 'local', mix: { cash: 0, bonds: 1, stock: 0 } } as never, 100_000);
    // Never past the limit; what is not given in bonds (past the limit, or that no house would take) is paid in cash.
    expect(c.bonds).toBeLessThanOrEqual(2 * c.shares * PAR);
    expect(treasury - c.treasury + (c.bonds - (2 * c.shares * PAR - 10_000))).toBe(100_000);
  });

  it('leaves every road in the opening within its limit', () => {
    const g = newRailGame(trunkLines1865.id, 3, { baron: 'vanderbilt' });
    for (const c of Object.values(g.companies)) expect(c.bonds).toBeLessThanOrEqual(2 * c.shares * PAR / (c.split ?? 1) + 1);
  });
});

describe('the Street on debt-heavy stock', () => {
  it('asks more of the earnings as bonds crowd out the stock', async () => {
    const { debtRisk, fairPrice } = await import('./railGame');
    const { g, id } = founded();
    const c = g.companies[id]!;
    c.bonds = 0;
    expect(debtRisk(c)).toBe(1);
    // The test road from the bug report: 7,000 shares and four and a half million in bonds.
    c.shares = 7_000;
    c.bonds = 4_500_000;
    expect(debtRisk(c)).toBeCloseTo(1.66, 1);
    c.results = Array.from({ length: 12 }, () => ({ net: 680_000 / 12, gross: 0, expenses: 0, interest: 0 })) as never;
    expect(fairPrice(c, 1)).toBeLessThan(700);
  });
});
