// Each scenario is its own country and its own age: the trunk line wars have
// state legislatures, Congress and Wall Street; the Railway Mania has
// Parliament, Capel Court and Lombard Street. The tables that hold those
// things are kept in their own modules, and each module registers here how
// to fill them for a scenario. When a game of another scenario comes into
// hand, every table is refilled in place, so whatever reads it, the game or
// the screen, reads the country the game is set in.

type Fill = (scenarioId: string) => void;

const fills: Fill[] = [];
let current = 'trunk-lines-1865';
let stage = 0;

/** The scenario whose tables are filled in now. */
export function eraOf(): string {
  return current;
}

/**
 * How far the map of the country in hand has moved since the scenario began.
 * Germany's does: 0 is the Germany of 1844, 1 the one Prussia made in 1866,
 * and 2 the Empire of 1871 (germanBorders.ts). In Japan it is the government
 * that moves: 0 is the Cabinet's Japan, and 1 the one with a Diet, from
 * November 1890 (japan.ts). From April 1905, at 2, there are electric roads
 * on the wide gauge as well (electricRoads.ts).
 */
export function stageOf(): number {
  return stage;
}

/** Register how a module fills its tables for a scenario. It is filled at once for the scenario in hand. */
export function onEra(fill: Fill): void {
  fills.push(fill);
  if (current !== 'trunk-lines-1865') fill(current);
}

/** Fill every table for this scenario, if they are not already. With no stage given, the one in hand stands. */
export function setEra(scenarioId: string, at?: number): void {
  const next = at ?? (scenarioId === current ? stage : 0);
  if (scenarioId === current && next === stage) return;
  current = scenarioId;
  stage = next;
  for (const f of fills) f(scenarioId);
}

/** Replace what a table holds, keeping the same object, so every module that imported it sees the new contents. */
export function refill<T extends object>(target: T, source: T): void {
  if (Array.isArray(target)) {
    (target as unknown[]).splice(0, (target as unknown[]).length, ...(source as unknown[]));
    return;
  }
  for (const k of Object.keys(target)) delete (target as Record<string, unknown>)[k];
  Object.assign(target, source);
}

export const MANIA = 'railway-mania-1844';
/** The Railway Interest: Britain from the bust of 1848 to the war of 1914. It keeps the Mania's Parliament, City and money, on a calendar of its own (interest.ts). */
export const INTEREST = 'railway-interest-1848';
export const isInterest = (scenarioId: string) => scenarioId === INTEREST;
export const isMania = (scenarioId: string) => scenarioId === MANIA;
/** The scenarios set in Great Britain. */
export const isBritain = (scenarioId: string) => scenarioId === MANIA || scenarioId === INTEREST;

export const INDIANA = 'indiana-1840';
export const isIndiana = (scenarioId: string) => scenarioId === INDIANA;
/** The Gateway to Chicago: the old Northwest, 1847 to 1874, as the trunk lines come over the mountains. */
export const GATEWAY = 'gateway-1847';
export const isGateway = (scenarioId: string) => scenarioId === GATEWAY;
/** The scenarios of the railroad fever, where roads of history are got up on their dates and the counties float schemes of their own (indiana.ts). */
export const isFever = (scenarioId: string) => scenarioId === INDIANA || scenarioId === GATEWAY;
/** The race for the Pacific: the West, 1864 to 1880. An American scenario, on a map of its own. */
export const PACIFIC = 'pacific-race-1864';
export const isPacific = (scenarioId: string) => scenarioId === PACIFIC;

/** Reconstruction: the South, 1865 to 1894, from the wrecked roads of the war to Morgan's Southern Railway. */
export const SOUTH = 'south-1865';
export const isSouth = (scenarioId: string) => scenarioId === SOUTH;

/** Germany before there was one: thirty-nine governments, state railroads and private ones, 1844 to 1871. */
export const GERMANY = 'germany-1844';
export const isGermany = (scenarioId: string) => scenarioId === GERMANY;

/** Japan: Rails of the Rising Sun, from the first private railroad of 1881. The map is built the way the maps of the wider world are, and the rest is its own (japan.ts). */
export const JAPAN = 'japan-1881';
export const isJapan = (scenarioId: string) => scenarioId === JAPAN;

/**
 * The maps of the wider world, played only in the sandbox (worldMaps/). They
 * run on the American rules, with their own towns, rivers, governments,
 * railroads, money, exchanges, banks and men.
 */
export const isWorldMap = (scenarioId: string) => scenarioId.startsWith('world-');

/** The country a scenario is set in, for whatever goes by countries: prices, people, wages and names. */
export type Nation = 'us' | 'gb' | 'de' | 'jp';
export const nationOf = (scenarioId: string): Nation => (isBritain(scenarioId) ? 'gb' : isGermany(scenarioId) ? 'de' : isJapan(scenarioId) ? 'jp' : 'us');

/** The scenario whose exchange, banks and brokers a game trades with: the race to the Pacific and the South share the trunk line market, the Gateway to Chicago Railroad Fever's, the Railway Interest the Mania's, and every other scenario keeps its own. */
export const marketOf = (scenarioId: string) => (isPacific(scenarioId) || isSouth(scenarioId) ? 'trunk-lines-1865' : isGateway(scenarioId) ? INDIANA : isInterest(scenarioId) ? MANIA : scenarioId);

/** One of four wordings, or sums, by the country the scenario is set in. */
export function inNation<T>(scenarioId: string, us: T, gb: T, de: T, jp: T): T {
  const n = nationOf(scenarioId);
  return n === 'gb' ? gb : n === 'de' ? de : n === 'jp' ? jp : us;
}

/** A man's family name: the last word of his name, or in Japan the first. In China the first too, for a Chinese name (its given name is hyphened, or it is one of the map's men). */
export function familyName(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = isJapan(eraOf()) || (eraOf() === 'world-china' && (/-/.test(words.at(-1) ?? '') || CHINESE_FAMILIES.has(words[0] ?? '')));
  return (first ? words[0] : words.at(-1)) ?? '';
}
const CHINESE_FAMILIES = new Set(['Chang', 'Goto', 'Wang', 'Lu', 'Jung', 'Yu', 'Li', 'Sheng', 'Liang', 'Tang', 'Wu', 'Chou', 'Hsu', 'Chen', 'Yuan', 'Tsao', 'Tuan', 'Sun', 'Kung', 'Soong', 'Rong', 'Zhang']);

/** The paper of record on a world map, or nothing elsewhere. */
export function worldPaper(scenarioId: string): string | undefined {
  return ({ 'world-south-america': 'La Nación', 'world-europe': 'Le Temps', 'world-russia': 'The Exchange Gazette', 'world-india': 'The Times of India', 'world-china': 'The North-China Herald' } as Record<string, string>)[scenarioId];
}

/** The exchange of a world map, by name, or nothing elsewhere. */
export function worldExchange(scenarioId: string): string | undefined {
  return ({ 'world-south-america': 'the Bolsa', 'world-europe': 'the Bourse', 'world-russia': 'the St. Petersburg Exchange', 'world-india': 'Dalal Street', 'world-china': 'the Shanghai share market' } as Record<string, string>)[scenarioId];
}
