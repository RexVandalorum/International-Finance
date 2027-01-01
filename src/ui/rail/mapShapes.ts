// How the hand-drawn water of a map is turned into the shapes on the page: the
// projection, coastlines with the wear of a real shore, rivers that wander and
// run into their lake or their larger river. Everything is worked out from the
// tables alone, the same way every time, so the map never shifts.

export type P = [number, number];
export interface Bounds { west: number; east: number; south: number; north: number }

/** The map's projection: a plain one, squeezed east and west for the latitude, at the given width in pixels. */
export function projector(bounds: Bounds, width: number) {
  const midLat = (bounds.north + bounds.south) / 2;
  const xScale = Math.cos((midLat * Math.PI) / 180);
  const k = width / ((bounds.east - bounds.west) * xScale);
  const height = Math.round((bounds.north - bounds.south) * k);
  const project = (lon: number, lat: number): P => [(lon - bounds.west) * xScale * k, (bounds.north - lat) * k];
  return { project, height, k };
}

const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The points within `pad` of a line's bounding box: the only ones worth measuring against it. */
function within<T>(items: T[], at: (t: T) => P, line: P[], pad: number): T[] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of line) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return items.filter((t) => {
    const [x, y] = at(t);
    return x > x0 - pad && x < x1 + pad && y > y0 - pad && y < y1 + pad;
  });
}

/** The nearest point on segment a-b to p, and how far along it lies. */
function nearestOnSegment(p: P, a: P, b: P): { at: P; t: number; d: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  const at: P = [a[0] + dx * t, a[1] + dy * t];
  return { at, t, d: dist(p, at) };
}

/** The nearest point on a line, open or closed. */
export function nearestOnLine(p: P, line: P[], closed = false): { at: P; d: number; seg: number } {
  let best = { at: line[0] ?? p, d: Infinity, seg: 0 };
  const n = closed ? line.length : line.length - 1;
  for (let i = 0; i < n; i++) {
    const r = nearestOnSegment(p, line[i]!, line[(i + 1) % line.length]!);
    if (r.d < best.d) best = { at: r.at, d: r.d, seg: i };
  }
  return best;
}

/** Which side of a line p lies, by the stretch nearest it: +1 to the left going along it on screen, -1 to the right. */
export function sideOf(p: P, line: P[]): number {
  const { seg } = nearestOnLine(p, line);
  const a = line[seg]!;
  const b = line[seg + 1]!;
  return Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
}

