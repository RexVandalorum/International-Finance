import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { boardFit, corpBoardPlan, planIdle, railBoardPlan } from './boardHire';
import { officersOf } from './corpOfficers';
import { candidates, PATIENCE, POSTS, type Executive } from './executives';
import { officerBullets } from './officerBullets';
import { newRailGame, railStep, type RailGameState } from './railGame';

const SCENARIO = 'trunk-lines-1865';

function running(seed = 4): RailGameState {
  const g = structuredClone(newRailGame(SCENARIO, seed));
  g.companies['harlem']!.controller = PLAYER;
  g.holdings['harlem'] = Math.round(g.companies['harlem']!.shares * 0.3);
  g.cash = 5_000_000;
  return g;
}

const man = (post: Executive['post'], extra: Partial<Executive> = {}): Executive =>
  ({ name: `Test ${post}`, post, temper: 'fair', skill: 0.6, salary: 16_000, patience: PATIENCE, hired: 1865, age: 45, years: 20, traits: [], ...extra });

describe('the board hires a team', () => {
  it('fills every empty office of a road', () => {
    let g = running();
    g.companies['harlem']!.execs = {};
    const plan = railBoardPlan(g, 'harlem', 'improve');
    expect(plan.every((m) => m.hire && !m.out)).toBe(true);
    g = railStep(g, { type: 'boardHire', railroad: 'harlem', brief: 'improve' });
    for (const p of POSTS) expect(g.companies['harlem']!.execs?.[p]).toBeDefined();
    // Asked again, the same board keeps the men it chose.
    expect(planIdle(railBoardPlan(g, 'harlem', 'improve'))).toBe(true);
    expect(railStep(g, { type: 'boardHire', railroad: 'harlem', brief: 'improve' })).toBe(g);
  });

  it('weighs men by the instruction', () => {
    const lavish = man('superintendent', { temper: 'lavish', skill: 0.8, salary: 20_000 });
    const hard = man('superintendent', { temper: 'hard-driver', skill: 0.45, salary: 11_000, traits: ['closeFisted'] });
    expect(boardFit(lavish, 'improve', 'road', 16_000)).toBeGreaterThan(boardFit(hard, 'improve', 'road', 16_000));
    expect(boardFit(hard, 'cut', 'road', 16_000)).toBeGreaterThan(boardFit(lavish, 'cut', 'road', 16_000));
    const fair = man('superintendent');
    expect(boardFit(fair, 'steady', 'road', 16_000)).toBeGreaterThan(boardFit(lavish, 'steady', 'road', 16_000));
  });

  it('dismisses a sitting man who falls short, with severance, and leaves your own posts alone', () => {
    let g = running();
    const c = g.companies['harlem']!;
    c.execs = { superintendent: man('superintendent', { temper: 'lavish', skill: 0.3, salary: 30_000, traits: ['bottle'] }) };
    g = railStep(g, { type: 'takePost', railroad: 'harlem', post: 'president' });
    const treasury = g.companies['harlem']!.treasury;
    const plan = railBoardPlan(g, 'harlem', 'cut');
    expect(plan.find((m) => m.post === 'president')!.self).toBe(true);
    expect(plan.find((m) => m.post === 'superintendent')!.out?.name).toBe('Test superintendent');
    g = railStep(g, { type: 'boardHire', railroad: 'harlem', brief: 'cut' });
    expect(g.companies['harlem']!.execs!.president!.self).toBe(true);
    expect(g.companies['harlem']!.execs!.superintendent!.name).not.toBe('Test superintendent');
    expect(g.companies['harlem']!.treasury).toBeLessThan(treasury);
  });

  it('hires a works team', () => {
    let g = running();
    g = railStep(g, { type: 'foundWorks', kind: 'colliery', city: 'harrisburg' });
    const id = g.industries![0]!.id;
    expect(corpBoardPlan(g, 'works', id, 'cut').every((m) => m.hire)).toBe(true);
    g = railStep(g, { type: 'corpBoardHire', kind: 'works', id, brief: 'cut' });
    expect(Object.keys(officersOf(g, 'works', id) ?? {})).toHaveLength(4);
  });

  it('gives every candidate two to four lines', () => {
    const g = running();
    for (const post of POSTS) for (const k of candidates(g, 'harlem', post)) {
      for (const kind of ['road', 'works', 'line'] as const) {
        const lines = officerBullets(k, kind);
        expect(lines.length).toBeGreaterThanOrEqual(2);
        expect(lines.length).toBeLessThanOrEqual(4);
      }
    }
  });
});
