// The land and water of the map painted as a picture, for the two painted map
// styles: a naturalist's watercolor, with hand-tinted states and soft washes,
// and a painted relief, with forest, prairie, brown hills and snow on the
// peaks. Everything is worked out from the same shapes the plain map draws, so
// the coasts, lakes and ranges fall exactly under the roads and towns. The
// picture is painted once for each country and style, and kept.

export type PaintStyle = 'watercolor' | 'relief';

export interface PaintInput {
  /** The map's size in map units. */
  width: number;
  height: number;
  /** The sea and the lakes, as SVG paths with any land cut out (even-odd). */
  water: string[];
  prairie: string;
  woods: string;
  mountains: { name: string; d: string }[];
  /** State and county lines, in map units. */
  stateLines: [number, number][][];
  /** The rivers, in map units, where they part one state from the next. */
  rivers: [number, number][][];
  /**
   * Where each state's name is written, in map units: a state is the land
   * around its name. A state in two pieces, as New York and Long Island, is
   * named twice.
   */
  seeds: { name: string; at: [number, number] }[];
  /** Paint the mountains, prairie and woods; without them only the land, the states and the water. */
  terrain: boolean;
}

type RGB = [number, number, number];

/** Ranges that stand high enough to hold snow; the rest are hill country. */
const HIGH = /Rocky|Sierra|Cascade|Wind River|Bitterroot|Wasatch|Uinta|Bighorn/;
const MIDDLE = /White Mountains|Adirondack|Lake District|Cumbrian|Cambrian|Coast Range/;
const FOLD = 1.7;
const rangeHeight = (name: string) => (HIGH.test(name) ? 1 : /Highlands|Grampian/.test(name) ? 0.84 : MIDDLE.test(name) ? 0.74 : 0.64);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function hash(x: number, y: number, salt: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
}

const TILE = 256;
/** A square of soft noise from 0 to 1 that meets itself on every side, so it can be sampled anywhere. */
function noiseTile(salt: number): Float32Array {
  const out = new Float32Array(TILE * TILE);
  const octaves = [32, 16, 8, 4];
  let total = 0;
  octaves.forEach((cell, o) => {
    const amp = 0.55 ** o;
    total += amp;
    const period = TILE / cell;
    for (let y = 0; y < TILE; y++) {
      const gy = y / cell, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < TILE; x++) {
        const gx = x / cell, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
        const at = (i: number, j: number) => hash(i % period, j % period, salt + o);
        const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
        out[y * TILE + x]! += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amp;
      }
    }
  });
  for (let i = 0; i < out.length; i++) out[i]! /= total;
  return out;
}

/** The tile at any point, with the corners blended. */
function sample(t: Float32Array, x: number, y: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const i0 = x0 & (TILE - 1), j0 = y0 & (TILE - 1), i1 = (i0 + 1) & (TILE - 1), j1 = (j0 + 1) & (TILE - 1);
  const a = t[j0 * TILE + i0]!, b = t[j0 * TILE + i1]!, c = t[j1 * TILE + i0]!, d = t[j1 * TILE + i1]!;
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** A box blur run three times over, near enough a gaussian; edges hold their value. */
function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  r = Math.max(1, Math.round(r));
  const a = Float32Array.from(src);
  const b = new Float32Array(src.length);
  const norm = 1 / (2 * r + 1);
  const pass = (from: Float32Array, to: Float32Array, n: number, lines: number, step: number, stride: number) => {
    for (let l = 0; l < lines; l++) {
      const base = l * stride, first = from[base]!, last = from[base + (n - 1) * step]!;
      let sum = first * (r + 1);
      for (let k = 1; k <= r; k++) sum += from[base + Math.min(n - 1, k) * step]!;
      for (let k = 0; k < n; k++) {
        to[base + k * step] = sum * norm;
        const add = k + r + 1 < n ? from[base + (k + r + 1) * step]! : last;
        const drop = k - r >= 0 ? from[base + (k - r) * step]! : first;
        sum += add - drop;
      }
    }
  };
  for (let i = 0; i < 3; i++) {
    pass(a, b, w, h, 1, w);
    pass(b, a, h, w, w, 1);
  }
  return a;
}

/**
 * A wide blur, worked at a quarter of the size and drawn back up: the result
 * is soft anyway, and it is sixteen times less work.
 */
