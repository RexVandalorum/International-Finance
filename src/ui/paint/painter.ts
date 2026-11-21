import type { PaintStyle } from '../../sim/rail/player';
export type { PaintStyle };

// The portrait painter. No learned model, nothing fetched: a few old
// image-processing tricks, applied the way a painter works. Block in the
// masses (an edge-keeping Kuwahara filter), then lay curved strokes that
// follow the forms, big brushes first and small ones where the detail is;
// pull the colours toward an earth palette; and age the picture: canvas weave,
// a warm varnish, a darkened edge and a fine net of cracks. The same sitter
// and settings always paint the same picture.

export interface Img {
  width: number;
  height: number;
  /** RGBA, row by row. */
  data: Uint8ClampedArray;
}


export interface PaintSettings {
  /** Brush size, 0.5 to 2: 1 is the usual. */
  stroke: number;
  /** How much fine work over the masses, 0 to 1. */
  detail: number;
  /** How strongly the colours go to the period palette, 0 to 1. */
  palette: number;
  /** How old the picture looks: varnish, darkening and cracks, 0 to 1. */
  age: number;
  style: PaintStyle;
  seed: number;
}

export const DEFAULT_PAINT: PaintSettings = { stroke: 1, detail: 0.6, palette: 0.5, age: 0.5, style: 'academic', seed: 1 };

/** The three manners, from the smooth finish of the academies to the loose handling of a sketch. */
export const STYLES: Record<PaintStyle, { label: string; blend: number; length: number; jitter: number; passes: number }> = {
  academic: { label: 'Academic: smooth, finished, the strokes hidden', blend: 0.55, length: 0.7, jitter: 0.15, passes: 3 },
  romantic: { label: 'Romantic: rich and dark, the strokes soft', blend: 0.75, length: 1, jitter: 0.25, passes: 3 },
  loose: { label: 'Loose: a sketch in oils, every stroke showing', blend: 0.95, length: 1.4, jitter: 0.4, passes: 2 },
};

/** Earth colours of a portrait painter's box: the umbers and siennas, ochres, lead white, ivory black, a vermilion and a little blue. */
export const PERIOD_PALETTE: [number, number, number][] = [
  [28, 22, 18], [52, 38, 28], [86, 58, 38], [122, 82, 50], [150, 104, 64], [176, 132, 84], [204, 166, 116],
  [226, 198, 156], [240, 224, 196], [110, 46, 34], [150, 70, 48], [196, 120, 92], [222, 168, 140],
  [58, 64, 66], [92, 96, 90], [134, 128, 110], [70, 54, 60], [40, 48, 58],
];

/** A small, fast, seeded generator, so every painting of the same sitter is the same. */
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

export function blank(width: number, height: number, rgb: [number, number, number] = [0, 0, 0]): Img {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = rgb[0];
    data[i * 4 + 1] = rgb[1];
    data[i * 4 + 2] = rgb[2];
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

const lum = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Kuwahara: each pixel takes the mean of the calmest of the four squares around it, so flat masses form and edges stay sharp. */
export function kuwahara(src: Img, radius: number): Img {
  const { width: w, height: h, data } = src;
  const r = Math.max(1, Math.round(radius));
  // Summed-area tables of colour and of luminance squared, for constant-time sums over any box.
  const W = w + 1;
  const sum = [new Float64Array(W * (h + 1)), new Float64Array(W * (h + 1)), new Float64Array(W * (h + 1))];
  const sumL = new Float64Array(W * (h + 1));
  const sumL2 = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l = lum(data[i]!, data[i + 1]!, data[i + 2]!);
      const k = (y + 1) * W + (x + 1);
      for (let c = 0; c < 3; c++) sum[c]![k] = data[i + c]! + sum[c]![k - 1]! + sum[c]![k - W]! - sum[c]![k - W - 1]!;
      sumL[k] = l + sumL[k - 1]! + sumL[k - W]! - sumL[k - W - 1]!;
      sumL2[k] = l * l + sumL2[k - 1]! + sumL2[k - W]! - sumL2[k - W - 1]!;
    }
  }
  const box = (t: Float64Array, x0: number, y0: number, x1: number, y1: number) => t[y1 * W + x1]! - t[y0 * W + x1]! - t[y1 * W + x0]! + t[y0 * W + x0]!;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = Infinity;
      let mean: [number, number, number] = [0, 0, 0];
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        const xa = Math.max(0, Math.min(x, x + dx * r));
        const xb = Math.min(w, Math.max(x, x + dx * r) + 1);
        const ya = Math.max(0, Math.min(y, y + dy * r));
        const yb = Math.min(h, Math.max(y, y + dy * r) + 1);
        const n = (xb - xa) * (yb - ya);
        if (n <= 0) continue;
        const m = box(sumL, xa, ya, xb, yb) / n;
        const v = box(sumL2, xa, ya, xb, yb) / n - m * m;
        if (v < best) {
          best = v;
          mean = [box(sum[0]!, xa, ya, xb, yb) / n, box(sum[1]!, xa, ya, xb, yb) / n, box(sum[2]!, xa, ya, xb, yb) / n];
        }
      }
      const i = (y * w + x) * 4;
      out[i] = mean[0];
      out[i + 1] = mean[1];
      out[i + 2] = mean[2];
      out[i + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

/** The direction of the edges at each pixel, from a Sobel filter on the luminance: [gx, gy, strength]. */
function gradients(src: Img): Float32Array {
  const { width: w, height: h, data } = src;
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = lum(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
  const g = new Float32Array(w * h * 3);
  const at = (x: number, y: number) => L[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      const k = (y * w + x) * 3;
      g[k] = gx;
      g[k + 1] = gy;
      g[k + 2] = Math.hypot(gx, gy);
    }
  }
  return g;
}

/** Lay one round dab of paint, soft at its edge. Mutates the canvas. */
function dab(canvas: Img, cx: number, cy: number, radius: number, rgb: [number, number, number], alpha: number): void {
  const { width: w, height: h, data } = canvas;
  const r = Math.max(0.6, radius);
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d > 1) continue;
      const a = alpha * (d < 0.7 ? 1 : (1 - d) / 0.3);
      const i = (y * w + x) * 4;
      data[i] = data[i]! + (rgb[0] - data[i]!) * a;
      data[i + 1] = data[i + 1]! + (rgb[1] - data[i + 1]!) * a;
      data[i + 2] = data[i + 2]! + (rgb[2] - data[i + 2]!) * a;
    }
  }
}

