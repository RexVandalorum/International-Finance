import { describe, expect, it } from 'vitest';
import { isPaintedSpendingArt, paintingArt, tileArt } from './spendingArt';

describe('spending art G5A', () => {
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

  it('retains artwork and distinct series choices for all remaining tiles and paintings', () => {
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
      expect(sources.every(Boolean)).toBe(true);
    }
    expect(tileArt('university', 'unknown')).toBe(tileArt('university', 'institute'));
    for (const name of ['aristotle','blueboy','cavalier','colonna','eucharist','europa','grimaldi','halsman','holyfamily','immaculate','mill','more','pastoral','philip','pitcher','selfportrait','slaveship','wheat']) {
      expect(paintingArt(name)).toMatch(/^data:image\/png;base64,/);
      expect(isPaintedSpendingArt(paintingArt(name))).toBe(false);
    }
    expect(tileArt('unknown')).toBeUndefined();
    expect(isPaintedSpendingArt(undefined)).toBe(false);
  });
});
