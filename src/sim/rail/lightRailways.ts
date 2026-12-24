import { bankHelps } from './greatBanks';
import { isGermany } from './era';
import { germanNow, germanyOf } from './germany';
import { coin } from './money';
import { railroadsAt, type Network } from './network';
import { effectiveMood, stateOf } from './politics';
import { priced } from './prices';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Light railways. The Prussian law of July 1892 lets a line of local interest
// be built without the state's rules for main lines. It may run beside the
// high road, round sharp corners and up steep hills, on rails that a man can
// lift, and it needs only the leave of the district president. The district
// gives the land, the province a part of the cost, and from 1895 the state
// another part. The public's shares wait for their dividend until yours have
// had four percent. It brings the sugar beets, the milk and the passengers of
// twenty villages to a station on the main line, which is where the money is.

export type LightGauge = 'narrow' | 'standard';

export interface LightRailway {
  id: number;
  city: string;
  miles: number;
  gauge: LightGauge;
  /** What it cost, all told, and the part of it that is yours. */
  cost: number;
  yours: number;
  /** Months until it opens. */
  building: number;
  opened?: number;
  /** What it paid you last month, and since it opened. */
  last?: number;
  paid: number;
}

/** The law came into force in October 1892, and the state's own fund in April 1895. */
export const LIGHT_FROM = 1892 * 12 + 9;
export const LIGHT_FUND = 1895 * 12 + 3;
/** The lines a builder will lay out of a town, in miles. */
export const LIGHT_MILES: readonly number[] = [8, 16, 28];
/** What a mile costs in thalers at the prices of the map's opening year, about sixty thousand marks a kilometer for the one and thirty-five for the other in the nineties. */
const MILE: Record<LightGauge, number> = { standard: 25_000, narrow: 14_500 };
/** What it brings the railroads it meets in a year, on what it cost. Goods off a narrow line are reloaded by hand, and some of them are not worth it. */
export const FEEDS: Record<LightGauge, number> = { standard: 0.16, narrow: 0.1 };
/** The most a road's trade is lifted by them. */
const LIFT_MOST = 1.4;
/** What the traffic of an ordinary district pays on the cost, a year, once the line is known. */
const EARNS: Record<LightGauge, number> = { standard: 0.034, narrow: 0.042 };
/** The first mile out of town does better than the last. */
const BY_LENGTH: Record<number, number> = { 8: 1.1, 16: 1, 28: 0.88 };
/** Paid on your part before the public's part has anything. */
export const FIRST_CLAIM = 0.04;
/** Months until the villages have learned to use it. */
const GROWS = 36;
/** What the parts of the public pay, in an ordinary district. */
const DISTRICT = 0.18;
const PROVINCE = 0.12;
const FUND = 0.18;
export const AID_LEAST = 0.15;
export const AID_MOST = 0.65;
const BANK_AID = 0.08;
/** Building at one time, and what a district pays for a line you want to be rid of. */
export const LIGHT_AT_ONCE = 3;
export const LIGHT_RESALE = 0.8;

export const lightLines = (state: Pick<RailGameState, 'germany'>): LightRailway[] => state.germany?.light ?? [];

/** The part of the cost the public pays, and who pays it. */
export function lightAid(state: RailGameState): { part: number; district: number; province: number; fund: number; bank: number } {
  const mood = effectiveMood(state, 'Prussia') * 0.12;
  const fund = germanNow(state) >= LIGHT_FUND ? FUND : 0;
  const bank = bankHelps(state, 'light') ? BANK_AID : 0;
  const district = Math.max(0.05, DISTRICT + mood);
  return { part: Math.max(AID_LEAST, Math.min(AID_MOST, district + PROVINCE + fund + bank)), district, province: PROVINCE, fund, bank };
}

export interface LightQuote { cost: number; aid: number; yours: number; months: number; /** A year, on your part, in ordinary times. */ pays: number; /** What it brings the railroads at the town in a year, once it is known. */ feeds: number }

/** How well a district pays: a town of size to run into, and something heavy to carry. */
function country(state: RailGameState, network: Network, city: string): number {
  const c = network.cities.get(city)!;
  const people = c.population * (state.cityGrowth?.index[city] ?? 1);
  const goods = Object.entries(c.ships ?? {}).some(([f, t]) => f !== 'passengers' && (t ?? 0) >= 40) || !!c.industry;
  return Math.max(0.7, Math.min(1.5, 0.75 + 0.25 * Math.sqrt(people / 25_000))) * (goods ? 1.08 : 1);
}

/** What a line's profit comes to for you, after the public has had its part. */
const share = (l: Pick<LightRailway, 'cost' | 'yours'>, net: number) => {
  const first = Math.min(net, l.yours * FIRST_CLAIM);
  return first + (net - first) * (l.yours / l.cost);
};
const profit = (state: RailGameState, l: Pick<LightRailway, 'city' | 'miles' | 'gauge' | 'cost'>, economy: number) =>
  l.cost * EARNS[l.gauge] * (BY_LENGTH[l.miles] ?? 1) * country(state, worldOf(state).network, l.city) * Math.max(0.3, 1 + 1.4 * (economy - 1));