export function insideRing(p: P, ring: P[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** A body of water as drawn: its shore, and any islands in it. */
export interface WaterShape { ring: P[]; holes: P[][] }

export function inWater(p: P, water: WaterShape[]): boolean {
  return water.some((w) => insideRing(p, w.ring) && !w.holes.some((h) => insideRing(p, h)));
}

/** The nearest shore of any water, and the point on it. */
export function nearestShore(p: P, water: WaterShape[]): { at: P; d: number } {
  let best = { at: p, d: Infinity };
  for (const w of water) {
    for (const ring of [w.ring, ...w.holes]) {
      const r = nearestOnLine(p, ring, true);
      if (r.d < best.d) best = r;
    }
  }
  return best;
}

/** A number from -1 to 1 that depends only on the point, so the same shore wears the same way every time. */
function noise(x: number, y: number, salt: number): number {
  let h = Math.imul(Math.round(x * 10) | 0, 374761393) ^ Math.imul(Math.round(y * 10) | 0, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

/** Anchors sorted into squares, so that only the ones nearby are measured. */
const CELL = 24;
type Anchors = Map<string, P[]>;
function gridOf(anchors: P[]): Anchors {
  const g: Anchors = new Map();
  for (const a of anchors) {
    const k = `${Math.floor(a[0] / CELL)},${Math.floor(a[1] / CELL)}`;
    g.set(k, [...(g.get(k) ?? []), a]);
  }
  return g;
}

/** How freely the shore may wander at p: not at all at a town or a river mouth, fully a little way off. */
function freedom(p: P, anchors: Anchors): number {
  let d = Infinity;
  const cx = Math.floor(p[0] / CELL), cy = Math.floor(p[1] / CELL);
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (const a of anchors.get(`${cx + i},${cy + j}`) ?? []) d = Math.min(d, Math.abs(a[0] - p[0]) + Math.abs(a[1] - p[1]));
    }
  }
  return Math.max(0, Math.min(1, (d - 6) / 16));
}

/** Largest wander of a coast from the drawn line, in pixels. */
const COAST_WANDER = 4.5;

/**
 * A shore with the irregularity of a real one: the drawn corners rounded off,
 * then each stretch broken into coves and points by displacing midpoints
 * smaller and smaller, as a coastline is at every scale. Towns and river
 * mouths keep the shore exactly where it was drawn.
 */
export function naturalCoast(ring: P[], anchorList: P[] = []): P[] {
  if (ring.length < 3) return ring;
  const anchors = gridOf(within(anchorList, (a) => a, ring, CELL));
  // Round the corners: cut each one back a little, never more than a quarter of either side.
  const rounded: P[] = [];
  for (let i = 0; i < ring.length; i++) {
    const prev = ring[(i - 1 + ring.length) % ring.length]!;
    const cur = ring[i]!;
    const next = ring[(i + 1) % ring.length]!;
    const cut = (to: P) => {
      const l = dist(cur, to);
      const c = Math.min(l * 0.25, 7) / (l || 1);
      return [cur[0] + (to[0] - cur[0]) * c, cur[1] + (to[1] - cur[1]) * c] as P;
    };
    const f = freedom(cur, anchors);
    if (f === 0) rounded.push(cur);
    else rounded.push(cut(prev), [cur[0] * 0.5 + (cut(prev)[0] + cut(next)[0]) * 0.25, cur[1] * 0.5 + (cut(prev)[1] + cut(next)[1]) * 0.25], cut(next));
  }
  // Break each stretch into smaller and smaller coves and points.
  const out: P[] = [];
  const split = (a: P, b: P, depth: number) => {
    const l = dist(a, b);
    if (l < 3.5 || depth > 9) return;
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    // A long stretch of drawn coast gets bays and headlands; a short one only ripples.
    const amp = Math.min(l * 0.16, Math.max(COAST_WANDER, Math.min(10, l * 0.07)) / (1 + depth * 0.35)) * freedom(m, anchors);
    const n = noise(m[0], m[1], 7);
    const nx = -(b[1] - a[1]) / l;
    const ny = (b[0] - a[0]) / l;
    const mid: P = [m[0] + nx * amp * n, m[1] + ny * amp * n];
    split(a, mid, depth + 1);
    out.push(mid);
    split(mid, b, depth + 1);
  };
  for (let i = 0; i < rounded.length; i++) {
    const a = rounded[i]!;
    const b = rounded[(i + 1) % rounded.length]!;
    out.push(a);
    split(a, b, 0);
  }
  return out;
}

/**
 * The shore eased off the towns that stand on it: a town drawn in the water,
 * or with no room for its mark on the land, has the shore moved past it, as
 * a gentle bend over a few pixels either side.
 */
export function keepAshore(shape: WaterShape, towns: P[], margin = 2.5): WaterShape {
  const rings = [shape.ring, ...shape.holes].map((r) => r.map((p) => [...p] as P));
  // Only towns in the water or by its shore need the shore moved.
  const whole = [{ ring: rings[0]!, holes: rings.slice(1) }];
  const close = towns.filter((t) => inWater(t, whole) || rings.some((r) => within([t], (p) => p, r, margin).length && nearestOnLine(t, r, true).d < margin));
  for (let pass = 0; pass < 3; pass++) {
    for (const t of close) {
      const wet = inWater(t, [{ ring: rings[0]!, holes: rings.slice(1) }]);
      let best: { ring: P[]; at: P; d: number; seg: number } | null = null;
      for (const ring of rings) {
        const n = nearestOnLine(t, ring, true);
        if (!best || n.d < best.d) best = { ring, at: n.at, d: n.d, seg: n.seg };
      }
      if (!best || (!wet && best.d >= margin) || best.d > 40) continue;
      // The shore moves toward the water: past a town in it, or back from a town too close to it.
      let u: P;
      if (best.d > 0.01) {
        const l = best.d;
        u = wet ? [(t[0] - best.at[0]) / l, (t[1] - best.at[1]) / l] : [(best.at[0] - t[0]) / l, (best.at[1] - t[1]) / l];
      } else {
        const a = best.ring[best.seg]!, b = best.ring[(best.seg + 1) % best.ring.length]!;
        const l = dist(a, b) || 1;
        u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
        if (!inWater([t[0] + u[0], t[1] + u[1]], [{ ring: rings[0]!, holes: rings.slice(1) }])) u = [-u[0], -u[1]];
      }
      const shift = wet ? best.d + margin : margin - best.d;
      const reach = Math.max(10, shift * 3);
      for (const p of best.ring) {
        const d = dist(p, best.at);
        if (d >= reach) continue;
        const w = 0.5 + 0.5 * Math.cos((Math.PI * d) / reach);
        p[0] += u[0] * shift * w;
        p[1] += u[1] * shift * w;
      }
    }
  }
  return { ring: rings[0]!, holes: rings.slice(1) };
}

/**
 * A river as it runs on the ground: each reach gets a gentle bend either
 * side of the straight line, then the corners are cut away. A reach that
 * passes close by a town runs straight, so the town stays on the bank it was
 * drawn on.
 */
export function bendRiver(p: P[], towns: P[] = []): P[] {
  if (p.length < 2) return p;
  towns = within(towns, (t) => t, p, 9);
  const bent: P[] = [p[0]!];
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i]!;
    const [x1, y1] = p[i + 1]!;
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    const near = towns.some((t) => nearestOnSegment(t, p[i]!, p[i + 1]!).d < 9);
    // A short reach is drawn closely already: bent as well, a river of many points would zigzag.
    const room = Math.max(0, Math.min(1, (len - 10) / 16));
    const swing = near ? 0 : Math.min(len * 0.09, 5) * room * (i % 2 ? 1 : -1);
    bent.push([x0 + (x1 - x0) / 3 + nx * swing, y0 + (y1 - y0) / 3 + ny * swing]);
    bent.push([x0 + (2 * (x1 - x0)) / 3 - nx * swing * 0.7, y0 + (2 * (y1 - y0)) / 3 - ny * swing * 0.7]);
    bent.push([x1, y1]);
  }
  let line = bent;
  for (let k = 0; k < 3; k++) {
    const next: P[] = [line[0]!];
    for (let i = 0; i < line.length - 1; i++) {
      const [x0, y0] = line[i]!;
      const [x1, y1] = line[i + 1]!;
      next.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
    }
    next.push(line.at(-1)!);
    line = next;
  }
  return line;
}

