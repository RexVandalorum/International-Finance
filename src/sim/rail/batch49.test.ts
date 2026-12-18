import { describe, expect, it } from 'vitest';
import { newRailGame, parOf, railStep, type RailGameState } from './railGame';
import { contractSplit, noteStock, stockLeft, stockProblem, STOCK_FLOOR } from './contractPaper';
import { bondOffer, CONSTRUCTION_BOND_SHARE } from './building';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const founded = (): { g: RailGameState; id: string } => {
  const g = railStep(newRailGame(trunkLines1865.id, 3), { type: 'found', name: 'Test Line', capital: 800_000, publicShares: 8_000 });
  return { g, id: g.founded[0]!.id };
};

describe('what the contractors take in paper', () => {
  it('refuses bonds no house would take, and pays them in cash', () => {
    const { g, id } = founded();
    // A month after the charter, when the promoter's charter credit is spent.
    g.companies[id]!.charteredAt! -= 1;
    const s = contractSplit(g, id, { contractor: 'local', mix: { cash: 0, bonds: 1, stock: 0 } } as never, 100_000);
    expect(s.bonds).toBe(0);
    expect(s.cash).toBe(100_000);
    expect(s.refused.bonds).toMatch(/banking house/);
  });

  it('takes stock up to half again the shares in a year, and none below the floor', () => {
    const { g, id } = founded();
    const c = g.companies[id]!;
    const left = stockLeft(g, id);
    expect(left).toBe(Math.floor(c.shares * 0.5));
    noteStock(g, c, left);
    expect(stockProblem(g, id)).toMatch(/half again/);
    const s = contractSplit(g, id, { contractor: 'local', mix: { cash: 0, bonds: 0, stock: 1 } } as never, 50_000);
    expect(s.stock).toBe(0);
    const { g: g2, id: id2 } = founded();
    g2.companies[id2]!.price = parOf(g2.companies[id2]!) * STOCK_FLOOR * 0.9;
    expect(stockProblem(g2, id2)).toMatch(/par/);
  });

  it('lends construction bonds on at most 60% of the line', () => {
    const base = { operatingIncome: 0, bondInterest: 0, market: 1, buildingLeft: 1_000_000, constructionBonds: 0 };
    expect(CONSTRUCTION_BOND_SHARE).toBe(0.6);
    expect(bondOffer({ ...base, amount: 600_000 })?.security).toBe('construction');
    expect(bondOffer({ ...base, amount: 700_000 })).toBeNull();
  });
});
