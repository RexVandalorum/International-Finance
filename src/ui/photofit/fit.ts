// The photofit. Faces are put together from real photographs of the period,
// the way a police photofit was, but with the seams taken out: every donor
// photograph is marked at the same points of the face, warped so those
// points fall on one shape, and the warped pictures are blended, the face
// as a mix of donors and the hair, whiskers and coat each from one. One
// finish over the whole, the tone of an albumen print, its grain and an
// oval mount, makes it one photograph. Nothing here is learned or fetched.

export type Pt = [number, number];

export const W = 300;
export const H = 360;

/** The points marked on every donor, in this order. */
export const POINTS = ['crown', 'templeL', 'templeR', 'cheekL', 'cheekR', 'browL', 'browR', 'eyeL', 'eyeR', 'noseTip', 'noseL', 'noseR', 'mouthL', 'mouthR', 'jawL', 'jawR', 'chin', 'neckL', 'neckR', 'collar', 'shoulderL', 'shoulderR', 'beard'] as const;
export type PointName = (typeof POINTS)[number];
const I = Object.fromEntries(POINTS.map((p, i) => [p, i])) as Record<PointName, number>;

/** A donor's picture in greys, 0 to 1, W by H. */
export interface Grey {
  data: Float32Array;
}

/** Where the eyes go in every portrait: a little above the middle, as a studio photographer posed them. */
const EYE_MID: Pt = [150, 118];
const EYE_GAP = 50;

/** The similarity (scale, turn, shift) that takes a donor's eyes to the standard place. */
export function alignment(shape: Pt[]): { a: number; b: number; tx: number; ty: number } {
  const l = shape[I.eyeL]!, r = shape[I.eyeR]!;
  const dx = r[0] - l[0], dy = r[1] - l[1];
  const d = Math.hypot(dx, dy) || 1;
  const k = EYE_GAP / d;
  // Rotate the eye line level, and scale it to the standard gap.
  const cos = (dx / d) * k, sin = (-dy / d) * k;
  const mx = (l[0] + r[0]) / 2, my = (l[1] + r[1]) / 2;
  return { a: cos, b: sin, tx: EYE_MID[0] - (cos * mx - sin * my), ty: EYE_MID[1] - (sin * mx + cos * my) };
}

const apply = (t: ReturnType<typeof alignment>, p: Pt): Pt => [t.a * p[0] - t.b * p[1] + t.tx, t.b * p[0] + t.a * p[1] + t.ty];
const invert = (t: ReturnType<typeof alignment>, p: Pt): Pt => {
  const det = t.a * t.a + t.b * t.b;
  const x = p[0] - t.tx, y = p[1] - t.ty;
  return [(t.a * x + t.b * y) / det, (-t.b * x + t.a * y) / det];
};

/** A donor's points moved into the standard place. */
export const aligned = (shape: Pt[]): Pt[] => {
  const t = alignment(shape);
  return shape.map((p) => apply(t, p));
};

/** The frame's edge, so the warp covers the whole picture. */
const FRAME: Pt[] = [[0, 0], [W / 2, 0], [W, 0], [W, H / 2], [W, H], [W / 2, H], [0, H], [0, H / 2]];

/** A donor's points with the frame's edge, in the donor's own picture: the frame is taken back through its alignment. */
export function sourcePoints(shape: Pt[]): Pt[] {
  const t = alignment(shape);
  return [...shape, ...FRAME.map((p) => invert(t, p))];
}

