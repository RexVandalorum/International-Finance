import { describe, expect, it } from 'vitest';
import { ANCESTRIES, PORTRAIT_CATALOG, PORTRAIT_PRE_AUDIT_CATALOG, catalogCoverage, catalogRevisionOne, filterPortraitCatalog, generateCatalogPortrait, pickCatalogFace, portraitAgeAt, selectCatalogPortrait } from './portraitCatalog';
import { DEFAULT_P2_PAINTED_PORTRAIT, readPaintedPortrait } from './portraitDesign';
describe('portrait catalog',()=>{
  it('uses all 361 portraits with unique append-only IDs',()=>{
    expect(PORTRAIT_CATALOG).toHaveLength(361);
    expect(new Set(PORTRAIT_CATALOG.map(s=>s.id)).size).toBe(361);
    expect(catalogRevisionOne().map(s=>s.id)).toEqual(Array.from({length:60},(_,i)=>String(i+1).padStart(2,'0')));
    expect(PORTRAIT_CATALOG.map(s=>s.id)).toEqual(Array.from({length:361},(_,i)=>String(i+1).padStart(2,'0')));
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
    expect(filterPortraitCatalog({ancestry:'Indigenous American'})).toHaveLength(58);
  });
  it('permits new characters to select the expanded pool while old generators stay frozen',()=>{
    const want={gender:'male',age:'young',ancestries:['Indigenous American']} as const;
    const p=pickCatalogFace(1865,'p4a-new','officer',want)!;
    expect(filterPortraitCatalog({gender:'male',age:'young',ancestry:'Indigenous American'}).map(s=>s.id)).toContain(p.sitter);
    expect(['61','62','79']).toContain(pickCatalogFace(1865,'p4a-new','officer',want,0,90)?.sitter);
    expect(readPaintedPortrait(p)).toEqual(p);
    expect(pickCatalogFace(1865,'p4a-new','officer',want,0,60)).toBeUndefined();
    expect(pickCatalogFace(1865,'p4a-new','officer',want)).toEqual(p);
  });
});

describe('P4B1 production batch',()=>{
  it('adds reviewed, strictly matching portraits while preserving the original order',()=>{
    const faces=filterPortraitCatalog({gender:'female',age:'mature',ancestry:'South Asian'});
    expect(faces.map(s=>s.id)).toEqual(expect.arrayContaining(['92','121']));
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'African',hairStyle:'Bald / shaved',facialHair:'Trimmed mustache'}).map(s=>s.id)).toContain('107');
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'African',hairStyle:'Bald / shaved',hairColor:'Black'}).map(s=>s.id)).not.toContain('107');
  });
  it('allows new NPCs to use the new faces without changing the frozen pool',()=>{
    const want={gender:'female',age:'mature',ancestries:['South Asian']} as const;
    const ids=Array.from({length:12},(_,i)=>pickCatalogFace(1865,'p4b-officer','officer',want,i)?.sitter);
    expect(ids).toContain('92'); expect(ids).toContain('121');
    expect(Number(pickCatalogFace(1865,'p4b-officer','officer',want,0,90)?.sitter)).toBeLessThanOrEqual(90);
  });
});

describe('P4B2 production batch',()=>{
  it('increases the smallest demographic pools and matches the new reviewed tags',()=>{
    expect(Math.min(...catalogCoverage().map(c=>c.count))).toBeGreaterThanOrEqual(4);
    const faces=filterPortraitCatalog({gender:'female',age:'senior',ancestry:'Middle Eastern'});
    expect(faces.map(s=>s.id)).toEqual(expect.arrayContaining(['131','146','167']));
    expect(filterPortraitCatalog({gender:'female',age:'senior',ancestry:'Middle Eastern',hairColor:'White',hairStyle:'Braided crown'}).map(s=>s.id)).toContain('131');
    expect(filterPortraitCatalog({gender:'female',age:'senior',ancestry:'Middle Eastern',hairColor:'Black',hairStyle:'Braided crown'}).map(s=>s.id)).not.toContain('131');
  });
  it('makes the expanded cohort available to new NPCs, but preserves the legacy cutoff',()=>{
    const want={gender:'female',age:'senior',ancestries:['Middle Eastern']} as const;
    const ids=Array.from({length:12},(_,i)=>pickCatalogFace(1865,'p4b2-officer','officer',want,i)?.sitter);
    expect(ids).toEqual(expect.arrayContaining(['131','146','167']));
    expect(Number(pickCatalogFace(1865,'p4b2-officer','officer',want,0,130)?.sitter)).toBeLessThanOrEqual(130);
  });
});

