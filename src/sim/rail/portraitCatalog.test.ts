import { describe, expect, it } from 'vitest';
import { ANCESTRIES, PORTRAIT_CATALOG, catalogCoverage, catalogRevisionOne, filterPortraitCatalog, generateCatalogPortrait, pickCatalogFace, portraitAgeAt, selectCatalogPortrait } from './portraitCatalog';
import { DEFAULT_P2_PAINTED_PORTRAIT, readPaintedPortrait } from './portraitDesign';
describe('portrait catalog',()=>{
  it('uses all 90 portraits with unique append-only IDs',()=>{
    expect(PORTRAIT_CATALOG).toHaveLength(90);
    expect(new Set(PORTRAIT_CATALOG.map(s=>s.id)).size).toBe(90);
    expect(catalogRevisionOne().map(s=>s.id)).toEqual(Array.from({length:60},(_,i)=>String(i+1).padStart(2,'0')));
    expect(ANCESTRIES).toHaveLength(6);
    expect(catalogCoverage()).toHaveLength(36);
  });
  it('calculates age from arrival and birth year at thresholds',()=>{
    expect(portraitAgeAt(1865,1831)).toBe('young');
    expect(portraitAgeAt(1865,1830)).toBe('mature');
    expect(portraitAgeAt(1880,1821)).toBe('mature');
    expect(portraitAgeAt(1880,1820)).toBe('senior');
  });
  it('intersects all filters, does not fall back when empty, and preserves finishes',()=>{
    const filters={gender:'male',age:'mature',ancestry:'African',hairColor:'Black',hairStyle:'Short curls',facialHair:'Handlebar mustache'} as const;
    const entries=filterPortraitCatalog(filters);
    expect(entries.map(s=>s.id)).toEqual(['04']);
    expect(selectCatalogPortrait({...DEFAULT_P2_PAINTED_PORTRAIT, fabric:'slate'},entries)).toEqual({...DEFAULT_P2_PAINTED_PORTRAIT,sitter:'04',fabric:'slate'});
    expect(filterPortraitCatalog({...filters,ancestry:'Indigenous American'})).toEqual([]);
    expect(selectCatalogPortrait(DEFAULT_P2_PAINTED_PORTRAIT,[])).toBeUndefined();
    expect(filterPortraitCatalog({hairColor:'Black'}).some(s=>s.id==='29')).toBe(false);
  });
  it('generates stable filtered NPCs without changing saved portrait format',()=>{
    const filters={gender:'female',age:'young',ancestry:'East Asian'} as const;
    const allowed=filterPortraitCatalog(filters).map(s=>s.id);
    expect(allowed.length).toBeGreaterThan(0);
    for(let i=0;i<100;i++){
      const key='person:'+i, p=generateCatalogPortrait(1865,key,'agent',filters)!;
      expect(allowed).toContain(p.sitter);
      expect(p).toEqual(generateCatalogPortrait(1865,key,'agent',filters));
      expect(p.sitter).toBe(generateCatalogPortrait(1865,key,'officer',filters)?.sitter);
      expect(readPaintedPortrait(p)).toEqual(p);
    }
    expect(generateCatalogPortrait(1,'none','npc',{ancestry:'Indigenous American'})).toBeUndefined();
  });
});

describe('P4A demographic gap coverage',()=>{
  it('fills all 36 age, gender and ancestry cohorts with at least one face',()=>{
    expect(catalogCoverage().filter(c=>c.count===0)).toEqual([]);
    expect(filterPortraitCatalog({ancestry:'Indigenous American'})).toHaveLength(15);
  });
  it('permits new characters to select the expanded pool while old generators stay frozen',()=>{
    const want={gender:'male',age:'young',ancestries:['Indigenous American']} as const;
    const p=pickCatalogFace(1865,'p4a-new','officer',want)!;
    expect(['61','62','79']).toContain(p.sitter);
    expect(readPaintedPortrait(p)).toEqual(p);
    expect(pickCatalogFace(1865,'p4a-new','officer',want,0,60)).toBeUndefined();
    expect(pickCatalogFace(1865,'p4a-new','officer',want)).toEqual(p);
  });
});
