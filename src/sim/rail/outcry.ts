import type { RailGameState } from './railGame';
import { PLAYER } from './control';

// What the public makes of a combination (monopolies.ts), kept apart so the
// blocs, the backlash and the state houses can read it without the rest.

/** The outcry in one state against whoever carries most of its freight. */
export interface Outcry {
  /** Who it is against: a baron, you, or a pool by its id. */
  who: string;
  share: number;
  /** 0 to 1. */
  heat: number;
  /** The papers have named him. */
  named?: boolean;
  /** Quiet until this month, after a suit. */
  rest?: number;
}

/** Outcry at which the papers name the man, and a law is brought in. */
export const NAMED = 0.35;
/** What an outcry against you adds to a state's anger with you. */
export const OUTCRY_HEAT = 0.3;

export const outcryIn = (state: Pick<RailGameState, 'outcries'>, body: string): Outcry | undefined => state.outcries?.[body];

/** The outcry in a state against one man's roads. The members of a pool share the blame. */
export function outcryAgainst(state: Pick<RailGameState, 'outcries' | 'pools' | 'companies'>, body: string, who: string): number {
  const o = state.outcries?.[body];
  if (!o) return 0;
  if (o.who === who) return o.heat;
  return state.pools.find((p) => p.id === o.who)?.members.some((id) => state.companies[id]?.controller === who) ? o.heat * 0.5 : 0;
}

export const outcryAtYou = (state: RailGameState, body: string): number => outcryAgainst(state, body, PLAYER);
