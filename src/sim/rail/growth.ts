import { railroadsAt } from './network';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { hash } from './executives';
import { ARRIVALS, CENSUS, CENSUS_YEARS, LANDING_PLACE, LANDINGS, SETTLERS } from './growthData';
import { isMania } from './era';
import { growthFactor } from './operations';
import type { City } from './types';

// How the cities grow. Each year a city adds its own children, the
// immigrants who land at its wharves or come on from the ports, the settlers
// moving west through it (in Britain, the country people coming to the mill
// towns), and whatever more its railroads and trade draw. In a historic game
// the cities keep to their census figures on average, with the tides of
// immigration and settlement in the years they ran; in a sandbox with random
// growth each city's fortunes are its own.
//
// Traffic from a city grows with its people and with what each of them sends
// and buys, which rose as the country got richer.

export type GrowthMode = 'historic' | 'random';

/** A year's growth of a city, by where the people come from. All are yearly rates. */
export interface GrowthParts {
  natural: number;
  immigrants: number;
  /** Settlers moving west, or in Britain the country people coming to town. */
  settlers: number;
  /** More or fewer drawn by the railroads that serve the place, against what it had at the start. */
  railroads: number;
  total: number;
}

export interface CityGrowthState {
  /** Each city's people against the opening of the game. */
  index: Record<string, number>;
  /** This year's growth rate. */
  rate: Record<string, number>;
  /** Railroads serving each city when the game opened. */
  lines0: Record<string, number>;
}

/** Births over deaths a year. */
const NATURAL = { us: 0.011, gb: 0.01 };
/** Traffic per head grows as the country gets richer and trades more. Set so the network's traffic grows about as it did before cities grew one by one. */
export const PER_CAPITA = { us: 0.007, gb: 0.015 };
/** Average immigrants and settlers, for random growth and for years past the tables. */
const MEAN_ARRIVALS = { us: 330, gb: 80 };
/** A place no railroad reaches draws only this share of the newcomers it would. */
const UNSERVED = 0.5;
/** A place the railroad has just reached for the first time booms. */
const FIRST_LINE = 1.3;
/** Each railroad more (or fewer) than a place had at the start draws this much more (or less) of its newcomers. */
const PER_LINE = 0.15;
/** How far from usual a year's tide of immigrants or settlers moves a city's growth: 1 is fully, as the arrivals. */
const WAVE = 0.75;

const country = (scenarioId: string) => (isMania(scenarioId) ? 'gb' : 'us');

export function growthMode(state: Pick<RailGameState, 'sandbox'>): GrowthMode {
  return state.sandbox?.growth === 'random' ? 'random' : 'historic';
}

/** The year on the scenario's own clock, which the census tables follow. */
function mapYear(state: Pick<RailGameState, 'year' | 'sandbox'>): number {
  return state.year - (state.sandbox?.shift ?? 0);
}

/** Yearly growth between the two censuses either side of this year, or null past the tables. */
function censusRate(scenarioId: string, city: string, year: number): number | null {
  const years = CENSUS_YEARS[scenarioId];
  const p = CENSUS[scenarioId]?.[city];
  if (!years || !p) return null;
  let k = years.findIndex((_, i) => i < years.length - 1 && year < years[i + 1]!);
  if (k < 0) return null;
  if (year < years[0]!) k = 0;
  return Math.pow(p[k + 1]! / p[k]!, 1 / (years[k + 1]! - years[k]!)) - 1;
}

/** The census decade a year falls in, as its first and last years. */
function decadeOf(scenarioId: string, year: number): [number, number] {
  const years = CENSUS_YEARS[scenarioId] ?? [];
  for (let i = 0; i < years.length - 1; i++) if (year < years[i + 1]!) return [years[i]!, years[i + 1]! - 1];
  const start = Math.floor(year / 10) * 10;
  return [start, start + 9];
}

function mean(table: Record<number, number> | undefined, from: number, to: number, fallback: number): number {
  let s = 0;
  let n = 0;
  for (let y = from; y <= to; y++) if (table?.[y] !== undefined) { s += table[y]!; n++; }
  return n ? s / n : fallback;
}

