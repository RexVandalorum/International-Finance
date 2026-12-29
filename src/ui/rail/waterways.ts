// Display-space railroad routing against the same polygon boundaries as the atlas.
// Narrow crossings and disconnected islands can still stand for a bridge/ferry.
type P = [number, number];
export interface Shore { ring: P[]; waterInside: boolean; holes?: P[][] }
const NARROW = 6;
const DETOUR_LIMIT = 4;
const GRID = 3;
const EPS = .00001;
const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const round = (p: P): P => [Number(p[0].toFixed(1)), Number(p[1].toFixed(1))];

type Box = [number, number, number, number];
const boxes = new WeakMap<P[], Box>();
function bounds(ring: P[]): Box {
  let b = boxes.get(ring);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of ring) {
      b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y);
    }
    boxes.set(ring, b);
  }
  return b;
}
function intersects(a: P, b: P, box: Box) {
  return Math.max(a[0], b[0]) >= box[0] && Math.min(a[0], b[0]) <= box[2] &&
    Math.max(a[1], b[1]) >= box[1] && Math.min(a[1], b[1]) <= box[3];
}
// The weathered coast contains many vertices. Index its edges by map-space
// horizontal strips, so a local track or grid step does not scan an entire sea.
const STRIP = 16;
const strips = new WeakMap<P[], Map<number, number[]>>();
function edgeStrips(ring: P[]): Map<number, number[]> {
  let index = strips.get(ring);
  if (index) return index;
  index = new Map();
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]!, b = ring[(i + 1) % ring.length]!;
    for (let y = Math.floor(Math.min(a[1], b[1]) / STRIP); y <= Math.floor(Math.max(a[1], b[1]) / STRIP); y++) {
      const list = index.get(y) ?? [];
      list.push(i); index.set(y, list);
    }
  }
  strips.set(ring, index);
  return index;
}
function* edgesBetween(a: P, b: P, ring: P[]): Iterable<number> {
  const index = edgeStrips(ring);
  const low = Math.floor(Math.min(a[1], b[1]) / STRIP), high = Math.floor(Math.max(a[1], b[1]) / STRIP);
  if (low === high) { yield* index.get(low) ?? []; return; }
  const seen = new Set<number>();
  for (let y = low; y <= high; y++) for (const i of index.get(y) ?? []) {
    if (!seen.has(i)) { seen.add(i); yield i; }
  }
}
function inside(p: P, ring: P[]): boolean {
  if (!intersects(p, p, bounds(ring))) return false;
  let c = false;
  for (const i of edgeStrips(ring).get(Math.floor(p[1] / STRIP)) ?? []) {
    const [xi, yi] = ring[i]!, [xj, yj] = ring[(i + 1) % ring.length]!;
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const wet = (p: P, s: Shore) => inside(p, s.ring) === s.waterInside && !(s.holes ?? []).some(h => inside(p, h));
export const waterAt = (p: P, shores: Shore[]) => shores.some(s => wet(p, s));

interface Cut { t: number; ring?: P[] }
interface Run { start: Cut; end: Cut }
/** Exact boundary crossings, including holes. The midpoint of each open interval
 * determines whether it is water, so vertex tangencies do not create false runs. */
function runs(a: P, b: P, s: Shore): Run[] {
  if (s.waterInside && !intersects(a, b, bounds(s.ring))) return [];
  const cuts: Cut[] = [{ t: 0 }, { t: 1 }];
  const rx = b[0] - a[0], ry = b[1] - a[1];
  for (const ring of [s.ring, ...(s.holes ?? [])]) {
    if (!intersects(a, b, bounds(ring))) continue;
    for (const i of edgesBetween(a, b, ring)) {
      const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
      const sx = q[0] - p[0], sy = q[1] - p[1];
      const den = rx * sy - ry * sx;
      if (Math.abs(den) < EPS) continue;
      const t = ((p[0] - a[0]) * sy - (p[1] - a[1]) * sx) / den;
      const u = ((p[0] - a[0]) * ry - (p[1] - a[1]) * rx) / den;
      if (u < -EPS || u > 1 + EPS || t < -EPS || t > 1 + EPS) continue;
      if (t <= EPS) cuts[0]!.ring = ring;
      else if (t >= 1 - EPS) cuts[1]!.ring = ring;
      else cuts.push({ t, ring });
    }
  }
  cuts.sort((x, y) => x.t - y.t);
  const out: Run[] = [];
  for (let i = 1; i < cuts.length; i++) {
    const start = cuts[i - 1]!, end = cuts[i]!;
    if (end.t - start.t < EPS || !wet(lerp(a, b, (start.t + end.t) / 2), s)) continue;
    const prev = out.at(-1);
    if (prev && start.t - prev.end.t < EPS) prev.end = end;
    else out.push({ start, end });
  }
  return out;
}

/** Length of the longest uninterrupted wet portion of a displayed polyline.
 * Runs continue across vertices, so tiny smoothing segments cannot hide a crossing. */
export function longestWaterRun(points: readonly P[], shores: Shore[]): number {
  let max = 0, carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!, size = dist(a, b);
    if (size < EPS) continue;
    const intervals = shores.flatMap(s => runs(a, b, s)).sort((a, b) => a.start.t - b.start.t);
    const merged: { start: number; end: number }[] = [];
    for (const { start, end } of intervals) {
      const last = merged.at(-1);
      if (last && start.t <= last.end + EPS) last.end = Math.max(last.end, end.t);
      else merged.push({ start: start.t, end: end.t });
    }
    let next = 0;
    for (const run of merged) {
      const length = size * (run.end - run.start) + (run.start < EPS ? carry : 0);
      max = Math.max(max, length);
      if (run.end > 1 - EPS) next = length;
    }
    carry = next;
  }
  return max;
}
function dry(a: P, b: P, shores: Shore[]) {
  return longestWaterRun([a, b], shores) < .025 && longestWaterRun([round(a), round(b)], shores) < .025;
}

interface Node { key: string; p: P; cost: number; priority: number; parent?: Node }
class Heap {
  private items: Node[] = [];
  push(n: Node) {
    let i = this.items.push(n) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.items[parent]!.priority <= n.priority) break;
      this.items[i] = this.items[parent]!; i = parent;
    }
    this.items[i] = n;
  }
  pop(): Node | undefined {
    const first = this.items[0], last = this.items.pop();
    if (!first || !last || !this.items.length) return first;
    let i = 0;
    while (i * 2 + 1 < this.items.length) {
      let child = i * 2 + 1;
      if (child + 1 < this.items.length && this.items[child + 1]!.priority < this.items[child]!.priority) child++;
      if (this.items[child]!.priority >= last.priority) break;
      this.items[i] = this.items[child]!; i = child;
    }
    this.items[i] = last;
    return first;
  }
}
const gridKey = (x: number, y: number) => x + ',' + y;
const caches = new WeakMap<Shore[], Map<string, boolean>>();
function gridDry(x: number, y: number, shores: Shore[]) {
  let cache = caches.get(shores);
  if (!cache) caches.set(shores, cache = new Map());
  const key = gridKey(x, y);
  let value = cache.get(key);
  if (value === undefined) {
    value = !waterAt([x * GRID, y * GRID], shores);
    cache.set(key, value);
  }
  return value;
}
function nearby(p: P, shores: Shore[]): P[] {
  const x = Math.round(p[0] / GRID), y = Math.round(p[1] / GRID);
  const points: P[] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const q: P = [(x + i) * GRID, (y + j) * GRID];
    if (gridDry(x + i, y + j, shores) && dry(p, q, shores)) points.push(q);
  }
  return points;
}

