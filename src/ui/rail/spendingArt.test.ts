import { describe, expect, it } from 'vitest';
import { isPaintedSpendingArt, paintingArt, tileArt } from './spendingArt';

describe('spending art G5A–D', () => {
  it('prefers painted images for the six residence and society tiles', () => {
    const ids = ['rooms', 'townhouse', 'mansion', 'newport', 'opera', 'art'];
    const images = ids.map(id => tileArt(id));
    expect(new Set(images).size).toBe(ids.length);
    for (const image of images) {
      expect(image).toMatch(/^data:image\/webp;base64,/);
      expect(isPaintedSpendingArt(image)).toBe(true);
    }
    expect(tileArt('newport', 'brighton')).toBe(tileArt('newport', 'lenox'));
    expect(tileArt('opera', 'met')).toBe(tileArt('opera', 'drury'));
  });

  it('uses distinct painted images for all 24 series variants and uses authentic gallery reproductions', () => {
    const series: Record<string, string[]> = {
      yacht: ['launch', 'coastal', 'ocean'],
      railcar: ['business', 'palace', 'hotel'],
      trotters: ['saddle', 'pair', 'stable'],
      church: ['parsonage', 'chapel', 'brownstone', 'cathedral'],
      university: ['womens', 'institute', 'university', 'ivy'],
      charity: ['alms', 'hospital', 'asylum'],
      trip: ['saratoga', 'europe', 'nile', 'alaska'],
    };
    for (const [kind, choices] of Object.entries(series)) {
      const sources = choices.map(choice => tileArt(kind, choice));
      expect(new Set(sources).size).toBe(choices.length);
      for (const src of sources) {
        expect(src).toMatch(/^data:image\/webp;base64,/);
        expect(isPaintedSpendingArt(src)).toBe(true);
      }
    }
    const allPainted = ['rooms','townhouse','mansion','newport','opera','art'].map(id => tileArt(id));
    for (const kind of Object.keys(series)) {
      allPainted.push(...series[kind]!.map(choice => tileArt(kind, choice)));
    }
    expect(new Set(allPainted).size).toBe(30);
    expect(tileArt('yacht', 'unknown')).toBe(tileArt('yacht', 'coastal'));
    expect(tileArt('trip', 'unknown')).toBe(tileArt('trip', 'europe'));
    expect(tileArt('university', 'unknown')).toBe(tileArt('university', 'institute'));
    const gallery = ["mill","aristotle","selfportrait","pitcher","europa","halsman","grimaldi","blueboy","holyfamily","philip","colonna","more","slaveship","wheat","pastoral","eucharist","immaculate","cavalier"].map(paintingArt);
    expect(new Set(gallery).size).toBe(18);
    expect(new Set([...allPainted, ...gallery]).size).toBe(48);
    for (const source of gallery) {
      expect(source).toMatch(/^data:image\/webp;base64,/);
      expect(isPaintedSpendingArt(source)).toBe(true);
    }
    expect(paintingArt('unknown')).toBeUndefined();
    expect(tileArt('unknown')).toBeUndefined();
    expect(isPaintedSpendingArt(undefined)).toBe(false);
  });
});