function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const f = r >= 8 ? 4 : r >= 4 ? 2 : 1;
  if (f === 1) return boxBlur(src, w, h, r);
  const sw = Math.ceil(w / f), sh = Math.ceil(h / f);
  const small = new Float32Array(sw * sh);
  const count = new Float32Array(sw * sh);
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / f) * sw;
    for (let x = 0; x < w; x++) {
      const j = row + Math.floor(x / f);
      small[j]! += src[y * w + x]!;
      count[j]!++;
    }
  }
  for (let j = 0; j < small.length; j++) small[j]! /= count[j]!;
  const soft = boxBlur(small, sw, sh, r / f);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const gy = Math.min(sh - 1, Math.max(0, (y + 0.5) / f - 0.5)), y0 = Math.floor(gy), y1 = Math.min(sh - 1, y0 + 1), fy = gy - y0;
    for (let x = 0; x < w; x++) {
      const gx = Math.min(sw - 1, Math.max(0, (x + 0.5) / f - 0.5)), x0 = Math.floor(gx), x1 = Math.min(sw - 1, x0 + 1), fx = gx - x0;
      const a = soft[y0 * sw + x0]!, b = soft[y0 * sw + x1]!, c = soft[y1 * sw + x0]!, d = soft[y1 * sw + x1]!;
      out[y * w + x] = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
  }
  return out;
}

/**
 * How far each water pixel lies from the nearest land, in pixels: a chamfer
 * distance, near enough true, so that bands drawn by it run parallel to the
 * shore whatever its shape. Land is 0; the map's edges are not shore.
 */
function shoreDistance(water: Float32Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = water[i]! > 0.5 ? 1e9 : 0;
  const D = Math.SQRT2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i]!;
      if (!v) continue;
      if (x > 0) v = Math.min(v, d[i - 1]! + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w]! + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1]! + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1]! + D);
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i]!;
      if (!v) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1]! + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w]! + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1]! + D);
        if (x > 0) v = Math.min(v, d[i + w - 1]! + D);
      }
      d[i] = v;
    }
  }
  return d;
}

type Sheet = HTMLCanvasElement | OffscreenCanvas;
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** A canvas to paint on: off the screen in a worker, or in the page. */
function canvas(w: number, h: number): [Sheet, Pen] | null {
  if (typeof Path2D === 'undefined') return null;
  if (typeof OffscreenCanvas !== 'undefined') {
    const el = new OffscreenCanvas(w, h);
    const ctx = el.getContext('2d', { willReadFrequently: true });
    return ctx ? [el, ctx] : null;
  }
  if (typeof document === 'undefined') return null;
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d', { willReadFrequently: true });
  return ctx ? [el, ctx] : null;
}

/**
 * Paints the land and water for a style and returns it as a JPEG, or null
 * where there is no canvas to paint on (as in the tests).
 */