/** A line measured out again in even steps of about `step` pixels, its two ends kept. */
export function evenly(line: P[], step = 2): P[] {
  if (line.length < 2) return line;
  const out: P[] = [line[0]!];
  let carry = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i]!, b = line[i + 1]!;
    const l = dist(a, b);
    let s = step - carry;
    for (; s < l; s += step) out.push([a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l]);
    carry = l - (s - step);
  }
  const last = line.at(-1)!;
  if (dist(out.at(-1)!, last) < step * 0.5 && out.length > 1) out.pop();
  out.push(last);
  return out;
}

/**
 * A river's course with every corner worn away, as water wears a bank: the
 * line measured out evenly, then each point drawn toward its neighbours a few
 * times over. The ends stay where they are, so a river still meets its mouth
 * and its source.
 */
export function smoothRiver(line: P[], passes = 8, towns: P[] = []): P[] {
  let p = evenly(line, 2);
  if (p.length < 5) return p;
  const near = within(towns, (t) => t, p, 16);
  const hold = p.map((q) => {
    let d = Infinity;
    for (const t of near) d = Math.min(d, dist(q, t));
    return Math.max(0, Math.min(1, (d - 4) / 10));
  });
  for (let k = 0; k < passes; k++) {
    const next = p.map((q) => [...q] as P);
    for (let i = 1; i < p.length - 1; i++) {
      const w = hold[i]!;
      if (!w) continue;
      const sx = p[i - 1]![0] * 0.25 + p[i]![0] * 0.5 + p[i + 1]![0] * 0.25, sy = p[i - 1]![1] * 0.25 + p[i]![1] * 0.5 + p[i + 1]![1] * 0.25;
      next[i] = [p[i]![0] + (sx - p[i]![0]) * w, p[i]![1] + (sy - p[i]![1]) * w];
    }
    p = next;
  }
  // A hairpin in the table outlasts that: it alone is worn on until it is a bend.
  const turn = (i: number) => {
    const a = Math.atan2(p[i]![1] - p[i - 2]![1], p[i]![0] - p[i - 2]![0]);
    const b = Math.atan2(p[i + 2]![1] - p[i]![1], p[i + 2]![0] - p[i]![0]);
    const t = Math.abs(b - a);
    return t > Math.PI ? 2 * Math.PI - t : t;
  };
  for (let k = 0; k < 40; k++) {
    const sharp: number[] = [];
    for (let i = 2; i < p.length - 2; i++) if (hold[i]! > 0 && turn(i) > 0.6) sharp.push(i);
    if (!sharp.length) break;
    const next = p.map((q) => [...q] as P);
    for (const c of sharp) {
      for (let i = Math.max(1, c - 3); i <= Math.min(p.length - 2, c + 3); i++) {
        const w = hold[i]!;
        next[i] = [p[i]![0] + ((p[i - 1]![0] + p[i + 1]![0]) / 2 - p[i]![0]) * 0.5 * w, p[i]![1] + ((p[i - 1]![1] + p[i + 1]![1]) / 2 - p[i]![1]) * 0.5 * w];
      }
    }
    p = next;
  }
  return p;
}

