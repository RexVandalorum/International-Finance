import { writeFileSync, mkdirSync } from 'node:fs';
import { catalogCoverage, PORTRAIT_CATALOG, PORTRAIT_PRE_AUDIT_CATALOG, CATALOG_PAGE_SIZE, HAIR_COLORS, HAIR_STYLES, FACIAL_HAIR, type CatalogEntry } from '../../src/sim/rail/portraitCatalog';
const cohorts=catalogCoverage().map(c=>({...c, deficit:Math.max(0,CATALOG_PAGE_SIZE-c.count)}));

// Measure distinct nonempty filter intersections within a demographic cohort.
// Count actual catalog matches, not a theoretical Cartesian product; unknown
// traits are excluded only when that specific trait is requested. All three
// appearance filters are counted as metadata (including female clean-shaven).
const fields=['hairColor','hairStyle','facialHair'] as const;
function advancedCoverage(sitters: readonly CatalogEntry[]) {
  const groups=[new Map<string,number>(),new Map<string,number>(),new Map<string,number>()];
  for(const s of sitters) {
    if(!s.ancestry) continue;
    for(let mask=1;mask<8;mask++) {
      const active=fields.filter((_,i)=>mask&(1<<i));
      if(active.some(field=>s[field]===undefined)) continue;
      const key=JSON.stringify([s.gender,s.age,s.ancestry,...active.map(field=>[field,s[field]])]);
      const counts=groups[active.length-1]!;
      counts.set(key,(counts.get(key)??0)+1);
    }
  }
  return groups.map((counts,i)=>{
    const n=[...counts.values()];
    return {appearanceFilters:i+1,nonempty:n.length,oneMatch:n.filter(x=>x===1).length,twoToFive:n.filter(x=>x>=2&&x<=5).length,sixPlus:n.filter(x=>x>=6).length};
  });
}
const traitOptions={hairColor:HAIR_COLORS,hairStyle:HAIR_STYLES,facialHair:FACIAL_HAIR};

// Track existing exact matches strengthened by the new portraits, rather
// than treating merely adding another single-result combination as success.
function exactGroups(pool: readonly CatalogEntry[]) {
  const groups=new Map<string,CatalogEntry[]>();
  for(const face of pool) {
    if(!face.ancestry||fields.some(field=>face[field]===undefined)) continue;
    const key=JSON.stringify([face.gender,face.age,face.ancestry,...fields.map(field=>face[field])]);
    const group=groups.get(key)??[];
    group.push(face);
    groups.set(key,group);
  }
  return groups;
}
const priorExact=exactGroups(PORTRAIT_PRE_AUDIT_CATALOG.slice(0,326)),currentExact=exactGroups(PORTRAIT_PRE_AUDIT_CATALOG);
const strengthenedSingletons=[...priorExact].flatMap(([key,before])=>{
  const after=currentExact.get(key)??[];
  if(before.length!==1||after.length<2) return [];
  const face=before[0]!;
  return [{gender:face.gender,age:face.age,ancestry:face.ancestry,hairColor:face.hairColor,hairStyle:face.hairStyle,facialHair:face.facialHair,previous:before.map(f=>f.id),current:after.map(f=>f.id)}];
});

const advanced={
  baseline326:advancedCoverage(PORTRAIT_PRE_AUDIT_CATALOG.slice(0,326)),
  strengthenedSingletons,
  baseline291:advancedCoverage(PORTRAIT_PRE_AUDIT_CATALOG.slice(0,291)),
  baseline361BeforeAudit:advancedCoverage(PORTRAIT_PRE_AUDIT_CATALOG),
  current:advancedCoverage(PORTRAIT_CATALOG),
  byCohort:cohorts.map(({gender,age,ancestry})=>{
    const pool=PORTRAIT_CATALOG.filter(s=>s.gender===gender&&s.age===age&&s.ancestry===ancestry);
    return {gender,age,ancestry,intersections:advancedCoverage(pool),traitCounts:Object.fromEntries(fields.map(field=>[field,traitOptions[field].map(value=>({value,count:pool.filter(s=>s[field]===value).length}))]))};
  })
};

const report={
  advanced,
  reviewedTagChanges: PORTRAIT_CATALOG.flatMap((face,i)=>{
    const prior=PORTRAIT_PRE_AUDIT_CATALOG[i]!;
    const changes=fields.flatMap(field=>prior[field]===face[field]?[]:[{field,before:prior[field]??null,after:face[field]??null}]);
    return changes.length?[{id:face.id,changes}]:[];
  }),
  total:PORTRAIT_CATALOG.length,
  targetPerCohort:CATALOG_PAGE_SIZE,
  missingToBaseline:cohorts.reduce((sum,c)=>sum+c.deficit,0),
  cohorts,
  traitCounts:{
    hairColor:HAIR_COLORS.map(value=>({value,count:PORTRAIT_CATALOG.filter(s=>s.hairColor===value).length})),
    hairStyle:HAIR_STYLES.map(value=>({value,count:PORTRAIT_CATALOG.filter(s=>s.hairStyle===value).length})),
    facialHair:FACIAL_HAIR.map(value=>({value,count:PORTRAIT_CATALOG.filter(s=>s.facialHair===value).length}))
  }
};
mkdirSync('playtest',{recursive:true});
writeFileSync('playtest/portrait-coverage.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
