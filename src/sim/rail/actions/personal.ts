import { flee, fleeProblem, buyItem, charityProblem, giveCharity, itemProblem, marryProblem, propose, MOVE_COST, sellItem } from '../personal';
import { Rng } from '../../rng';
import { worldOf, type RailGameState, type RailAction } from '../railGame';

/** The personal actions: the new state, the old one when refused, or null for an action not of this kind. */
export function personalStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'buyItem': {
      if (itemProblem(state, action.item)) return state;
      const next = structuredClone(state);
      buyItem(next, action.item, worldOf(next).network.cities.get(next.personal!.home)?.name ?? 'town');
      return next;
    }
    case 'sellItem': {
      if (!state.personal?.owned[action.item]) return state;
      const next = structuredClone(state);
      sellItem(next, action.item);
      return next;
    }
    case 'charity': {
      if (charityProblem(state)) return state;
      const next = structuredClone(state);
      giveCharity(next);
      return next;
    }
    case 'marry': {
      if (marryProblem(state, action.match)) return state;
      const next = structuredClone(state);
      const rng = new Rng(next.rngState);
      propose(next, action.match, rng);
      next.rngState = rng.state;
      return next;
    }
    case 'moveHome': {
      const p = state.personal;
      if (!p || p.home === action.city || state.cash < MOVE_COST || !worldOf(state).network.cities.has(action.city)) return state;
      const next = structuredClone(state);
      next.cash -= MOVE_COST;
      next.personal!.home = action.city;
      return next;
    }
    case 'flee': {
      if (fleeProblem(state)) return state;
      const next = structuredClone(state);
      flee(next, next.news);
      return next;
    }
  }
  return null;
}
