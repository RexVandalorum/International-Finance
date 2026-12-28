import type { Point } from './mapCorridors';

/** A rendered railroad segment, still identified by its original network key. */
export interface HubTrack {
  key: string;
  from: string;
  to: string;
  points: readonly Point[];
  locked?: boolean;
}
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const scale = (a: Point, k: number): Point => [a[0] * k, a[1] * k];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const len = (p: Point) => Math.hypot(...p);
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const RADIUS = 32;
const SPACING = 5.5;
const GROUP_ANGLE = Math.PI * 36 / 180;

function measure(points: readonly Point[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1]! + len(sub(points[i]!, points[i - 1]!)));
  return lengths;
}

function at(points: readonly Point[], lengths: readonly number[], distance: number): Point {
  for (let i = 1; i < points.length; i++) {
    if (lengths[i]! >= distance) {
      const t = (distance - lengths[i - 1]!) / (lengths[i]! - lengths[i - 1]! || 1);
      return add(points[i - 1]!, scale(sub(points[i]!, points[i - 1]!), t));
    }
  }
  return points.at(-1)!;
}

interface Arm {
  track: HubTrack;
  end: 'from' | 'to';
  points: readonly Point[];
  lengths: number[];
  radius: number;
  angle: number;
  center: Point;
  delta: Point;
}
interface Approach { radius: number; points: Point[] }

/** Move the old offset endpoint into the city, easing back onto the old course. */
function centered(arm: Arm, distance: number): Point {
  return add(at(arm.points, arm.lengths, distance), scale(arm.delta, ease(1 - distance / arm.radius)));
}

/** Group adjacent approach bearings without a discontinuity at -pi/+pi.
 * A group has a bounded angular span, not a chain of loosely related bearings. */
function groupArms(arms: Arm[]): Arm[][] {
  const sorted = [...arms].sort((a, b) => a.angle - b.angle || compare(a.track.key, b.track.key));
  if (!sorted.length) return [];
  let cut = 0, largest = -1;
  for (let i = 0; i < sorted.length; i++) {
    const gap = sorted[(i + 1) % sorted.length]!.angle - sorted[i]!.angle + (i === sorted.length - 1 ? 2 * Math.PI : 0);
    if (gap > largest) { largest = gap; cut = (i + 1) % sorted.length; }
  }
  const ordered = [...sorted.slice(cut), ...sorted.slice(0, cut)];
  const groups: Arm[][] = [];
  for (const arm of ordered) {
    const last = groups.at(-1);
    const angle = last ? (arm.angle - last[0]!.angle + 2 * Math.PI) % (2 * Math.PI) : Infinity;
    if (!last || angle > GROUP_ANGLE) groups.push([arm]);
    else last.push(arm);
  }
  return groups;
}

/** Create continuous station approaches without moving the rest of the railway.
 * The two ends each use at most 42% of the original path length. Only busy
 * stations qualify; ordinary M2 through stations and external/inset stations
 * keep their existing geometry. The same path is used by ink, hits and overlays.
 */
