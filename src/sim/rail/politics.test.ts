import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { aidFor, effectiveMood, GRANGER_CAP, LEGISLATURES, relativeRateCap } from './politics';
import { relativeRate } from './rivals';
import { newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('legislatures and Congress', () => {
  it('starts every legislature at its own mood', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(effectiveMood(g, 'Pennsylvania')).toBeCloseTo(LEGISLATURES['Pennsylvania']!.base);
    expect(g.tariff).toBe('war');
  });

  it('sells a whole session, and the notoriety that goes with it', () => {
    const g = newRailGame(SCENARIO, 1);
    const b = railStep(g, { type: 'buyLegislature', legislature: 'New York' });
    expect(b.cash).toBe(g.cash - LEGISLATURES['New York']!.price);
    expect(b.notoriety).toBeGreaterThan(g.notoriety);
    expect(effectiveMood(b, 'New York')).toBe(1);
    expect(effectiveMood(run(b, 13), 'New York')).toBeLessThan(1);
  });

  it('passes your charters in a legislature you own', () => {
    let passed = 0;
    for (let seed = 1; seed <= 4; seed++) {
      let g = railStep(newRailGame(SCENARIO, seed), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 600_000, publicShares: 4_000 });
      const id = g.founded[0]!.id;
      g = railStep(g, { type: 'buyLegislature', legislature: 'Ohio' });
      g = run(railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'cleveland' }), 2);
      if (g.projects.some((p) => p.railroad === id && p.stage === 'building')) passed++;
    }
    expect(passed).toBe(4);
  });

  it('votes aid bonds in the western states, but not in a panic', () => {
    const g = newRailGame(SCENARIO, 1);
    expect(aidFor(g, 'toledo', 'detroit', 60)).toBeGreaterThan(0);
    expect(aidFor(g, 'albany', 'syracuse', 100)).toBe(0);
    expect(aidFor({ ...g, creditCrunch: 5 }, 'toledo', 'detroit', 60)).toBe(0);
  });

  it('passes a Granger law in Illinois when the farmers have their way', () => {
    let g = newRailGame(SCENARIO, 1);
    g = { ...g, year: 1872, month: 1, legislatures: { ...g.legislatures, Illinois: { mood: -0.5, lobbied: 0, bought: 0 } } };
    g = run(g, 1);
    expect(g.legislatures['Illinois']!.granger).toBe(true);
    const chicago = Object.keys(g.companies).find((id) => relativeRateCap(g, id) === GRANGER_CAP);
    expect(chicago).toBeDefined();
    expect(relativeRate(g, chicago!)).toBeLessThanOrEqual(GRANGER_CAP + 1e-9);
    g.companies[chicago!]!.controller = PLAYER;
    const set = railStep(g, { type: 'setRates', railroad: chicago!, index: 1.3 });
    expect(relativeRate(set, chicago!)).toBeCloseTo(GRANGER_CAP);
  });

});
