import { isBoats } from '../../sim/rail/lakeFerries';
import { placeKind, townByName } from '../../sim/rail/towns';
import { inFrame, LONDON_FRAME, THAMES } from '../../sim/rail/scenarios/londonStops';
import { londonStop } from '../../sim/rail/underground';
import { spurJunction, type BuildSpec } from '../../sim/rail/building';
import { memo, useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent, type KeyboardEvent, type MouseEvent } from 'react';
import type { PriceTag } from './mapLayers';
import type { Network } from '../../sim/rail/network';
import { edgeSide } from '../../sim/rail/edgeTowns';
import type { City, Route, Segment } from '../../sim/rail/types';
import { eraOf, onEra, stageOf, isWorldMap } from '../../sim/rail/era';
import { enterScenario, RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { evenly, insideRing, inWater, mapShapes, nearestOnLine, svgLine, type P, type WaterShape } from './mapShapes';
import { riverSpots, type RiverSpot } from './riverText';
import { paperGrain, paperStains } from './paperTexture';
import { paintMap, type PaintInput, type PaintStyle } from './mapPaint';
// Inlined, so the worker travels inside the single-file build too.
import PaintWorker from './mapPaint.worker.ts?worker&inline';
import { loadMapStyle, useMapStyle, type MapStyle } from '../mapStyle';
import { RIVER_BANKS } from './riverBanks';
import { avoidWater, curveRail, type Shore } from './waterways';
import { BOUNDS, MAP_SCALE, LABELS, LAKES, MINOR_RIVERS, MOUNTAINS, PLACES, PRAIRIE, RIVER_LABELS, BORDER_RIVERS, RIVERS, SEAS, STATE_LINES, STATE_NAMES, STATE_PARTS, QUIET_STATES, TERRAIN_LABELS, VILLAGES, WOODS } from './geography';
import { baronColor, useBaronColors, type Controllers, type Selection } from './selection';
import { sameMapPresentation } from './mapPresentation';
import { trackInk, trackDash, trackPaint } from './mapTrackStyle';
import { layoutCorridorLanes, offsetCorridorPath, type Corridor, type Point } from './mapCorridors';
import { layoutHubApproaches, type HubTrack } from './mapHubs';
import { FILLED, MARK_COLOR, MARK_GLYPH, marksOf, markTitle, tradeScale } from './cityMarks';
import { fontSize, layoutLabels, textBoxes, textEms, type FixedText, type LabelInput, type LabelLayout, type MapTown } from './mapLabels';

/** The usual map's width in map units: zoom, names, marks and track are all sized against it. */
const BASE_WIDTH = 1300;
/** This map's width, larger on a map drawn larger (MAP_SCALE). */
let WIDTH = BASE_WIDTH;

// The projection is set from the bounds of the country on the map, and set
// again when a game of another scenario comes into hand.
let X_SCALE = 1;
let K = 1;
let HEIGHT = 1;
function setProjection() {
  WIDTH = Math.round(BASE_WIDTH * MAP_SCALE.value);
  const midLat = (BOUNDS.north + BOUNDS.south) / 2;
  X_SCALE = Math.cos((midLat * Math.PI) / 180);
  K = WIDTH / ((BOUNDS.east - BOUNDS.west) * X_SCALE);
  HEIGHT = Math.round((BOUNDS.north - BOUNDS.south) * K);
}
setProjection();

type Finger = { x: number; y: number };
const midOf = (a: Finger, b: Finger): Finger => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function project(lon: number, lat: number): [number, number] {
  return [(lon - BOUNDS.west) * X_SCALE * K, (BOUNDS.north - lat) * K];
}

const path = (pts: [number, number][], close: boolean) =>
  pts.map(([lon, lat], i) => `${i ? 'L' : 'M'}${project(lon, lat).map((n) => n.toFixed(1)).join(',')}`).join('') + (close ? 'Z' : '');

/** Corner cutting, three times over, for a closed outline: hills and woods have no corners. */
function roundOutline(pts: [number, number][]): string {
  let line = pts.map(([lon, lat]) => project(lon, lat));
  for (let k = 0; k < 3; k++) {
    const next: [number, number][] = [];
    for (let i = 0; i < line.length; i++) {
      const [x0, y0] = line[i]!;
      const [x1, y1] = line[(i + 1) % line.length]!;
      next.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    line = next;
  }
  return line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + 'Z';
}

const outlines = () => ({
  prairie: PRAIRIE.length ? roundOutline(PRAIRIE) : '',
  woods: WOODS.length ? roundOutline(WOODS) : '',
  mountains: MOUNTAINS.map((m) => ({ name: m.name, d: roundOutline(m.points) })),
});
/**
 * The water as drawn for the scenario in hand: natural shores, and rivers that
 * run into their lakes and larger rivers with each town on its own bank.
 */
function water() {
  const cities = RAIL_SCENARIOS.find((s) => s.id === eraOf())?.cities ?? [];
  const towns = [
    ...cities.map((c) => ({ at: [c.lon, c.lat] as [number, number], banks: RIVER_BANKS[c.id], station: true })),
    ...[...PLACES, ...VILLAGES].map((p) => ({ at: p.at })),
  ];
  const m = mapShapes({ bounds: BOUNDS, width: WIDTH, seas: SEAS, lakes: LAKES, rivers: RIVERS, minor: MINOR_RIVERS, towns });
  return {
    rivers: m.rivers.map((r) => ({ name: r.name, canal: r.canal, line: r.line, d: svgLine(r.line) })),
    minor: m.minor.map((r, i) => ({ name: r.name, wide: !!MINOR_RIVERS[i]?.wide, line: r.line, d: svgLine(r.line) })),
    /** The sea and the lakes, each with any land cut out of it. */
    shapes: m.water.map((w) => w.shape) as WaterShape[],
    water: m.water.map((w) => ({ name: w.name, d: svgLine(w.shape.ring, true) + w.shape.holes.map((h) => svgLine(h, true)).join('') })),
    mouths: mouths([...m.rivers.filter((r) => !r.canal).map((r) => ({ line: r.line, w: 1.7 })), ...m.minor.map((r, i) => ({ line: r.line, w: MINOR_RIVERS[i]?.wide ? 1.7 : 0.9 }))], m.water.map((w) => w.shape)),
  };
}

/**
 * Where each river crosses a shore, at either end: the shore line is left
 * open there, the width of the river, so the river runs into its lake or the
 * sea as one water rather than ending against a drawn edge.
 */
function mouths(rivers: { line: P[]; w: number }[], water: WaterShape[]): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [];
  for (const { line, w } of rivers) {
    const n = line.length;
    const ends = [...Array(Math.min(n - 1, 14)).keys()].flatMap((i) => [i, n - 2 - i]).filter((i, k, all) => i >= 0 && all.indexOf(i) === k);
    for (const i of ends) {
      const a = line[i]!, b = line[i + 1]!;
      if (inWater(a, water) === inWater(b, water)) continue;
      out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: w / 2 + 0.7 });
    }
  }
  return out;
}
let OUTLINES = outlines();
let WATER = water();

/** Points every two pixels along each river drawn, canals too, by the river's name. */
function riverPoints(): { name: string; points: P[] }[] {
  return [...WATER.rivers, ...WATER.minor].map((r) => ({ name: r.name, points: evenly(r.line, 2) }));
}

/**
 * Where each river's name is written, by the name: beside its river and
 * along it, on a straight reach near the spot the tables give, the best
 * first and the rest for when towns or other names are in the way. A name
 * whose river is not drawn stays where the tables set it.
 */
function riverText(): Map<string, RiverSpot[]> {
  const out = new Map<string, RiverSpot[]>();
  const drawn = riverPoints();
  const size = fontSize('river');
  for (const [name, [lon, lat, rotate]] of Object.entries(RIVER_LABELS)) {
    const at = project(lon, lat);
    const base = name.replace(/ River$/, '');
    const bare = (n: string) => n.replace(/ River$/, '');
    const byName = drawn.filter((r) => r.name === name || bare(r.name) === base);
    const pool = byName.length ? byName : drawn.filter((r) => nearestOnLine(at, r.points).d < 25);
    const river = pool.sort((a, b) => nearestOnLine(at, a.points).d - nearestOnLine(at, b.points).d)[0];
    const set: RiverSpot = { x: at[0], y: at[1], rotate };
    if (!river) { out.set(name, [set]); continue; }
    const others = drawn.filter((r) => r !== river).flatMap((r) => r.points);
    const spots = riverSpots(river.points, at, textEms(name, 'river') * size, size, WATER.shapes, others, { w: WIDTH, h: HEIGHT });
    out.set(name, spots.length ? spots : [set]);
  }
  return out;
}
let RIVER_TEXT: Map<string, RiverSpot[]> | null = null;
const riverTextSpots = () => (RIVER_TEXT ??= riverText());

/**
 * The watercolor map's terrain, drawn as a naturalist marks it: hachured ridges
 * over the hills, trees in the woods and tufts on the prairie, scattered on a
 * loose grid that is the same every time.
 */
