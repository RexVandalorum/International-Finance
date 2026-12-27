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

const JAPAN = 'japan-1881';
const japanIds = ['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto'];
describe('P5C2 approved Meiji Japan paintings', () => {
  it('resolves exactly the five approved Japanese baron identities in their campaign', () => {
    const assets = japanIds.map(id => historicalBaronPainting(id, JAPAN));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(5);
    expect(new Set([...assets, ...ids.map(id => historicalBaronPainting(id, TRUNK))]).size).toBe(16);
    for (const id of japanIds) {
      for (const scenario of [undefined, TRUNK, 'gateway-1847', 'constructor']) {
        expect(historicalBaronPainting(id, scenario)).toBeUndefined();
      }
    }
    for (const id of [...ids, 'yanosuke', 'amamiya', 'toho', 'unlisted']) {
      expect(historicalBaronPainting(id, JAPAN)).toBeUndefined();
    }
  });
  it('renders every approved portrait at historical picker, biography, personal and officer sizes', () => {
    for (const id of japanIds) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: JAPAN, size, mount: size >= 84, label: id }));
        expect(html).toContain(historicalBaronPainting(id, JAPAN)!);
        expect(html).toContain(`alt="${id}"`);
        expect(html).not.toContain('grayscale');
      }
      const html = renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId: JAPAN, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 }));
      expect(html).toContain(historicalBaronPainting(id, JAPAN)!);
    }
  });
  it('preserves stock fallback for other Japanese figures, missing context, and custom portraits', () => {
    const unapproved = { id: 'yanosuke', size: 32 };
    expect(renderToStaticMarkup(createElement(BaronPortrait, { ...unapproved, scenarioId: JAPAN })))
      .toBe(renderToStaticMarkup(createElement(BaronPortrait, unapproved)));
    for (const id of japanIds) {
      const legacy = renderToStaticMarkup(createElement(BaronPortrait, { id, size: 32 }));
      expect(legacy).not.toContain(historicalBaronPainting(id, JAPAN)!);
      expect(legacy).toBe(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: TRUNK, size: 32 })));
    }
    const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: JAPAN, size: 30 }))).toContain('data:image/png;base64,abc');
  });
});

const GERMANY = 'germany-1844';
const germanyIds = ['borsig', 'hansemann', 'harkort', 'mevissen'];
describe('P5C3 approved German historical paintings', () => {
  it('keeps all 20 approved paintings distinct and campaign-scoped', () => {
    const assets = germanyIds.map(id => historicalBaronPainting(id, GERMANY));
    expect(assets.every(Boolean)).toBe(true);
    expect(new Set(assets).size).toBe(4);
    expect(new Set([...assets, ...ids.map(id => historicalBaronPainting(id, TRUNK)), ...japanIds.map(id => historicalBaronPainting(id, JAPAN))]).size).toBe(20);
    for (const id of germanyIds) {
      for (const scenario of [undefined, JAPAN, TRUNK, 'railway-mania-1844', 'constructor']) {
        expect(historicalBaronPainting(id, scenario)).toBeUndefined();
      }
    }
    for (const id of [...ids, ...japanIds, 'krupp', 'bleichroder', 'unlisted']) {
      expect(historicalBaronPainting(id, GERMANY)).toBeUndefined();
    }
  });
  it('renders each German portrait in picker, biography, personal and player officer sizes', () => {
    for (const id of germanyIds) {
      for (const size of [28, 30, 32, 50, 84, 110]) {
        const html = renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: GERMANY, size, mount: size >= 84, label: id }));
        expect(html).toContain(historicalBaronPainting(id, GERMANY)!);
        expect(html).toContain(`alt="${id}"`);
        expect(html).not.toContain('grayscale');
      }
      expect(renderToStaticMarkup(createElement(PlayerPortrait, { scenarioId: GERMANY, me: { baron: id, name: id, portrait: DEFAULT_PORTRAIT }, size: 30 })))
        .toContain(historicalBaronPainting(id, GERMANY)!);
    }
  });
  it('preserves legacy faces for unapproved figures and custom players', () => {
    const unapproved = { id: 'krupp', size: 32 };
    expect(renderToStaticMarkup(createElement(BaronPortrait, { ...unapproved, scenarioId: GERMANY })))
      .toBe(renderToStaticMarkup(createElement(BaronPortrait, unapproved)));
    for (const id of germanyIds) {
      const legacy = renderToStaticMarkup(createElement(BaronPortrait, { id, size: 32 }));
      expect(legacy).not.toContain(historicalBaronPainting(id, GERMANY)!);
      expect(legacy).toBe(renderToStaticMarkup(createElement(BaronPortrait, { id, scenarioId: JAPAN, size: 32 })));
    }
    const me = { name: 'Custom', portrait: { ...DEFAULT_PORTRAIT, photo: { src: 'data:image/png;base64,abc', zoom: 1, x: 0, y: 0 } } };
    expect(renderToStaticMarkup(createElement(PlayerPortrait, { me, scenarioId: GERMANY, size: 30 }))).toContain('data:image/png;base64,abc');
  });
});