/** Delaunay triangles over the points (Bowyer-Watson). Returns index triples. */
export function delaunay(pts: Pt[]): [number, number, number][] {
  const big = 1e5;
  const all: Pt[] = [...pts, [-big, -big], [big * 2, -big], [-big, big * 2]];
  const n = pts.length;
  let tris: [number, number, number][] = [[n, n + 1, n + 2]];
  const circ = (t: [number, number, number]) => {
    const [a, b, c] = t.map((i) => all[i]!) as [Pt, Pt, Pt];
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / d;
    const uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / d;
    return [ux, uy, (a[0] - ux) ** 2 + (a[1] - uy) ** 2] as const;
  };
  for (let i = 0; i < n; i++) {
    const p = all[i]!;
    const bad = tris.filter((t) => { const [x, y, r2] = circ(t); return (p[0] - x) ** 2 + (p[1] - y) ** 2 < r2; });
    const edges: [number, number][] = [];
    for (const t of bad) for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as [number, number][]) {
      const k = edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
      if (k >= 0) edges.splice(k, 1); else edges.push([u, v]);
    }
    tris = tris.filter((t) => !bad.includes(t));
    for (const [u, v] of edges) tris.push([u, v, i]);
  }
  return tris.filter((t) => t.every((i) => i < n));
}

/** Warp a donor so its points land on the target's: each target triangle samples the matching donor triangle. */
export function warp(src: Grey, from: Pt[], to: Pt[], tris: [number, number, number][]): Grey {
  const out = new Float32Array(W * H);
  const sample = (x: number, y: number) => {
    // Bilinear, holding the edge beyond the picture.
    const xc = Math.max(0, Math.min(W - 1.001, x)), yc = Math.max(0, Math.min(H - 1.001, y));
    const x0 = Math.floor(xc), y0 = Math.floor(yc), fx = xc - x0, fy = yc - y0;
    const d = src.data, i = y0 * W + x0;
    return (d[i]! * (1 - fx) + d[i + 1]! * fx) * (1 - fy) + (d[i + W]! * (1 - fx) + d[i + W + 1]! * fx) * fy;
  };
  for (const [ia, ib, ic] of tris) {
    const a = to[ia]!, b = to[ib]!, c = to[ic]!;
    const sa = from[ia]!, sb = from[ib]!, sc = from[ic]!;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
      const w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      out[y * W + x] = sample(u * sa[0] + v * sb[0] + w * sc[0], u * sa[1] + v * sb[1] + w * sc[1]);
    }
  }
  return { data: out };
}

/** Fill a polygon into a mask, then soften its edge by `soft` pixels. */
export function mask(poly: Pt[], soft: number): Float32Array {
  const m = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const yc = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i]!, q = poly[(i + 1) % poly.length]!;
      if ((p[1] <= yc) !== (q[1] <= yc)) xs.push(p[0] + ((yc - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k]! - 0.5)); x <= Math.min(W - 1, Math.floor(xs[k + 1]! - 0.5)); x++) m[y * W + x] = 1;
    }
  }
  if (soft > 0) blur(m, Math.round(soft / 2), 3);
  return m;
}