interface TerrainIcon { kind: 'peak' | 'high' | 'tree' | 'tuft'; x: number; y: number; s: number }
function terrainIcons(): TerrainIcon[] {
  const out: TerrainIcon[] = [];
  const jitter = (i: number, j: number, salt: number) => {
    let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(salt, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
  };
  // Town dots stay clear of the symbols, so each reads as a town and not a mark on a hill.
  const cities = RAIL_SCENARIOS.find((s) => s.id === eraOf())?.cities ?? [];
  const dots = [...cities.map((c) => project(c.lon, c.lat)), ...[...PLACES, ...VILLAGES].map((p) => project(...p.at))];
  // Nor is any drawn over a river, or over a river's name where it is written.
  const wet = new Map<string, P[]>();
  const file = (p: P) => { const k = `${Math.floor(p[0] / 8)},${Math.floor(p[1] / 8)}`; wet.set(k, [...(wet.get(k) ?? []), p]); };
  for (const r of riverPoints()) for (const p of r.points) file(p);
  // Every spot the name may take, since which it takes depends on the towns and the track about it.
  const named = [...riverTextSpots()].flatMap(([name, spots]) => spots.flatMap((p) => textBoxes(name, 'river', p.x, p.y, 'middle', 1, p.rotate)));
  const onRiver = (x0: number, y0: number, x1: number, y1: number) => {
    const pad = 1.3;
    for (let j = Math.floor((y0 - pad) / 8); j <= Math.floor((y1 + pad) / 8); j++) {
      for (let i = Math.floor((x0 - pad) / 8); i <= Math.floor((x1 + pad) / 8); i++) {
        for (const [x, y] of wet.get(`${i},${j}`) ?? []) if (x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad) return true;
      }
    }
    return named.some((b) => b.x0 < x1 && x0 < b.x1 && b.y0 < y1 && y0 < b.y1);
  };
  const scatter = (ring: [number, number][], kind: TerrainIcon['kind'], step: number, salt: number) => {
    if (ring.length < 3) return;
    const pts = ring.map(([lon, lat]) => project(lon, lat));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let j = Math.floor(Math.min(...ys) / step); j <= Math.ceil(Math.max(...ys) / step); j++) {
      for (let i = Math.floor(Math.min(...xs) / step); i <= Math.ceil(Math.max(...xs) / step); i++) {
        // Every other row shifted half a step, then each mark nudged, so no grid shows.
        const x = (i + (j % 2 ? 0.5 : 0) + (jitter(i, j, salt) - 0.5) * 0.7) * step;
        const y = (j + (jitter(i, j, salt + 1) - 0.5) * 0.7) * step;
        if (x < 4 || y < 4 || x > WIDTH - 4 || y > HEIGHT - 4) continue;
        if (!insideRing([x, y], pts) || inWater([x, y], WATER.shapes)) continue;
        if (dots.some(([dx, dy]) => Math.abs(dx - x) < 6 && dy - y < 3.5 && y - dy < 5.5)) continue;
        const size = (kind === 'peak' || kind === 'high' ? 0.72 : 0.85) + jitter(i, j, salt + 2) * 0.3;
        const [w, up, down] = ICON_BOX[kind];
        if (onRiver(x - w * size, y - up * size, x + w * size, y + down * size)) continue;
        out.push({ kind, x, y, s: size });
      }
    }
  };
  scatter(PRAIRIE, 'tuft', 15, 11);
  scatter(WOODS, 'tree', 8, 23);
  MOUNTAINS.forEach((m, k) => scatter(m.points, /Rocky|Sierra|Cascade|Wind River|Bitterroot|Wasatch|Uinta|Bighorn|Highlands|Andes|Alps|Himalaya|Karakoram|Caucasus|Cordillera|Tien Shan|Kunlun/.test(m.name) ? 'high' : 'peak', 13, 40 + k * 7));
  // No mark drawn over another: the peaks are placed first, then the trees and
  // the tufts in the room left between them, each kept clear of all before it.
  const rank = { high: 0, peak: 0, tree: 1, tuft: 2 };
  const kept: TerrainIcon[] = [];
  const cell = 16;
  const grid = new Map<string, TerrainIcon[]>();
  const box = (t: TerrainIcon) => {
    const [w, up, down] = ICON_BOX[t.kind];
    return [t.x - w * t.s, t.y - up * t.s, t.x + w * t.s, t.y + down * t.s] as const;
  };
  for (const t of out.sort((a, b) => rank[a.kind] - rank[b.kind])) {
    const [x0, y0, x1, y1] = box(t);
    const gi = Math.floor(t.x / cell), gj = Math.floor(t.y / cell);
    let clear = true;
    for (let j = gj - 1; j <= gj + 1 && clear; j++) {
      for (let i = gi - 1; i <= gi + 1 && clear; i++) {
        for (const o of grid.get(`${i},${j}`) ?? []) {
          const [a0, b0, a1, b1] = box(o);
          if (x0 < a1 + 0.6 && a0 < x1 + 0.6 && y0 < b1 + 0.6 && b0 < y1 + 0.6) { clear = false; break; }
        }
      }
    }
    if (!clear) continue;
    kept.push(t);
    const key = `${gi},${gj}`;
    grid.set(key, [...(grid.get(key) ?? []), t]);
  }
  // Drawn from the top of the map down.
  return kept.sort((a, b) => a.y - b.y);
}
/** Each symbol's half width, and its reach above and below its point, in map units before scaling. */
const ICON_BOX: Record<TerrainIcon['kind'], [number, number, number]> = { peak: [5, 4.2, 2.6], high: [6, 5.4, 3], tree: [2.3, 3.5, 2.6], tuft: [2.9, 1.5, 1.6] };
let ICONS: TerrainIcon[] | null = null;
const icons = () => (ICONS ??= terrainIcons());

// The paper the map is printed on, painted once.
let PAPER: { stains: string | null; grain: string | null } | null = null;
const paper = () => (PAPER ??= { stains: paperStains(), grain: paperGrain() });

// The painted map styles, painted once for each country, style and terrain
// setting and kept: a few at most, since each is a large picture. The painting
// is done in a worker where the browser has one, so the map never stalls.
const PAINTED = new Map<string, string | null>();
const PENDING = new Map<string, Promise<void>>();
let worker: Worker | null | undefined;
let asked = 0;
const answers = new Map<number, (b: Blob | null) => void>();
function paintWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return (worker = null);
    const w = new PaintWorker();
    w.onmessage = (e: MessageEvent<{ id: number; blob: Blob | null }>) => {
      answers.get(e.data.id)?.(e.data.blob);
      answers.delete(e.data.id);
    };
    // A worker the page may not start: paint on the page from now on, the waiting ones too.
    w.onerror = () => {
      worker = null;
      answers.forEach((done) => done(null));
      answers.clear();
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}
type XY = [number, number];

