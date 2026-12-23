import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, receivershipLimit, type RailGameState } from './railGame';
import { liveWarnings, receiverForecast, receiverRemedies, SAFE_SHARE, treasurerSight, type ReceiverWarning } from './receiverWatch';

const SCENARIO = 'trunk-lines-1865';
const ID = 'ny-central';

function yours(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 2));
  g.companies[ID]!.controller = 'player';
  g.cash = 5_000_000;
  return g;
}

/** A road losing so much a month that it will pass its limit at the next settlement. */
function sinking(g: RailGameState): ReceiverWarning {
  const c = g.companies[ID]!;
  const limit = receivershipLimit(c);
  c.treasury = -0.8 * limit;
  g.receiverWarnings = [{ railroad: ID, flow: -0.4 * limit, turn: g.worthHistory.length }];
  return g.receiverWarnings[0]!;
}

describe('the treasurer\'s warning of a receivership', () => {
  it('is written at the settlement when a road you run will pass its limit next month', () => {
    const g = yours();
    const c = g.companies[ID]!;
    const limit = receivershipLimit(c);
    c.treasury = -0.75 * limit;
    c.cashFlow = [-0.5 * limit, -0.5 * limit];
    const next = railStep(g, { type: 'endTurn' });
    const w = liveWarnings(next);
    expect(w.map((x) => x.railroad)).toContain(ID);
    expect(next.news.some((n) => n.railroad === ID && /receiver unless money is found/.test(n.text))).toBe(true);
  });

  it('says nothing of a road with money in the till, or of one you do not run', () => {
    const g = yours();
    g.companies[ID]!.treasury = 2_000_000;
    const other = Object.keys(g.companies).find((id) => id !== ID)!;
    g.companies[other]!.treasury = -receivershipLimit(g.companies[other]!) * 0.99;
    g.companies[other]!.cashFlow = [-1e9];
    const next = railStep(g, { type: 'endTurn' });
    expect(liveWarnings(next)).toEqual([]);
  });

  it('lapses after the month it was written for', () => {
    const g = yours();
    sinking(g);
    expect(liveWarnings(g)).toHaveLength(1);
    g.worthHistory.push(0);
    expect(liveWarnings(g)).toEqual([]);
  });

  it('recommends remedies each sized to carry the road through, and each does', () => {
    const g = yours();
    const w = sinking(g);
    const f = receiverForecast(g, w)!;
    expect(f.debt).toBeGreaterThan(f.limit);
    const remedies = receiverRemedies(g, w);
    expect(remedies.map((r) => r.kind)).toEqual(expect.arrayContaining(['bonds', 'lend']));
    for (const r of remedies.filter((x) => x.covers)) {
      const after = railStep(g, r.action);
      expect(after, r.kind).not.toBe(g);
      const f2 = receiverForecast(after, w)!;
      expect(f2.gap, r.kind).toBe(0);
      expect(f2.debt).toBeLessThanOrEqual(SAFE_SHARE * f2.limit + 1);
    }
  });

  it('counts the half-year dividend, and passing it as a remedy', () => {
    const g = yours();
    g.month = 6;
    const c = g.companies[ID]!;
    c.parRate = 0.08;
    const w = sinking(g);
    const f = receiverForecast(g, w)!;
    expect(f.dividend).toBeCloseTo(4 * c.shares, 0);
    const pass = receiverRemedies(g, w).find((r) => r.kind === 'dividend')!;
    expect(pass.amount).toBe(Math.round(f.dividend));
    const after = railStep(g, pass.action);
    expect(receiverForecast(after, w)!.dividend).toBe(0);
  });
});

function treasurer(g: RailGameState, skill: number): void {
  const c = g.companies[ID]!;
  c.execs = { ...c.execs, treasurer: { name: 'Mr. Ledger', post: 'treasurer', temper: 'steady', skill, salary: 8000, patience: 3, hired: g.year } };
}

