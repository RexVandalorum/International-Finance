import { isGateway } from './era';
import { citiesServed, type Network } from './network';

// The Erie Gauge War. In December 1853 the roads along the lake shore
// changed their track at Erie to one gauge, so that cars could run through
// from Buffalo to Cleveland. The town had lived on the change of trains, the
// porters, the hotels and the lunch rooms, and its people turned out under the
// mayor with picks and crowbars and tore up the track and the bridges. Through
// travellers crossed the town in sleighs until the mobs gave up in February.

/** The town the riots were in. */
export const RIOT_TOWN = 'erie';
/** The months of the riots, year * 12 + month. */
const RIOT_FROM = 1853 * 12 + 12;
const RIOT_TO = 1854 * 12 + 2;
/** The share of a normal month a road at Erie works while the track is up. */
export const RIOT_WORK = 0.6;

interface RiotGame {
  scenarioId: string;
  year: number;
  month: number;
  sandbox?: { history?: boolean; shift?: number };
}

/** Whether the mobs are out at Erie this month. */
export function riotOn(state: RiotGame): boolean {
  if (!isGateway(state.scenarioId)) return false;
  if (state.sandbox && (!state.sandbox.history || (state.sandbox.shift ?? 0))) return false;
  const ym = state.year * 12 + state.month;
  return ym >= RIOT_FROM && ym <= RIOT_TO;
}

/** The roads whose track at Erie is torn up this month. */
export function riotRoads(state: RiotGame, network: Network): string[] {
  if (!riotOn(state)) return [];
  return [...network.railroads.values()].filter((rr) => citiesServed(rr).includes(RIOT_TOWN)).map((rr) => rr.id);
}

/** The news of the riots, for the month they start and the month after they end. */
export function riotNews(state: RiotGame, network: Network): string | null {
  const ym = state.year * 12 + state.month;
  if (!isGateway(state.scenarioId) || (state.sandbox && (!state.sandbox.history || (state.sandbox.shift ?? 0)))) return null;
  const roads = [...network.railroads.values()].filter((rr) => citiesServed(rr).includes(RIOT_TOWN)).map((rr) => `the ${rr.short}`);
  if (!roads.length) return null;
  if (ym === RIOT_FROM) return `The Erie Gauge War. The roads along the lake shore change their track at Erie to one gauge, so that cars can run through from Buffalo to Cleveland. The town, which has lived on the change of trains, turns out under its mayor with picks and crowbars and tears up the track and the bridges. ${roads.join(' and ').replace(/^t/, 'T')} can work only part of their business until the mobs give up.`;
  if (ym === RIOT_TO + 1) return 'The Erie mobs give up their war on the tracks. Through cars run again from Buffalo to Cleveland, though the town and the legislature at Harrisburg will make the roads pay for it.';
  return null;
}
