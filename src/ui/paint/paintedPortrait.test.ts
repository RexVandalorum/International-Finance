import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { DEFAULT_PAINTED_PORTRAIT, DEFAULT_P2_PAINTED_PORTRAIT, PAINTED_BACKDROPS, PAINTED_SITTERS, PAINTED_ORNAMENTS, PAINTED_FABRICS, filteredPaintedSitters, randomPaintedPortrait, readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { newRailGame } from '../../sim/rail/railGame';
import { parseSave, stringifySave } from '../../sim/rail/saveGame';
import { paintedLayers } from './paintedAssets';
import { defaultOrnamentPosition, nudgeOrnament, ornamentPosition } from '../../sim/rail/portraitOrnaments';
import { filterPortraitCatalog, selectCatalogPortrait } from '../../sim/rail/portraitCatalog';
import { GeneratedCharacterPortrait } from './GeneratedCharacterPortrait';
import { Likeness } from './Likeness';
import { portraitCode, readCode } from './PortraitStudio';

// The game's own picture files, never another site's.
const OWN_WEBP = /^(?!https?:)[^"]*\.webp$/;
const OWN_WEBP_SRC = /src="(?!https?:)[^"]*\.webp"/g;

describe('versioned painted portrait system', () => {
  it('resolves every face and setting to the game\'s own WebP artwork', () => {
    const images = new Set<string>();
    for (const sitter of PAINTED_SITTERS) for (const backdrop of PAINTED_BACKDROPS) {
      const layers = paintedLayers({ ...DEFAULT_P2_PAINTED_PORTRAIT, sitter: sitter.id, backdrop: backdrop.id })!;
      expect(layers.sitter).toMatch(OWN_WEBP);
      expect(layers.backdrop).toMatch(OWN_WEBP);
      images.add(layers.sitter); images.add(layers.backdrop);
    }
    expect(images.size).toBe(PAINTED_SITTERS.length+PAINTED_BACKDROPS.length);
    for (const o of PAINTED_ORNAMENTS) {
      const asset=paintedLayers({...DEFAULT_P2_PAINTED_PORTRAIT, ornament:o.id})?.ornament;
      if(o.id==='none') expect(asset).toBeUndefined(); else expect(asset).toMatch(OWN_WEBP);
    }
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

  it('renders generated characters and legacy portraits from the game\'s own files', () => {
    const output = renderToStaticMarkup(createElement(GeneratedCharacterPortrait, { seed: 1, characterId: 'agent:x', role: 'agent', label: 'Agent' }));
    expect(output).toContain('painted-portrait-sitter');
    expect(output.match(OWN_WEBP_SRC)).toHaveLength(2);
    // A legacy drawn face is shown as a painted face now that the drawn-face maker is gone.
    expect(renderToStaticMarkup(createElement(Likeness, { p: DEFAULT_PORTRAIT }))).toContain('painted-portrait-sitter');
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

describe('P2 expanded and versioned character library', () => {
  it('includes 361 distinct faces and all age/gender filter combinations', () => {
    expect(PAINTED_SITTERS).toHaveLength(361);
    expect(filteredPaintedSitters('male')).toHaveLength(187);
    expect(filteredPaintedSitters('female')).toHaveLength(174);
    expect(filteredPaintedSitters('any','any')).toHaveLength(361);
    for (const gender of ['male','female'] as const) for (const age of ['young','mature','senior'] as const) {
      const pool=filteredPaintedSitters(gender,age);
      expect(pool.length).toBeGreaterThan(0);
      expect(pool.every(s=>s.gender===gender && s.age===age)).toBe(true);
    }
  });
  it('does not migrate P1 identities, accepts version 2, rejects unknown values', () => {
    expect(readPaintedPortrait(DEFAULT_PAINTED_PORTRAIT)).toEqual(DEFAULT_PAINTED_PORTRAIT);
    expect(readPaintedPortrait({...DEFAULT_PAINTED_PORTRAIT,sitter:'60'})).toBeUndefined();
    expect(readPaintedPortrait({...DEFAULT_P2_PAINTED_PORTRAIT, sitter:'60', fabric:'slate', ornament:'silver'})).toMatchObject({version:2,sitter:'60',fabric:'slate',ornament:'silver'});
    expect(readPaintedPortrait({...DEFAULT_P2_PAINTED_PORTRAIT, ornament:'../../bad'})).toBeUndefined();
    expect(readPaintedPortrait({...DEFAULT_P2_PAINTED_PORTRAIT, fabric:'missing'})).toBeUndefined();
  });
  it('generates stable expanded identities and respects appearance filters, independent of role', () => {
    const faces = new Set<string>(), fabrics = new Set<string>(), ornaments = new Set<string>();
    for(let i=0;i<1800;i++){
      const key='review:'+i, options={version:2 as const};
      const p=randomPaintedPortrait(1865,key,'npc',options);
      expect(p).toEqual(randomPaintedPortrait(1865,key,'npc',options));
      expect(randomPaintedPortrait(1865,key,'agent',options).sitter).toBe(p.sitter);
      expect(readPaintedPortrait(p)).toEqual(p);
      faces.add(p.sitter);fabrics.add(p.fabric!);ornaments.add(p.ornament!);
      const female=randomPaintedPortrait(1865,key,'officer',{version:2,gender:'female',age:'senior'});
      expect(filteredPaintedSitters('female','senior').some(s=>s.id===female.sitter)).toBe(true);
    }
    expect(faces.size).toBe(60);expect(fabrics.size).toBe(PAINTED_FABRICS.length);expect(ornaments.size).toBe(PAINTED_ORNAMENTS.length);
    expect(randomPaintedPortrait(1865,'review:1').version).toBe(1);
  });
  it('independently renders and persists fabric and ornament layers and preserves portrait codes', () => {
    const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'52' as const,fabric:'charcoal' as const,ornament:'rosette' as const, mirror:true};
    const p={...DEFAULT_PORTRAIT,painted};
    const output=renderToStaticMarkup(createElement(Likeness,{p}));
    expect(output).toContain('painted-portrait-ornament');
    expect(output).toContain('fabric-charcoal');
    expect(output.match(OWN_WEBP_SRC)).toHaveLength(4);
    expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
    const game=newRailGame('trunk-lines-1865',271,{name:'P2 review',portrait:p});
    expect(parseSave(stringifySave(game)).player?.portrait.painted).toEqual(painted);
  });
});

it('round-trips a newly appended P4A face through portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'83' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4A test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips a three-digit P4B1 ID through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'130' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4B1 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4B2 sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'175' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4B2 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4B3 sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'217' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4B3 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4B4 sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'262' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4B4 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4B5 sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'291' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4B5 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4C sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'326' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4C test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

it('round-trips an appended P4C2 sitter through artwork, portrait codes and game saves',()=>{
  const painted={...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'361' as const,fabric:'slate' as const};
  const p={...DEFAULT_PORTRAIT,painted};
  expect(paintedLayers(painted)?.sitter).toMatch(OWN_WEBP);
  expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
  expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'P4C2 test',portrait:p}))).player?.portrait.painted).toEqual(painted);
});

describe('portrait-specific accessory placement', () => {
  it('calibrates all current sitters within the standard bust crop', () => {
    for (const s of PAINTED_SITTERS) {
      const a = defaultOrnamentPosition(s.id);
      expect(a.sitter).toBe(s.id);
      expect(a.x).toBeGreaterThanOrEqual(8);
      expect(a.x).toBeLessThanOrEqual(92);
      expect(a.y).toBeGreaterThanOrEqual(50);
      expect(a.y).toBeLessThanOrEqual(95);
    }
    expect(defaultOrnamentPosition('01').y).not.toBe(defaultOrnamentPosition('356').y);
    expect(defaultOrnamentPosition('356')).toEqual({ sitter:'356', x:30, y:93 });
  });

  it('keeps custom positions with the sitter and round-trips saves and codes', () => {
    const painted = { ...DEFAULT_P2_PAINTED_PORTRAIT, sitter:'356' as const, ornament:'rosette' as const,
      ornamentPosition: { sitter:'356' as const, x:35, y:89 } };
    const p = {...DEFAULT_PORTRAIT, painted};
    expect(readPaintedPortrait(painted)).toEqual(painted);
    expect(readCode(portraitCode(p), DEFAULT_PORTRAIT)?.painted).toEqual(painted);
    expect(parseSave(stringifySave(newRailGame('trunk-lines-1865', 271, { name:'Placement test', portrait:p }))).player?.portrait.painted).toEqual(painted);
    const next = selectCatalogPortrait(painted, filterPortraitCatalog().filter(s=>s.id==='11'))!;
    expect(next.sitter).toBe('11');
    expect(next.ornamentPosition).toBeUndefined();
    for (const invalid of [{...painted.ornamentPosition, x:Infinity}, {...painted.ornamentPosition,y:150}, {...painted.ornamentPosition, sitter:'11'}]) {
      const read=readPaintedPortrait({...painted,ornamentPosition:invalid})!;
      expect(read.sitter).toBe('356');
      expect(read.ornamentPosition).toBeUndefined();
      expect(ornamentPosition(read)).toEqual(defaultOrnamentPosition('356'));
    }
  });

  it('moves in screen directions, clamps nudges, and renders positions in the image plane', () => {
    const painted = {...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'356' as const,ornament:'rosette' as const};
    expect(nudgeOrnament(painted,2,0).x).toBe(32);
    expect(nudgeOrnament({...painted,mirror:true},2,0).x).toBe(28);
    expect(nudgeOrnament(painted,100,100)).toEqual({sitter:'356',x:92,y:95});
    for (const mirror of [true,false]) for (const framing of ['bust','close'] as const) {
      const design={...painted,mirror,framing,ornamentPosition:{sitter:'356' as const,x:35,y:89}};
      const output=renderToStaticMarkup(createElement(Likeness,{p:{...DEFAULT_PORTRAIT,painted:design}}));
      expect(output).toContain('left:35%');
      expect(output).toContain('aspect-ratio:300 / 388');
      expect(output).toContain('scaleX('+ (mirror ? '-1' : '1') +')');
      expect(paintedLayers(design)?.ornamentPosition).toEqual(design.ornamentPosition);
    }
    expect(renderToStaticMarkup(createElement(Likeness,{p:{...DEFAULT_PORTRAIT,painted:{...painted,ornament:'none'}}}))).not.toContain('painted-portrait-ornament');
  });
});