describe('P4B3 production batch',()=>{
  it('increases demographic coverage and adds distinct grooming combinations',()=>{
    expect(Math.min(...catalogCoverage().map(c=>c.count))).toBeGreaterThanOrEqual(5);
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'Middle Eastern'}).map(s=>s.id)).toEqual(expect.arrayContaining(['180','208']));
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'Middle Eastern',hairColor:'Black',hairStyle:'Short curls',facialHair:'Muttonchops'}).map(s=>s.id)).toContain('208');
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'Middle Eastern',hairColor:'Black',hairStyle:'Short curls',facialHair:'Clean-shaven'}).map(s=>s.id)).not.toContain('208');
  });
  it('allows new NPCs to select newly added portraits while the legacy pool stays frozen',()=>{
    const want={gender:'male',age:'mature',ancestries:['Middle Eastern']} as const;
    const ids=Array.from({length:12},(_,i)=>pickCatalogFace(1865,'p4b3-officer','officer',want,i)?.sitter);
    expect(ids).toEqual(expect.arrayContaining(['180','208']));
    expect(Number(pickCatalogFace(1865,'p4b3-officer','officer',want,0,175)?.sitter)).toBeLessThanOrEqual(175);
  });
});


describe('P4B4 production batch',()=>{
  it('brings every base cohort to at least six faces and preserves strict grooming filters',()=>{
    expect(Math.min(...catalogCoverage().map(c=>c.count))).toBeGreaterThanOrEqual(6);
    expect(catalogCoverage().reduce((n,c)=>n+Math.max(0,8-c.count),0)).toBeLessThanOrEqual(29);
    const want={gender:'male',age:'young',ancestry:'African'} as const;
    expect(filterPortraitCatalog({...want,hairColor:'Black',hairStyle:'Short curls',facialHair:'Goatee'}).map(s=>s.id)).toContain('228');
    expect(filterPortraitCatalog({...want,facialHair:'Clean-shaven'}).map(s=>s.id)).not.toContain('228');
    expect(filterPortraitCatalog({...want,hairStyle:'Bald / shaved',facialHair:'Clean-shaven'}).map(s=>s.id)).toContain('251');
  });
  it('allows new agents and officers to select appended faces while legacy cutoffs remain frozen',()=>{
    const want={gender:'male',age:'young',ancestries:['African']} as const;
    for (const role of ['agent','officer'] as const) {
      const ids=Array.from({length:12},(_,i)=>pickCatalogFace(1865,'p4b4-npc',role,want,i)?.sitter);
      expect(ids).toEqual(expect.arrayContaining(['218','228','251']));
      expect(Number(pickCatalogFace(1865,'p4b4-npc',role,want,0,217)?.sitter)).toBeLessThanOrEqual(217);
    }
  });
});


