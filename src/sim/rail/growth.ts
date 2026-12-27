import { marketMapOf } from './scenarios/marketRegions';
import { coalPull } from './coalRate';
import { railroadsAt, type Network } from './network';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { marketAccess } from './access';
import { townPeopleFromWorks } from './capitalists';
import { hash } from './executives';
import { ARRIVALS, CENSUS, CENSUS_YEARS, LANDING_PLACE, LANDINGS, SETTLERS } from './growthData';
import { isSouth, nationOf, isGermany, isInterest, isJapan } from './era';
import { cottonDraw, cottonMix } from './cotton';
import { BRITISH_TRADE, growthFactor } from './operations';
import { wageDraw } from './regionWages';
import type { City, Freight } from './types';
import { onMapCities } from './edgeTowns';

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
//
// What the railroads do for a place is its access to markets (access.ts): a
// line that brings the cities nearer, cheaper charges, a second road to keep
// the first honest. Works bring their hands and the hands' families, who come
// over a year or so and drift away again when the works close. A strike of
// coal or oil brings a rush of fortune seekers. And a town full of works
// sends more of its own manufactures than its size alone would make.

export type GrowthMode = 'historic' | 'random';

/** A year's growth of a city, by where the people come from. All are yearly rates. */
export interface GrowthParts {
  natural: number;
  immigrants: number;
  /** Settlers moving west, or in Britain the country people coming to town. */
  settlers: number;
  /** More or fewer drawn by the railroads that serve the place, by its access to markets against what it had at the start. */
  railroads: number;
  /** More or fewer for the going wage there against the rest of the country's. */
  pay: number;
  /** The hands and families coming to its works this year, or leaving closed ones. */
  works: number;
  /** Fortune seekers after a strike of coal, oil or ore. */
  rush: number;
  total: number;
  /** Its access to markets against when the game opened (or the railroad first came): 1.2 is a fifth better. Missing where no railroad serves it. */
  access?: number;
}

export interface CityGrowthState {
  /** Each city's people against the opening of the game. */
  index: Record<string, number>;
  /** This year's growth rate. */
  rate: Record<string, number>;
  /** Railroads serving each city when the game opened. */
  lines0: Record<string, number>;
  /** Each city's access to markets when the game opened, or when the railroad first reached it. Missing for a place no railroad has reached. */
  access0?: Record<string, number>;
  /** People in each city who came for its works: the hands and their families. */
  hands?: Record<string, number>;
  /** The part of each city's yearly rate that is newcomers after good pay, or kept away by poor. Only on maps with regional wages. */
  drawn?: Record<string, number>;
  /** Months left of a rush after a strike of coal, oil or ore, by city. */
  rush?: Record<string, number>;
}

/** Births over deaths a year. */
const NATURAL = { us: 0.011, gb: 0.01, de: 0.009, jp: 0.009 };
/** Traffic per head grows as the country gets richer and trades more. Set so the network's traffic grows about as it did before cities grew one by one. */
export const PER_CAPITA = { us: 0.007, gb: BRITISH_TRADE, de: 0.012, jp: 0.012 };
/** Average immigrants and settlers, for random growth and for years past the tables. */
const MEAN_ARRIVALS = { us: 330, gb: 80, de: 85, jp: 240 };
/** A place no railroad reaches draws only this share of the newcomers it would. */
const UNSERVED = 0.5;
/** A place the railroad has just reached for the first time booms. */
const FIRST_LINE = 1.3;
/** How far from usual a year's tide of immigrants or settlers moves a city's growth: 1 is fully, as the arrivals. */
const WAVE = 0.75;
/** How hard better access to markets draws newcomers: doubling it draws about two fifths more. */
export const ACCESS_PULL = 0.5;
/** The most and the least a place's railroads can make of its newcomers. */
const DRAW_MAX = 1.8;
const DRAW_MIN = 0.6;
/** Share of the gap to its works' full complement of hands that comes each month, and that leaves when works close. */
const HANDS_COME = 1 / 12;
const HANDS_GO = 1 / 24;
/** Months a rush runs after a strike, and how fast it fills the town each month. */
export const RUSH_MONTHS = 18;
const RUSH_RATE: Partial<Record<NonNullable<City['industry']>, number>> = { oil: 0.025, coal: 0.009, iron: 0.008, salt: 0.006, lumber: 0.007 };
const RUSH_ELSE = 0.008;

