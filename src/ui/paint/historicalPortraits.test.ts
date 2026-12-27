import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BaronPortrait, baronSitter, historicalBaronPainting, unresolvedBaronIdentity } from './BaronPortrait';
import { PlayerPortrait } from './PlayerPortrait';
import { HISTORICAL_PHOTOS } from './photos';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';

const TRUNK = 'trunk-lines-1865';
const ids = ['vanderbilt','richmond','drew','thomson','garrett','lockwood','forbes','gould','fisk','scott','wh-vanderbilt'];
describe('P5C1 historical paintings', () => {
  it('resolves every approved pilot portrait by exact identity and campaign', () => {
    const assets = ids.map(id => historicalBaronPainting(id, TRUNK));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(11);
    expect(historicalBaronPainting('unlisted', TRUNK)).toBeUndefined();
    expect(historicalBaronPainting('gould')).toBeUndefined();
    expect(historicalBaronPainting('thomson', 'gateway-1847')).toBeUndefined();
    expect(historicalBaronPainting('forbes', 'railway-interest-1848')).toBeUndefined();
  });
  it('renders the new painting at picker, officer and mounted card sizes', () => {
    for (const size of [28, 30, 32, 50, 84, 110]) {
      const html = renderToStaticMarkup(createElement(BaronPortrait, { id: 'vanderbilt', scenarioId: TRUNK, size, mount: size >= 84, label: 'Cornelius Vanderbilt' }));
      expect(html).toContain(historicalBaronPainting('vanderbilt', TRUNK)!);
      expect(html).not.toContain(HISTORICAL_PHOTOS.vanderbilt);
      expect(html).not.toContain('grayscale');
      expect(html).toContain('Cornelius Vanderbilt');
    }
    expect(renderToStaticMarkup(createElement(BaronPortrait, { id: 'lockwood', scenarioId: TRUNK }))).toContain(historicalBaronPainting('lockwood', TRUNK)!);
  });
  it('keeps legacy photos, fallbacks and reservations while preventing a collision', () => {
    expect(baronSitter('forbes').photo?.src).toBe(HISTORICAL_PHOTOS.forbes);
    expect(Object.keys(HISTORICAL_PHOTOS)).toHaveLength(28);
    for (const scenarioId of ['railway-interest-1848', undefined]) {
      expect(unresolvedBaronIdentity('forbes', scenarioId)).toBe(true);
      const html = renderToStaticMarkup(createElement(BaronPortrait, { id: 'forbes', scenarioId, label: 'James Staats Forbes' }));
      expect(html).not.toContain('<img');
      expect(html).toContain('JSF');
    }
    expect(renderToStaticMarkup(createElement(BaronPortrait, { id: 'forbes', scenarioId: 'gateway-1847' }))).toContain(HISTORICAL_PHOTOS.forbes);
    expect(renderToStaticMarkup(createElement(BaronPortrait, { id: 'vanderbilt', scenarioId: 'ny-central-1853' }))).toContain(HISTORICAL_PHOTOS.vanderbilt);
  });
  it('threads the historical identity into the player face without touching custom designs', () => {
    const markup = renderToStaticMarkup(createElement(PlayerPortrait, { me: { baron: 'vanderbilt', name: 'Cornelius Vanderbilt', portrait: DEFAULT_PORTRAIT }, scenarioId: TRUNK, size: 30 }));
    expect(markup).toContain(historicalBaronPainting('vanderbilt', TRUNK)!);
    const me = { name: 'Custom', portrait: {...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    const custom = renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: TRUNK, size: 30 }));
    expect(custom).toContain('data:image/png;base64,abc');
  });
});