/** A box blur, run a few times to come near a Gaussian. Mutates. */
export function blur(m: Float32Array, r: number, passes: number): void {
  const tmp = new Float32Array(W * H);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      let s = 0;
      for (let x = -r; x <= r; x++) s += m[y * W + Math.max(0, Math.min(W - 1, x))]!;
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = s / (2 * r + 1);
        s += m[y * W + Math.min(W - 1, x + r + 1)]! - m[y * W + Math.max(0, x - r)]!;
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += tmp[Math.max(0, Math.min(H - 1, y)) * W + x]!;
      for (let y = 0; y < H; y++) {
        m[y * W + x] = s / (2 * r + 1);
        s += tmp[Math.min(H - 1, y + r + 1) * W + x]! - tmp[Math.max(0, y - r) * W + x]!;
      }
    }
  }
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** The parts of the picture each donor can give: the hair and the top of the head, the whiskers and lower face, and the coat. */
export function regions(s: Pt[]) {
  const P = (n: PointName) => s[I[n]]!;
  const fore = (side: 'L' | 'R') => lerp(P(side === 'L' ? 'templeL' : 'templeR'), P(side === 'L' ? 'browL' : 'browR'), 0.35);
  const hair: Pt[] = [[0, 0], [W, 0], [W, P('cheekR')[1]], [P('cheekR')[0] + 6, P('cheekR')[1]], P('templeR'), fore('R'), fore('L'), P('templeL'), [P('cheekL')[0] - 6, P('cheekL')[1]], [0, P('cheekL')[1]]];
  // From under the eyes, round the sides of the nose, down past the jaw and the neck to the collar: room for any beard.
  const under = (e: Pt, c: Pt) => lerp(e, c, 0.15).map((v, k) => v + (k === 1 ? 10 : 0)) as Pt;
  const beardFoot = Math.max(P('beard')[1], P('chin')[1]) + 8;
  const neckAt = (n: Pt) => (beardFoot > n[1] ? n : [n[0], beardFoot - 2] as Pt);
  const whiskers: Pt[] = [
    [P('cheekL')[0] - 8, P('cheekL')[1] + 4], under(P('eyeL'), P('cheekL')), lerp(P('noseL'), P('eyeL'), 0.25), lerp(P('noseR'), P('eyeR'), 0.25), under(P('eyeR'), P('cheekR')), [P('cheekR')[0] + 8, P('cheekR')[1] + 4],
    [P('jawR')[0] + 8, P('jawR')[1]], [neckAt(P('neckR'))[0] + 6, neckAt(P('neckR'))[1]], [P('beard')[0] + 14, beardFoot], [P('beard')[0] - 14, beardFoot], [neckAt(P('neckL'))[0] - 6, neckAt(P('neckL'))[1]], [P('jawL')[0] - 8, P('jawL')[1]],
  ];
  const coat: Pt[] = [[0, P('shoulderL')[1] - 20], P('shoulderL'), P('neckL'), lerp(P('neckL'), P('collar'), 0.6), P('collar'), lerp(P('neckR'), P('collar'), 0.6), P('neckR'), P('shoulderR'), [W, P('shoulderR')[1] - 20], [W, H], [0, H]];
  return { hair, whiskers, coat };
}

/** The bare skin of the upper face: brow, temples and cheeks, down to the nose. */
export function skinArea(s: Pt[]): Pt[] {
  const P = (n: PointName) => s[I[n]]!;
  return [P('templeL'), lerp(P('templeL'), P('templeR'), 0.5), P('templeR'), P('cheekR'), lerp(P('cheekR'), P('jawR'), 0.4), P('noseR'), P('noseL'), lerp(P('cheekL'), P('jawL'), 0.4), P('cheekL')];
}

/** Each donor's light and contrast in the middle of the face, so they can be matched. */
export function faceTone(img: Grey, s: Pt[]): { mean: number; sd: number } {
  const P = (n: PointName) => s[I[n]]!;
  const x0 = Math.round(P('eyeL')[0]), x1 = Math.round(P('eyeR')[0]);
  const y0 = Math.round(P('eyeL')[1] - 4), y1 = Math.round(P('mouthL')[1]);
  let n = 0, sum = 0, sum2 = 0;
  for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
    const v = img.data[y * W + x]!;
    n++; sum += v; sum2 += v * v;
  }
  const mean = n ? sum / n : 0.5;
  return { mean, sd: Math.sqrt(Math.max(1e-4, (n ? sum2 / n : 0.04) - mean * mean)) };
}

export interface FitDonor {
  id: string;
  img: Grey;
  points: Pt[];
}

/** Moves to the target face, each from -1 to 1. */
export interface FitShape {
  faceWidth?: number; faceLength?: number; jaw?: number; chin?: number;
  eyeSpacing?: number; browHeight?: number; noseLength?: number; noseWidth?: number; mouthWidth?: number;
}

export interface FitRecipe {
  /** How much of each donor is in the face. */
  face: Record<string, number>;
  hair: string;
  whiskers: string;
  coat: string;
  shape?: FitShape;
}

