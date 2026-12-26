import type { Abroad } from './abroad';
import { bankMonth, goldMonth, type BankBook } from './bankPanic';
import { sooner } from './branchLines';
import { busMonth } from './buses';
import { BOARD, PLAYER } from './control';
import { crownMonth } from './crown';
import { calendarNow, datedMergers, foundCompanies, historyOn, monthAt, onPaper, openLines, type DatedBooks } from './datedHistory';
import { electricMonth, type ElectricRoad } from './electricRoads';
import { isJapan } from './era';
import { houseMonth, type House } from './familyHouse';
import { gaugeMonth, heldForGauge, type GaugePlan } from './gaugeBill';
import { payCalls } from './germany';
import { moveBooks } from './germanUnion';
import { warsMonth, type GermanWar, type Service, type WarId } from './germanWars';
import { DIET_OPENS } from './japanesePolitics';
import './japaneseParties';
import { purchaseMonth, type Purchase } from './japanPurchase';
import { raidsMonth } from './airRaids';
import { endsMonth } from './japanEnds';
import { quakeMonth } from './kantoQuake';
import { laterMonth } from './laterJapan';
import type { LightRailway } from './lightRailways';
import { coin } from './money';
import { effectiveMood, CONGRESS } from './politics';
import { riceMonth } from './riceRiots';
import { controlsMonth, type ControlBook } from './warControls';
import { loansMonth, type WarLoan } from './warLoans';
import { ordersMonth } from './warOrders';
import { heldBack, leavesMonth, type Leaves } from './wantedLines';
import { PAR, railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';

// Japan's railroads from 1881. The state had built what there was, and had no
// money to build more, so it lent its name to private men: eight percent for
// the Nippon Railway, whatever its trains earned, and later two thousand yen a
// mile for the Sanyo and the Kyushu. The companies build the lines they built
// on their dates, as everywhere with a calendar (datedHistory.ts). Around them
// the paper money is burned until prices fall by a third, money grows cheap
// in 1886, everybody floats a railroad, and the calls all fall due in 1890.
// After that come the lines the law of 1892 kept for the state (wantedLines.ts),
// the wars with China and Russia (germanWars.ts, warLoans.ts), and the
// purchase of 1906 (japanPurchase.ts). What is left to private men then is
// electric roads (electricRoads.ts), light railways, Manchuria, and the two
// quarrels of the Diet, over the gauge (gaugeBill.ts) and over whose district
// comes first (branchLines.ts). The earthquake of 1923 (kantoQuake.ts), the bus
// (buses.ts), the bank panic of 1927 and the gold of 1930 (bankPanic.ts) try
// what they have made of it, and most of the rich hold what is left through a
// house of their own (familyHouse.ts). From 1937 the war takes all of it in hand,
// a piece at a time (warControls.ts, warOrders.ts), and then the raids come
// (airRaids.ts), and the wireless at noon (japanEnds.ts).

/** What the treasury does for a road: makes its dividend up to a promised rate, or pays it for every mile it opens. */
export interface Aid {
  /** The dividend promised, a year on the face of the shares, and the month the promise ends, on the calendar. */
  rate?: number;
  until?: number;
  /** Paid for each mile opened, and the miles already paid for. */
  perMile?: number;
  miles?: number;
  /** Paid out so far, less what the road has paid back. */
  paid: number;
}

export interface JapanState extends DatedBooks {
  /** The Diet sits in Tokyo. */
  diet?: boolean;
  aid: Record<string, Aid>;
  /** Lines of the law of 1892 that the Diet has let a company have, and the month it last refused one (wantedLines.ts). */
  leaves?: Leaves;
  asked?: Record<string, number>;
  /** The war in hand, or the one now looked for (germanWars.ts), and how a road of yours served in each. */
  war?: GermanWar;
  served?: Partial<Record<WarId, Service>>;
  /** The war loan a minister has open for you (warLoans.ts). */
  loan?: WarLoan;
  /** The purchase of the private railroads (japanPurchase.ts). */
  purchase?: Purchase;
  /** The electric roads, by company, and whether the tables call the wide gauge by its feet yet (electricRoads.ts). */
  electric?: Record<string, ElectricRoad>;
  wires?: boolean;
  /** Your light railways under the law of 1910 (lightRailways.ts), and your shares in Manchuria, Taiwan and Korea (abroad.ts). */
  light?: LightRailway[];
  nextLight?: number;
  abroad?: Abroad;
  /** The wide gauge before the Diet (gaugeBill.ts). */
  gauge?: GaugePlan;
  /** Months sooner that lines of the state's are to open, for a consideration (branchLines.ts). */
  early?: Record<string, number>;
  /** The month by which the streets want an answer (riceRiots.ts). */
  rice?: number;
  /** The month by which your trains must be told what they are for (kantoQuake.ts), and what you had when the ground moved. */
  quake?: number;
  before?: number;
  /** What you had when the depression was at its end, in September 1931. */
  after?: number;
  /** The highways each road of yours runs buses on (buses.ts). */
  buses?: Record<string, number>;
  /** Where your money was in April 1927 (bankPanic.ts). */
  bank?: BankBook;
  /** The company you hold your railroads through (familyHouse.ts). */
  house?: House;
  /** The war years from 1937: what the state has frozen, joined and taken of yours (warControls.ts, warOrders.ts, airRaids.ts). */
  control?: ControlBook;
}

export type AidKind = 'dividend' | 'mile';

/** The Nippon Railway's eight percent, and when the last of it ran out. */
const NIPPON_RATE = 0.08;
const NIPPON_UNTIL = monthAt(1906, 11);
/** What a trunk line got for each mile from 1888. */
export const MILE_AID = 2_000;
const MILE_ROADS = ['jp-sanyo', 'jp-kyushu'];
/** What the Cabinet will promise on a road of yours while it is still promising. */
export const DIVIDEND_AID = 0.06;
export const DIVIDEND_YEARS = 10;
/** The Cabinet guarantees nothing after this month, and pays by the mile from the other. The construction law of June 1892 ends that too. */
const LAST_PROMISE = monthAt(1885, 6);
const FIRST_MILE = monthAt(1887, 3);
const LAST_MILE = monthAt(1892, 6);
/** The government helps main lines only: miles open, building or before a governor. */
export const AID_MILES = 30;
export const AID_MOOD = 0.15;
/** Above this yearly dividend a road pays the treasury back half of the rest. */
export const REPAY_ABOVE = 0.1;
const REPAY = 0.5;

export function japanOf(state: RailGameState): JapanState {
  return (state.japan ??= { subscribed: {}, opened: [], done: [], aid: {} });
}

/** The opening books: how money stood in November 1881, and the Nippon Railway on paper with the treasury behind it. Mutates the state. */
export function seedJapan(state: RailGameState): void {
  if (!isJapan(state.scenarioId)) return;
  const g = japanOf(state);
  for (const rr of worldOf(state).scenario.railroads) {
    if (state.companies[rr.id] && !rr.crown && !rr.segments.length) onPaper(state, rr.id, rr.stock);
  }
  if (!historyOn(state)) return;
  const nippon = state.companies['jp-nippon'];
  if (nippon) {
    nippon.guaranteed = NIPPON_RATE;
    g.aid['jp-nippon'] = { rate: NIPPON_RATE, until: NIPPON_UNTIL, paid: 0 };
  }
  if (!state.sandbox) {
    state.market = along(MONEY, 1881.85, 1);
    state.economy = along(MONEY, 1881.85, 2);
  }
}

/** Kabutocho and business against an ordinary year: Matsukata's deflation, the company boom, the crash of 1890, the second boom on China's indemnity and the two bad years it was paid for in, the great rise after the war with Russia, which broke in January 1907, the greater one that other people's war made and March 1920 ended, Mr. Takahashi's cheap money of 1932, and from 1937 a market that is not allowed to fall. */
const MONEY: readonly (readonly [year: number, market: number, economy: number])[] = [
  [1881.8, 0.95, 0.97], [1882.5, 0.85, 0.9], [1883.5, 0.8, 0.84], [1884.5, 0.74, 0.8], [1885.5, 0.78, 0.83], [1886.4, 1, 0.94], [1887.5, 1.15, 1.04], [1888.5, 1.15, 1.07],
  [1889.6, 1.24, 1.08], [1890.05, 1.1, 1], [1890.4, 0.86, 0.92], [1890.8, 0.8, 0.88], [1891.5, 0.87, 0.93], [1892.3, 0.92, 0.97], [1893.5, 1.06, 1.01],
  [1894.55, 1, 1], [1894.75, 0.86, 0.95], [1895.4, 1.02, 1.01], [1895.9, 1.22, 1.07], [1896.7, 1.14, 1.09], [1897.5, 1, 1.06], [1898.3, 0.84, 0.97], [1899.6, 1.04, 1.04], [1900.4, 0.92, 0.99], [1901.3, 0.76, 0.91],
  [1902.5, 0.86, 0.95], [1903.7, 0.96, 0.99], [1904.15, 0.78, 0.92], [1904.8, 0.86, 0.96], [1905.4, 1, 1.02], [1905.9, 1.06, 1.03], [1906.6, 1.25, 1.1], [1907.04, 1.5, 1.14], [1907.2, 1.08, 1.06], [1907.5, 0.9, 1], [1907.95, 0.78, 0.94], [1908.5, 0.8, 0.94],
  [1909.5, 0.92, 0.97], [1910.3, 1.08, 1.01], [1912, 1.04, 1.03], [1913.6, 0.95, 1], [1914.5, 0.9, 0.97], [1914.75, 0.76, 0.91], [1915.5, 0.86, 0.95], [1915.95, 1.1, 1.03], [1916.92, 1.42, 1.13], [1917.1, 1.15, 1.12],
  [1917.8, 1.24, 1.16], [1918.6, 1.26, 1.17], [1918.92, 0.98, 1.08], [1919.5, 1.22, 1.12], [1920.1, 1.55, 1.18], [1920.3, 0.95, 1], [1920.6, 0.74, 0.88], [1921.6, 0.88, 0.94], [1922.2, 0.86, 0.94], [1923.2, 0.84, 0.95], [1923.65, 0.86, 0.95],
  [1923.8, 0.74, 0.88], [1924.3, 0.88, 0.96], [1924.9, 0.8, 0.94], [1926.1, 0.94, 0.97], [1927.15, 0.92, 0.95], [1927.35, 0.68, 0.86], [1928.4, 0.92, 0.95], [1929.2, 0.9, 0.96], [1929.8, 0.76, 0.92],
  [1930.1, 0.72, 0.89], [1930.45, 0.58, 0.82], [1930.85, 0.44, 0.77], [1931.4, 0.58, 0.8], [1931.75, 0.52, 0.79],
  [1931.94, 0.56, 0.8], [1932.15, 0.86, 0.86], [1932.4, 0.72, 0.85], [1932.95, 1.04, 0.95], [1933.6, 1, 0.98], [1934.2, 1.08, 1.01], [1934.9, 0.96, 1], [1936.1, 1.04, 1.03], [1936.2, 0.88, 1.02], [1937.15, 1.2, 1.1],
  [1937.75, 0.88, 1.08], [1938.8, 0.98, 1.09], [1939.65, 0.94, 1.09], [1940.3, 1.06, 1.09], [1940.8, 0.9, 1.06], [1941.62, 0.78, 1.04], [1942.1, 1, 1.05], [1943.4, 0.98, 1.03], [1944.2, 0.92, 0.99], [1944.9, 0.86, 0.94], [1945.3, 0.76, 0.84], [1945.75, 0.66, 0.74],
];
/** The years of easy money in each war, and the most that good times strain it. */
const WAR_MONEY = [[1915.6, 1920.1], [1937.6, 1946]] as const;
const WAR_STRAIN = 0.45;
/** How far the market and trade go toward that in a month. */
const PULL = 0.4;

function along(path: typeof MONEY, y: number, k: 1 | 2): number {
  const i = path.findIndex(([at]) => at > y);
  if (i < 0) return path.at(-1)![k];
  if (i === 0) return path[0]![k];
  const [a, b] = [path[i - 1]!, path[i]!];
  return a[k] + ((b[k] - a[k]) * (y - a[0])) / (b[0] - a[0]);
}

function money(state: RailGameState): void {
  const y = calendarNow(state) / 12;
  if (state.sandbox || y >= MONEY.at(-1)![0]) return;
  state.market += PULL * (along(MONEY, y, 1) - state.market);
  state.economy += PULL * (along(MONEY, y, 2) - state.economy);
  // Gold was coming in by every ship in the first, and no bank broke until March 1920. In the second no bank was let.
  if (state.cycle && WAR_MONEY.some(([from, to]) => y >= from && y < to)) state.cycle.strain = Math.min(state.cycle.strain, WAR_STRAIN);
}

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const milesOpen = (state: RailGameState, id: string) => (worldOf(state).network.railroads.get(id)?.segments ?? []).reduce((n, s) => n + s.miles, 0);

/** The dividend of a promised road after the treasury has done its part, or had its part back. Mutates the state. */
export function treasuryPays(state: RailGameState, id: string, dividend: number): number {
  const c = state.companies[id];
  const a = state.japan?.aid[id];
  if (!c || !a?.rate || c.crown || c.receivership > 0) return dividend;
  const face = PAR / (c.split ?? 1);
  const floor = (face * a.rate) / 2;
  if (dividend < floor) {
    const paid = Math.round((floor - dividend) * c.shares);
    c.treasury += paid;
    a.paid += paid;
    return floor;
  }
  const over = dividend - (face * REPAY_ABOVE) / 2;
  if (over > 0 && a.paid > 0) {
    const back = Math.min(a.paid, Math.round(over * REPAY * c.shares));
    c.treasury -= back;
    a.paid -= back;
    return dividend - back / c.shares;
  }
  return dividend;
}

/** What the government would give a road now, if it gave it anything. */
export function aidOnOffer(state: RailGameState): AidKind | null {
  if (!historyOn(state)) return 'mile';
  const now = calendarNow(state);
  return now <= LAST_PROMISE ? 'dividend' : now >= FIRST_MILE && now <= LAST_MILE ? 'mile' : null;
}

/** Why the government will not help a road of yours. */
export function aidProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!isJapan(state.scenarioId) || !c || c.crown) return 'There is nothing to ask.';
  if (state.finished) return 'The game is over.';
  if (c.controller !== PLAYER) return 'You do not run this road.';
  if (state.japan?.aid[id]) return 'The government helps it already.';
  if (c.receivership > 0) return 'The government will not help a road in a receiver\'s hands.';
  const kind = aidOnOffer(state);
  if (!kind) return calendarNow(state) > LAST_MILE ? 'Under the new construction law the government keeps its money for its own lines.' : 'Count Matsukata will sign nothing that costs money. Ask again in 1887.';
  const planned = state.projects.filter((p) => p.railroad === id && !p.upgrade).reduce((n, p) => n + p.miles, 0);
  if (milesOpen(state, id) + planned < AID_MILES) return `The government helps main lines. Have ${AID_MILES} miles open or before the governors.`;
  if (effectiveMood(state, CONGRESS) < AID_MOOD) return `${CONGRESS === 'the Diet' ? 'The Diet' : 'The Cabinet'} is not friendly enough to you.`;
  return null;
}

