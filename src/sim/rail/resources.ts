import type { Rng } from '../rng';
import { hash } from './executives';
import { isGermany, isBritain, isWorldMap, isJapan, eraOf } from './era';
import { railroadsAt } from './network';
import { coin } from './money';
import { tradeToCome } from './newSouth';
import { RUSH_MONTHS } from './growth';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { City, Industry } from './types';
import { onMapCities } from './edgeTowns';

// What lies under the country. Here and there a town no one yet counts a
// coal town stands over a seam, a brine spring or an oil pool, or in good
// timber, and does not know it. Prospectors find them in time, sooner where
// the railroad brings them and their tools; and a man with money may send a
// party of his own to look, and keep what it finds to himself for a season.
//
// A strike brings a rush of fortune seekers to the town, marks it on the map
// for what it is, and lets works be founded there: coal for collieries,
// furnaces and salt works, oil for wells and refineries, pine for sawmills.

export type Deposit = Extract<Industry, 'coal' | 'oil' | 'iron' | 'salt' | 'lumber'>;

/** A strike: a deposit found at a town. */
export interface Find {
  city: string;
  /** A deposit, or in the South a trade that came to the town on its date (newSouth.ts). */
  industry: Deposit | 'phosphate' | 'tobacco' | 'mills' | 'resort';
  year: number;
  month: number;
  /** Found by a party of yours, and kept quiet until this month (counted as year * 12 + month - 1). */
  secretUntil?: number;
}

export const DEPOSIT_LABEL: Record<Deposit, string> = {
  coal: 'a seam of coal', oil: 'an oil pool', iron: 'a bed of iron ore', salt: 'brine springs', lumber: 'stands of good timber',
};

/** Places with more people than this were long since looked over. */
const SEARCHED_ABOVE = 60_000;
/** Odds a likely town stands over something, in the hills and on the flat. */
const HILL_ODDS = 0.32;
const FLAT_ODDS = 0.14;
/** Monthly odds a deposit is found by others, and how much likelier where a railroad serves the town. */
const FIND_ODDS = 0.0025;
const RAILROAD_FINDS = 3;
/** What a prospecting party costs, against the costs of the day. */
export const SURVEY_COST = 6_000;
/** Months a party's find stays your secret, and the monthly odds word gets out sooner. */
const SECRET_MONTHS = 9;
const LEAK_ODDS = 0.05;
/** The first year oil is drilled for. */
const OIL_FROM = 1859;

const COAL_US = new Set(['Pennsylvania', 'Ohio', 'West Virginia', 'Virginia', 'Maryland', 'Kentucky', 'Illinois', 'Iowa', 'Missouri', 'Kansas', 'Colorado', 'Wyoming', 'Washington', 'Utah', 'New Mexico', 'Montana', 'Tennessee', 'Alabama']);
const OIL_US = new Set(['Pennsylvania', 'Ohio', 'West Virginia', 'Kentucky', 'New York']);
const IRON_US = new Set(['Pennsylvania', 'New York', 'New Jersey', 'Ohio', 'Michigan', 'Wisconsin', 'Missouri', 'Virginia', 'Maryland', 'Tennessee', 'Alabama', 'Connecticut', 'Massachusetts', 'Vermont']);
const SALT_US = new Set(['New York', 'Michigan', 'Ohio', 'West Virginia', 'Virginia', 'Kansas', 'Utah']);
const TIMBER_US = new Set(['Michigan', 'Wisconsin', 'Minnesota', 'Maine', 'New Hampshire', 'Vermont', 'Pennsylvania', 'New York', 'Washington', 'Oregon', 'California', 'Canada']);