/** The target face: the donors' faces averaged, the head's top from the hair donor and the shoulders from the coat's, then moved by the sliders. */
export function targetShape(donors: Map<string, FitDonor>, r: FitRecipe): Pt[] {
  const al = new Map([...donors].map(([id, d]) => [id, aligned(d.points)]));
  const ws = Object.entries(r.face).filter(([id, w]) => al.has(id) && w > 0);
  const total = ws.reduce((s, [, w]) => s + w, 0) || 1;
  const first = al.values().next().value!;
  const mean: Pt[] = POINTS.map((_, i) => ws.length ? ws.reduce<Pt>((acc, [id, w]) => [acc[0] + (al.get(id)![i]![0] * w) / total, acc[1] + (al.get(id)![i]![1] * w) / total], [0, 0]) : first[i]!);
  const from = (id: string, names: PointName[]) => { const a = al.get(id); if (a) for (const n of names) mean[I[n]] = a[I[n]]!; };
  from(r.hair, ['crown']);
  from(r.whiskers, ['beard']);
  from(r.coat, ['collar', 'shoulderL', 'shoulderR']);
  const t = r.shape ?? {};
  const c = (v: number | undefined) => Math.max(-1, Math.min(1, Number.isFinite(v) ? v! : 0));
  const cx = EYE_MID[0];
  const out = (names: PointName[], k: number) => { for (const n of names) { const p = mean[I[n]]!; p[0] = cx + (p[0] - cx) * (1 + k); } };
  const down = (names: PointName[], dy: number) => { for (const n of names) mean[I[n]]![1] += dy; };
  out(['cheekL', 'cheekR', 'templeL', 'templeR', 'jawL', 'jawR'], 0.1 * c(t.faceWidth));
  down(['chin', 'jawL', 'jawR', 'mouthL', 'mouthR'], 8 * c(t.faceLength));
  down(['crown'], -8 * c(t.faceLength));
  out(['jawL', 'jawR'], 0.12 * c(t.jaw));
  down(['chin'], 6 * c(t.chin));
  out(['eyeL', 'eyeR'], 0.08 * c(t.eyeSpacing));
  down(['browL', 'browR'], -4 * c(t.browHeight));
  down(['noseTip', 'noseL', 'noseR'], 6 * c(t.noseLength));
  out(['noseL', 'noseR'], 0.25 * c(t.noseWidth));
  out(['mouthL', 'mouthR'], 0.18 * c(t.mouthWidth));
  return mean;
}

