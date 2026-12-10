import { describe, expect, it } from 'vitest';
import { agentsMonth, ATTORNEYS, payOrder } from './agents';
import { GUARDS_MONTHLY } from './legal';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { liveWageWarning, wageForecast, wageNote, watchWages } from './wagesWatch';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

/** A baron keeping a great daily's man (1,000 a month), a police captain (400) and guards. */
function staffed(): RailGameState {
  let g = fresh();
  g.cash = 100_000;
  g = railStep(g, { type: 'hireAgent', kind: 'press', id: 'daily' });
  g = railStep(g, { type: 'hireAgent', kind: 'detective', id: 'captain' });
  (g.legal ??= { suits: [], warrants: [] }).guards = true;
  return g;
}

describe("the banker's warning before your men go unpaid", () => {
  it('reckons the wages in the order they are paid, and who the cash will not reach', () => {
    const g = staffed();
    g.cash = 1_200;
    const f = wageForecast(g);
    expect(f.due).toBe(1_000 + 400 + GUARDS_MONTHLY);
    expect(f.bills.map((b) => [b.post, b.unpaid])).toEqual([['press', false], ['detective', true], ['guards', true]]);
    expect(f.gap).toBe(f.due - 1_200);
  });

  it('is written at the settlement when the cash will not meet the wages, and not when it will', () => {
    const g = staffed();
    g.cash = 500;
    const news: { kind: string; text: string }[] = [];
    watchWages(g, news as never);
    expect(g.wageWarning?.turn).toBe(g.worthHistory.length + 1);
    expect(news[0]?.text).toMatch(/will not meet the wages of/);
    g.cash = 50_000;
    watchWages(g, []);
    expect(g.wageWarning).toBeUndefined();
  });

  it('stays up for its own turn, and selling enough clears the gap', () => {
    const g = staffed();
    g.cash = 500;
    g.wageWarning = { turn: g.worthHistory.length };
    expect(liveWageWarning(g)).toBeDefined();
    expect(wageForecast(g).gap).toBeGreaterThan(0);
    g.cash += wageForecast(g).gap;
    expect(wageForecast(g).gap).toBe(0);
    expect(wageForecast(g).bills.every((b) => !b.unpaid)).toBe(true);
    g.wageWarning = { turn: g.worthHistory.length - 1 };
    expect(liveWageWarning(g)).toBeUndefined();
  });

  it('is not written while the account is overdrawn: the banker already has you in hand', () => {
    const g = staffed();
    g.cash = -100;
    watchWages(g, []);
    expect(g.wageWarning).toBeUndefined();
  });

  it('offers a note sized in tens of thousands when he will lend', () => {
    const g = staffed();
    expect(wageNote(g, 0)).toBe(0);
    const n = wageNote(g, 2_500);
    expect([0, 10_000]).toContain(n);
  });

  it('pays the dearest man first, so a short purse loses the cheaper men', () => {
    let g = staffed();
    g = railStep(g, { type: 'hireAgent', kind: 'attorney', id: 'firm' });
    expect(ATTORNEYS.firm.salary).toBeGreaterThan(1_000);
    expect(payOrder(g)).toEqual(['attorney', 'press', 'detective']);
    // Enough for the law firm and the captain, not for the man on the daily between them.
    g.cash = 1_200 + 500;
    expect(wageForecast(g).bills.filter((b) => b.unpaid).map((b) => b.post)).toEqual(['press', 'guards']);
    agentsMonth(g, []);
    expect(g.agents?.attorney).toBe('firm');
    expect(g.agents?.press).toBeUndefined();
    expect(g.agents?.detective).toBe('captain');
  });

  it('runs at every settlement', () => {
    let g = staffed();
    g.cash = 0;
    g = railStep(g, { type: 'endTurn' });
    if (!g.finished) expect(!!g.wageWarning).toBe(wageForecast(g).gap > 0 && g.cash >= 0 && !g.shortfall);
  });
});
