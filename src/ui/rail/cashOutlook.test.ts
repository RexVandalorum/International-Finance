import { describe, expect, it } from 'vitest';
import { newRailGame, railStep } from '../../sim/rail/railGame';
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
  it('counts what your works clear, a little either way, and your rents', () => {
    const g = structuredClone(newRailGame('trunk-lines-1865', 271));
    g.cash = 5_000_000;
    g.cashBook = [];
    const before = cashOutlook(g, 1);
    let h = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'pottsville' });
    h = railStep(h, { type: 'buyLots', city: 'chicago', units: 5 } as never);
    const w = h.industries![0]!;
    w.building = 0;
    // Held by you with no company between, as on the maps without them.
    delete w.co;
    expect(cashOutlook(structuredClone(h), 1).works).toBe(0);
    w.books = [1000, 3000, 2000].map((net, i) => ({ year: 1865, month: i + 1, tons: 0, revenue: 0, freight: 0, inputs: 0, wages: 0, upkeep: 0, net }));
    const o = cashOutlook(h, 1);
    expect(o.works).toBe(2000);
    expect(o.worksSwing).toBeGreaterThanOrEqual(300);
    expect(o.months[0]!.high - o.months[0]!.low).toBeCloseTo(2 * o.worksSwing);
    expect((o.months[0]!.high + o.months[0]!.low) / 2 - h.cash).toBeCloseTo((before.months[0]!.low - g.cash) + 2000 + o.rents);
  });
});
