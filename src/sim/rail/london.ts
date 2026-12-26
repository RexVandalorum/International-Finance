import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isInterest } from './era';
import { interestOf } from './interest';
import { coin } from './money';
import type { Network } from './network';
import { railroadsAt, routeMiles } from './network';
import { buildPrice } from './prices';
import { rateDrift, trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { LONDON_STOPS, LONDON_TERMINI, RING_UNTIL } from './scenarios/londonStops';
import { londonPower } from './tubes';
import { inLondon, londonStop, londonTraffic } from './underground';

// The companies' termini in London. In 1848 they stand in a ring round the
// edge of the town, where Parliament has told them to stay, and a passenger
// from Bristol finishes the journey in a cab. A terminus near the West End
// or the City takes passengers from the companies that have none so near,
// and one on the Underground is nearer than it looks. The history opens each
// on its day, and you may build for a road of yours where there is ground.

export interface Terminus {
  road: string;
  stop: string;
  name: string;
  /** Month it opened (year × 12 + month, as monthAt counts). */
  since: number;
}

export interface TerminusWork {
  road: string;
  stop: string;
  cost: number;
  spent: number;
  due: number;
}

export interface LondonBooks {
  termini: Terminus[];
  works?: TerminusWork[];
}

/** Months from the order to the first train: the Act, the evictions and the roof. */
export const TERMINUS_MONTHS = 30;
/** How fast the price of ground in London climbs in a year after 1850. */
const LAND = 0.02;
/** The least and most a terminus does to a company's passengers against the rest. */
const PULL = 0.2;
const PULL_MOST = 0.12;
/** Only so many miles of a line are near enough to London to live by it. */
const SUBURBS = 40;
/** The Underground at the door is worth this much of a place in the middle of the town, once it carries so many millions a year from there. */
const LINK = 0.15;
const LINK_RIDERS = 2;
/** What a company that shares somebody else's platform has. */
const LODGER = 0.05;

const booksOf = (state: Pick<RailGameState, 'interest'>): LondonBooks | undefined => state.interest?.london;

/** The road a terminus belongs to now, after any joining of companies. */
const ownerOf = (state: RailGameState, road: string): string | undefined => (state.companies[road] ? road : state.merged?.[road] && state.companies[state.merged[road]!] ? state.merged[road] : undefined);

/** The termini there are, each with the road that has it now. */
export function termini(state: RailGameState): Terminus[] {
  return (booksOf(state)?.termini ?? []).flatMap((t) => { const road = ownerOf(state, t.road); return road ? [{ ...t, road }] : []; });
}

/** How many companies' termini stand at each stop. */
export function terminiAt(state: RailGameState): Record<string, number> {
  const roads: Record<string, Set<string>> = {};
  for (const t of termini(state)) (roads[t.stop] ??= new Set()).add(t.road);
  return Object.fromEntries(Object.entries(roads).map(([k, v]) => [k, v.size]));
}

/** How good a set of stops is for a company's passengers, from 0 to about 1.1. */
function placed(stops: readonly string[], linked: (stop: string) => boolean): number {
  if (!stops.length) return LODGER;
  const at = stops.map((s) => londonStop(s)!);
  return 0.45 * Math.max(...at.map((s) => s.west)) + 0.55 * Math.max(...at.map((s) => s.city)) + (stops.some(linked) ? LINK : 0);
}

export interface LondonPlace {
  road: string;
  stops: string[];
  /** How well placed it is. */
  place: number;
  /** What its place does to its passenger receipts, as a factor. */
  passengers: number;
  /** And to the business along its line. */
  local: number;
}

/** Every company that comes into London, and what its terminus does for it against the others. `extra` tries a terminus that is not built. */
export function londonPlaces(state: RailGameState, network: Network, extra?: { road: string; stop: string }): LondonPlace[] {
  if (!booksOf(state)) return [];
  const own: Record<string, string[]> = {};
  for (const t of termini(state)) (own[t.road] ??= []).push(t.stop);
  if (extra) (own[extra.road] ??= []).push(extra.stop);
  const riders = londonTraffic(network, state.year, terminiAt(state), londonPower(state)).stops;
  const linked = (stop: string) => (riders[stop] ?? 0) >= LINK_RIDERS;
  const roads = [...new Set(railroadsAt(network, 'london').map((r) => r.id))].filter((id) => state.companies[id]);
  if (!roads.length) return [];
  const list = roads.map((road) => ({ road, stops: own[road] ?? [], place: placed(own[road] ?? [], linked) }));
  const usual = list.reduce((n, x) => n + x.place, 0) / list.length;
  return list.map((x) => {
    const d = Math.min(PULL_MOST, Math.max(-PULL_MOST, PULL * (x.place - usual)));
    const near = Math.min(1, SUBURBS / Math.max(1, routeMiles(network.railroads.get(x.road)!)));
    return { ...x, passengers: 1 + d, local: 1 + d * near };
  });
}

/** What a terminus would add to a road's receipts in a year, by its last twelve months. */
export function terminusGain(state: RailGameState, road: string, stop: string): number {
  const { network } = worldOf(state);
  const now = londonPlaces(state, network).find((x) => x.road === road);
  const then = londonPlaces(state, network, { road, stop }).find((x) => x.road === road);
  if (!now || !then) return 0;
  const year = state.companies[road]!.results.slice(-12);
  if (!year.length || trailing(year).gross <= 0) return 0;
  const sum = (k: 'passengers' | 'local') => (year.reduce((n, r) => n + (r.revenue[k] ?? 0), 0) * 12) / year.length;
  return sum('passengers') * (then.passengers / now.passengers - 1) + sum('local') * (then.local / now.local - 1);
}

/** The line over the Thames that a company from one side needs for a terminus on the other, in pounds. */
const BRIDGE = 500_000;

/** Whether a road comes up to London from the south. */
function fromSouth(network: Network, road: string): boolean {
  return (network.edges.get('london') ?? []).some((e) => e.railroad.id === road && !e.over && network.cities.get(e.to)!.lat < 51.45);
}

/** What a terminus at a stop costs a road this year, with the way to it. */
export function terminusCost(state: RailGameState, stop: string, road: string): number {
  const s = londonStop(stop);
  if (!s?.cost) return 0;
  const over = fromSouth(worldOf(state).network, road) !== !!s.south ? BRIDGE : 0;
  return Math.round(((s.cost + over) * buildPrice(state) * (1 + LAND * Math.max(0, state.year - 1850))) / 10_000) * 10_000;
}

/** Companies with a terminus at a stop, or one building there. */
export function holdersAt(state: RailGameState, stop: string): string[] {
  return [...new Set([...termini(state).filter((t) => t.stop === stop).map((t) => t.road), ...(booksOf(state)?.works ?? []).filter((w) => w.stop === stop).map((w) => ownerOf(state, w.road) ?? w.road)])];
}

/** Whether Parliament still keeps the railways out of a part of the town. */
export const ringShut = (state: RailGameState, stop: string): boolean => !!londonStop(stop)?.ring && state.year < RING_UNTIL;

/** Why a road of yours cannot have a terminus at a stop, or null if it can. */
export function terminusProblem(state: RailGameState, road: string, stop: string): string | null {
  const s = londonStop(stop);
  const c = state.companies[road];
  if (!isInterest(state.scenarioId) || !booksOf(state) || !s || !c || c.controller !== PLAYER) return 'You run no road that could.';
  if (!railroadsAt(worldOf(state).network, 'london').some((r) => r.id === road)) return 'The road does not come into London.';
  if (!s.sites) return 'There is no ground for a terminus here.';
  if (holdersAt(state, stop).includes(road)) return 'The road is here already, or soon will be.';
  if (booksOf(state)!.works?.some((w) => w.road === road)) return 'The road has a terminus building already.';
  if (ringShut(state, stop)) return `Parliament keeps the railways out of the middle of the town until ${RING_UNTIL}.`;
  if (holdersAt(state, stop).length >= s.sites) return 'The ground is taken.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  const first = Math.ceil(terminusCost(state, stop, road) / TERMINUS_MONTHS) * 6;
  return c.treasury < first ? `Parliament wants to see ${coin(first)} in the treasury first, six months' work.` : null;
}

/** Order a terminus. The caller checks terminusProblem. Mutates the state. */
export function orderTerminus(state: RailGameState, road: string, stop: string, news: RailNews[]): void {
  const g = booksOf(state)!;
  const cost = terminusCost(state, stop, road);
  (g.works ??= []).push({ road, stop, cost, spent: 0, due: calendarNow(state) + TERMINUS_MONTHS });
  news.push({ kind: 'building', railroad: road, text: `The ${shortOf(state, road)} has its Act for a terminus at ${londonStop(stop)!.name}. ${londonStop(stop)!.city > 0.5 ? 'Four thousand people live on the ground and have been given till Lady Day to leave it.' : 'The notices to quit went out this morning.'}` });
}

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;

/** The gangs' month on your termini. Mutates the state. */
function worksMonth(state: RailGameState, g: LondonBooks, news: RailNews[]): void {
  const now = calendarNow(state);
  for (const w of [...(g.works ?? [])]) {
    const road = ownerOf(state, w.road);
    const c = road ? state.companies[road] : undefined;
    if (!road || !c) { g.works = g.works!.filter((x) => x !== w); continue; }
    w.road = road;
    if (c.receivership > 0) { w.due += 1; continue; }
    const left = w.cost - w.spent;
    const bill = Math.min(left, Math.ceil(left / Math.max(1, w.due - now)));
    if (c.treasury < bill) {
      // The walls stand as they are until there is money.
      w.due += 1;
      if (c.controller === PLAYER) news.push({ kind: 'building', railroad: road, text: `Work on the ${shortOf(state, road)}'s terminus at ${londonStop(w.stop)!.name} has stopped for want of ${coin(bill)}.` });
      continue;
    }
    c.treasury -= bill;
    c.invested += bill;
    w.spent += bill;
    if (w.spent < w.cost) continue;
    g.works = g.works!.filter((x) => x !== w);
    const s = londonStop(w.stop)!;
    g.termini.push({ road, stop: w.stop, name: s.name, since: now });
    news.push({ kind: 'building', railroad: road, text: `The ${shortOf(state, road)} opens its terminus at ${s.name}. ${s.west > 0.8 ? 'The cabmen of the older stations have sent a deputation.' : s.city > 0.5 ? 'The first train in was full of clerks, and a minute late.' : 'The Lord Mayor came by train, to see if it could be done.'}` });
  }
}

/** The part of a terminus of history that its company borrows, and the rate. */
const BORROWED = 0.33;
const RATE = 0.045;

/** The termini of history open on their dates, on every road but yours. Mutates the state. */
function datedTermini(state: RailGameState, g: LondonBooks, news: RailNews[], quiet: boolean): void {
  const done = interestOf(state).done;
  const now = calendarNow(state);
  const { network } = worldOf(state);
  for (const t of LONDON_TERMINI) {
    const k = `terminus-${t.road}-${t.name}`;
    if (monthAt(...t.at) > now || done.includes(k)) continue;
    const road = ownerOf(state, t.road);
    const c = road ? state.companies[road] : undefined;
    // A line that is late has no use for a station.
    if (c && road && !railroadsAt(network, 'london').some((r) => r.id === road)) continue;
    done.push(k);
    const old = monthAt(...t.at) < monthAt(1848, 1);
    if (!c || !road || (c.controller === PLAYER && !quiet && !old) || c.receivership > 0) continue;
    const there = holdersAt(state, t.stop);
    if (there.includes(road)) continue;
    if (there.length >= (londonStop(t.stop)?.sites ?? 0)) {
      if (!quiet) news.push({ kind: 'building', railroad: road, text: `The ${shortOf(state, road)} meant to have a station at ${londonStop(t.stop)!.name}, and has found the ground taken.` });
      continue;
    }
    g.termini.push({ road, stop: t.stop, name: t.name, since: monthAt(...t.at) });
    // It leaves the old one to the goods trains.
    if (t.leaves) g.termini = g.termini.filter((x) => !(ownerOf(state, x.road) === road && x.stop === t.leaves));
    if (quiet || old) continue;
    const cost = terminusCost(state, t.stop, road);
    const bonds = Math.round((cost * BORROWED) / 1000) * 1000;
    c.bonds += bonds;
    c.bondInterest += bonds * RATE;
    c.invested += cost;
    if (t.text) news.push({ kind: 'building', railroad: road, text: t.text });
  }
}

/** Set out London as it stands today: at the start, and in a game saved before it had any. Mutates the state. */
export function seedLondon(state: RailGameState): void {
  const g = interestOf(state);
  if (g.london || !isInterest(state.scenarioId)) return;
  g.london = { termini: [] };
  datedTermini(state, g.london, [], true);
}

/** London's month. Mutates the state. */
export function londonMonth(state: RailGameState, news: RailNews[]): void {
  seedLondon(state);
  const g = booksOf(state);
  if (!g) return;
  for (const t of g.termini) t.road = ownerOf(state, t.road) ?? t.road;
  if (historyOn(state)) datedTermini(state, g, news, false);
  worksMonth(state, g, news);
}

/** The lines under London, by road, with who rides them and what they take in a year at today's fares and trade. */
export function undergroundRoads(state: RailGameState): { road: string; miles: number; riders: number; fares: number }[] {
  const { network, scenario } = worldOf(state);
  const t = londonTraffic(network, state.year, terminiAt(state), londonPower(state));
  const level = state.economy * rateDrift(state, state.year - scenario.startYear);
  return [...network.railroads.values()].filter((r) => r.segments.some(inLondon)).map((r) => ({
    road: r.id, miles: r.segments.filter(inLondon).reduce((n, s) => n + s.miles, 0), riders: t.riders[r.id] ?? 0, fares: Object.values(t.fares[r.id] ?? {}).reduce((n, x) => n + x, 0) * level,
  })).sort((a, b) => b.riders - a.riders);
}

/** The stops where a terminus can stand. */
export const TERMINUS_STOPS = LONDON_STOPS.filter((s) => s.sites).map((s) => s.id);
