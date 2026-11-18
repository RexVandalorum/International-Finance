import { describe, expect, it } from 'vitest';
import { agentProblem, agentsCost, agentsMonth, DETECTIVES, PRESS_MEN } from './agents';
import { legalChance } from './difficulty';
import { STORIES, storyCost, storyProblem } from './press';
import { newRailGame, railStep, type RailGameState } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { inPaper } from '../../ui/rail/Gazette';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('agents', () => {
  it('a story wants a newspaper man, and his terms set its price', () => {
    const g = fresh();
    g.cash = 500_000;
    expect(storyProblem(g, 'puff')).toMatch(/newspaper man/);
    const hired = railStep(g, { type: 'hireAgent', kind: 'press', id: 'daily' });
    expect(hired.agents?.press).toBe('daily');
    expect(hired.cash).toBe(g.cash - PRESS_MEN.daily.salary);
    expect(storyProblem(hired, 'puff')).toBeNull();
    expect(storyCost({ agents: { press: 'editor' } }, 'puff')).toBe(Math.round(STORIES.puff.cost * 0.75));
  });

  it('the better men need the right traits', () => {
    const g = fresh();
    g.cash = 500_000;
    g.player = { ...g.player!, traits: [] };
    expect(agentProblem(g, 'press', 'editor')).toMatch(/Showman or Friend of the legislature/);
    expect(agentProblem(g, 'detective', 'informers')).toMatch(/Speculator or Ruthless/);
    g.player = { ...g.player!, traits: ['showman'] };
    expect(agentProblem(g, 'press', 'editor')).toBeNull();
  });

  it('a detective lowers the odds a scheme comes out, and is paid each month or leaves', () => {
    const g = fresh();
    g.cash = 500_000;
    const base = legalChance(g, 0.5);
    const hired = railStep(g, { type: 'hireAgent', kind: 'detective', id: 'pinkerton' });
    expect(legalChance(hired, 0.5)).toBeCloseTo(base * DETECTIVES.pinkerton.legal);
    expect(agentsCost(hired)).toBe(DETECTIVES.pinkerton.salary);
    const broke = structuredClone(hired);
    broke.cash = 0;
    const news: RailGameState['news'] = [];
    agentsMonth(broke, news);
    expect(broke.agents?.detective).toBeUndefined();
    expect(news.some((n) => /leaves your service/.test(n.text))).toBe(true);
    const fired = railStep(hired, { type: 'hireAgent', kind: 'detective', id: null });
    expect(fired.agents?.detective).toBeUndefined();
  });
});

describe('the papers', () => {
  it('sorts the news into its papers', () => {
    expect(inPaper('digest', { kind: 'market', text: 'x' })).toBe(true);
    expect(inPaper('economic', { kind: 'market', text: 'Shares mark down' })).toBe(true);
    expect(inPaper('economic', { kind: 'scandal', text: 'x' })).toBe(false);
    expect(inPaper('capitol', { kind: 'politics', text: 'The legislature' })).toBe(true);
    expect(inPaper('muck', { kind: 'scandal', text: 'x' })).toBe(true);
  });
});
