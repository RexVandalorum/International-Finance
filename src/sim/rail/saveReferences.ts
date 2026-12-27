import { SIZES, WORKS_SPECS } from './industry';
import type { RailGameState } from './railGame';
import { worldOf } from './railGame';
import { GOODS, marketRegionIds, openMarkets } from './regionMarkets';
import type { Segment } from './types';

// The shape check in saveGame.ts takes any string for a town or a works kind.
// These checks look the names up: a save whose track runs to a town the map
// does not have, or whose works are of a kind or size this version does not
// know, is turned away with a plain message before it can stop the game.

export class SaveReferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveReferenceError';
  }
}

const refuse = (message: string): never => { throw new SaveReferenceError(message); };

/** Throws a SaveReferenceError naming the first thing the save points to that this version does not have. Changes nothing. */
export function checkReferences(state: RailGameState): void {
  const { network } = worldOf(state);
  const known = (id: string) => network.cities.has(id);
  const track = (what: string, from: string, to: string) => {
    for (const id of [from, to]) if (!known(id)) refuse(`This saved game has ${what} to a town this version's map does not have (${id}).`);
  };
  const lines = (what: string, segments: readonly Segment[]) => { for (const s of segments) track(what, s.from, s.to); };
  for (const b of state.built) track('track', b.from, b.to);
  for (const p of state.projects) track('a line building', p.from, p.to);
  for (const u of state.upgrades ?? []) track('work on a line', u.from, u.to);
  for (const r of state.founded) lines('track', r.segments);
  for (const r of state.sandbox?.madeRoads ?? []) lines('track', r.segments);
  const works = (list: readonly { kind: string; size: number; city: string; name: string }[] | undefined, whose: string) => {
    for (const w of list ?? []) {
      if (!Object.hasOwn(WORKS_SPECS, w.kind)) refuse(`This saved game has ${whose} works of a kind this version does not have (${w.name}, ${w.kind}).`);
      if (!Number.isInteger(w.size) || w.size < 0 || w.size >= SIZES.length) refuse(`This saved game has ${whose} works of a size this version does not have (${w.name}).`);
      if (!known(w.city)) refuse(`This saved game has ${whose} works in a town this version's map does not have (${w.name}, ${w.city}).`);
    }
  };
  works(state.industries, 'your');
  works(state.rivalWorks, 'other owners\'');
}

/**
 * Whether the market ledger keeps a row for every region of the map and none
 * besides. A map that gains or loses a trade center leaves an older ledger
 * one short or one over.
 */
export function marketsFit(state: RailGameState): boolean {
  const m = state.regionMarkets;
  if (!m) return true;
  const ids = marketRegionIds(state);
  if (!ids.length) return true;
  const want = new Set(ids);
  return GOODS.every((good) => {
    const book = m.goods[good];
    const keyed: object[] = [book.rows, book.history, book.usual, book.norm].filter((r) => r !== undefined);
    return keyed.every((r) => Object.keys(r).length === want.size && ids.every((id) => Object.hasOwn(r, id)));
  });
}

/** A ledger that does not fit the map is opened afresh, as a game that had none: prices start from the usual. Returns the state, changed in place. */
export function withFittingMarkets(state: RailGameState): RailGameState {
  if (!marketsFit(state)) state.regionMarkets = openMarkets(state);
  return state;
}
