/** Step 4A: deterministic, opt-in simulation stage and wall-time profiles.
 * Timings never enter game state. Run this same script against two revisions. */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { watchStages } from '../../src/sim/rail/month';
import { newRailGame, worldOf, type RailGameState } from '../../src/sim/rail/railGame';
import { closesMonth, nextDay } from '../../src/sim/rail/scheduler';
import { parseSave, stringifySave } from '../../src/sim/rail/saveGame';

const out = process.argv[2] ?? 'playtest/step4-profile.json';
const repeats = Number(process.argv[3] ?? 3);
if (!Number.isSafeInteger(repeats) || repeats < 1 || repeats > 20) throw new Error('Expected 1–20 repeats');
const stats = (values: number[]) => {
  const sorted = [...values].sort((a,b) => a-b);
  const at = (f: number) => +(sorted[Math.max(0, Math.ceil(sorted.length*f)-1)] ?? 0).toFixed(3);
  return { count: values.length, p50: at(.5), p95: at(.95), max: at(1), total: +values.reduce((a,b)=>a+b,0).toFixed(3) };
};
const hash = (g: RailGameState) => createHash('sha256').update(JSON.stringify(g)).digest('hex');
const workloads = [
  { id:'indiana-1840' as const, seed:271, months:6 },
  { id:'trunk-lines-1865' as const, seed:271, months:12 },
  { id:'south-1865' as const, seed:3, months:6 },
];
const results = [];
for (const w of workloads) {
  for (let repeat=0; repeat<repeats; repeat++) {
    const init = performance.now();
    let g = newRailGame(w.id,w.seed);
    const initMs = performance.now()-init;
    const stages = new Map<string,number[]>();
    const closes: number[] = [], ticks: number[] = [], saves: number[] = [], saveBytes: number[] = [];
    const stateHashes: string[] = [];
    const startHeap = process.memoryUsage().heapUsed;
    let peakHeap=startHeap;
    for (let m=0;m<w.months;m++) {
      while (!closesMonth(g)) {
        const t=performance.now(), prior=g;
        g=nextDay(g); ticks.push(performance.now()-t);
        if (g===prior || g.finished) throw new Error('Calendar stalled or ended unexpectedly');
      }
      const t=performance.now();
      watchStages((name,ms)=>{let a=stages.get(name);if(!a)stages.set(name,a=[]);a.push(ms);});
      try { g=nextDay(g); }
      finally { watchStages(null); }
      closes.push(performance.now()-t);
      if (g.monthClose?.cash.unitemized !== 0) throw new Error('Unexpected cash reconciliation');
      const s=performance.now(), encoded=stringifySave(g);
      g=parseSave(encoded); saves.push(performance.now()-s);
      stateHashes.push(hash(g));saveBytes.push(Buffer.byteLength(encoded));
      peakHeap=Math.max(peakHeap,process.memoryUsage().heapUsed);
    }
    const row={scenario:w.id,seed:w.seed,repeat,roads:Object.keys(g.companies).length,cities:worldOf(g).network.cities.size,
      initMs:+initMs.toFixed(3),tick:stats(ticks),close:stats(closes),saveRoundtrip:stats(saves),maxSaveBytes:Math.max(...saveBytes),
      heap:{start:startHeap,peak:peakHeap,end:process.memoryUsage().heapUsed},stateHashes,
      stages:Object.fromEntries([...stages].map(([name,a])=>[name,stats(a)] as const).sort((a,b)=>b[1].total-a[1].total)),
    };
    results.push(row);
    console.log(w.id, repeat, 'tick p95',row.tick.p95,'close p95',row.close.p95,'top stages',Object.entries(row.stages).slice(0,5).map(([n,s])=>[n,s.total]));
  }
}
mkdirSync(dirname(out),{recursive:true});
writeFileSync(out,JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,repeats,results},null,2));