describe('P4B5 production batch',()=>{
  it('completes the baseline of eight portraits in every age, gender and ancestry cohort',()=>{
    expect(catalogCoverage().filter(c=>c.count<8)).toEqual([]);
  });
  it('matches distinct new grooming tags without relaxing filters',()=>{
    const want={gender:'male',age:'mature',ancestry:'Middle Eastern'} as const;
    expect(filterPortraitCatalog({...want,hairStyle:'Bald / shaved',facialHair:'Boxed beard'}).map(s=>s.id)).toContain('285');
    expect(filterPortraitCatalog({...want,hairStyle:'Bald / shaved',hairColor:'Black'}).map(s=>s.id)).not.toContain('285');
    expect(filterPortraitCatalog({gender:'male',age:'mature',ancestry:'East Asian',hairColor:'Black',hairStyle:'Receding',facialHair:'Muttonchops'}).map(s=>s.id)).toContain('287');
  });
  it('makes every appended face available to new NPCs while retaining legacy selection cutoffs',()=>{
    for (const face of PORTRAIT_CATALOG.slice(262)) {
      if (!face.ancestry) throw new Error('Missing ancestry on appended face');
      const want={gender:face.gender,age:face.age,ancestries:[face.ancestry]};
      const size=filterPortraitCatalog({gender:face.gender,age:face.age,ancestry:face.ancestry}).length;
      for (const role of ['agent','officer'] as const) {
        const ids=Array.from({length:size},(_,i)=>pickCatalogFace(1865,'p4b5-npc',role,want,i)?.sitter);
        expect(ids).toContain(face.id);
        expect(Number(pickCatalogFace(1865,'p4b5-npc',role,want,0,262)?.sitter)).toBeLessThanOrEqual(262);
      }
    }
  });
});


describe('P4C appearance-filter expansion',()=>{
  it('maintains demographic coverage and improves sparse visible grooming choices',()=>{
    expect(catalogCoverage().every(c=>c.count>=8)).toBe(true);
    for(const [filters,min] of [
      [{hairStyle:'Bald / shaved'},16], [{hairColor:'Brown'},11], [{facialHair:'Sideburns'},8],
      [{facialHair:'Handlebar mustache'},13], [{hairColor:'Blond'},10], [{facialHair:'Muttonchops'},10], [{facialHair:'Long beard'},10]
    ] as const) expect(PORTRAIT_PRE_AUDIT_CATALOG.filter(s=>Object.entries(filters).every(([k,v])=>s[k as keyof typeof s]===v)).length).toBeGreaterThanOrEqual(min);
  });
  it('finds the new intersections without falsely assigning hair colour to shaved heads',()=>{
    const want={gender:'male',age:'senior',ancestry:'Indigenous American',hairStyle:'Bald / shaved',facialHair:'Clean-shaven'} as const;
    expect(filterPortraitCatalog(want).map(s=>s.id)).toContain('324');
    expect(filterPortraitCatalog({...want,hairColor:'Grey'}).map(s=>s.id)).not.toContain('324');
    expect(filterPortraitCatalog({gender:'male',age:'young',ancestry:'East Asian',hairColor:'Brown',hairStyle:'Side-parted',facialHair:'Handlebar mustache'}).map(s=>s.id)).toContain('312');
    expect(filterPortraitCatalog({gender:'female',age:'mature',ancestry:'Indigenous American',hairColor:'Brown',hairStyle:'Waved updo'}).map(s=>s.id)).toContain('301');
  });
  it('allows new NPCs to use the new options without changing the earlier selection pool',()=>{
    const want={gender:'male',age:'senior',ancestries:['Indigenous American']} as const;
    const size=filterPortraitCatalog({gender:'male',age:'senior',ancestry:'Indigenous American'}).length;
    expect(Array.from({length:size},(_,i)=>pickCatalogFace(1865,'p4c-npc','officer',want,i)?.sitter)).toEqual(expect.arrayContaining(['314','324']));
    expect(Number(pickCatalogFace(1865,'p4c-npc','officer',want,0,291)?.sitter)).toBeLessThanOrEqual(291);
  });
});


