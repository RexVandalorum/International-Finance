import { CROWN, PLAYER } from './control';
import { isGermany } from './era';
import { germanNow, germanyOf, historyOn } from './germany';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { City } from './types';

// The one-pfennig rate. English coal came up the Elbe to Berlin for less than
// Silesian coal could by rail, until the mines asked the railroads to haul a
// hundredweight a mile for a single pfennig. A road that does so earns less on
// each car at once and fills a great many more cars over the next three years,
// and the coal towns on its line grow the faster for it.

/** What a car of coal brings at the pfennig rate, against the old tariff. */
export const COAL_CUT = 0.72;
/** What the traffic comes to, against what it was, once the mines have sunk their new shafts. */
export const COAL_TONNAGE = 1.6;
/** Months until then. */
export const COAL_MONTHS = 36;
/** Added to the yearly growth of a coal town on a road that hauls at a pfennig. */
export const COAL_TOWN_PULL = 0.006;

/** Boards that came to it by themselves, and about when. */
export const COAL_ADOPTED: readonly { railroad: string; at: readonly [number, number]; text: string }[] = [
  { railroad: 'lower-silesian', at: [1850, 6], text: 'The state\'s directors on the Lower Silesian-Märkisch take the coal of Silesia to Berlin at a rate no private board would look at, close to one pfennig a hundredweight and mile. The other roads say it cannot pay.' },
  { railroad: 'cologne-minden', at: [1860, 1], text: 'The Cologne-Minden runs whole trains of Ruhr coal to Berlin and Hamburg at one pfennig a hundredweight and mile. The English coal on the Berlin wharves has a rival.' },
  { railroad: 'bergisch-markisch', at: [1861, 1], text: 'The Bergisch-Märkisch goes over to the one-pfennig rate on coal.' },
  { railroad: 'rhenish', at: [1862, 1], text: 'Mevissen puts the Rhenish on the one-pfennig rate for coal. He has pressed the other boards to do it for years.' },
];

export const haulsAtPfennig = (state: Pick<RailGameState, 'germany'>, id: string): boolean => state.germany?.coal[id] !== undefined;

/** How far the new traffic has come, 0 to 1. */
export function coalRamp(state: RailGameState, id: string): number {
  const since = state.germany?.coal[id];
  return since === undefined ? 0 : Math.max(0, Math.min(1, (germanNow(state) - since) / COAL_MONTHS));
}

/** From July 1874 the Federal Council let the roads add up to a fifth to their freight rates. Coal at a pfennig bore about half of it. */
export const SURCHARGE_FROM = 1874 * 12 + 6;
export const COAL_SURCHARGE = 1.1;
export const surcharged = (state: RailGameState): boolean => historyOn(state) && germanNow(state) >= SURCHARGE_FROM;

/** What the rate does to a road's coal receipts. */
export function coalReceipts(state: RailGameState, id: string): number {
  return haulsAtPfennig(state, id) ? COAL_CUT * (1 + (COAL_TONNAGE - 1) * coalRamp(state, id)) * (surcharged(state) ? COAL_SURCHARGE : 1) : 1;
}

export function coalRateProblem(state: RailGameState, id: string): string | null {
  const c = state.companies[id];
  if (!isGermany(state.scenarioId) || !c || c.controller !== PLAYER) return 'You do not run this road.';
  if (state.finished) return 'The game is over.';
  if (c.receivership > 0) return 'The road is in a receiver\'s hands.';
  return null;
}

/** Put a road of yours on the pfennig rate, or back on the old tariff. The new traffic goes as soon as the rate does. Mutates the state. */
export function setCoalRate(state: RailGameState, id: string, on: boolean, news: RailNews[]): void {
  const g = germanyOf(state);
  if (on === haulsAtPfennig(state, id)) return;
  if (on) g.coal[id] = germanNow(state);
  else delete g.coal[id];
  const short = worldOf(state).network.railroads.get(id)?.short ?? id;
  news.push({ kind: 'report', railroad: id, text: on ? `The ${short} will haul coal at one pfennig a hundredweight and mile. The mine owners drink your health, and order new shafts.` : `The ${short} goes back to the old coal tariff. The mines along it cancel their trains.` });
}

/** Coal towns grow faster where a road hauls their coal at a pfennig. */
export function coalPull(state: RailGameState, city: City, roads: () => { id: string }[]): number {
  if (!state.germany || city.industry !== 'coal' || !Object.keys(state.germany.coal).length) return 0;
  return COAL_TOWN_PULL * Math.max(0, ...roads().map((r) => coalRamp(state, r.id)));
}

/** The boards that come to the rate on their own dates. Mutates the state. */
export function coalMonth(state: RailGameState, news: RailNews[]): void {
  const g = germanyOf(state);
  for (const id of Object.keys(g.coal)) if (!state.companies[id]) delete g.coal[id];
  if (!historyOn(state)) return;
  for (const a of COAL_ADOPTED) {
    const k = `coal-${a.railroad}`;
    if (g.done.includes(k) || a.at[0] * 12 + a.at[1] - 1 > germanNow(state)) continue;
    g.done.push(k);
    const c = state.companies[a.railroad];
    if (!c || c.controller === PLAYER || haulsAtPfennig(state, a.railroad)) continue;
    // Said of the state's directors only where they are the state's directors.
    const royal = c.controller === CROWN;
    g.coal[a.railroad] = germanNow(state);
    news.push({ kind: 'rivals', railroad: a.railroad, text: a.railroad === 'lower-silesian' && !royal ? 'The Lower Silesian-Märkisch takes Silesian coal to Berlin at one pfennig a hundredweight and mile.' : a.text });
  }
}
