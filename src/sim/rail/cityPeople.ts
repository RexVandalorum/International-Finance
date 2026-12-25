import { CENSUS, CENSUS_YEARS } from './growthData';
import { isSouth, nationOf } from './era';
import { populationNow, worksShare } from './growth';
import { railroadsAt } from './network';
import { placeKindNow } from './promotion';
import { worldOf, type RailGameState } from './railGame';
import type { City } from './types';

// Who lives in a town: where they were born, what they work at and how well
// off they are, and what the census found there before. The census kept its
// figures by state, so a town's are reckoned from its state's, scaled for the
// size and the trade of the place, and moved by what has happened to it since
// the game opened. None of it is stored: it is all worked out when asked.

export interface Share { label: string; share: number }

/** Born abroad in each state at the census of 1860, as a share of its people. */
const FOREIGN_1860: Record<string, number> = {
  'New York': 0.258, Massachusetts: 0.211, Pennsylvania: 0.148, Ohio: 0.14, Illinois: 0.19, Michigan: 0.199, Wisconsin: 0.357, Minnesota: 0.338,
  Iowa: 0.157, Missouri: 0.136, Indiana: 0.088, 'New Jersey': 0.183, Connecticut: 0.175, 'Rhode Island': 0.214, Vermont: 0.104, 'New Hampshire': 0.064,
  Maine: 0.06, Maryland: 0.113, Delaware: 0.082, 'District of Columbia': 0.168, Kentucky: 0.052, Virginia: 0.022, 'West Virginia': 0.04, Tennessee: 0.019,
  'North Carolina': 0.003, 'South Carolina': 0.014, Georgia: 0.011, Alabama: 0.013, Mississippi: 0.011, Louisiana: 0.114, Texas: 0.072, Arkansas: 0.009,
  Florida: 0.024, California: 0.386, Kansas: 0.118, Nebraska: 0.22, Oregon: 0.098, Nevada: 0.44, Colorado: 0.16, Utah: 0.35, Washington: 0.25,
  Dakota: 0.38, Montana: 0.39, Wyoming: 0.38, Idaho: 0.31, 'New Mexico': 0.064, Arizona: 0.6,
};
/** Black people in each state at the census of 1860, slave and free, as a share of its people. */
const BLACK_1860: Record<string, number> = {
  Virginia: 0.346, 'North Carolina': 0.364, 'South Carolina': 0.586, Georgia: 0.441, Florida: 0.445, Alabama: 0.454, Mississippi: 0.553, Louisiana: 0.495,
  Texas: 0.303, Arkansas: 0.258, Tennessee: 0.257, Kentucky: 0.204, Maryland: 0.249, Missouri: 0.1, Delaware: 0.192, 'District of Columbia': 0.19,
  'West Virginia': 0.042, 'New Jersey': 0.038, Pennsylvania: 0.02, Ohio: 0.016, Indiana: 0.008, Illinois: 0.004, 'New York': 0.013, Kansas: 0.047,
};
/** Where the foreign-born came from: Ireland, the German states, Britain, Canada, Scandinavia, elsewhere. */
type Origins = [irish: number, german: number, british: number, canadian: number, nordic: number, other: number];
const ORIGINS_US: Origins = [0.39, 0.31, 0.14, 0.06, 0.02, 0.08];
const ORIGINS_BY_STATE: Record<string, Origins> = {
  Massachusetts: [0.71, 0.03, 0.1, 0.11, 0, 0.05], 'Rhode Island': [0.67, 0.02, 0.18, 0.08, 0, 0.05], Connecticut: [0.68, 0.11, 0.12, 0.04, 0, 0.05],
  'New York': [0.5, 0.25, 0.14, 0.05, 0.01, 0.05], 'New Jersey': [0.5, 0.28, 0.15, 0, 0, 0.07], Pennsylvania: [0.47, 0.31, 0.16, 0.01, 0, 0.05],
  Ohio: [0.24, 0.51, 0.15, 0.03, 0, 0.07], Indiana: [0.21, 0.56, 0.1, 0.03, 0, 0.1], Illinois: [0.27, 0.41, 0.14, 0.06, 0.06, 0.06],
  Michigan: [0.2, 0.25, 0.2, 0.3, 0.01, 0.04], Wisconsin: [0.18, 0.44, 0.11, 0.07, 0.12, 0.08], Minnesota: [0.2, 0.32, 0.07, 0.15, 0.2, 0.06],
  Iowa: [0.2, 0.36, 0.13, 0.06, 0.08, 0.17], Missouri: [0.27, 0.55, 0.08, 0.02, 0, 0.08], Kentucky: [0.27, 0.6, 0.06, 0, 0, 0.07],
  Maryland: [0.31, 0.56, 0.06, 0, 0, 0.07], Louisiana: [0.3, 0.3, 0.06, 0, 0, 0.34], Texas: [0.06, 0.43, 0.06, 0, 0.01, 0.44],
  California: [0.23, 0.14, 0.12, 0.04, 0.01, 0.46], Vermont: [0.4, 0.01, 0.08, 0.5, 0, 0.01], Maine: [0.4, 0.01, 0.1, 0.48, 0, 0.01],
  'New Hampshire': [0.6, 0.01, 0.1, 0.28, 0, 0.01],
};
const ORIGIN_LABEL = ['Irish', 'German', 'English, Scots and Welsh', 'Canadian', 'Scandinavian', 'Other foreign'];