const country = nationOf;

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

/** A town growing this fast by the census is a boom town. */
const BOOM = 0.15;
/** Over several decades a slower one is too. */
const LONG_BOOM = 0.02;
/** It may run this far ahead of its census before the boom begins to slacken. */
const BOOM_AHEAD = 1.3;

/**
 * How much of its tide a boom town still draws. The census of a place like
 * Birmingham already counts the railroads and furnaces that made it, so one
 * that has run ahead of its history draws less, or it would pass Atlanta in
 * ten years.
 */
function boomRoom(state: RailGameState, city: City, people: number, year: number): number {
  const long = isInterest(state.scenarioId) || isJapan(state.scenarioId);
  if (!isSouth(state.scenarioId) && !long) return 1;
  const years = CENSUS_YEARS[state.scenarioId];
  const row = CENSUS[state.scenarioId]?.[city.id];
  if (!years || !row || (censusRate(state.scenarioId, city.id, year) ?? 0) < (long ? LONG_BOOM : BOOM)) return 1;
  const start = worldOf(state).scenario.startYear;
  const level = (city.population * along(years, row, year)) / along(years, row, start);
  return Math.min(1, (level * BOOM_AHEAD) / Math.max(1, people));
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
  if (country(scenarioId) !== 'us') {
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
  // Germany sends its emigrants out and takes few in. Newcomers to its towns are country people.
  if (country(scenarioId) === 'de') return 0.03;
  if (city.west) return 0.4;
  return city.industry ? 0.55 : 0.45;
}

/** The roads' charges against the going rate, the middle of all the roads' charges, so that only what a road does to its towns counts and not the times. */
export function accessRates(state: Pick<RailGameState, 'companies'>): Record<string, number> {
  const all = Object.values(state.companies).map((c) => c.rateIndex).filter((r) => r > 0).sort((a, b) => a - b);
  const going = all.length ? all[Math.floor(all.length / 2)]! : 1;
  const out: Record<string, number> = {};
  for (const [id, c] of Object.entries(state.companies)) out[id] = c.rateIndex / going;
  return out;
}

/** A city's access to markets now, by its railroads, the boats and the wagons, at the roads' charges. */
export function accessNow(state: RailGameState, cityId: string, network: Network = worldOf(state).network): number {
  return marketAccess(network, cityId, accessRates(state));
}

/** How a city's railroads draw people to it: none at all, the first railroad, and its access to markets against when the railroad came. */
function railDraw(lines: number, lines0: number, access: number | undefined, access0: number | undefined): number {
  if (lines === 0) return UNSERVED;
  const reach = access !== undefined && access0 ? Math.pow(access / access0, ACCESS_PULL) : 1;
  return Math.min(DRAW_MAX, Math.max(DRAW_MIN, (lines0 === 0 ? FIRST_LINE : 1) * reach));
}

/** People the works in each city employ, with their families, at full complement. */
function worksTargets(state: RailGameState): Record<string, number> {
  return townPeopleFromWorks(state);
}

/** This year's hands coming to a city's works, as a share of its people. */
function worksPart(state: RailGameState, cityId: string, people: number): number {
  const have = state.cityGrowth?.hands?.[cityId] ?? 0;
  const want = worksTargets(state)[cityId] ?? 0;
  const k = want >= have ? HANDS_COME : HANDS_GO;
  return ((want - have) * (1 - Math.pow(1 - k, 12))) / Math.max(1, people);
}

/** How fast a rush fills a town each month. */
function rushRate(city: City): number {
  return (city.industry && RUSH_RATE[city.industry]) || RUSH_ELSE;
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
  const works = worksPart(state, cityId, people);
  const months = g?.rush?.[cityId] ?? 0;
  const rush = months > 0 ? Math.pow(1 + rushRate(city), Math.min(12, months)) - 1 : 0;
  if (newcomers <= 0) {
    // A place people are leaving: no tide brings them back.
    return { natural, immigrants: 0, settlers: newcomers, railroads: 0, pay: 0, works, rush, total: natural + newcomers + works + rush };
  }
  // Hard times keep people at home; good times bring them.
  newcomers *= Math.min(1.3, Math.max(0.6, 1 + (state.economy - 1)));
  newcomers *= cottonDraw(state, city);
  newcomers += coalPull(state, city, () => railroadsAt(network, cityId));
  if (census !== null) newcomers *= boomRoom(state, city, people, year);
  const share = immigrantShare(state.scenarioId, city);
  const tide = (w: number) => 1 + WAVE * (w - 1);
  const immigrants = newcomers * share * tide(arrivals(state, year).wave);
  const settlers = newcomers * (1 - share) * (c !== 'us' || city.west ? tide(settlerWave(state, year)) : 1);
  const n = lines ?? railroadsAt(network, cityId).length;
  const lines0 = g?.lines0[cityId] ?? n;
  const access0 = g?.access0?.[cityId];
  const access = n > 0 && access0 ? accessNow(state, cityId, network) : undefined;
  const draw = railDraw(n, lines0, access, access0);
  const railroads = (immigrants + settlers) * (draw - 1);
  const pay = (immigrants + settlers + railroads) * (wageDraw(state, cityId, network) - 1);
  return {
    natural, immigrants, settlers, railroads, pay, works, rush, total: natural + immigrants + settlers + railroads + pay + works + rush,
    ...(access !== undefined && access0 ? { access: access / access0 } : {}),
  };
}

/** Never a minus nothing, which a save would not give back. */
const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places + 0;

function setRates(state: RailGameState): void {
  const g = state.cityGrowth!;
  const { network } = worldOf(state);
  // A place the railroad reaches for the first time measures its access from then on.
  const access0 = (g.access0 ??= {});
  const rates = accessRates(state);
  for (const id of network.cities.keys()) {
    if (access0[id] === undefined && railroadsAt(network, id).length) access0[id] = round(marketAccess(network, id, rates), 3);
  }
  for (const id of network.cities.keys()) {
    const p = growthParts(state, id, railroadsAt(network, id).length);
    // The works' hands and a rush come month by month on their own, not in the year's rate.
    g.rate[id] = round(p.total - p.works - p.rush, 5);
    if (state.wages) (g.drawn ??= {})[id] = round(p.pay, 5);
  }
}

/** Start the cities growing when a game opens, at the sizes given against the map's (all 1 when none are given). */
export function initGrowth(state: RailGameState, sizes?: Record<string, number>): void {
  const { network } = worldOf(state);
  const lines0: Record<string, number> = {};
  const index: Record<string, number> = {};
  for (const id of network.cities.keys()) {
    lines0[id] = railroadsAt(network, id).length;
    index[id] = sizes?.[id] ?? 1;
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
  const { network } = worldOf(state);
  for (const id of Object.keys(g.index)) g.index[id] = round(g.index[id]! * Math.pow(1 + (g.rate[id] ?? 0), 1 / 12), 5);
  // Cities a new company has added to the map since the game opened.
  for (const id of network.cities.keys()) if (g.index[id] === undefined) { g.index[id] = 1; g.lines0[id] = 0; }
  // The hands come to the works, and drift away from works that close.
  const want = worksTargets(state);
  const hands = g.hands ?? {};
  for (const id of new Set([...Object.keys(hands), ...Object.keys(want)])) {
    const city = network.cities.get(id);
    if (!city || g.index[id] === undefined) continue;
    const have = hands[id] ?? 0;
    const target = want[id] ?? 0;
    const gap = target - have;
    const step = Math.abs(gap) < 25 ? gap : gap * (gap > 0 ? HANDS_COME : HANDS_GO);
    if (step === 0) continue;
    hands[id] = Math.round(have + step);
    if (hands[id] === 0) delete hands[id];
    g.index[id] = round(Math.max(0.05, g.index[id]! + step / city.population), 5);
  }
  if (Object.keys(hands).length) g.hands = hands;
  else delete g.hands;
  // A rush after a strike.
  for (const [id, months] of Object.entries(g.rush ?? {})) {
    const city = network.cities.get(id);
    if (city && g.index[id] !== undefined) g.index[id] = round(g.index[id]! * (1 + rushRate(city)), 5);
    if (months <= 1) delete g.rush![id];
    else g.rush![id] = months - 1;
  }
  if (g.rush && !Object.keys(g.rush).length) delete g.rush;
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
  const big = onMapCities(network.cities.values()).filter((c) => c.population * (g.index[c.id] ?? 1) >= 20_000);
  const fastest = big.sort((a, b) => (g.rate[b.id] ?? 0) - (g.rate[a.id] ?? 0)).slice(0, 2);
  const pct = (r: number) => `${Math.round(r * 1000) / 10}%`;
  const gb = country(state.scenarioId) === 'gb';
  const atPort = Math.round((thousands * share) / 1000) * 1000;
  const landed = isGermany(state.scenarioId)
    ? `Some ${thousands.toLocaleString('en-US')} Germans took ship for America last year, most of them by ${place ?? 'Bremen'}.`
    : isJapan(state.scenarioId)
    ? `Some ${thousands.toLocaleString('en-US')} country people left home for good last year, most of them for ${place ?? 'Tokyo'}.`
    : gb
    ? `Some ${thousands.toLocaleString('en-GB')} Irish crossed last year, most of them by ${place ?? 'Liverpool'}.`
    : `${thousands.toLocaleString('en-US')} immigrants landed last year, ${atPort.toLocaleString('en-US')} of them at ${place ?? 'New York'}.`;
  const tide = last.wave > 1.15 ? ' A heavy year.' : last.wave < 0.85 ? ' A thin year.' : '';
  const growing = fastest.length ? ` Growing fastest are ${fastest.map((c) => `${c.name}, ${pct(g.rate[c.id] ?? 0)} a year`).join(', and ')}.` : '';
  return `${landed}${tide}${growing}`;
}

/** What each city sends and buys against the opening of the game, for traffic: its people and their trade. */
export function trafficGrowth(state: RailGameState): Record<string, number> | undefined {
  const g = state.cityGrowth;
  if (!g) return undefined;
  const percap = Math.pow(1 + PER_CAPITA[country(state.scenarioId)], yearsIn(state));
  return Object.fromEntries(Object.entries(g.index).map(([id, i]) => [id, i * percap]));
}

/** How much more of its own manufactures a town makes for each share of its people at the works. */
const WORKS_TRADE = 1.5;
/** A bigger town makes more for each of its people: the power of its growth its merchandise follows beyond its size. */
const CITY_TRADE = 0.1;

/**
 * What each city sends of each freight against what its size alone would
 * make. A town that has filled with works and the people of the works sends
 * more merchandise, and a city that has grown does more manufacturing for
 * each of its people than it did as a smaller place. Iron outgrows the towns
 * that make it, as it takes the place of wood.
 */
export function tradeMix(state: RailGameState): Record<string, Partial<Record<Freight, number>>> | undefined {
  const g = state.cityGrowth;
  if (!g) return undefined;
  const { network, scenario: { startYear } } = worldOf(state);
  const out: Record<string, Partial<Record<Freight, number>>> = {};
  for (const [id, i] of Object.entries(g.index)) {
    const city = network.cities.get(id);
    if (!city) continue;
    const hands = g.hands?.[id] ?? 0;
    const share = hands > 0 ? Math.min(0.5, hands / Math.max(1, city.population * i)) : 0;
    const cotton = cottonMix(state, city);
    const merchandise = Math.pow(Math.max(i, 1), CITY_TRADE) * (1 + WORKS_TRADE * share) * (cotton?.merchandise ?? 1);
    if (Math.abs(merchandise - 1) > 0.002) out[id] = { merchandise: round(merchandise, 4) };
    if (city.ships?.iron) (out[id] ??= {}).iron = round(Math.pow(1 + (marketMapOf(state.scenarioId)?.spread.iron ?? 0), Math.max(0, state.year - startYear + (state.month - 1) / 12)), 4);
    if (cotton && Math.abs(cotton.grain - 1) > 0.002) (out[id] ??= {}).grain = round(cotton.grain, 4);
  }
  return out;
}

/** Share of a city's people who came for its works. */
export function worksShare(state: Pick<RailGameState, 'cityGrowth'>, city: City): number {
  const hands = state.cityGrowth?.hands?.[city.id] ?? 0;
  return hands > 0 ? Math.min(1, hands / Math.max(1, city.population * (state.cityGrowth?.index[city.id] ?? 1))) : 0;
}

/** A city's people now, by the growth since the game opened. */
export function populationNow(state: Pick<RailGameState, 'cityGrowth'>, city: City): number {
  return Math.round((city.population * (state.cityGrowth?.index[city.id] ?? 1)) / 100) * 100;
}

// A game opening in another year than its map's finds every place the size it
// was that year. Where the census has a city, its own figures say so, carried
// on past the tables at the country's pace; a place it lacks follows the
// country. Towns grew faster than the country, and the West far faster: Chicago
// had 4,500 people in 1840 and 112,000 in 1860.

/** How many times faster than the country's people a town's grew. */
const TOWN_PACE = 1.3;
/** A western town before the census tables: most were villages a generation earlier. */
const WEST_PACE = 3.5;
/** A western town the census lacks, after the map's year. */
const WEST_PACE_LATER = 2;
/** The fewest people a place keeps, however early the calendar. */
const FEWEST_PEOPLE = 200;
/** The most a later calendar multiplies a place. */
const MOST_GROWN = 25;

function along(years: number[], values: number[], year: number): number {
  for (let i = 1; i < years.length; i++) {
    if (year <= years[i]!) {
      const y0 = years[i - 1]!;
      const t = (year - y0) / (years[i]! - y0);
      return values[i - 1]! * Math.pow(values[i]! / values[i - 1]!, t);
    }
  }
  return values[values.length - 1]!;
}

/** A place's people in a year, against some fixed measure, from its census row or the country's. */
function peopleOf(scenarioId: string, city: City, year: number, mapYear: number, nation: (year: number) => number): number {
  const years = CENSUS_YEARS[scenarioId];
  const row = CENSUS[scenarioId]?.[city.id];
  if (!years || !row || row.length !== years.length) {
    const pace = !city.west ? TOWN_PACE : year < mapYear ? WEST_PACE : WEST_PACE_LATER;
    return Math.pow(nation(year) / nation(mapYear), pace);
  }
  const first = years[0]!;
  const last = years[years.length - 1]!;
  // Past the last census the frontier has closed: a western city grows as the others do.
  if (year < first) return row[0]! * Math.pow(nation(year) / nation(first), city.west ? WEST_PACE : TOWN_PACE);
  if (year > last) return row[row.length - 1]! * Math.pow(nation(year) / nation(last), TOWN_PACE);
  return along(years, row, year);
}

/** Each place's size in the year a game opens, against its size on the map. */
export function startingSizes(state: RailGameState, mapYear: number, year: number, nation: (year: number) => number): Record<string, number> {
  const { network } = worldOf(state);
  const out: Record<string, number> = {};
  for (const [id, c] of network.cities) {
    const k = peopleOf(state.scenarioId, c, year, mapYear, nation) / peopleOf(state.scenarioId, c, mapYear, mapYear, nation);
    const floor = Math.min(1, FEWEST_PEOPLE / Math.max(1, c.population));
    out[id] = round(Math.min(MOST_GROWN, Math.max(floor, k)), 5);
  }
  return out;
}

/** How much the traffic of the map's flows moves when its places are these sizes: the flows' own weighting of the towns at either end. */
export function sizesTraffic(flows: { from: string; to: string; volume: number }[], sizes: Record<string, number>): number {
  let all = 0;
  let moved = 0;
  for (const f of flows) {
    all += f.volume;
    moved += f.volume * Math.sqrt((sizes[f.from] ?? 1) * (sizes[f.to] ?? 1));
  }
  return all > 0 ? moved / all : 1;
}