export async function paintMap(style: PaintStyle, g: PaintInput): Promise<Blob | null> {
  // About three million pixels: twice the map's own size on most maps.
  const S = Math.min(2, Math.sqrt(3_200_000 / (g.width * g.height)));
  const W = Math.round(g.width * S), H = Math.round(g.height * S), N = W * H;
  const c = canvas(W, H);
  if (!c) return null;
  const [el, ctx] = c;

  /** What a drawing covers, from 0 to 1, read from the red of white on black. */
  const mask = (draw: () => void): Float32Array => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(S, 0, 0, S, 0, 0);
    draw();
    const px = ctx.getImageData(0, 0, W, H).data;
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) out[i] = px[i * 4]! / 255;
    return out;
  };
  const fill = (d: string, rule: CanvasFillRule = 'nonzero') => { if (d) ctx.fill(new Path2D(d), rule); };

  const water = mask(() => { ctx.fillStyle = '#fff'; g.water.forEach((d) => fill(d, 'evenodd')); });
  const none = new Float32Array(N);
  const broad = noiseTile(7), fine = noiseTile(19);
  /** How far the noise pushes each pixel, in map units, worked out once for every shape. */
  let push: [Float32Array, Float32Array] | null = null;
  const pushField = (): [Float32Array, Float32Array] => {
    if (push) return push;
    const px = new Float32Array(N), py = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const u = x / S, v = y / S, i = y * W + x;
        px[i] = (sample(broad, u * 0.5 + 400, v * 0.5 + 90) - 0.5) * 6 + (sample(fine, u * 2 + 50, v * 2) - 0.5) * 2;
        py[i] = (sample(broad, u * 0.5 + 170, v * 0.5 + 333) - 0.5) * 6 + (sample(fine, u * 2, v * 2 + 80) - 0.5) * 2;
      }
    }
    return (push = [px, py]);
  };
  /** A shape pushed about by the noise, so that no range or forest keeps the draughtsman's outline. */
  const warp = (m: Float32Array, reach: number): Float32Array => {
    if (m === none) return m;
    const [px, py] = pushField();
    const out = new Float32Array(N);
    const k = reach * S;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const sx = Math.min(W - 1, Math.max(0, Math.round(x + px[i]! * k))), sy = Math.min(H - 1, Math.max(0, Math.round(y + py[i]! * k)));
        out[i] = m[sy * W + sx]!;
      }
    }
    return out;
  };
  const woods = warp(g.terrain && g.woods ? mask(() => { ctx.fillStyle = '#fff'; fill(g.woods); }) : none, 16);
  const prairie = warp(g.terrain && g.prairie ? mask(() => { ctx.fillStyle = '#fff'; fill(g.prairie); }) : none, 22);
  // Each range as high as it stands; where two meet, the higher.
  const hills = warp(g.terrain && g.mountains.length ? mask(() => {
    ctx.globalCompositeOperation = 'lighten';
    for (const m of g.mountains) {
      const v = Math.round(rangeHeight(m.name) * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      fill(m.d);
    }
  }) : none, 10);


  const img = ctx.createImageData(W, H);
  const out = img.data;
  const put = (i: number, [r, gr, b]: RGB) => {
    out[i * 4] = r; out[i * 4 + 1] = gr; out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
  };
  /** The relief's colour a fifth less intense: drawn a fifth of the way to its own grey. */
  const soften = ([r, gr, b]: RGB): RGB => {
    const grey = 0.3 * r + 0.59 * gr + 0.11 * b;
    return [r + (grey - r) * 0.2, gr + (grey - gr) * 0.2, b + (grey - b) * 0.2];
  };
  /** Noise at a pixel: broad (fields and forests), fine (texture) and grain (the brush). */
  const nBroad = (x: number, y: number) => 0.6 * sample(broad, x * 0.45 + 31, y * 0.45 + 7) + 0.4 * sample(fine, x * 1.1 + 101, y * 1.1 + 57);
  const nFine = (x: number, y: number) => sample(fine, x * 3.2, y * 3.2);
  const nGrain = (x: number, y: number) => sample(broad, x * 11 + 5, y * 11 + 9);

  if (style === 'relief') {
    const offshore = shoreDistance(water, W, H);
    const woodsSoft = blur(woods, W, H, 8 * S);
    const prairieSoft = blur(prairie, W, H, 12 * S);
    const dome = blur(hills, W, H, 11 * S);
    /** Long folds across the hill country, high along each crest. */
    const fold = (u: number, v: number) => 1 - Math.abs(2 * sample(broad, u * FOLD + 57, v * FOLD + 191) - 1);
    // The ground's height: domes over the ranges, broken into ridges.
    const height = new Float32Array(N);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, u = x / S, v = y / S;
        const ridge = 1 - Math.abs(2 * sample(fine, u * 1.6 + 13, v * 1.6 + 71) - 1);
        const crag = 1 - Math.abs(2 * nFine(u, v) - 1);
        height[i] = Math.max(0, dome[i]!) ** 1.3 * (0.12 + 0.5 * ridge ** 2 + 0.42 * crag ** 1.5) * (0.75 + 0.35 * fold(u, v)) + nFine(u, v) * 0.035;
      }
    }
    const lowland: RGB[] = [[96, 132, 58], [132, 156, 74]];
    const forest: RGB[] = [[40, 82, 36], [66, 106, 46]];
    const grass: RGB[] = [[198, 176, 110], [218, 198, 138]];
    const dry: RGB = [176, 146, 90];
    const ramp: [number, RGB][] = [[0, [118, 112, 62]], [0.2, [112, 82, 48]], [0.42, [86, 60, 38]], [0.58, [112, 92, 72]], [0.7, [150, 140, 130]], [0.78, [226, 230, 234]], [1, [255, 255, 255]]];
    const rampAt = (t: number): RGB => {
      for (let k = 1; k < ramp.length; k++) {
        if (t <= ramp[k]![0]) {
          const [t0, c0] = ramp[k - 1]!, [t1, c1] = ramp[k]!;
          return mix(c0, c1, (t - t0) / (t1 - t0));
        }
      }
      return ramp.at(-1)![1];
    };
    const shallow: RGB = [86, 146, 186], sea: RGB = [28, 70, 124];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, u = x / S, v = y / S;
        const nb = nBroad(u, v), nf = nFine(u, v), ng = nGrain(u, v);
        if (water[i]! > 0.5) {
          // Shallows along every shore, deepening offshore, the same width all round.
          const far = offshore[i]! / S;
          let col = mix(shallow, sea, smooth(1, 22, far + (nb - 0.5) * 6) * 0.9);
          col = mix(col, [190, 220, 230], smooth(2.5, 0.5, far) * 0.35);
          const ripple = 0.96 + 0.08 * ng;
          put(i, soften([col[0] * ripple, col[1] * ripple, col[2] * ripple]));
          continue;
        }
        let col = mix(lowland[0]!, lowland[1]!, clamp01(nb * 1.3 - 0.15));
        // Prairie: light brown grass, drier in patches.
        const pr = smooth(0.15, 0.85, prairieSoft[i]! + (nb - 0.5) * 0.6);
        if (pr > 0) col = mix(col, mix(mix(grass[0]!, grass[1]!, nf), dry, smooth(0.55, 0.75, nb) * 0.6), pr);
        // Woods: the great forests, and stands of trees scattered over the rest.
        const stands = g.terrain ? smooth(0.55, 0.66, sample(broad, u * 0.9 + 211, v * 0.9 + 3) + (nf - 0.5) * 0.18) * (1 - pr) * 0.85 : 0;
        const wd = Math.max(smooth(0.2, 0.8, woodsSoft[i]! + (nb - 0.5) * 0.7), stands);
        if (wd > 0) {
          const canopy = mix(forest[0]!, forest[1]!, nf);
          const k = 0.82 + 0.3 * ng;
          col = mix(col, [canopy[0] * k, canopy[1] * k, canopy[2] * k], wd);
        }
        // Hills and mountains: dark brown slopes, grey rock and snow on the peaks.
        // Hill country breaks into folds: bare brown along the crests, green and
        // wooded in the hollows between, so a range reads as ridges and valleys
        // and not one brown patch. The high ranges stand bare above the trees.
        const hm = smooth(0.08, 0.5, dome[i]! + (nb - 0.5) * 0.3);
        if (hm > 0) {
          // Fewer bare crests toward a range's edge, so it thins out into the lowland.
          const crest = fold(u, v) + (nf - 0.5) * 0.3 + (nb - 0.5) * 0.4 - (1 - smooth(0.2, 0.75, dome[i]!)) * 0.35;
          const bare = Math.max(smooth(0.55, 0.85, crest), smooth(0.72, 0.92, dome[i]!));
          const hollow = mix(mix(forest[0]!, forest[1]!, nf), col, 0.3);
          col = mix(col, mix(hollow, rampAt(clamp01(height[i]!)), bare), hm);
        }
        // Light from the north-west.
        const l = x > 0 ? height[i - 1]! : height[i]!, r = x < W - 1 ? height[i + 1]! : height[i]!;
        const t = y > 0 ? height[i - W]! : height[i]!, b = y < H - 1 ? height[i + W]! : height[i]!;
        const slope = ((l - r) + (t - b)) * S * 9;
        const shade = Math.max(0.55, Math.min(1.4, 1 + slope));
        put(i, soften([Math.min(255, col[0] * shade), Math.min(255, col[1] * shade), Math.min(255, col[2] * shade)]));
      }
    }
  } else {
    // Watercolor: each state in its own tint, laid on more heavily along its borders.
    const { lines, rivers, seeds } = borders(g, W, H, S, water, mask, ctx);
    const { label, tint } = states(W, H, water, lines, rivers, seeds, S);
    // The tints deepen towards every border, the rivers that are borders too.
    const band = blur(lines.map((v, i) => Math.max(v, rivers[i]!)), W, H, 3.5 * S);
    const offshore = shoreDistance(water, W, H);
    const paper: RGB = [245, 237, 216];
    /** Lay a wash over the paper: the darker of the two, as pigment does. A fifth lighter than at first. */
    const wash = (base: RGB, c: RGB, a: number): RGB => {
      a *= 0.8;
      return [base[0] * (1 - a * (1 - c[0] / 255)), base[1] * (1 - a * (1 - c[1] / 255)), base[2] * (1 - a * (1 - c[2] / 255))];
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, u = x / S, v = y / S;
        const nb = nBroad(u, v), nf = nFine(u, v), ng = nGrain(u, v);
        const grain = 0.97 + 0.05 * ng;
        let col: RGB = [paper[0] * grain, paper[1] * grain, paper[2] * grain];
        if (water[i]! > 0.5) {
          // Water: pale, with a blue band along every shore and engraved lines that follow it out,
          // each at the same distance from the shore all the way round.
          const far = offshore[i]! / S;
          col = wash(col, [150, 186, 204], 0.28 + 0.05 * (nb - 0.5));
          col = wash(col, [86, 140, 176], smooth(12, 0.5, far) * 0.55 * (0.85 + 0.3 * nf));
          for (const at of [3.2, 6.4, 9.6]) {
            const on = Math.max(0, 1 - (Math.abs(far - at) * S) / 0.9);
            if (on > 0) col = wash(col, [70, 110, 140], on * 0.34 * (1 - at / 14));
          }
          put(i, col);
          continue;
        }
        const k = label[i]!;
        if (k) {
          const edge = smooth(0.03, 0.3, band[i]! + (nf - 0.5) * 0.12);
          const a = (0.3 + 0.55 * edge) * (0.82 + 0.36 * nb) * (0.92 + 0.16 * ng);
          col = wash(col, tint[k]!, a);
        }
        // The terrain is drawn over the paint as symbols: hills, trees and tufts of grass.
        put(i, col);
      }
    }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.putImageData(img, 0, 0);
  if ('convertToBlob' in el) return el.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  return new Promise((done) => el.toBlob(done, 'image/jpeg', 0.9));
}

