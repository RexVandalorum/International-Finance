/** Deterministic multi-year regression, run in a fresh process per workload.
 * Timers and memory measurements are not part of the simulation. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { financialStateValid } from '../../src/sim/rail/actionValidation';
import { daysIn } from '../../src/sim/rail/calendar';
import { compareDates, dateAt } from '../../src/sim/rail/chronology';
import { weekOf } from '../../src/sim/rail/exchange';
import { routeTreeCacheStats, ROUTE_TREE_CACHE_LIMIT } from '../../src/sim/rail/network';
import { cachedFlowKeys, newRailGame, worldOf, type RailAction, type RailGameState } from '../../src/sim/rail/railGame';
import { command, closesMonth, nextDay, SimulationSession } from '../../src/sim/rail/scheduler';
import { parseSave, stringifySave } from '../../src/sim/rail/saveGame';
import type { NewGameOptions } from '../../src/sim/rail/player';
import { DEFAULT_SPEC } from '../../src/sim/rail/building';

type Workload = { id: string; scenario: string; seed: number; months: number; options?: NewGameOptions; founding?: boolean };
const workloads: Workload[] = [
  { id:'indiana', scenario:'indiana-1840',seed:271,months:24 },
  { id:'mania', scenario:'railway-mania-1844',seed:271,months:24 },
  { id:'gateway', scenario:'gateway-1847',seed:271,months:24 },
  { id:'new-york', scenario:'ny-central-1853',seed:271,months:24 },
  { id:'pacific', scenario:'pacific-race-1864',seed:271,months:24 },
  { id:'south', scenario:'south-1865',seed:3,months:24 },
  // Through Black Friday (September 1869), plus the next quarter.
  { id:'trunk-five-years',scenario:'trunk-lines-1865',seed:271,months:60 },
  { id:'founding',scenario:'trunk-lines-1865',seed:3,months:36,founding:true,options:{ sandbox:{ roads:0,roadIds:[],cash:5_000_000,history:'random',endYear:null } } },
  { id:'random-roads',scenario:'trunk-lines-1865',seed:13,months:24,options:{ sandbox:{ roads:20,roadKind:'random',rivals:8,cash:5_000_000,history:'random',endYear:null,growth:'random' } } },
];
const [id, output, limit, mode='reload'] = process.argv.slice(2);
const w=workloads.find(x=>x.id===id);
if(!w||!output||!['reload','continuous'].includes(mode)) throw new Error('Usage: soak.ts WORKLOAD OUTPUT [MONTHS] [reload|continuous]');
const months=limit ? Number(limit) : w.months;
assert.ok(Number.isSafeInteger(months)&&months>0&&months<=w.months);
const stats=(values:number[])=>{
  assert.ok(values.length>0);const ordered=[...values].sort((a,b)=>a-b);
  const q=(n:number)=>+ordered[Math.ceil(ordered.length*n)-1]!.toFixed(3);
  return {count:ordered.length,p50:q(.5),p95:q(.95),max:q(1),total:+values.reduce((a,b)=>a+b,0).toFixed(3)};
};
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
const period=(g:RailGameState)=>g.year*12+g.month;
const when=(g:RailGameState)=>`${g.year}-${g.month}-${g.clock.day}`;
const init=performance.now();
let game=newRailGame(w.scenario,w.seed,w.options);
const initMs=performance.now()-init;
const session=new SimulationSession(game,s=>{game=s});
const tickMs:number[]=[], closeMs:number[]=[], saveMs:number[]=[], saveBytes:number[]=[], saveChars:number[]=[];
const holds:{month:number;date:string;heapUsed:number;arrayBuffers:number;rss:number;flowPlans:number;routeTrees:number}[]=[];
const checkpoints:{month:number;date:string;hash:string;days:number;worthCount:number;roads:number;built:number;news:number;cash:number;finished:boolean}[]=[];
const orders:{date:string;type:string;accepted:boolean}[]=[];
let days=0, closed=0, reloads=0, queuedOrders=0, blackFriday=false;
const seedStart=when(game);
const found=(a:RailAction)=>{
  const before=session.state;session.submit(a);
  const accepted=session.state!==before;
  orders.push({date:when(before),type:a.type,accepted});
  return accepted;
};
const verifySave=()=>{
  const t=performance.now(), snapshot=session.state;
  const encoded=stringifySave(snapshot), parsed=parseSave(encoded);
  saveMs.push(performance.now()-t);saveBytes.push(Buffer.byteLength(encoded));saveChars.push(encoded.length);
  // JSON is the persisted representation; nonserialized undefined isn't data.
  const round=stringifySave(parsed);
  assert.equal(hash(round), hash(encoded), 'current save changed on round trip at '+when(snapshot));
  if(mode==='reload'){session.replace(parsed);reloads++;}
  return hash(encoded);
};
const memory=(m:number)=>{
  const world=worldOf(session.state), flowPlans=cachedFlowKeys().length;
  const routeTrees=routeTreeCacheStats(world.network).trees;
  assert.ok(flowPlans<=8,'flow plan cache exceeds 8 entries');
  assert.ok(routeTrees<=ROUTE_TREE_CACHE_LIMIT,'route tree cache exceeds limit');
  // Only collect after all state assertions and outside measured engine work.
  globalThis.gc?.();
  const {heapUsed,arrayBuffers,rss}=process.memoryUsage();
  holds.push({month:m,date:when(session.state),heapUsed,arrayBuffers,rss,flowPlans,routeTrees});
};
const chooseTrade=(side:'buy'|'sell'):RailAction|undefined=>{
  const g=session.state;
  const ids=Object.keys(g.companies).sort();
  const ordered=ids.slice(closed%Math.max(1,ids.length)).concat(ids.slice(0,closed%Math.max(1,ids.length)));
  const id=ordered.find(id=>side==='sell'?(g.holdings[id]??0)>1:g.companies[id]!.receivership===0&&g.companies[id]!.price<g.cash/10);
  return id?{type:side,railroad:id,shares:1}:undefined;
};
function checkDay(before:RailGameState, after:RailGameState, closing:boolean) {
  const label=when(before)+' → '+when(after);
  assert.ok(after.clock.sequence>before.clock.sequence,'sequence stalled '+label);
  assert.ok(financialStateValid(after),'financial invariant '+label);
  if(closing){
    const c=after.monthClose;
    assert.ok(c,'missing close '+label);
    assert.deepEqual([c.year,c.month,c.days],[before.year,before.month,daysIn(before.year,before.month)],'close date '+label);
    assert.equal(after.worthHistory.length,before.worthHistory.length+1,'worth append '+label);
    assert.equal(c.cash.closing,after.cash,'close cash '+label);
    assert.notEqual(c.cash.opening,null,'live close lacks opening '+label);
    assert.ok(Math.abs(c.cash.unitemized??Infinity)<.01,'unitemized cash '+label+': '+c.cash.unitemized);
    assert.ok(Math.abs(c.cash.opening!+Object.values(c.cash.lines).reduce((s,n)=>s+n,0)+(c.cash.unitemized??0)-c.cash.closing)<.01,'cash reconciliation '+label);
    for(const row of Object.values(c.roads))assert.ok(Math.abs(row.localPosted+row.settlement-row.operatingNet)<.005,'operating reconciliation '+label);
    if(!after.finished){assert.equal(period(after),period(before)+1,'month skipped '+label);assert.equal(after.clock.day,1,'opening day '+label);}
    else assert.equal(after.clock.phase,'monthClosed','terminal phase '+label);
    assert.equal(after.exchange?.week??0,0,'exchange cursor '+label);
  } else {
    assert.equal(period(after),period(before),'ordinary tick crossed month '+label);
    assert.equal(after.clock.day,before.clock.day+1,'day skipped '+label);
    assert.equal(after.worthHistory.length,before.worthHistory.length,'duplicate worth '+label);
    assert.equal(after.exchange?.week??0,weekOf(after.clock.day),'exchange week '+label);
    if(after.operatingAccrual)assert.equal(after.operatingAccrual.days,after.clock.day-1,'daily operating ledger '+label);
    if(after.constructionAccrual)assert.equal(after.constructionAccrual.days,after.clock.day-1,'daily construction ledger '+label);
  }
  for(const p of after.projects)assert.ok(p.spent<=p.cost+.005,'overspent project '+p.id+' '+label);
  for(const b of after.built)if(b.openedOn)assert.ok(compareDates(b.openedOn,dateAt(after))<=0,'future built date '+label);
}

try {
  if(w.founding){
    assert.equal(Object.keys(game.companies).length,0,'sandbox must start empty');
    assert.ok(found({type:'found',name:'Soak Test Railway',capital:3_000_000,publicShares:8000}),'founding command declined');
    const road=session.state.founded[0]!.id;
    assert.ok(found({type:'charter',railroad:road,from:'toledo',to:'detroit',spec:DEFAULT_SPEC}),'charter command declined');
    const project=session.state.projects.find(p=>p.railroad===road);
    assert.ok(project,'missing founded project');
    found({type:'bribe',project:project.id});
    found({type:'meetingCall',railroad:road,call:false});
  }
  memory(0);
  while(closed<months){
    assert.ok(!session.state.finished,'campaign ended before requested soak horizon '+when(session.state));
    const day=session.state.clock.day;
    if(day===3||day===8){
      const action=chooseTrade(day===3?'buy':'sell');
      if(action)found(action);
    }
    // Reload or validate on a mid-month day every quarter.
    if(day===15&&closed%3===0)verifySave();
    const before=session.state;const closing=closesMonth(before);
    if(closing){
      // The exact same nextDay kernel drives synchronous and delayed replies.
      // Hold every sixth close and exercise ordered player submissions against
      // the completed date. Check the state before applying those orders.
      let done!: (s:RailGameState)=>void;
      let next!:RailGameState;
      const queued:RailAction[]=[];
      if(closed%6===5){
        session.tick((_s,d)=>{done=d;});
        const buy=chooseTrade('buy');if(buy){session.submit(buy);session.submit(buy);queued.push(buy,buy);queuedOrders+=2;}
        session.tick(()=>{throw Error('duplicate flight');});
        assert.equal(session.state,before,'in-flight state published prematurely');
      }
      const t=performance.now();next=nextDay(before);closeMs.push(performance.now()-t);
      checkDay(before,next,true);
      if(done){
        let expected=next;
        for(const a of queued)expected=command(expected,a);
        done(next);done(next);
        assert.equal(session.queuedCount,0,'queued orders not drained');
        assert.equal(hash(stringifySave(session.state)),hash(stringifySave(expected)),'queued orders not exactly once');
      }else session.tick((_s,d)=>d(next));
      closed++;days++;
      const h=verifySave(), g=session.state;
      checkpoints.push({month:closed,date:when(g),hash:h,days,worthCount:g.worthHistory.length,roads:Object.keys(g.companies).length,built:g.built.length,news:g.news.length,cash:g.cash,finished:g.finished});
      if(closed%6===0||closed===months){memory(closed);console.log(w.id,'month',closed,when(g),'roads',Object.keys(g.companies).length,'heap MiB',(holds.at(-1)!.heapUsed/1048576).toFixed(1),'save KiB',(saveBytes.at(-1)!/1024).toFixed(1));}
    }else{
      const t=performance.now();session.tick((s,d)=>d(nextDay(s)));tickMs.push(performance.now()-t);
      checkDay(before,session.state,false);days++;
      if(w.id==='trunk-five-years'&&before.year===1869&&before.month===9&&before.clock.day===23){
        assert.equal(session.state.clock.day,24);
        const events=session.state.news.filter(n=>n.text.includes('Black Friday.'));
        assert.ok(events.some(n=>n.occurred?.day===24&&n.arrival?.day===24),'Black Friday notice missing at actual date');
        blackFriday=true;
      }
    }
    assert.ok(days<=months*31,'unbounded campaign');
  }
  assert.equal(checkpoints.length,months);assert.ok(orders.some(o=>o.accepted&&o.type==='buy'),'no accepted trades');
  if(w.id==='trunk-five-years'&&months===60)assert.ok(blackFriday,'did not cross September 24, 1869');
  if(w.founding&&months>=24)assert.ok(session.state.built.some(x=>x.railroad===session.state.founded[0]?.id),'founded railway failed to complete any track');
  const result={workload:id,scenario:w.scenario,seed:w.seed,mode,months,days,start:seedStart,end:when(session.state),node:process.version,platform:process.platform,arch:process.arch,gc:typeof globalThis.gc==='function',
    initMs:+initMs.toFixed(3),tick:stats(tickMs),close:stats(closeMs),save:stats(saveMs),maxSaveBytes:Math.max(...saveBytes),maxSaveChars:Math.max(...saveChars),
    reloads,queuedOrders,blackFriday,orders,checkpoints,memory:holds};
  mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify(result,null,2)+'\n');
  if(mode==='reload'&&months===w.months)writeFileSync(output+'.save.json',stringifySave(session.state));
  console.log('PASS',id,mode,months,'months',days,'days',reloads,'reloads',queuedOrders,'queued orders',JSON.stringify({tick:result.tick,close:result.close,save:result.save}));
}catch(error){
  console.error('FAILED',id,mode,'at',when(session.state),'completed months',closed,'days',days,error);
  // Persist the location and prior validated checkpoints without exposing a
  // false success or hiding a real invariant failure.
  mkdirSync(dirname(output),{recursive:true});writeFileSync(output+'.failure.json',JSON.stringify({workload:id,mode,closed,days,date:when(session.state),error:String(error),checkpoints},null,2));
  process.exitCode=1;
}
