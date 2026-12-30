// The sandbox: the same map with the rules of your choosing. Come to the
// Street some years after the war, when the barons have had a start on you;
// bring as much or as little money as you like; play with the panics and
// fires of history or without them; and stop in 1880, later, or never.

import { nationOf, type Nation } from './era';
import type { GrowthMode } from './growth';
import type { Arrivals } from './sandboxSetup';
import type { Baron, Railroad } from './types';

export interface SandboxOptions {
  /** The January you arrive. The barons play the years before it without you. */
  startYear?: number;
  /** Ready money, in place of what your baron or background would have. */
  cash?: number;
  /** History as it happened, on the dates of the calendar (true, the default), or the dice's wars, downturns and politics (false or 'random'). */
  history?: boolean | 'random';
  /** The last year of play; null for a game with no end. */
  endYear?: number | null;
  /** The year the calendar opens on, in place of the scenario's own. The map and the companies are the scenario's. */
  calendar?: number;
  /** How many rival barons take the field, up to 20: the map's own men first, then newcomers of no history. The rest of the map's men never come. */
  rivals?: number;
  /** The map's own railroads, or ones of chance laid on it. */
  roadKind?: 'historical' | 'random';
  /** How many railroads exist when the game opens, up to 50: a random draw of the map's, or that many of chance, and any you run. */
  roads?: number;
  /** Exactly which of the map's railroads exist, when the setup screen has drawn them. */
  roadIds?: string[];
  /** The railroads of chance, when the setup screen has drawn them. */
  madeRoads?: Railroad[];
  /** Whether you set who starts and how often the rest arrive, or the dice do. */
  starts?: 'set' | 'random';
  /** How many of the rivals are at work from the first, and have the head start. The rest arrive later. */
  starters?: number;
  /** The fewest years between one new baron's arrival and the next, 1 to 5. */
  interval?: number;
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
  boom: { label: 'Boom', economy: 1.1, market: 1.15, blurb: 'Trade is brisk and shares are high. Money is easy to raise and easy to lose.' },
  steady: { label: 'Steady', economy: 1, market: 1, blurb: 'Business as usual.' },
  slack: { label: 'Slack', economy: 0.93, market: 0.9, blurb: 'Trade is dull and buyers are wary.' },
  depression: { label: 'Depression', economy: 0.82, market: 0.72, blurb: 'Hard times. Traffic is thin, shares are cheap and weak roads are close to the receiver.' },
};
export const CLIMATE_ORDER: Climate[] = ['boom', 'steady', 'slack', 'depression'];

export const GROWTHS: { value: GrowthMode; label: string }[] = [
  { value: 'historic', label: 'Historic, with the cities growing as the census has them, with immigration and the westward tide in the years they ran' },
  { value: 'random', label: 'Random, where every city has fortunes of its own, and the tides of immigrants and settlers rise and fall unpredictably' },
];

export const VOLATILITIES: { value: number; label: string }[] = [
  { value: 0.5, label: 'Calm' },
  { value: 1, label: 'Historical' },
  { value: 1.75, label: 'Wild' },
  { value: 2.5, label: 'A gambling hell' },
];

/** The first and last years a sandbox calendar may open on. */
export const CALENDAR_FIRST = 1830;
export const CALENDAR_LAST = 1940;
/** The first year a sandbox on a map may open: Japan had no railroad before the line from Shimbashi to Yokohama of 1872. */
export const calendarFirst = (scenarioId: string) => (nationOf(scenarioId) === 'jp' ? 1872 : CALENDAR_FIRST);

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
  /** Railroads of chance laid on the map. */
  madeRoads?: Railroad[];
  /** Barons of no history who join the game. */
  newBarons?: Baron[];
  /** When each late baron comes, and how; the rivals not named are at work from the first. Absent in a game that keeps the map's own calendar of barons. */
  arrivals?: Arrivals;
  /** History is the dice's: wars, downturns and politics come by chance. */
  chance?: true;
}

/** Years after the scenario opens that you may arrive. */
export const LATE_STARTS = [0, 2, 5, 10, 15, 20];
/** Years after the scenario's own end that a game may run to. */
export const LATE_ENDS = [0, 10, 20];

// How big the country's trade was in a year, against the year a scenario
// opens: its people times what each of them produced and bought. A calendar
// moved back to 1840 carries a third of the 1865 traffic; one moved on to 1900
// three and a half times as much.
const PEOPLE: Record<Nation, [number, number][]> = {
  // The census, in millions.
  us: [[1830, 12.9], [1840, 17.1], [1850, 23.2], [1860, 31.4], [1870, 38.6], [1880, 50.2], [1890, 63], [1900, 76.2], [1910, 92.2], [1920, 106], [1930, 123.2], [1940, 132.2], [1950, 151.3]],
  gb: [[1831, 24.1], [1841, 26.7], [1851, 27.4], [1861, 28.9], [1871, 31.5], [1881, 35], [1891, 37.7], [1901, 41.5], [1911, 45.2], [1921, 47], [1931, 46], [1951, 50.2]],
  // Within the borders of 1871.
  de: [[1830, 29.5], [1840, 32.8], [1850, 35.4], [1860, 37.7], [1870, 40.8], [1880, 45.2], [1890, 49.4], [1900, 56.4], [1910, 64.9], [1920, 61.8], [1930, 65.1], [1939, 69.3], [1950, 68]],
  // The home islands.
  jp: [[1872, 34.8], [1880, 36.6], [1890, 39.9], [1900, 43.8], [1910, 49.2], [1920, 56], [1930, 64.5], [1940, 71.9], [1950, 83.2]],
};
/** Growth of what each person produced, a year. */
const PER_HEAD: Record<Nation, number> = { us: 0.015, gb: 0.01, de: 0.014, jp: 0.018 };

/** The country's people in a year, in millions. */
export function peopleIn(country: Nation, year: number): number {
  const t = PEOPLE[country];
  if (year <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) {
    const [y1, p1] = t[i]!;
    const [y0, p0] = t[i - 1]!;
    if (year <= y1) return p0 + ((p1 - p0) * (year - y0)) / (y1 - y0);
  }
  return t[t.length - 1]![1];
}

/** Traffic in a moved calendar against the scenario's own year: 1 when the calendar is not moved. */
export function eraScale(country: Nation, scenarioYear: number, year: number): number {
  if (year === scenarioYear) return 1;
  const grown = (peopleIn(country, year) / peopleIn(country, scenarioYear)) * Math.pow(1 + PER_HEAD[country], year - scenarioYear);
  // Later on, more lines share the trade, so one road's traffic grows far slower than the country's:
  // American earnings a mile of road were about level from 1870 to 1900.
  return grown <= 1 ? grown : Math.min(LATER_CAP, Math.sqrt(grown));
}

/** The most a later start multiplies the scenario's traffic. */
const LATER_CAP = 2;
