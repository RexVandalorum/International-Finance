import { detectiveLegal } from './agents';
// How hard the game plays. Executive is the game as it was first balanced;
// a Clerk is given an easier time of it, and a Baron a harder one.

import { OFFICE_SCRUTINY } from './office';
import { baronFx } from './baronFx';
import type { RailGameState } from './railGame';

export type Difficulty = 'clerk' | 'executive' | 'baron';

export interface DifficultyLevel {
  label: string;
  blurb: string;
  /** Multiplier on what your roads earn. */
  revenue: number;
  /** Multiplier on what new track, upgrades and works cost your roads. */
  build: number;
  /** Multiplier on the chance your schemes are revealed, and that you are sued or a warrant sworn out. */
  legal: number;
  /** Multiplier on the money you start with (not on a sum you set yourself in the sandbox). */
  cash: number;
  /** Multiplier on what your banker will lend you on your own note. */
  credit: number;
  /** Added to the interest your banker charges, a year. */
  rate: number;
  /** Multiplier on how readily rival barons buy into, lease, fight or sue roads you control. */
  rivals: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyLevel> = {
  clerk: {
    label: 'Clerk',
    blurb: 'A forgiving start. You begin with half as much money again, your banker lends more and cheaper, your roads earn more, building costs less, the rivals leave you alone longer, and the courts look the other way more often.',
    revenue: 1.08,
    build: 0.9,
    legal: 0.7,
    cash: 1.5,
    credit: 1.3,
    rate: -0.01,
    rivals: 0.7,
  },
  executive: {
    label: 'Executive',
    blurb: 'The game as it stands, the world of the scenario with no favors.',
    revenue: 1,
    build: 1,
    legal: 1,
    cash: 1,
    credit: 1,
    rate: 0,
    rivals: 1,
  },
  baron: {
    label: 'Baron',
    blurb: 'For the hardened. You begin with a third less money, your banker lends less and at higher interest, your roads earn less, contractors charge more, the rivals come after your roads sooner, and reporters and shareholders’ lawyers are always watching.',
    revenue: 0.92,
    build: 1.12,
    legal: 1.4,
    cash: 0.67,
    credit: 0.75,
    rate: 0.015,
    rivals: 1.35,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ['clerk', 'executive', 'baron'];

/** The level a game is played at; games from before there were levels play as Executive. */
export function difficultyOf(state: Pick<RailGameState, 'difficulty'>): DifficultyLevel {
  return DIFFICULTIES[state.difficulty ?? 'executive'];
}

/** What a litigious man's lawyers do to the chance of exposure and suits. */
export const LITIGIOUS = 2 / 3;

/** A chance scaled by the legal risk of the level, kept below certainty. */
export function legalChance(state: Pick<RailGameState, 'difficulty' | 'agents'> & Partial<Pick<RailGameState, 'office' | 'player'>>, p: number): number {
  return Math.min(0.95, p * difficultyOf(state).legal * detectiveLegal(state) * (state.office ? OFFICE_SCRUTINY : 1) * baronFx(state, 'legal'));
}