/** The runs of a drawn line that lie within a box of longitude and latitude, cut where they cross its sides. */
function within(line: XY[], box?: [number, number, number, number]): XY[][] {
  if (!box) return [line];
  const [x0, y0] = project(box[0], box[3]), [x1, y1] = project(box[2], box[1]);
  const inside = ([x, y]: XY) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  // Where the step from a (inside) to b (outside) leaves the box.
  const edge = (a: XY, b: XY): XY => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 16; k++) {
      const t = (lo + hi) / 2;
      if (inside([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) lo = t; else hi = t;
    }
    return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo];
  };
  const runs: XY[][] = [];
  let run: XY[] = [];
  line.forEach((p, i) => {
    const prev = line[i - 1];
    if (inside(p)) {
      if (prev && !inside(prev)) run.push(edge(p, prev));
      run.push(p);
    } else if (prev && inside(prev)) {
      run.push(edge(prev, p));
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  return runs.filter((r) => r.length > 1);
}

/** The land, water and state lines of a scenario's map, in map units, as the painters take them. */
export function paintInput(scenario: string, terrain = false, stage?: number): PaintInput {
  // The shapes of the country being painted, whichever map drew last.
  enterScenario(scenario, stage);
  return {
    width: WIDTH, height: HEIGHT, terrain,
    water: WATER.water.map((w) => w.d),
    prairie: OUTLINES.prairie, woods: OUTLINES.woods, mountains: OUTLINES.mountains,
    stateLines: STATE_LINES.map((l) => l.map(([lon, lat]) => project(lon, lat))),
    // The rivers that part one state from the next, where they do.
    rivers: [...WATER.rivers, ...WATER.minor].flatMap((r) => {
      // The world maps draw every border as a line of its own.
      const border = isWorldMap(scenario) ? undefined : BORDER_RIVERS.find((b) => b.name === r.name);
      return border ? within(r.line, border.box) : [];
    }),
    seeds: [...STATE_NAMES, ...QUIET_STATES, ...STATE_PARTS.filter((p) => STATE_NAMES.some((n) => n.name === p.name))].map((n) => ({ name: n.name, at: project(...n.at) })),
  };
}

/** The size of the map in hand, in map units. */
export const mapSize = () => ({ width: WIDTH, height: HEIGHT });

function paintLater(key: string, scenario: string, style: PaintStyle, terrain: boolean, stage: number): Promise<void> {
  const pending = PENDING.get(key);
  if (pending) return pending;
  const input = paintInput(scenario, terrain, stage);
  const w = paintWorker();
  const blob: Promise<Blob | null> = w
    ? new Promise((done) => { const id = ++asked; answers.set(id, done); w.postMessage({ id, style, input }); })
    : paintMap(style, input);
  const job = blob.then(async (b) => b ?? (w ? await paintMap(style, input) : null)).catch(() => null).then((b) => {
    if (PAINTED.size >= 4) {
      const [old, url] = PAINTED.entries().next().value!;
      if (url) URL.revokeObjectURL(url);
      PAINTED.delete(old);
    }
    PAINTED.set(key, b ? URL.createObjectURL(b) : null);
    PENDING.delete(key);
  });
  PENDING.set(key, job);
  return job;
}

/**
 * The painted land and water for a style, or null while it is being painted
 * (and for the simplified map, which is drawn rather than painted). The plain
 * map shows meanwhile.
 */
function paintingKey(style: MapStyle, withTerrain: boolean, scenario: string) {
  // The watercolor's terrain is drawn as symbols over the painting, so it is painted without.
  const terrain = withTerrain && style === 'relief';
  // A country whose borders have moved is painted again.
  const stage = scenario === eraOf() ? stageOf() : 0;
  return { terrain, stage, key: `${scenario}|${stage}|${style}|${terrain ? 't' : ''}` };
}

/**
 * Start painting a country's map in the chosen style before its map is shown,
 * so a new game opens on the painted map. The New Game screen calls this.
 */
export function preloadPainting(scenario: string, withTerrain = true) {
  const style = loadMapStyle();
  if (style === 'simple') return;
  const { terrain, stage, key } = paintingKey(style, withTerrain, scenario);
  if (PAINTED.has(key)) return;
  void paintLater(key, scenario, style, terrain, stage);
}

function usePainting(style: MapStyle, withTerrain: boolean, scenario: string): string | null {
  const { terrain, stage, key } = paintingKey(style, withTerrain, scenario);
  const [, redraw] = useState(0);
  useEffect(() => {
    if (style === 'simple' || PAINTED.has(key)) return;
    let live = true;
    paintLater(key, scenario, style, terrain, stage).then(() => live && redraw((n) => n + 1));
    return () => { live = false; };
  }, [key]);
  return style === 'simple' ? null : PAINTED.get(key) ?? null;
}

/** Roads by owner, roads by traffic, or cities by what they make or take in (roads drawn by owner). */
export type MapMode = 'control' | 'traffic' | 'production' | 'demand' | 'prices';
/** Which roads the map draws: all of them, only yours, or only your rivals'. */
export type MapRoads = 'all' | 'mine' | 'rivals';

export interface RailMapProps {
  network: Network;
  selection: Selection;
  route: Route | null;
  onSelect: (s: Selection) => void;
  mode?: MapMode;
  /** Tons and passengers over each stretch last month, keyed railroad|from~to. */
  density?: Record<string, number>;
  controllers?: Controllers;
  /** Lines being chartered or built, drawn as dashes. */
  projects?: { id: string; owner?: string; from: string; to: string; stage: 'charter' | 'building'; spent: number; cost: number; miles: number; spec?: BuildSpec; junction?: { at: [number, number] }; railroad?: string; upgrade?: 'double' | 'steel' | 'stop' }[];
  /** Deprecated compatibility prop; progress is always paid work. */
  midMonth?: boolean;
  /** Which roads to draw. */
  roads?: MapRoads;
  /** Mark each city's works, mills, harbour, grain and livestock with icons, three at most. */
  resources?: boolean;
  /** Color the mountains, prairie and woods. */
  terrainColor?: boolean;
  /** Write the names of the cities, towns and villages. */
  names?: boolean;
  /** A railroad to centre the view on and fit to, whenever it changes. */
  centerOn?: string;
  /** Fill the container, with zoom and pan. */
  fill?: boolean;
  /** Picking cities for the construction drawer: the road, and the cities picked so far. */
  pick?: { road: string; from: string; to: string; via?: string[]; spur?: boolean };
  /** Each city's growth since the game opened, so the map draws its size now. */
  grown?: Record<string, number>;
  /** Circles over the cities, sized by a figure each: the trade layers. */
  bubbles?: { values: Record<string, number>; color: string; tip: (city: string, value: number) => string };
  /** A price tag at each trade center: the price layer. */
  prices?: Record<string, PriceTag>;
  /** The year it is. Stops that nobody could reach yet are left off, and off a map that gives no year. */
  year?: number;
}

interface View { x: number; y: number; w: number; h: number }
let FULL: View = { x: 0, y: 0, w: WIDTH, h: HEIGHT };
// Zoomed all the way in, a map unit is as large on screen on every map, so a map drawn larger goes deeper.
const MIN_ZOOM_W = BASE_WIDTH / 6;
/** Screen width (px) at which town names show at their designed size. */
const NAME_REF_W = 900;
/** How far a small map may hold names back; villages must still show at full zoom (2.4 × this ≤ 6). */
const MAX_SMALL_MAP = 2.5;

/**
 * Keep the view on the map: never wider or taller than the map, and never
 * panned past its border, so the map always fills the screen.
 */
function clampView(v: View, aspect: number): View {
  // Zoomed all the way out the whole map shows, however narrow the space for it.
  const maxW = Math.max(WIDTH, HEIGHT * aspect);
  const w = Math.min(maxW, Math.max(MIN_ZOOM_W, v.w));
  const h = w / aspect;
  const cx = v.x + v.w / 2;
  const cy = v.y + v.h / 2;
  const fit = (start: number, centre: number, size: number, full: number, same: boolean) =>
    size >= full ? (full - size) / 2 : Math.min(full - size, Math.max(0, same ? start : centre - size / 2));
  return { x: fit(v.x, cx, w, WIDTH, w === v.w), y: fit(v.y, cy, h, HEIGHT, w === v.w && h === v.h), w, h };
}

export { trafficWidth } from './mapTrackStyle';

export interface DrawnSegment {
  key: string;
  railroad: string;
  baron?: string;
  gauge: string;
  double: boolean;
  /** A smooth path through the cities and towns on the way. */
  d: string;
  /** Track beyond the map, to an edge town: drawn dashed. */
  beyond?: boolean;
}

/** A period railroad map of the network: water, track coloured by who controls it, and cities. */
export function RailMap({ network, selection, route, onSelect, mode = 'control', density = {}, controllers, projects = [], fill = false, pick, roads = 'all', terrainColor = true, resources = true, names = true, centerOn, grown, bubbles, prices, year }: RailMapProps) {
  // The map draws the country of the network it is given, whatever game is in hand.
  enterScenario(network.scenario.id);
  useBaronColors();
  const [mapStyle] = useMapStyle();
  const painting = usePainting(mapStyle, terrainColor, network.scenario.id);
  /**
   * The look in force. While the watercolor is still being painted the map keeps
   * its look (symbols on bare paper) and the washes fade in when ready. Painted
   * relief's pale labels need the painting under them, so it shows the plain map meanwhile.
   */
  const look: MapStyle = painting || mapStyle === 'watercolor' ? mapStyle : 'simple';
  // The same element every render, so panning the map does not redraw a thousand symbols.
  const iconLayer = useMemo(() => look === 'watercolor' ? (
    <g className="terrain-icons">{icons().map((t, i) => <use key={i} href={`#icon-${t.kind}`} transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) scale(${t.s.toFixed(2)})`} />)}</g>
  ) : null, [look, network.scenario.id]);
  const [view, setView] = useState<View>(FULL);
  const svgRef = useRef<SVGSVGElement>(null);
  // Another country on the map: start again from the whole of it.
  useEffect(() => setView(clampView(FULL, aspect.current)), [network.scenario.id]);
  // The screen's shape, so the view can match it and fill it with map.
  const aspect = useRef(WIDTH / HEIGHT);
  // The map's width on screen, so names keep a readable size in a small map (the charter form's).
  const [boxW, setBoxW] = useState(NAME_REF_W);
  useEffect(() => {
    const el = svgRef.current;
    if (!fill || !el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      aspect.current = r.width / r.height;
      setBoxW(r.width);
      setView((v) => clampView(v, aspect.current));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fill]);
  // Bring a road into view: fit its cities, with a margin, and keep the screen's shape.
  useEffect(() => {
    const rr = centerOn ? network.railroads.get(centerOn) : undefined;
    if (!rr || !rr.segments.length) return;
    const pts = [...new Set(rr.segments.flatMap((s) => [s.from, s.to]))].map((id) => network.cities.get(id)).filter((c) => !!c).map((c) => project(c!.lon, c!.lat));
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const w = Math.max((x1 - x0) * 1.4, ((y1 - y0) * 1.4) * aspect.current, MIN_ZOOM_W);
    const h = w / aspect.current;
    setView(clampView({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h }, aspect.current));
  }, [centerOn, network]);
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  // Fingers on the map, for a two-finger pinch on a phone or tablet.
  const fingers = useRef(new Map<number, Finger>());
  const pinch = useRef<{ dist: number; mid: Finger; view: View } | null>(null);

  /** A screen point in map units, allowing for letterboxing. */
  const toMap = (clientX: number, clientY: number, v: View) => {
    const r = svgRef.current!.getBoundingClientRect();
    const scale = Math.max(v.w / r.width, v.h / r.height);
    const ox = (r.width * scale - v.w) / 2;
    const oy = (r.height * scale - v.h) / 2;
    return { x: v.x - ox + (clientX - r.left) * scale, y: v.y - oy + (clientY - r.top) * scale, scale };
  };
  const zoomAt = (factor: number, cx?: number, cy?: number) => {
    setView((v) => {
      const r = svgRef.current?.getBoundingClientRect();
      const p = cx !== undefined && cy !== undefined && r ? toMap(cx, cy, v) : { x: v.x + v.w / 2, y: v.y + v.h / 2 };
      const w = Math.min(Math.max(WIDTH, HEIGHT * aspect.current), Math.max(MIN_ZOOM_W, v.w * factor));
      const k = w / v.w;
      return clampView({ x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w, h: v.h * k }, aspect.current);
    });
  };
  const onWheel = (e: WheelEvent<SVGSVGElement>) => {
    if (!fill) return;
    // A pinch, or a mouse wheel's big notches, zooms. Two fingers on a trackpad pan.
    const notch = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || (notch && !e.shiftKey)) {
      zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
      return;
    }
    const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
    const dy = e.shiftKey && e.deltaX === 0 ? 0 : e.deltaY;
    panBy(dx, dy);
  };
  /** Move the view by a distance in screen pixels. */
  const panBy = (dx: number, dy: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    setView((v) => {
      const scale = Math.max(v.w / r.width, v.h / r.height);
      return clampView({ ...v, x: v.x + dx * scale, y: v.y + dy * scale }, aspect.current);
    });
  };
  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!fill) return;
    const step = e.shiftKey ? 240 : 80;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const mv = moves[e.key];
    if (mv) { e.preventDefault(); panBy(mv[0], mv[1]); }
    else if (e.key === '+' || e.key === '=') zoomAt(1 / 1.3);
    else if (e.key === '-') zoomAt(1.3);
  };
  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (!fill || e.button !== 0) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 2) {
      // A second finger down: the drag becomes a pinch, which zooms about the point between them.
      const [a, b] = [...fingers.current.values()] as [Finger, Finger];
      pinch.current = { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: midOf(a, b), view };
      if (drag.current) drag.current.moved = true;
      svgRef.current?.setPointerCapture(e.pointerId);
      return;
    }
    drag.current = { x: e.clientX, y: e.clientY, view, moved: false };
  };
  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pz = pinch.current;
    if (pz && fingers.current.size >= 2) {
      const [a, b] = [...fingers.current.values()] as [Finger, Finger];
      const mid = midOf(a, b);
      const k = pz.dist / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const p = toMap(pz.mid.x, pz.mid.y, pz.view);
      const w = Math.min(Math.max(WIDTH, HEIGHT * aspect.current), Math.max(MIN_ZOOM_W, pz.view.w * k));
      const kk = w / pz.view.w;
      const zoomed = { x: p.x - (p.x - pz.view.x) * kk, y: p.y - (p.y - pz.view.y) * kk, w, h: pz.view.h * kk };
      // Then follow the fingers as they move together.
      const r = svgRef.current?.getBoundingClientRect();
      const scale = r ? Math.max(zoomed.w / r.width, zoomed.h / r.height) : 1;
      setView(clampView({ ...zoomed, x: zoomed.x - (mid.x - pz.mid.x) * scale, y: zoomed.y - (mid.y - pz.mid.y) * scale }, aspect.current));
      return;
    }
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 5) return;
    if (!d.moved) svgRef.current?.setPointerCapture(e.pointerId);
    d.moved = true;
    const { scale } = toMap(e.clientX, e.clientY, d.view);
    setView(clampView({ ...d.view, x: d.view.x - dx * scale, y: d.view.y - dy * scale }, aspect.current));
  };
  const onPointerUp = (e: PointerEvent<SVGSVGElement>) => {
    fingers.current.delete(e.pointerId);
    if (pinch.current) {
      // Lifting one finger of a pinch ends it; the other does not start a drag, and no click follows.
      if (fingers.current.size < 2) pinch.current = null;
      suppressClick.current = true;
      drag.current = null;
      return;
    }
    suppressClick.current = !!drag.current?.moved;
    drag.current = null;
  };
  const ctl = (id: string) => controllers?.[id] ?? network.railroads.get(id)?.baron;
  const segments = drawnLines(network);
  // A second track or steel rails going down on a line already built: drawn over that line, not as a new one.
  const works = new Map<string, { kind: 'double' | 'steel'; done: number }[]>();
  for (const p of projects) {
    if (!p.upgrade || p.upgrade === 'stop' || !p.railroad) continue;
    const done = upgradeDone(p);
    const key = `${p.railroad}|${pairKey(p.from, p.to)}`;
    works.set(key, [...(works.get(key) ?? []), { kind: p.upgrade, done }]);
  }
  const places = useMemo(() => smallPlaces(network), [network]);
  const scale = useMemo(() => tradeScale(network.scenario.cities), [network]);
  // Towns show at one zoom in, villages further in.
  // A map narrower than NAME_REF_W counts as less zoomed in, so names and
  // marks come in later and then hold the size they have on a full-width map.
  // Zoom counts against the usual map's width, so a map drawn larger opens out
  // past 1 when the whole of it shows; names and marks then grow in map units
  // (up to MAP_SCALE) to keep the size they have on screen on any other map.
  const zoom = (fill ? BASE_WIDTH / view.w / Math.min(MAX_SMALL_MAP, Math.max(1, NAME_REF_W / boxW)) : BASE_WIDTH / WIDTH);
  const shown = places.filter((p) => zoom >= (p.tier === 1 ? 1.35 : 2.4));
  // Marks and names shrink as the map zooms in, a small step at a time, and are
  // laid out afresh at each step (mapLabels.ts), so none lies on another.
  const ink = labelInk(zoom);
  const tierShown = shown.length ? Math.max(...shown.map((p) => p.tier)) : 0;
  // Each zoom step's layout is kept, so zooming back out and in again does not redo it.
  const laidOut = useMemo(() => new Map<string, LabelLayout>(), [network, grown, resources]);
  const labelKey = `${ink}|${tierShown}`;
  const labels = laidOut.get(labelKey) ?? laidOut.set(labelKey, mapLabels(network, { ink, zoom, grown, resources })).get(labelKey)!;
  /** Hand-set text where the layout put it, shifted off any town it would cover. */
  const shifted = (key: string, [x, y]: [number, number]): [number, number] => {
    const d = labels.moved.get(key);
    return d ? [x + d[0], y + d[1]] : [x, y];
  };
  // Track uses actual screen magnification, not the name visibility zoom.
  const railInk = fill ? trackInk(view.w, boxW, MAP_SCALE.value) : MAP_SCALE.value;
  const routeKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const leg of route?.legs ?? []) {
      for (let i = 1; i < leg.cities.length; i++) keys.add(`${leg.railroad}|${pairKey(leg.cities[i - 1]!, leg.cities[i]!)}`);
    }
    return keys;
  }, [route]);

  const focusRailroads = useMemo(() => {
    if (pick) return new Set([pick.road]);
    if (!selection) return null;
    if (selection.kind === 'railroad') return new Set([selection.id]);
    if (selection.kind === 'baron') return new Set(network.scenario.railroads.filter((r) => ctl(r.id) === selection.id).map((r) => r.id));
    return new Set((network.edges.get(selection.id) ?? []).filter((e) => !e.over).map((e) => e.railroad.id));
  }, [selection, network, controllers, pick?.road]);

  const dim = (railroad: string) => (route ? !routeKeysHas(routeKeys, railroad) : focusRailroads ? !focusRailroads.has(railroad) : false);

  const visibleTracks = segments.filter((s) => roads === 'all' || (ctl(s.railroad) === 'player') === (roads === 'mine'));
  const paintOf = (s: DrawnSegment) => trackPaint({ ink: railInk, selected: selection?.kind === 'railroad' && selection.id === s.railroad,
    double: s.double, broad: s.gauge !== 'standard', beyond: !!s.beyond, trafficTons: mode === 'traffic' ? density[s.key] ?? 0 : undefined });
  return (
    <div className={fill ? 'rail-map-wrap fill' : 'rail-map-wrap'}>
    <svg
      ref={svgRef}
      className={`rail-map${fill ? ' fill' : ''}${pick ? ' picking' : ''}`}
      data-map-style={look}
      viewBox={fill ? `${view.x} ${view.y} ${view.w} ${view.h}` : `0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={`Railroad map of ${network.scenario.region}`}
      onWheel={onWheel}
      onKeyDown={onKeyDown}
      tabIndex={fill ? 0 : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          e.stopPropagation();
          e.preventDefault();
          suppressClick.current = false;
        }
      }}
    >
      <defs>
        <pattern id="water-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="var(--water)" />
          <path d="M0 3H6" stroke="var(--water-line)" strokeWidth="0.7" />
        </pattern>
        <clipPath id="map-clip"><rect width={WIDTH} height={HEIGHT} /></clipPath>
        <pattern id="hill-hatch" width="9" height="7" patternUnits="userSpaceOnUse">
          <path d="M1 6 L4.5 2 L8 6" fill="none" stroke="var(--hill)" strokeWidth="0.8" />
        </pattern>
        <pattern id="grass-tufts" width="14" height="11" patternUnits="userSpaceOnUse">
          <path d="M3 8l-1-3M3 8l1-3.4M3 8l2.2-2.4M10 3l-1-2.4M10 3l1-2.6" fill="none" stroke="var(--grass)" strokeWidth="0.7" strokeLinecap="round" />
        </pattern>
        {paper().grain && (
          <pattern id="paper-grain" width="128" height="128" patternUnits="userSpaceOnUse">
            <image href={paper().grain!} width="128" height="128" />
          </pattern>
        )}
        <radialGradient id="paper-age" cx="50%" cy="50%" r="72%">
          <stop offset="62%" stopColor="#6e4e26" stopOpacity="0" />
          <stop offset="100%" stopColor="#6e4e26" stopOpacity="0.16" />
        </radialGradient>
        {/* The watercolor map's terrain symbols, in map units. */}
        {/* Mountains as the old survey maps hachure them: a ridge line with strokes
            running downhill from it, longer on the shaded south-east side. */}
        <g id="icon-peak" fill="none" stroke="#6b5440" strokeLinecap="round">
          <path d="M-4.1 0.95L-3.2 1.61M-3.2 0.11L-2.32 0.98M-2.3-0.52L-1.52 0.6M-1.4-0.95L-0.83 0.43M-0.5-1.17L-0.27 0.44M0.4-1.18L0.2 0.57M1.3-0.98L0.63 0.82M2.2-0.58L1.09 1.18M3.1 0.03L1.61 1.71M4 0.85L2.18 2.42" strokeWidth="0.38" />
          <path d="M-5 1.8Q0-4.6 5 1.8" strokeWidth="0.53" />
        </g>
        <g id="icon-high" fill="none" stroke="#55433a" strokeLinecap="round">
          <path d="M-5.39 1.35L-4.2 2.15M-4.59 0.45L-3.36 1.45M-3.78-0.3L-2.58 0.93M-2.98-0.91L-1.85 0.58M-2.17-1.37L-1.22 0.39M-1.36-1.69L-0.68 0.34M-0.56-1.87L-0.25 0.41M0.25-1.89L0.1 0.55M1.05-1.78L0.41 0.75M1.86-1.51L0.72 1.02M2.67-1.1L1.07 1.37M3.47-0.55L1.46 1.83M4.28 0.15L1.91 2.42M5.08 0.99L2.39 3.16" strokeWidth="0.42" />
          <path d="M-6.2 2.2Q0-6.4 6.2 2.2" strokeWidth="0.59" />
        </g>
        <g id="icon-tree">
          <path d="M0 0.4V2.6" stroke="#6a5438" strokeWidth="0.6" />
          <circle cy="-1.4" r="2.1" fill="#93ad80" stroke="#55704a" strokeWidth="0.5" />
        </g>
        <g id="icon-tuft">
          <path d="M-2.1 1.6l-0.7-2.5M0 1.6V-1.4M2.1 1.6l0.7-2.5M-1 1.6l-0.25-1.7M1 1.6l0.25-1.7" stroke="#9a9256" strokeWidth="0.5" fill="none" strokeLinecap="round" />
        </g>
        <pattern id="wood-dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="var(--woods)" />
          <circle cx="6" cy="6" r="1.1" fill="var(--woods)" />
        </pattern>
      </defs>
      <g clipPath="url(#map-clip)">
      <rect width={WIDTH} height={HEIGHT} fill="var(--land)" onClick={() => onSelect(null)} />
      {painting && <image className="map-painting" href={painting} width={WIDTH} height={HEIGHT} preserveAspectRatio="none" pointerEvents="none" />}
      {terrainColor && <g className="terrain colored" pointerEvents="none">
        {look === 'simple' && <>
          <path d={OUTLINES.prairie} fill="var(--prairie-fill)" />
          <path d={OUTLINES.prairie} fill="url(#grass-tufts)" />
          <path d={OUTLINES.woods} fill="var(--woods-fill)" />
          <path d={OUTLINES.woods} fill="url(#wood-dots)" />
          {OUTLINES.mountains.map((mt) => <path key={mt.name} d={mt.d} fill="var(--mountain-fill)" />)}
        </>}
        {look === 'simple' && OUTLINES.mountains.map((mt) => <path key={mt.name} d={mt.d} fill="url(#hill-hatch)" />)}
        {/* The watercolor shows its terrain as symbols only; the relief paints its own. */}
        {look === 'watercolor' && iconLayer}
        {MOUNTAINS.map((mt, i) => {
          if (!mt.label || labels.hidden.has(`hills:${i}`)) return null;
          const [x, y] = shifted(`hills:${i}`, project(...mt.label));
          const turn = mt.rotate ?? -28;
          return <text key={i} x={x} y={y} className="terrain-label" textAnchor="middle" transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}>{mt.name}</text>;
        })}
        {TERRAIN_LABELS.map((t, i) => { if (labels.hidden.has(`land:${i}`)) return null; const [x, y] = shifted(`land:${i}`, project(...t.at)); return <text key={t.name} x={x} y={y} className="terrain-label" textAnchor={t.anchor === 'middle' ? 'middle' : undefined}>{t.name}</text>; })}
      </g>}
      {/* Rivers stop at the shore of the water they run into, on the painted maps as on the plain one. */}
      <mask id="river-land" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
        <rect width={WIDTH} height={HEIGHT} fill="white" />
        {WATER.water.map((w) => <path key={w.name} d={w.d} fill="black" fillRule="evenodd" />)}
      </mask>
      {/* All the rivers are one wash of ink: where one runs into another the two are one water, with no darker spot where they cross. */}
      <g mask="url(#river-land)" opacity="0.8" pointerEvents="none">
      {WATER.minor.map((r) => (
        <path key={r.name} d={r.d} fill="none" stroke="var(--shore)" strokeWidth={r.wide ? 1.7 : 0.9} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {WATER.rivers.filter((r) => !r.canal).map((r) => (
        <path key={r.name} d={r.d} fill="none" stroke="var(--shore)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      </g>
      {/* The shore is left open where a river runs into the water. */}
      <mask id="shore-open" maskUnits="userSpaceOnUse" x="0" y="0" width={WIDTH} height={HEIGHT}>
        <rect width={WIDTH} height={HEIGHT} fill="white" />
        {WATER.mouths.map((m, i) => <circle key={i} cx={m.x.toFixed(1)} cy={m.y.toFixed(1)} r={m.r} fill="black" />)}
      </mask>
      {look === 'simple' && WATER.water.map((w) => <path key={w.name} d={w.d} fill="url(#water-hatch)" fillRule="evenodd" stroke="none" />)}
      <g mask="url(#shore-open)">
      {WATER.water.map((w) => (
        <path key={w.name} d={w.d} fill="none" stroke="var(--shore)" strokeWidth={look === 'relief' ? 0.6 : 1} strokeLinejoin="round" opacity={look === 'relief' ? 0.6 : 1} />
      ))}
      </g>
      {WATER.rivers.filter((r) => r.canal).map((r) => (
        <path key={r.name} d={r.d} fill="none" stroke="var(--shore)" strokeWidth="1" strokeDasharray="5 3" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      ))}
      {look !== 'relief' && <PaperTexture />}
      {[...riverTextSpots()].map(([name, [first]]) => {
        const key = `river:${name}`;
        if (labels.hidden.has(key)) return null;
        const [x, y] = shifted(key, [first!.x, first!.y]);
        const turn = labels.turned.get(key) ?? first!.rotate;
        return <text key={name} x={x.toFixed(1)} y={y.toFixed(1)} className="river-label" textAnchor="middle" transform={turn ? `rotate(${turn} ${x.toFixed(1)} ${y.toFixed(1)})` : undefined}>{name}</text>;
      })}
      {[...SEAS, ...LAKES].map((w, i) => {
        if (!w.label || labels.hidden.has(`water:${i}`)) return null;
        const [x, y] = shifted(`water:${i}`, project(...w.label));
        return <text key={w.name} x={x} y={y} className="water-label" textAnchor="middle">{w.name}</text>;
      })}

      <g className="state-lines" pointerEvents="none">
        {STATE_LINES.map((l, i) => <path key={i} d={path(l, false)} fill="none" stroke="var(--ink)" strokeWidth="0.9" strokeDasharray="6 2 1.5 2" opacity="0.45" />)}
        {STATE_NAMES.map((s, i) => {
          if (labels.hidden.has(`state:${i}`)) return null;
          const [x, y] = shifted(`state:${i}`, project(...s.at));
          return <text key={i} x={x} y={y} className="state-label" textAnchor="middle">{s.name}</text>;
        })}
      </g>

      {network.scenario.cities.some((c) => c.inset) && <LondonFrame onSelect={onSelect} names={names} picking={!!pick} />}

      <g className="track" data-track-ink={railInk}>
        {/* Forgiving transparent pick strokes belong beneath every visible
            railroad. Otherwise the next company's wide hit area can steal
            a click on the previous company's actual painted line. */}
        <g className="track-picks">
          {visibleTracks.map(s => (
            <path key={s.key} className="hit" data-pick-key={s.key} d={s.d} fill="none" stroke="transparent"
              strokeWidth={paintOf(s).hitWidth} strokeLinecap="round" strokeLinejoin="round" pointerEvents="stroke"
              style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); onSelect({ kind: 'railroad', id: s.railroad }); }}>
              <title>{network.railroads.get(s.railroad)!.name}</title>
            </path>
          ))}
        </g>
        {visibleTracks.map((s) => {
          const color = baronColor(network, ctl(s.railroad));
          // While you pick a route the other roads stay readable: they are where you connect.
          const faded = dim(s.railroad) ? (pick && !route ? 0.6 : 0.25) : 1;
          const selected = selection?.kind === 'railroad' && selection.id === s.railroad;
          const onRoute = routeKeys.has(s.key);
          const name = network.railroads.get(s.railroad)!.name;
          const paint = paintOf(s);
          return (
            <g key={s.key} opacity={faded} className="segment" data-track-key={s.key} onClick={(e) => { e.stopPropagation(); onSelect({ kind: 'railroad', id: s.railroad }); }}>
              <title>{mode === 'traffic' ? `${name}, ${Math.round(density[s.key] ?? 0).toLocaleString('en-US')} tons and passengers last month` : name}</title>
              {onRoute && <path d={s.d} fill="none" strokeLinejoin="round" stroke="var(--accent)" strokeWidth={paint.routeWidth} strokeLinecap="round" opacity="0.35" pointerEvents="none" />}
              <path d={s.d} fill="none" strokeLinejoin="round" strokeLinecap={paint.cap} stroke={color} strokeWidth={paint.width} strokeDasharray={paint.dash} opacity={mode === 'traffic' ? 0.85 : undefined} />
              {paint.gaugeGap !== undefined && <path d={s.d} fill="none" strokeLinejoin="round" strokeLinecap="round" stroke="var(--land)" strokeWidth={paint.gaugeGap} />}
              {mode !== 'traffic' && works.get(s.key)?.map((w) => <TrackWorks key={w.kind} d={s.d} kind={w.kind} done={w.done} color={color} selected={selected} broad={s.gauge !== 'standard'} ink={railInk} />)}
            </g>
          );
        })}
      </g>

      <g className="projects">
        {projects.filter((p) => !p.upgrade && (roads === 'all' || ((p.owner ?? 'player') === 'player') === (roads === 'mine'))).map((p) => {
          const a = network.cities.get(p.from)!;
          const b = network.cities.get(p.to)!;
          // A spur is drawn from its junction on the line.
          const [ax, ay] = p.junction ? project(p.junction.at[0], p.junction.at[1]) : project(a.lon, a.lat);
          const [bx, by] = project(b.lon, b.lat);
          const done = p.stage === 'building' ? upgradeDone(p) : 0;
          const ink = baronColor(network, p.owner ?? 'player');
          // A line being built belongs to its road: faded with the road's track, and a click opens the road.
          const id = p.railroad ?? '';
          const road = network.railroads.get(id);
          const faded = dim(id) ? (pick && !route ? 0.6 : 0.25) : 1;
          const open = road && !pick ? (e: MouseEvent) => { e.stopPropagation(); onSelect({ kind: 'railroad', id }); } : undefined;
          return (
            <g key={p.id} className="project-line" data-project={p.id} opacity={faded} onClick={open} style={open ? { cursor: 'pointer' } : undefined}>
              <title>{`${road ? `${road.name}, ` : ''}${p.stage === 'charter' ? (road ? 'awaiting a charter' : 'Awaiting a charter') : `${road ? 'under' : 'Under'} construction, ${Math.round(done * 100)}% done`}`}</title>
              {open && <line className="hit" x1={ax} y1={ay} x2={bx} y2={by} stroke="transparent" strokeWidth={10 * railInk} style={{ pointerEvents: 'stroke' }} />}
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke={ink} strokeWidth={2 * railInk} strokeLinecap="butt" strokeDasharray={trackDash(railInk, 5, 4)} opacity={p.stage === 'charter' ? 0.45 : 0.8} />
              {done > 0 && <line x1={ax} y1={ay} x2={ax + (bx - ax) * done} y2={ay + (by - ay) * done} stroke={ink} strokeWidth={3 * railInk} strokeLinecap="round" />}
            </g>
          );
        })}
      </g>

      {pick && <PickMarks network={network} from={pick.from} to={pick.to} via={pick.via ?? []} ink={ink} start={pick.spur && pick.to && network.railroads.get(pick.road) ? spurJunction(network, network.railroads.get(pick.road)!, pick.to)?.junction.at : undefined} />}

      {bubbles && (() => {
        const max = Math.max(1, ...Object.values(bubbles.values));
        return (
          <g className="map-bubbles">
            {Object.entries(bubbles.values).filter(([, v]) => v > max * 0.004).sort((a, b) => b[1] - a[1]).map(([id, v]) => {
              const c = network.cities.get(id);
              if (!c) return null;
              const [x, y] = project(c.lon, c.lat);
              return (
                <circle key={id} cx={x} cy={y} r={(4 + 42 * Math.sqrt(v / max)) * ink} fill={bubbles.color} fillOpacity="0.42" stroke={bubbles.color} strokeWidth={1.6 * ink}>
                  <title>{bubbles.tip(c.name, v)}</title>
                </circle>
              );
            })}
          </g>
        );
      })()}
      <g className="places" pointerEvents="none">
        {shown.map((p) => (
          <g key={`${p.name}${p.x}`}>
            <circle cx={p.x} cy={p.y} r={(p.tier === 1 ? 1.6 : 1.1) * ink} fill="var(--ink)" opacity="0.6" />
            {names && labels.places.has(placeKey(p)) && (() => {
              const at = labels.places.get(placeKey(p))!;
              return <text x={p.x + at.dx * ink} y={p.y + at.dy * ink} textAnchor={at.anchor} className="place-label" style={{ fontSize: `${(p.tier === 1 ? 8.5 : 7) * ink}px` }}>{p.name}</text>;
            })()}
          </g>
        ))}
      </g>
      <g className="beyond-lines" pointerEvents="none">
        {(network.beyond ?? []).map((rr) => {
          const seg = rr.segments[0]!;
          const a = network.cities.get(seg.from), b = network.cities.get(seg.to);
          if (!a || !b) return null;
          const [ax, ay] = project(a.lon, a.lat);
          const [bx, by] = project(b.lon, b.lat);
          // A road's boats on a lake go in its own ink, in longer dashes, and open the road.
          if (isBoats(rr)) return (
            <line key={rr.id} className="boat-line" x1={ax} y1={ay} x2={bx} y2={by} stroke={baronColor(network, ctl(rr.boatsOf))} strokeWidth={2 * ink} strokeDasharray={`${7 * ink} ${6 * ink}`} strokeLinecap="round" opacity="0.85"
              pointerEvents="stroke" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); onSelect({ kind: 'railroad', id: rr.boatsOf }); }}>
              <title>{rr.name}</title>
            </line>
          );
          return <line key={rr.id} x1={ax} y1={ay} x2={bx} y2={by} stroke="var(--ink)" strokeWidth={1.4 * ink} strokeDasharray={`${5 * ink} ${4 * ink}`} opacity="0.55" />;
        })}
      </g>
      <g className="cities">
        {network.scenario.cities.map((c) => {
          if (c.inset && (londonStop(c.id)?.from ?? 0) > (year ?? 0)) return null;
          if (c.inset) return <LondonStopMark key={c.id} stop={c} selected={(selection?.kind === 'city' && selection.id === c.id) || (!!route && (route.from === c.id || route.to === c.id))} names={names} ink={ink} onSelect={onSelect} />;
          if (c.edge) return <EdgeTown key={c.id} network={network} town={c} selected={selection?.kind === 'city' && selection.id === c.id} names={names && !labels.hidden.has(`edge:${c.id}`)} shift={labels.moved.get(`edge:${c.id}`)} ink={ink} onSelect={onSelect} />;
          const [x, y] = project(c.lon, c.lat);
          const { r, town } = townDot(c, grown);
          const placed = labels.towns.get(c.id);
          const label = placed?.spot;
          const selected = selection?.kind === 'city' && selection.id === c.id;
          const onRoute = route && (route.from === c.id || route.to === c.id);
          const choose = () => onSelect({ kind: 'city', id: c.id });
          const marks = resources ? marksOf(c, scale) : [];
          return (
            <g
              key={c.id}
              className={`city${selected ? ' selected' : ''}`}
              transform={ink !== 1 ? `translate(${x} ${y}) scale(${ink}) translate(${-x} ${-y})` : undefined}
              role="button"
              tabIndex={0}
              aria-label={`${c.name}, ${c.state}`}
              onClick={(e) => { e.stopPropagation(); choose(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }}
            >
              <circle cx={x} cy={y} r={Math.max(r + 6, 10)} fill="transparent" />
              <circle cx={x} cy={y} r={r} fill={selected || onRoute ? 'var(--accent)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth="1.5" />
              {c.population > 150_000 && <circle cx={x} cy={y} r={r * 0.4} fill="var(--ink)" />}
              {/* A name with no room yet shows when zoomed in, and on hover meanwhile. */}
              {names && !label && <title>{c.name}</title>}
              {names && label && <text x={x + label.dx} y={y + label.dy} textAnchor={label.anchor} className={`city-label${c.population > 100_000 ? ' big' : ''}${town ? ' town' : ''}`}>
                {c.name}
              </text>}
              {resources && marks.slice(0, placed?.marks.length ?? 0).map((k, i) => (
                <g key={k} className={`resource mark-${k}`} transform={`translate(${x + placed!.marks[i]![0]} ${y + placed!.marks[i]![1]})`}>
                  <title>{markTitle(c, k)}</title>
                  <circle r="7" fill={MARK_COLOR[k]} stroke="#fff" strokeWidth="1.2" />
                  <path d={MARK_GLYPH[k]} transform="scale(0.9)" fill={FILLED.has(k) ? '#fff' : 'none'} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              ))}
            </g>
          );
        })}
      </g>
      {prices && (
        <g className="price-tags" pointerEvents="none">
          {Object.entries(prices).map(([id, t]) => {
            const c = network.cities.get(id);
            if (!c) return null;
            const [x, y] = project(c.lon, c.lat);
            const w = 14 + t.label.length * 8.6;
            return (
              <g key={id} transform={`translate(${x} ${y}) scale(${ink})`} role="img" aria-label={t.tip}>
                <path d={`M0 -5 l-5 -7 H${-w / 2} v-22 H${w / 2} v22 H5 Z`} className={t.tone > 0.33 ? 'costly' : t.tone < -0.33 ? 'cheap' : 'middling'} />
                <text y={-18} textAnchor="middle">{t.label}</text>
              </g>
            );
          })}
        </g>
      )}
      </g>
      <g className="map-border" pointerEvents="none">
        <rect x="1.5" y="1.5" width={WIDTH - 3} height={HEIGHT - 3} fill="none" stroke="var(--ink)" strokeWidth="3" />
        <rect x="7" y="7" width={WIDTH - 14} height={HEIGHT - 14} fill="none" stroke="var(--ink)" strokeWidth="0.8" />
        {ticks.map((t) => <line key={t.key} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="var(--ink)" strokeWidth="0.8" />)}
        {ticks.filter((t) => t.label).map((t) => <text key={`l${t.key}`} x={t.lx} y={t.ly} className="tick-label" textAnchor="middle">{t.label}</text>)}
      </g>
    </svg>
    {fill && (
      <div className="zoom" role="group" aria-label="Zoom">
        <button aria-label="Zoom in" onClick={() => zoomAt(1 / 1.4)}>+</button>
        <button aria-label="Zoom out" onClick={() => zoomAt(1.4)}>−</button>
        <button aria-label="Zoom all the way out" onClick={() => setView(clampView({ ...FULL, w: WIDTH * 2, h: HEIGHT * 2, x: -WIDTH / 2, y: -HEIGHT / 2 }, aspect.current))}>⤢</button>
      </div>
    )}
    </div>
  );
}

/** Which way an edge town's arrow points, off the map. */
const SIDE_VECTOR: Record<ReturnType<typeof edgeSide>, [number, number]> = {
  north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0],
  northeast: [0.71, -0.71], northwest: [-0.71, -0.71], southeast: [0.71, 0.71], southwest: [-0.71, 0.71],
};

/** A town off the map's edge: an arrow pointing toward it, its name, and the miles and carriers in its tip. */
function EdgeTown({ network, town, selected, names, shift = [0, 0], ink, onSelect }: { network: Network; town: City; selected: boolean; names: boolean; shift?: [number, number]; ink: number; onSelect: (s: Selection) => void }) {
  const [x, y] = project(town.lon, town.lat);
  const [vx, vy] = SIDE_VECTOR[edgeSide(network.scenario.cities, town)];
  const k = 7 * Math.min(1, ink * 1.4);
  // An arrowhead pointing off the map, its tip just past the town's spot.
  const tip: [number, number] = [x + vx * k, y + vy * k];
  const back = (side: number): [number, number] => [x - vx * k * 0.6 - vy * k * side, y - vy * k * 0.6 + vx * k * side];
  const [l, r] = [back(0.75), back(-0.75)];
  const label = LABELS[town.id] ?? edgeLabel(vx, vy);
  const lines = (network.edges.get(town.id) ?? []).filter((e) => !e.over).map((e) => {
    const gate = network.cities.get(e.to)?.name ?? e.to;
    return `${e.miles} miles from ${gate} by ${network.railroads.has(e.railroad.id) ? `the ${e.railroad.short}` : e.railroad.name.replace(/^The /, 'the ')}`;
  });
  const choose = () => onSelect({ kind: 'city', id: town.id });
  return (
    <g className={`city edge-town${selected ? ' selected' : ''}`} role="button" tabIndex={0} aria-label={`${town.name}, off the map`}
      onClick={(e) => { e.stopPropagation(); choose(); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }}>
      <title>{`${town.name}, off the map. ${lines.length ? `${lines.join('. ')}.` : 'No line reaches it yet.'}`}</title>
      <circle cx={x} cy={y} r={12} fill="transparent" />
      <path d={`M${tip[0]} ${tip[1]}L${l[0]} ${l[1]}L${r[0]} ${r[1]}Z`} fill={selected ? 'var(--accent)' : 'var(--ink)'} stroke="var(--land)" strokeWidth="1" strokeLinejoin="round" />
      {names && <text x={x + label.dx * Math.min(1, ink * 1.4) + shift[0]} y={y + label.dy * Math.min(1, ink * 1.4) + shift[1]} textAnchor={label.anchor} className="city-label edge">{town.name}</text>}
    </g>
  );
}

/** The frame out at sea with London in it, at a larger scale: its river and its name. A click on it opens London. */
const LondonFrame = memo(function LondonFrame({ names, picking, onSelect }: { names: boolean; picking: boolean; onSelect: (s: Selection) => void }) {
  const [x0, y1] = project(LONDON_FRAME.west, LONDON_FRAME.south);
  const [x1, y0] = project(LONDON_FRAME.east, LONDON_FRAME.north);
  const river = THAMES.map((p) => project(...inFrame(p))).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return (
    <g className="london-frame" onClick={(e) => { e.stopPropagation(); if (!picking) onSelect({ kind: 'city', id: 'london' }); }}>
      <clipPath id="london-clip"><rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} /></clipPath>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="var(--land)" stroke="var(--ink)" strokeWidth="1.6" />
      <rect x={x0 + 3} y={y0 + 3} width={x1 - x0 - 6} height={y1 - y0 - 6} fill="none" stroke="var(--ink)" strokeWidth="0.6" opacity="0.6" />
      <path d={river} fill="none" stroke="var(--shore)" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" opacity="0.45" clipPath="url(#london-clip)" />
      {names && <text x={x0 + 10} y={y0 + 17} className="london-title">London</text>}
    </g>
  );
});

const STOP_LABEL = {
  right: { dx: 6, dy: 3, anchor: 'start' }, left: { dx: -6, dy: 3, anchor: 'end' },
  above: { dx: 0, dy: -7, anchor: 'middle' }, below: { dx: 0, dy: 13, anchor: 'middle' },
} as const;

/** A stop in the London frame: a ring with its name. */
function LondonStopMark({ stop, selected, names, ink, onSelect }: { stop: City; selected: boolean; names: boolean; ink: number; onSelect: (s: Selection) => void }) {
  const [x, y] = project(stop.lon, stop.lat);
  const k = Math.min(1, ink * 1.4);
  const at = STOP_LABEL[londonStop(stop.id)?.label ?? 'right'];
  const choose = () => onSelect({ kind: 'city', id: stop.id });
  return (
    <g className={`city london-stop${selected ? ' selected' : ''}`} role="button" tabIndex={0} aria-label={`${stop.name}, London`}
      transform={k < 1 ? `translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})` : undefined}
      onClick={(e) => { e.stopPropagation(); choose(); }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }}>
      <circle cx={x} cy={y} r={13} fill="transparent" />
      <circle cx={x} cy={y} r={3.4} fill={selected ? 'var(--accent)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth="1.4" />
      {names && <text x={x + at.dx} y={y + at.dy} textAnchor={at.anchor} className="city-label stop">{stop.name}</text>}
    </g>
  );
}

/** The constantly ticking desk, unlike other map previews, supplies a
 * stable event handler and can skip renders with unchanged visual inputs. */
export const DeskRailMap = memo(RailMap, sameMapPresentation);

/** How far along a second track or steel relaying is, from 0 to 1. */
export function upgradeDone(p: { spent: number; cost: number; miles: number; spec?: BuildSpec; stalled?: boolean }, _midMonth?: boolean): number {
  if (p.cost <= 0) return 1;
  return Math.min(1, Math.max(0, p.spent / p.cost));
}

/** Rails going down along a road's own line, as a steel blue for steel and the paper for a second track. */
const WORKS_INK = { double: 'var(--paper)', steel: '#7d93a6' } as const;

/**
 * Work on a line already open: the stretch still to do is striped in
 * alternating dashes of the road's colour and the work's, and the stretch
 * finished is drawn as the line will look when the work is done.
 */
function TrackWorks({ d, kind, done, color, selected, broad, ink }: { d: string; kind: 'double' | 'steel'; done: number; color: string; selected: boolean; broad: boolean; ink: number }) {
  const width = broad ? (selected ? 7.5 : 6) : kind === 'double' ? (selected ? 5 : 4) : (selected ? 5 : 3);
  const label = kind === 'double' ? 'Laying a second track' : 'Relaying with steel';
  return (
    <g className={`track-works works-${kind}`} pointerEvents="none">
      <title>{`${label}, ${Math.round(done * 100)}% done`}</title>
      <path d={d} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={width * ink} strokeLinecap="round" />
      <path d={d} fill="none" strokeLinejoin="round" stroke={WORKS_INK[kind]} strokeWidth={(width - (kind === 'double' ? 2 : 1)) * ink} strokeLinecap="butt" strokeDasharray={trackDash(ink, 5, 5)} />
      {done > 0 && (kind === 'double' ? (
        <>
          <path d={d} pathLength={1} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={width * ink} strokeLinecap="butt" strokeDasharray={`${done} 2`} />
          {broad && <path d={d} pathLength={1} fill="none" strokeLinejoin="round" stroke="var(--land)" strokeWidth={(selected ? 2.5 : 2) * ink} strokeLinecap="butt" strokeDasharray={`${done} 2`} />}
        </>
      ) : (
        <>
          <path d={d} pathLength={1} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={width * ink} strokeLinecap="butt" strokeDasharray={`${done} 2`} />
          <path d={d} pathLength={1} fill="none" strokeLinejoin="round" stroke={WORKS_INK.steel} strokeWidth={ink} strokeLinecap="butt" strokeDasharray={`${done} 2`} />
          {broad && <path d={d} pathLength={1} fill="none" strokeLinejoin="round" stroke="var(--land)" strokeWidth={(selected ? 2.5 : 2) * ink} strokeLinecap="butt" strokeDasharray={`${done} 2`} />}
        </>
      ))}
    </g>
  );
}

/** The cities picked for a new line or a work, and a dashed line through them in order. */
function PickMarks({ network, from, to, via, ink, start }: { network: Network; from: string; to: string; via: string[]; ink: number; start?: [number, number] }) {
  const pts = [...(start ? [project(start[0], start[1])] : []), ...[from, ...via, to].filter(Boolean).map((id) => network.cities.get(id)).filter((c) => !!c).map((c) => project(c!.lon, c!.lat))];
  if (pts.length === 0) return null;
  const [ax, ay] = pts[0]!;
  return (
    <g className="pick-marks" pointerEvents="none">
      {pts.length > 1 && <polyline points={pts.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={3 * ink} strokeDasharray={`${7 * ink} ${5 * ink}`} />}
      <circle cx={ax} cy={ay} r={11 * ink} fill="none" stroke="var(--accent)" strokeWidth={2.5 * ink} />
      {pts.slice(1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={(i === pts.length - 2 ? 11 : 8) * ink} fill="none" stroke="var(--accent)" strokeWidth={2.5 * ink} strokeDasharray={`${4 * ink} ${3 * ink}`} />)}
    </g>
  );
}

function routeKeysHas(keys: Set<string>, railroad: string) {
  for (const k of keys) if (k.startsWith(`${railroad}|`)) return true;
  return false;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);

interface SmallPlace { name: string; x: number; y: number; tier: 1 | 2 }

const placeKey = (p: SmallPlace) => `${p.name}${p.x}`;

/** The ink names and marks are drawn at, at a zoom: full size zoomed out, shrinking in map units from zoom 1.6 so they keep their size on screen. */
export function labelInk(zoom: number): number {
  return labelInkStep(zoom < 1 ? 1 / zoom : Math.min(1, 1.6 / zoom));
}

/** The ink names and marks are drawn at: the top of the zoom step the map is in. */
export function labelInkStep(ink: number): number {
  return Math.min(MAP_SCALE.value, Math.ceil(ink * 20 - 1e-9) / 20);
}

/** A town's dot radius on the map, as it is drawn. */
function townDot(c: City, grown?: Record<string, number>): { r: number; town: boolean } {
  const people = c.population * (grown?.[c.id] ?? 1);
  const town = placeKind({ population: people }) === 'town';
  return { r: town ? 2.4 : 2.8 + Math.sqrt(people) / 170, town };
}

/** Every name and mark the map draws, and the text they must keep off, at the given zoom. */
export function mapLabelInput(network: Network, { ink, zoom, grown, resources = true }: { ink: number; zoom: number; grown?: Record<string, number>; resources?: boolean }): LabelInput {
  const scale = tradeScale(network.scenario.cities);
  const towns: MapTown[] = [];
  const fixed: FixedText[] = [];
  for (const c of network.scenario.cities) {
    if (c.inset) continue;
    const [x, y] = project(c.lon, c.lat);
    if (c.edge) {
      const [vx, vy] = SIDE_VECTOR[edgeSide(network.scenario.cities, c)];
      const at = LABELS[c.id] ?? edgeLabel(vx, vy);
      const k = Math.min(1, ink * 1.4);
      fixed.push({ key: `edge:${c.id}`, text: c.name, style: 'edge', x: x + at.dx * k, y: y + at.dy * k, anchor: at.anchor, movable: true });
      continue;
    }
    const { r, town } = townDot(c, grown);
    towns.push({ id: c.id, name: c.name, x, y, r, style: c.population > 100_000 ? 'big' : town ? 'town' : 'city',
      marks: resources ? marksOf(c, scale).length : 0, prefer: LABELS[c.id], people: c.population * (grown?.[c.id] ?? 1) });
  }
  for (const [name, [first, ...rest]] of riverTextSpots()) {
    fixed.push({ key: `river:${name}`, text: name, style: 'river', x: first!.x, y: first!.y, anchor: 'middle', rotate: first!.rotate, movable: true, spots: rest });
  }
  for (const [i, w] of [...SEAS, ...LAKES].entries()) {
    if (!w.label) continue;
    const [x, y] = project(...w.label);
    fixed.push({ key: `water:${i}`, text: w.name, style: 'water', x, y, anchor: 'middle', movable: true });
  }
  for (const [i, mt] of MOUNTAINS.entries()) {
    if (!mt.label) continue;
    const [x, y] = project(...mt.label);
    fixed.push({ key: `hills:${i}`, text: mt.name, style: 'terrain', x, y, anchor: 'middle', rotate: mt.rotate ?? -28, movable: true });
  }
  for (const [i, t] of TERRAIN_LABELS.entries()) {
    const [x, y] = project(...t.at);
    fixed.push({ key: `land:${i}`, text: t.name, style: 'terrain', x, y, anchor: t.anchor === 'middle' ? 'middle' : 'start', movable: true });
  }
  const places = smallPlaces(network).filter((p) => zoom >= (p.tier === 1 ? 1.35 : 2.4)).map((p) => ({ ...p, key: placeKey(p) }));
  for (const [i, st] of STATE_NAMES.entries()) {
    const [x, y] = project(...st.at);
    fixed.push({ key: `state:${i}`, text: st.name, style: 'state', x, y, anchor: 'middle', movable: true });
  }
  const tracks = drawnLines(network).map((l) => [...l.d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m): [number, number] => [Number(m[1]), Number(m[2])]));
  // Names keep off a road's boats on the lakes as off its track.
  for (const b of network.beyond ?? []) {
    if (!isBoats(b)) continue;
    const ends = [b.segments[0]!.from, b.segments[0]!.to].map((id) => network.cities.get(id));
    if (ends[0] && ends[1]) tracks.push(ends.map((c) => project(c!.lon, c!.lat)) as [number, number][]);
  }
  return { towns, places, fixed, ink, tracks };
}

/** Where the map puts every name and mark, at the given zoom. */
export function mapLabels(network: Network, opts: { ink: number; zoom: number; grown?: Record<string, number>; resources?: boolean }): LabelLayout {
  return layoutLabels(mapLabelInput(network, opts));
}

/** An edge town's name spot when LABELS has none: on the map side of its arrow. */
function edgeLabel(vx: number, vy: number): { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' } {
  return vx > 0.5 ? { dx: -10, dy: 4, anchor: 'end' } : vx < -0.5 ? { dx: 10, dy: 4, anchor: 'start' } : vy < 0 ? { dx: 0, dy: 16, anchor: 'middle' } : { dx: 0, dy: -10, anchor: 'middle' };
}

/** Towns and villages that are not stations, kept clear of the stations themselves. */
function smallPlaces(network: Network): SmallPlace[] {
  const stations = [...network.cities.values()].map((c) => project(c.lon, c.lat));
  const all = [...PLACES.map((p) => ({ ...p, tier: 1 as const })), ...VILLAGES.map((p) => ({ ...p, tier: 2 as const }))];
  const out: SmallPlace[] = [];
  for (const p of all) {
    const [x, y] = project(...p.at);
    if (stations.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 10)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 4)) continue;
    out.push({ name: p.name, x, y, tier: p.tier });
  }
  return out;
}

