import { occupationsOf, originsOf, wealthOf, type Share } from './cityPeople';
import { populationNow } from './growth';
import { worldOf, type RailGameState } from './railGame';
import { peopleIn } from './states';
import type { City } from './types';

// Who lives in a state, as the town figures in cityPeople.ts weighed by the
// size of each town, with the country people outside the towns counted as one
// small farming place of the state. Nothing is stored.

/** The people of a state outside its towns, counted as one country place. */
const COUNTRY_SIZE = 1500;

export interface StatePeople {
  people: number;
  inTowns: number;
  origins: Share[];
  occupations: Share[];
  wealth: Share[];
}

/** A state's people by where they were born, how they earn a living and how well off they are. Null where no town of it is on the map. */
export function statePeople(state: RailGameState, name: string): StatePeople | null {
  const towns = [...worldOf(state).network.cities.values()].filter((c) => c.state === name);
  if (!towns.length) return null;
  const sized = towns.map((c) => [c, populationNow(state, c)] as [City, number]);
  const inTowns = sized.reduce((s, [, n]) => s + n, 0);
  const people = Math.max(inTowns, peopleIn(name, state.year));
  const { port: _p, water: _w, industry: _i, ...plain } = towns[0]!;
  const country: City = { ...plain, id: `country-${name}`, name, population: COUNTRY_SIZE };
  const parts: [City, number][] = [...sized, ...(people > inTowns ? [[country, people - inTowns] as [City, number]] : [])];
  const blend = (of: (s: RailGameState, c: City) => Share[], ordered = false): Share[] => {
    const sum = new Map<string, number>();
    for (const [c, n] of parts) for (const r of of(state, c)) sum.set(r.label, (sum.get(r.label) ?? 0) + r.share * n);
    const total = [...sum.values()].reduce((a, b) => a + b, 0) || 1;
    const rows = [...sum.entries()].map(([label, s]) => ({ label, share: s / total })).filter((r) => r.share >= 0.005);
    return ordered ? rows : rows.sort((a, b) => b.share - a.share);
  };
  return { people, inTowns, origins: blend(originsOf), occupations: blend(occupationsOf), wealth: blend(wealthOf, true) };
}
