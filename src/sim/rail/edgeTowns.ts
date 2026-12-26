import type { City, EdgeLine, Railroad, RailScenario, Segment } from './types';
import type { RailGameState, RailNews } from './railGame';

/**
 * Edge towns: great cities just off a scenario's map that send and take
 * traffic, as New York does for the Gateway to Chicago or Nashville for the
 * Trunk Line Wars. Each is a City with `edge`, drawn at the map's border in
 * the direction of the real place. No one builds to one. Lines beyond the
 * map (a scenario's `edgeLines`) join it to the towns where they come in,
 * with the real miles between, so freight to and from it is priced and
 * carried as far as it truly goes.
 *
 * A line may belong to a road on the map, which then owns and earns on its
 * miles, or to connecting lines nobody on the map owns: those carry the
 * freight and the money they earn leaves the map. A line may open on its
 * date of history, which the game marks in `state.beyond`.
 *
 * The Gateway to Chicago brought its trunk lines in over the edge as the
 * track of its Fever revivals (indiana.ts). That still works as it did.
 */

/** Ids of the connecting roads beyond the map that no road on it owns begin with this. */
export const BEYOND = 'beyond:';

export const isBeyond = (id: string) => id.startsWith(BEYOND);

/** How the game knows an edge line once it has opened. */
export const lineKey = (l: Pick<EdgeLine, 'edge' | 'gate'>) => `${l.edge}<${l.gate}`;

/** A town on the map, not an edge town off it. */
export const onMap = (c: City | undefined | null): c is City => !!c && !c.edge;

/** The towns on the map, without its edge towns. */
export function onMapCities(cities: Iterable<City>): City[] {
  const out: City[] = [];
  for (const c of cities) if (!c.edge) out.push(c);
  return out;
}

/** Whether a line is open: lines with no date always, dated ones once the game has marked them. */
export function lineOpen(l: EdgeLine, opened: readonly string[] | undefined): boolean {
  return !l.opens || !!opened?.includes(lineKey(l));
}

/** The connecting road beyond the map for a line nobody on the map owns. It is in the network, but no company. */
export function beyondRoad(l: EdgeLine): Railroad {
  const name = l.by ? l.by.replace(/^the /, 'The ') : 'Lines beyond the map';
  return {
    id: `${BEYOND}${lineKey(l)}`, name, short: name, gauge: l.gauge ?? 'standard', chartered: 0, control: 'Beyond the map',
    stock: 0, bonds: 0, segments: [{ from: l.gate, to: l.edge, miles: l.miles }], blurb: '',
  };
}

/**
 * The scenario's roads, with the lines beyond the map that they own and that
 * are open added to their track. Roads with none are given back as they were.
 */
export function withOwnedLines(railroads: Railroad[], lines: readonly EdgeLine[] | undefined, opened: readonly string[] | undefined): Railroad[] {
  const owned = (lines ?? []).filter((l) => l.road && lineOpen(l, opened));
  if (!owned.length) return railroads;
  return railroads.map((rr) => {
    const mine = owned.filter((l) => l.road === rr.id && !rr.segments.some((s) => (s.from === l.gate && s.to === l.edge) || (s.from === l.edge && s.to === l.gate)));
    if (!mine.length) return rr;
    return { ...rr, segments: [...rr.segments, ...mine.map((l): Segment => ({ from: l.gate, to: l.edge, miles: l.miles }))] };
  });
}

/** The open lines beyond the map that no road on it owns. */
export function connectingLines(scenario: Pick<RailScenario, 'edgeLines'>, opened?: readonly string[]): EdgeLine[] {
  return (scenario.edgeLines ?? []).filter((l) => !l.road && lineOpen(l, opened));
}

/** Which way off the map an edge town lies, from where it is drawn against the towns on the map. */
export function edgeSide(cities: readonly City[], town: City): 'north' | 'south' | 'east' | 'west' | 'northeast' | 'northwest' | 'southeast' | 'southwest' {
  const inner = onMapCities(cities);
  if (!inner.length) return 'east';
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const c of inner) {
    west = Math.min(west, c.lon); east = Math.max(east, c.lon);
    south = Math.min(south, c.lat); north = Math.max(north, c.lat);
  }
  // How far past the towns on each side, as a share of the map's span.
  const dx = town.lon > east ? (town.lon - east) / (east - west || 1) : town.lon < west ? (town.lon - west) / (east - west || 1) : 0;
  const dy = town.lat > north ? (town.lat - north) / (north - south || 1) : town.lat < south ? (town.lat - south) / (north - south || 1) : 0;
  const ns = dy > 0 ? 'north' : dy < 0 ? 'south' : '';
  const ew = dx > 0 ? 'east' : dx < 0 ? 'west' : '';
  if (ns && ew) {
    // A corner only where both are about as far; otherwise the plainer way.
    const r = Math.abs(dx) / Math.abs(dy);
    if (r > 2) return ew as 'east' | 'west';
    if (r < 0.5) return ns as 'north' | 'south';
    return `${ns}${ew}` as 'northeast';
  }
  if (ns) return ns as 'north' | 'south';
  if (ew) return ew as 'east' | 'west';
  // Drawn among the towns: go by where it stands against their middle.
  const mx = (west + east) / 2, my = (south + north) / 2;
  return Math.abs(town.lon - mx) / (east - west || 1) > Math.abs(town.lat - my) / (north - south || 1) ? (town.lon > mx ? 'east' : 'west') : town.lat > my ? 'north' : 'south';
}

/** Why no line may be built to an edge town. */
export function offMapReason(scenario: Pick<RailScenario, 'cities' | 'edgeLines'>, town: City): string {
  if (town.inset) return `${town.name} is a stop in London, and only London's own lines run there.`;
  const lines = (scenario.edgeLines ?? []).filter((l) => l.edge === town.id);
  const how = lines.length ? ' Lines beyond the map carry its traffic to the towns where they come in.' : ' Its line comes over the edge on its own date.';
  return `${town.name} lies off the map to the ${edgeSide(scenario.cities, town)}, and no one builds to it from here.${how}`;
}

/** The lines beyond the map that open this month, on their dates of history. Mutates the state. */
export function edgeMonth(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  const now = state.year * 12 + state.month;
  for (const l of scenario.edgeLines ?? []) {
    if (!l.opens || lineOpen(l, state.beyond)) continue;
    if (l.opens[0] * 12 + l.opens[1] > now) continue;
    (state.beyond ??= []).push(lineKey(l));
    const edge = scenario.cities.find((c) => c.id === l.edge);
    const gate = scenario.cities.find((c) => c.id === l.gate);
    const by = l.road ? scenario.railroads.find((r) => r.id === l.road)?.name : l.by;
    news.push({
      kind: 'building', ...(l.road ? { railroad: l.road } : {}),
      text: l.news ?? `${by ? `${by.replace(/^the /, 'The ')} opens` : 'A line opens'} from ${gate?.name ?? l.gate} to ${edge?.name ?? l.edge}, ${l.miles} miles beyond the map. Freight for ${edge?.name ?? l.edge} can go by rail now.`,
    });
  }
}
