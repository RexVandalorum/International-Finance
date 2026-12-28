import { worldOf, type RailGameState, type RailNews, type BuiltSegment } from './railGame';
import { CITY_SIZE, GROWTH, isStopAt, pointMiles, TOWNS, type Town, type VillageTrade } from './towns';
import type { Network } from './network';
import { populationNow } from './growth';
import { riversToBridge } from './building';
import type { City, Freight } from './types';
import { onMapCities } from './edgeTowns';

// Places change size. A village the railroad reaches fills up with shops,
// elevators and warehouses, and once it has people enough it is a town of
// its own: a station a line can be built to, sending and drawing freight like
// any other. A line that already stops there now runs through a station, in
// two divisions. A town that passes twenty thousand people is counted a city,
// with all that a city may have.

/** A village no railroad stops at becomes a town only at this many people... */
export const TOWN_AT = 8_000;
/** ...or, once a railroad stops there, at this many and twice what it had. */
export const SERVED_TOWN_AT = 3_000;
/** A railroad stopping at a village draws this much more growth a year. */
export const SERVED_GROWTH = 0.025;

/** A village that has grown into a town in this game. */
export interface PromotedTown {
  id: string;
  name: string;
  at: [number, number];
  /** Its people when it became a town. */
  population: number;
  /** The state or county it lies in, from the nearest station. */
  state: string;
  trade: VillageTrade;
  /** The year it became a town. */
  year: number;
  west?: boolean;
  hilly?: boolean;
}