/**
 * The state lines and border rivers as masks, carried on to the water or line
 * they stop short of, and where each state's name is written, as a pixel.
 */
function borders(g: PaintInput, W: number, H: number, S: number, water: Float32Array, mask: (draw: () => void) => Float32Array, pen: Pen) {
  const N = W * H;
  const stroke = (ls: [number, number][][]) => mask(() => {
    pen.strokeStyle = '#fff';
    pen.lineWidth = 2.2;
    pen.lineJoin = 'round';
    pen.lineCap = 'round';
    pen.beginPath();
    for (const l of ls) l.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.stroke();
  });
  const lines = stroke(g.stateLines);
  const rivers = stroke(g.rivers);
  // A line drawn to a river or a shore may stop a little short of it, where
  // the river was eased off its towns or the shore worn: carry each end on
  // to the first water, line or river ahead, if there is one close by.
  const ahead = (l: [number, number][], river = false) => {
    const out: [number, number][][] = [];
    if (l.length < 2) return out;
    const cone = river ? 30 : 80, reach = river ? 16 : 40;
    for (const end of [l, [...l].reverse()]) {
      const [x0, y0] = end[0]!;
      const back = end.slice(1).find(([x, y]) => Math.hypot(x - x0, y - y0) >= 4) ?? end.at(-1)!;
      const heading = Math.atan2(y0 - back[1], x0 - back[0]);
      // The nearest water, line or river within a cone ahead of the end.
      let best: [number, number] | null = null, bestT = Infinity;
      for (let deg = -cone; deg <= cone; deg += 10) {
        const dx = Math.cos(heading + (deg * Math.PI) / 180), dy = Math.sin(heading + (deg * Math.PI) / 180);
        for (let t = 2; t <= Math.min(reach, bestT); t += 0.5) {
          const px = Math.round((x0 + dx * t) * S), py = Math.round((y0 + dy * t) * S);
          if (px < 0 || py < 0 || px >= W || py >= H) break;
          const i = py * W + px;
          // A river runs on to the water, line or river where its stretch of border ends.
          if (water[i]! > 0.5 || lines[i]! > 0.25 || rivers[i]! > 0.25) {
            if (t < bestT) { bestT = t; best = [x0 + dx * (t + 1), y0 + dy * (t + 1)]; }
            break;
          }
        }
      }
      if (best) out.push([[x0, y0], best]);
    }
    return out;
  };
  const reachLines = stroke(g.stateLines.flatMap((l) => ahead(l)));
  const reachRivers = stroke(g.rivers.flatMap((l) => ahead(l, true)));
  for (let i = 0; i < N; i++) {
    lines[i] = Math.max(lines[i]!, reachLines[i]!);
    rivers[i] = Math.max(rivers[i]!, reachRivers[i]!);
  }
  // A name off the edge of the map has no say: its state is painted as one without a name.
  const seeds = g.seeds.filter(({ at: [x, y] }) => x >= 0 && y >= 0 && x < g.width && y < g.height)
    .map(({ name, at: [x, y] }) => ({ name, at: Math.round(y * S) * W + Math.round(x * S) }));
  return { lines, rivers, seeds };
}