/**
 * A river from its table to the page: bent, eased off its towns, then worn
 * smooth so that no corner is left in it, least beside its towns.
 */
export function wornRiver(points: P[], name: string, spots: P[], towns: Town[]): P[] {
  let line = keepBanks(bendRiver(points, spots), name, towns);
  // Beside a station, or a town set on one bank of it, the river is worn less, so it keeps clear of it and to its bank.
  const held = towns.filter((t) => t.banks?.[name] || t.clear > 3).map((t) => t.at);
  return smoothRiver(line, 14, held);
}

/** How far a river's mouth may lie from its lake or larger river and still be run into it, in pixels. */
export const MOUTH_REACH = 14;

/** Where a river's end meets water: its lake or sea, or the larger river it joins. Null if nothing is within reach. */
export function mouthAt(end: P, others: P[][], water: WaterShape[]): { at: P; into: 'water' | 'river'; d: number } | null {
  if (inWater(end, water)) return { at: end, into: 'water', d: 0 };
  let best: { at: P; into: 'water' | 'river'; d: number } | null = null;
  const shore = nearestShore(end, water.filter((w) => [w.ring, ...w.holes].some((r) => within([end], (p) => p, r, MOUTH_REACH).length)));
  if (shore.d <= MOUTH_REACH) best = { at: shore.at, into: 'water', d: shore.d };
  for (const o of others) {
    if (!within([end], (p) => p, o, MOUTH_REACH).length) continue;
    const r = nearestOnLine(end, o);
    if (r.d <= MOUTH_REACH && (!best || r.d < best.d - 1)) best = { at: r.at, into: 'river', d: r.d };
  }
  return best;
}

/** Which way a town lies from its river: the bank it stands on. */
export type Bank = 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
const BANK_VECTOR: Record<Bank, P> = {
  N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0],
  NE: [Math.SQRT1_2, -Math.SQRT1_2], NW: [-Math.SQRT1_2, -Math.SQRT1_2], SE: [Math.SQRT1_2, Math.SQRT1_2], SW: [-Math.SQRT1_2, Math.SQRT1_2],
};
export const bankVector = (b: Bank): P => BANK_VECTOR[b];

/** A town beside the water, in pixels: the banks it stands on by river name, and how far off the river it should be drawn. */
export interface Town { at: P; banks?: Record<string, Bank>; clear: number }

/**
 * The river eased off a town that stands beside it, onto the far side of the
 * bank the town is on: a town drawn on its river looks as though it stood in
 * the water. The river is moved, not the town, and only near the town, as a
 * gentle bend, so the rest of its course stays as drawn.
 */
export function keepBanks(line: P[], name: string, towns: Town[]): P[] {
  const out = line.map((p) => [...p] as P);
  // The towns that matter most are eased last, so where two ask for the river their own way, theirs holds:
  // the villages, then the stations, then the towns set on a bank of this river.
  const rank = (t: Town) => (t.banks?.[name] ? 2 : t.clear > 3 ? 1 : 0);
  const near = within(towns, (t) => t.at, out, 16).filter((t) => nearestOnLine(t.at, out).d < Math.max(t.clear + 2, t.banks?.[name] ? 16 : 0)).sort((a, b) => rank(a) - rank(b));
  for (let pass = 0; pass < 6; pass++) {
    for (const t of near) {
      const n = nearestOnLine(t.at, out);
      const bank = t.banks?.[name];
      let u: P;
      if (bank) u = BANK_VECTOR[bank];
      else if (n.d > 0.05) u = [(t.at[0] - n.at[0]) / n.d, (t.at[1] - n.at[1]) / n.d];
      else {
        // Exactly on the line and no bank recorded: put it to the left going downstream.
        const a = out[n.seg]!, b = out[n.seg + 1]!;
        const l = dist(a, b) || 1;
        u = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      }
      // A town on the other bank close by leaves room for the river between them.
      const across = near.filter((o) => o !== t && dist(o.at, t.at) < 12 && ((o.at[0] - t.at[0]) * u[0] + (o.at[1] - t.at[1]) * u[1]) < 0);
      const clear = Math.min(t.clear, ...across.map((o) => dist(o.at, t.at) * 0.4));
      const offset = (t.at[0] - n.at[0]) * u[0] + (t.at[1] - n.at[1]) * u[1];
      const need = clear - offset;
      if (need <= 0.05 && n.d >= clear * 0.8) continue;
      const shift = Math.max(need, 0);
      const reach = Math.max(18, shift * 4);
      for (const p of out) {
        const d = dist(p, n.at);
        if (d >= reach) continue;
        const w = 0.5 + 0.5 * Math.cos((Math.PI * d) / reach);
        p[0] -= u[0] * shift * w;
        p[1] -= u[1] * shift * w;
      }
    }
  }
  return out;
}

