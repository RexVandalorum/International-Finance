// The sandbox: the same map with the rules of your choosing. Come to the
// Street some years after the war, when the barons have had a start on you;
// bring as much or as little money as you like; play with the panics and
// fires of history or without them; and stop in 1880, later, or never.

import type { GrowthMode } from './growth';

export interface SandboxOptions {
  /** The January you arrive. The barons play the years before it without you. */
  startYear?: number;
  /** Ready money, in place of what your baron or background would have. */
  cash?: number;
  /** Whether the events of history happen on their dates. On when missing. */
  history?: boolean;
  /** The last year of play; null for a game with no end. */
  endYear?: number | null;
  /** The year the calendar opens on, in place of the scenario's own. The map and the companies are the scenario's. */
  calendar?: number;
  /** How many rival barons take the field. The rest never come to the Street, and their roads answer to their boards. */
  rivals?: number;
  /** How many of the scenario's railroads exist when the game opens: a random draw, and any you run. */
  roads?: number;
  /** Exactly which of the scenario's railroads exist, when the setup screen has drawn them. */
  roadIds?: string[];
  /** The state of business when the game opens. */
  economy?: Climate;
  /** How hard share prices and the market are thrown about: 1 is as the scenario has it. */
  volatility?: number;
  /** Whether the cities grow as they did, or each by fortunes of its own. Historic when missing. */
  growth?: GrowthMode;
}

export type Climate = 'boom' | 'steady' | 'slack' | 'depression';

/** Business and the stock market when a game opens in each climate. */
export const CLIMATES: Record<Climate, { label: string; economy: number; market: number; blurb: string }> = {
  boom: { label: 'Boom', economy: 1.1, market: 1.15, blurb: 'Trade is brisk and shares are dear. Money is easy to raise and easy to lose.' },
  steady: { label: 'Steady', economy: 1, market: 1, blurb: 'Business as usual.' },
  slack: { label: 'Slack', economy: 0.93, market: 0.9, blurb: 'Trade is dull and buyers are wary.' },
  depression: { label: 'Depression', economy: 0.82, market: 0.72, blurb: 'Hard times: traffic is thin, shares are cheap and weak roads are close to the receiver.' },
};
export const CLIMATE_ORDER: Climate[] = ['boom', 'steady', 'slack', 'depression'];

export const GROWTHS: { value: GrowthMode; label: string }[] = [
  { value: 'historic', label: 'Historic: the cities grow as the census has them, with immigration and the westward tide in the years they ran' },
  { value: 'random', label: 'Random: every city has fortunes of its own, and the tides of immigrants and settlers rise and fall unpredictably' },
];

export const VOLATILITIES: { value: number; label: string }[] = [
  { value: 0.5, label: 'Calm' },
  { value: 1, label: 'Historical' },
  { value: 1.75, label: 'Wild' },
  { value: 2.5, label: 'A gambling hell' },
];

/** The first and last years a sandbox calendar may open on. */
export const CALENDAR_FIRST = 1830;
export const CALENDAR_LAST = 1930;

/** The rules a sandbox game was started with, kept on the game. */
export interface Sandbox {
  startYear: number;
  history: boolean;
  endYear: number | null;
  /** Years the calendar stands ahead of the scenario's own (behind, when below zero). */
  shift?: number;
  /** Railroads of the scenario that do not exist in this game. */
  closed?: string[];
  /** Barons of the scenario who take no part. */
  absent?: string[];
  volatility?: number;
  /** The cities grow by fortunes of their own, not as the census has them. */
  growth?: 'random';
}

/** Years after the scenario opens that you may arrive. */
export const LATE_STARTS = [0, 2, 5, 10, 15, 20];
export const SANDBOX_FUNDS = [250_000, 1_000_000, 5_000_000, 20_000_000];
/** Years after the scenario's own end that a game may run to. */
export const LATE_ENDS = [0, 10, 20];
