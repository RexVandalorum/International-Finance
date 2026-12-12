import { describe, expect, it } from 'vitest';
import { DIRECTOR, directorLoansOwed, directorRate } from './directorLoans';
import { noteSaleProceeds, RESOLD } from './noteSale';
import { newRailGame, railNetWorth, railStep, type RailGameState } from './railGame';
import { bondsAvailable } from './wrecking';

const ID = 'ny-central';

function lent(amount = 250_000): RailGameState {
  const g = structuredClone(newRailGame('trunk-lines-1865', 2));
  g.companies[ID]!.controller = 'player';
  g.cash = 1_000_000;
  return railStep(g, { type: 'lendToRoad', railroad: ID, amount, rate: directorRate(g.companies[ID]!), commission: 0, months: 60 });
}
const noteIndex = (g: RailGameState) => g.companies[ID]!.issues!.findIndex((i) => i.bank === DIRECTOR);

describe('reselling a director\'s note', () => {
  it('sells the whole note to the Street: cash to you, the road owes the buyers on the same terms', () => {
    const g = lent();
    const i = noteIndex(g);
    const before = { ...g.companies[ID]!.issues![i]! };
    const got = noteSaleProceeds(g, ID, i, 250_000);
    const next = railStep(g, { type: 'sellDirectorNote', railroad: ID, index: i, face: 250_000 });
    expect(next.cash).toBe(g.cash + got);
    expect(got).toBeGreaterThan(0);
    expect(directorLoansOwed(next, ID)).toBe(0);
    const sold = next.companies[ID]!.issues![i]!;
    expect(sold.bank).toBe(RESOLD);
    expect({ amount: sold.amount, rate: sold.rate, year: sold.year, month: sold.month }).toEqual({ amount: before.amount, rate: before.rate, year: before.year, month: before.month });
    expect(next.companies[ID]!.bonds).toBe(g.companies[ID]!.bonds);
    expect(next.companies[ID]!.bondInterest).toBe(g.companies[ID]!.bondInterest);
    expect(bondsAvailable(next, ID)).toBeGreaterThan(bondsAvailable(g, ID));
    expect(railNetWorth(next)).toBeCloseTo(railNetWorth(g) - 250_000 + got, -1);
  });

  it('sells part of a note in parcels and keeps the rest yours', () => {
    const g = lent();
    const i = noteIndex(g);
    const next = railStep(g, { type: 'sellDirectorNote', railroad: ID, index: i, face: 50_000 });
    expect(directorLoansOwed(next, ID)).toBe(200_000);
    expect(next.companies[ID]!.issues!.filter((x) => x.bank === RESOLD).reduce((s, x) => s + x.amount, 0)).toBe(50_000);
  });

  it('pays you no more interest or principal on what you sold', () => {
    let g = lent();
    g = railStep(g, { type: 'sellDirectorNote', railroad: ID, index: noteIndex(g), face: 250_000 });
    expect(g.companies[ID]!.issues!.some((x) => x.bank === DIRECTOR)).toBe(false);
  });

  it('works after you lose the road, and refuses odd parcels, too much, or a note not yours', () => {
    const g = lent();
    const i = noteIndex(g);
    g.companies[ID]!.controller = 'board';
    expect(railStep(g, { type: 'sellDirectorNote', railroad: ID, index: i, face: 50_000 })).not.toBe(g);
    expect(railStep(g, { type: 'sellDirectorNote', railroad: ID, index: i, face: 15_000 })).toBe(g);
    expect(railStep(g, { type: 'sellDirectorNote', railroad: ID, index: i, face: 300_000 })).toBe(g);
    const other = g.companies[ID]!.issues!.findIndex((x) => x.bank !== DIRECTOR);
    if (other >= 0) expect(railStep(g, { type: 'sellDirectorNote', railroad: ID, index: other, face: 10_000 })).toBe(g);
  });

  it('prices a richer note higher than a poorer one', () => {
    const g = structuredClone(newRailGame('trunk-lines-1865', 2));
    g.companies[ID]!.controller = 'player';
    g.cash = 1_000_000;
    const lo = railStep(g, { type: 'lendToRoad', railroad: ID, amount: 100_000, rate: 0.02, commission: 0, months: 60 });
    const hi = railStep(g, { type: 'lendToRoad', railroad: ID, amount: 100_000, rate: 0.09, commission: 0, months: 60 });
    expect(noteSaleProceeds(hi, ID, noteIndex(hi), 100_000)).toBeGreaterThan(noteSaleProceeds(lo, ID, noteIndex(lo), 100_000));
  });
});
