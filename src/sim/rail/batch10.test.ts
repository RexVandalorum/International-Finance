import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { PLAYER } from './control';
import { federalMonth } from './federal';
import {
  BUDGET_ORDER, BUDGETS, debates, isTarget, LOBBYIST_ORDER, LOBBYISTS, lobbyCost, lobbyistMonth, lobbyShares, lobbyTargets, presetBodies, projectCost, projectProblem, PROJECTS, PROJECT_ORDER,
} from './lobbyist';
import { influence } from './lobbying';
import { CONGRESS } from './politics';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';

/** A rich game with you running the Erie, through New York, Pennsylvania and Ohio. */
function game(): RailGameState {
  const g = newRailGame(trunkLines1865.id, 10);
  g.cash = 5_000_000;
  g.companies.erie!.controller = PLAYER;
  return g;
}

describe('hiring a lobbyist', () => {
  it('offers a handful of men with different skills and salaries', () => {
    expect(LOBBYIST_ORDER.length).toBeGreaterThanOrEqual(4);
    const salaries = new Set(LOBBYIST_ORDER.map((id) => LOBBYISTS[id].salary));
    expect(salaries.size).toBeGreaterThan(2);
  });

  it('pays his salary on top of the budget, and the budget has five tiers', () => {
    expect(BUDGET_ORDER.map((t) => BUDGETS[t].monthly)).toEqual([0, 1_000, 3_000, 8_000, 15_000]);
    let g = railStep(game(), { type: 'hireLobbyist', id: 'ward' });
    g = railStep(g, { type: 'lobbyBudget', tier: 'lavish' });
    expect(lobbyCost(g)).toBe(LOBBYISTS.ward.salary + 8_000);
    const next = structuredClone(g);
    lobbyistMonth(next, new Rng(1), []);
    expect(next.cash).toBe(g.cash - lobbyCost(g));
  });

  it('cannot set a budget without a man to spend it', () => {
    const g = game();
    expect(railStep(g, { type: 'lobbyBudget', tier: 'lavish' })).toBe(g);
  });
});

describe('where he works', () => {
  it('presets tick the capitols they cover, and a tick by hand overrides them', () => {
    let g = railStep(game(), { type: 'hireLobbyist', id: 'weed' });
    g = railStep(g, { type: 'lobbyPreset', preset: 'chartered', on: false });
    g = railStep(g, { type: 'lobbyPreset', preset: 'pending', on: false });
    expect(lobbyTargets(g)).toEqual([]);
    g = railStep(g, { type: 'lobbyPreset', preset: 'chartered', on: true });
    const mine = presetBodies(g, 'chartered');
    expect(mine).toContain('New York');
    expect(lobbyTargets(g)).toEqual(expect.arrayContaining(mine));
    g = railStep(g, { type: 'lobbyTarget', body: 'New York', on: false });
    expect(isTarget(g, 'New York')).toBe(false);
    g = railStep(g, { type: 'lobbyTarget', body: 'Missouri', on: true });
    expect(isTarget(g, 'Missouri')).toBe(true);
    // Turning the preset off and on again puts its states back under it.
    g = railStep(g, { type: 'lobbyPreset', preset: 'chartered', on: false });
    g = railStep(g, { type: 'lobbyPreset', preset: 'chartered', on: true });
    expect(isTarget(g, 'New York')).toBe(true);
    const exp = presetBodies(g, 'expansion');
    expect(exp.every((s) => !mine.includes(s))).toBe(true);
    expect(presetBodies(g, 'congress')).toEqual([CONGRESS]);
  });

  it('builds friends where he spends, faster where his agents are', () => {
    const run = (id: 'weed' | 'beckwith') => {
      let g = railStep(game(), { type: 'hireLobbyist', id });
      g = railStep(g, { type: 'lobbyBudget', tier: 'extraordinary' });
      g = railStep(g, { type: 'lobbyPreset', preset: 'pending', on: false });
      const rng = new Rng(2);
      for (let i = 0; i < 6; i++) lobbyistMonth(g, rng, []);
      return g;
    };
    const weed = run('weed');
    const beck = run('beckwith');
    expect(lobbyShares(weed).has('New York')).toBe(true);
    expect(influence(weed, 'New York')).toBeGreaterThan(influence(beck, 'New York'));
  });

  it('works Congress, leaning the bills your way', () => {
    let g = game();
    g.year = 1871;
    for (let i = 0; i < 3; i++) federalMonth(g, new Rng(i), []);
    g = railStep(g, { type: 'hireLobbyist', id: 'ward' });
    g = railStep(g, { type: 'lobbyBudget', tier: 'extraordinary' });
    g = railStep(g, { type: 'lobbyPreset', preset: 'congress', on: true });
    const before = g.federal!.bills.map((b) => b.support);
    const next = structuredClone(g);
    lobbyistMonth(next, new Rng(5), []);
    expect(influence(next, CONGRESS)).toBeGreaterThan(0);
    expect(next.federal!.bills.some((b, i) => b.support !== before[i])).toBe(true);
  });
});

describe('special projects', () => {
  it('has more of them, for the states and for Congress', () => {
    expect(PROJECT_ORDER.length).toBeGreaterThanOrEqual(8);
    expect(PROJECT_ORDER.some((k) => PROJECTS[k].where === 'congress')).toBe(true);
  });

  it('are paid now and done next month', () => {
    let g = railStep(game(), { type: 'hireLobbyist', id: 'weed' });
    expect(projectProblem(game(), { kind: 'taxRelief', state: 'New York' })).toMatch(/Hire/);
    const cost = projectCost({ kind: 'taxRelief', state: 'New York' });
    const before = g.cash;
    g = railStep(g, { type: 'lobbyOrder', kind: 'taxRelief', state: 'New York' });
    expect(g.cash).toBe(before - cost);
    expect(g.lobbyOrders).toHaveLength(1);
    for (let seed = 1; seed < 40; seed++) {
      const next = structuredClone(g);
      const news: RailNews[] = [];
      lobbyistMonth(next, new Rng(seed), news);
      expect(next.lobbyOrders).toHaveLength(0);
      if (next.lobbyGains?.['New York']?.taxRelief) return;
    }
    throw new Error('never came off');
  });

  it('a Congress project needs a bill and a side', () => {
    const g = railStep(game(), { type: 'hireLobbyist', id: 'ward' });
    expect(projectProblem(g, { kind: 'buyVotes', state: CONGRESS })).toMatch(/bill/);
    expect(projectProblem(g, { kind: 'buyVotes', state: 'Ohio' })).toMatch(/Congress/);
  });
});

describe('the debates', () => {
  it('lists charters and bills, each with the project to open', () => {
    const g = game();
    g.year = 1871;
    for (let i = 0; i < 3; i++) federalMonth(g, new Rng(i), []);
    g.projects.push({ id: 'px', railroad: 'erie', owner: 'gould', from: 'buffalo', to: 'cleveland', miles: 180, cost: 3_000_000, spent: 0, stage: 'charter', monthsLeft: 3, states: ['Ohio'] });
    const list = debates(g);
    expect(list.some((d) => d.kind === 'charter' && d.body === 'Ohio' && d.project === 'blockCharter' && d.projectId === 'px')).toBe(true);
    expect(list.some((d) => d.kind === 'bill' && d.body === CONGRESS && d.project === 'buyVotes')).toBe(true);
    expect(list.some((d) => d.kind === 'granger')).toBe(true);
  });
});