export interface DrawnRiver { name: string; line: P[]; mouth?: P }

/**
 * Every river drawn, each run on into whatever it flows into: the end nearer
 * a lake, the sea or another river is carried the last few pixels to it, a
 * little past the shore so the water covers the join. Canals are joined at
 * both ends, since they run from water to water.
 */
export function joinRivers(rivers: { name: string; line: P[]; canal?: boolean }[], water: WaterShape[], towns: P[] = []): DrawnRiver[] {
  return rivers.map((r, i) => {
    const line = [...r.line];
    const others = rivers.filter((_, j) => j !== i).map((o) => o.line);
    const ends = [0, line.length - 1].map((k) => ({ k, m: mouthAt(line[k]!, others, water) }));
    const joined = r.canal ? ends.filter((e) => e.m) : ends.filter((e) => e.m).sort((a, b) => a.m!.d - b.m!.d).slice(0, 1);
    let mouth: P | undefined;
    for (const { k, m } of joined) {
      if (!m || m.d < 0.3) { mouth = mouth ?? line[k]; continue; }
      const end = line[k]!;
      // The last stretch of the river swings gently over to its mouth, rather than turning sharp at the end.
      const gap: P = [m.at[0] - end[0], m.at[1] - end[1]];
      // Beside a town at the mouth the river keeps its course, and runs straight on the last step instead.
      const reach = towns.some((t) => dist(t, end) < Math.max(12, m.d * 3) + 4) ? 0 : Math.max(12, m.d * 3);
      if (!reach) {
        // Straight on the way it was heading, if that finds the water soon enough; otherwise to the nearest of it.
        const back = line[k === 0 ? Math.min(4, line.length - 1) : Math.max(0, line.length - 5)]!;
        const bl = dist(end, back) || 1;
        const hit = rayHit(end, [(end[0] - back[0]) / bl, (end[1] - back[1]) / bl], m.into === 'water' ? water.flatMap((w) => [w.ring, ...w.holes]).map((r) => [...r, r[0]!]) : others, Math.max(MOUTH_REACH, m.d * 1.6));
        // Not past a town, though: there the nearest of the water is kept.
        const to = hit && !towns.some((t) => nearestOnSegment(t, end, hit).d < 4) ? hit : m.at;
        const l = dist(end, to) || 1;
        const past: P = m.into === 'water' ? [to[0] + ((to[0] - end[0]) / l) * 2, to[1] + ((to[1] - end[1]) / l) * 2] : to;
        if (k === 0) line.unshift(past);
        else line.push(past);
        mouth = mouth ?? past;
        continue;
      }
      const order = k === 0 ? line.map((_, j) => j) : line.map((_, j) => line.length - 1 - j);
      let run = 0;
      for (let n = 0; n < order.length; n++) {
        const j = order[n]!;
        if (n) run += dist(line[order[n - 1]!]!, line[j]!);
        if (run >= reach) break;
        const w = 0.5 + 0.5 * Math.cos((Math.PI * run) / reach);
        line[j] = [line[j]![0] + gap[0] * w, line[j]![1] + gap[1] * w];
      }
      // Into a lake: on a little past the shore, the way it was heading, under the water.
      const moved = line[k]!;
      const before = line[k === 0 ? Math.min(3, line.length - 1) : Math.max(0, line.length - 4)]!;
      const l = dist(moved, before) || 1;
      if (m.into === 'water') {
        const past: P = [moved[0] + ((moved[0] - before[0]) / l) * 2.5, moved[1] + ((moved[1] - before[1]) / l) * 2.5];
        if (k === 0) line.unshift(past);
        else line.push(past);
      }
      mouth = mouth ?? line[k === 0 ? 0 : line.length - 1];
    }
    return { name: r.name, line, mouth };
  });
}