/** How much more foreign a town is than its state, on its size: the big cities took the newcomers in. */
function cityPull(people: number): number {
  if (people <= 3000) return 0.75;
  return Math.min(2.4, 1 + 0.75 * Math.log10(people / 6000));
}

/** Where a town's people were born. */
export function originsOf(state: RailGameState, city: City): Share[] {
  const people = populationNow(state, city);
  const nation = nationOf(state.scenarioId);
  if (nation === 'gb') {
    const big = Math.min(1, Math.log10(Math.max(1000, people) / 1000) / 2.5);
    const irish = (city.state === 'England' || city.state === 'Scotland' ? 0.02 + 0.08 * big : 0.02) + (city.port === 'sea' ? 0.04 : 0);
    const scots = city.state === 'Scotland' ? 0 : 0.01 + 0.02 * big;
    const elsewhere = 0.15 + 0.3 * big + (city.industry ? 0.1 : 0);
    return normal([
      [`Born in the ${city.state === 'Wales' ? 'Principality' : 'county'}`, 1 - irish - scots - elsewhere - 0.01],
      [city.state === 'Scotland' ? 'From England and Wales' : 'From other counties', elsewhere],
      ['Irish', irish],
      ...(city.state === 'Scotland' ? [] : [['Scots', scots] as [string, number]]),
      ['Foreign', 0.01],
    ]);
  }
  if (nation === 'de') {
    const big = Math.min(1, Math.log10(Math.max(1000, people) / 1000) / 2.5);
    const country = 0.2 + 0.35 * big + (city.industry ? 0.1 : 0);
    const other = 0.04 + 0.08 * big;
    const poles = /Prussia|Silesia|Posen/.test(city.state) ? 0.04 + 0.06 * big : 0;
    return normal([
      ['Born in the town', 1 - country - other - poles - 0.02],
      ['Country people from round about', country],
      ['From other German states', other],
      ...(poles ? [['Poles', poles] as [string, number]] : []),
      ['Foreign', 0.02],
    ]);
  }
  if (nation === 'jp') {
    const big = Math.min(1, Math.log10(Math.max(1000, people) / 1000) / 2.7);
    const settlers = city.state === 'Hokkaido' ? 0.55 : 0;
    const country = Math.min(0.85 - settlers, 0.12 + 0.28 * big + (city.industry ? 0.08 : 0));
    const far = settlers ? 0 : 0.03 + 0.14 * big;
    const foreign = city.id === 'jp-yokohama' ? 0.045 : city.id === 'jp-kobe' ? 0.02 : 0;
    return normal([
      ['Born in the town', 1 - country - far - settlers - foreign],
      ['Country people from round about', country],
      ...(settlers ? [['Settlers from the main island', settlers] as [string, number]] : [['From other prefectures', far] as [string, number]]),
      ...(foreign ? [['Chinese, British and other foreign', foreign] as [string, number]] : []),
    ]);
  }
  const foreignBase = FOREIGN_1860[city.state] ?? 0.12;
  // Every January's newcomers from abroad move a growing town toward the foreign-born.
  const growth = state.cityGrowth?.index[city.id] ?? 1;
  const foreign = Math.min(0.62, foreignBase * cityPull(people) * (growth > 1 ? Math.min(1.25, Math.pow(growth, 0.25)) : 1));
  const black = Math.min(0.6, (BLACK_1860[city.state] ?? 0.01) * (people > 20_000 && isSouth(state.scenarioId) ? 0.8 : 1));
  const native = Math.max(0, 1 - foreign - black);
  const mix = ORIGINS_BY_STATE[city.state] ?? ORIGINS_US;
  const rows: [string, number][] = [[city.west ? 'Born in the States' : 'Native born', native]];
  if (black >= 0.005) rows.push([isSouth(state.scenarioId) ? 'Freedmen and their families' : 'Black', black]);
  mix.forEach((m, i) => rows.push([ORIGIN_LABEL[i]!, foreign * m]));
  if (city.state === 'California' || city.state === 'Nevada' || city.state === 'Oregon') {
    // The Chinese were most of the West Coast's other foreign-born.
    const k = rows.length - 1;
    rows[k] = ['Chinese and other foreign', rows[k]![1]];
  }
  return normal(rows);
}

