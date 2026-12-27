import { isGateway, isBritain, isSouth, isGermany, isJapan } from './era';
import { hash } from './executives';
import { marketMapOf } from './scenarios/marketRegions';
import { riversOpen, waterOpen } from './traffic';
import { WORLD_SEASONS, type WorldSeasons } from './worldMaps/seasons';

// The winters on the lakes. In the Gateway to Chicago, and wherever the regional
// markets are kept, each winter has its own
// severity: a hard one lays the boats up by the middle of November and holds the
// ice into May, a mild one lets them run until Christmas and go out again in
// March. While the boats are laid up the grain must go east by rail, so a long
// winter is a good year for the roads to the seaboard. The German rivers have
// winters of their own, and so do Europe's, Russia's and the North of China.
// Nothing freezes in Britain, Japan, the South, India or South America.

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

/** The German rivers close about the new year and open about the first of March, and move less than the lakes do. */
const ELBE = { close: 13, open: 3, swing: 0.6 };

/**
 * The winters on the Elbe, the Oder and the Rhine that the histories tell of.
 * How hard each was is approximate. The ice of 1845 and 1855 went out in great
 * floods, and that of 1880 and 1891 was the hardest of the century's end.
 */
const ON_THE_ELBE: Record<number, number> = {
  1844: 0.8, 1845: -0.8, 1846: 0.4, 1849: 0.5, 1852: -0.6, 1854: 0.7, 1862: -0.7, 1864: 0.5, 1865: -0.7, 1867: -0.4, 1870: 0.7, 1872: -0.7, 1874: 0.4, 1879: 0.9, 1883: -0.8,
  1890: 0.9, 1892: 0.5, 1894: 0.6, 1897: -0.7, 1898: -0.7, 1901: -0.3, 1906: 0.3, 1908: 0.3, 1909: -0.6, 1912: -0.5,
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
  const record = isGermany(state.scenarioId) || state.scenarioId === 'world-europe' ? ON_THE_ELBE : WORLD_SEASONS[state.scenarioId] ? {} : isGateway(state.scenarioId) ? REMEMBERED : { ...REMEMBERED, ...AT_BUFFALO };
  if (onRecord(state) && record[winter] !== undefined) return record[winter]!;
  // Two draws, so that middling winters are the commonest.
  return hash(`${state.seed}|winter|${winter}|a`) + hash(`${state.seed}|winter|${winter}|b`) - 1;
}

/** When the boats stop in the fall of `winter` and start again the next spring, in months (12.5 is the middle of December, and 13 the new year). */
export function iceDates(state: WinterGame, winter: number): { close: number; open: number; severity: number } {
  const severity = winterSeverity(state, winter);
  const own = isGermany(state.scenarioId) ? ELBE : WORLD_SEASONS[state.scenarioId]?.ice;
  if (own) return { close: own.close - own.swing * severity, open: own.open + own.swing * severity, severity };
  return { close: NORMAL_CLOSE - CLOSE_SWING * severity, open: NORMAL_OPEN + OPEN_SWING * severity, severity };
}

/** Where no water freezes that carries freight. */
const noIce = (id: string) => isBritain(id) || isJapan(id) || isSouth(id) || (!!WORLD_SEASONS[id] && !WORLD_SEASONS[id].ice);

/** The share of a month the boats run in an ordinary year. */
export function usualOpen(scenarioId: string, month: number): number {
  if (noIce(scenarioId)) return 1;
  const own = WORLD_SEASONS[scenarioId]?.ice;
  if (own) return openBetween(own, month);
  return (isGermany(scenarioId) ? riversOpen(month) : waterOpen(month)) ? 1 : 0;
}

/** The share of a month the boats run, from 0 (laid up all month) to 1. */
export function openShare(state: WinterGame, year = state.year, month = state.month): number {
  if (noIce(state.scenarioId) || !variableWinters(state)) return usualOpen(state.scenarioId, month);
  return openBetween(iceDates(state, month >= 7 ? year : year - 1), month);
}

