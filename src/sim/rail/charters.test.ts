import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { charteredStates, chartersNeeded, charterSupport, officialsOf, voteCharter } from './charters';
import { BUDGETS, LOBBYISTS } from './lobbyist';
import { newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function founded(home?: string, seed = 4): { g: RailGameState; id: string } {
  const g = railStep(newRailGame(SCENARIO, seed), { type: 'found', name: 'Lake Erie & Western Railroad', capital: 800_000, publicShares: 2_000, home });
  return { g, id: g.founded[0]!.id };
}

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

describe('charters by state', () => {
  it('lets a road build at once inside a state it is chartered in', () => {
    const { g, id } = founded('Ohio');
    expect([...charteredStates(g, id)]).toEqual(['Ohio']);
    expect(chartersNeeded(g, id, 'toledo', 'cleveland')).toEqual([]);
    const next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'cleveland' });
    expect(next.projects.find((p) => p.railroad === id)!.stage).toBe('building');
  });

  it('needs a new charter to cross a state line', () => {
    const { g, id } = founded('Ohio');
    expect(chartersNeeded(g, id, 'toledo', 'detroit')).toEqual(['Michigan']);
    const next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    const p = next.projects.find((x) => x.railroad === id)!;
    expect(p.stage).toBe('charter');
    expect(p.states).toEqual(['Michigan']);
  });

  it('counts the states a road already runs in as chartered', () => {
    const g = newRailGame(SCENARIO, 4);
    expect(charteredStates(g, 'pennsylvania').has('Pennsylvania')).toBe(true);
  });

  it('holds a weak charter for hearings, then passes it with conditions rather than refusing', () => {
    const { g, id } = founded('Ohio');
    const next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    const p = structuredClone(next.projects.find((x) => x.railroad === id)!);
    p.opposition = 0.5;
    const rng = new Rng(1);
    expect(voteCharter(next, p, rng)).toBe('delayed');
    const cost = p.cost;
    const second = voteCharter(next, p, rng);
    expect(['conditions', 'granted']).toContain(second);
    if (second === 'conditions') expect(p.cost).toBeGreaterThan(cost);
  });

  it('grants the state charter when the line is passed', () => {
    const { g, id } = founded('Ohio');
    let next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    next = run(next, 5);
    const p = next.projects.find((x) => x.railroad === id);
    if (p?.stage === 'building' || next.built.some((b) => b.railroad === id)) expect(charteredStates(next, id).has('Michigan')).toBe(true);
  });

  it('moves officials by temper, and a principled one exposes a bribe', () => {
    const { g, id } = founded('Ohio');
    let next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    const p = next.projects.find((x) => x.railroad === id)!;
    const before = charterSupport(next, p);
    const [governor, speaker] = officialsOf('Michigan');
    expect(governor!.temper).toBe('principled');
    next = railStep(next, { type: 'workOfficial', project: p.id, official: speaker!.id, move: 'cajole' });
    const after = next.projects.find((x) => x.id === p.id)!;
    expect(charterSupport(next, after)).toBeGreaterThan(before);
    expect(after.cost).toBeGreaterThan(p.cost);
    const notoriety = next.notoriety;
    next = railStep(next, { type: 'workOfficial', project: p.id, official: governor!.id, move: 'bribe' });
    expect(next.notoriety).toBeGreaterThan(notoriety + 5);
    expect(railStep(next, { type: 'workOfficial', project: p.id, official: governor!.id, move: 'lobby' })).toBe(next);
  });

  it('keeps a lobbyist on budget who lifts every pending charter', () => {
    const { g, id } = founded('Ohio');
    let next = railStep(g, { type: 'charter', railroad: id, from: 'toledo', to: 'detroit' });
    next = railStep(next, { type: 'hireLobbyist', id: 'weed' });
    next = railStep(next, { type: 'lobbyBudget', tier: 'generous' });
    const cash = next.cash;
    const after = run(next, 1);
    expect(after.cash).toBeLessThanOrEqual(cash - BUDGETS.generous.monthly - LOBBYISTS.weed.salary + 1);
    const p = after.projects.find((x) => x.railroad === id);
    if (p?.stage === 'charter') expect(p.support ?? 0).toBeGreaterThan(0);
    expect(railStep(after, { type: 'hireLobbyist', id: null }).lobbyHire).toBeUndefined();
  });
});