/** How a town's working people get their living. */
export function occupationsOf(state: RailGameState, city: City): Share[] {
  const { network } = worldOf(state);
  const people = populationNow(state, city);
  const kind = placeKindNow(state, city);
  const works = worksShare(state, city);
  const roads = railroadsAt(network, city.id).length;
  const big = Math.min(1, Math.log10(Math.max(1000, people) / 1000) / 2.7);
  const farming = kind === 'city' ? 0.02 : Math.max(0.05, 0.55 - 0.5 * big - works);
  const hands = Math.min(0.6, (city.industry ? 0.12 : 0.04) + works * 1.2 + 0.1 * big);
  const railroad = roads ? Math.min(0.08, 0.015 * roads + 0.01) : 0;
  const water = city.port ? 0.03 + 0.04 * big : city.water ? 0.02 : 0;
  const trade = 0.08 + 0.12 * big;
  const service = 0.08 + 0.1 * big;
  const professions = 0.02 + 0.02 * big;
  const laborers = Math.max(0.05, 1 - farming - hands - railroad - water - trade - service - professions);
  const rows: [string, number][] = [
    [nationOf(state.scenarioId) === 'us' ? 'Farmers' : 'On the land', farming],
    ['Works hands', hands],
    ['Mechanics and laborers', laborers],
    ['Merchants and clerks', trade],
    ['Domestic service', service],
    ['Railroad men', railroad],
    [city.port === 'sea' ? 'Seamen and dockers' : 'Boatmen', water],
    ['Professions', professions],
  ];
  return normal(rows.filter(([, s]) => s > 0.004));
}

