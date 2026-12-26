import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import type { LineSite, SiteKind } from './electricRoads';
import { isJapan } from './era';
import { coin } from './money';
import type { RevenueSource } from './operations';
import { fileApart } from './worthBook';
import { parOf, worldOf, type RailGameState, type RailNews } from './railGame';

// The controls. The war with China was to last three months and went on for
// eight years, and behind it at home one thing after another was taken in
// hand. Gasoline went first, and the buses with it, and the railroads had
// their passengers back and more. In September 1939 every fare was stopped
// where it stood while what a road buys went on rising. Dividends had a lid
// put on them. Electricity went to the state, the subway to an authority, and
// steel to the navy, so that nothing was built and in time nothing was mended.
// The trains were never so full or in such a state.
//
// What is asked of the owner in person is his savings. The orders about the
// railroads themselves are in warOrders.ts.

export interface ControlBook {
  /** What the state owes you in bonds that may not be sold. */
  frozen?: number;
  /** A letter from the Railway Ministry about two roads (warOrders.ts). */
  letter?: { road: string; with: string; until: number; final?: boolean };
  /** How often each road of yours has said no, and the month it is asked again. */
  held?: Record<string, { n: number; next: number }>;
  /** Roads the ministry has given up on. */
  spared?: string[];
  /** A road the state means to take, and those that bought themselves off with their rails. */
  taking?: { road: string; until: number };
  kept?: string[];
  taken?: { name: string; miles: number; each: number; promise: boolean }[];
  /** The month by which the raids must be prepared for, and what you did (airRaids.ts). */
  raid?: number;
  ready?: 'spread' | 'people' | 'run';
  /** What you had abroad on the last day (japanEnds.ts). */
  abroad?: number;
}

type Path = readonly (readonly [at: number, x: number])[];
function along(path: Path, now: number): number {
  const i = path.findIndex(([at]) => at > now);
  if (i < 0) return path.at(-1)![1];
  if (i === 0) return path[0]![1];
  const [a, b] = [path[i - 1]!, path[i]!];
  return a[1] + ((b[1] - a[1]) * (now - a[0])) / (b[0] - a[0]);
}

export const INCIDENT = monthAt(1937, 7);
export const FARES_STOPPED = monthAt(1939, 9);
/** No private road breaks ground after this. */
export const STEEL_GONE = monthAt(1941, 8);
export const POWER_TAKEN = monthAt(1942, 4);
export const SUBWAY_TAKEN = monthAt(1941, 7);

/** People on the trains against an ordinary year: munition workers, soldiers, people with rucksacks, and at last the ruins. */
const RIDERS: Path = [[INCIDENT, 1], [monthAt(1939, 1), 1.08], [monthAt(1941, 1), 1.28], [monthAt(1942, 7), 1.45], [monthAt(1944, 6), 1.65], [monthAt(1945, 2), 1.5], [monthAt(1945, 8), 0.95]];
/** Coal, iron and shells, and then nothing to put in the cars. */
const GOODS: Path = [[INCIDENT, 1], [monthAt(1941, 1), 1.12], [monthAt(1943, 6), 1.22], [monthAt(1944, 9), 1.05], [monthAt(1945, 3), 0.7], [monthAt(1945, 8), 0.4]];
/** What a stopped fare is worth against what a fare would have been. */
const FARES: Path = [[FARES_STOPPED, 1], [monthAt(1941, 12), 0.88], [monthAt(1943, 12), 0.76], [monthAt(1945, 8), 0.58]];
/** Gasoline to be had, against 1937. */
const FUEL: Path = [[monthAt(1938, 3), 1], [monthAt(1938, 12), 0.75], [monthAt(1940, 1), 0.5], [monthAt(1941, 10), 0.2], [monthAt(1944, 1), 0.08]];
/** What each thing along a line can still do, against ordinary years. The stores have nothing to sell, the theaters are shut in March 1944, and the ball grounds are planted with sweet potatoes. */
const SITE: Partial<Record<SiteKind, Path>> = {
  store: [[monthAt(1939, 9), 1], [monthAt(1941, 6), 0.75], [monthAt(1943, 6), 0.45], [monthAt(1945, 3), 0.15]],
  resort: [[monthAt(1940, 7), 1], [monthAt(1942, 6), 0.7], [monthAt(1944, 2), 0.45], [monthAt(1944, 4), 0.15]],
  ground: [[monthAt(1940, 7), 1], [monthAt(1943, 3), 0.6], [monthAt(1943, 10), 0.1], [monthAt(1945, 8), 0.05]],
};