/** A bounded, deterministic land search. Exact shoreline checks on every link
 * prohibit diagonal corner-cutting; a shortest-looking dry shortcut then
 * removes the grid's staircase. Long or disconnected ferry-like links are
 * deliberately left alone instead of inventing a continental detour. */
function detour(a: P, b: P, shores: Shore[]): P[] | undefined {
  const direct = dist(a, b), limit = direct * DETOUR_LIMIT;
  const starts = nearby(a, shores), goals = nearby(b, shores);
  if (!starts.length || !goals.length) return;
  const goalCosts = new Map(goals.map(p => [gridKey(p[0] / GRID, p[1] / GRID), dist(p, b)]));
  const heap = new Heap(), best = new Map<string, number>();
  const enqueue = (p: P, cost: number, parent?: Node) => {
    const key = gridKey(p[0] / GRID, p[1] / GRID), priority = cost + dist(p, b);
    if (priority > limit || cost >= (best.get(key) ?? Infinity)) return;
    best.set(key, cost); heap.push({ key, p, cost, priority, parent });
  };
  for (const p of starts) enqueue(p, dist(a, p));
  let winner: Node | undefined;
  for (let n = 0; n < 10000; n++) {
    const current = heap.pop();
    if (!current) break;
    if (current.cost > best.get(current.key)!) continue;
    const goal = goalCosts.get(current.key);
    if (goal !== undefined && current.cost + goal <= limit) { winner = current; break; }
    const x = current.p[0] / GRID, y = current.p[1] / GRID;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      const p: P = [(x + dx) * GRID, (y + dy) * GRID];
      const cost = current.cost + GRID * Math.hypot(dx, dy);
      if (cost + dist(p, b) > limit || cost >= (best.get(gridKey(x + dx, y + dy)) ?? Infinity)) continue;
      if (gridDry(x + dx, y + dy, shores) && dry(current.p, p, shores)) enqueue(p, cost, current);
    }
  }
  if (!winner) return;
  const reversed: P[] = [b];
  for (let n: Node | undefined = winner; n; n = n.parent) reversed.push(n.p);
  reversed.push(a);
  const path = reversed.reverse().filter((p, i, arr) => !i || dist(p, arr[i - 1]!) > EPS);
  const out: P[] = [a];
  for (let i = 0; i < path.length - 1;) {
    let j = path.length - 1;
    // The furthest visible point gives a clean, atlas-like curve rather than
    // tracing every tiny irregularity of the painted coastline.
    while (j > i + 1 && !dry(path[i]!, path[j]!, shores)) j--;
    out.push(path[j]!); i = j;
  }
  return out;
}

