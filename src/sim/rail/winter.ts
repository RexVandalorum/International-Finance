import { isGateway, isBritain, isSouth, isGermany, isJapan } from './era';
import { hash } from './executives';
import { marketMapOf } from './scenarios/marketRegions';
import { riversOpen, waterOpen } from './traffic';

// The winters on the lakes. In the Gateway to Chicago, and wherever the regional
// markets are kept, each winter has its own
// severity: a hard one lays the boats up by the middle of November and holds the
// ice into May, a mild one lets them run until Christmas and go out again in
// March. While the boats are laid up the grain must go east by rail, so a long
// winter is a good year for the roads to the seaboard. Other maps keep the old
// fixed season: closed from December to March.

/** A winter's place in the season, in months: month m runs from m to m + 1. */
const NORMAL_CLOSE = 12;
const NORMAL_OPEN = 4;
/** How far the hardest and the mildest winters move the close and the opening, in months. */
const CLOSE_SWING = 0.7;
const OPEN_SWING = 0.9;

/** Winters the record remembers, by the year they began: 1 is as hard as they come. */
const REMEMBERED: Record<number, number> = {
  // The cold winters of 1855–56 and 1856–57 froze the lakes early and late.
  1855: 0.9,
  1856: 0.8,
  // A hard winter after the panic year.
  1872: 0.7,
};

/**
 * The winters of the Trunk Line Wars, by how late the ice let the first boats
 * out of Buffalo the next spring. The harbor's record runs from the sixteenth of
 * March in 1878 to the twelfth of May in 1875.
 */
const AT_BUFFALO: Record<number, number> = {
  1864: 0.4, 1865: 0.2, 1866: 0.1, 1867: -0.2, 1868: 0.5, 1869: 0, 1870: -0.6, 1871: 0.8, 1872: 0.5, 1873: 0.1,
  1874: 1, 1875: 0.7, 1876: 0, 1877: -1, 1878: 0.3, 1879: -1, 1880: 0.6,
};

export interface WinterGame {
  seed: number;
  scenarioId: string;
  year: number;
  month: number;
  sandbox?: { history?: boolean; shift?: number };
}

/** Whether this game's winters vary from year to year. */
export function variableWinters(state: Pick<WinterGame, 'scenarioId'>): boolean {
  return isGateway(state.scenarioId) || !!marketMapOf(state.scenarioId);
}

/** Whether the weather, the strikes and the floods come as the record has them: always, but in a sandbox played by the dice or on a moved calendar. */
export function onRecord(state: Pick<WinterGame, 'sandbox'>): boolean {
  return !state.sandbox || (!!state.sandbox.history && !(state.sandbox.shift ?? 0));
}

/** How hard the winter that begins in `winter` is, from -1 (mild) to 1 (hard). */
export function winterSeverity(state: WinterGame, winter: number): number {
  const record = isGateway(state.scenarioId) ? REMEMBERED : { ...REMEMBERED, ...AT_BUFFALO };
  if (onRecord(state) && record[winter] !== undefined) return record[winter]!;
  // Two draws, so that middling winters are the commonest.
  return hash(`${state.seed}|winter|${winter}|a`) + hash(`${state.seed}|winter|${winter}|b`) - 1;
}

/** When the lakes close in the fall of `winter` and open the next spring, in months (12.5 is the middle of December). */
export function iceDates(state: WinterGame, winter: number): { close: number; open: number; severity: number } {
  const severity = winterSeverity(state, winter);
  return { close: NORMAL_CLOSE - CLOSE_SWING * severity, open: NORMAL_OPEN + OPEN_SWING * severity, severity };
}

/** The share of a month the boats run, from 0 (laid up all month) to 1. */
export function openShare(state: WinterGame, year = state.year, month = state.month): number {
  if (isBritain(state.scenarioId) || isJapan(state.scenarioId) || isSouth(state.scenarioId)) return 1;
  if (isGermany(state.scenarioId)) return riversOpen(month) ? 1 : 0;
  if (!variableWinters(state)) return waterOpen(month) ? 1 : 0;
  if (month >= 7) return clamp(iceDates(state, year).close - month);
  return clamp(month + 1 - iceDates(state, year - 1).open);
}

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** The day of the month a date in months falls on. */
const dayOf = (at: number) => Math.min(28, Math.max(1, Math.round((at - Math.floor(at)) * 30) + 1));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateOf = (at: number) => `${MONTHS[Math.floor(at) - 1]} ${dayOf(at)}`;

/** The waters the papers speak of where they are not the lakes, the Erie Canal and the Hudson. */
const WATERS: Record<string, { all: string; lesser: string; haul: string; first: string }> = {
  'indiana-1840': { all: 'the lakes and the canals', lesser: 'the canals', haul: 'the farmers hold their grain or haul it to the cars', first: 'Buffalo' },
  'pacific-race-1864': { all: 'the lakes, the upper Mississippi and the Missouri', lesser: 'the upper Mississippi and the Missouri', haul: 'the grain must go east by rail', first: 'St. Louis for St. Paul' },
};
const EASTERN = { all: 'the lakes, the Erie Canal and the Hudson', lesser: 'the canal and the Hudson', haul: 'the grain must go east by rail', first: 'Buffalo' };

/** Word of the ice for the month just begun, in a game whose winters vary: null in other months. */
export function iceNews(state: WinterGame): string | null {
  const m = state.month;
  const w = WATERS[state.scenarioId] ?? EASTERN;
  if (m === 11 || m === 12) {
    const { close, severity } = iceDates(state, state.year);
    if (Math.floor(close) !== m) return null;
    if (severity > 0.35) return `A hard winter comes early. Ice closes ${w === EASTERN ? 'the lakes and the canal' : w.all} about ${dateOf(close)}, and ${w.haul} until spring.`;
    if (severity < -0.35) return `A mild fall keeps the lakes open until about ${dateOf(close)}. Then ice closes ${w.lesser}, and through freight returns to the railroads.`;
    return `Ice closes ${w === EASTERN ? 'the lakes, the canal and the Hudson' : w.all} about ${dateOf(close)}. Through freight returns to the railroads for the winter.`;
  }
  if (m === 3 || m === 4) {
    const { open, severity } = iceDates(state, state.year - 1);
    if (Math.floor(open) !== m) return null;
    if (severity > 0.35) return `The ice holds late on the lakes this year. Navigation opens about ${dateOf(open)}, and the railroads keep the grain until then.`;
    if (severity < -0.35) return `An early spring. The ice goes out and the first boats leave ${w.first} about ${dateOf(open)}. Grain turns to the boats.`;
    return `Navigation opens on ${w.all} about ${dateOf(open)}. Grain turns to the boats, and the railroads lose much of their through freight until winter.`;
  }
  return null;
}
