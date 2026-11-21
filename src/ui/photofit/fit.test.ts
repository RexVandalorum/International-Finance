import { describe, expect, it } from 'vitest';
import { DEFAULT_FIT } from '../../sim/rail/player';
import { DONORS } from './donors';
import { aligned, compose, delaunay, H, mask, POINTS, print, targetShape, W, warp, type FitDonor, type Pt } from './fit';
import { readFit } from '../paint/PortraitStudio';

/** A flat donor of one grey, with the first donor's points. */
const flat = (id: string, v: number, points: Pt[] = DONORS[0]!.points): FitDonor => ({ id, img: { data: new Float32Array(W * H).fill(v) }, points });

describe('the photofit', () => {
  it('has every donor marked at every point, inside the picture', () => {
    for (const d of DONORS) {
      expect(d.points).toHaveLength(POINTS.length);
      for (const [x, y] of d.points) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(W); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(H); }
      // Eyes level-ish and the right way round; the chin below the mouth, the mouth below the nose.
      const p = Object.fromEntries(POINTS.map((n, i) => [n, d.points[i]!]));
      expect(p.eyeR![0]).toBeGreaterThan(p.eyeL![0]);
      expect(p.chin![1]).toBeGreaterThan(p.mouthL![1]);
      expect(p.mouthL![1]).toBeGreaterThan(p.noseTip![1]);
    }
  });

  it('puts every donor’s eyes in the same place', () => {
    const a = aligned(DONORS[0]!.points), b = aligned(DONORS[2]!.points);
    const e = POINTS.indexOf('eyeL');
    expect(a[e]![0]).toBeCloseTo(b[e]![0], 5);
    expect(a[e]![1]).toBeCloseTo(b[e]![1], 5);
  });

  it('triangulates and warps a picture onto itself unchanged', () => {
    const pts: Pt[] = [[0, 0], [W, 0], [W, H], [0, H], [150, 180], [100, 100]];
    const tris = delaunay(pts);
    expect(tris.length).toBe(6);
    const img = { data: new Float32Array(W * H).map((_, i) => (i % W) / W) };
    const out = warp(img, pts, pts, tris);
    expect(out.data[180 * W + 150]).toBeCloseTo(150 / W, 2);
  });

  it('fills a soft mask inside a shape and leaves the outside empty', () => {
    const m = mask([[100, 100], [200, 100], [200, 200], [100, 200]], 8);
    expect(m[150 * W + 150]).toBeCloseTo(1, 3);
    expect(m[10 * W + 10]).toBe(0);
  });

  it('mixes the face by weight and takes each part from its own donor', () => {
    const donors = new Map([['a', flat('a', 0.2)], ['b', flat('b', 0.8)]]);
    // Faces of different greys are matched in tone to the mix, so a face all of one donor is that donor.
    const g = compose(donors, { face: { a: 1 }, hair: 'a', whiskers: 'a', coat: 'a' });
    expect(g.data[150 * W + 150]).toBeCloseTo(0.2, 2);
    const shape = targetShape(donors, { face: { a: 1 }, hair: 'a', whiskers: 'a', coat: 'a', shape: { noseLength: 1 } });
    const base = targetShape(donors, { face: { a: 1 }, hair: 'a', whiskers: 'a', coat: 'a' });
    const n = POINTS.indexOf('noseTip');
    expect(shape[n]![1]).toBeGreaterThan(base[n]![1]);
  });

  it('prints in warm tones with the oval mount at the corners', () => {
    const px = print({ data: new Float32Array(W * H).fill(0.5) }, { tone: 1, grain: 0, oval: true, seed: 1 });
    const mid = (180 * W + 150) * 4;
    expect(px[mid]!).toBeGreaterThan(px[mid + 2]!);
    expect(px[0]).toBe(236);
  });

  it('reads a photofit from a code, keeping only the donors the game has', () => {
    expect(readFit({ face: { gould: 0.4, nobody: 1 }, hair: 'nobody', whiskers: 'morgan', coat: 'carnegie', tone: 3 })).toMatchObject({ face: { gould: 0.4 }, hair: DEFAULT_FIT.hair, whiskers: 'morgan', coat: 'carnegie', tone: DEFAULT_FIT.tone });
    expect(readFit('rubbish')).toBeUndefined();
  });
});
