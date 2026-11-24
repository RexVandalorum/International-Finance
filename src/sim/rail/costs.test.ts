import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { costBreakdown, DEPARTMENTS, runningWageShare } from './costs';
import { OPERATING_LABOR_SHARE } from './labor';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('working expenses', () => {
  for (const scenario of ['trunk-lines-1865', 'railway-mania-1844', 'indiana-1840']) {
    it(`adds back up to the accounts in ${scenario}`, () => {
      const g = run(newRailGame(scenario, 3), 13);
      for (const rr of worldOf(g).scenario.railroads) {
        const c = g.companies[rr.id]!;
        const b = costBreakdown(g, rr.id);
        expect(b.months).toBe(Math.min(12, c.results.length));
        if (b.expenses <= 0) continue;
        const total = b.departments.reduce((s, d) => s + d.amount, 0);
        expect(Math.abs(total - b.expenses)).toBeLessThan(b.expenses * 0.002 + 24);
        for (const d of b.departments) expect(Math.abs(d.lines.reduce((s, l) => s + l.amount, 0) - d.amount)).toBeLessThan(1);
        for (const d of b.departments) {
          const w = d.lines.find((l) => l.wages)!;
          if (w.crafts) expect(Math.abs(w.crafts.reduce((s, k) => s + k.payroll, 0) - w.amount)).toBeLessThan(1);
        }
        expect(b.men).toBeGreaterThan(0);
        expect(b.wages / b.expenses).toBeGreaterThan(0.45);
        expect(b.wages / b.expenses).toBeLessThan(0.7);
      }
    });
  }

  it('lists every head of the report, with fuel and rails counted out', () => {
    const g = run(newRailGame('trunk-lines-1865', 3), 12);
    const id = worldOf(g).scenario.railroads[0]!.id;
    const b = costBreakdown(g, id);
    expect(b.departments.map((d) => d.id)).toEqual(DEPARTMENTS);
    const lines = b.departments.flatMap((d) => d.lines);
    expect(lines.find((l) => l.id === 'fuel')?.quantity?.unit).toBe('tons of coal');
    expect(lines.find((l) => l.id === 'rails')?.quantity?.amount).toBeGreaterThan(0);
    expect(lines.find((l) => l.id === 'ties')?.quantity?.unit).toBe('ties');
  });

  it('burns wood in the forties and coke in Britain', () => {
    const indiana = run(newRailGame('indiana-1840', 3), 12);
    const iid = Object.keys(indiana.companies).find((k) => indiana.companies[k]!.results.some((r) => r.expenses > 0));
    if (iid) expect(costBreakdown(indiana, iid).departments.flatMap((d) => d.lines).find((l) => l.id === 'fuel')?.quantity?.unit).toBe('cords of wood');
    const mania = run(newRailGame('railway-mania-1844', 3), 12);
    const mid = Object.keys(mania.companies).find((k) => mania.companies[k]!.results.some((r) => r.expenses > 0))!;
    const b = costBreakdown(mania, mid);
    expect(b.departments[1]!.label).toBe('Locomotive Power');
    expect(b.departments.flatMap((d) => d.lines).find((l) => l.id === 'fuel')?.quantity?.unit).toBe('tons of coke');
  });

  it('puts the wage share where the wage lever moves it', () => {
    expect(runningWageShare(0)).toBeCloseTo(OPERATING_LABOR_SHARE);
    expect(runningWageShare(0.2)).toBeGreaterThan(OPERATING_LABOR_SHARE);
    expect(runningWageShare(-0.2)).toBeLessThan(OPERATING_LABOR_SHARE);
  });
});
