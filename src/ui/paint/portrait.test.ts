import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BaronPortrait, baronSitter, hasBaronLikeness } from './BaronPortrait';
import { Likeness } from './Likeness';
import { readCode, portraitCode } from './PortraitStudio';

describe('saved portraits and the barons\' faces', () => {
  it('reads back a portrait code, and refuses rubbish', () => {
    const p = { ...DEFAULT_PORTRAIT, hair: 'wild' as const, tune: { jaw: 0.5 } };
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toMatchObject({ ...p, photo: undefined });
    expect(readCode('not a code', DEFAULT_PORTRAIT)).toBeNull();
    const odd = btoa(JSON.stringify({ hair: 'mohawk', face: 7 }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ hair: DEFAULT_PORTRAIT.hair, face: DEFAULT_PORTRAIT.face });
  });

  it('shows no old photograph or drawn face for a man of history without a painting', () => {
    for (const id of ['morgan', 'carnegie', 'huntington', 'thomson']) expect(baronSitter(id)).toBeUndefined();
    expect(hasBaronLikeness('morgan', 'pacific-race-1864')).toBe(false);
    const html = renderToStaticMarkup(createElement(BaronPortrait, { id: 'morgan', scenarioId: 'pacific-race-1864', label: 'J. P. Morgan' }));
    expect(html).not.toContain('<img');
    expect(html).toContain('JPM');
  });

  it('paints a baron a sandbox makes up, the same face every time', () => {
    const a = baronSitter('rival-3');
    expect(a?.painted).toBeDefined();
    expect(baronSitter('rival-3')).toEqual(a);
    expect(renderToStaticMarkup(createElement(BaronPortrait, { id: 'rival-3', label: 'A. Stranger' }))).toContain('painted-portrait-sitter');
  });

  it('paints an old save\'s drawn face or gallery sitter instead of showing it', () => {
    for (const p of [DEFAULT_PORTRAIT, { ...DEFAULT_PORTRAIT, sitter: 'morgan' }]) {
      const html = renderToStaticMarkup(createElement(Likeness, { p, label: 'Old Save' }));
      expect(html).toContain('painted-portrait-sitter');
      expect(html).not.toContain('svg');
      expect(html).not.toContain('.jpg');
    }
  });

  it('carries the print in a code, and drops a gallery sitter, for the gallery is gone', () => {
    const p = { ...DEFAULT_PORTRAIT, sitter: 'carnegie', print: { tone: 0.8, oval: true, mirror: true } };
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)).toMatchObject({ print: { tone: 0.8, oval: true, mirror: true } });
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)?.sitter).toBeUndefined();
    const odd = btoa(JSON.stringify({ sitter: 'nobody', print: { tone: 9 } }));
    expect(readCode(odd, DEFAULT_PORTRAIT)).toMatchObject({ print: { tone: undefined } });
  });
});
