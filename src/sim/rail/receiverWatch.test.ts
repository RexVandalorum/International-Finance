import { describe, expect, it } from 'vitest';
import { newRailGame, railStep, receivershipLimit, type RailGameState } from './railGame';
import { liveWarnings, receiverForecast, receiverRemedies, SAFE_SHARE, type ReceiverWarning } from './receiverWatch';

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