/** Ask, and get it. The caller checks aidProblem. Mutates the state. */
export function askAid(state: RailGameState, id: string, news: RailNews[]): void {
  const g = japanOf(state);
  const c = state.companies[id]!;
  const short = shortOf(state, id);
  if (aidOnOffer(state) === 'dividend') {
    c.guaranteed = DIVIDEND_AID;
    g.aid[id] = { rate: DIVIDEND_AID, until: calendarNow(state) + DIVIDEND_YEARS * 12, paid: 0 };
    news.push({ kind: 'politics', railroad: id, text: `The Cabinet puts its seal to six percent on every share of the ${short} for ten years, whatever the trains earn. Mr. Inoue of the Railway Bureau was against it, and will send a man to count your sleepers.` });
    return;
  }
  g.aid[id] = { perMile: MILE_AID, miles: milesOpen(state, id), paid: 0 };
  news.push({ kind: 'politics', railroad: id, text: `The government will pay the ${short} ${coin(MILE_AID)} for every mile it opens from today. It is the bargain the Sanyo had.` });
}

/** Pay for the miles opened since last month, and let promises run out. Mutates the state. */
function aidMonth(state: RailGameState, g: JapanState, news: RailNews[]): void {
  for (const [id, a] of Object.entries(g.aid)) {
    const c = state.companies[id];
    if (!c || c.crown) {
      delete g.aid[id];
      continue;
    }
    if (a.until !== undefined && calendarNow(state) > a.until) {
      delete g.aid[id];
      delete c.guaranteed;
      news.push({ kind: 'finance', railroad: id, text: `The government's promise to the shareholders of the ${shortOf(state, id)} has run out. From today its dividend is what it earns.` });
      continue;
    }
    if (!a.perMile || c.receivership > 0) continue;
    const open = milesOpen(state, id);
    const due = Math.round((open - (a.miles ?? 0)) * a.perMile);
    a.miles = Math.max(open, a.miles ?? 0);
    if (due <= 0) continue;
    c.treasury += due;
    a.paid += due;
    if (c.controller === PLAYER) news.push({ kind: 'finance', railroad: id, text: `The Finance Ministry pays the ${shortOf(state, id)} ${coin(due)} for the miles it has opened.` });
  }
}

