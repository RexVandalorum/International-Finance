import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { baronSitter } from './BaronPortrait';
import { HISTORICAL_PHOTOS } from './photos';
import { colour, layout, shade, sitterSvg } from './sitter';
import { readCode, portraitCode } from './PortraitStudio';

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
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toEqual({ ...p, photo: undefined });
    expect(readCode('not a code', DEFAULT_PORTRAIT)).toBeNull();
    const odd = btoa(JSON.stringify({ hair: 'mohawk', face: 7 }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ hair: DEFAULT_PORTRAIT.hair, face: DEFAULT_PORTRAIT.face });
  });

  it('shows barons from their photographs where there are any, and the rest drawn', () => {
    for (const id of ['gould', 'vanderbilt', 'drew', 'fisk', 'forbes', 'scott', 'wh-vanderbilt', 'huntington', 'holliday', 'cooke']) expect(baronSitter(id).photo?.src).toMatch(/^data:image\/jpeg;base64,/);
    expect(baronSitter('thomson').photo).toBeUndefined();
    expect(Object.keys(HISTORICAL_PHOTOS)).toHaveLength(28);
  });
});
