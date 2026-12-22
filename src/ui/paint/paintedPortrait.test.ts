import { groomingRect, recolorHair } from "./groomingPixels";
import { FACE_CALIBRATION } from "./faceCalibration";
import { editFacePixels } from "./facePixels";
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { DEFAULT_P2C_PAINTED_PORTRAIT, SELECTABLE_SKIN_TONES, defaultGrooming, availableHairStyles, availableBeardStyles, isGroomingReady, PAINTED_HAIR_COLORS, DEFAULT_PAINTED_FACE, DEFAULT_P2B_PAINTED_PORTRAIT, FACE_FEATURES, DEFAULT_PAINTED_PORTRAIT, DEFAULT_P2_PAINTED_PORTRAIT, PAINTED_BACKDROPS, PAINTED_SITTERS, PAINTED_ORNAMENTS, PAINTED_FABRICS, filteredPaintedSitters, randomPaintedPortrait, readPaintedPortrait } from '../../sim/rail/portraitDesign';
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
      const layers = paintedLayers({ ...DEFAULT_P2C_PAINTED_PORTRAIT, sitter: sitter.id, backdrop: backdrop.id, grooming:defaultGrooming(sitter.id) })!;
      expect(layers.sitter).toMatch(/^data:image\/webp;base64,/);
      expect(layers.backdrop).toMatch(/^data:image\/webp;base64,/);
      images.add(layers.sitter); images.add(layers.backdrop);
    }
    expect(images.size).toBe(75);
    for (const o of PAINTED_ORNAMENTS) {
      const asset=paintedLayers({...DEFAULT_P2_PAINTED_PORTRAIT, ornament:o.id})?.ornament;
      if(o.id==='none') expect(asset).toBeUndefined(); else expect(asset).toMatch(/^data:image\/webp;base64,/);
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

describe('P2 expanded and versioned character library', () => {
  it('includes 69 distinct faces and all age/gender filter combinations', () => {
    expect(PAINTED_SITTERS).toHaveLength(69);
    expect(filteredPaintedSitters('male')).toHaveLength(42);
    expect(filteredPaintedSitters('female')).toHaveLength(27);
    expect(filteredPaintedSitters('any','any')).toHaveLength(69);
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
    expect(output.match(/data:image\/webp;base64,/g)).toHaveLength(4);
    expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
    const game=newRailGame('trunk-lines-1865',271,{name:'P2 review',portrait:p});
    expect(parseSave(stringifySave(game)).player?.portrait.painted).toEqual(painted);
  });
});


describe('P2B face customization', () => {
  it('validates every feature, preserves code and save, and rejects invalid face recipes', () => {
    const painted={...DEFAULT_P2B_PAINTED_PORTRAIT,face:{...DEFAULT_PAINTED_FACE,skin:'brown' as const,jawWidth:2,eyeSize:-1}};
    const p={...DEFAULT_PORTRAIT,painted};
    expect(readPaintedPortrait(painted)).toEqual(painted);
    expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
    expect(parseSave(stringifySave(newRailGame('trunk-lines-1865',271,{name:'Face review',portrait:p}))).player?.portrait.painted).toEqual(painted);
    for(const bad of [{skin:'invalid'},{eyeSize:3},{noseWidth:0.5},{faceWidth:NaN},{jawWidth:'1'}]){
      expect(readPaintedPortrait({...painted,face:{...painted.face,...bad}})).toBeUndefined();
    }
    expect(readPaintedPortrait({...painted,face:undefined})).toBeUndefined();
  });
  it('generates deterministic v3 faces without changing v1/v2 identity mappings',()=>{
    expect(FACE_CALIBRATION).toHaveLength(PAINTED_SITTERS.length);
    for(let i=0;i<100;i++){
      const key='face:'+i, old=randomPaintedPortrait(17,key,'agent',{version:2});
      const next=randomPaintedPortrait(17,key,'agent',{version:3});
      expect(next).toEqual(randomPaintedPortrait(17,key,'agent',{version:3}));
      expect(next.sitter).toBe(old.sitter);
      expect(readPaintedPortrait(next)).toEqual(next);
      expect(next.face?.skin).toBe('original');
      expect(FACE_FEATURES.every(k=>Math.abs(next.face![k])<=1)).toBe(true);
    }
  });
  it('keeps neutral pixels exact and confines local edits to the face',()=>{
    const width=300,height=388, data=new Uint8ClampedArray(width*height*4);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=(y*width+x)*4;
      data.set(y<250?[170+x%20,130+y%20,100,255]:[55,62,70,255],i);
    }
    const lm=FACE_CALIBRATION[0]!;
    expect(editFacePixels(data,width,height,lm,DEFAULT_PAINTED_FACE)).toBe(data);
    const skin=editFacePixels(data,width,height,lm,{...DEFAULT_PAINTED_FACE,skin:'deep'});
    const center=(147*width+175)*4;
    expect(skin[center]).toBeLessThan(data[center]!);
    expect(skin.slice(300*270*4)).toEqual(data.slice(300*270*4));
    const warp=editFacePixels(data,width,height,lm,{...DEFAULT_PAINTED_FACE,eyeSize:2,noseWidth:2,jawWidth:2});
    expect(warp).not.toEqual(data);
    expect(warp.slice(300*270*4)).toEqual(data.slice(300*270*4));
  });
});