export const inControl = (state: RailGameState): boolean => isJapan(state.scenarioId) && historyOn(state) && calendarNow(state) >= INCIDENT;
export const controlOf = (state: Pick<RailGameState, 'japan'>): ControlBook | undefined => state.japan?.control;
export const controlBook = (state: RailGameState): ControlBook => (state.japan!.control ??= {});

export const riders = (state: RailGameState): number => (inControl(state) ? along(RIDERS, calendarNow(state)) : 1);
export const fareWorth = (state: RailGameState): number => (inControl(state) ? along(FARES, calendarNow(state)) : 1);
/** Traffic against an ordinary year's, in what it pays. */
export function warTrade(state: RailGameState): Partial<Record<RevenueSource, number>> | null {
  if (!inControl(state)) return null;
  const now = calendarNow(state);
  const f = along(FARES, now);
  const people = along(RIDERS, now) * f;
  const goods = along(GOODS, now) * f;
  return { local: people, passengers: people, merchandise: goods, coal: goods, iron: goods, grain: goods, livestock: goods };
}
export const fuel = (state: RailGameState): number => (inControl(state) ? along(FUEL, calendarNow(state)) : 1);
export function warSite(state: RailGameState, s: Pick<LineSite, 'kind'>): number {
  const path = SITE[s.kind];
  return path && inControl(state) ? along(path, calendarNow(state)) : 1;
}

/** Why nothing can be built, or null. */
export function noSteel(state: RailGameState): string | null {
  return inControl(state) && calendarNow(state) >= STEEL_GONE ? 'There is no steel for it. The navy has it.' : null;
}

/** The most a company may pay in a year on the par of its shares, by month, and null before there was a limit. */
const LID_FIRST = monthAt(1939, 4);
const LID_SECOND = monthAt(1940, 10);
export function dividendLid(state: RailGameState): number | null {
  if (!inControl(state)) return null;
  const now = calendarNow(state);
  return now >= LID_SECOND ? 0.08 : now >= LID_FIRST ? 0.1 : null;
}
/** A half-year's dividend a share, under the lid. */
export function lidded(state: RailGameState, id: string, dividend: number): number {
  const lid = dividendLid(state);
  const c = state.companies[id];
  return lid === null || !c ? dividend : Math.min(dividend, (parOf(c) * lid) / 2);
}

// Savings.

/** The part of your cash that the savings drive wants each December, by year. */
export const DRIVES: Readonly<Record<number, number>> = { 1941: 0.1, 1942: 0.12, 1943: 0.15, 1944: 0.2 };
const DRIVE_LEAST = 20_000;
/** What the frozen bonds pay a year, in money. */
export const FROZEN_RATE = 0.035;
export const SAVINGS_LINE = 'War savings bonds';
const MONTH_LINE = 'Mergers and foreclosures';

export const frozenWorth = (state: Pick<RailGameState, 'japan'>): number => state.japan?.control?.frozen ?? 0;
/** Write down that the state owes you a sum. */
export function freeze(state: RailGameState, sum: number): void {
  if (sum > 0) controlBook(state).frozen = Math.round(frozenWorth(state) + sum);
}

