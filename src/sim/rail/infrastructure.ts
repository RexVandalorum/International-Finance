import { citiesServed, railroadsAt, type Network } from './network';
import { facilitiesOf, membersOf, stakeIn, workUpkeep, worksGain, WORKS, type WorkKind } from './works';
import { lineCondition } from './lineCondition';
import { crossingsOf } from './bridges';
import { HAMLET_UPKEEP, hamletsLocal, townByName, townsLocal } from './towns';
import { populationNow } from './growth';
import type { RailGameState } from './railGame';
import type { Segment } from './types';

// Everything a road has put up along its line, by kind: the works it built,
// the depots at the villages it stops at, the sidings at the hamlets, its
// bridges, and the yards, junctions and wharves that come with the line. For
// each piece, where it is, what it costs to keep up and what it brings in.

export interface InfraPiece {
  key: string;
  /** The city it stands in, when it stands in one. */
  city?: string;
  where: string;
  /** Dollars a year to keep up, or null where it is kept up with the track. */
  upkeep: number | null;
  /** Dollars a year it brings in or saves, or null where it is part of the line. */
  gain: number | null;
  /** 0 to 1. */
  condition: number;
  /** A word on its state, for a tooltip. */
  note?: string;
}

export interface InfraGroup {
  id: string;
  label: string;
  /** What the kind does, for a tooltip. */
  tip: string;
  pieces: InfraPiece[];
}

const INDUSTRY_WORKS: Record<string, string> = { oil: 'oil wells', coal: 'coal mines', iron: 'iron works', lumber: 'sawmills', salt: 'salt works', stockyards: 'stockyards', phosphate: 'phosphate works', tobacco: 'tobacco factories', mills: 'cotton mills', resort: 'hotels' };

const sum = (xs: (number | null)[]): number | null => (xs.some((x) => x !== null) ? xs.reduce<number>((s, x) => s + (x ?? 0), 0) : null);

/** A group's totals: how many, upkeep and gain summed, condition averaged. */
export function groupTotals(g: InfraGroup): { count: number; upkeep: number | null; gain: number | null; condition: number } {
  const n = g.pieces.length;
  return {
    count: n,
    upkeep: sum(g.pieces.map((p) => p.upkeep)),
    gain: sum(g.pieces.map((p) => p.gain)),
    condition: n ? g.pieces.reduce((s, p) => s + p.condition, 0) / n : 1,
  };
}