/** The villages a line stops at, put into its course where each adds the least track, so the map shows the stops the game counts. */
function withStops(course: Point[], stops: readonly string[] | undefined, ends: [[number, number], [number, number]]): { pts: Point[]; stops: Point[] } {
  const [ax, ay] = course[0]!;
  const [bx, by] = course.at(-1)!;
  const along = ([x, y]: Point) => (x - ax) * (bx - ax) + (y - ay) * (by - ay);
  const at = (stops ?? []).flatMap((name) => {
    const town = townByName(name, ends);
    if (!town) return [];
    const p = project(town.at[0], town.at[1]);
    // A village drawn on top of a station needs no bend of its own.
    return Math.hypot(p[0] - ax, p[1] - ay) < 3 || Math.hypot(p[0] - bx, p[1] - by) < 3 ? [] : [p];
  }).sort((p, q) => along(p) - along(q));
  const pts = [...course];
  const d = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (const p of at) {
    // A stop the route already bends through, by its own via point, is kept where it is.
    const on = pts.findIndex((q, i) => i > 0 && i < pts.length - 1 && d(p, q) < 1);
    if (on > 0) {
      pts[on] = p;
      continue;
    }
    let best = 1;
    let added = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const extra = d(pts[i - 1]!, p) + d(p, pts[i]!) - d(pts[i - 1]!, pts[i]!);
      if (extra < added) {
        added = extra;
        best = i;
      }
    }
    pts.splice(best, 0, p);
  }
  return { pts, stops: at };
}