function savings(state: RailGameState, news: RailNews[]): void {
  const year = Math.floor(calendarNow(state) / 12);
  if (state.month === 6 || state.month === 12) {
    const due = Math.round((frozenWorth(state) * FROZEN_RATE) / 2);
    if (due > 0) {
      state.cash += due;
      fileApart(state, SAVINGS_LINE, due, MONTH_LINE);
    }
  }
  const part = DRIVES[year];
  if (state.month !== 12 || !part || state.cash < DRIVE_LEAST) return;
  const sum = Math.round((state.cash * part) / 1000) * 1000;
  state.cash -= sum;
  fileApart(state, SAVINGS_LINE, -sum, MONTH_LINE);
  freeze(state, sum);
  news.push({ kind: 'personal', text: `The savings association of your ward has a figure beside each name, and beside yours it has ${coin(sum)}. You are ${year === 1941 ? 'shown the form' : 'handed the pen'}. They are war bonds, they pay three and a half percent, and they may not be sold.` });
}

/** What the state takes for its own companies: the power houses in April 1942, and the lines under Tokyo in July 1941. */
function handOver(state: RailGameState, kind: SiteKind, pays: number, news: RailNews[], text: (roads: string, sum: string, many: boolean) => string): void {
  const mine: string[] = [];
  let sum = 0;
  for (const [id, e] of Object.entries(state.japan?.electric ?? {})) {
    const c = state.companies[id];
    const gone = (e.sites ?? []).filter((s) => s.kind === kind);
    if (!c || !gone.length) continue;
    e.sites = e.sites!.filter((s) => s.kind !== kind);
    const paid = Math.round(gone.reduce((n, s) => n + s.cost, 0) * pays);
    c.treasury += paid;
    c.invested = Math.max(1, c.invested - paid);
    if (c.controller !== PLAYER) continue;
    mine.push(worldOf(state).network.railroads.get(id)?.short ?? id);
    sum += paid;
  }
  if (mine.length) news.push({ kind: 'control', text: text(mine.join(' and '), coin(sum), mine.length > 1) });
}

/** Wear that no money can mend, a month, by year. */
const WEAR: Path = [[monthAt(1941, 6), 0], [monthAt(1942, 6), 0.004], [monthAt(1943, 12), 0.009], [monthAt(1945, 3), 0.014]];
const WORST = 0.22;

/** The controls, by the month. Mutates the state. */
export function controlsMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !inControl(state)) return;
  const now = calendarNow(state);
  const once = (key: string, at: number, run: () => void) => {
    if (now < at || g.done.includes(key)) return;
    g.done.push(key);
    run();
  };
  once('lid-1', LID_FIRST, () => news.push({ kind: 'finance', text: 'No company may pay its shareholders more than ten percent without asking the Finance Ministry, and the Finance Ministry would sooner not be asked. What is over is to go into war bonds.' }));
  once('lid-2', LID_SECOND, () => news.push({ kind: 'finance', text: 'The limit on dividends is now eight percent. Officials will tell each company what it may put into plant, pay to its managers and spend on dinners. A shareholder is a person who is helping the state to produce, and ought to be content with it.' }));
  once('subway', SUBWAY_TAKEN, () => {
    handOver(state, 'subway', 0.95, news, (roads, sum) => `The Teito Rapid Transit Authority has every tunnel under Tokyo from the first of July, by law. It pays ${sum} for what the ${roads} dug.`);
    news.push({ kind: 'building', text: 'Mr. Hayakawa dug the first subway in the East, and Mr. Goto dug the second and bought up the shares of the first. They were at law over the station where the two met. The state has made an authority to have both of them, and any others. Mr. Hayakawa has gone home to the country.' });
  });
  once('power', POWER_TAKEN, () => handOver(state, 'power', 0.95, news, (roads, sum, many) => `The four hundred companies that sell electric light are nine from the first of April. The ${roads} ${many ? 'have' : 'has'} given up the power houses and the lamps in the towns, and ${many ? 'have' : 'has'} ${sum} for them. The current for the cars comes with a bill.`));
  const wear = along(WEAR, now);
  if (wear > 0) for (const c of Object.values(state.companies)) c.condition = Math.max(Math.min(c.condition, WORST), c.condition - wear);
  savings(state, news);
}
