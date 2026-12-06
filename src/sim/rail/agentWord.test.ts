import { describe, expect, it } from 'vitest';
import { agentsMonth, ATTORNEY_ORDER } from './agents';
import { agentJobsMonth, JOBS } from './agentJobs';
import { newRailGame, railStep, type RailGameState, type RailNews } from './railGame';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { agentWordFor } from '../../ui/rail/AgentWord';

const fresh = (): RailGameState => structuredClone(newRailGame(trunkLines1865.id, 5, { name: 'Josiah Harkness' }));

describe('word from your agents', () => {
  it("a finished job is marked as word from the man who did it", () => {
    const g = railStep(railStep({ ...fresh(), cash: 500_000 }, { type: 'hireAgent', kind: 'detective', id: 'pinkerton' }), { type: 'agentJob', job: 'sweep' });
    const news: RailNews[] = [];
    for (let k = 0; k < JOBS.sweep.months; k++) agentJobsMonth(g, news);
    expect(news.length).toBeGreaterThan(0);
    expect(news.every((n) => n.from === 'detective')).toBe(true);
  });

  it('a man who goes unpaid says so in his own name', () => {
    const hired = railStep({ ...fresh(), cash: 500_000 }, { type: 'hireAgent', kind: 'attorney', id: ATTORNEY_ORDER[0]! });
    expect(hired.agents?.attorney).toBeDefined();
    hired.cash = 0;
    const news: RailNews[] = [];
    agentsMonth(hired, news);
    expect(news[0]?.from).toBe('attorney');
  });

  it('the month carries word from your men, and only the ticked ones stop the clock', () => {
    let g = railStep({ ...fresh(), cash: 500_000 }, { type: 'hireAgent', kind: 'detective', id: 'pinkerton' });
    g = railStep(g, { type: 'agentJob', job: 'sweep' });
    let found: RailNews | undefined;
    for (let k = 0; k < JOBS.sweep.months + 1 && !found; k++) {
      g = railStep(g, { type: 'endTurn' });
      found = g.news.find((n) => n.from === 'detective');
    }
    expect(found).toBeDefined();
    const day = found!.day ?? 1;
    expect(agentWordFor(g.news, day, ['detective'])).toContain(found);
    expect(agentWordFor(g.news, day, ['press'])).not.toContain(found);
    expect(agentWordFor(g.news, day, [])).toEqual([]);
  });
});