/** The state's railroad in Hokkaido goes to the coal company, for a price that will be talked about. */
const COLLIERY = 'jp-horonai';
const COLLIERY_SALE = monthAt(1889, 11);
const COLLIERY_STOCK = 6_500_000;

function colliery(state: RailGameState, g: JapanState, news: RailNews[]): void {
  if (g.done.includes('colliery') || calendarNow(state) < COLLIERY_SALE) return;
  g.done.push('colliery');
  const c = state.companies[COLLIERY];
  if (!c?.crown) return;
  delete c.crown;
  c.shares = COLLIERY_STOCK / PAR;
  Object.assign(c, { controller: BOARD, stakes: { [BOARD]: Math.round(c.shares * 0.2) }, treasury: Math.round(COLLIERY_STOCK * 0.03), dividend: 0 });
  onPaper(state, COLLIERY, COLLIERY_STOCK);
  state.renamed = { ...state.renamed, [COLLIERY]: { name: 'Hokkaido Colliery and Railway', short: 'Hokkaido Colliery' } };
  news.push({ kind: 'control', railroad: COLLIERY, text: 'The government sells its railroad in Hokkaido, with the coal mines at the end of it, for three hundred and fifty-two thousand yen. The buyer is a company got up by Hori Motoi, who until this summer was the official in charge of them. The papers can do that sum without an abacus.' });
}

