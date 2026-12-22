import { writeFileSync, mkdirSync } from 'node:fs';
import { catalogCoverage, PORTRAIT_CATALOG, CATALOG_PAGE_SIZE, HAIR_COLORS, HAIR_STYLES, FACIAL_HAIR } from '../../src/sim/rail/portraitCatalog';
const cohorts=catalogCoverage().map(c=>({...c, deficit:Math.max(0,CATALOG_PAGE_SIZE-c.count)}));
const report={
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
