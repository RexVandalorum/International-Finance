// The saved clock describes a committed snapshot, never a partially run tick.
// Year and month remain on RailGameState because the existing domains use them.
export interface SimulationClock {
  day: number;
  phase: 'open' | 'monthClosed';
  sequence: number;
  /** The day scheduler is running this game, so news and events carry exact dates. */
  events?: 'dated';
  /** The single monthly wage-strike assessment has already run. */
  strikeReviewed?: true;
  /** This month's local traffic is on the daily ledger, begun on its first day. */
  operations?: 'daily';
  /** This month's building is paid by the day, begun on its first day. */
  construction?: 'daily';
  /** This month's rival stock reviews have begun. */
  strategy?: 'weekly';
}

export const newClock = (): SimulationClock => ({ day: 1, phase: 'open', sequence: 0 });

export function daysIn(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export const exchangeDay = (week: number): number => 1 + week * 7;
