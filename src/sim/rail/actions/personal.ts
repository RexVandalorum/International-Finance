import { priced } from '../prices';
import { flee, fleeProblem, buyItem, buyPainting, charityProblem, giveCharity, itemProblem, marryProblem, paintingProblem, propose, MOVE_COST, saleLots, sellLot, takeTrip, tripProblem } from '../personal';
import { Rng } from '../../rng';
import { adopt, adoptProblem, chooseHeir } from '../succession';
import { worldOf, type RailGameState, type RailAction } from '../railGame';

/** The personal actions: the new state, the old one when refused, or null for an action not of this kind. */
export function personalStep(state: RailGameState, action: RailAction): RailGameState | null {
  switch (action.type) {
    case 'buyItem': {
      if (itemProblem(state, action.item, action.variant)) return state;
      const next = structuredClone(state);
      buyItem(next, action.item, worldOf(next).network.cities.get(next.personal!.home)?.name ?? 'town', action.variant);
      return next;
    }
    case 'sellItem': {
      if (!saleLots(state).some((l) => l.key === action.item)) return state;
      const next = structuredClone(state);
      sellLot(next, action.item);
      return next;
    }
    case 'buyPainting': {
      if (paintingProblem(state, action.painting)) return state;
      const next = structuredClone(state);
      buyPainting(next, action.painting);
      return next;
    }
    case 'trip': {
      if (tripProblem(state, action.trip)) return state;
      const next = structuredClone(state);
      takeTrip(next, action.trip);
      return next;
    }
    case 'charity': {
      if (charityProblem(state, action.level)) return state;
      const next = structuredClone(state);
      giveCharity(next, action.level);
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
    case 'adopt': {
      if (adoptProblem(state)) return state;
      const next = structuredClone(state);
      adopt(next);
      return next;
    }
    case 'chooseHeir': {
      const next = structuredClone(state);
      return chooseHeir(next, action.child) ? next : state;
    }
    case 'moveHome': {
      const p = state.personal;
      if (!p || p.home === action.city || state.cash < priced(state, MOVE_COST) || !worldOf(state).network.cities.has(action.city)) return state;
      const next = structuredClone(state);
      next.cash -= priced(state, MOVE_COST);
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
