import type { City } from '../types';

// The borders of Germany as they moved. The game opens on the map of 1844.
// In the autumn of 1866 Prussia takes Hanover, Electoral Hesse, Nassau,
// Frankfurt and Holstein, and in 1871 the new Empire takes Alsace and the
// German part of Lorraine from France. A town keeps its place and changes its
// government, and with it the ministry a railroad has to deal with.

/** How far the map has moved: 1844, after the war with Austria, and after the war with France. */
export type GermanStage = 0 | 1 | 2;

/** The governments that Prussia put an end to in 1866, and what their land became. */
export const ANNEXED: Readonly<Record<string, string>> = {
  Hanover: 'Prussia',
  'Hesse-Kassel': 'Prussia',
  Nassau: 'Prussia',
  Frankfurt: 'Prussia',
  Holstein: 'Prussia',
};

/** What France gave up in 1871, governed from Berlin for all the states together. */
export const REICHSLAND = 'Alsace-Lorraine';
const REICHSLAND_TOWNS = new Set(['strasbourg', 'mulhouse', 'metz']);

/** The government a town of 1844 stands under now. */
export function governmentAt(town: Pick<City, 'id' | 'state'>, stage: number): string {
  if (stage >= 2 && REICHSLAND_TOWNS.has(town.id)) return REICHSLAND;
  return stage >= 1 ? ANNEXED[town.state] ?? town.state : town.state;
}

/** The towns with their governments of the day. */
export function townsAt(towns: City[], stage: number): City[] {
  if (stage < 1) return towns;
  return towns.map((c) => {
    const state = governmentAt(c, stage);
    return state === c.state ? c : { ...c, state };
  });
}