const pixel = (img: Img, x: number, y: number): [number, number, number] => {
  const xi = Math.max(0, Math.min(img.width - 1, Math.round(x)));
  const yi = Math.max(0, Math.min(img.height - 1, Math.round(y)));
  const i = (yi * img.width + xi) * 4;
  return [img.data[i]!, img.data[i + 1]!, img.data[i + 2]!];
};

const diff = (a: [number, number, number], b: [number, number, number]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

/**
 * Curved strokes, coarse to fine. Each brush goes over the canvas on a grid; where the painting so far
 * differs from the sitter, it lays a stroke of the sitter's colour that bends along the forms, across
 * the edges rather than through them. Later, smaller brushes go only where there is detail to catch.
 */
export function strokes(masses: Img, s: PaintSettings, ground: [number, number, number] = [96, 70, 48], sitter: Img = masses): Img {
  const canvas = blank(masses.width, masses.height, ground);
  const style = STYLES[s.style];
  const rand = rng(s.seed);
  const unit = Math.max(masses.width, masses.height) / 100;
  const sizes = [5, 2.6, 1.4, 0.8, 0.5].slice(0, style.passes + 1 + Math.round(s.detail)).map((k) => k * unit * s.stroke);
  // The broad passes look at the masses; the fine ones at the sitter himself, for the eyes and the mouth.
  const gm = gradients(masses), gs = sitter === masses ? gm : gradients(sitter);
  sizes.forEach((r, pass) => {
    const fine = r < 2 * unit;
    const ref = fine ? sitter : masses;
    const g = fine ? gs : gm;
    const step = Math.max(1, Math.round(r * 1.1));
    // The first coat covers everything; after it, a brush goes only where it is needed.
    const threshold = pass === 0 ? -1 : (fine ? 34 : 50) - 24 * s.detail;
    const points: [number, number][] = [];
    for (let y = 0; y < ref.height; y += step) for (let x = 0; x < ref.width; x += step) points.push([x + (rand() - 0.5) * step, y + (rand() - 0.5) * step]);
    // Painted in a shuffled order, so no stroke lies on top of its neighbours in rows.
    for (let k = points.length - 1; k > 0; k--) {
      const j = Math.floor(rand() * (k + 1));
      [points[k], points[j]] = [points[j]!, points[k]!];
    }
    for (const [px, py] of points) {
      const want = pixel(ref, px, py);
      if (pass > 0 && diff(want, pixel(canvas, px, py)) < threshold) continue;
      // The colour varies a little from stroke to stroke, as mixed paint does.
      const j = style.jitter * 18;
      const col: [number, number, number] = [want[0] + (rand() - 0.5) * j, want[1] + (rand() - 0.5) * j, want[2] + (rand() - 0.5) * j];
      let x = px, y = py;
      let dx = 0, dy = 0;
      const len = Math.max(2, Math.round(r * 2.2 * style.length * (0.7 + rand() * 0.6)));
      for (let t = 0; t < len; t++) {
        dab(canvas, x, y, r * (1 - 0.35 * (t / len)), col, style.blend * (pass === 0 ? 0.9 : 0.8));
        const xi = Math.max(0, Math.min(ref.width - 1, Math.round(x)));
        const yi = Math.max(0, Math.min(ref.height - 1, Math.round(y)));
        const k = (yi * ref.width + xi) * 3;
        const mag = g[k + 2]!;
        if (mag < 1) {
          if (t === 0) { dx = rand() - 0.5; dy = rand() - 0.5; }
        } else {
          // Along the edge, at right angles to the gradient, bending no more than the brush allows.
          let nx = -g[k + 1]! / mag, ny = g[k]! / mag;
          if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
          dx = t === 0 ? nx : dx * 0.6 + nx * 0.4;
          dy = t === 0 ? ny : dy * 0.6 + ny * 0.4;
        }
        const m = Math.hypot(dx, dy) || 1;
        x += (dx / m) * r * 0.5;
        y += (dy / m) * r * 0.5;
        // A stroke stops where the colour under it changes: the brush has reached another form.
        if (t > 1 && diff(pixel(ref, x, y), want) > 90) break;
      }
    }
  });
  return canvas;
}

/** Move every colour part of the way to the nearest in the period palette. Mutates the image. */
export function toPalette(img: Img, amount: number, palette = PERIOD_PALETTE): void {
  if (amount <= 0) return;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let best = palette[0]!, bd = Infinity;
    for (const p of palette) {
      const e = (p[0] - d[i]!) ** 2 + (p[1] - d[i + 1]!) ** 2 + (p[2] - d[i + 2]!) ** 2;
      if (e < bd) { bd = e; best = p; }
    }
    d[i] = d[i]! + (best[0] - d[i]!) * amount;
    d[i + 1] = d[i + 1]! + (best[1] - d[i + 1]!) * amount;
    d[i + 2] = d[i + 2]! + (best[2] - d[i + 2]!) * amount;
  }
}