/** The first Diet sits: a national body that can be talked to, in place of nine men round a table. Mutates the state. */
function openDiet(state: RailGameState, g: JapanState, news: RailNews[]): void {
  if (g.diet || calendarNow(state) < monthAt(...DIET_OPENS)) return;
  const was = CONGRESS;
  g.diet = true;
  // The tables turn to the new government before its books are opened.
  worldOf(state);
  moveBooks(state, was, []);
  news.push({ kind: 'politics', text: 'The Emperor opens the first Diet on the twenty-ninth of November, in a wooden building at Hibiya that smells of varnish. Three hundred members of the lower house were chosen by one man in ninety. They cannot dismiss a minister, but they can refuse a budget, and mean to. What a railroad wanted of the Cabinet it must now ask of them as well.' });
}

/** Japan's month. Mutates the state. */
export function japanMonth(state: RailGameState, news: RailNews[]): void {
  if (!isJapan(state.scenarioId) || state.finished) return;
  const g = japanOf(state);
  crownMonth(state);
  if (historyOn(state)) {
    foundCompanies(state, news, (id) => {
      if (MILE_ROADS.includes(id)) g.aid[id] = { perMile: MILE_AID, miles: 0, paid: 0 };
    });
    colliery(state, g, news);
    datedMergers(state, news);
    leavesMonth(state, news);
    openLines(state, news, (o) => heldBack(state, o) || heldForGauge(state, o), (o) => sooner(state, o));
    money(state);
  }
  electricMonth(state, news);
  openDiet(state, g, news);
  aidMonth(state, g, news);
  payCalls(state, g, news);
  if (historyOn(state)) {
    warsMonth(state, news);
    loansMonth(state, news);
    purchaseMonth(state, news);
    laterMonth(state, news);
    gaugeMonth(state, news);
    riceMonth(state, news);
    quakeMonth(state, news);
    busMonth(state, news);
    bankMonth(state, news);
    goldMonth(state, news);
    controlsMonth(state, news);
    ordersMonth(state, news);
    raidsMonth(state, news);
    endsMonth(state, news);
    if (calendarNow(state) === monthAt(1931, 9)) g.after = Math.round(railNetWorth(state));
  }
  houseMonth(state, news);
}
