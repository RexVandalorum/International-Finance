import type { RailGameState } from './railGame';

// The regional wages as they are kept, and what the railroads read of them.
// regionWages.ts works them out each month. A map without regional markets
// keeps none, and every reader here gives the usual pay.

/** What moves a region's wage from the country's usual, each as a share of a day's pay. They add up to where it is heading. */
export interface WageParts {
  /** Hands wanted at its works, those already come counted less. */
  works: number;
  /** Gangs on new railroads and new works. */
  building: number;
  /** Miners and furnace men, whose pay slides with the price of coal and iron. */
  mines: number;
  /** Good times and hard ones, all over the country. */
  times: number;
  /** People drawn by good pay, who then want work themselves. */
  settled: number;
}

export interface WageRow extends WageParts {
  /** The going wage against the country's usual: 1.05 is a twentieth more. */
  level: number;
  /** Newcomers of late years who came for the pay, less those who kept away for the want of it, as a share of the region's people. */
  came: number;
}

export interface WageBook {
  year: number;
  month: number;
  /** By trade center, as the goods are. */
  rows: Record<string, WageRow>;
  /** Each region's level at the end of each month, oldest first. */
  history: Record<string, number[]>;
  /** The level all over the country, by people. */
  mean: number;
  /** What the going wage is along each road, by its miles. */
  roads: Record<string, number>;
}

/** What each state could tax in a year, in dollars of property. */
export interface TaxRoll { year: number; states: Record<string, number> }

/** The going wage along a road's line against the country's usual. */
export const roadWage = (state: Pick<RailGameState, 'wages'>, railroad: string): number => state.wages?.roads[railroad] ?? 1;
