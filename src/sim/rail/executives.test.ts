import { describe, expect, it } from 'vitest';
import { attention, candidates, learnedSkill, leverHolder, MAX_POSTS, PATIENCE, POSTS, postsHeld, SAFETY, SELF_FULL, STOCK, takePostProblem, type Post } from './executives';
import { bondTerms, newRailGame, railStep, type RailGameState } from './railGame';
import { PLAYER } from './control';

const SCENARIO = 'trunk-lines-1865';

function run(state: RailGameState, turns: number): RailGameState {
  let s = state;
  for (let i = 0; i < turns && !s.finished; i++) s = railStep(s, { type: 'endTurn' });
  return s;
}

/** A game where you run the Harlem. */
function running(seed = 4): RailGameState {
  const g = newRailGame(SCENARIO, seed);
  g.companies['harlem']!.controller = PLAYER;
  return g;
}

/** Hire the candidate for a post with the given temper, if this year's list has one. */
function hireTemper(g: RailGameState, post: 'president' | 'superintendent' | 'engineer', temper: string): RailGameState | null {
  for (let year = 0; year < 6; year++) {
    const s = { ...g, year: g.year + year };
    const i = candidates(s, 'harlem', post).findIndex((c) => c.temper === temper);
    if (i >= 0) return { ...railStep(s, { type: 'hire', railroad: 'harlem', post, candidate: i }), year: g.year };
  }
  return null;
}

describe('executives and levers', () => {
  it('offers the same three candidates all year', () => {
    const g = running();
    expect(candidates(g, 'harlem', 'president')).toEqual(candidates(g, 'harlem', 'president'));
    expect(candidates(g, 'harlem', 'president')).toHaveLength(3);
  });

  it('leaves every lever to you until you hire someone', () => {
    const g = running();
    expect(leverHolder(g.companies['harlem']!, 'rates')).toBeNull();
    const after = run(railStep(g, { type: 'setRates', railroad: 'harlem', index: 1.2 }), 1);
    expect(after.companies['harlem']!.rateIndex).toBe(1.2);
  });

  it('lets an executive run their levers by their temper', () => {
    const g = hireTemper(running(), 'president', 'gouger');
    expect(g).not.toBeNull();
    const c = run(g!, 1).companies['harlem']!;
    expect(c.rateIndex).toBe(1.15);
    expect(c.execs!.president!.name).toBeTruthy();
  });

  it('pays executives from the treasury', () => {
    const g = running();
    const hired = railStep(g, { type: 'hire', railroad: 'harlem', post: 'treasurer', candidate: 0 });
    const salary = hired.companies['harlem']!.execs!.treasurer!.salary;
    const a = run(g, 1).companies['harlem']!.treasury;
    const b = run(hired, 1).companies['harlem']!.treasury;
    expect(a - b).toBeCloseTo(salary / 12, 0);
  });

  it('lets you overrule, and they resign if you keep at it', () => {
    let g = hireTemper(running(), 'engineer', 'skimper')!;
    g = railStep(g, { type: 'setMaintenance', railroad: 'harlem', policy: 'improve' });
    expect(leverHolder(g.companies['harlem']!, 'maintenance')).toBeNull();
    expect(run(g, 1).companies['harlem']!.maintenance).toBe('improve');
    // Hand it back and they take over again.
    g = railStep(g, { type: 'handBack', railroad: 'harlem', lever: 'maintenance' });
    expect(run(g, 1).companies['harlem']!.maintenance).toBe('defer');
    for (let i = 0; i < PATIENCE; i++) {
      g = railStep(g, { type: 'setSafety', railroad: 'harlem', safety: 'thorough' });
      g = railStep(g, { type: 'handBack', railroad: 'harlem', lever: 'safety' });
    }
    expect(g.companies['harlem']!.execs?.engineer).toBeUndefined();
    expect(g.news.some((n) => n.text.includes('resigns'))).toBe(true);
  });

  it('leaves when you lose the line', () => {
    let g = railStep(running(), { type: 'hire', railroad: 'harlem', post: 'counsel', candidate: 0 });
    g.companies['harlem']!.controller = 'vanderbilt';
    expect(run(g, 1).companies['harlem']!.execs?.counsel).toBeUndefined();
  });

  it('makes rolling stock and safety matter', () => {
    expect(STOCK.ample.revenue).toBeGreaterThan(STOCK.short.revenue);
    expect(SAFETY.thorough.wreck).toBeLessThan(SAFETY.cheap.wreck);
    const g = running();
    const short = run(railStep(g, { type: 'setStock', railroad: 'harlem', stock: 'short' }), 1).companies['harlem']!.results.at(-1)!;
    const ample = run(railStep(g, { type: 'setStock', railroad: 'harlem', stock: 'ample' }), 1).companies['harlem']!.results.at(-1)!;
    expect(ample.gross).toBeGreaterThan(short.gross);
  });

  it('gives cheaper bonds with a treasurer', () => {
    const g = running();
    const hired = railStep(g, { type: 'hire', railroad: 'harlem', post: 'treasurer', candidate: 0 });
    const before = bondTerms(g, 'harlem', 200_000);
    const after = bondTerms(hired, 'harlem', 200_000);
    if (before && after) expect(after.rate).toBeLessThan(before.rate);
  });
});