const slug = (name: string) => `v-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

type Pt = [number, number];
type Served = Pick<RailGameState, 'built'> & Partial<Pick<RailGameState, 'upgrades' | 'scenarioId'>>;

/** The two ends of a stretch of line, where the map knows its stations. */
function endsOf(network: Network | undefined, s: { from: string; to: string; junction?: { at: Pt } }): [Pt, Pt] | undefined {
  const a = network?.cities.get(s.from);
  const b = network?.cities.get(s.to);
  return a && b ? [s.junction?.at ?? [a.lon, a.lat], [b.lon, b.lat]] : undefined;
}

/**
 * Where a line built in this game stops at this village, the stop's place in its list; -1 if it does not.
 * A name alone is not enough: Princeton, Illinois is not the Princeton between Philadelphia and New York.
 */
function stopIndex(b: BuiltSegment, town: Town, network?: Network): number {
  const stops = b.stops ?? [];
  const bends = (b.via?.length ?? 0) === stops.length;
  return stops.findIndex((name, i) => name === town.name && (bends ? isStopAt(town, name, [town.at, town.at], b.via![i]) : !network || isStopAt(town, name, endsOf(network, b) ?? [town.at, town.at])));
}

/** Whether a stretch of line that lists a stop by this village's name means this very village, not a namesake. */
export function stopsHere(seg: { from: string; to: string; via?: Pt[]; junction?: { at: Pt } }, town: Pick<Town, 'name' | 'at'>, network: Network): boolean {
  if (seg.via?.some((p) => Math.abs(p[0] - town.at[0]) < 0.02 && Math.abs(p[1] - town.at[1]) < 0.02)) return true;
  const ends = endsOf(network, seg);
  return !!ends && isStopAt(town as Town, town.name, ends);
}

/** Lines that stop at a village, with when the first opened: built in this game, or the map's own. */
function servedSince(state: Served, town: Town, network?: Network): number | null {
  let first: number | null = null;
  for (const b of state.built ?? []) if (stopIndex(b, town, network) >= 0) first = Math.min(first ?? Infinity, b.opened ?? Infinity);
  // The roads the map opened with stop at the villages on their way, from the day their track opened or the game began.
  if (network) {
    const start = network.scenario.startYear;
    for (const rr of network.railroads.values()) for (const seg of rr.segments) {
      if (!seg.stops?.includes(town.name) || !stopsHere(seg, town, network)) continue;
      first = Math.min(first ?? Infinity, Math.max(start, seg.opened ?? start));
    }
  }
  // A depot added later to an old line serves it from the day it opened.
  for (const u of state.upgrades ?? []) {
    if (u.stop !== town.name) continue;
    const ends = endsOf(network, u);
    if (!ends || isStopAt(town, u.stop, ends)) first = Math.min(first ?? Infinity, u.opened ?? Infinity);
  }
  return first === Infinity ? null : first;
}

/** A village's people now: its own fortunes since the game opened, and more since a railroad came. */
export function villagePeople(state: Pick<RailGameState, 'built' | 'year' | 'month'> & Partial<Pick<RailGameState, 'upgrades'>>, town: Town, startYear: number, network?: Network): number {
  const now = state.year + (state.month - 1) / 12;
  const years = Math.max(0, now - startYear);
  const since = servedSince(state, town, network);
  const served = since === null ? 0 : Math.max(0, now - since);
  // Without a railroad a village grows at half its pace; the railroad brings the rest and more.
  return town.population * (1 + GROWTH[town.character] / 2) ** Math.max(0, years - served) * (1 + GROWTH[town.character] + SERVED_GROWTH) ** served;
}

/** Whether a village has people enough to be a town. */
export function readyToRise(people: number, start: number, served: boolean): boolean {
  return people >= TOWN_AT || (served && people >= SERVED_TOWN_AT && people >= 2 * start);
}

/** What a new town sends out a year, in thousands of tons, by how it lives. */
function shipsOf(trade: VillageTrade, people: number): Partial<Record<Freight, number>> {
  const k = people / 1000;
  const passengers = Math.round(k * 3);
  switch (trade) {
    case 'mining': return { coal: Math.round(k * 40), passengers };
    case 'oil': return { merchandise: Math.round(k * 6), passengers };
    case 'lumber': return { merchandise: Math.round(k * 5), grain: Math.round(k * 4), passengers };
    default: return { grain: Math.round(k * 12), livestock: Math.round(k * 4), passengers };
  }
}

const INDUSTRY: Partial<Record<VillageTrade, City['industry']>> = { mining: 'coal', oil: 'oil', lumber: 'lumber' };

/** The towns grown from villages, as stations for the map and the traffic. */
export function promotedCities(promoted: PromotedTown[] | undefined): City[] {
  return (promoted ?? []).map((p) => ({
    id: p.id, name: p.name, state: p.state, lon: p.at[0], lat: p.at[1], population: p.population, town: true,
    note: `A village that grew into a town in ${p.year}, with the farms and trade round it.`,
    ships: shipsOf(p.trade, p.population),
    ...(INDUSTRY[p.trade] ? { industry: INDUSTRY[p.trade] } : {}),
    ...(p.west ? { west: true } : {}), ...(p.hilly ? { hilly: true } : {}),
  }));
}

/** Split a line that stopped at a village into two divisions at the new station. Mutates the state. */
function splitAt(state: RailGameState, town: PromotedTown, city: City): void {
  const { network } = worldOf(state);
  const out: BuiltSegment[] = [];
  const village = TOWNS.find((t) => t.name === town.name && t.at[0] === town.at[0] && t.at[1] === town.at[1]);
  for (const b of state.built) {
    const k = village ? stopIndex(b, village, network) : -1;
    if (k < 0) {
      out.push(b);
      continue;
    }
    const a = network.cities.get(b.from)!;
    const z = network.cities.get(b.to)!;
    const start: [number, number] = b.junction?.at ?? [a.lon, a.lat];
    const d1 = pointMiles(start, town.at);
    const d2 = pointMiles(town.at, [z.lon, z.lat]);
    const share = d1 + d2 > 0 ? d1 / (d1 + d2) : 0.5;
    const m1 = Math.max(1, Math.round(b.miles * share));
    const h1 = Math.round((b.hamlets ?? 0) * share);
    const { stops = [], via = [], hamlets = 0, junction, ...rest } = b;
    const first: BuiltSegment = {
      ...rest, to: town.id, miles: m1,
      ...(k > 0 ? { stops: stops.slice(0, k), via: via.slice(0, k) } : {}),
      ...(h1 ? { hamlets: h1 } : {}), ...(junction ? { junction } : {}),
    };
    const second: BuiltSegment = {
      ...rest, from: town.id, miles: Math.max(1, b.miles - m1),
      ...(k < stops.length - 1 ? { stops: stops.slice(k + 1), via: via.slice(k + 1) } : {}),
      ...(hamlets - h1 ? { hamlets: hamlets - h1 } : {}),
    };
    out.push(first, second);
    // Second tracks and steel laid on the old division carry over to both halves.
    const same = (u: { railroad: string; from: string; to: string }) => u.railroad === b.railroad && ((u.from === b.from && u.to === b.to) || (u.from === b.to && u.to === b.from));
    const ups = (state.upgrades ?? []).filter(same);
    if (ups.length) state.upgrades = [...(state.upgrades ?? []).filter((u) => !same(u)), ...ups.flatMap((u) => [{ ...u, from: b.from, to: town.id }, { ...u, from: town.id, to: b.to }])];
    // A bridge belongs to the half that crosses its river.
    const firstRivers = riversToBridge(junction ? { ...a, lon: start[0], lat: start[1], farBank: undefined } : a, city).map((r) => r.name);
    state.crossings = (state.crossings ?? []).map((x) => (same(x) ? (firstRivers.includes(x.river) ? { ...x, from: b.from, to: town.id } : { ...x, from: town.id, to: b.to }) : x));
  }
  state.built = out;
}

/**
 * At the turn of the year: villages with people enough become towns, and
 * towns that pass twenty thousand are counted cities. Mutates the state.
 */
export function promotePlaces(state: RailGameState, news: RailNews[]): void {
  const world = worldOf(state);
  const start = world.scenario.startYear;
  const stations = [...world.network.cities.values()];
  let risenNow = 0;
  for (const town of TOWNS) {
    // Only a few in a year, so the map does not change all at once.
    if (risenNow >= 2) break;
    const people = villagePeople(state, town, start, world.network);
    const served = servedSince(state, town, world.network) !== null;
    if (!readyToRise(people, town.population, served)) continue;
    // A station so close that the village is part of it already does not make a new one.
    const near = stations.reduce((best, c) => {
      const d = pointMiles(town.at, [c.lon, c.lat]);
      return d < best.d ? { d, c } : best;
    }, { d: Infinity, c: stations[0]! });
    // A village or station of the same name elsewhere is no bar; a station right here is (above).
    if (near.d < 8) continue;
    // A namesake elsewhere on the map gets its own id, by the state it lies in.
    const shared = TOWNS.some((t) => t !== town && t.name === town.name) || stations.some((c) => c.name === town.name);
    const p: PromotedTown = {
      id: shared ? slug(`${town.name} ${near.c.state}`) : slug(town.name), name: town.name, at: town.at, population: Math.round(people / 100) * 100,
      state: near.c.state, trade: town.trade, year: state.year,
      ...(near.c.west ? { west: true } : {}), ...(near.c.hilly ? { hilly: true } : {}),
    };
    if (world.network.cities.has(p.id) || state.promoted?.some((x) => x.id === p.id)) continue;
    state.promoted = [...(state.promoted ?? []), p];
    const city = promotedCities([p])[0]!;
    if (served) splitAt(state, p, city);
    stations.push(city);
    risenNow++;
    news.push({ kind: 'report', text: served
      ? `${town.name} has grown to ${p.population.toLocaleString('en-US')} people since the railroad came, with elevators, a bank and a newspaper of its own. It is a town now, and a station where lines may be built.`
      : `${town.name} has grown to ${p.population.toLocaleString('en-US')} people and is a town now, a station where lines may be built.` });
  }
  // Towns that have grown into cities.
  const risen = new Set(state.risen ?? []);
  for (const c of onMapCities(worldOf(state).network.cities.values())) {
    if (c.population >= CITY_SIZE || risen.has(c.id)) continue;
    const now = populationNow(state, c);
    if (now < CITY_SIZE) continue;
    risen.add(c.id);
    news.push({ kind: 'report', text: `${c.name} has passed ${CITY_SIZE.toLocaleString('en-US')} people, about ${now.toLocaleString('en-US')} now, and is counted a city, big enough for a union station and the merchandise trade.` });
  }
  if (risen.size) state.risen = [...risen];
}

/** A station is a city or a town by its people now. */
export function placeKindNow(state: Pick<RailGameState, 'cityGrowth'>, c: City): 'city' | 'town' {
  return populationNow(state, c) >= CITY_SIZE ? 'city' : 'town';
}