/** Age the picture: a canvas weave, a yellow-brown varnish, a darkened edge and fine cracks. Mutates the image. */
export function age(img: Img, amount: number, seed: number): void {
  const { width: w, height: h, data } = img;
  const rand = rng(seed * 7 + 3);
  // Cracks: the edges between cells around scattered points, as the paint film shrinks.
  const cell = Math.max(6, Math.round(Math.max(w, h) / 22));
  const gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 1;
  const sites: [number, number][] = [];
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) sites.push([(gx + rand()) * cell, (gy + rand()) * cell]);
  const crack = amount * 0.16;
  // Relief: the paint stands up from the canvas, so every ridge catches the light from the upper left.
  const L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = lum(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const ridge = (L[(y - 1) * w + x - 1]! - L[(y + 1) * w + x + 1]!) * 0.22;
        r += ridge; g += ridge; b += ridge;
      }
      // Weave: a faint grid of threads, with a little noise in it.
      const weave = 1 - 0.05 * (((x % 3) === 0 ? 1 : 0) + ((y % 3) === 0 ? 1 : 0)) * 0.5 - 0.02 * rand();
      r *= weave; g *= weave; b *= weave;
      // Varnish: warmer and darker, the blues gone to green-brown.
      const v = 0.25 * amount;
      r = r * (1 - v * 0.1) + 12 * v;
      g = g * (1 - v * 0.2) + 6 * v;
      b = b * (1 - v * 0.55);
      // The edge darkens, as on any old canvas.
      const ex = (x / w - 0.5) * 2, ey = (y / h - 0.45) * 2;
      const vig = 1 - Math.min(1, Math.max(0, Math.hypot(ex * 0.9, ey * 0.8) - 0.55)) * (0.45 + 0.3 * amount);
      r *= vig; g *= vig; b *= vig;
      // A crack where two cells meet.
      if (crack > 0) {
        const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
        let d1 = Infinity, d2 = Infinity;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const sx = gx + ox, sy = gy + oy;
          if (sx < 0 || sy < 0 || sx >= gw || sy >= gh) continue;
          const s = sites[sy * gw + sx]!;
          const d = Math.hypot(s[0] - x, s[1] - y);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        if (d2 - d1 < 0.7) {
          const k = 1 - crack * (1 - (d2 - d1) / 0.7);
          r *= k; g *= k; b *= k;
        }
      }
      data[i] = r; data[i + 1] = g; data[i + 2] = b;
    }
  }
}

/** Paint a sitter: block in, stroke, palette, age. Returns a new image the size of the sitter. */
export function paint(sitter: Img, s: PaintSettings = DEFAULT_PAINT): Img {
  const radius = Math.max(1, Math.round((Math.max(sitter.width, sitter.height) / 100) * (0.5 + 0.6 * s.stroke)));
  const masses = kuwahara(sitter, radius);
  const out = strokes(masses, s, [96, 70, 48], sitter);
  toPalette(out, s.palette * (s.style === 'romantic' ? 0.4 : 0.3));
  age(out, s.age, s.seed);
  return out;
}
