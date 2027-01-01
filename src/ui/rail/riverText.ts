// Where a river's name is written: beside the river and along it, as a
// mapmaker letters it, on a straight reach near where the tables ask for it,
// never across the water.

import { inWater, nearestOnLine, sideOf, type P, type WaterShape } from './mapShapes';

/** One place a river's name may go: its baseline's middle and its turn, in degrees. */
export interface RiverSpot { x: number; y: number; rotate: number }

const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** How far the name stands off the river's middle, in map units: the ink of the river and a little paper. */
const GAP = 1.9;

/**
 * The spots along a river where its name can be written, best first: each on
 * a reach about as long as the name and near enough straight, turned to run
 * with it and set just off it on one bank, the bank `at` lies on if it can.
 * `width` is the name's length and `size` its font size, in map units.
 * Reaches in a lake or the sea, where the river is hidden, are passed over,
 * and so are spots where another river (`others`, points along them) would
 * run through the name.
 */
export function riverSpots(line: P[], at: P, width: number, size: number, water: WaterShape[] = [], others: P[] = [], frame?: { w: number; h: number }, count = 10): RiverSpot[] {
  if (line.length < 2) return [];
  const run: number[] = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1]! + dist(line[i - 1]!, line[i]!));
  const total = run.at(-1)!;
  const half = width / 2 + 3;
  if (total < half * 2) return [];
  const pointAt = (s: number): P => {
    let i = 1;
    while (i < run.length - 1 && run[i]! < s) i++;
    const a = line[i - 1]!, b = line[i]!;
    const l = run[i]! - run[i - 1]! || 1;
    const t = Math.max(0, Math.min(1, (s - run[i - 1]!) / l));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const near = nearestOnLine(at, line);
  const startAt = run[near.seg]! + dist(line[near.seg]!, near.at);
  // The bank the name was set on, +1 left of the river going downstream on screen.
  const wanted = sideOf(at, line) || 1;
  const out: { spot: RiverSpot; cost: number; s: number }[] = [];
  for (let s = half; s <= total - half; s += 3) {
    const a = pointAt(s - half), b = pointAt(s + half), m = pointAt(s);
    if ([a, m, b].some((p) => inWater(p, water))) continue;
    // The reach's chord, and how far the river strays off it either side.
    const l = dist(a, b) || 1;
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    let left = 0, right = 0;
    for (let k = 0; k <= 12; k++) {
      const p = pointAt(s - half + (2 * half * k) / 12);
      const off = (p[0] - a[0]) * -uy + (p[1] - a[1]) * ux; // + to the left of a-b on screen (y down)
      if (off > left) left = off;
      if (-off > right) right = -off;
    }
    const bend = left + right;
    if (bend > size * 0.9) continue;
    // Written upright: turned no further than a quarter round either way.
    let deg = (Math.atan2(uy, ux) * 180) / Math.PI;
    if (deg > 90) deg -= 180;
    if (deg <= -90) deg += 180;
    const r = (deg * Math.PI) / 180;
    const along: P = [Math.cos(r), Math.sin(r)];
    const down: P = [-along[1], along[0]]; // toward the foot of the letters
    // Which side of the chord "down" points to: +1 left, -1 right.
    const downSide = Math.sign(down[0] * -uy + down[1] * ux) || 1;
    for (const side of [wanted, -wanted]) {
      // Above the river the letters' feet sit just off it; below it, their heads.
      const above = side === -downSide;
      const stray = side === 1 ? left : right;
      const foot = above ? GAP + 0.25 * size : GAP + 0.72 * size;
      const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const k = (foot + stray) * (above ? -1 : 1);
      const x = mid[0] + down[0] * k, y = mid[1] + down[1] * k;
      // No other river through the letters.
      const crossed = others.some((p) => {
        const dx = p[0] - x, dy = p[1] - y;
        const u = dx * along[0] + dy * along[1], v = dx * down[0] + dy * down[1];
        return Math.abs(u) < width / 2 + 1.5 && v > -0.75 * size - 1.2 && v < 0.3 * size + 1.2;
      });
      if (crossed) continue;
      // All of it on the map.
      if (frame) {
        const ends = [-1, 1].map((e): P => [x + along[0] * e * (width / 2 + 2), y + along[1] * e * (width / 2 + 2)]);
        if (ends.some(([ex, ey]) => ex < 6 || ey < 10 || ex > frame.w - 6 || ey > frame.h - 6)) continue;
      }
      const cost = Math.abs(s - startAt) / 40 + bend * 0.8 + (side === wanted ? 0 : 1.5) + Math.abs(deg) / 90;
      out.push({ spot: { x, y, rotate: Math.round(deg * 10) / 10 }, cost, s });
    }
  }
  out.sort((p, q) => p.cost - q.cost);
  // Spots spread out along the river, so a second choice is not the first moved a hair.
  const kept: typeof out = [];
  for (const o of out) {
    if (kept.some((k) => dist([k.spot.x, k.spot.y], [o.spot.x, o.spot.y]) < 8)) continue;
    kept.push(o);
    if (kept.length >= count) break;
  }
  return kept.map((k) => k.spot);
}
