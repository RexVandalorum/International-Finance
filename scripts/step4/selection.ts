/** Isolate the bounded report selection; compare the previous full sort and
 * the production implementation in alternating order in the same process. */
import { performance } from 'node:perf_hooks';
import { deepStrictEqual } from 'node:assert';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { largestCarriedFlows, type CarriedFlow } from '../../src/sim/rail/operations';
import type { Freight } from '../../src/sim/rail/types';
const path = process.argv[2] ?? 'playtest/selection.json';
const categories: Freight[] = ['grain','livestock','coal','merchandise','passengers'];
const factor = (f: Freight) => ({ grain: .8, livestock: 1, coal: 1.35, merchandise: .95, passengers: .9 })[f];
const legacy = (rows: CarriedFlow[]) => rows.filter(r=>r.volume>0).map(r=>({...r,revenue:r.revenue*factor(r.freight)})).sort((a,b)=>b.revenue-a.revenue).slice(0,6);
const current = (rows: CarriedFlow[]) => largestCarriedFlows(rows,factor);
const measure = (fn: (rows: CarriedFlow[])=>CarriedFlow[],rows:CarriedFlow[],calls:number) => {
  const at=performance.now(); let total=0;
  for(let i=0;i<calls;i++)total+=fn(rows)[0]?.revenue??0;
  return {ms:+(performance.now()-at).toFixed(3),total};
};
const median=(xs:number[])=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)]!;
const results=[];
for (const size of [100,1000,10000]) {
  const rows:CarriedFlow[]=Array.from({length:size},(_,i)=>({from:'a'+i,to:'b'+i,freight:categories[i%5]!,volume:i%13===0?0:10,revenue:((i*53)%211)-5}));
  deepStrictEqual(current(rows),legacy(rows));
  for(let i=0;i<30;i++){legacy(rows);current(rows);}
  const calls=Math.max(30, Math.floor(300000/size));
  const before:number[]=[],after:number[]=[];
  for(let i=0;i<7;i++){
    const a=i%2===0?measure(legacy,rows,calls):measure(current,rows,calls);
    const b=i%2===0?measure(current,rows,calls):measure(legacy,rows,calls);
    deepStrictEqual(a.total,b.total);
    before.push((i%2===0?a:b).ms);after.push((i%2===0?b:a).ms);
  }
  results.push({size,calls,legacyMs:before,boundedMs:after,legacyMedian:median(before),boundedMedian:median(after)});
}
mkdirSync(dirname(path),{recursive:true});writeFileSync(path,JSON.stringify({node:process.version,results},null,2));
console.log(JSON.stringify(results));
