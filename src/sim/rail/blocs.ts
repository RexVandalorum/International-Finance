import { worldOf, type RailGameState } from './railGame';
import { CONGRESS, LEGISLATURES } from './politics';
import { peopleIn, STATE_FACTS } from './states';
import { houseOf, reformShare } from './parties';
import { mapStates } from './politics';
import { isWorldMap, nationOf, onEra, refill } from './era';
import { blocsFor, houseIn, isElected, laborSeats, leanAbroad } from './politicsAbroad';
import { HOUSE, railwayMembers } from './railwayMembers';

// The voting blocs of a house (roadmap step 7.1). Parties say how a member
// was elected; the bloc says whom he answers to between elections: the
// farmers of his county, the mill owners of his town, the men in the shops,
// the merchants and shippers, the bankers, the reformers or the railroads
// themselves. A state's blocs come out of the state, its farms and towns, its
// works, its track and its banks, so Ohio and Massachusetts differ. How
// they feel about the times is in blocTimes.ts, and what they are called in
// other countries in politicsAbroad.ts.

export type BlocId = 'farm' | 'works' | 'labor' | 'trade' | 'money' | 'reform' | 'rail';

export interface BlocSpec {
  /** "the farmers". */
  plural: string;
  /** As a member's label: "Farmer". */
  one: string;
  color: string;
  /** Friendship to the railroads, -1 to 1. */
  rail: number;
  /** What they want, for the tooltip. */
  tip: string;
}

export const BLOCS: Record<BlocId, BlocSpec> = {
  farm: { plural: 'Farmers', one: 'Farmer', color: '#8a7a3a', rail: -0.25, tip: 'Want lines to their county and low rates to market, and hate the roads that charge what the traffic will bear' },
  works: { plural: 'Manufacturers', one: 'Manufacturer', color: '#6b5b4b', rail: 0.2, tip: 'Want cheap coal and iron in, low rates out, and the tariff kept up' },
  labor: { plural: 'Labor', one: 'Workingman', color: '#a0522d', rail: -0.3, tip: 'Want the eight-hour day, safe cars and no Pinkertons. Remember every strike that was broken' },
  trade: { plural: 'Merchants', one: 'Merchant', color: '#4a7a8c', rail: 0.05, tip: 'Want more lines, more trains and an end to rebates for their rivals' },
  money: { plural: 'Financiers', one: 'Banker', color: '#5a5a7a', rail: 0.5, tip: 'Hold the bonds. Want the roads to pay, and sound money' },
  reform: { plural: 'Reformers', one: 'Reformer', color: '#4f8a5b', rail: -0.6, tip: 'Want commissions, published rates, no free passes and no bought votes' },
  rail: { plural: 'Railroad men', one: 'Railroad man', color: '#7a3b3b', rail: 0.85, tip: 'Sit on railroad boards or draw railroad pay, and vote accordingly' },
};

export const BLOC_ORDER = Object.keys(BLOCS) as BlocId[];

const AMERICAN = { ...BLOCS };
onEra((id) => refill(BLOCS, blocsFor(id, AMERICAN)));

/** What a bloc wants in this game's year. Before the war nobody had heard of the eight-hour day, or of a commission. */
export function blocTip(state: Pick<RailGameState, 'scenarioId' | 'year'>, bloc: BlocId): string {
  if (nationOf(state.scenarioId) === 'us' && !isWorldMap(state.scenarioId) && state.year < 1865) {
    if (bloc === 'labor') return 'Want the ten-hour day, safe cars and their pay in money';
    if (bloc === 'reform') return 'Want one law for every company, no state debt for railroads and no bought votes';
  }
  return BLOCS[bloc].tip;
}

/** Whether a body remembers you and has a temper of its own: every one there is. */
export function minds(state: Pick<RailGameState, 'legislatures'>, body: string): boolean {
  return !!state.legislatures && !!LEGISLATURES[body];
}

/** Who sits in a body, as the papers write of them: its house, or its government where nobody was elected. */
export function houseHere(state: RailGameState, body: string): string {
  if (body === CONGRESS) return CONGRESS;
  return hasBlocs(state, body) ? houseIn(state.scenarioId, body) : (LEGISLATURES[body]?.name ?? body).replace(/^The /, 'the ');
}

/** Whether a game has politics of this kind, or whether a body has elected members, with blocs among them. */
export function hasBlocs(state: RailGameState, body?: string): boolean {
  if (body === undefined) return !!state.legislatures;
  if (!minds(state, body)) return false;
  const h = houseOf(state, body);
  return !h || isElected(h.seats);
}

/** Town people of a state on the map, and its works capital and track miles. */
interface Makeup { towns: number; people: number; works: number; miles: number; big: number; foreign: number; granger: boolean }

function makeupOf(state: RailGameState, states: string[]): Makeup {
  const { network } = worldOf(state);
  const want = new Set(states);
  let works = 0;
  let miles = 0;
  let big = 0;
  for (const c of network.cities.values()) if (want.has(c.state) && !c.edge) big = Math.max(big, c.population * (state.cityGrowth?.index[c.id] ?? 1));
  const at = (city: string) => network.cities.get(city)?.state;
  for (const w of [...(state.industries ?? []), ...(state.rivalWorks ?? [])]) if (want.has(at(w.city) ?? '')) works += w.invested;
  for (const rr of network.railroads.values()) for (const s of rr.segments) {
    if (want.has(at(s.from) ?? '')) miles += s.miles / 2;
    if (want.has(at(s.to) ?? '')) miles += s.miles / 2;
  }
  let people = 0;
  let towns = 0;
  let foreign = 0;
  let granger = false;
  for (const st of states) {
    const f = STATE_FACTS[st];
    if (!f) continue;
    const n = peopleIn(st, state.year);
    people += n;
    // Towns grew everywhere through the century: a point a decade past 1870.
    towns += n * Math.min(0.9, (f.towns + Math.max(0, state.year - 1870) / 10) / 100);
    foreign += n * (f.foreign / 100);
    const g = LEGISLATURES[st]?.granger;
    if (g && state.year >= g) granger = true;
  }
  return { towns, people: Math.max(1, people), works, miles, big, foreign, granger };
}