/** A curve through the points, Catmull-Rom style, so track bends instead of zigzagging. */
export function smoothPath(raw: [number, number][], shores: Shore[] = [], maxTurn = MAX_TURN): string {
  return railPath(smoothPoints(raw, shores, maxTurn));
}

/** Smooths a course. Points that keep() holds, a line's stops, are never dropped and the curve keeps to them. */
function smoothPoints(raw: Point[], shores: Shore[], maxTurn: number, keep: (p: Point) => boolean = () => false, beyond: [Point?, Point?] = []): Point[] {
  // Drop any point the line would have to double back or kink to reach:
  // a railroad bends gently, so a town well off the run of the line is passed by.
  const pts = [...raw];
  for (let changed = true; changed && pts.length > 2; ) {
    changed = false;
    let worst = -1;
    let worstTurn = maxTurn;
    for (let i = 1; i < pts.length - 1; i++) {
      if (keep(pts[i]!)) continue;
      const t = turnAt(pts[i - 1]!, pts[i]!, pts[i + 1]!);
      if (t > worstTurn) {
        worstTurn = t;
        worst = i;
      }
    }
    if (worst > 0) {
      pts.splice(worst, 1);
      changed = true;
    }
  }
  // Draw what's left as one smooth curve through its stations, stops and route points,
  // bending round any lake or bay the curve would otherwise cross.
  return curveRail(pts, shores, keep, beyond);
}