/** The states of a map as regions: for each pixel, the number of its state (from 1, in seed order), 0 for none. */
export interface StateRegions {
  W: number;
  H: number;
  /** Pixels to a map unit. */
  S: number;
  label: Int32Array;
  /** Each label's state name, by label number less one; undefined for a state whose name is off the map. */
  names: (string | undefined)[];
  water: Uint8Array;
}

/**
 * Works out which state each piece of land belongs to, the same way the
 * watercolor map tints them, at S pixels to the map unit. Null where there is
 * no canvas (as in the tests).
 */
export function stateRegions(g: PaintInput, S = 1): StateRegions | null {
  const W = Math.round(g.width * S), H = Math.round(g.height * S), N = W * H;
  const c = canvas(W, H);
  if (!c) return null;
  const [, ctx] = c;
  const mask = (draw: () => void): Float32Array => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.setTransform(S, 0, 0, S, 0, 0);
    draw();
    const px = ctx.getImageData(0, 0, W, H).data;
    const out = new Float32Array(N);
    for (let i = 0; i < N; i++) out[i] = px[i * 4]! / 255;
    return out;
  };
  const water = mask(() => { ctx.fillStyle = '#fff'; g.water.forEach((d) => { if (d) ctx.fill(new Path2D(d), 'evenodd'); }); });
  const { lines, rivers, seeds } = borders(g, W, H, S, water, mask, ctx);
  const { label } = states(W, H, water, lines, rivers, seeds, S);
  return { W, H, S, label, names: seeds.map((sd) => sd.name), water: Uint8Array.from(water, (v) => (v > 0.5 ? 1 : 0)) };
}

