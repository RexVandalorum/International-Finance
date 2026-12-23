import { describe, expect, it } from 'vitest';
import { newRailGame } from '../../sim/rail/railGame';
import { cashOutlook, INCOME_LINES } from './cashOutlook';

describe('cash outlook', () => {
  it('runs cash down by the outgoings when nothing comes in', () => {
    const g = newRailGame('trunk-lines-1865', 271);
    g.cashBook = [];
    const o = cashOutlook(g, 3);
    const out = o.wages + o.household + o.interest;
    expect(o.income).toBe(0);
    expect(o.months[2]!.low).toBeCloseTo(g.cash - 3 * out);
    expect(o.months[2]!.high).toBeCloseTo(g.cash - 3 * out);
  });
  it('spreads income around the average of the last months', () => {
    const g = newRailGame('trunk-lines-1865', 271);
    g.cashBook = [{ year: 1864, month: 12, lines: { [INCOME_LINES[0]!]: 6000 } }, { year: 1865, month: 1, lines: {} }];
    const o = cashOutlook(g, 1);
    expect(o.income).toBe(3000);
    expect(o.months[0]!.high - o.months[0]!.low).toBeCloseTo(3000);
    expect(g.cash).toBe(newRailGame('trunk-lines-1865', 271).cash);
  });
});