const ID = 'harlem';
const mine = () => {
  const g = running();
  g.holdings[ID] = Math.ceil(g.companies[ID]!.shares * 0.6);
  return g;
};
const take = (g: RailGameState, post: Post, railroad = ID) => railStep(g, { type: 'takePost', railroad, post });

describe('taking a post yourself', () => {
  it('pays you the salary from the treasury and leaves the levers to you', () => {
    const g = take(mine(), 'president');
    const c = g.companies[ID]!;
    expect(c.execs?.president?.self).toBe(true);
    expect(leverHolder(c, 'rates')).toBeNull();
    const before = g.cash;
    const after = railStep(g, { type: 'setRates', railroad: ID, index: 1.1 });
    expect(after.companies[ID]!.execs?.president).toBeDefined();
    const ran = run(after, 1);
    expect(ran.cash).toBeGreaterThan(before);
    expect(ran.companies[ID]!.rateIndex).toBeCloseTo(1.1);
  });

  it('gets better with months in the job', () => {
    const g = take(mine(), 'superintendent');
    const start = g.companies[ID]!.execs!.superintendent!.skill;
    const later = run(g, 24);
    expect(later.experience?.superintendent).toBe(24);
    expect(later.companies[ID]!.execs!.superintendent!.skill).toBeGreaterThan(start);
    expect(learnedSkill(later, 'superintendent')).toBeLessThanOrEqual(0.85);
  });

  it('spreads thin past three posts and stops at six', () => {
    let g = mine();
    for (const p of POSTS) g = take(g, p);
    expect(postsHeld(g)).toHaveLength(5);
    expect(attention(5)).toBeCloseTo(SELF_FULL / 5);
    expect(g.companies[ID]!.execs!.president!.skill).toBeLessThan(learnedSkill(g, 'president'));
    const other = Object.keys(g.companies).find((id) => id !== ID)!;
    g = structuredClone(g);
    g.companies[other]!.controller = PLAYER;
    g = take(g, 'president', other);
    expect(postsHeld(g)).toHaveLength(MAX_POSTS);
    expect(takePostProblem(g, other, 'engineer')).toMatch(/Give one up/);
  });

  it('steps down without severance, and blocks hiring while you hold the post', () => {
    const g = take(mine(), 'engineer');
    expect(railStep(g, { type: 'hire', railroad: ID, post: 'engineer', candidate: 0 })).toBe(g);
    const down = railStep(g, { type: 'fire', railroad: ID, post: 'engineer' });
    expect(down.companies[ID]!.execs?.engineer).toBeUndefined();
    expect(down.companies[ID]!.treasury).toBe(g.companies[ID]!.treasury);
  });
});