export function layoutHubApproaches(
  tracks: readonly HubTrack[],
  stationCenter: (id: string) => Point | undefined,
  inWater: (point: Point) => boolean = () => false,
  reroute: (points: Point[]) => Point[] = points => points,
): Map<string, Point[]> {
  const stations = new Map<string, Arm[]>();
  for (const track of tracks) {
    if (track.locked || track.points.length < 2) continue;
    for (const end of ['from', 'to'] as const) {
      const station = track[end], center = stationCenter(station);
      if (!center) continue;
      const points = end === 'from' ? track.points : [...track.points].reverse();
      const lengths = measure(points);
      const radius = Math.min(RADIUS, lengths.at(-1)! * .42);
      if (radius < .1) continue;
      const direction = sub(at(points, lengths, radius), points[0]!);
      const arm: Arm = { track, end, points, lengths, radius, angle: Math.atan2(direction[1], direction[0]),
        center, delta: sub(center, points[0]!) };
      const arms = stations.get(station) ?? [];
      arms.push(arm);
      stations.set(station, arms);
    }
  }
  const plans = new Map<string, Partial<Record<Arm['end'], Approach>>>();
  for (const arms of stations.values()) {
    // Count actual railway approaches, not decorative marks or city population.
    // Multiple roads on one pair otherwise already have M2 lane separation.
    const neighbors = new Set(arms.map(a => a.track[a.end === 'from' ? 'to' : 'from']));
    if (arms.length < 3 || neighbors.size < 2) continue;
    for (const group of groupArms(arms)) {
      const peak = Math.min(17, ...group.map(a => a.radius * .6));
      const axis: Point = [group.reduce((s, a) => s + Math.cos(a.angle), 0), group.reduce((s, a) => s + Math.sin(a.angle), 0)];
      const normal: Point = scale([-axis[1], axis[0]], 1 / (len(axis) || 1));
      const ordered = group.map(arm => ({ arm, position: dot(sub(centered(arm, peak), arm.center), normal) }))
        .sort((a, b) => Math.round(a.position * 10) - Math.round(b.position * 10) || compare(a.arm.track.key, b.arm.track.key));
      const positions = ordered.map(a => a.position);
      // Keep naturally distinct approaches as they are; spread coincident ones.
      // Very short arms should not acquire large lateral excursions.
      const spacing = Math.min(SPACING, peak * .55);
      for (let i = 1; i < positions.length; i++) positions[i] = Math.max(positions[i]!, positions[i - 1]! + spacing);
      const drift = positions.reduce((sum, p, i) => sum + p - ordered[i]!.position, 0) / positions.length;
      ordered.forEach(({ arm, position }, i) => {
        const offset = Math.max(-10, Math.min(10, positions[i]! - drift - position));
        if (Math.abs(offset) < .01 && len(arm.delta) === 0) return;
        // Sample both the original vertices and the short localized curve.
        const distances = [...new Set([0, arm.radius, peak, ...arm.lengths.filter(d => d > 0 && d < arm.radius),
          ...Array.from({ length: Math.ceil(arm.radius / 1.5) - 1 }, (_, j) => (j + 1) * 1.5)])].sort((a, b) => a - b);
        const base = distances.map(d => at(arm.points, arm.lengths, d));
        const candidate = (factor: number) => distances.map(d =>
          d === 0 ? arm.center : add(centered(arm, d), scale(normal, offset * factor *
            (d <= peak ? ease(d / peak) : ease((arm.radius - d) / (arm.radius - peak))))));
        const safe = (proposed: Point[]) => proposed.every((p, j) => {
          if (inWater(p) && !inWater(base[j]!)) return false;
          if (!j) return true;
          const mid = scale(add(p, proposed[j - 1]!), .5);
          const oldMid = scale(add(base[j]!, base[j - 1]!), .5);
          return !inWater(mid) || inWater(oldMid);
        });
        // At a coast prefer a smaller fan to a new artificial water crossing.
        // If the center correction itself needs a bend, use the existing shore
        // router on this local portion only; the station and seam stay fixed.
        let points = candidate(0);
        if (!safe(points)) points = reroute(points);
        else for (const factor of [1, .75, .5, .25]) {
          const expanded = candidate(factor);
          if (safe(expanded)) { points = expanded; break; }
        }
        const plan = plans.get(arm.track.key) ?? {};
        plan[arm.end] = { radius: arm.radius, points };
        plans.set(arm.track.key, plan);
      });
    }
  }

  const result = new Map<string, Point[]>();
  for (const track of tracks) {
    const plan = plans.get(track.key);
    if (!plan) { result.set(track.key, [...track.points]); continue; }
    const lengths = measure(track.points), total = lengths.at(-1)!;
    const middle = track.points.filter((_p, i) => (!plan.from || lengths[i]! > plan.from.radius)
      && (!plan.to || lengths[i]! < total - plan.to.radius));
    const points = [...(plan.from?.points ?? []), ...middle, ...(plan.to ? [...plan.to.points].reverse() : [])];
    result.set(track.key, points);
  }
  return result;
}
