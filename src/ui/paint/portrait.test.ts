import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { baronSitter } from './BaronPortrait';
import { HISTORICAL_PHOTOS } from './photos';
import { colour, layout, shade, sitterSvg } from './sitter';
import { readCode, portraitCode } from './PortraitStudio';
import { gallery, photoOf, SITTER_NAMES } from './sitters';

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

describe('saved portraits and the barons\' photographs', () => {
  it('reads back a portrait code, and refuses rubbish', () => {
    const p = { ...DEFAULT_PORTRAIT, hair: 'wild' as const, tune: { jaw: 0.5 } };
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toMatchObject({ ...p, photo: undefined });
    expect(readCode('not a code', DEFAULT_PORTRAIT)).toBeNull();
    const odd = btoa(JSON.stringify({ hair: 'mohawk', face: 7 }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ hair: DEFAULT_PORTRAIT.hair, face: DEFAULT_PORTRAIT.face });
  });

  it('shows barons from their photographs where there are any, and the rest drawn', () => {
    for (const id of ['gould', 'vanderbilt', 'drew', 'fisk', 'forbes', 'scott', 'wh-vanderbilt', 'huntington', 'holliday', 'cooke']) expect(baronSitter(id).photo?.src).toMatch(/^data:image\/jpeg;base64,/);
    expect(baronSitter('thomson').photo).toBeUndefined();
    expect(Object.keys(HISTORICAL_PHOTOS)).toHaveLength(28);
  });

  it('offers every photograph in the gallery, named, but none of the men in the scenario', () => {
    expect(Object.keys(HISTORICAL_PHOTOS).every((id) => SITTER_NAMES[id])).toBe(true);
    const all = gallery();
    expect(all).toHaveLength(Object.keys(HISTORICAL_PHOTOS).length);
    const some = gallery(['gould', 'vanderbilt']).map((s) => s.id);
    expect(some).not.toContain('gould');
    expect(some).not.toContain('vanderbilt');
    expect(some).toContain('morgan');
  });

  it('shows your own photograph before a sitter from the gallery', () => {
    expect(photoOf({ ...DEFAULT_PORTRAIT, sitter: 'morgan' })).toBe(HISTORICAL_PHOTOS.morgan);
    expect(photoOf({ ...DEFAULT_PORTRAIT, sitter: 'morgan', photo: { src: 'data:x', zoom: 1, x: 0, y: 0 } })).toBe('data:x');
    expect(photoOf(DEFAULT_PORTRAIT)).toBeUndefined();
  });

  it('carries the sitter and the print in a code, and drops a sitter the game does not have', () => {
    const p = { ...DEFAULT_PORTRAIT, sitter: 'carnegie', print: { tone: 0.8, oval: true, mirror: true } };
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toMatchObject({ sitter: 'carnegie', print: { tone: 0.8, oval: true, mirror: true } });
    const odd = btoa(JSON.stringify({ sitter: 'nobody', print: { tone: 9 } }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ sitter: undefined, print: { tone: undefined } });
  });
});