/** The road's infrastructure, kind by kind. Kinds it has none of are left out. */
export function infrastructureOf(state: RailGameState, network: Network, railroad: string): InfraGroup[] {
  const rr = network.railroads.get(railroad);
  const c = state.companies[railroad];
  if (!rr || !c) return [];
  const city = (id: string) => network.cities.get(id)?.name ?? id;
  const groups: InfraGroup[] = [];
  const shops = lineCondition(state, railroad).parts.shops;
  const track = Math.max(0, Math.min(1, c.condition));

  // The works the company built, each in its city.
  const built = facilitiesOf(state, railroad);
  const kinds = [...new Set(built.map((f) => f.kind))] as WorkKind[];
  for (const k of kinds) {
    const info = WORKS[k];
    if (!info) continue;
    groups.push({
      id: `work-${k}`, label: info.label, tip: info.blurb,
      pieces: built.filter((f) => f.kind === k).map((f) => {
        const at = network.cities.get(f.city);
        return {
          key: `${f.city}-${k}`, city: f.city, where: city(f.city),
          upkeep: at ? workUpkeep(state, k, populationNow(state, at)) * stakeIn(f, railroad) : null,
          gain: worksGain(state, railroad, f.city, k),
          condition: shops,
          note: f.members
            ? `Shared with ${membersOf(f).filter((r) => r !== railroad).map((r) => `the ${network.railroads.get(r)?.short ?? r}`).join(' and ')}. A ${Math.round(stakeIn(f, railroad) * 100)}% share of the upkeep`
            : 'Kept up to date by the chief engineer\'s budget for shops and stations',
        };
      }),
    });
  }

  // Depots at the villages the line stops at, and sidings at its hamlets.
  const years = state.year - network.scenario.startYear;
  const ends = (s: Segment): [[number, number], [number, number]] | undefined => {
    const a = network.cities.get(s.from);
    const b = network.cities.get(s.to);
    return a && b ? [s.junction?.at ?? [a.lon, a.lat], [b.lon, b.lat]] : undefined;
  };
  const between = (s: { from: string; to: string }) => `${city(s.from)} – ${city(s.to)}`;
  const depots: InfraPiece[] = [];
  const sidings: InfraPiece[] = [];
  for (const s of rr.segments) {
    for (const name of s.stops ?? []) {
      const e = ends(s);
      const known = !!townByName(name, e);
      depots.push({ key: `${s.from}-${s.to}-${name}`, where: `${name}, ${between(s)}`, upkeep: null, gain: known ? townsLocal([name], years, e) : null, condition: track });
    }
    if (s.hamlets) {
      sidings.push({
        key: `${s.from}-${s.to}-hamlets`, where: `${s.hamlets} on ${between(s)}`,
        upkeep: s.hamlets * HAMLET_UPKEEP * state.costLevel, gain: hamletsLocal(s, state.year), condition: track,
      });
    }
  }
  if (depots.length) groups.push({ id: 'depots', label: 'Village depots', tip: 'Stations at the villages the line stops at. They bring local business, kept up with the track.', pieces: depots });
  if (sidings.length) groups.push({ id: 'hamlets', label: 'Hamlet sidings', tip: 'Flag stops and sidings at the hamlets along the line, each with a little upkeep of its own.', pieces: sidings });

  // Bridges and ferries.
  const crossings = crossingsOf(state, railroad, network);
  if (crossings.length) {
    groups.push({
      id: 'bridges', label: 'Bridges', tip: 'Crossings of the major rivers. Kept up with the track, and a flood, ice, fire or a steamboat can take one out.',
      pieces: crossings.map((x) => ({
        key: `${x.from}-${x.to}-${x.river}`, where: `${x.river}, ${between(x)}`,
        upkeep: null, gain: null, condition: x.out ? Math.max(0, 1 - x.out.damage) : 1, note: x.out ? 'Out of use' : undefined,
      })),
    });
  }

  // What comes with the line: yards at the ends and big cities, junctions, wharves, sidings to industry.
  const degree = (id: string) => rr.segments.filter((s) => s.from === id || s.to === id).length;
  const yards: InfraPiece[] = [];
  const junctions: InfraPiece[] = [];
  const wharves: InfraPiece[] = [];
  const spurs: InfraPiece[] = [];
  const piece = (id: string, what: string): InfraPiece => ({ key: `${id}-${what}`, city: id, where: `${city(id)}, ${what}`, upkeep: null, gain: null, condition: track });
  for (const id of citiesServed(rr)) {
    const at = network.cities.get(id);
    if (!at) continue;
    const big = at.population >= 60_000;
    if (degree(id) === 1 || big) yards.push(piece(id, big ? 'terminal, yard and shops' : 'yard and engine house'));
    else if (railroadsAt(network, id).length >= 3) junctions.push(piece(id, 'interchange tracks'));
    if (at.port === 'lake') wharves.push(piece(id, 'elevators and lake docks'));
    if (at.port === 'sea') wharves.push(piece(id, 'piers and ferry slips'));
    if (at.port === 'river') wharves.push(piece(id, 'river wharves'));
    if (at.industry) spurs.push(piece(id, `sidings to the ${INDUSTRY_WORKS[at.industry]}`));
  }
  const line = 'Comes with the line and is kept up with the track.';
  if (yards.length) groups.push({ id: 'yards', label: 'Terminals and engine houses', tip: line, pieces: yards });
  if (junctions.length) groups.push({ id: 'junctions', label: 'Junctions', tip: line, pieces: junctions });
  if (wharves.length) groups.push({ id: 'wharves', label: 'Wharves and docks', tip: line, pieces: wharves });
  if (spurs.length) groups.push({ id: 'spurs', label: 'Industry sidings', tip: line, pieces: spurs });
  return groups;
}
