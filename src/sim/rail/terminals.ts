import { DEFAULT_SPEC, terminalCost, type BuildSpec, type Project } from './building';
import { cur } from './money';
import { citiesServed, type Network } from './network';
import { buildPrice } from './prices';
import { canManage, trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// The great city terminals. A new road into Chicago must buy its way in: lots
// along the river, a depot, a bridge over the Chicago River. Or it may rent a
// place in a road's terminal that is there already, as the Michigan Central
// rode the Illinois Central's tracks along the lake shore, and pay that road
// a rental every year for as long as it stays. A terminal has room for only
// so many tenants.

/** A road that rents its way into a great city through another road's terminal. */
export interface Tenancy {
  road: string;
  city: string;
  /** The road whose terminal it uses, which takes the rental. */
  host: string;
  /** Dollars a year. */
  rent: number;
  /** When it began, as a year with the month as a fraction. */
  since: number;
}

/** A year's rental, as a share of what the tenant's own entrance would cost. */
export const TERMINAL_RENT = 0.08;
/** The most tenants one road's terminal takes. */
export const TERMINAL_TENANTS = 2;

const tenancies = (state: RailGameState) => state.terminals ?? [];

/** The roads at a great city with a terminal of their own, by the size of their business. */
export function terminalHosts(state: RailGameState, network: Network, city: string, except?: string): string[] {
  const tenants = new Set(tenancies(state).filter((t) => t.city === city).map((t) => t.road));
  return [...network.railroads.values()]
    .filter((rr) => rr.id !== except && !tenants.has(rr.id) && state.companies[rr.id] && citiesServed(rr).includes(city))
    .map((rr) => rr.id)
    .sort((a, b) => trailing(state.companies[b]!.results, 12).gross - trailing(state.companies[a]!.results, 12).gross || (a < b ? -1 : 1));
}

/** The host with room for one more tenant, if any. */
export function hostWithRoom(state: RailGameState, network: Network, city: string, road?: string): string | undefined {
  const count = (h: string) => tenancies(state).filter((t) => t.city === city && t.host === h).length;
  return terminalHosts(state, network, city, road).find((h) => count(h) < TERMINAL_TENANTS);
}

/** Why a road cannot rent its way into a great city, or null. */
export function shareProblem(state: RailGameState, network: Network, road: string, city: string): string | null {
  if (!terminalHosts(state, network, city, road).length) return `No road has a terminal at ${network.cities.get(city)?.name ?? city} yet.`;
  if (!hostWithRoom(state, network, city, road)) return `Every terminal at ${network.cities.get(city)?.name ?? city} is full.`;
  return null;
}

/** The great city a new line between these stops enters, if any. */
export function greatCityOn(network: Network, stops: string[]): string | undefined {
  return stops.find((id) => network.cities.get(id)?.terminal);
}

/** A build spec with the terminal settled: none needed where the road is in the city already. */
export function withTerminal<S extends Partial<BuildSpec>>(network: Network, railroad: string, stops: string[], spec: S): S {
  const city = greatCityOn(network, stops);
  if (!city) return spec.terminal ? { ...spec, terminal: undefined } : spec;
  const rr = network.railroads.get(railroad);
  if (rr && citiesServed(rr).includes(city)) return { ...spec, terminal: 'have' };
  return spec.terminal === 'have' ? { ...spec, terminal: undefined } : spec;
}

/** A road whose line into a great city has opened on rented terms takes its place in a terminal. Mutates the state. */
export function openTenancy(state: RailGameState, network: Network, p: Project, news: RailNews[]): void {
  const city = greatCityOn(network, [p.from, p.to]);
  if (!city || tenancies(state).some((t) => t.road === p.railroad && t.city === city)) return;
  const host = hostWithRoom(state, network, city, p.railroad);
  const c = network.cities.get(city)!;
  if (!host) {
    news.push({ kind: 'building', railroad: p.railroad, text: `There is no room left in any terminal at ${c.name}, so the ${network.railroads.get(p.railroad)?.short} must buy its own way in before its trains can use the new line there.` });
    return;
  }
  const rent = Math.round((TERMINAL_RENT * terminalCost(c, state.year - network.scenario.startYear) * buildPrice(state)) / 100) * 100;
  (state.terminals ??= []).push({ road: p.railroad, city, host, rent, since: state.year + (state.month - 1) / 12 });
  news.push({ kind: 'building', railroad: p.railroad, text: `The ${network.railroads.get(p.railroad)?.name} runs into ${c.name} over the ${network.railroads.get(host)?.short}'s tracks, at a rental of ${cur()}${rent.toLocaleString('en-US')} a year.` });
}

/** The rentals paid, and tenancies ended or moved when their roads change hands. Mutates the state. */
export function terminalsMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.terminals?.length) return;
  const { network } = worldOf(state);
  state.terminals = state.terminals.filter((t) => {
    const road = state.companies[t.road];
    const rr = network.railroads.get(t.road);
    if (!road || !rr || !citiesServed(rr).includes(t.city)) return false;
    const hostRoad = network.railroads.get(t.host);
    if (!state.companies[t.host] || !hostRoad || !citiesServed(hostRoad).includes(t.city)) {
      // The terminal goes with the host to the road that took it over; failing that, the tenant finds room in another.
      let heir = state.merged?.[t.host];
      for (let k = 0; heir && state.merged?.[heir] && k < 10; k++) heir = state.merged[heir];
      const next = heir && state.companies[heir] && terminalHosts(state, network, t.city, t.road).includes(heir) ? heir : hostWithRoom(state, network, t.city, t.road) ?? terminalHosts(state, network, t.city, t.road)[0];
      if (!next) return false;
      t.host = next;
    }
    if (t.host === t.road) return false;
    const pay = Math.round(t.rent / 12);
    road.treasury -= pay;
    state.companies[t.host]!.treasury += pay;
    return true;
  });
  if (!state.terminals.length) delete state.terminals;
  void news;
}

