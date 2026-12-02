import { bestRails, plantOf, type RailGameState } from './railGame';
import { frontier, TECH_PARTS, type TechPart } from './technology';

// One figure for the state of a road's plant: the wear on its track and
// engines, and how its engines, cars, shops and stations and rails compare
// with the best of the day. A road in first-class order with the newest of
// everything scores 100.

export type LinePart = 'track' | TechPart | 'rails';

/** What each part counts for in the whole. */
export const LINE_WEIGHTS: Record<LinePart, number> = { track: 0.4, engines: 0.2, cars: 0.15, shops: 0.15, rails: 0.1 };

export interface LineCondition {
  /** 0 to 1. */
  score: number;
  /** Each part, 0 to 1: the track's wear, and the plant against the best of the year. */
  parts: Record<LinePart, number>;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function lineCondition(state: RailGameState, id: string): LineCondition {
  const c = state.companies[id]!;
  const plant = plantOf(state, id);
  const parts = { track: clamp01(c.condition) } as Record<LinePart, number>;
  for (const p of TECH_PARTS) parts[p] = clamp01(plant.tech[p] / frontier(p, state.year));
  parts.rails = clamp01(plant.rails / bestRails(state));
  const score = (Object.keys(LINE_WEIGHTS) as LinePart[]).reduce((s, p) => s + parts[p] * LINE_WEIGHTS[p], 0);
  return { score, parts };
}