/** Only reroute broad same-boundary crossings. A crossing between different
 * islands/boundaries retains the original route (possible ferry). */
function routeLeg(a: P, b: P, shores: Shore[]): P[] | undefined {
  const size = dist(a, b);
  if (size < NARROW) return;
  const wide = shores.flatMap(s => runs(a, b, s)).filter(r => (r.end.t - r.start.t) * size >= NARROW);
  if (!wide.length || wide.some(r => !r.start.ring || r.start.ring !== r.end.ring)) return;
  return detour(a, b, shores);
}

/** Dry point near a wet station endpoint, preserving the marker itself.
 * The short connector is still allowed to reach a port or ferry landing. */
function dryLanding(p: P, shores: Shore[]): P | undefined {
  let best: P | undefined, distance = 12;
  const x = Math.round(p[0] / GRID), y = Math.round(p[1] / GRID);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const q: P = [(x + i) * GRID, (y + j) * GRID], d = dist(p, q);
    if (d < distance && gridDry(x + i, y + j, shores)) { best = q; distance = d; }
  }
  return best;
}

export function avoidWater(pts: P[], shores: Shore[]): P[] {
  if (!shores.length || pts.length < 2) return pts;
  const path = [...pts];
  // If a shared offset endpoint is just offshore, add a nearby landfall
  // without moving the endpoint. Do not add a detour to an existing short tail.
  if (waterAt(path[0]!, shores) && longestWaterRun(path.slice(0, 2), shores) >= NARROW) {
    const landing = dryLanding(path[0]!, shores);
    if (landing) path.splice(1, 0, landing);
  }
  if (waterAt(path.at(-1)!, shores) && longestWaterRun(path.slice(-2), shores) >= NARROW) {
    const landing = dryLanding(path.at(-1)!, shores);
    if (landing) path.splice(path.length - 1, 0, landing);
  }
  const out: P[] = [path[0]!];
  for (let i = 0; i < path.length - 1;) {
    const a = path[i]!;
    let j = i + 1;
    // Collapse only broad runs through offshore guide vertices. This also
    // catches water accidentally introduced by a dense hub approach.
    if (!waterAt(a, shores)) while (j < path.length - 1 && waterAt(path[j]!, shores)) j++;
    const original = path.slice(i, j + 1), b = path[j]!;
    if (longestWaterRun(original, shores) >= NARROW) {
      const replacement = dry(a, b, shores) ? [a, b] : routeLeg(a, b, shores);
      if (replacement) { out.push(...replacement.slice(1)); i = j; continue; }
    }
    out.push(...original.slice(1)); i = j;
  }
  return out;
}

