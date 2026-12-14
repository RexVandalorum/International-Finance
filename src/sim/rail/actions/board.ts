import { priced } from '../prices';
import { adjournBoard, boardOpen, electBoard, voteProblem, delegateBoard, motionDone, motionProblem, putMotion, runSlate, slateProblem } from '../board';
import {
  canCanvass, canStand, canvassCost,
  STAND_COST,
} from '../control';
import { type RailGameState, type RailAction } from '../railGame';

/** The board actions: the new state, the old one when refused, or null for an action not of this kind. */
export function boardStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'stand': {
      if (!canStand(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= priced(state, STAND_COST);
      next.companies[action.railroad]!.challenge = true;
      return next;
    }
    case 'canvass': {
      if (!canCanvass(state, action.railroad)) return state;
      const next = structuredClone(state);
      next.cash -= canvassCost(state, action.railroad);
      next.companies[action.railroad]!.canvassed = true;
      return next;
    }
    case 'boardSlate': {
      if (slateProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      runSlate(next, action.railroad, next.news);
      return next;
    }
    case 'callVote': {
      if (voteProblem(state, action.railroad)) return state;
      const next = structuredClone(state);
      electBoard(next, action.railroad, next.news);
      return next;
    }
    case 'adjournMeeting': {
      if (!boardOpen(state, action.railroad)) return state;
      const next = structuredClone(state);
      adjournBoard(next, action.railroad, next.news);
      return next;
    }
    case 'boardDelegate': {
      if (!boardOpen(state, action.railroad) || motionDone(state, action.railroad, 'delegated')) return state;
      const next = structuredClone(state);
      delegateBoard(next, action.railroad, next.news);
      return next;
    }
    case 'meetingCall': {
      if (!state.companies[action.railroad] || !(state.uncalled ?? []).includes(action.railroad) === action.call) return state;
      const next = structuredClone(state);
      const rest = (next.uncalled ?? []).filter((id) => id !== action.railroad);
      next.uncalled = action.call ? rest : [...rest, action.railroad];
      return next;
    }
    case 'boardMotion': {
      if (motionProblem(state, action.railroad, action.motion, action.target, action.mix, action.ratio)) return state;
      const next = structuredClone(state);
      putMotion(next, action.railroad, action.motion, action.target, next.news, action.name, action.mix, action.ratio);
      return next;
    }
  }
  return null;
}
