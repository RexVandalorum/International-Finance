import { describe, expect, it } from 'vitest';
import { newRailGame, railNetWorth, railStep, RAIL_SCENARIOS, type RailGameState } from './railGame';
import { buildReport } from './report';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { worthSnap } from './worthBook';

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

function play(g: RailGameState, months: number, every?: (g: RailGameState, m: number) => RailGameState): RailGameState {
  for (let m = 0; m < months; m++) {
    if (every) g = every(g, m);
    g = railStep(g, { type: 'endTurn' });
  }
  return g;
}

describe('the book behind the net worth', () => {
  it('adds its lines up to the net worth in every scenario', () => {
    for (const s of RAIL_SCENARIOS) {
      const g = play(newRailGame(s.id, 3), 4);
      expect(sum(Object.values(worthSnap(g).parts))).toBeCloseTo(railNetWorth(g), 2);
    }
  }, 60_000);

  it('accounts for every dollar of each line over a quarter', () => {
    const roads = Object.keys(newRailGame(trunkLines1865.id, 7).companies);
    let g = play(newRailGame(trunkLines1865.id, 7), 3);
    g = play(g, 3, (s, m) => {
      const id = roads[m % roads.length]!;
      let t = railStep(s, { type: 'buy', railroad: id, shares: 100 });
      if (m === 2) t = railStep(t, { type: 'sell', railroad: roads[0]!, shares: 40 });
      return t;
    });
    const r = buildReport(g, 3);
    const byId = Object.fromEntries(r.worthLines.map((l) => [l.id, l]));
    expect(sum(r.worthLines.map((l) => l.now))).toBeCloseTo(r.worth, 0);
    expect(sum(r.worthLines.map((l) => l.before))).toBeCloseTo(r.worthBefore, 0);
    for (const l of r.worthLines) {
      expect(l.changes).not.toBeNull();
      expect(sum(l.changes!.map((c) => c.amount))).toBeCloseTo(l.now - l.before, 0);
    }
    // Cash is booked by what moved it, with nothing left over.
    const cash = byId['cash']!.changes!;
    expect(cash.some((c) => c.label === 'Not itemised')).toBe(false);
    expect(cash.some((c) => c.label.startsWith('Bought shares in the'))).toBe(true);
    expect(cash.some((c) => c.label.startsWith('Sold shares in the'))).toBe(true);
    // The shares show the buying apart from the market's doing.
    const shares = byId['shares']!.changes!;
    expect(shares.some((c) => c.label.startsWith('Bought') && c.detail?.includes('100 shares'))).toBe(true);
    expect(shares.some((c) => c.label.startsWith('Sold') && c.detail?.includes('40 shares'))).toBe(true);
  });

  it('says plainly when the books do not go back far enough', () => {
    const g = play(newRailGame(trunkLines1865.id, 2), 2);
    delete g.worthBook;
    const r = buildReport(g, 1);
    expect(r.worthLines.every((l) => l.changes === null)).toBe(true);
  });
});
