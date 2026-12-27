/** Display-only lanes for ordinary railroad corridors. No network edges are changed. */
export type Point = [number, number];
export interface Corridor {
  id: string;
  a: string;
  b: string;
  aAt: Point;
  bAt: Point;
  roads: readonly string[];
  locked?: boolean;
}
export interface Lane { offset: Point; a: Point; b: Point }

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const scale = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const length = (a: Point) => Math.hypot(...a);
const unit = (a: Point): Point => scale(a, 1 / (length(a) || 1));
const average = (a: Point, b: Point): Point => scale(add(a, b), .5);
const SPACING = 7;
const THROUGH_DOT = -.15;

interface Arm { corridor: Corridor; end: 'a' | 'b'; outward: Point }
function normal(c: Corridor): Point {
  const [x, y] = unit(sub(c.bAt, c.aAt));
  const flip = Math.abs(x) >= Math.abs(y) ? x < 0 : y < 0;
  return scale([-y, x], flip ? -1 : 1);
}

/** Orient shared corridors consistently, then join only unambiguous through
 * tracks. Ambiguous same-road junctions and inset/edge stations are left to hub layout. */
export function layoutCorridorLanes(
  corridors: readonly Corridor[],
  canJoin: (station: string) => boolean = () => true,
  refineAnchor: (station: string, center: Point, proposed: Point) => Point = (_station, _center, proposed) => proposed,
): Map<string, Map<string, Lane>> {
  const ordered = [...corridors].sort((a, b) => compare(a.id, b.id));
  const stations = new Map<string, Arm[]>();
  const normals = new Map<string, Point>();
  const adjacency = new Map<string, { id: string; sign: number; shared: number; straightness: number }[]>();
  for (const c of ordered) {
    const direction = unit(sub(c.bAt, c.aAt));
    normals.set(c.id, normal(c));
    adjacency.set(c.id, []);
    for (const arm of [{ corridor: c, end: 'a' as const, outward: direction },
      { corridor: c, end: 'b' as const, outward: scale(direction, -1) }]) {
      const station = c[arm.end];
      const list = stations.get(station) ?? [];
      list.push(arm);
      stations.set(station, list);
    }
  }
  // A common pair of roads should not swap sides at a diagonal change.
  // Prefer the strongest and straightest continuation, resolving loops from
  // a stable lexical seed rather than scenario/ownership iteration order.
  for (const [station, arms] of stations) {
    if (!canJoin(station)) continue;
    for (let i = 0; i < arms.length; i++) {
      for (let j = i + 1; j < arms.length; j++) {
        const a = arms[i]!, b = arms[j]!;
        const straightness = -dot(a.outward, b.outward);
        if (a.corridor.locked || b.corridor.locked || straightness < -THROUGH_DOT) continue;
        const shared = new Set(a.corridor.roads.filter(r => b.corridor.roads.includes(r))).size;
        if (shared < 2) continue;
        const sign = dot(normals.get(a.corridor.id)!, normals.get(b.corridor.id)!) < 0 ? -1 : 1;
        adjacency.get(a.corridor.id)!.push({ id: b.corridor.id, sign, shared, straightness });
        adjacency.get(b.corridor.id)!.push({ id: a.corridor.id, sign, shared, straightness });
      }
    }
  }
  const signs = new Map<string, number>();
  for (const c of ordered) {
    if (signs.has(c.id)) continue;
    signs.set(c.id, 1);
    const queue = [c.id];
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]!;
      const edges = adjacency.get(id)!.sort((a, b) => b.shared - a.shared || b.straightness - a.straightness || compare(a.id, b.id));
      for (const edge of edges) {
        if (signs.has(edge.id)) continue;
        signs.set(edge.id, signs.get(id)! * edge.sign);
        queue.push(edge.id);
      }
    }
  }
  const result = new Map<string, Map<string, Lane>>();
  for (const c of ordered) {
    const roads = [...new Set(c.roads)].sort(compare);
    const lanes = new Map<string, Lane>();
    roads.forEach((road, i) => {
      const offset = scale(normals.get(c.id)!, signs.get(c.id)! * (i - (roads.length - 1) / 2) * SPACING);
      lanes.set(road, { offset, a: add(c.aAt, offset), b: add(c.bAt, offset) });
    });
    result.set(c.id, lanes);
  }
  for (const [station, arms] of stations) {
    if (!canJoin(station)) continue;
    const byRoad = new Map<string, Arm[]>();
    for (const arm of arms) {
      for (const road of new Set(arm.corridor.roads)) {
        const list = byRoad.get(road) ?? [];
        list.push(arm);
        byRoad.set(road, list);
      }
    }
    for (const [road, list] of byRoad) {
      if (list.length !== 2) continue;
      const [a, b] = list as [Arm, Arm];
      if (a.corridor.locked || b.corridor.locked || dot(a.outward, b.outward) > THROUGH_DOT) continue;
      const first = result.get(a.corridor.id)!.get(road)!;
      const second = result.get(b.corridor.id)!.get(road)!;
      const center = a.corridor[a.end === 'a' ? 'aAt' : 'bAt'];
      const anchor = refineAnchor(station, center, average(first[a.end], second[b.end]));
      first[a.end] = anchor;
      second[b.end] = anchor;
    }
  }
  return result;
}

/** Blend from common station endpoints back to the corridor's natural offset.
 * The short shoulders prevent an endpoint correction shifting the entire line. */
export function offsetCorridorPath(raw: readonly Point[], lane: Lane, fromA: boolean): Point[] {
  if (raw.length < 2) return raw.map(p => add(p, lane.offset));
  const points = raw.map(p => add(p, lane.offset));
  const start = fromA ? lane.a : lane.b;
  const end = fromA ? lane.b : lane.a;
  const shoulder = (anchor: Point, base: Point, next: Point): Point[] => {
    const change = length(sub(anchor, base));
    const leg = sub(next, base);
    const distance = length(leg);
    if (change < .1 || distance < .1) return [];
    return [add(base, scale(unit(leg), Math.min(distance * .4, Math.max(8, change * 2.5))))];
  };
  return [start, ...shoulder(start, points[0]!, points[1]!), ...points.slice(1, -1),
    ...shoulder(end, points.at(-1)!, points.at(-2)!), end];
}