/** The states a house speaks for: its own, or every state on the map for the national body. */
export function statesOf(state: RailGameState, body: string): string[] {
  if (body !== CONGRESS) return [body];
  const on = mapStates(state.scenarioId);
  return Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS && STATE_FACTS[s] && (!on || on.has(s)));
}

/**
 * Each bloc's share of the house, 0 to 1, summing to 1. The country people
 * make the farmers, the towns the merchants and, as works come, the
 * manufacturers and labor; a great city brings the bankers; track per head
 * the railroad men; the reform parties and the Grange the reformers.
 */
export function blocShares(state: RailGameState, body: string): Record<BlocId, number> {
  const m = makeupOf(state, statesOf(state, body));
  const town = m.towns / m.people;
  const perHead = m.works / m.people / state.costLevel;
  const reform = reformShare(state, body);
  // The last election sent more men of a bloc that was angry when it voted (blocTimes.ts).
  const sent = state.blocSeats?.[body];
  const raw: Record<BlocId, number> = {
    farm: (1 - town) * (m.granger ? 1.15 : 1),
    trade: town * 0.45,
    works: town * 0.2 + Math.min(0.15, perHead * 0.004),
    labor: town * 0.12 * (0.6 + (m.foreign / m.people) * 3) + Math.max(0, state.year - 1865) * 0.002,
    money: Math.min(0.08, (m.big / 1e6) * 0.08),
    rail: Math.min(0.15, (m.miles / (m.people / 1000)) * 0.03),
    reform: 0.03 + reform * 0.8 + (m.granger ? 0.08 : 0),
  };
  abroad(state, body, raw);
  if (sent) for (const b of BLOC_ORDER) raw[b] *= sent[b] ?? 1;
  const total = Object.values(raw).reduce((a, b) => a + b, 0);
  return Object.fromEntries(BLOC_ORDER.map((b) => [b, raw[b] / total])) as Record<BlocId, number>;
}

/** What else decides who sits outside America: who has the vote, and what it is worth. Mutates the shares. */
function abroad(state: RailGameState, body: string, raw: Record<BlocId, number>): void {
  const nation = nationOf(state.scenarioId);
  if (nation === 'us') return;
  const { year } = state;
  const labor = laborSeats(houseOf(state, body)?.seats ?? {});
  if (nation === 'gb') {
    // Land gave way slowly to money and trade as the vote was widened in 1867 and 1884.
    raw.farm *= year < 1868 ? 1.15 : year < 1885 ? 1 : 0.7;
    raw.labor = raw.labor * (year < 1868 ? 0.15 : year < 1885 ? 0.5 : 1) + labor;
    raw.reform = year < 1885 ? 0.07 : 0.1;
    raw.rail = railwayMembers(state) / HOUSE;
  } else if (nation === 'de') {
    raw.farm *= 1.1;
    raw.labor = raw.labor * 0.3 + labor;
    raw.reform = 0.05;
    raw.rail += 0.03;
  } else {
    // Votes went with the land tax until every man had one, first used in 1928.
    raw.farm *= year < 1928 ? 1.1 : 1;
    raw.labor = raw.labor * (year < 1928 ? 0.05 : 0.5) + labor;
    raw.reform = 0.05;
    const seats = houseOf(state, body)?.seats ?? {};
    const of = Object.values(seats).reduce((a, n) => a + n, 0) || 1;
    raw.rail = Math.min(0.25, raw.rail + 0.04 + (((seats.jSE ?? 0) + (seats.jSH ?? 0)) / of) * 0.25);
  }
}

/** Blocs largest first. */
export function rankedBlocs(shares: Record<BlocId, number>): [BlocId, number][] {
  return BLOC_ORDER.map((b) => [b, shares[b]] as [BlocId, number]).sort((a, b) => b[1] - a[1]);
}

/** How a party's men lean among the blocs: a Republican is likelier a manufacturer, a Greenbacker a farmer. */
export function partyAffinity(party: string, bloc: BlocId, scenarioId = 'trunk-lines-1865'): number {
  const there = leanAbroad(scenarioId, party, bloc);
  if (there !== undefined) return there;
  const reformist = ['G', 'AX', 'P', 'PG', 'SO', 'FL', 'WP', 'PR', 'LB', 'LR', 'RA'].includes(party);
  if (reformist) return { farm: 1.6, reform: 2.5, labor: 1.4, trade: 0.8, works: 0.4, money: 0.2, rail: 0.1 }[bloc];
  if (['R', 'W', 'NR', 'U', 'Opp'].includes(party)) return { farm: 0.9, reform: 0.6, labor: 0.7, trade: 1.1, works: 1.5, money: 1.4, rail: 1.4 }[bloc];
  if (['D', 'C', 'RD'].includes(party)) return { farm: 1.3, reform: 0.8, labor: 1.2, trade: 1, works: 0.7, money: 0.8, rail: 0.9 }[bloc];
  return 1;
}
