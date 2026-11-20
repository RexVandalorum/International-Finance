import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { borrowerReport, borrowers, lendingEarned, noteYearly } from './lending';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => {
  let g = structuredClone(newRailGame(trunkLines1865.id, 9, { baron: 'vanderbilt' }));
  g.cash = 5_000_000;
  g = railStep(g, { type: 'endTurn' });
  g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('lending: the books and the interest', () => {
  it('reports a road, a government and a company asking to borrow', () => {
    const g = fresh();
    for (const kind of ['road', 'government', 'company'] as const) {
      const b = borrowers(g).find((x) => x.kind === kind);
      if (!b) continue;
      const r = borrowerReport(g, kind, b.id);
      expect(r.title.length).toBeGreaterThan(0);
      expect(r.lines.some((l) => l.label === 'Owes you already')).toBe(true);
      if (kind === 'road') expect(r.lines.some((l) => /Gross receipts/.test(l.label))).toBe(true);
      if (kind === 'company') expect(r.lines.some((l) => l.label === 'Share price')).toBe(true);
    }
  });

  it('shows the yearly interest of a note and counts what it has paid to date', () => {
    let g = fresh();
    const b = borrowers(g).find((x) => x.kind === 'road')!;
    g.loanRequests = [{ id: 1, kind: 'road', borrower: b.id, amount: 100_000, rate: 0.07, years: 2, months: 3, why: 'for a test' }];
    g = railStep(g, { type: 'lend', request: 1, amount: 100_000 });
    const note = g.loansOut![0]!;
    expect(noteYearly(note)).toBeCloseTo(7_000);
    for (let k = 0; k < 3; k++) g = railStep(g, { type: 'endTurn' });
    const paid = g.loansOut?.[0]?.earned ?? 0;
    if (g.loansOut?.length && !g.loansOut[0]!.frozen) {
      expect(paid).toBeCloseTo(3 * (100_000 * 0.07) / 12);
      expect(lendingEarned(g)).toBeCloseTo(paid);
      expect(borrowerReport(g, 'road', b.id).lines.find((l) => l.label === 'Owes you already')!.value).toMatch(/100,000/);
    }
  });
});
