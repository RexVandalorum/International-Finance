import { agentProblem, hireAgent } from '../agents';
import { giveJob, jobProblem } from '../agentJobs';
import { runStory, storyProblem } from '../press';
import { Rng } from '../../rng';
import { type RailGameState, type RailAction } from '../railGame';

/** The agents actions: the new state, the old one when refused, or null for an action not of this kind. */
export function agentsStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'hireAgent': {
      if (action.id ? agentProblem(state, action.kind, action.id) : !state.agents?.[action.kind]) return state;
      const next = structuredClone(state);
      hireAgent(next, action.kind, action.id, next.news);
      return next;
    }
    case 'agentJob': {
      if (jobProblem(state, action.job, action.target)) return state;
      const next = structuredClone(state);
      giveJob(next, action.job, action.target, next.news);
      return next;
    }
    case 'story': {
      if (storyProblem(state, action.story, action.target)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      runStory(next, action.story, action.target, rng, next.news);
      next.rngState = rng.state;
      return next;
    }
  }
  return null;
}