/** A standard normal number that depends only on the strings given. */
function normal(...keys: (string | number)[]): number {
  const k = keys.join('|');
  const u = Math.max(1e-9, hash(`${k}|a`));
  const v = hash(`${k}|b`);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Immigrants landed this year, in thousands, and against the usual for the decade. */
export function arrivals(state: Pick<RailGameState, 'scenarioId' | 'year' | 'sandbox' | 'seed'>, year = mapYear(state)): { thousands: number; wave: number } {
  const c = country(state.scenarioId);
  if (growthMode(state) === 'random') {
    // A tide that runs for some years: each year carries something of the two before it.
    const z = (normal(state.seed, 'arrivals', year) + 0.7 * normal(state.seed, 'arrivals', year - 1) + 0.4 * normal(state.seed, 'arrivals', year - 2)) / Math.sqrt(1 + 0.49 + 0.16);
    const wave = Math.exp(0.4 * z - 0.08);
    return { thousands: Math.round(MEAN_ARRIVALS[c] * wave), wave };
  }
  const table = ARRIVALS[state.scenarioId];
  const [from, to] = decadeOf(state.scenarioId, year);
  const usual = mean(table, from, to, MEAN_ARRIVALS[c]);
  const thousands = table?.[year] ?? usual;
  return { thousands, wave: thousands / usual };
}

/** The westward (or townward) tide this year against the usual for the decade. */
function settlerWave(state: Pick<RailGameState, 'scenarioId' | 'year' | 'sandbox' | 'seed'>, year: number): number {
  if (growthMode(state) === 'random') {
    const z = (normal(state.seed, 'settlers', year) + 0.7 * normal(state.seed, 'settlers', year - 1)) / Math.sqrt(1.49);
    return Math.exp(0.25 * z - 0.03);
  }
  const table = SETTLERS[state.scenarioId];
  const [from, to] = decadeOf(state.scenarioId, year);
  return (table?.[year] ?? 1) / mean(table, from, to, 1);
}

/** Newcomers a year a place of its kind draws, before its own fortunes: the West fills fast, the mill and mine towns next. */
function usualNewcomers(scenarioId: string, city: City, people: number): number {
  let r: number;
  if (country(scenarioId) === 'gb') {
    r = 0.008;
    if (city.industry) r += 0.012;
    if (city.port === 'sea') r += 0.004;
  } else {
    r = city.west ? 0.04 : 0.009;
    if (city.industry && city.industry !== 'salt') r += 0.018;
    if (city.port === 'lake') r += 0.01;
    if (city.port === 'sea') r += 0.006;
  }
  // Big places fill more slowly than small ones; boom towns grow fastest of all.
  return r * Math.min(1.35, Math.max(0.65, Math.pow(60_000 / Math.max(1_000, people), 0.12)));
}

/** A city's fortune in random growth over a stretch of ten years: most ordinary, a few booms, a few busts. */
function fortune(seed: number, city: string, decade: number): number {
  const roll = hash(`${seed}|fortune|${city}|${decade}`);
  const luck = 0.01 * normal(seed, 'luck', city, decade);
  if (roll < 0.07) return luck + 0.035;
  if (roll > 0.93) return luck - 0.02;
  return luck;
}

/** Share of a city's newcomers who are immigrants, against settlers from elsewhere in the country. */
function immigrantShare(scenarioId: string, city: City): number {
  if (LANDINGS[scenarioId]?.[city.id]) return 0.85;
  if (country(scenarioId) === 'gb') return city.industry ? 0.3 : 0.15;
  if (city.west) return 0.4;
  return city.industry ? 0.55 : 0.45;
}

/** How a city's railroads draw people to it, against what it had at the start. */
function railDraw(lines: number, lines0: number): number {
  if (lines === 0) return UNSERVED;
  if (lines0 === 0) return FIRST_LINE;
  return Math.min(1.6, Math.max(0.6, 1 + PER_LINE * (lines - lines0)));
}

/** A city's growth this year, by where the people come from. */
export function growthParts(state: RailGameState, cityId: string, lines?: number): GrowthParts {
  const { network } = worldOf(state);
  const city = network.cities.get(cityId)!;
  const g = state.cityGrowth;
  const people = city.population * (g?.index[cityId] ?? 1);
  const year = mapYear(state);
  const c = country(state.scenarioId);
  const natural = NATURAL[c];
  const random = growthMode(state) === 'random';
  const census = random ? null : censusRate(state.scenarioId, cityId, year);
  const start = worldOf(state).scenario.startYear;
  let newcomers = census !== null ? census - natural : usualNewcomers(state.scenarioId, city, people) + (random ? fortune(state.seed, cityId, Math.floor((state.year - start) / 10)) : 0);
  if (newcomers <= 0) {
    // A place people are leaving: no tide brings them back.
    return { natural, immigrants: 0, settlers: newcomers, railroads: 0, total: natural + newcomers };
  }
  // Hard times keep people at home; good times bring them.
  newcomers *= Math.min(1.3, Math.max(0.6, 1 + (state.economy - 1)));
  const share = immigrantShare(state.scenarioId, city);
  const tide = (w: number) => 1 + WAVE * (w - 1);
  const immigrants = newcomers * share * tide(arrivals(state, year).wave);
  const settlers = newcomers * (1 - share) * (c === 'gb' || city.west ? tide(settlerWave(state, year)) : 1);
  const n = lines ?? railroadsAt(network, cityId).length;
  const draw = railDraw(n, g?.lines0[cityId] ?? n);
  const railroads = (immigrants + settlers) * (draw - 1);
  return { natural, immigrants, settlers, railroads, total: natural + immigrants + settlers + railroads };
}

const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;

function setRates(state: RailGameState): void {
  const g = state.cityGrowth!;
  const { network } = worldOf(state);
  for (const id of network.cities.keys()) g.rate[id] = round(growthParts(state, id, railroadsAt(network, id).length).total, 5);
}

/** Start the cities growing when a game opens. */
export function initGrowth(state: RailGameState): void {
  const { network } = worldOf(state);
  const lines0: Record<string, number> = {};
  const index: Record<string, number> = {};
  for (const id of network.cities.keys()) {
    lines0[id] = railroadsAt(network, id).length;
    index[id] = 1;
  }
  state.cityGrowth = { index, rate: {}, lines0 };
  setRates(state);
}

/** Years since the scenario opened, as operations counts them. */
function yearsIn(state: RailGameState): number {
  return state.year - worldOf(state).scenario.startYear + (state.month - 1) / 12;
}

/** A game saved before the cities grew one by one: carry on from where its traffic stood. */
function adopt(state: RailGameState): void {
  const { network } = worldOf(state);
  const years = yearsIn(state);
  const percap = Math.pow(1 + PER_CAPITA[country(state.scenarioId)], years);
  initGrowth(state);
  for (const [id, c] of network.cities) state.cityGrowth!.index[id] = round(growthFactor(c.west, years) / percap, 5);
}

/** A month of growth, at the turn of the month. In January the year's rates are set and the Gazette reports. */
export function growCities(state: RailGameState, news: RailNews[]): void {
  if (!state.cityGrowth) adopt(state);
  const g = state.cityGrowth!;
  for (const id of Object.keys(g.index)) g.index[id] = round(g.index[id]! * Math.pow(1 + (g.rate[id] ?? 0), 1 / 12), 5);
  // Cities a new company has added to the map since the game opened.
  for (const id of worldOf(state).network.cities.keys()) if (g.index[id] === undefined) { g.index[id] = 1; g.lines0[id] = 0; }
  if (state.month !== 1) return;
  setRates(state);
  news.push({ kind: 'report', text: censusNews(state) });
}

/** The January note on last year's immigrants and the fastest-growing cities. */
function censusNews(state: RailGameState): string {
  const { network } = worldOf(state);
  const last = arrivals(state, mapYear(state) - 1);
  const ports = LANDINGS[state.scenarioId] ?? {};
  const [port, share] = Object.entries(ports).sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  const place = LANDING_PLACE[state.scenarioId]?.[port];
  const thousands = Math.round(last.thousands) * 1000;
  const g = state.cityGrowth!;
  const big = [...network.cities.values()].filter((c) => c.population * (g.index[c.id] ?? 1) >= 20_000);
  const fastest = big.sort((a, b) => (g.rate[b.id] ?? 0) - (g.rate[a.id] ?? 0)).slice(0, 2);
  const pct = (r: number) => `${Math.round(r * 1000) / 10}%`;
  const gb = country(state.scenarioId) === 'gb';
  const atPort = Math.round((thousands * share) / 1000) * 1000;
  const landed = gb
    ? `Some ${thousands.toLocaleString('en-GB')} Irish crossed last year, most of them by ${place ?? 'Liverpool'}.`
    : `${thousands.toLocaleString('en-US')} immigrants landed last year, ${atPort.toLocaleString('en-US')} of them at ${place ?? 'New York'}.`;
  const tide = last.wave > 1.15 ? ' A heavy year.' : last.wave < 0.85 ? ' A thin year.' : '';
  const growing = fastest.length ? ` Growing fastest: ${fastest.map((c) => `${c.name}, ${pct(g.rate[c.id] ?? 0)} a year`).join(', and ')}.` : '';
  return `${landed}${tide}${growing}`;
}

/** What each city sends and buys against the opening of the game, for traffic: its people and their trade. */
export function trafficGrowth(state: RailGameState): Record<string, number> | undefined {
  const g = state.cityGrowth;
  if (!g) return undefined;
  const percap = Math.pow(1 + PER_CAPITA[country(state.scenarioId)], yearsIn(state));
  return Object.fromEntries(Object.entries(g.index).map(([id, i]) => [id, i * percap]));
}

/** A city's people now, by the growth since the game opened. */
export function populationNow(state: Pick<RailGameState, 'cityGrowth'>, city: City): number {
  return Math.round((city.population * (state.cityGrowth?.index[city.id] ?? 1)) / 100) * 100;
}
