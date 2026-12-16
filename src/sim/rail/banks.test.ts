import { describe, expect, it } from 'vitest';
import { bankOffer, BANKS, bankById, bondLife } from './banks';
import { bankOffers, newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';
const strong = { operatingIncome: 3_000_000, bondInterest: 300_000, amount: 1_000_000, market: 1, buildingLeft: 0, constructionBonds: 0 };
const thin = { ...strong, operatingIncome: 600_000 };
const building = { ...strong, operatingIncome: 0, buildingLeft: 4_000_000 };

function mine(seed = 5): RailGameState {
  const g = newRailGame(SCENARIO, seed);
  g.companies['harlem']!.controller = 'player';
  g.companies['harlem']!.stakes = {};
  g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.6);
  return g;
}

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('banking houses', () => {
  it('price the same issue differently', () => {
    const rates = BANKS.map((b) => bankOffer(b, strong, 1868, 1)?.rate);
    expect(new Set(rates).size).toBeGreaterThan(2);
    expect(bankOffer(bankById('brown')!, strong, 1868, 1)!.rate).toBeLessThan(bankOffer(bankById('winslow')!, strong, 1868, 1)!.rate);
  });

  it('lets the western bankers lend where the careful ones will not', () => {
    expect(bankOffer(bankById('brown')!, thin, 1868, 1)).toBeNull();
    expect(bankOffer(bankById('winslow')!, thin, 1868, 1)).not.toBeNull();
  });

  it('leaves construction bonds to the houses that sell them', () => {
    expect(bankOffer(bankById('drexel')!, building, 1868, 1)).toBeNull();
    const cooke = bankOffer(bankById('cooke')!, building, 1868, 1)!;
    expect(cooke.security).toBe('construction');
    expect(cooke.rate).toBeLessThan(bankOffer(bankById('fisk')!, building, 1868, 1)!.rate);
  });

  it('opens and closes houses with the times', () => {
    expect(bankOffer(bankById('kuhn')!, strong, 1866, 1)).toBeNull();
    expect(bankOffer(bankById('kuhn')!, strong, 1868, 1)).not.toBeNull();
    expect(bankOffer(bankById('cooke')!, strong, 1873, 10)).toBeNull();
  });

  it('records the issue and keeps the commission', () => {
    const g = mine();
    const offers = bankOffers(g, 'harlem', 500_000).filter((o) => o.offer);
    expect(offers.length).toBeGreaterThan(0);
    const { bank, offer } = offers[0]!;
    const before = g.companies['harlem']!;
    const after = railStep(g, { type: 'issueBonds', railroad: 'harlem', amount: 500_000, bank: bank.id }).companies['harlem']!;
    expect(after.treasury - before.treasury).toBeCloseTo(500_000 * (1 - bank.commission), 0);
    expect(after.issues).toEqual([{ bank: bank.id, amount: 500_000, rate: offer!.rate, year: g.year + bank.term, month: g.month, sinking: bank.sinking }]);
  });

  it('retires bonds through the sinking fund', () => {
    let g = run(mine(), 6);
    g.companies['harlem']!.treasury = 2_000_000;
    const offer = bankOffers(g, 'harlem', 500_000).find((o) => o.offer && o.bank.sinking > 0);
    expect(offer?.offer).not.toBeNull();
    g = railStep(g, { type: 'issueBonds', railroad: 'harlem', amount: 500_000, bank: offer!.bank.id });
    const bonds = g.companies['harlem']!.bonds;
    g = run(g, 12);
    expect(g.companies['harlem']!.issues![0]!.amount).toBeLessThan(500_000);
    expect(g.companies['harlem']!.bonds).toBeLessThan(bonds);
  });

  it('refunds or repays an issue when it falls due', () => {
    let g = mine();
    g = railStep(g, { type: 'issueBonds', railroad: 'harlem', amount: 500_000, bank: 'fisk' });
    // Bring the maturity forward so the test doesn't have to play fifteen years.
    const issue = g.companies['harlem']!.issues![0]!;
    issue.year = g.year;
    issue.month = g.month;
    const next = run(g, 1);
    const after = next.companies['harlem']!.issues ?? [];
    const refunded = after.some((i) => i.year > g.year);
    expect(refunded || after.length === 0).toBe(true);
    expect(next.archive[0]!.items.concat(next.news).some((n) => /bonds/.test(n.text))).toBe(true);
  });
});

describe('bondLife', () => {
  it('sums interest and principal to the due date with no sinking fund', () => {
    const life = bondLife({ amount: 1_000_000, rate: 0.06, sinking: 0, due: { year: 1875, month: 3 } }, 1870, 3);
    expect(life.months).toBe(60);
    expect(life.interestYear).toBeCloseTo(60_000);
    expect(life.sinkingYear).toBe(0);
    expect(life.interestToDue!).toBeCloseTo(300_000);
    expect(life.paidToDue!).toBeCloseTo(1_300_000);
  });

  it('pays less interest when a sinking fund retires principal', () => {
    const life = bondLife({ amount: 1_000_000, rate: 0.06, sinking: 0.02, due: { year: 1875, month: 3 } }, 1870, 3);
    expect(life.sinkingYear).toBeGreaterThan(19_000);
    expect(life.sinkingYear).toBeLessThan(20_001);
    expect(life.interestToDue!).toBeLessThan(300_000);
  });

  it('has no life totals when the due date is unknown', () => {
    const life = bondLife({ amount: 500_000, rate: 0.07, sinking: 0 }, 1870, 1);
    expect(life.months).toBeNull();
    expect(life.paidToDue).toBeNull();
    expect(life.interestYear).toBeCloseTo(35_000);
  });
});
