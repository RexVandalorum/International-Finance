import { laneOf, type LaneKey } from './carriage';
import type { Network } from './network';
import type { StretchKey } from './operations';
import { worldOf, type RailGameState } from './railGame';
import { candidateRoutes, shareRoutes, type Flow } from './traffic';
import type { Railroad, Route, Segment } from './types';

// Traffic along the lines of the map, for the Statistician's Office. The books
// say what went from one town to another and not which way, so each lane is laid
// over the routes shippers would take at today's rates, on the part of them that
// runs over the road whose books these are. The local business is kept by
// stretch of line, and lies where it was earned.

/** What a page of the Office is about, for one road: lanes of freight, or the local business of its stretches. */
export interface Carried {
  road: string;
  lanes: [LaneKey, { v: number; r: number; c: number }][];
  stretches?: [StretchKey, number][];
  /** The hauling costs were kept, so a lane can be told to lose money. */
  costed: boolean;
}

/** One stretch of line and what went over it. */
export interface Band {
  /** The road whose rails it is, and the towns at its ends. */
  road: string;
  from: string;
  to: string;
  size: number;
  /** So much of it on lanes that cost more to haul than they pay. */
  lost: number;
  /** The largest lanes over it. */
  top: { lane: LaneKey; size: number }[];
}

export interface Bands {
  /** What the bands are as wide as: tons, passengers or dollars of local business. */
  unit: 'tons' | 'riders' | 'money';
  bands: Band[];
  /** What got on or off the road at each town, largest first. */
  towns: { id: string; size: number }[];
  /** For a page about one lane, the rest of its way on other roads. */
  beyond: { road: string; from: string; to: string }[];
  /** How much of what the page is about has a place on the map: the small lanes lumped together have none. */
  drawn: number;
}

/** The routes known between each two towns, by the flows they were found for. */
const known = new WeakMap<Flow[], Map<string, Route[]>>();
function routesOf(flows: Flow[]): Map<string, Route[]> {
  let map = known.get(flows);
  if (!map) known.set(flows, (map = new Map(flows.map((f) => [`${f.from}>${f.to}`, f.routes]))));
  return map;
}

/** The stretch of a road between two neighbouring stations of it, a spur by the station it hangs on. */
function stretchOn(road: Railroad | undefined, a: string, b: string): Segment | undefined {
  return road?.segments.find((s) => !s.junction && ((s.from === a && s.to === b) || (s.from === b && s.to === a)))
    ?? road?.segments.find((s) => s.junction && ((s.to === b && s.junction.on.includes(a)) || (s.to === a && s.junction.on.includes(b))));
}

/** Lay what a page is about along the lines it went over. */
export function bandsOf(game: RailGameState, network: Network, carried: Carried[]): Bands | undefined {
  const stretches = carried.flatMap((c) => (c.stretches ?? []).map(([key, sum]) => ({ road: c.road, key, sum })));
  if (stretches.length) {
    const bands = stretches.map(({ road, key, sum }) => { const [from, to] = key.split('>') as [string, string]; return { road, from, to, size: sum, lost: 0, top: [] }; });
    return { unit: 'money', bands, towns: endsOf(bands), beyond: [], drawn: 1 };
  }

  const riders = carried.every((c) => c.lanes.every(([k]) => laneOf(k).freight === 'passengers'));
  const rates = Object.fromEntries(Object.entries(game.companies).map(([id, c]) => [id, c.rateIndex]));
  const routes = routesOf(worldOf(game).flows);
  const bands = new Map<string, Band>();
  const towns = new Map<string, number>();
  const beyond = new Map<string, Bands['beyond'][number]>();
  const single = new Set(carried.flatMap((c) => c.lanes.map(([k]) => k.slice(0, k.lastIndexOf('>'))))).size === 1;
  let [all, laid] = [0, 0];
  for (const { road, lanes, costed } of carried) {
    for (const [key, { v, r, c }] of lanes) {
      const { from, to, freight } = laneOf(key);
      if ((freight === 'passengers') !== riders || v <= 0) continue;
      all += v;
      if (!from || !to) continue;
      const ways = routes.get(`${from}>${to}`) ?? candidateRoutes(network, from, to);
      const over = (route: Route) => route.legs.some((l) => l.railroad === road);
      const shares = shareRoutes(network, ways, freight, rates).filter((o) => over(o.route));
      // A lane that has gone over to other roads since is drawn the way it used to come.
      const options = shares.length ? shares : ways.filter(over).slice(0, 1).map((route) => ({ route, share: 1 }));
      const whole = options.reduce((a, o) => a + o.share, 0);
      if (!whole) continue;
      laid += v;
      // One lane by itself is named at both its ends, though they may lie on other roads.
      if (single) for (const end of [from, to]) towns.set(end, Math.max(towns.get(end) ?? 0, v));
      for (const o of options) {
        const size = (v * o.share) / whole;
        for (const leg of o.route.legs) {
          const mine = leg.railroad === road;
          if (mine) for (const end of [leg.from, leg.to]) towns.set(end, (towns.get(end) ?? 0) + size);
          else if (!single) continue;
          for (let i = 1; i < leg.cities.length; i++) {
            const [a, b] = [leg.cities[i - 1]!, leg.cities[i]!];
            // Trains with running powers go over another company's rails.
            const rails = leg.over?.find((x) => (x.from === a && x.to === b) || (x.from === b && x.to === a))?.road ?? leg.railroad;
            const s = stretchOn(network.railroads.get(rails), a, b);
            if (!s) continue;
            const id = `${rails}|${s.from}>${s.to}`;
            if (!mine) { beyond.set(id, { road: rails, from: s.from, to: s.to }); continue; }
            const band = bands.get(id) ?? { road: rails, from: s.from, to: s.to, size: 0, lost: 0, top: [] };
            band.size += size;
            if (costed && c > r) band.lost += size;
            const old = band.top.find((t) => t.lane === key);
            if (old) old.size += size; else band.top.push({ lane: key, size });
            bands.set(id, band);
          }
        }
      }
    }
  }
  if (!bands.size) return undefined;
  for (const b of bands.values()) b.top = b.top.sort((x, y) => y.size - x.size).slice(0, 3);
  return {
    unit: riders ? 'riders' : 'tons', bands: [...bands.values()], beyond: [...beyond].filter(([id]) => !bands.has(id)).map(([, x]) => x),
    towns: [...towns].map(([id, size]) => ({ id, size })).sort((a, b) => b.size - a.size), drawn: all > 0 ? laid / all : 0,
  };
}

/** The towns at the ends of the largest stretches. */
function endsOf(bands: Band[]): Bands['towns'] {
  const towns = new Map<string, number>();
  for (const b of bands) for (const id of [b.from, b.to]) towns.set(id, Math.max(towns.get(id) ?? 0, b.size));
  return [...towns].map(([id, size]) => ({ id, size })).sort((a, b) => b.size - a.size);
}