/** Put the face together, in greys, W by H. */
export function compose(donors: Map<string, FitDonor>, r: FitRecipe): Grey {
  const target = targetShape(donors, r);
  const to = [...target, ...FRAME];
  const tris = delaunay(to);
  const ids = [...donors.keys()];
  // Each donor warped to the target, its tone matched to the face mix's.
  const tones = new Map(ids.map((id) => [id, faceTone(donors.get(id)!.img, donors.get(id)!.points)]));
  const faceW = ids.map((id) => Math.max(0, r.face[id] ?? 0));
  const fw = faceW.reduce((s, w) => s + w, 0) || 1;
  const want = ids.reduce((acc, id, k) => ({ mean: acc.mean + (tones.get(id)!.mean * faceW[k]!) / fw, sd: acc.sd + (tones.get(id)!.sd * faceW[k]!) / fw }), { mean: 0, sd: 0 });
  const needed = new Set([...ids.filter((_, k) => faceW[k]! > 0), r.hair, r.whiskers, r.coat].filter((id) => donors.has(id)));
  const warped = new Map<string, Float32Array>();
  for (const id of needed) {
    const d = donors.get(id)!;
    const w = warp(d.img, sourcePoints(d.points), to, tris).data;
    const t = tones.get(id)!;
    const k = want.sd > 0 ? want.sd / t.sd : 1;
    for (let i = 0; i < w.length; i++) w[i] = Math.max(0, Math.min(1, want.mean + (w[i]! - t.mean) * k));
    warped.set(id, w);
  }
  const reg = regions(target);
  const layers: [Float32Array, string][] = [[mask(reg.hair, 22), r.hair], [mask(reg.coat, 18), r.coat], [mask(reg.whiskers, 14), r.whiskers]];
  // The light falls differently in every studio. Where a part lies over the skin of the cheeks and brow, give it
  // the broad light and shade of the mixed face, keeping only its own fine detail, so no cheek is lit from two sides.
  const base = new Float32Array(W * H);
  ids.forEach((id, k) => { const w = warped.get(id); if (w && faceW[k]! > 0) for (let i = 0; i < W * H; i++) base[i] = base[i]! + (w[i]! * faceW[k]!) / fw; });
  const skin = mask(skinArea(target), 16);
  const broad = (m: Float32Array) => { const c = m.slice(); blur(c, 9, 3); return c; };
  const baseBroad = broad(base);
  for (const id of new Set(layers.map(([, id]) => id))) {
    const w = warped.get(id);
    if (!w || (r.face[id] ?? 0) >= fw * 0.999) continue;
    const own = broad(w);
    for (let i = 0; i < W * H; i++) w[i] = Math.max(0, Math.min(1, w[i]! + (baseBroad[i]! - own[i]!) * skin[i]!));
  }
  const out = new Float32Array(W * H);
  const blend = new Float32Array(ids.length);
  for (let i = 0; i < W * H; i++) {
    for (let k = 0; k < ids.length; k++) blend[k] = faceW[k]! / fw;
    for (const [m, id] of layers) {
      const a = m[i]!;
      if (a <= 0) continue;
      for (let k = 0; k < ids.length; k++) blend[k] = blend[k]! * (1 - a) + (ids[k] === id ? a : 0);
    }
    let v = 0;
    for (let k = 0; k < ids.length; k++) if (blend[k]! > 0) v += blend[k]! * (warped.get(ids[k]!)?.[i] ?? 0);
    out[i] = v;
  }
  return { data: out };
}

/** A small, fast, seeded generator. */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Finish {
  /** 0 a cool silver print, 1 the warm brown of albumen. */
  tone: number;
  /** Grain, 0 to 1. */
  grain: number;
  /** An oval vignette, as on a carte de visite. */
  oval: boolean;
  seed: number;
}

export const DEFAULT_FINISH: Finish = { tone: 0.6, grain: 0.35, oval: true, seed: 1 };

/** The print: tone, grain and the oval, out to RGBA. */
export function print(g: Grey, f: Finish): Uint8ClampedArray {
  const out = new Uint8ClampedArray(W * H * 4);
  const rand = rng(f.seed);
  const dark: [number, number, number] = [26 + 14 * f.tone, 24 + 4 * f.tone, 24 - 8 * f.tone];
  const light: [number, number, number] = [236 + 6 * f.tone, 234 - 6 * f.tone, 228 - 30 * f.tone];
  const card: [number, number, number] = [236, 226, 204];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let v = g.data[i]! + (rand() - 0.5) * 0.12 * f.grain;
    v = Math.max(0, Math.min(1, v));
    // A gentle S-curve, as the paper gives.
    v = v * v * (3 - 2 * v) * 0.35 + v * 0.65;
    let rgb = [0, 1, 2].map((c) => dark[c]! + (light[c]! - dark[c]!) * v);
    if (f.oval) {
      const d = Math.hypot((x - W / 2) / (W * 0.46), (y - H * 0.47) / (H * 0.5));
      const a = Math.max(0, Math.min(1, (d - 0.86) / 0.14));
      rgb = rgb.map((c, k) => c + (card[k]! - c) * a);
    }
    out[i * 4] = rgb[0]!; out[i * 4 + 1] = rgb[1]!; out[i * 4 + 2] = rgb[2]!; out[i * 4 + 3] = 255;
  }
  return out;
}
