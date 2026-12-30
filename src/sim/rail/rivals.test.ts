import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { competitors, relativeRate, standardRate } from './rivals';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you have been handed the chair of a line, for testing what rivals do to it. */
function running(id: string, seed = 1): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  const c = g.companies[id]!;
  c.controller = PLAYER;
  g.holdings[id] = Math.round(c.shares * 0.2);
  return g;
}

describe('competition between lines', () => {
  it('finds the lines that fight over the same traffic', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(competitors(g, 'harlem').map((k) => k.id)).toContain('hudson-river');
    expect(competitors(g, 'michigan-central').map((k) => k.id)).toContain('michigan-southern');
    expect(competitors(g, 'northern-central').map((k) => k.id)).not.toContain('chicago-alton');
  });
});

describe('rate wars', () => {
  it('answers your rate cuts', () => {
    let answered = false;
    for (let seed = 1; seed <= 4 && !answered; seed++) {
      // With less than half the stock you lose the road at the January meeting, before there is time for an answer.
      const mine = running('hudson-river', seed);
      const c = mine.companies['hudson-river']!;
      c.stakes = {};
      mine.holdings['hudson-river'] = Math.round(c.shares * 0.6);
      const g = railStep(mine, { type: 'setRates', railroad: 'hudson-river', index: 0.7 });
      const later = run(g, 4);
      answered = relativeRate(later, 'harlem') < 0.97;
    }
    expect(answered).toBe(true);
  });

  it('drifts back to the standard tariff in peacetime', () => {
    const g = structuredClone(newRailGame(SCENARIO, 2));
    g.companies['ccc']!.rateIndex = 0.75;
    const later = run(g, 12);
    expect(later.companies['ccc']!.rateIndex).toBeGreaterThan(0.85 * standardRate(later, 'ccc'));
  });
});

describe('pools', () => {
  function withPool(): RailGameState {
    const g = running('harlem');
    g.pools = [{ id: 'pool-test', members: ['hudson-river', 'ny-central'], invited: ['harlem'], formed: { year: 1865, month: 1 } }];
    g.companies['harlem']!.rateIndex = 0.8;
    return g;
  }

  it('lets you join and puts your rates back to the standard', () => {
    const g = railStep(withPool(), { type: 'joinPool', pool: 'pool-test', railroad: 'harlem' });
    expect(g.pools[0]!.members).toContain('harlem');
    expect(g.pools[0]!.invited).toHaveLength(0);
    expect(relativeRate(g, 'harlem')).toBeCloseTo(1, 5);
  });

  it('breaks when you cut rates inside it', () => {
    const joined = railStep(withPool(), { type: 'joinPool', pool: 'pool-test', railroad: 'harlem' });
    const cheat = railStep(joined, { type: 'setRates', railroad: 'harlem', index: 0.7 });
    const after = railStep(cheat, { type: 'endTurn' });
    expect(after.pools.find((p) => p.id === 'pool-test')).toBeUndefined();
    expect(after.news.some((n) => n.kind === 'pool' && n.text.includes('Harlem'))).toBe(true);
  });

  it('can be refused', () => {
    const g = railStep(withPool(), { type: 'declinePool', pool: 'pool-test', railroad: 'harlem' });
    expect(g.pools[0]!.invited).toHaveLength(0);
    expect(g.pools[0]!.members).not.toContain('harlem');
  });
});

describe('raids and takeovers', () => {
  it('has barons buying into lines they want', () => {
    const start = newRailGame(SCENARIO, 3);
    const g = run(start, 36);
    const outside = Object.entries(g.companies).some(([id, c]) =>
      Object.entries(c.stakes).some(([who, n]) => !(who in start.companies[id]!.stakes) && n > c.shares * 0.05));
    expect(outside).toBe(true);
  });

  it('raids your line and warns you as the stake grows', () => {
    const g = running('harlem');
    g.baronCash['thomson'] = 50_000_000;
    g.raids = { thomson: { target: 'harlem', months: 1, reported: 0 } };
    const later = run(g, 6);
    const c = later.companies['harlem']!;
    expect(c.stakes['thomson'] ?? 0).toBeGreaterThan(c.shares * 0.08);
    const all = later.archive.flatMap((a) => a.items).concat(later.news);
    expect(all.some((n) => n.kind === 'rivals' && n.text.includes('Harlem'))).toBe(true);
  });

  it('pays the barons their dividends', () => {
    // The half-year's dividends come in June.
    const g = run(newRailGame(SCENARIO, 1), 5);
    const later = run(g, 1);
    expect(later.baronCash['forbes']!).toBeGreaterThan(g.baronCash['forbes']!);
  });
});

describe('the historical calendar', () => {
  it('takes Dean Richmond out of the game in 1866', () => {
    const g = run(newRailGame(SCENARIO, 1), 22);
    expect(g.year * 12 + g.month).toBeGreaterThan(1866 * 12 + 9);
    for (const c of Object.values(g.companies)) {
      expect(c.controller).not.toBe('richmond');
      expect(c.stakes['richmond']).toBeUndefined();
    }
  });

  it('gives Gould the Erie in 1868 if Drew still has it', () => {
    let g = run(newRailGame(SCENARIO, 1), 12 * 3 + 9);
    expect([g.year, g.month]).toEqual([1868, 10]);
    const drewHadIt = g.companies['erie']!.controller === 'drew';
    g = run(g, 1);
    if (drewHadIt) expect(g.companies['erie']!.controller).toBe('gould');
  });
});
