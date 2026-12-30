import type { RailGameState } from './railGame';
import type { Baron } from './types';

/** A rival's account with his broker, and how it has gone with him (baronPurse.ts). */
export interface BaronPurse {
  /** What he owes his broker on his shares. */
  loan: number;
  /** Shares he has sold short: what they brought and his own money, both held by the broker, and the month he sold them. */
  short?: { road: string; shares: number; proceeds: number; deposit: number; since: number };
  /** The month he was ruined, counted from the year nought. */
  ruined?: number;
  /** He came through the month the calendar had down for his ruin. */
  stays?: boolean;
  /** The month the papers last said he was selling to pay his bills. */
  pinched?: number;
  /** The month his broker last sold him out. */
  called?: number;
  /** The house that had lent to him and shut, until he has found another. */
  pressed?: string;
  /** What he still owed when he was ruined, until his lenders have booked it. */
  left?: number;
}

type Purses = Pick<RailGameState, 'baronPurse'>;

/** Whether the rivals live by your money rules here. The Trunk Line Wars try them first. */
export const baronPursed = (state: Pick<RailGameState, 'scenarioId'>): boolean => state.scenarioId === 'trunk-lines-1865';

export function purseFor(state: Purses, id: string): BaronPurse {
  return ((state.baronPurse ??= {})[id] ??= { loan: 0 });
}

/** The last month a baron is in the game, counted from the year nought: later for a man who escaped the ruin the calendar had for him. */
export function leavesAt(state: Purses, b: Baron): number | undefined {
  if (b.broke && state.baronPurse?.[b.id]?.stays) return b.broke.dies * 12 + b.broke.month - 1;
  return b.leaves ? b.leaves * 12 + (b.leavesMonth ?? 8) - 1 : undefined;
}

/** Whether a baron has left the game, by the calendar or by ruin. */
export function departed(state: Purses & Pick<RailGameState, 'year' | 'month'>, b: Baron): boolean {
  if (state.baronPurse?.[b.id]?.ruined) return true;
  const at = leavesAt(state, b);
  return at !== undefined && state.year * 12 + state.month - 1 > at;
}
