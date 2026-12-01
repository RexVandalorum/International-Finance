// The paper an old map is printed on: faint tide-marks and foxing over the
// whole sheet, and the grain of rag paper close up. Both are painted once
// into small images, the same every time, and laid over the map's base colour
// thinly enough that every line and name on it reads as before.

/** A number from 0 to 1 for a lattice point, the same every time. */
function hash(x: number, y: number, salt: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
}

/** Smooth noise from 0 to 1 at (x, y), wrapping every `period` lattice cells so that a tile meets itself. */
function valueNoise(x: number, y: number, salt: number, period: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const at = (i: number, j: number) => hash(((i % period) + period) % period, ((j % period) + period) % period, salt);
  const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d');
  return ctx ? [el, ctx] : null;
}

/**
 * The whole sheet's mottling, stretched over the map: broad stains where the
 * paper has darkened, a few paler patches, and a scatter of small foxing
 * spots. Transparent where the paper is clean.
 */
export function paperStains(width = 260, height = 200): string | null {
  const c = canvas(width, height);
  if (!c) return null;
  const [el, ctx] = c;
  const img = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let n = 0, amp = 1, total = 0;
      for (let o = 0; o < 4; o++) {
        const f = 2 ** o / 38;
        n += valueNoise(x * f, y * f, 11 + o, 1 << 20) * amp;
        total += amp;
        amp *= 0.55;
      }
      n /= total;
      // Darker where the noise runs high, a little paler where it runs low.
      const dark = Math.max(0, (n - 0.5) * 2.2);
      const pale = Math.max(0, (0.38 - n) * 1.6);
      const i = (y * width + x) * 4;
      if (dark >= pale) {
        img.data[i] = 110; img.data[i + 1] = 78; img.data[i + 2] = 38;
        img.data[i + 3] = Math.round(Math.min(1, dark) * 255);
      } else {
        img.data[i] = 255; img.data[i + 1] = 251; img.data[i + 2] = 238;
        img.data[i + 3] = Math.round(Math.min(1, pale) * 255);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  // Foxing: small rust-brown spots, soft at the edge.
  for (let k = 0; k < 26; k++) {
    const x = hash(k, 1, 91) * width, y = hash(k, 2, 91) * height, r = 0.6 + hash(k, 3, 91) * 1.8;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(140, 86, 40, 0.55)');
    g.addColorStop(1, 'rgba(140, 86, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return el.toDataURL('image/png');
}

/** The grain of the paper: a tile of fine speckle and a few fibres, which repeats without a seam. */
export function paperGrain(size = 256): string | null {
  const c = canvas(size, size);
  if (!c) return null;
  const [el, ctx] = c;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Speckle, over a faint cloudiness that wraps at the tile's edge.
      const cloud = valueNoise((x / size) * 8, (y / size) * 8, 5, 8);
      const speck = hash(x, y, 3);
      const v = (speck - 0.5) * 0.9 + (cloud - 0.5) * 0.7;
      const i = (y * size + x) * 4;
      if (v > 0) {
        img.data[i] = 70; img.data[i + 1] = 50; img.data[i + 2] = 25;
      } else {
        img.data[i] = 255; img.data[i + 1] = 252; img.data[i + 2] = 240;
      }
      img.data[i + 3] = Math.round(Math.min(1, Math.abs(v)) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  // Fibres: short faint strokes laid every which way, drawn again across each edge so the tile wraps.
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'round';
  for (let k = 0; k < 70; k++) {
    const x = hash(k, 7, 17) * size, y = hash(k, 8, 17) * size;
    const a = hash(k, 9, 17) * Math.PI, l = 3 + hash(k, 10, 17) * 9;
    ctx.strokeStyle = hash(k, 11, 17) > 0.5 ? 'rgba(90, 64, 30, 0.35)' : 'rgba(255, 252, 240, 0.5)';
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy);
        ctx.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5 + 1, y + dy + Math.sin(a) * l * 0.5 - 1, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l);
        ctx.stroke();
      }
    }
  }
  return el.toDataURL('image/png');
}
