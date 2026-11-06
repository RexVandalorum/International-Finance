import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { adviceMonth, ADVICE_SKILL, BUSY_DENSITY } from './advice';
import { JUDGE_MONTHS, LOBBY_TIERS, lobbyistMonth, lobbyShares, orderCost, orderProblem } from './charters';
import { pullIn } from './legal';
import { densityKey } from './operations';
import { newRailGame, railStep, worldOf, type RailGameState, type RailNews } from './railGame';
import { SHELL_COST, shellCost, strikesOf } from './shell';
import { smoothPath } from '../../ui/rail/RailMap';

const SCENARIO = 'trunk-lines-1865';

function rich(): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, 3));
  g.cash = 5_000_000;
  return g;
}

describe('the lobbyist', () => {
  it('splits his budget by priority, and lifts the states he works', () => {
    let g = railStep(rich(), { type: 'hireLobbyist', tier: 'lavish' });
    g = railStep(g, { type: 'lobbyPlan', plan: [{ state: 'Ohio', priority: 'high' }, { state: 'Indiana', priority: 'low' }] });
    const shares = lobbyShares(g);
    expect(shares.get('Ohio')).toBeCloseTo(0.75);
    expect(shares.get('Indiana')).toBeCloseTo(0.25);
    const next = structuredClone(g);
    const news: RailNews[] = [];
    lobbyistMonth(next, new Rng(1), news);
    expect(next.cash).toBeLessThanOrEqual(g.cash - LOBBY_TIERS.lavish.monthly);
    const lift = (st: string) => next.legislatures![st]!.mood - g.legislatures![st]!.mood;
    expect(lift('Ohio')).toBeGreaterThan(lift('Indiana'));
    expect(lift('Indiana')).toBeGreaterThan(0);
  });

  it('runs errands: buying the judges protects you in that state', () => {
    let g = rich();
    expect(orderProblem(g, { kind: 'buyJudges', state: 'Ohio' })).toMatch(/budget/);
    g = railStep(g, { type: 'hireLobbyist', tier: 'lavish' });
    const before = g.cash;
    g = railStep(g, { type: 'lobbyOrder', kind: 'buyJudges', state: 'Ohio' });
    expect(g.cash).toBe(before - orderCost({ kind: 'buyJudges', state: 'Ohio' }));
    expect(g.lobbyOrders).toHaveLength(1);
    expect(railStep(g, { type: 'lobbyOrder', kind: 'buyJudges', state: 'Ohio' })).toBe(g);
    // Find a month it comes off and is not found out.
    for (let seed = 1; seed < 40; seed++) {
      const next = structuredClone(g);
      lobbyistMonth(next, new Rng(seed), []);
      if (next.judges?.Ohio) {
        expect(next.judges.Ohio).toBe(JUDGE_MONTHS);
        expect(pullIn(next, 'Ohio')).toBe(1);
        return;
      }
    }
    throw new Error('the judges were never bought');
  });

  it('buys votes against a rival charter', () => {
    let g = railStep(rich(), { type: 'hireLobbyist', tier: 'lavish' });
    const p = { id: 'px', railroad: 'erie', owner: 'gould', from: 'buffalo', to: 'cleveland', miles: 180, cost: 3_000_000, spent: 0, stage: 'charter' as const, monthsLeft: 3, states: ['Ohio'] };
    g.projects.push(p);
    g = railStep(g, { type: 'lobbyOrder', kind: 'blockCharter', state: 'Ohio', project: 'px' });
    expect(g.lobbyOrders?.[0]?.project).toBe('px');
    for (let seed = 1; seed < 40; seed++) {
      const next = structuredClone(g);
      lobbyistMonth(next, new Rng(seed), []);
      const q = next.projects.find((x) => x.id === 'px')!;
      if (q.blocked?.length) {
        expect(q.opposition).toBeGreaterThan(0);
        return;
      }
    }
    throw new Error('the votes were never bought');
  });
});

describe('a second construction company', () => {
  it('can be organized after an exposé, at a higher price and a harder reckoning', () => {
    let g = railStep(rich(), { type: 'organizeShell', name: 'Crédit Lacustre' });
    g.shell!.exposed = true;
    g.shell!.closedYear = g.year;
    expect(strikesOf(g)).toBe(1);
    expect(shellCost(g)).toBe(2 * SHELL_COST);
    const next = railStep(g, { type: 'organizeShell', name: 'Straw Man & Co.' });
    expect(next.shell!.name).toBe('Straw Man & Co.');
    expect(next.shell!.strikes).toBe(1);
    expect(next.pastShells![0]!.name).toBe('Crédit Lacustre');
  });
});

describe('advice from your officers', () => {
  it('a capable chief engineer asks for double track on a busy stretch, a poor one says nothing', () => {
    const g = rich();
    const id = [...worldOf(g).network.railroads.values()].find((r) => r.segments.some((s) => !s.double))!.id;
    const c = g.companies[id]!;
    c.controller = 'player';
    c.treasury = 10_000_000;
    const seg = worldOf(g).network.railroads.get(id)!.segments.find((s) => !s.double)!;
    g.density[densityKey(id, seg.from, seg.to)] = BUSY_DENSITY * 2;
    const officer = { name: 'Herman Haupt', post: 'engineer' as const, temper: 'builder', salary: 8000, patience: 3, hired: 1865 };
    const good = structuredClone(g);
    good.companies[id]!.execs = { engineer: { ...officer, skill: 0.9 } };
    const news: RailNews[] = [];
    adviceMonth(good, news);
    expect(news.some((n) => n.kind === 'advice' && n.tab === 'construction' && /second track/.test(n.text))).toBe(true);
    // He does not write again next month.
    const again: RailNews[] = [];
    good.month += 1;
    adviceMonth(good, again);
    expect(again).toHaveLength(0);
    const poor = structuredClone(g);
    poor.companies[id]!.execs = { engineer: { ...officer, skill: ADVICE_SKILL - 0.1 } };
    const quiet: RailNews[] = [];
    adviceMonth(poor, quiet);
    expect(quiet).toHaveLength(0);
  });
});

describe('the map', () => {
  it('smooths a line without sharp turns', () => {
    const gentle = smoothPath([[0, 0], [10, 0], [20, 3], [30, 9]]);
    expect(gentle.startsWith('M0.0,0.0')).toBe(true);
    expect(gentle.split('L').length).toBeGreaterThan(6);
    // A zigzag is straightened rather than drawn as an S.
    expect(smoothPath([[0, 0], [10, 0], [10, 10], [20, 10]]).split('L')).toHaveLength(2);
  });
});
