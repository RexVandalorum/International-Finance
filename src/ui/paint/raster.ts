import type { Portrait, PortraitPhoto } from '../../sim/rail/player';
import { DEFAULT_PAINT, paint, type Img, type PaintSettings } from './painter';
import { BACKDROPS, COAT_TONES, colour, SKIN_TONES, sitterUrl } from './sitter';

// Between the painter and the page: put a sitter or a photograph on a canvas,
// paint it, and keep the picture so the same face is painted only once.

export const PAINT_WIDTH = 240;
export const PAINT_HEIGHT = 288;

export function settingsOf(p: Portrait): PaintSettings {
  const s = p.paint ?? {};
  const num = (v: number | undefined, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v!)) : d);
  return {
    stroke: num(s.stroke, 0.5, 2, DEFAULT_PAINT.stroke),
    detail: num(s.detail, 0, 1, DEFAULT_PAINT.detail),
    palette: num(s.palette, 0, 1, DEFAULT_PAINT.palette),
    age: num(s.age, 0, 1, DEFAULT_PAINT.age),
    style: s.style === 'romantic' || s.style === 'loose' ? s.style : 'academic',
    seed: Math.round(num(s.seed, 1, 1e6, DEFAULT_PAINT.seed)),
  };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => fail(new Error('The picture would not load.'));
    im.src = src;
  });
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d', { willReadFrequently: true })! };
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** A ramp from dark through a middle colour to light, as a painter would lay a black-and-white likeness in colour. */
function ramp(l: number, dark: [number, number, number], mid: [number, number, number], light: [number, number, number]): [number, number, number] {
  const a = l < 0.5 ? dark : mid, b = l < 0.5 ? mid : light, t = l < 0.5 ? l * 2 : (l - 0.5) * 2;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Colour a photograph by regions. Inside the marked face the greys become flesh, from shadow to the lit
 * cheek; outside, they become the ground and the coat. A photograph already in colour keeps more of its own.
 */
export function colourPhoto(img: Img, photo: Pick<PortraitPhoto, 'face' | 'colour'>, p: Portrait): void {
  const amount = Math.max(0, Math.min(1, photo.colour));
  if (amount <= 0) return;
  const skin = rgb(colour(p.tune?.skin, SKIN_TONES[p.skin] ?? SKIN_TONES[0]!));
  const back = rgb(colour(p.tune?.backdrop, BACKDROPS[0]!));
  const coat = rgb(colour(p.tune?.coat, COAT_TONES[0]!));
  const flesh: [[number, number, number], [number, number, number], [number, number, number]] = [[58, 34, 24], skin, [246, 228, 206]];
  const ground: [[number, number, number], [number, number, number], [number, number, number]] = [coat, back, [214, 190, 150]];
  const { width: w, height: h, data } = img;
  const fx = photo.face.x * w, fy = photo.face.y * h, fr = Math.max(4, photo.face.r * w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // How grey the pixel is: a colour photograph is coloured less.
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      const k = amount * Math.max(0, 1 - sat * 2.5);
      // The face, soft at its edge; the oval is taller than wide, as a head is.
      const d = Math.hypot((x - fx) / fr, (y - fy) / (fr * 1.3));
      const inFace = d < 0.85 ? 1 : d > 1.15 ? 0 : (1.15 - d) / 0.3;
      const a = ramp(l, ...flesh), c = ramp(l, ...ground);
      const t = [a[0] * inFace + c[0] * (1 - inFace), a[1] * inFace + c[1] * (1 - inFace), a[2] * inFace + c[2] * (1 - inFace)];
      data[i] = r + (t[0]! - r) * k;
      data[i + 1] = g + (t[1]! - g) * k;
      data[i + 2] = b + (t[2]! - b) * k;
    }
  }
}

/** What the painter looks at: the photograph, fitted and coloured, or the built sitter. */
export async function sitterImage(p: Portrait): Promise<Img> {
  const { g } = canvas(PAINT_WIDTH, PAINT_HEIGHT);
  if (p.photo) {
    const im = await loadImage(p.photo.src);
    // Cover the frame, then zoom and shift.
    const k = Math.max(PAINT_WIDTH / im.width, PAINT_HEIGHT / im.height) * Math.max(0.5, Math.min(3, p.photo.zoom || 1));
    const dw = im.width * k, dh = im.height * k;
    const ox = (PAINT_WIDTH - dw) / 2 - p.photo.x * (dw / 2), oy = (PAINT_HEIGHT - dh) / 2 - p.photo.y * (dh / 2);
    g.fillStyle = colour(p.tune?.backdrop, BACKDROPS[0]!);
    g.fillRect(0, 0, PAINT_WIDTH, PAINT_HEIGHT);
    g.drawImage(im, ox, oy, dw, dh);
    const data = g.getImageData(0, 0, PAINT_WIDTH, PAINT_HEIGHT);
    const img: Img = { width: PAINT_WIDTH, height: PAINT_HEIGHT, data: data.data };
    colourPhoto(img, p.photo, p);
    return img;
  }
  const im = await loadImage(sitterUrl(p, PAINT_WIDTH));
  g.drawImage(im, 0, 0, PAINT_WIDTH, PAINT_HEIGHT);
  const data = g.getImageData(0, 0, PAINT_WIDTH, PAINT_HEIGHT);
  return { width: PAINT_WIDTH, height: PAINT_HEIGHT, data: data.data };
}

export function toUrl(img: Img): string {
  const { c, g } = canvas(img.width, img.height);
  g.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  return c.toDataURL('image/png');
}

/** A short fingerprint of a portrait, photograph and all, for the cache. */
export function portraitKey(p: Portrait): string {
  const s = JSON.stringify(p);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${(h >>> 0).toString(36)}-${s.length}`;
}

const done = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

/** The finished painting as a data URI. Paintings are made one at a time, with a breath between, so the page stays live. */
export function paintedUrl(p: Portrait): Promise<string> {
  const key = portraitKey(p);
  const hit = done.get(key);
  if (hit) return hit;
  const job = queue.then(() => new Promise<void>((r) => setTimeout(r, 0))).then(async () => toUrl(paint(await sitterImage(p), settingsOf(p))));
  queue = job.catch(() => undefined);
  // Keep the last fifty pictures.
  if (done.size > 50) done.delete(done.keys().next().value!);
  done.set(key, job);
  job.catch(() => done.delete(key));
  return job;
}

/** Shrink a photograph the player gives to a small JPEG, so it fits in a saved game. */
export async function shrinkPhoto(file: Blob, longest = 360): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImage(url);
    const k = Math.min(1, longest / Math.max(im.width, im.height));
    const { c, g } = canvas(Math.round(im.width * k), Math.round(im.height * k));
    g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