describe('P4C2 alternative faces',()=>{
  it('adds a second exact catalog match to each of 35 previously single-result appearance combinations',()=>{
    const pairs=[["241","327"],["273","328"],["231","329"],["260","330"],["181","331"],["70","332"],["277","333"],["186","334"],["167","335"],["134","336"],["133","337"],["71","338"],["23","339"],["206","340"],["73","341"],["35","342"],["27","343"],["37","344"],["229","345"],["72","346"],["177","347"],["152","348"],["271","349"],["01","350"],["228","351"],["63","352"],["18","353"],["282","354"],["61","355"],["78","356"],["14","357"],["17","358"],["111","359"],["115","360"],["84","361"]] as const;
    for(const [oldId,newId] of pairs){
      const face=PORTRAIT_PRE_AUDIT_CATALOG.find(s=>s.id===oldId)!;
      const filters={gender:face.gender,age:face.age,ancestry:face.ancestry,hairColor:face.hairColor,hairStyle:face.hairStyle,facialHair:face.facialHair};
      expect(Object.values(filters).every(v=>v!==undefined)).toBe(true);
      const matches=PORTRAIT_PRE_AUDIT_CATALOG.filter(s=>Object.entries(filters).every(([k,v])=>s[k as keyof typeof s]===v)).map(s=>s.id);
      expect(matches.filter(id=>Number(id)<=326)).toEqual([oldId]);
      expect(matches).toEqual(expect.arrayContaining([oldId,newId]));
    }
    expect(catalogCoverage().every(c=>c.count>=8)).toBe(true);
  });
  it('makes alternatives available to future NPCs without changing the earlier frozen pool',()=>{
    const want={gender:'male',age:'mature',ancestries:['African']} as const;
    const size=filterPortraitCatalog({gender:'male',age:'mature',ancestry:'African'}).length;
    for(const role of ['agent','officer'] as const){
      expect(Array.from({length:size},(_,i)=>pickCatalogFace(1865,'p4c2-npc',role,want,i)?.sitter)).toEqual(expect.arrayContaining(['14','357']));
      expect(Number(pickCatalogFace(1865,'p4c2-npc',role,want,0,326)?.sitter)).toBeLessThanOrEqual(326);
    }
  });
});


describe('P4C3 visual metadata audit',()=>{
  it('changes only the reviewed grooming tags and preserves every demographic and ID',()=>{
    expect(PORTRAIT_CATALOG.map(({id,gender,age,ancestry})=>({id,gender,age,ancestry}))).toEqual(PORTRAIT_PRE_AUDIT_CATALOG.map(({id,gender,age,ancestry})=>({id,gender,age,ancestry})));
    const changed=PORTRAIT_CATALOG.filter((s,i)=>['hairColor','hairStyle','facialHair'].some(k=>s[k as keyof typeof s]!==PORTRAIT_PRE_AUDIT_CATALOG[i]![k as keyof typeof s])).map(s=>s.id);
    expect(changed).toEqual(["02","17","24","38","53"]);
    expect(catalogRevisionOne()).toEqual(PORTRAIT_PRE_AUDIT_CATALOG.slice(0,60));
    expect(catalogCoverage().every(c=>c.count>=8)).toBe(true);
  });
  it('matches corrected appearance filters and excludes incompatible old tags',()=>{
    const includes=(id:string,filters:Parameters<typeof filterPortraitCatalog>[0])=>filterPortraitCatalog(filters).some(s=>s.id===id);
    expect(includes('02',{facialHair:'Muttonchops'})).toBe(true);
    expect(includes('02',{facialHair:'Sideburns'})).toBe(false);
    for(const id of ['17','24']){
      expect(includes(id,{hairStyle:'Short curls'})).toBe(true);
      expect(includes(id,{hairStyle:'Side-parted'})).toBe(false);
    }
    expect(includes('38',{hairColor:'Grey'})).toBe(true);
    expect(includes('38',{hairColor:'Black'})).toBe(false);
    expect(includes('53',{hairStyle:'Braided crown'})).toBe(false);
    expect(includes('53',{hairColor:'Black'})).toBe(true);
    expect(includes('61',{hairColor:'Black',hairStyle:'Side-parted',facialHair:'Clean-shaven'})).toBe(true);
    expect(includes('63',{hairColor:'Dark brown',hairStyle:'Side-parted',facialHair:'Trimmed mustache'})).toBe(true);
    expect(catalogRevisionOne({facialHair:'Sideburns'}).some(s=>s.id==='02')).toBe(true);
  });
});