/** Holds a line's stops, moved over to its lane, against being smoothed away. */
function keeper(stops: Point[], offset: Point = [0, 0]): (p: Point) => boolean {
  const at = stops.map(([x, y]) => [x + offset[0], y + offset[1]] as Point);
  return (p) => at.some(([x, y]) => Math.abs(p[0] - x) < 0.01 && Math.abs(p[1] - y) < 0.01);
}

function railPath(line: Point[]): string {
  return line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
}

/** The sharpest turn a line may make at a town on the way, in radians. */
const MAX_TURN = 0.75;
/** The sharpest turn kept at a point a road's route names: its valleys and summits, not towns on the way. */
const VIA_TURN = 1.4;

/** How far the direction changes at b, going from a through b to c. */
function turnAt(a: [number, number], b: [number, number], c: [number, number]): number {
  const d1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const d2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
  let d = Math.abs(d2 - d1);
  if (d > Math.PI) d = 2 * Math.PI - d;
  return d;
}

/** The shores of the map's lakes and seas, in map pixels. A sea drawn round its islands has water outside each of them. */
export function shoreLines(): Shore[] {
  // These are the same projected, weathered outlines drawn by the map.
  return WATER.shapes.map(w => ({ ring: w.ring, holes: w.holes, waterInside: true }));
}

