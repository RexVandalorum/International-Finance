import { describe, expect, it } from 'vitest';
import { BOARD, PLAYER } from './control';
import { newRailGame, railStep, receivershipLimit, worldOf, type RailGameState } from './railGame';
import { SALVAGE } from './wrecking';

const SCENARIO = 'trunk-lines-1865';
const ROAD = 'columbus-indianapolis';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** Your road, with a new line half built, about to go to a receiver. */
function breaking(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 1));
  const c = g.companies[ROAD]!;
  c.controller = PLAYER;
  g.holdings[ROAD] = Math.round(c.shares * 0.6);
  g.projects.push({ id: 'p-test', railroad: ROAD, from: 'richmond-in', to: 'indianapolis', miles: 70, cost: 2_000_000, spent: 1_000_000, stage: 'building', monthsLeft: 0 });
  c.treasury = -receivershipLimit(c) - 50_000;
  return g;
}

describe('construction under a receiver', () => {
  it('stands where it stopped while the road is in receivership', () => {
    const g = run(breaking(), 1);
    expect(g.companies[ROAD]!.receivership).toBeGreaterThan(0);
    const p = g.projects.find((x) => x.id === 'p-test');
    expect(p).toBeDefined();
    const later = run(g, 4);
    expect(later.projects.find((x) => x.id === 'p-test')!.spent).toBe(p!.spent);
  });

  it('is taken up by the independent board when the road is reorganised', () => {
    const g = structuredClone(run(breaking(), 1));
    const c = g.companies[ROAD]!;
    c.receivership = 1;
    const out = run(g, 1);
    const oc = out.companies[ROAD]!;
    expect(oc.receivership).toBe(0);
    expect(oc.controller).toBe(BOARD);
    const p = out.projects.find((x) => x.id === 'p-test')!;
    expect(p.owner).toBe(BOARD);
    expect(out.news.some((n) => /takes up the work its receiver left standing/.test(n.text))).toBe(true);
    // The new board pays the contractors and the work goes on.
    const funded = structuredClone(out);
    funded.companies[ROAD]!.treasury = 5_000_000;
    const next = run(funded, 1);
    expect(next.projects.find((x) => x.id === 'p-test')?.spent ?? Infinity).toBeGreaterThan(p.spent);
  });
});

describe('a road beyond saving', () => {
  it('is wound up when it has not covered its running expenses in a year', () => {
    const g = structuredClone(run(breaking(), 1));
    const c = g.companies[ROAD]!;
    c.receivership = 1;
    c.results = c.results.map((r) => ({ ...r, gross: 10_000, expenses: 400_000 }));
    g.bondsHeld = { [ROAD]: { face: 100_000, cost: 60_000, of: c.bonds } };
    const cash = g.cash;
    const out = run(g, 1);
    expect(out.companies[ROAD]).toBeUndefined();
    expect(out.wound).toContain(ROAD);
    expect(worldOf(out).network.railroads.has(ROAD)).toBe(false);
    expect(out.projects.some((p) => p.railroad === ROAD)).toBe(false);
    expect(out.holdings[ROAD]).toBeUndefined();
    expect(out.bondsHeld?.[ROAD]).toBeUndefined();
    expect(out.news.some((n) => /wound up/.test(n.text))).toBe(true);
    // The salvage on your bonds came in (the month's other dealings aside).
    expect(out.cash - cash).toBeGreaterThan(100_000 * SALVAGE - 50_000);
    // And the game goes on without it.
    expect(() => run(out, 2)).not.toThrow();
  });
});