/** The tints a colourist kept in the pot for state maps. */
const TINTS: RGB[] = [[238, 140, 158], [240, 214, 96], [150, 200, 120], [242, 164, 88], [172, 152, 222]];

/**
 * Gives each state the land around its name: every name spreads over the land
 * at once, stopped by the state lines, the border rivers and the water, and
 * each piece of land goes to the name that reaches it first. Then each state
 * takes a tint no neighbour has.
 */
function states(W: number, H: number, water: Float32Array, lines: Float32Array, rivers: Float32Array, seeds: { name: string; at: number }[], S: number): { label: Int32Array; tint: RGB[] } {
  const N = W * H;
  const label = new Int32Array(N);
  const open = (i: number) => water[i]! < 0.5 && lines[i]! < 0.25 && rivers[i]! < 0.25;
  const queue = new Int32Array(N);
  let head = 0, tail = 0;
  seeds.forEach(({ name, at }) => {
    // Every piece of a state carries the state's own number.
    const n = seeds.findIndex((o) => o.name === name);
    // A name written over a river or a line starts from the nearest open ground.
    let start = -1;
    const x0 = at % W, y0 = Math.floor(at / W);
    for (let r = 0; r < 12 * S && start < 0; r++) {
      for (let dy = -r; dy <= r && start < 0; dy++) {
        for (let dx = -r; dx <= r && start < 0; dx++) {
          const x = x0 + dx, y = y0 + dy, i = y * W + x;
          if (x >= 0 && y >= 0 && x < W && y < H && open(i) && !label[i]) start = i;
        }
      }
    }
    if (start < 0) return;
    label[start] = n + 1;
    queue[tail++] = start;
  });
  while (head < tail) {
    const i = queue[head++]!;
    const k = label[i]!, x = i % W;
    if (x > 0 && !label[i - 1] && open(i - 1)) { label[i - 1] = k; queue[tail++] = i - 1; }
    if (x < W - 1 && !label[i + 1] && open(i + 1)) { label[i + 1] = k; queue[tail++] = i + 1; }
    if (i >= W && !label[i - W] && open(i - W)) { label[i - W] = k; queue[tail++] = i - W; }
    if (i < N - W && !label[i + W] && open(i + W)) { label[i + W] = k; queue[tail++] = i + W; }
  }
  /** The state nearest a piece of land, within a short sail, found by spreading out from its shore. */
  const seen = new Int32Array(N);
  let stamp = 0;
  const nearestState = (piece: Int32Array): number => {
    stamp++;
    let front = Array.from(piece);
    front.forEach((i) => (seen[i] = stamp));
    for (let step = 0; step < 40 * S && front.length; step++) {
      const next: number[] = [];
      for (const i of front) {
        const x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j < 0 || j >= N || seen[j] === stamp) continue;
          seen[j] = stamp;
          if (label[j]! > 0) return label[j]!;
          next.push(j);
        }
      }
      front = next;
    }
    return 0;
  };
  const atEdge = (i: number) => { const x = i % W; return x === 0 || x === W - 1 || i < W || i >= N - W; };
  // Land no name reached is one of two things. A broad stretch running off the
  // edge of the map is a state whose name is off the map, painted as one of its
  // own. Anything else is an island, or a scrap closed off between a line and a
  // river, and goes to the state nearest it.
  let ids = seeds.length;
  const pieces: Int32Array[] = [];
  for (let s = 0; s < N; s++) {
    if (label[s] || !open(s)) continue;
    head = 0; tail = 0;
    queue[tail++] = s;
    label[s] = -1;
    let edge = false;
    while (head < tail) {
      const i = queue[head++]!, x = i % W;
      edge ||= atEdge(i);
      if (x > 0 && !label[i - 1] && open(i - 1)) { label[i - 1] = -1; queue[tail++] = i - 1; }
      if (x < W - 1 && !label[i + 1] && open(i + 1)) { label[i + 1] = -1; queue[tail++] = i + 1; }
      if (i >= W && !label[i - W] && open(i - W)) { label[i - W] = -1; queue[tail++] = i - W; }
      if (i < N - W && !label[i + W] && open(i + W)) { label[i + W] = -1; queue[tail++] = i + W; }
    }
    if (edge && tail >= 300 * S * S) {
      ids++;
      for (let j = 0; j < tail; j++) label[queue[j]!] = ids;
    } else {
      pieces.push(queue.slice(0, tail));
    }
  }
  for (const piece of pieces) {
    const owner = nearestState(piece);
    // (A piece with no state near enough is left unpainted.)
    for (const i of piece) label[i] = owner || -1;
  }
  for (let i = 0; i < N; i++) if (label[i]! < 0) label[i] = 0;
  // Spread each state over the lines and rivers beside it, so the tints meet under them.
  for (let pass = 0; pass < Math.ceil(4 * S); pass++) {
    const next = Int32Array.from(label);
    for (let i = 0; i < N; i++) {
      if (label[i] || water[i]! >= 0.5) continue;
      const x = i % W;
      next[i] = (x > 0 && label[i - 1]) || (x < W - 1 && label[i + 1]) || (i >= W && label[i - W]) || (i < N - W && label[i + W]) || 0;
    }
    label.set(next);
  }
  // Which states touch, and how much land each has.
  const reach = Math.max(2, Math.round(3 * S));
  const touch = new Map<number, Set<number>>();
  const meet = (a: number, b: number) => {
    if (!a || !b || a === b) return;
    (touch.get(a) ?? touch.set(a, new Set()).get(a)!).add(b);
    (touch.get(b) ?? touch.set(b, new Set()).get(b)!).add(a);
  };
  const sizes = new Array<number>(ids + 1).fill(0);
  for (let i = 0; i < N; i++) sizes[label[i]!]!++;
  for (let y = 0; y < H - reach; y += 2) {
    for (let x = 0; x < W - reach; x += 2) {
      const i = y * W + x;
      meet(label[i]!, label[i + reach]!);
      meet(label[i]!, label[i + reach * W]!);
    }
  }
  // The largest states choose first; each takes the least used tint its neighbours have not.
  const tint: RGB[] = new Array(sizes.length);
  const used = TINTS.map(() => 0);
  const order = sizes.map((n, id) => [n, id] as const).filter(([n, id]) => id && n).sort((a, b) => b[0] - a[0]);
  for (const [, id] of order) {
    const taken = new Set([...(touch.get(id) ?? [])].map((n) => tint[n]).filter((t) => t));
    let best = -1;
    TINTS.forEach((t, k) => { if (!taken.has(t) && (best < 0 || used[k]! < used[best]!)) best = k; });
    if (best < 0) best = id % TINTS.length;
    used[best]!++;
    tint[id] = TINTS[best]!;
  }
  return { label, tint };
}