/** What a town might stand over, most likely first, by where it is. */
function likely(c: City, scenarioId: string): Deposit[] {
  const out: Deposit[] = [];
  if (isBritain(scenarioId)) {
    // Britain: the coal measures and the ironstone of the hill country, the Cheshire brine.
    const north = c.lat > 52.3;
    if (c.state === 'Wales' || c.state === 'Scotland' || (north && c.hilly)) out.push('coal');
    if (c.hilly) out.push('iron');
    if (c.lat > 52.9 && c.lat < 53.4 && c.lon > -2.9 && c.lon < -2.1) out.push('salt');
    return out;
  }
  if (isGermany(scenarioId)) {
    // Germany: the Ruhr, Aachen, the Saar, Saxony and the two Silesian fields for coal, the ore of the hills, the salt between the Harz and Halle and in the Alps, and the forests.
    const within = (w: number, e: number, s: number, n: number) => c.lon >= w && c.lon <= e && c.lat >= s && c.lat <= n;
    if (within(6.6, 8, 51.35, 51.75) || within(5.9, 6.4, 50.7, 50.95) || within(6.6, 7.3, 49.1, 49.5) || within(12.2, 13.8, 50.65, 51.05) || within(15.9, 16.6, 50.5, 50.9) || within(18.3, 19.3, 49.9, 50.5)) out.push('coal');
    if (within(7.4, 9, 50.3, 51.2) || within(18.3, 19.2, 50.3, 50.7) || within(11.4, 12.2, 49.2, 49.9) || within(10, 11, 51.5, 52.2)) out.push('iron');
    if (within(10.8, 12.2, 51.2, 52.1) || within(12.6, 13.2, 47.5, 47.9) || within(10.2, 10.6, 53.1, 53.4)) out.push('salt');
    if (c.hilly || c.lon > 16.5) out.push('lumber');
    return out;
  }
  if (isJapan(scenarioId)) {
    // Japan: the Chikuho, Miike, Hizen, Joban and Ishikari fields for coal, the ore of Kamaishi and the steel sand of Izumo, the oil springs of Echigo, and cedar nearly everywhere.
    const within = (w: number, e: number, s: number, n: number) => c.lon >= w && c.lon <= e && c.lat >= s && c.lat <= n;
    if (within(130.3, 131.1, 32.9, 34) || within(129.3, 130.2, 32.5, 33.5) || within(140.6, 141.1, 36.7, 37.5) || within(141.4, 142.6, 42.8, 43.9) || within(144, 145, 42.7, 43.2)) out.push('coal');
    if (within(138.5, 139.3, 37.2, 38)) out.push('oil');
    if (within(141.2, 142.1, 39, 39.6) || within(132, 133.6, 34.8, 35.5)) out.push('iron');
    if (c.hilly || c.west) out.push('lumber');
    return out;
  }
  // The wider world: the hills hold whatever hills hold, and the new country has its forests.
  if (isWorldMap(scenarioId)) return c.hilly ? ['coal', 'iron', 'lumber'] : c.west ? ['lumber', 'salt'] : ['coal', 'salt'];
  // Indiana's coal lies in the southwest of the state.
  const indianaCoal = c.state === 'Indiana' && c.lat < 40 && c.lon < -86.6;
  if (COAL_US.has(c.state) || indianaCoal) out.push('coal');
  if (OIL_US.has(c.state) && c.lat < 42.3 && (c.hilly || c.state !== 'New York')) out.push('oil');
  if (IRON_US.has(c.state) && c.hilly) out.push('iron');
  if (SALT_US.has(c.state)) out.push('salt');
  if (TIMBER_US.has(c.state) && (c.hilly || c.lat > 44)) out.push('lumber');
  return out;
}

/** What lies under a town, if anything, by the game's own dice: the same for the same game every time. */
export function depositAt(seed: number, scenarioId: string, c: City): Deposit | null {
  if (c.industry || c.population > SEARCHED_ABOVE) return null;
  const kinds = likely(c, scenarioId);
  if (!kinds.length) return null;
  if (hash(`${seed}|deposit|${c.id}`) >= (c.hilly ? HILL_ODDS : FLAT_ODDS)) return null;
  return kinds[Math.floor(hash(`${seed}|deposit-kind|${c.id}`) * kinds.length)]!;
}

/** Whether this deposit can be worked yet: there is no drilling for oil before Drake's well. */
function workable(d: Deposit, year: number): boolean {
  return d !== 'oil' || year >= OIL_FROM;
}

const monthIndex = (year: number, month: number) => year * 12 + month - 1;

export function findsOf(state: Pick<RailGameState, 'finds'>): Find[] {
  return state.finds ?? [];
}

/** Strikes the whole country knows of. */
export function publicFinds(state: Pick<RailGameState, 'finds'>): Find[] {
  return findsOf(state).filter((f) => f.secretUntil === undefined);
}

/** A town's strike, if it has had one, yours included while still secret. */
export function findAt(state: Pick<RailGameState, 'finds'>, city: string): Find | undefined {
  return findsOf(state).find((f) => f.city === city);
}

/** What a prospecting party costs now. */
export function surveyCost(state: Pick<RailGameState, 'costLevel'>): number {
  return Math.round((SURVEY_COST * state.costLevel) / 100) * 100;
}

/** What a town lives by, in the middle of a sentence. */
export const INDUSTRY_WORD: Record<Industry, string> = {
  oil: 'oil', coal: 'coal', iron: 'iron', lumber: 'lumber', salt: 'salt', stockyards: 'stockyards', phosphate: 'phosphate', tobacco: 'tobacco', mills: 'cotton mills', resort: 'hotels',
};