/** The share of a month the boats run, by the dates of its winter. A mild winter on the German rivers closes them only after the new year. */
const openBetween = ({ close, open }: { close: number; open: number }, month: number): number => (month >= 7 ? clamp(close - month) : clamp(close - 12 - month) + clamp(month + 1 - open));

const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** The day of the month a date in months falls on. */
const dayOf = (at: number) => Math.min(28, Math.max(1, Math.round((at - Math.floor(at)) * 30) + 1));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateOf = (at: number) => `${MONTHS[(Math.floor(at) - 1) % 12]} ${dayOf(at)}`;

/** The waters the papers speak of where they are not the lakes, the Erie Canal and the Hudson. */
const WATERS: Record<string, { all: string; lesser: string; haul: string; first: string }> = {
  'indiana-1840': { all: 'the lakes and the canals', lesser: 'the canals', haul: 'the farmers hold their grain or haul it to the cars', first: 'Buffalo' },
  'pacific-race-1864': { all: 'the lakes, the upper Mississippi and the Missouri', lesser: 'the upper Mississippi and the Missouri', haul: 'the grain must go east by rail', first: 'St. Louis for St. Paul' },
};
const EASTERN = { all: 'the lakes, the Erie Canal and the Hudson', lesser: 'the canal and the Hudson', haul: 'the grain must go east by rail', first: 'Buffalo' };

/** Word of the ice for the month just begun, in a game whose winters vary: null in other months. */
export function iceNews(state: WinterGame): string | null {
  const m = state.month;
  if (noIce(state.scenarioId)) return null;
  if (isGermany(state.scenarioId)) return germanIce(state);
  const world = WORLD_SEASONS[state.scenarioId]?.iceWords;
  if (world) return worldIce(state, world);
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

/** Word of the ice on a sandbox map. */
function worldIce(state: WinterGame, words: NonNullable<WorldSeasons['iceWords']>): string | null {
  const m = state.month;
  const winter = m >= 7 ? state.year : state.year - 1;
  const { close, open, severity } = iceDates(state, winter);
  if (Math.floor(close) === (m >= 7 ? m : m + 12)) return `${severity > 0.35 ? words.hardClose : words.close[0]} ${dateOf(close)}${words.close[1]}`;
  if (m < 7 && Math.floor(open) === m) return `${severity > 0.35 ? words.lateOpen : words.open[0]} ${dateOf(open)}${words.open[1]}`;
  return null;
}

/** Word of the ice on the German rivers. */
function germanIce(state: WinterGame): string | null {
  const m = state.month;
  if (m === 12 || m === 1) {
    const { close, severity } = iceDates(state, m === 12 ? state.year : state.year - 1);
    if (Math.floor(close) !== (m === 12 ? 12 : 13)) return null;
    if (severity > 0.35) return `A hard winter comes early. Ice stops the barges on the Rhine, the Elbe and the Oder about ${dateOf(close)}, and the railroads have the freight to themselves until spring.`;
    if (severity < -0.35) return `A mild winter lets the barges run until about ${dateOf(close)}. Then ice comes down the Elbe and the Oder, and the freight turns to the railroads.`;
    return `Ice runs on the Rhine, the Elbe and the Oder about ${dateOf(close)}, and the barges are laid up. The railroads have the freight to themselves until March.`;
  }
  if (m === 2 || m === 3) {
    const { open, severity } = iceDates(state, state.year - 1);
    if (Math.floor(open) !== m) return null;
    if (severity > 0.35) return `The ice holds late on the Elbe and the Oder. It goes out about ${dateOf(open)}, and until then the railroads keep the grain and the coal.`;
    if (severity < -0.35) return `An early spring. The ice goes out of the Elbe and the Oder about ${dateOf(open)}, and grain and coal turn to the barges.`;
    return `The ice goes out of the Elbe and the Oder about ${dateOf(open)}. Grain and coal turn to the barges, and the railroads lose some of their through freight until winter.`;
  }
  return null;
}
