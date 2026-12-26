import { PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { isElectric, wiredPart } from './electricRoads';
import { isJapan } from './era';
import { coin } from './money';
import { routeMiles, type Network } from './network';
import type { RevenueSource } from './operations';
import { priced } from './prices';
import { fuel } from './warControls';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// Buses. The earthquake left Tokyo without its streetcars, and in January 1924
// the city put bodies on eight hundred Ford trucks and ran them instead. They
// were to be given up when the streetcars were back. By then every man in the
// country with a cousin and a driving license had a bus of his own. It needs
// no track, no papers to speak of and no station, and it stops at the door. It
// takes the short trips, and the short trips are what a railroad lives on.
//
// A steam road with a train every two hours loses more of them than an electric
// road with a car every ten minutes. A road that puts buses of its own on the
// same highways keeps most of what the others would have had, and is fed at
// its stations besides. From 1931 there is a law that means to have one company
// on each highway. From 1938 there is no gasoline, and the trains have them back.

/** The month the first of them ran, and how much of a steam road's local business they have had by each month after. */
export const BUSES_FROM = monthAt(1924, 1);
const TAKEN: readonly (readonly [at: number, part: number])[] = [[BUSES_FROM, 0], [monthAt(1926, 1), 0.05], [monthAt(1928, 1), 0.12], [monthAt(1930, 1), 0.19], [monthAt(1931, 9), 0.24], [monthAt(1937, 7), 0.32]];
/** An electric road loses this much of what a steam road does. */
const WIRED_LOSES = 0.6;
/** Trucks have some of the parcels, and through passengers hardly look up. */
const TRUCKS = 0.4;
const THROUGH = 0.2;
/** What a full set of a road's own buses keeps of all that, and what they bring to its stations. */
export const KEPT = 0.8;
export const FED = 0.05;
/** A highway to every so many miles of line, the most of them, and the price of putting six buses and a shed on one, in 1881. A busy road needs more buses than six, enough for this part of a year's local business over all its highways. */
const HIGHWAY = 7;
const HIGHWAYS = 12;
export const BUS_LINE = 14_000;
export const BUS_FLEET = 0.35;
/** What boards that you do not sit on have done about it by 1931, of a full set, and from when. */
const BOARDS_FROM = monthAt(1926, 6);
const BOARDS_BY = monthAt(1931, 6);
const BOARDS = 0.6;

export const busesRun = (state: RailGameState): boolean => isJapan(state.scenarioId) && historyOn(state) && calendarNow(state) >= BUSES_FROM;

function along(now: number): number {
  const i = TAKEN.findIndex(([at]) => at > now);
  if (i < 0) return TAKEN.at(-1)![1];
  if (i === 0) return 0;
  const [a, b] = [TAKEN[i - 1]!, TAKEN[i]!];
  return a[1] + ((b[1] - a[1]) * (now - a[0])) / (b[0] - a[0]);
}

/** The highways beside a road that want buses, and those it has. */
export function highways(network: Network, id: string): number {
  const rr = network.railroads.get(id);
  return rr?.segments.length ? Math.max(1, Math.min(HIGHWAYS, Math.round(routeMiles(rr) / HIGHWAY))) : 0;
}
export const busLines = (state: Pick<RailGameState, 'japan'>, id: string): number => state.japan?.buses?.[id] ?? 0;

/** How much of a full set of its own a road has, 0 to 1. Boards see to theirs as they go. */
function ownPart(state: RailGameState, network: Network, id: string): number {
  if (state.companies[id]?.controller !== PLAYER && !busLines(state, id)) return BOARDS * Math.max(0, Math.min(1, (calendarNow(state) - BOARDS_FROM) / (BOARDS_BY - BOARDS_FROM)));
  const all = highways(network, id);
  return all ? Math.min(1, busLines(state, id) / all) : 0;
}

/** What other men's buses would have of a road's local business if it did nothing. */
export const busThreat = (state: RailGameState, network: Network, id: string): number => (busesRun(state) ? along(calendarNow(state)) * fuel(state) * (1 - (1 - WIRED_LOSES) * wiredPart(state, network, id)) : 0);
/** What they have of it with the road's own buses about, and what those bring in. */
export function busLoss(state: RailGameState, network: Network, id: string, own = ownPart(state, network, id)): { lost: number; fed: number } {
  const threat = busThreat(state, network, id);
  return { lost: threat * (1 - KEPT * own), fed: busesRun(state) ? FED * own * fuel(state) : 0 };
}

/** Traffic with buses on the highways, against traffic without. */
export function busTrade(state: RailGameState, network: Network, id: string): Partial<Record<RevenueSource, number>> | null {
  if (!busesRun(state)) return null;
  const { lost, fed } = busLoss(state, network, id);
  if (!lost && !fed) return null;
  return { local: (1 - lost) * (1 + fed), passengers: 1 - lost * THROUGH, merchandise: 1 - lost * TRUCKS };
}

/** What it costs a road to put buses on one more highway. */
export function busLineCost(state: RailGameState, network: Network, id: string): number {
  const local = (state.companies[id]?.results ?? []).slice(-12).reduce((n, r) => n + (r.revenue.local ?? 0), 0);
  return Math.max(priced(state, BUS_LINE), Math.round((local * BUS_FLEET) / Math.max(1, highways(network, id)) / 1000) * 1000);
}

/** Why a road of yours cannot put on buses, or null. */
export function busProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  const { network } = worldOf(state);
  if (!busesRun(state) || !c) return 'There are none in Japan yet.';
  if (state.finished) return 'The game is over.';
  if (c.controller !== PLAYER) return 'You do not run this road.';
  if (fuel(state) < 1) return 'There is no gasoline for another.';
  if (c.receivership > 0) return 'The receiver will not hear of it.';
  if (!highways(network, id)) return 'The road has no trains to meet.';
  if (busLines(state, id) >= highways(network, id)) return 'The road has a bus on every highway beside it.';
  const cost = busLineCost(state, network, id);
  return c.treasury < cost ? `Takes ${coin(cost)} from the treasury.` : null;
}

/** Put buses on a highway. The caller checks busProblem. Mutates the state. */
export function addBuses(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const cost = busLineCost(state, worldOf(state).network, id);
  c.treasury -= cost;
  c.invested += cost;
  const book = (state.japan!.buses ??= {});
  book[id] = (book[id] ?? 0) + 1;
  if (book[id]! > 1) return;
  const { short } = worldOf(state).network.railroads.get(id)!;
  news.push({ kind: 'building', railroad: id, text: isElectric(state, id) ? `The ${short} meets its cars with buses of its own, painted the same color. The man who ran the last one there has been asked to drive.` : `The ${short} has bought six Chevrolets with seats for twelve, and runs them along the highway beside its own track. The engine drivers have asked what they are for.` });
}

/** January 1924. Mutates the state. */
export function busMonth(state: RailGameState, news: RailNews[]): void {
  const g = state.japan;
  if (!g || !busesRun(state)) return;
  if (!g.done.includes('buses')) {
    g.done.push('buses');
    if (calendarNow(state) === BUSES_FROM) news.push({ kind: 'building', text: 'The city of Tokyo ordered eight hundred Ford trucks by cable after the earthquake, and has put seats in them. There is no glass in the windows and people hit their heads on the roof. They are called Entaro, after a comedian who used to imitate a horse bus. They go everywhere the streetcars went, for ten sen, and nobody had to lay a rail.' });
  }
  for (const id of Object.keys(g.buses ?? {})) if (!state.companies[id]) delete g.buses![id];
}