/** Why you cannot send a party to look over this town, or null if you can. */
export function surveyProblem(state: RailGameState, cityId: string): string | null {
  if (state.finished) return 'The game is over.';
  const city = worldOf(state).network.cities.get(cityId);
  if (!city) return 'No such place.';
  if (city.industry) return `${city.name} already lives by its ${INDUSTRY_WORD[city.industry]}.`;
  if (findAt(state, cityId)) return 'It has been found already.';
  if (state.surveyed?.includes(cityId)) return 'Your party has looked it over already.';
  if (city.population > SEARCHED_ABOVE) return 'A city this size was looked over long ago.';
  if (state.cash < surveyCost(state)) return 'You have not the cash.';
  return null;
}

/** Send a party to look over a town. Mutates the state; returns what it found, or null for nothing, or false if it could not go. */
export function survey(state: RailGameState, cityId: string, news: RailNews[]): Deposit | null | false {
  if (surveyProblem(state, cityId)) return false;
  const city = worldOf(state).network.cities.get(cityId)!;
  state.cash -= surveyCost(state);
  (state.surveyed ??= []).push(cityId);
  const d = tradeToCome(state, cityId) ? null : depositAt(state.seed, state.scenarioId, city);
  if (!d || !workable(d, state.year)) {
    news.push({ kind: 'personal', tab: 'industry', text: `Your prospectors go over the country round ${city.name} with picks, drills and a geologist from the college, and find nothing worth the working.` });
    return null;
  }
  (state.finds ??= []).push({ city: cityId, industry: d, year: state.year, month: state.month, secretUntil: monthIndex(state.year, state.month) + SECRET_MONTHS });
  news.push({ kind: 'personal', tab: 'industry', text: `Your prospectors report ${DEPOSIT_LABEL[d]} at ${city.name}. Nobody else knows it yet, so you may found works there, or buy the town lots, before word gets out.` });
  return d;
}

/** What the papers say of a strike. */
function strikeNews(d: Deposit, town: string): string {
  switch (d) {
    case 'oil': return isJapan(eraOf()) ? `Oil is struck at ${town}! Bamboo derricks go up overnight, every inn is full of men from Tokyo with an American drill in a crate, and paddies change hands at the price of streets.` : `Oil is struck at ${town}! Derricks go up overnight, the hotels are full of men from Pittsburgh and New York, and lots that sold for a few dollars change hands for hundreds.`;
    case 'coal': return `A good seam of coal is opened at ${town}. Mining men are buying up the leases, and the town expects to double.`;
    case 'iron': return `A bed of rich iron ore is proved near ${town}. The ironmasters send their agents, and there is talk of a furnace.`;
    case 'salt': return `Brine springs are found at ${town}, strong enough to boil for salt. The salt men are coming.`;
    case 'lumber': return `Timber cruisers report great stands of ${isJapan(eraOf()) ? 'cedar' : 'pine'} round ${town}, and the lumbermen are buying up the land.`;
  }
}

/** Fortune seekers pour into a town once a strike is known. */
export function startRush(state: RailGameState, city: string): void {
  if (state.cityGrowth) (state.cityGrowth.rush ??= {})[city] = RUSH_MONTHS;
}

/** The month's prospecting by others, and secrets getting out. Mutates the state. */
export function resourcesMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  const now = monthIndex(state.year, state.month);
  // Your own finds get out in time, and at once when your works there open.
  for (const f of findsOf(state)) {
    if (f.secretUntil === undefined) continue;
    const worked = (state.industries ?? []).some((w) => w.city === f.city && w.building <= 0);
    if (worked || f.secretUntil <= now || rng.chance(LEAK_ODDS)) {
      delete f.secretUntil;
      const town = network.cities.get(f.city)?.name ?? f.city;
      news.push({ kind: 'event', tab: 'industry', text: `${worked ? 'Your works there give it away. ' : 'Word gets out. '}${strikeNews(f.industry as Deposit, town)}` });
      startRush(state, f.city);
    }
  }
  for (const c of onMapCities(network.scenario.cities)) {
    if (findAt(state, c.id) || tradeToCome(state, c.id)) continue;
    const d = depositAt(state.seed, state.scenarioId, c);
    if (!d || !workable(d, state.year)) continue;
    const odds = FIND_ODDS * (railroadsAt(network, c.id).length ? RAILROAD_FINDS : 1);
    if (!rng.chance(odds)) continue;
    (state.finds ??= []).push({ city: c.id, industry: d, year: state.year, month: state.month });
    startRush(state, c.id);
    news.push({ kind: 'event', tab: 'industry', text: strikeNews(d, c.name) });
  }
}

/** The cost of a party, in words, for the button. */
export function surveyWords(state: RailGameState): string {
  return `${coin(surveyCost(state))}`;
}