/** Where a ray from p first meets any of the lines, within `reach` pixels; null if it meets none. */
function rayHit(p: P, dir: P, lines: P[][], reach: number): P | null {
  let best = reach;
  let at: P | null = null;
  const q: P = [p[0] + dir[0] * reach, p[1] + dir[1] * reach];
  for (const line of lines) {
    if (!within([p, q], (x) => x, line, 0).length && !within([p], (x) => x, line, reach).length) continue;
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i]!, b = line[i + 1]!;
      const ex = b[0] - a[0], ey = b[1] - a[1];
      const den = dir[0] * ey - dir[1] * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den;
      const u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den;
      if (t > 0.01 && t < best && u >= 0 && u <= 1) { best = t; at = [p[0] + dir[0] * t, p[1] + dir[1] * t]; }
    }
  }
  return at;
}

export const svgLine = (pts: P[], close = false) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + (close ? 'Z' : '');

interface Water { name: string; points: P[]; holes?: P[][] }
interface RiverTable { name: string; points: P[]; bridge?: number }

export interface MapShapes {
  project: (lon: number, lat: number) => P;
  height: number;
  water: { name: string; shape: WaterShape }[];
  /** The great rivers, which railroads bridge, and the canals among them. */
  rivers: (DrawnRiver & { canal: boolean })[];
  minor: DrawnRiver[];
}

/**
 * The water of a map as drawn: its seas and lakes with natural shores, and
 * its rivers bent and run into what they flow into. Towns, in longitude and
 * latitude, keep the shore and the rivers where they were drawn beside them.
 */
export function mapShapes(g: { bounds: Bounds; width: number; seas: Water[]; lakes: Water[]; rivers: RiverTable[]; minor: RiverTable[]; towns: { at: P; banks?: Record<string, Bank>; station?: boolean }[] }): MapShapes {
  const { project, height } = projector(g.bounds, g.width);
  const px = (pts: P[]) => pts.map(([lon, lat]) => project(lon, lat));
  const stations = g.towns.filter((t) => t.station).map((t) => project(...t.at));
  // A town or village close by a station is not drawn, and does not move the river.
  const towns: Town[] = g.towns
    .map((t) => ({ at: project(...t.at), banks: t.banks, clear: t.station ? 4 : 2.5, station: t.station }))
    .filter((t) => t.station || !stations.some((s) => dist(s, t.at) < 10));
  const spots = towns.map((t) => t.at);
  const rivers = g.rivers.map((r) => ({ name: r.name, points: px(r.points), canal: r.bridge === 0 && r.name.includes('Canal') }));
  const minor = g.minor.map((r) => ({ name: r.name, points: px(r.points), canal: false }));
  // A river's ends keep the shore still, so that it meets the water where it was drawn to.
  const anchors = [...spots, ...[...rivers, ...minor].flatMap((r) => [r.points[0]!, r.points.at(-1)!])];
  const every = g.towns.map((t) => project(...t.at));
  const water = [...g.seas, ...g.lakes].filter((w) => w.points.length > 2).map((w) => {
    const drawn: WaterShape = { ring: px(w.points), holes: (w.holes ?? []).map(px) };
    // Only a town in the water as drawn, or near its shore, can find itself in the water or crowded by it.
    const shore = every.filter((t) => inWater(t, [drawn]) || [drawn.ring, ...drawn.holes].some((r) => nearestOnLine(t, r, true).d < 16));
    return { name: w.name, shape: keepAshore({ ring: naturalCoast(drawn.ring, anchors), holes: drawn.holes.map((h) => naturalCoast(h, anchors)) }, shore) };
  });
  const shapes = water.map((w) => w.shape);
  // Canals are dug straight and towns stand on them; rivers wander and keep off their towns.
  // Worn smooth after, then eased off any town the wearing brought it back to.
  const shaped = [...rivers, ...minor].map((r) => ({ name: r.name, canal: r.canal, line: r.canal ? r.points : wornRiver(r.points, r.name, spots, towns) }));
  const all = joinRivers(shaped, shapes, towns.filter((t) => t.clear > 3).map((t) => t.at));
  return {
    project, height, water,
    rivers: all.slice(0, rivers.length).map((r, i) => ({ ...r, canal: rivers[i]!.canal })),
    minor: all.slice(rivers.length),
  };
}