export function lightQuote(state: RailGameState, city: string, miles: number, gauge: LightGauge): LightQuote {
  const { network } = worldOf(state);
  const cost = priced(state, Math.round(MILE[gauge] * miles * (network.cities.get(city)?.hilly ? 1.2 : 1)));
  const aid = Math.round(cost * lightAid(state).part);
  const yours = cost - aid;
  return { cost, aid, yours, months: 4 + Math.round(miles / 3), pays: share({ cost, yours }, profit(state, { city, miles, gauge, cost }, 1)) / yours, feeds: Math.round(cost * FEEDS[gauge]) };
}

/** Why no light railway can be laid out of a town, or null. With no line named, whether the town will do at all. */
export function lightProblem(state: RailGameState, city: string, miles?: number, gauge?: LightGauge): string | null {
  const { network } = worldOf(state);
  const c = network.cities.get(city);
  if (!isGermany(state.scenarioId) || !c) return 'No such town.';
  if (state.finished) return 'The game is over.';
  if (germanNow(state) < LIGHT_FROM) return 'There is no law for it yet.';
  if (c.edge || stateOf(state, city) !== 'Prussia') return 'The law is a Prussian one.';
  if (!railroadsAt(network, city).length) return 'No railroad comes to the town.';
  if (lightLines(state).some((l) => l.city === city)) return 'You have one here.';
  if (lightLines(state).filter((l) => l.building > 0).length >= LIGHT_AT_ONCE) return `${LIGHT_AT_ONCE} are building already.`;
  if (miles === undefined || gauge === undefined) return null;
  if (!LIGHT_MILES.includes(miles) || !(gauge in MILE)) return 'No such line.';
  const q = lightQuote(state, city, miles, gauge);
  return state.cash < q.yours ? `Takes ${coin(q.yours)} of your own.` : null;
}

/** Lay one out. The caller checks lightProblem. Mutates the state. */
export function buildLight(state: RailGameState, city: string, miles: number, gauge: LightGauge, news: RailNews[]): void {
  const g = germanyOf(state);
  const q = lightQuote(state, city, miles, gauge);
  const id = (g.nextLight = (g.nextLight ?? 0) + 1);
  state.cash -= q.yours;
  (g.light ??= []).push({ id, city, miles, gauge, cost: q.cost, yours: q.yours, building: q.months, paid: 0 });
  news.push({ kind: 'building', tab: 'industry', text: `The district president gives leave for a light railway of ${miles} miles from ${worldOf(state).network.cities.get(city)!.name}. The public puts up ${coin(q.aid)} of it and you put up ${coin(q.yours)}.` });
}

/** What a district pays for one. */
export const lightSale = (l: LightRailway): number => (l.building > 0 ? 0 : Math.round(l.yours * LIGHT_RESALE));
export function sellLight(state: RailGameState, id: number, news: RailNews[]): boolean {
  const l = lightLines(state).find((x) => x.id === id);
  if (!l || l.building > 0 || state.finished) return false;
  const got = lightSale(l);
  state.cash += got;
  state.germany!.light = state.germany!.light!.filter((x) => x !== l);
  news.push({ kind: 'personal', tab: 'industry', text: `The district buys the light railway at ${worldOf(state).network.cities.get(l.city)?.name ?? l.city} for ${coin(got)}, and keeps the stationmaster.` });
  return true;
}

/** What they stand at in your books: half of the loss on a sale. */
export const lightWorth = (state: Pick<RailGameState, 'germany'>): number => lightLines(state).reduce((s, l) => s + (l.building > 0 ? l.yours : lightSale(l)), 0);

const ramp = (state: RailGameState, l: LightRailway) => (l.opened === undefined ? 0 : 0.4 + 0.6 * Math.min(1, (germanNow(state) - l.opened) / GROWS));

/** What the light railways bring a road in a year. */
export function lightBrings(state: RailGameState, network: Network, id: string): number {
  let sum = 0;
  for (const l of lightLines(state)) {
    const r = ramp(state, l);
    if (!r) continue;
    const at = railroadsAt(network, l.city);
    if (at.some((x) => x.id === id)) sum += (l.cost * FEEDS[l.gauge] * r) / at.length;
  }
  return sum;
}

/** The same against what the road took last year. */
export function lightTrade(state: RailGameState, network: Network, id: string): number {
  const brings = lightBrings(state, network, id);
  if (!brings) return 1;
  const year = (state.companies[id]?.accounts ?? []).slice(-2).reduce((s, a) => s + a.gross, 0);
  return year > 0 ? Math.min(LIFT_MOST, 1 + brings / year) : 1;
}

/** The light railways, by the month. Mutates the state. */
export function lightMonth(state: RailGameState, news: RailNews[]): void {
  const lines = lightLines(state);
  if (!lines.length) return;
  const name = (c: string) => worldOf(state).network.cities.get(c)?.name ?? c;
  for (const l of lines) {
    if (l.building > 0) {
      l.building -= 1;
      if (l.building > 0) continue;
      l.opened = germanNow(state);
      news.push({ kind: 'building', tab: 'industry', text: `The light railway at ${name(l.city)} opens with a band, a clergyman and a barrel of beer. It has ${l.miles} miles of ${l.gauge === 'narrow' ? 'narrow track' : 'track'}, ${Math.round(l.miles / 1.6)} stopping places and one policeman.` });
      continue;
    }
    l.last = Math.round((share(l, profit(state, l, state.economy) * ramp(state, l))) / 12);
    l.paid += l.last;
    state.cash += l.last;
  }
}