/** Why a road cannot buy its own way into the city it rents, or null. */
export function ownTerminalProblem(state: RailGameState, road: string, city: string): string | null {
  const t = tenancies(state).find((x) => x.road === road && x.city === city);
  if (!t) return 'The road does not rent its way in there.';
  if (!canManage(state, road)) return 'You do not run the road.';
  if (state.companies[road]!.treasury < ownTerminalCost(state, city)) return 'The treasury cannot pay for it.';
  return null;
}

/** What buying a road's own terminal costs now. */
export function ownTerminalCost(state: RailGameState, city: string): number {
  const { network } = worldOf(state);
  const c = network.cities.get(city);
  return c ? Math.round((terminalCost(c, state.year - network.scenario.startYear) * buildPrice(state)) / 1000) * 1000 : 0;
}

/** Buy the road its own terminal and end its rental. Mutates the state; the caller checks ownTerminalProblem. */
export function buyOwnTerminal(state: RailGameState, road: string, city: string, news: RailNews[]): void {
  const cost = ownTerminalCost(state, city);
  const c = state.companies[road]!;
  c.treasury -= cost;
  c.invested += cost;
  state.terminals = tenancies(state).filter((t) => !(t.road === road && t.city === city));
  if (!state.terminals.length) delete state.terminals;
  const { network } = worldOf(state);
  news.push({ kind: 'building', railroad: road, text: `The ${network.railroads.get(road)?.name} buys lots along the river and builds its own depot at ${network.cities.get(city)?.name}, for ${cur()}${cost.toLocaleString('en-US')}. It pays no more rental.` });
}

/** The terms a rival road builds into a great city on: it rents a place where one is free, and needs none where it is there already. */
export function rivalTerminal(state: RailGameState, network: Network, road: string, from: string, to: string): BuildSpec {
  const spec = withTerminal(network, road, [from, to], DEFAULT_SPEC);
  const city = greatCityOn(network, [from, to]);
  return city && !spec.terminal && hostWithRoom(state, network, city, road) ? { ...spec, terminal: 'share' } : spec;
}

/** Why a line cannot be built on these terminal terms, or null: renting needs a terminal with room. */
export function terminalProblem(state: RailGameState, network: Network, road: string, stops: string[], spec: Partial<BuildSpec>): string | null {
  const city = greatCityOn(network, stops);
  return city && spec.terminal === 'share' ? shareProblem(state, network, road, city) : null;
}
