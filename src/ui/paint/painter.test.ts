import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { blank, DEFAULT_PAINT, kuwahara, paint, toPalette, type Img } from './painter';
import { colourPhoto, portraitKey, settingsOf } from './raster';
import { colour, layout, shade, sitterSvg } from './sitter';
import { readCode, portraitCode } from './PortraitStudio';

/** A test sitter: a light oval on a dark ground, with a dark bar for the eyes. */
function sitter(w = 60, h = 72): Img {
  const img = blank(w, h, [60, 45, 30]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.hypot((x - w / 2) / (w * 0.25), (y - h * 0.45) / (h * 0.3)) < 1) { img.data[i] = 225; img.data[i + 1] = 190; img.data[i + 2] = 160; }
    if (Math.abs(y - h * 0.4) < 2 && Math.abs(x - w / 2) < w * 0.15) { img.data[i] = 30; img.data[i + 1] = 20; img.data[i + 2] = 15; }
  }
  return img;
}

const at = (img: Img, x: number, y: number) => { const i = (y * img.width + x) * 4; return [img.data[i]!, img.data[i + 1]!, img.data[i + 2]!]; };

describe('the painter', () => {
  it('paints the same sitter the same way every time, and differently at another sitting', () => {
    const a = paint(sitter(), DEFAULT_PAINT);
    const b = paint(sitter(), DEFAULT_PAINT);
    const c = paint(sitter(), { ...DEFAULT_PAINT, seed: 2 });
    expect(a.width).toBe(60);
    expect(a.height).toBe(72);
    expect(Array.from(a.data)).toEqual(Array.from(b.data));
    expect(Array.from(a.data)).not.toEqual(Array.from(c.data));
  });

  it('keeps the light face light and the dark ground dark', () => {
    for (const style of ['academic', 'romantic', 'loose'] as const) {
      const out = paint(sitter(), { ...DEFAULT_PAINT, style });
      const face = at(out, 30, 36), ground = at(out, 4, 66);
      expect(face[0]!).toBeGreaterThan(150);
      expect(ground[0]!).toBeLessThan(100);
    }
  });

  it('leaves a flat field flat in the block-in', () => {
    const k = kuwahara(blank(20, 20, [100, 120, 140]), 3);
    expect(at(k, 10, 10)).toEqual([100, 120, 140]);
  });

  it('moves colours toward the earth palette', () => {
    const img = blank(2, 2, [0, 0, 255]);
    toPalette(img, 1);
    expect(img.data[2]!).toBeLessThan(100);
  });
});

describe('the sitter', () => {
  it('builds an SVG of the requested size', () => {
    const svg = sitterSvg(DEFAULT_PORTRAIT, 240);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('width="240" height="288"');
  });

  it('will not put anything but a colour into the picture', () => {
    const svg = sitterSvg({ ...DEFAULT_PORTRAIT, tune: { skin: '"/><script>alert(1)</script>' } });
    expect(svg).not.toContain('script');
    expect(colour('#abcdef', '#000000')).toBe('#abcdef');
    expect(colour('red', '#000000')).toBe('#000000');
  });

  it('moves the features with the sliders, and clamps them', () => {
    const base = layout(DEFAULT_PORTRAIT);
    expect(layout({ ...DEFAULT_PORTRAIT, tune: { faceWidth: 1 } }).w).toBeGreaterThan(base.w);
    expect(layout({ ...DEFAULT_PORTRAIT, tune: { noseLength: 1 } }).nose).toBeGreaterThan(base.nose);
    expect(layout({ ...DEFAULT_PORTRAIT, tune: { faceWidth: 99 } }).w).toBe(layout({ ...DEFAULT_PORTRAIT, tune: { faceWidth: 1 } }).w);
    expect(shade('#808080', -1)).toBe('#000000');
    expect(shade('#808080', 1)).toBe('#ffffff');
  });
});

describe('photographs and saved portraits', () => {
  it('colours a grey photograph as flesh inside the face and ground outside it', () => {
    const img = blank(40, 48, [128, 128, 128]);
    colourPhoto(img, { face: { x: 0.5, y: 0.5, r: 0.2 }, colour: 1 }, DEFAULT_PORTRAIT);
    const face = at(img, 20, 24), edge = at(img, 1, 1);
    // Flesh is warm: more red than blue.
    expect(face[0]! - face[2]!).toBeGreaterThan(20);
    expect(face).not.toEqual(edge);
  });

  it('leaves a photograph alone at no colour', () => {
    const img = blank(4, 4, [128, 128, 128]);
    colourPhoto(img, { face: { x: 0.5, y: 0.5, r: 0.2 }, colour: 0 }, DEFAULT_PORTRAIT);
    expect(at(img, 2, 2)).toEqual([128, 128, 128]);
  });

  it('reads back a portrait code, and refuses rubbish', () => {
    const p = { ...DEFAULT_PORTRAIT, hair: 'wild' as const, tune: { jaw: 0.5 }, paint: { style: 'loose' as const } };
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toEqual({ ...p, photo: undefined });
    expect(readCode('not a code', DEFAULT_PORTRAIT)).toBeNull();
    const odd = btoa(JSON.stringify({ hair: 'mohawk', face: 7 }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ hair: DEFAULT_PORTRAIT.hair, face: DEFAULT_PORTRAIT.face });
  });

  it('keeps the painter settings in range and tells portraits apart', () => {
    const s = settingsOf({ ...DEFAULT_PORTRAIT, paint: { stroke: 50, detail: -3, style: 'cubist' as never } });
    expect(s.stroke).toBe(2);
    expect(s.detail).toBe(0);
    expect(s.style).toBe('academic');
    expect(portraitKey(DEFAULT_PORTRAIT)).not.toBe(portraitKey({ ...DEFAULT_PORTRAIT, hat: 'top' }));
  });
});
