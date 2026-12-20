// The saved clock describes a committed snapshot, never a partially run tick.
// Year and month remain on RailGameState because the existing domains use them.
export interface SimulationClock {
  day: number;
  phase: 'open' | 'monthClosed';
  sequence: number;
  /** Old saves cannot tell us their exact day. Cleared at the next month. */
  legacyMonth?: true;
  /** Imported pre-3D months settle once under their original event rules. */
  events?: 'dated' | 'legacy';
  /** The single monthly wage-strike assessment has already run. */
  strikeReviewed?: true;
  /** Daily local accrual starts at a clean opening, not midway through an old month. */
  operations?: 'daily' | 'legacy';
  /** Imported pre-3F months do not invent earlier construction progress. */
  construction?: 'daily' | 'legacy';
  /** Older saves complete the current month's rival decisions on the old schedule. */
  strategy?: 'weekly' | 'legacy';
}

export const newClock = (): SimulationClock => ({ day: 1, phase: 'open', sequence: 0 });

export function daysIn(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export const exchangeDay = (week: number): number => 1 + week * 7;
