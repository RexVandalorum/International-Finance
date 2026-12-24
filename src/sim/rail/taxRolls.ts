import type { Network } from './network';
import { worldOf, type RailGameState } from './railGame';
import { people, wageAt } from './regionWages';
import { peopleIn, STATE_FACTS } from './states';

// What each state could tax, for the politics to come: its people's property,
// town and country, its railroads and its works. The figures a head are set so
// the larger states come near what the assessors found in 1870.

/** Assessed property for each person in the towns of the map, and for each in the rest of the state. */
const TOWN_PROPERTY = 600;
const COUNTRY_PROPERTY = 300;
/** A mile of railroad on the rolls, and works against what was put into them. */
const TRACK_PROPERTY = 10_000;
const WORKS_PROPERTY = 0.5;
const ROLLS = 20;

/** What the assessors of each state could find to tax this year. */
export function taxable(state: RailGameState, network: Network = worldOf(state).network): Record<string, number> {
  const out: Record<string, number> = {};
  const town: Record<string, number> = {};
  const add = (city: string, dollars: number) => {
    const s = network.cities.get(city)?.state;
    if (s && s in STATE_FACTS) out[s] = (out[s] ?? 0) + dollars;
  };
  for (const [id, c] of network.cities) {
    const n = people(state, id, network);
    town[c.state] = (town[c.state] ?? 0) + n;
    add(id, n * TOWN_PROPERTY * wageAt(state, id, network) * state.costLevel);
  }
  for (const s of Object.keys(out)) out[s]! += Math.max(0, peopleIn(s, state.year) - town[s]!) * COUNTRY_PROPERTY * state.costLevel;
  for (const rr of network.railroads.values()) for (const s of rr.segments) for (const end of [s.from, s.to]) add(end, (s.miles / 2) * TRACK_PROPERTY * state.costLevel);
  for (const w of [...(state.industries ?? []), ...(state.rivalWorks ?? []).filter((w) => !w.local)]) add(w.city, w.invested * WORKS_PROPERTY);
  return Object.fromEntries(Object.entries(out).map(([s, v]) => [s, Math.round(v / 1e5) * 1e5]));
}

/** The assessors' month: a roll at the end of each year, and the first when there is none. Mutates the state. */
export function taxRollsMonth(state: RailGameState): void {
  if (!state.wages || (state.month !== 12 && state.taxRolls)) return;
  state.taxRolls = [...(state.taxRolls ?? []).filter((r) => r.year !== state.year), { year: state.year, states: taxable(state) }].slice(-ROLLS);
}