describe('P2C grooming kit and reduced complexion choices',()=>{
  it('offers exactly five complexion choices and preserves explicitly saved legacy complexions',()=>{
    expect(SELECTABLE_SKIN_TONES).toEqual(['original','light','medium','olive','tan']);
    const old={...DEFAULT_P2B_PAINTED_PORTRAIT,face:{...DEFAULT_PAINTED_FACE,skin:'deep' as const}};
    expect(readPaintedPortrait(old)).toEqual(old);
    expect(readPaintedPortrait({...DEFAULT_P2B_PAINTED_PORTRAIT,sitter:'61'})).toBeUndefined();
  });
  it('validates compatible independent layers and resolves all new artwork',()=>{
    expect(PAINTED_SITTERS.filter(s=>isGroomingReady(s.id))).toHaveLength(9);
    for(const s of PAINTED_SITTERS){
      const grooming=defaultGrooming(s.id);
      for(const hair of availableHairStyles(s.id))for(const beard of availableBeardStyles(s.id)){
        const p={...DEFAULT_P2C_PAINTED_PORTRAIT,sitter:s.id,grooming:{...grooming,hair,beard}};
        expect(readPaintedPortrait(p)).toEqual(p);
        const layers=paintedLayers(p)!;
        if(hair!=='original'&&hair!=='bald'){
          expect(layers.hair).toMatch(/^data:image\/webp;base64,/);
          expect(groomingRect(hair,FACE_CALIBRATION[Number(s.id)-1]!)).toBeDefined();
        }else expect(layers.hair).toBeUndefined();
        if(beard!=='original'&&beard!=='none'){
          expect(layers.beard).toMatch(/^data:image\/webp;base64,/);
          expect(groomingRect(beard,FACE_CALIBRATION[Number(s.id)-1]!)).toBeDefined();
        }else expect(layers.beard).toBeUndefined();
      }
    }
    expect(readPaintedPortrait({...DEFAULT_P2C_PAINTED_PORTRAIT,grooming:{...defaultGrooming('01'),hair:'parted'}})).toBeUndefined();
    expect(readPaintedPortrait({...DEFAULT_P2C_PAINTED_PORTRAIT,sitter:'67',grooming:{...defaultGrooming('67'),beard:'full'}})).toBeUndefined();
  });
  it('persists grooming, facial features and independent colors through codes and saves',()=>{
    const painted={...DEFAULT_P2C_PAINTED_PORTRAIT,sitter:'61' as const,face:{...DEFAULT_PAINTED_FACE,skin:'olive' as const},grooming:{...defaultGrooming('61'),hair:'curly' as const,hairColor:'auburn' as const,beard:'full' as const,beardColor:'grey' as const}};
    const p={...DEFAULT_PORTRAIT,painted};
    expect(readCode(portraitCode(p),DEFAULT_PORTRAIT)?.painted).toEqual(painted);
    const game=newRailGame('trunk-lines-1865',271,{name:'Grooming review',portrait:p});
    expect(parseSave(stringifySave(game)).player?.portrait.painted).toEqual(painted);
  });
  it('is deterministic and role-independent for version 4, and never randomizes original complexion',()=>{
    const faces=new Set<string>(), hair=new Set<string>(), beard=new Set<string>();
    for(let i=0;i<1000;i++){
      const key='groom:'+i;
      const p=randomPaintedPortrait(1865,key,'agent',{version:4});
      expect(readPaintedPortrait(p)).toEqual(p);
      const officer=randomPaintedPortrait(1865,key,'officer',{version:4});
      expect(officer.sitter).toBe(p.sitter);expect(officer.grooming).toEqual(p.grooming);
      expect(p.face?.skin).toBe('original');
      faces.add(p.sitter);hair.add(p.grooming!.hair);beard.add(p.grooming!.beard);
    }
    expect(faces.size).toBe(69);expect(hair.size).toBeGreaterThan(5);expect(beard.size).toBeGreaterThan(5);
    const p=randomPaintedPortrait(123,'new','agent',{version:4,groomingReady:true,gender:'female'});
    expect(isGroomingReady(p.sitter)).toBe(true);expect(Number(p.sitter)).toBeGreaterThanOrEqual(67);
  });
  it('tints hair while preserving the alpha channel and original brown pixels',()=>{
    const pixels=new Uint8ClampedArray([96,77,65,255,80,60,45,120,0,0,0,0]);
    expect(recolorHair(pixels,'brown')).toBe(pixels);
    for(const color of PAINTED_HAIR_COLORS.filter(c=>c!=='brown')){
      const result=recolorHair(pixels,color);
      expect(result).not.toEqual(pixels);
      expect([result[3],result[7],result[11]]).toEqual([255,120,0]);
    }
  });
});