/** How a town's families are fixed, from the rich down. */
export function wealthOf(state: RailGameState, city: City): Share[] {
  const people = populationNow(state, city);
  const big = Math.min(1, Math.log10(Math.max(1000, people) / 1000) / 2.7);
  const works = worksShare(state, city);
  const hard = Math.max(-0.1, Math.min(0.15, 1 - state.economy));
  const wealthy = 0.01 + 0.03 * big;
  const comfortable = 0.12 + 0.08 * big - works * 0.1 - hard * 0.3;
  const poor = Math.max(0.05, 0.12 + 0.1 * big + works * 0.15 + hard * 1.2);
  return normal([
    ['Wealthy', wealthy],
    ['Comfortable', comfortable],
    ['Working families', 1 - wealthy - comfortable - poor],
    ['Poor', poor],
  ]);
}

function normal(rows: [string, number][]): Share[] {
  const clean = rows.map(([label, s]) => [label, Math.max(0, s)] as [string, number]);
  const total = clean.reduce((t, [, s]) => t + s, 0) || 1;
  return clean.map(([label, s]) => ({ label, share: s / total })).filter((r) => r.share >= 0.005);
}

/** What the census found in a town, at every census taken by now, in people. Only the bigger towns have a record. */
export function censusRecord(state: RailGameState, cityId: string): [year: number, people: number][] {
  const years = CENSUS_YEARS[state.scenarioId];
  const counts = CENSUS[state.scenarioId]?.[cityId];
  if (!years || !counts) return [];
  const now = state.year - (state.sandbox?.shift ?? 0);
  const shift = state.sandbox?.shift ?? 0;
  return years.flatMap((y, i) => (y <= now && counts[i] !== undefined ? [[y + shift, counts[i]! * 1000] as [number, number]] : []));
}

/** The seats of government on the maps: state capitals, and the capitals and residences abroad. */
const CAPITALS: Record<string, string> = {
  'New York': 'Albany', Pennsylvania: 'Harrisburg', Ohio: 'Columbus', Indiana: 'Indianapolis', Illinois: 'Springfield', Michigan: 'Lansing', Wisconsin: 'Madison',
  Iowa: 'Des Moines', Missouri: 'Jefferson City', Kentucky: 'Frankfort', Maryland: 'Annapolis', Virginia: 'Richmond', 'West Virginia': 'Wheeling', Massachusetts: 'Boston',
  Connecticut: 'Hartford', 'Rhode Island': 'Providence', 'New Jersey': 'Trenton', Delaware: 'Dover', 'New Hampshire': 'Concord', Vermont: 'Montpelier', Maine: 'Augusta',
  Minnesota: 'St. Paul', Kansas: 'Topeka', Nebraska: 'Omaha', California: 'Sacramento', Nevada: 'Carson City', Oregon: 'Salem', Colorado: 'Denver', Utah: 'Salt Lake City',
  Wyoming: 'Cheyenne', Tennessee: 'Nashville', 'North Carolina': 'Raleigh', 'South Carolina': 'Columbia', Georgia: 'Atlanta', Alabama: 'Montgomery', Mississippi: 'Jackson',
  Louisiana: 'New Orleans', Texas: 'Austin', Arkansas: 'Little Rock', Florida: 'Tallahassee', Dakota: 'Yankton', Montana: 'Helena', Idaho: 'Boise', Washington: 'Olympia',
  'New Mexico': 'Santa Fe', Arizona: 'Prescott', Canada: 'Ottawa',
};
const NATIONAL = new Set(['Washington', 'London', 'Edinburgh', 'Berlin', 'Munich', 'Dresden', 'Stuttgart', 'Hanover', 'Karlsruhe', 'Darmstadt', 'Kassel', 'Schwerin', 'Oldenburg', 'Brunswick', 'Weimar']);

/** The public buildings a town has, for its map: a state house or palace, a city hall or courthouse, a customs house. */
export function governmentOf(city: City, people: number): { capital: boolean; hall: boolean; customs: boolean } {
  const name = city.name.replace(/,.*$/, '');
  const capital = CAPITALS[city.state] === name || NATIONAL.has(name) || (city.state === 'District of Columbia');
  return { capital, hall: people >= 2500, customs: city.port === 'sea' || (city.port === 'lake' && people >= 20_000) };
}
