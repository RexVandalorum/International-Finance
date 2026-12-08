import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { PLAYER } from './control';
import { favoursMonth, iousIn, REFUSE_MOOD } from './favours';
import { stateMoveProblem } from './stateBills';

function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 9);
  g.cash = 5_000_000;
  g.year = 1870;
  g.companies.erie!.controller = PLAYER;
  g.companies.erie!.treasury = 1_000_000;
  return g;
}

describe('favours', () => {
  it('members of a house where you run track ask favours', () => {
    const g = game();
    const rng = new Rng(5);
    for (let i = 0; i < 120 && !g.favours?.asks.length; i++) favoursMonth(g, rng, []);
    expect(g.favours!.asks[0]!.body).toBe('New York');
  });

  it('a granted favour is a debt you call in on a bill, once', () => {
    const g = game();
    g.favours = { asks: [{ id: 1, body: 'New York', member: 'Hon. X', kind: 'nephew', months: 3 }], ious: [], next: 2 };
    g.stateBills = { open: [{ id: 'railTax', body: 'New York', support: 0, monthsLeft: 5 }], waiting: {} };
    expect(stateMoveProblem(g, 'New York', 'callIn')).toMatch(/owes/);
    const n = railStep(g, { type: 'favour', id: 1, grant: true });
    expect(iousIn(n, 'New York')).toBe(1);
    expect(n.cash).toBeLessThan(g.cash);
    const c = railStep(n, { type: 'stateBill', body: 'New York', move: 'callIn', side: -1 });
    expect(c.stateBills!.open[0]!.support).toBeLessThan(0);
    expect(iousIn(c, 'New York')).toBe(0);
  });

  it('a refusal cools the house', () => {
    const g = game();
    g.favours = { asks: [{ id: 1, body: 'New York', member: 'Hon. X', kind: 'depot', months: 3 }], ious: [], next: 2 };
    const n = railStep(g, { type: 'favour', id: 1, grant: false });
    expect(n.legislatures['New York']!.mood).toBeCloseTo(g.legislatures['New York']!.mood - REFUSE_MOOD);
    expect(n.favours!.asks).toHaveLength(0);
  });
});
