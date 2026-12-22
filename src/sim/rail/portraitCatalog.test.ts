import { describe, expect, it } from 'vitest';
import { ANCESTRIES, PORTRAIT_CATALOG, catalogCoverage, filterPortraitCatalog, generateCatalogPortrait, portraitAgeAt, selectCatalogPortrait } from './portraitCatalog';
import { DEFAULT_P2_PAINTED_PORTRAIT, readPaintedPortrait } from './portraitDesign';
describe('portrait catalog',()=>{
  it('uses all 60 existing portraits with unique IDs',()=>{
    expect(PORTRAIT_CATALOG).toHaveLength(60);
    expect(new Set(PORTRAIT_CATALOG.map(s=>s.id)).size).toBe(60);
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
