import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { illicitSince, noteIllicit } from './illicit';
import { budgetAt, budgetOf, budgetSpec, LOBBY_SPEND_MAX, LOBBYISTS, lobbyCost } from './lobbyist';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { buildReport } from './report';
import { trunkLines1865 } from './scenarios/trunkLines1865';

function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 10);
  g.cash = 5_000_000;
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('the lobbyist spending slider', () => {
  it('sets any sum, clamped, and prices risk and odds between the tiers', () => {
    let g = railStep(game(), { type: 'hireLobbyist', id: 'ward' });
    g = railStep(g, { type: 'lobbySpend', amount: 5_500 });
    expect(lobbyCost(g)).toBe(LOBBYISTS.ward.salary + 5_500);
    expect(budgetOf(g)).toBe('lavish');
    const s = budgetSpec(g);
    expect(s.risk).toBeGreaterThan(0.01);
    expect(s.risk).toBeLessThan(0.03);
    expect(s.odds).toBeCloseTo(0.65, 5);
    g = railStep(g, { type: 'lobbySpend', amount: 1e9 });
    expect(budgetSpec(g).monthly).toBe(LOBBY_SPEND_MAX);
    expect(budgetAt(0).risk).toBe(0);
  });

  it('needs a man to spend it, and a tier button clears the slider', () => {
    const g = game();
    expect(railStep(g, { type: 'lobbySpend', amount: 2_000 })).toBe(g);
    let h = railStep(g, { type: 'hireLobbyist', id: 'ward' });
    h = railStep(h, { type: 'lobbySpend', amount: 2_000 });
    h = railStep(h, { type: 'lobbyBudget', tier: 'generous' });
    expect(lobbyCost(h)).toBe(LOBBYISTS.ward.salary + 3_000);
  });
});

describe('illicit income in the report', () => {
  it('tallies what schemes paid you over the period', () => {
    const g = game();
    noteIllicit(g, 'milking', 12_000);
    noteIllicit(g, 'ring', 30_000);
    noteIllicit(g, 'pools', -500);
    expect(illicitSince(g, g).map((l) => l.id)).toEqual(['ring', 'milking']);
    const r = buildReport(g, 3);
    expect(r.illicit.reduce((s, l) => s + l.amount, 0)).toBe(42_000);
  });
});
