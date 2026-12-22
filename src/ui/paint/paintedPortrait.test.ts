import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { DEFAULT_PAINTED_PORTRAIT, PAINTED_BACKDROPS, PAINTED_SITTERS, randomPaintedPortrait, readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { newRailGame } from '../../sim/rail/railGame';
import { parseSave, stringifySave } from '../../sim/rail/saveGame';
import { paintedLayers } from './paintedAssets';
import { GeneratedCharacterPortrait } from './GeneratedCharacterPortrait';
import { Likeness } from './Likeness';
import { portraitCode, readCode } from './PortraitStudio';

describe('versioned painted portrait system', () => {
  it('resolves every face and setting to actual embedded WebP artwork', () => {
    const images = new Set<string>();
    for (const sitter of PAINTED_SITTERS) for (const backdrop of PAINTED_BACKDROPS) {
      const layers = paintedLayers({ ...DEFAULT_PAINTED_PORTRAIT, sitter: sitter.id, backdrop: backdrop.id })!;
      expect(layers.sitter).toMatch(/^data:image\/webp;base64,/);
      expect(layers.backdrop).toMatch(/^data:image\/webp;base64,/);
      images.add(layers.sitter); images.add(layers.backdrop);
    }
    expect(images.size).toBe(18);
  });

  it('generates stable, varied NPC appearances without external RNG or role-linked faces', () => {
    const faces = new Set<string>(), settings = new Set<string>(), variants = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const key = 'person:' + i, p = randomPaintedPortrait(17, key);
      expect(p).toEqual(randomPaintedPortrait(17, key));
      expect(readPaintedPortrait(p)).toEqual(p);
      expect(randomPaintedPortrait(17, key, 'agent').sitter).toBe(p.sitter);
      expect(randomPaintedPortrait(17, key, 'officer').sitter).toBe(p.sitter);
      faces.add(p.sitter); settings.add(p.backdrop); variants.add(JSON.stringify(p));
    }
    expect(faces.size).toBe(12);
    expect(settings.size).toBe(6);
    expect(variants.size).toBeGreaterThan(150);
    expect(Array.from({length: 12}, (_,i) => randomPaintedPortrait(17, 'person:'+i)))
      .not.toEqual(Array.from({length: 12}, (_,i) => randomPaintedPortrait(18, 'person:'+i)));
  });

  it('preserves design in character codes, does not attach a previous photo, and rejects invalid designs', () => {
    const p = { ...DEFAULT_PORTRAIT, painted: randomPaintedPortrait(23, 'player', 'baron') };
    expect(readCode(portraitCode(p), { ...DEFAULT_PORTRAIT, photo: { src: 'data:x', zoom: 1, x: 0, y: 0 } })?.painted).toEqual(p.painted);
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)?.photo).toBeUndefined();
    expect(readPaintedPortrait({ ...p.painted, sitter: '../bad' })).toBeUndefined();
    expect(readPaintedPortrait({ ...p.painted, version: 99 })).toBeUndefined();
    expect(paintedLayers({ ...p.painted, backdrop: 'missing' })).toBeUndefined();
  });

  it('renders generated characters and legacy portraits without network requests', () => {
    const output = renderToStaticMarkup(createElement(GeneratedCharacterPortrait, { seed: 1, characterId: 'agent:x', role: 'agent', label: 'Agent' }));
    expect(output).toContain('painted-portrait-sitter');
    expect(output.match(/data:image\/webp;base64,/g)).toHaveLength(2);
    expect(renderToStaticMarkup(createElement(Likeness, { p: DEFAULT_PORTRAIT }))).not.toContain('painted-portrait-sitter');
  });

  it('retains painted choices in save/load and does not change the simulation seed', () => {
    const painted = randomPaintedPortrait(17, 'player', 'baron');
    const p = { ...DEFAULT_PORTRAIT, painted };
    const game = newRailGame('trunk-lines-1865', 271, { name: 'Test Baron', portrait: p });
    const seed = game.seed;
    const saved = parseSave(stringifySave(game));
    expect(saved.player?.portrait.painted).toEqual(painted);
    expect(saved.seed).toBe(seed);
    randomPaintedPortrait(seed, 'agent:x', 'agent');
    expect(game.seed).toBe(seed);
  });
});