/** Round each corner independently. Never replace a dry corner by a chord
 * which cuts through water, even when the new chord is only a few pixels. */
export function roundRailCorners(points: P[], shores: Shore[], passes = 3, keep: (p: P) => boolean = () => false): P[] {
  let line = points;
  for (let k = 0; k < passes && line.length > 2; k++) {
    const next: P[] = [line[0]!];
    for (let i = 1; i < line.length - 1; i++) {
      const a = lerp(line[i - 1]!, line[i]!, .75), b = lerp(line[i]!, line[i + 1]!, .25);
      // A stop stays on the line: the bend is rounded either side of it.
      if (keep(line[i]!) && (!shores.length || (dry(a, line[i]!, shores) && dry(line[i]!, b, shores)))) next.push(a, line[i]!, b);
      else if (!shores.length || dry(a, b, shores)) next.push(a, b);
      else next.push(line[i]!);
    }
    next.push(line.at(-1)!);
    line = next;
  }
  return line;
}

/** One span of a centripetal Catmull-Rom curve from b to c, with a and d as its neighbours,
 * sampled every few map units. It runs through b and c, never loops, and leaves each point
 * in the direction the line is heading there, so a stop sits on a bend rather than a corner. */
function curveSpan(a: P, b: P, c: P, d: P): P[] {
  const knot = (p: P, q: P) => Math.max(Math.sqrt(dist(p, q)), EPS);
  const t1 = knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d);
  const steps = Math.max(2, Math.min(32, Math.ceil(dist(b, c) / 3)));
  const mix = (p: P, q: P, ta: number, tb: number, t: number): P => lerp(p, q, (t - ta) / (tb - ta));
  const out: P[] = [];
  for (let s = 1; s < steps; s++) {
    const t = t1 + (t2 - t1) * (s / steps);
    const a1 = mix(a, b, 0, t1, t), a2 = mix(b, c, t1, t2, t), a3 = mix(c, d, t2, t3, t);
    const b1 = mix(a1, a2, 0, t2, t), b2 = mix(a2, a3, t1, t3, t);
    out.push(mix(b1, b2, t1, t2, t));
  }
  return out;
}

/** A smooth curve through every point of a line, ends included, with beyond holding the
 * track past each end where the road runs on. A span whose curve would
 * cross water where its straight run does not keeps the shore-safe rounded route instead. */
export function curveRail(points: P[], shores: Shore[], keep: (p: P) => boolean = () => false, beyond: [P?, P?] = []): P[] {
  if (points.length < 3 && !beyond[0] && !beyond[1]) return shores.length ? roundRailCorners(avoidWater(points, shores), shores, 3, keep) : points;
  // An end heads for the track the road runs on to beyond its station, or else straight on.
  const ext = (p: P, q: P): P => [2 * p[0] - q[0], 2 * p[1] - q[1]];
  const pts = [beyond[0] ?? ext(points[0]!, points[1]!), ...points, beyond[1] ?? ext(points.at(-1)!, points.at(-2)!)];
  const out: P[] = [points[0]!];
  for (let i = 1; i < pts.length - 2; i++) {
    const b = pts[i]!, c = pts[i + 1]!;
    const span = [b, ...curveSpan(pts[i - 1]!, b, c, pts[i + 2]!), c];
    if (shores.length && longestWaterRun(span, shores) >= .025) {
      const safe = roundRailCorners(avoidWater([b, c], shores), shores, 3, keep);
      out.push(...safe.slice(1));
    } else out.push(...span.slice(1));
  }
  return out;
}