describe('how far ahead the treasurer sees', () => {
  it('runs from four months for a first-rate man to one for a poor one or none', () => {
    const g = yours();
    treasurer(g, 0.9);
    expect(treasurerSight(g.companies[ID]!)).toBe(4);
    treasurer(g, 0.7);
    expect(treasurerSight(g.companies[ID]!)).toBe(3);
    treasurer(g, 0.35);
    expect(treasurerSight(g.companies[ID]!)).toBe(1);
    delete g.companies[ID]!.execs!.treasurer;
    expect(treasurerSight(g.companies[ID]!)).toBe(1);
  });

  it('a good treasurer warns of a slow bleed months ahead, a poor one only in the last month', () => {
    const setUp = (skill: number) => {
      const g = yours();
      treasurer(g, skill);
      const c = g.companies[ID]!;
      const limit = receivershipLimit(c);
      // Out of the red now, but losing about two fifths of the limit a month: past it in three months.
      c.treasury = 0;
      c.cashFlow = [-0.6 * limit, -0.6 * limit];
      return railStep(g, { type: 'endTurn' });
    };
    const good = liveWarnings(setUp(0.9)).find((w) => w.railroad === ID);
    expect(good?.danger).toBe(true);
    expect(good!.ahead).toBe(4);
    const poor = liveWarnings(setUp(0.35)).find((w) => w.railroad === ID);
    expect(poor).toBeUndefined();
  });

  it('stops the clock when the danger is first seen and again in the last month, not in between', () => {
    const g = yours();
    treasurer(g, 0.9);
    const w = sinking(g);
    w.ahead = 4;
    const c = g.companies[ID]!;
    const limit = receivershipLimit(c);
    c.treasury = -0.2 * limit;
    c.cashFlow = [-0.35 * limit, -0.35 * limit, -0.35 * limit];
    g.receiverWarnings = [{ ...w, danger: true, pop: true, turn: g.worthHistory.length }];
    const next = railStep(g, { type: 'endTurn' });
    const again = next.receiverWarnings?.find((x) => x.railroad === ID);
    expect(again?.danger).toBe(true);
    expect(receiverForecast(next, again!)!.months).toBeGreaterThan(1);
    expect(again!.pop).toBe(false);
    expect(liveWarnings(next).some((x) => x.railroad === ID)).toBe(false);
  });

  it('writes once of bonds coming due within his sight, and counts them if the house will not refund', () => {
    const g = yours();
    treasurer(g, 0.9);
    const c = g.companies[ID]!;
    c.treasury = 3_000_000;
    c.cashFlow = [0, 0];
    // Falls due three months after the month the settlement opens.
    const at = g.year * 12 + g.month - 1 + 3;
    const issue = { bank: 'nobody', lender: 'Messrs. Gold', amount: 500_000, rate: 0.07, year: Math.floor(at / 12), month: (at % 12) + 1, sinking: 0 };
    c.issues = [...(c.issues ?? []), issue];
    const next = railStep(g, { type: 'endTurn' });
    const w = liveWarnings(next).find((x) => x.railroad === ID)!;
    expect(w.dues?.map((d) => d.holder)).toEqual(['Messrs. Gold']);
    expect(w.dues![0]!.refunded).toBe(false);
    expect(next.news.some((n) => n.railroad === ID && /Messrs\. Gold fall due/.test(n.text))).toBe(true);
    const f = receiverForecast(next, w)!;
    expect(f.due).toBe(500_000);
    // Not again the month after.
    const later = railStep(next, { type: 'endTurn' });
    expect(later.receiverWarnings?.find((x) => x.railroad === ID)?.dues).toBeUndefined();
  });

  it('says nothing of bonds due past his sight', () => {
    const g = yours();
    treasurer(g, 0.35);
    const c = g.companies[ID]!;
    c.treasury = 3_000_000;
    c.cashFlow = [0, 0];
    const at = g.year * 12 + g.month - 1 + 3;
    c.issues = [{ bank: 'nobody', lender: 'Messrs. Gold', amount: 500_000, rate: 0.07, year: Math.floor(at / 12), month: (at % 12) + 1, sinking: 0 }];
    const next = railStep(g, { type: 'endTurn' });
    expect(liveWarnings(next).find((x) => x.railroad === ID)).toBeUndefined();
  });
});