type PairLine = { railroad: string; baron?: string; gauge: string; double: boolean; from: string; to: string; via?: [number, number][]; stops?: string[]; junction?: Segment['junction'] };

/** Track between cities, through the villages each line stops at, with lines that share a corridor drawn side by side. */
function layoutSegments(network: Network): DrawnSegment[] {
  const byPair = new Map<string, PairLine[]>();
  for (const r of network.scenario.railroads) {
    for (const s of r.segments) {
      // A line to a place the map no longer has cannot be drawn, and must not stop the rest of the map.
      if (!network.cities.has(s.from) || !network.cities.has(s.to)) continue;
      const k = pairKey(s.from, s.to);
      const list = byPair.get(k) ?? [];
      list.push({ railroad: r.id, baron: r.baron, gauge: r.gauge, double: !!s.double, from: s.from, to: s.to, via: s.via, stops: s.stops, junction: s.junction });
      byPair.set(k, list);
    }
  }
  const out: DrawnSegment[] = [];
  const shores = shoreLines();
  // Each line's drawn course, so a spur can leave it where it is drawn.
  const drawn = new Map<string, [number, number][]>();
  const hubTracks: HubTrack[] = [];
  const spurs: { railroad: string; baron?: string; gauge: string; double: boolean; k: string; to: string; via?: [number, number][]; stops?: string[]; junction: NonNullable<Segment['junction']> }[] = [];
  const corridors: Corridor[] = [];
  for (const [k, list] of byPair) {
    const [a, b] = k.split('~').map((id) => network.cities.get(id)!) as [City, City];
    const roads = list.filter(s => !s.junction).map(s => s.railroad);
    if (roads.length) corridors.push({ id: k, a: a.id, b: b.id,
      aAt: project(a.lon, a.lat), bAt: project(b.lon, b.lat), roads, locked: !!(a.inset || b.inset) });
  }
  const lanes = layoutCorridorLanes(corridors, id => {
    const city = network.cities.get(id)!;
    return !city.edge && !city.inset;
  }, (_id, center, proposed) => {
    // A new common endpoint should not move a dry station's track into water.
    if (!inWater(center, WATER.shapes) && inWater(proposed, WATER.shapes)) {
      let dry = center, wet = proposed;
      for (let i = 0; i < 12; i++) {
        const mid: Point = [(dry[0] + wet[0]) / 2, (dry[1] + wet[1]) / 2];
        if (inWater(mid, WATER.shapes)) wet = mid;
        else dry = mid;
      }
      return dry;
    }
    return proposed;
  });
  const courses: { s: PairLine; k: string; pts: Point[]; inset: boolean; beyond: boolean; locked: boolean; keep: (p: Point) => boolean; turn: number }[] = [];
  for (const [k, list] of byPair) {
    list.forEach(s => {
      if (s.junction) {
        spurs.push({ ...s, k, junction: s.junction });
        return;
      }
      const start = network.cities.get(s.from)!;
      const end = network.cities.get(s.to)!;
      const [sx, sy] = project(start.lon, start.lat);
      const [ex, ey] = project(end.lon, end.lat);
      // Track beyond the map runs straight to its edge town, through no town on the way.
      const inset = !!start.inset;
      const beyond = !inset && !!(start.edge || end.edge);
      // The line bends by its route's own points and through the villages it stops at, and nowhere else.
      const course: Point[] = [[sx, sy], ...(s.via ?? []).map(([lon, lat]) => project(lon, lat)), [ex, ey]];
      const { pts: raw, stops } = beyond || inset ? { pts: course, stops: [] } : withStops(course, s.stops, [[start.lon, start.lat], [end.lon, end.lat]]);
      const lane = lanes.get(k)!.get(s.railroad)!;
      const pts = offsetCorridorPath(raw, lane, s.from === k.split('~')[0]);
      courses.push({ s, k, pts, inset, beyond, locked: !!(start.inset || end.inset), keep: keeper(stops, lane.offset), turn: raw.length > 2 ? VIA_TURN : MAX_TURN });
    });
  }
  // Where a road runs on through a station, its two lines leave it heading the same way,
  // so the track curves through the town instead of meeting at an angle.
  const ends = new Map<string, { pts: Point[]; at: 'from' | 'to' }[]>();
  for (const c of courses) {
    if (c.inset || c.beyond) continue;
    for (const at of ['from', 'to'] as const) {
      const key = `${c.s.railroad}|${c.s[at]}`;
      ends.set(key, [...(ends.get(key) ?? []), { pts: c.pts, at }]);
    }
  }
  const onward = (c: (typeof courses)[number], at: 'from' | 'to'): Point | undefined => {
    const meet = ends.get(`${c.s.railroad}|${c.s[at]}`);
    if (!meet || meet.length !== 2) return undefined;
    const other = meet.find((m) => m.pts !== c.pts);
    if (!other || other.pts.length < 2) return undefined;
    const here = at === 'from' ? c.pts[0]! : c.pts.at(-1)!;
    const there = other.at === 'from' ? other.pts[0]! : other.pts.at(-1)!;
    // Lanes that part at the station, or a sharp reversal, keep their own heading.
    if (Math.hypot(here[0] - there[0], here[1] - there[1]) > 0.5) return undefined;
    const next = other.at === 'from' ? other.pts[1]! : other.pts.at(-2)!;
    const own = at === 'from' ? c.pts[1]! : c.pts.at(-2)!;
    if (turnAt(own, here, next) > 1.6) return undefined;
    return next;
  };
  for (const c of courses) {
    const { s, k } = c;
    const line = smoothPoints(c.pts, c.inset ? [] : shores, c.turn, c.keep, [onward(c, 'from'), onward(c, 'to')]);
    hubTracks.push({ key: `${s.railroad}|${k}`, from: s.from, to: s.to, points: line, locked: c.locked });
    out.push({
      key: `${s.railroad}|${k}`, railroad: s.railroad, baron: s.baron, gauge: s.gauge, double: s.double,
      // A route laid down by way of its real towns keeps to them, round a valley's bends as well.
      d: railPath(line),
      ...(c.beyond ? { beyond: c.beyond } : {}),
    });
  }
  // Draw the hub throat after the ordinary corridor and shore geometry is known.
  const hubLines = layoutHubApproaches(hubTracks, id => {
    const city = network.cities.get(id)!;
    return city.edge || city.inset ? undefined : project(city.lon, city.lat);
  }, point => inWater(point, WATER.shapes), points => avoidWater(points, shores));
  const lockedTracks = new Set(hubTracks.filter(t => t.locked).map(t => t.key));
  for (const segment of out) {
    const adjusted = hubLines.get(segment.key)!;
    const line = lockedTracks.has(segment.key) ? adjusted : avoidWater(adjusted, shores);
    drawn.set(segment.key, line);
    segment.d = railPath(line);
  }
  // A spur leaves the line it branches from at the point of it drawn nearest its junction.
  for (const s of spurs) {
    const [jx, jy] = project(s.junction.at[0], s.junction.at[1]);
    const parent = drawn.get(`${s.railroad}|${pairKey(s.junction.on[0], s.junction.on[1])}`);
    let start: [number, number] = [jx, jy];
    if (parent) {
      let best = Infinity;
      for (let i = 1; i < parent.length; i++) {
        const [px, py] = parent[i - 1]!;
        const [qx, qy] = parent[i]!;
        const dx = qx - px, dy = qy - py;
        const f = Math.min(1, Math.max(0, ((jx - px) * dx + (jy - py) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(px + f * dx - jx, py + f * dy - jy);
        if (d < best) { best = d; start = [px + f * dx, py + f * dy]; }
      }
    }
    const end = network.cities.get(s.to)!;
    const [ex, ey] = project(end.lon, end.lat);
    const course: Point[] = [start, ...(s.via ?? []).map(([lon, lat]) => project(lon, lat)), [ex, ey]];
    const { pts, stops } = withStops(course, s.stops, [s.junction.at, [end.lon, end.lat]]);
    const line = smoothPoints(pts, shores, pts.length > 2 ? VIA_TURN : MAX_TURN, keeper(stops));
    drawn.set(`${s.railroad}|${s.k}`, line);
    out.push({ key: `${s.railroad}|${s.k}`, railroad: s.railroad, baron: s.baron, gauge: s.gauge, double: s.double, d: railPath(line) });
  }
  return out;
}

/** The lines as drawn, worked out once for a network and shared with the plates of the Statistician's Office. */
const laidOut = new WeakMap<Network, { stage: number; lines: DrawnSegment[] }>();
export function drawnLines(network: Network): DrawnSegment[] {
  enterScenario(network.scenario.id);
  const stage = stageOf();
  let cached = laidOut.get(network);
  if (!cached || cached.stage !== stage) {
    cached = { stage, lines: layoutSegments(network) };
    laidOut.set(network, cached);
  }
  return cached.lines;
}
export const lineKey = (railroad: string, a: string, b: string): string => `${railroad}|${pairKey(a, b)}`;

/** The country without its color: the shores, the rivers and the borders of the scenario in hand, as paths in the map's own units. */
export const bareCountry = () => ({
  water: WATER.water.map((w) => w.d), rivers: WATER.rivers.filter((r) => !r.canal).map((r) => r.d), borders: STATE_LINES.map((l) => path(l, false)),
});

/** Graticule ticks along the frame, every degree, labelled every second one. */
const graticule = () => {
  const out: { key: string; x1: number; y1: number; x2: number; y2: number; label?: string; lx: number; ly: number }[] = [];
  for (let lon = Math.ceil(BOUNDS.west); lon <= BOUNDS.east; lon++) {
    const [x] = project(lon, BOUNDS.north);
    const label = lon % 2 === 0 ? (lon < 0 ? `${-lon}°` : lon > 0 ? `${lon}° E` : '0°') : undefined;
    out.push({ key: `n${lon}`, x1: x, y1: 1.5, x2: x, y2: 7, label, lx: x, ly: 18 });
    out.push({ key: `s${lon}`, x1: x, y1: HEIGHT - 7, x2: x, y2: HEIGHT - 1.5, lx: x, ly: 0 });
  }
  for (let lat = Math.ceil(BOUNDS.south); lat <= BOUNDS.north; lat++) {
    const [, y] = project(BOUNDS.west, lat);
    const label = `${lat}°`;
    out.push({ key: `w${lat}`, x1: 1.5, y1: y, x2: 7, y2: y, label, lx: 20, ly: y + 3 });
    out.push({ key: `e${lat}`, x1: WIDTH - 7, y1: y, x2: WIDTH - 1.5, y2: y, lx: 0, ly: 0 });
  }
  return out;
};
let ticks = graticule();

onEra(() => {
  setProjection();
  OUTLINES = outlines();
  WATER = water();
  RIVER_TEXT = null;
  ICONS = null;
  FULL = { x: 0, y: 0, w: WIDTH, h: HEIGHT };
  ticks = graticule();
});

/**
 * The paper under the print: broad stains and foxing over the sheet, the grain
 * of the paper, and edges a shade darker with age. Thin enough that every line
 * and name on the map reads as before.
 */
function PaperTexture() {
  const { stains, grain } = paper();
  return (
    <g className="paper" pointerEvents="none">
      {stains && <image href={stains} width={WIDTH} height={HEIGHT} preserveAspectRatio="none" opacity="0.17" />}
      {grain && <rect width={WIDTH} height={HEIGHT} fill="url(#paper-grain)" opacity="0.1" />}
      <rect width={WIDTH} height={HEIGHT} fill="url(#paper-age)" />
    </g>
  );
}
