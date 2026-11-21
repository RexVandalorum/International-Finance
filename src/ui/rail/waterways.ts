// Track drawn on the map goes round a lake or a bay, not across it: where a
// straight run between two points would cross open water, the line follows
// the shore instead, a little way inland. Everything here is in map pixels.

type P = [number, number];

/** A shoreline. Water lies inside it (a lake, a sea drawn as its coast) or outside it (an island in a sea). */
export interface Shore {
  ring: P[];
  waterInside: boolean;
}

/** How far inland of the drawn shore the line runs, in pixels. */
const INLAND = 4;
/** Water narrower than this is bridged or ferried, not gone round. */
const NARROW = 6;
/** A way round longer than this many times the direct run is not taken: the line is drawn straight. */
const DETOUR_LIMIT = 4;

function inside(p: P, ring: P[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Where a-b crosses the ring: the fraction along a-b, and the edge it crosses (from vertex i to i+1). */
function crossings(a: P, b: P, ring: P[]): { t: number; edge: number }[] {
  const out: { t: number; edge: number }[] = [];
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % ring.length]!;
    const sx = q[0] - p[0];
    const sy = q[1] - p[1];
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((p[0] - a[0]) * sy - (p[1] - a[1]) * sx) / den;
    const u = ((p[0] - a[0]) * ry - (p[1] - a[1]) * rx) / den;
    if (t > 0 && t < 1 && u >= 0 && u < 1) out.push({ t, edge: i });
  }
  return out.sort((x, y) => x.t - y.t);
}

const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const length = (pts: P[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1]!, p) : 0), 0);

/** Twice the signed area: positive when the ring runs clockwise on screen. */
function area(ring: P[]): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[(i + 1) % ring.length]!;
    s += x0 * y1 - x1 * y0;
  }
  return s;
}

/** The ring's vertex i, moved off the water onto the land side by a few pixels. */
function landward(ring: P[], i: number, waterInside: boolean): P {
  const n = ring.length;
  const prev = ring[(i - 1 + n) % n]!;
  const cur = ring[i]!;
  const next = ring[(i + 1) % n]!;
  // Normals of the two edges, pointing to the ring's left on screen; flipped as the ring's winding and the water's side need.
  const sign = (area(ring) > 0 ? 1 : -1) * (waterInside ? 1 : -1);
  const norm = (a: P, b: P): P => {
    const l = dist(a, b) || 1;
    return [((b[1] - a[1]) / l) * sign, (-(b[0] - a[0]) / l) * sign];
  };
  const n1 = norm(prev, cur);
  const n2 = norm(cur, next);
  const nx = n1[0] + n2[0];
  const ny = n1[1] + n2[1];
  const l = Math.hypot(nx, ny) || 1;
  const out: P = [cur[0] + (nx / l) * INLAND, cur[1] + (ny / l) * INLAND];
  // At a sharp point the bisector can land in the water: keep the shore point then.
  return inside(out, ring) === waterInside ? cur : out;
}

/** The way round one stretch of water between an entry and an exit on the same shore, by the shorter side. */
function around(ring: P[], waterInside: boolean, entry: P, entryEdge: number, exit: P, exitEdge: number): P[] {
  const n = ring.length;
  const forward: P[] = [];
  for (let i = (entryEdge + 1) % n, k = 0; k < n; i = (i + 1) % n, k++) {
    forward.push(landward(ring, i, waterInside));
    if (i === exitEdge) break;
  }
  const backward: P[] = [];
  for (let i = entryEdge, k = 0; k < n; i = (i - 1 + n) % n, k++) {
    backward.push(landward(ring, i, waterInside));
    if (i === (exitEdge + 1) % n) break;
  }
  const a = [entry, ...forward, exit];
  const b = [entry, ...backward, exit];
  return (length(a) <= length(b) ? forward : backward);
}

/** One straight run, with the shore points it must pass to stay out of the water. */
function leg(a: P, b: P, shores: Shore[], depth = 0): P[] {
  const direct = dist(a, b);
  if (direct < NARROW || depth > 6) return [];
  for (const { ring, waterInside } of shores) {
    const xs = crossings(a, b, ring);
    if (xs.length < 2) continue;
    // Each pair of crossings bounds a stretch that is either water or land; look at its middle.
    for (let k = 0; k + 1 < xs.length; k++) {
      const x0 = xs[k]!;
      const x1 = xs[k + 1]!;
      const mid = lerp(a, b, (x0.t + x1.t) / 2);
      if (inside(mid, ring) !== waterInside) continue;
      const entry = lerp(a, b, x0.t);
      const exit = lerp(a, b, x1.t);
      if (dist(entry, exit) < NARROW) continue;
      const way = around(ring, waterInside, entry, x0.edge, exit, x1.edge);
      const detour = length([a, ...way, b]);
      if (detour > direct * DETOUR_LIMIT) continue;
      // Go round this stretch, then look again at what lies beyond it.
      const last = way.at(-1) ?? exit;
      return [...way, ...leg(last, b, shores, depth + 1)];
    }
  }
  return [];
}

/** The polyline with the shore points added wherever a run would cross water. */
export function avoidWater(pts: P[], shores: Shore[]): P[] {
  if (!shores.length || pts.length < 2) return pts;
  const out: P[] = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    out.push(...leg(pts[i - 1]!, pts[i]!, shores), pts[i]!);
  }
  return out;
}
