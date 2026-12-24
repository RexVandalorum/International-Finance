import { isGermany } from './era';
import { BILL_CHAMBER } from './germanBills';
import { germanNow, germanyOf } from './germany';
import { railroadsAt, type Network } from './network';
import { houseOf } from './parties';
import type { RailGameState, RailNews } from './railGame';

// The Midland Canal. The Emperor wants barges to go from the Rhine to the
// Elbe, and in 1899 his ministers ask the Prussian chamber for the money. The
// west is for it. The squires of the east see cheap American wheat coming up
// it to Berlin, and throw it out, though half of them hold office under him.
// He dismisses twenty of them and tries again in 1901 and 1904, and at last
// gets a canal that stops at Hanover. A railroad that lives on Ruhr coal going
// east has every reason to stand with the squires.

export interface Canal {
  /** The whole of it to the Elbe, or the half to Hanover. */
  kind: 'whole' | 'half';
  /** The month boats run. */
  opens: number;
}

const no = (y: number, m: number) => y * 12 + m - 1;
/** The bill of 1904 leaves out the stretch the squires would not have. */
const HALF_FROM = no(1904, 1);
/** Years of digging. */
const DIGS = { whole: 7, half: 10 } as const;
/** The towns it is to pass. */
export const CANAL_TOWNS: Readonly<Record<Canal['kind'], readonly string[]>> = {
  whole: ['duisburg', 'gelsenkirchen', 'dortmund', 'munster', 'minden', 'hanover', 'magdeburg', 'berlin'],
  half: ['duisburg', 'gelsenkirchen', 'dortmund', 'munster', 'minden', 'hanover'],
};
/** What is left of the coal and of the grain on a road that runs beside it, once the boats have learned the way. */
export const CANAL_LEAVES = { coal: 0.76, grain: 0.82 } as const;
const LEARNS = 24;

/** Each party's stand, from the votes of August 1899. */
const STANDS: Record<string, number> = { dKO: -0.9, dFK: -0.3, dNL: 0.85, dZE: 0.1, dFR: 0.7, dFV: 0.8, dVP: 0.8, dPV: 0.8, dPO: -0.8, dDA: 0, dUN: 0, dSD: 0.2 };

/** How the chamber's parties stand on a canal, from -1 to 1 by seats. */
export function canalLean(state: RailGameState): number {
  const h = houseOf(state, BILL_CHAMBER);
  if (!h) return 0;
  const all = Object.values(h.seats).reduce((a, n) => a + n, 0) || 1;
  return Object.entries(h.seats).reduce((a, [k, n]) => a + n * (STANDS[k] ?? 0), 0) / all;
}

/** Whether a canal bill can still come. */
export const canalWanted = (state: RailGameState): boolean => isGermany(state.scenarioId) && !state.germany?.canal;

export function canalPassed(state: RailGameState, news: RailNews[]): void {
  const now = germanNow(state);
  const kind = now >= HALF_FROM ? 'half' : 'whole';
  const opens = now + DIGS[kind] * 12;
  germanyOf(state).canal = { kind, opens };
  news.push({
    kind: 'politics',
    text: kind === 'whole'
      ? `The canal is carried, and the Emperor telegraphs to everybody. Barges of six hundred tons are to go from the Rhine to the Elbe by ${Math.floor(opens / 12)}. The railroads that take Ruhr coal to Berlin will have to meet their price.`
      : 'The canal is carried at the third attempt, with its eastern half cut off. It is to stop at Hanover. The squires have their revenge, and the Ruhr will have its harbor at Herne before the war, if there is a war.',
  });
}

/** The chamber has thrown it out. Mutates the state. */
export function canalBeaten(state: RailGameState, news: RailNews[]): void {
  const last = germanNow(state) >= HALF_FROM;
  news.push({
    kind: 'politics',
    text: last ? 'The canal bill is lost a third time. The Emperor says that he will have his canal, and nobody in the chamber looks up.'
      : `The Prussian chamber throws out the canal. The squires who hold the Emperor's offices have voted against the Emperor's bill, and he has ${germanNow(state) < no(1900, 1) ? 'twenty of them dismissed by telegram' : 'gone shooting'}. Coal for Berlin will go on coming by rail.`,
  });
}

/** Whether a road's line runs beside the canal: two of the towns on it. */
export const besideCanal = (network: Network, id: string, kind: Canal['kind']): boolean => CANAL_TOWNS[kind].filter((c) => railroadsAt(network, c).some((r) => r.id === id)).length >= 2;

/** What the boats leave a road of its coal and grain. */
export function canalLeaves(state: RailGameState, network: Network, id: string): { coal: number; grain: number } | null {
  const c = state.germany?.canal;
  if (!c) return null;
  const since = germanNow(state) - c.opens;
  if (since < 0 || !besideCanal(network, id, c.kind)) return null;
  const k = Math.min(1, (since + 6) / LEARNS);
  return { coal: 1 - (1 - CANAL_LEAVES.coal) * k, grain: 1 - (1 - CANAL_LEAVES.grain) * k };
}

/** The first boat. Mutates the state. */
export function canalMonth(state: RailGameState, news: RailNews[]): void {
  const c = state.germany?.canal;
  if (c && germanNow(state) === c.opens) news.push({ kind: 'building', text: c.kind === 'whole' ? 'The Emperor takes a steamer through the last lock at Magdeburg, and a barge of Ruhr coal ties up in Berlin. It has cost half of what the railroads ask.' : 'Boats run from the Rhine to Hanover.' });
}
