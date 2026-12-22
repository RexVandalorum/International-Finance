/** Browser release checks and measurements; no test UI or hooks in the game. */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const dir=path.resolve('playtest'),html=pathToFileURL(path.join(dir,'The Iron Barons - Step 3J.html')).href;
const prefix='international-finance:rail:',auto=prefix+'save:v7';
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const readState=f=>JSON.parse(fs.readFileSync(path.join(dir,f))).state;
const speed=(p,s)=>p.getByRole('button',{name:s+' speed',exact:true});
const pause=p=>p.getByRole('button',{name:'Pause',exact:true}).click();
const current=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.state,auto);
const file=(p,f)=>p.locator('input[type=file]').setInputFiles({name:f,mimeType:'application/json',buffer:fs.readFileSync(path.join(dir,f))});
const report=p=>p.getByRole('dialog',{name:'Report',exact:true});
const date=p=>p.locator('.dateline').innerText();
const waitClose=async(p,n)=>{await p.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key))?.state?.worthHistory?.length===n,{key:auto,n},{timeout:120000});};
const stats=(a)=>{const sorted=[...a].sort((x,y)=>x-y),at=f=>sorted.length?+sorted[Math.max(0,Math.ceil(f*sorted.length)-1)].toFixed(3):null;return {count:a.length,p50:at(.5),p95:at(.95),max:at(1)};};
// Node and Chromium may differ by a few floating-point ULPs (e.g. Math.pow).
// Preserve exact structure, discrete integers, dates and identities. Bound any
// continuous-number roundoff both relatively and absolutely; record it.
function referenceMatch(actual,expected) {
 const summary={roundedValues:0,maxAbs:0,maxRelative:0};
 function compare(a,b,path) {
   if(a===b)return;
   if(typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&!(Number.isInteger(a)&&Number.isInteger(b))){
     const abs=Math.abs(a-b),scale=Math.max(Math.abs(a),Math.abs(b));
     assert.ok(abs<=Math.min(.001,Math.max(1e-9,scale*1e-12)),path+': '+a+' != '+b);
     summary.roundedValues++;summary.maxAbs=Math.max(summary.maxAbs,abs);summary.maxRelative=Math.max(summary.maxRelative,scale?abs/scale:0);return;
   }
   if(a&&b&&typeof a==='object'&&typeof b==='object'){
     assert.equal(Array.isArray(a),Array.isArray(b),path);
     if(Array.isArray(a))assert.equal(a.length,b.length,path);
     assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),path+' keys');
     for(const k of Object.keys(b))compare(a[k],b[k],path+'.'+k);
     return;
   }
   assert.equal(a,b,path);
 }
 compare(actual,expected,'state');
 return summary;
}
async function upload(p,f) {
 await p.goto(html);
 await p.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await file(p,f);
 await p.locator('.title-card').waitFor({state:'detached'});
 await p.locator('summary[aria-label^="Game menu"]').waitFor();
 await p.waitForFunction(key=>!!localStorage.getItem(key),auto);
}
async function loadOver(p,f) {
 await p.locator('summary[aria-label^="Game menu"]').click();
 await p.getByRole('menuitem',{name:'Load a saved game'}).click();
 await file(p,f);
 await p.getByRole('dialog',{name:'Load a Saved Game'}).waitFor({state:'detached'});
}
function init({prefix,mode}) {
 const items={'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'monthly','report-popup':'1','trade-size':'1'};
 for(const [k,v] of Object.entries(items)) localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 const m=window.__releaseMetrics={active:false,hold:false,held:false,sent:[],received:[],ticks:[],dates:[],storage:[],mutations:0,settlementLabels:[]};
 const encoder=new TextEncoder();
 const measure=(v)=>{const t=performance.now();let bytes=null;try{bytes=encoder.encode(JSON.stringify(v)).byteLength}catch{}return {bytes,measurementMs:performance.now()-t};};
 const nativeSet=Storage.prototype.setItem;
 Storage.prototype.setItem=function(key,value){
   const start=performance.now(),out=nativeSet.apply(this,arguments);
   if(m.active&&key===prefix+'save:v7')m.storage.push({at:performance.now(),duration:performance.now()-start,bytes:encoder.encode(String(value)).byteLength});return out;
 };
 const timer=window.setTimeout.bind(window);
 window.setTimeout=function(cb,delay,...args) {
   if(typeof cb!=='function'||delay!==187.5)return timer(cb,delay,...args);
   return timer(function(...x){const active=m.active,start=performance.now();try{return cb(...x)}finally{if(active)m.ticks.push(performance.now()-start);}},delay,...args);
 };
 let last='';
 const observer=new MutationObserver(()=>{
   const text=document.querySelector('.dateline')?.textContent??'';
   const settlement=document.querySelector('.settlement-feedback')?.textContent;
   if(settlement && m.settlementLabels.at(-1)!==settlement)m.settlementLabels.push(settlement);
   if(m.active)m.mutations++;
   if(text&&text!==last){last=text;if(m.active)m.dates.push({text,at:performance.now()});}
 });
 observer.observe(document,{subtree:true,childList:true,characterData:true});
 if(mode==='fallback'){Object.defineProperty(window,'Worker',{value:undefined});return;}
 const Native=window.Worker;
 window.Worker=class extends Native {
   constructor(...args){
     super(...args);
     this.releaseCloseIds=new Set();
     this.addEventListener('message',e=>{
       if(!this.releaseCloseIds.delete(e.data?.id))return;
       const end=performance.now(),req=m.sent.find(x=>x.id===e.data.id);
       const rec={id:e.data.id,at:end,roundTripMs:req?end-req.at:null,hasFlow:!!e.data.flows,key:e.data.flows?.key,error:!!e.data.error};
       if(m.active)Object.assign(rec,measure(e.data));m.received.push(rec);
       if(m.hold){e.stopImmediatePropagation();m.held=true;m.deliver=()=>{m.hold=false;m.held=false;this.onmessage?.(e);};}
     });
   }
   postMessage(msg,...args){
     // The map has its own worker with independent request IDs. Do not
     // intercept or count its unrelated messages.
     if(!msg?.state||!Array.isArray(msg.knownFlowKeys))return super.postMessage(msg,...args);
     this.releaseCloseIds.add(msg.id);
     const rec={id:msg.id,knownKeys:msg.knownFlowKeys.length};
     if(m.active)Object.assign(rec,measure(msg));rec.at=performance.now();m.sent.push(rec);
     if(mode==='throw'){this.releaseCloseIds.delete(msg.id);throw new Error('Regression fixture forces postMessage failure');}
     return super.postMessage(msg,...args);
   }
 };
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox']});
 const errors=[],matrix=[];
 const newPage=async(mode='worker')=>{
  const c=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  await c.addInitScript(init,{prefix,mode});
  const p=await c.newPage();p.setDefaultTimeout(30000);
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
  return p;
 };
 const result={matrix,queue:null,replace:null,performance:null};
 let pilotBrowserState;
 try{
   for(const fixture of manifest){
     const p=await newPage();
     await upload(p,fixture.start);
     const old=await date(p);
     await p.waitForTimeout(350);assert.equal(await date(p),old);
     await speed(p,'4×').click();
     await waitClose(p,fixture.worthCount);
     await report(p).waitFor();
     const actual=await current(p),roundoff=referenceMatch(actual,readState(fixture.expected));
     if(fixture.label==='trunk-lines-1865')pilotBrowserState=actual;
     assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
     const transport=await p.evaluate(()=>({sent:window.__releaseMetrics.sent,received:window.__releaseMetrics.received}));
     assert.equal(transport.sent.length,1);
     assert.equal(transport.received.length,1);
     assert.equal(transport.received[0].error,false);
     matrix.push({scenario:fixture.label,roads:fixture.roads,speed:4,mode:'worker',result:'reference match',roundoff,workerMs:transport.received[0].roundTripMs});
     console.log('PASS',fixture.label,'paused load, actual worker close, reference match',JSON.stringify(roundoff));
     await p.context().close();
   }
   const pilot=manifest.find(f=>f.label==='trunk-lines-1865');
   for(const [s,mode] of [['½×','worker'],['1×','fallback'],['2×','throw'],['4×','fallback']]){
     const p=await newPage(mode);
     await upload(p,pilot.start);
     await speed(p,s).click();
     await waitClose(p,pilot.worthCount);
     await report(p).waitFor();
     const actual=await current(p),roundoff=referenceMatch(actual,readState(pilot.expected));
     assert.deepEqual(actual,pilotBrowserState);
     if(mode!=='worker')assert.ok((await p.evaluate(()=>window.__releaseMetrics.settlementLabels)).some(x=>x.includes('Closing the books on this page')),'visible local fallback');
     matrix.push({scenario:pilot.label,roads:pilot.roads,speed:s,mode,result:'exact Chromium state match',roundoff});
     console.log('PASS',s,mode,'exact pilot close');
     await p.context().close();
   }
   // A failed local settlement must leave the last committed date visible,
   // pause, and allow the exact same month to complete on retry.
   const failed=await newPage('fallback');
   await upload(failed,pilot.start);
   await failed.evaluate(()=>{
     const native=window.structuredClone;
     let armed=true;
     window.structuredClone=(value,...args)=>{
       if(armed&&value?.clock&&value?.companies&&value?.scenarioId==='trunk-lines-1865'){
         armed=false;throw new Error('Regression fixture forces one local settlement failure');
       }
       return native(value,...args);
     };
   });
   await speed(failed,'4×').click();
   await failed.locator('.settlement-error').waitFor({state:'visible'});
   assert.match(await failed.locator('.settlement-error').innerText(),/Start the clock to try again/);
   assert.equal(await failed.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
   assert.deepEqual(await current(failed),readState(pilot.start));
   await speed(failed,'4×').click();
   await waitClose(failed,pilot.worthCount);await report(failed).waitFor();
   assert.deepEqual(await current(failed),pilotBrowserState);
   await failed.locator('.settlement-error').waitFor({state:'detached'});
   result.retry={result:'forced local failure pauses, preserves last state, and retries exactly'};
   console.log('PASS local settlement failure, visible pause and exact retry');
   await failed.context().close();

   const q=await newPage();
   await upload(q,pilot.start);
   await q.getByRole('navigation',{name:'Drawers'}).getByRole('button',{name:'Railroads',exact:true}).click();
   const buy=q.locator('tr[data-road="hudson-river"]').getByRole('button',{name:/^Buy \d+ /}).first();
   await buy.waitFor();const lot=Number((await buy.getAttribute('aria-label')).match(/^Buy (\d+)/)[1]);
   assert.ok([1,10,100,1000,10000].includes(lot));
   await q.evaluate(()=>window.__releaseMetrics.hold=true);
   await speed(q,'4×').click();
   await q.waitForFunction(()=>window.__releaseMetrics.held,{},{timeout:120000});
   const lastDate=await date(q);
   assert.match(await q.locator('.settlement-feedback').innerText(), /Closing the books/);
   for(let i=0;i<3;i++)await buy.click();
   await q.waitForFunction(()=>document.querySelector('.settlement-feedback')?.textContent.includes('3 queued'));
   await pause(q);
   assert.equal(await date(q),lastDate);
   assert.deepEqual(await current(q),readState(pilot.start));
   await q.evaluate(()=>window.__releaseMetrics.deliver());
   await waitClose(q,pilot.worthCount);
   await report(q).waitFor();
   assert.equal(await q.locator('.settlement-feedback').innerText(),'');
   assert.equal(await q.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
   const roundoff=referenceMatch(await current(q),readState('queued-'+lot+'.json'));
   result.queue={commands:3,lot,observedBeforeCommit:0,roundoff,result:'FIFO commands applied once after close'};
   console.log('PASS actual worker wait: three queued player purchases processed once, in order');
   await q.context().close();

   const r=await newPage();
   await upload(r,pilot.start);
   await r.evaluate(()=>window.__releaseMetrics.hold=true);
   await speed(r,'4×').click();
   await r.waitForFunction(()=>window.__releaseMetrics.held,{},{timeout:120000});
   await loadOver(r,'replacement.json');
   await r.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.state?.seed===3,auto);
   const replacement=await current(r),replacementDate=await date(r);
   assert.equal(await r.locator('.settlement-feedback').innerText(),'');
   await r.evaluate(()=>window.__releaseMetrics.deliver());await r.waitForTimeout(1000);
   assert.equal(await r.locator('.settlement-feedback').innerText(),'');
   assert.equal(await date(r),replacementDate);assert.deepEqual(await current(r),replacement);
   result.replace={result:'stale real worker reply ignored after load'};
   console.log('PASS replacing game during pending worker reply preserves replacement');
   await r.context().close();

   const perf=await newPage();
   await upload(perf,'perf-start.json');
   // The Step 4D budget was measured with the ordinary map/Gazette drawer, not the new landing desk.
   await perf.getByRole('navigation',{name:'Drawers',exact:true}).getByRole('button',{name:'Gazette',exact:true}).click();
   const cdp=await perf.context().newCDPSession(perf);
   await cdp.send('Performance.enable');
   const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const startMetrics=await metrics();
   const before=await current(perf),n=before.worthHistory.length;
   await perf.evaluate(()=>{const m=window.__releaseMetrics;m.active=true;m.start=performance.now();m.dates.push({at:m.start,text:document.querySelector('.dateline').textContent});});
   await speed(perf,'4×').click();
   await waitClose(perf,n+1);await report(perf).waitFor();
   await report(perf).getByRole('button',{name:'Pause after report',exact:true}).click();
   await report(perf).getByRole('button',{name:'Carry On',exact:true}).click();
   await report(perf).waitFor({state:'detached'});
   await speed(perf,'4×').click();
   await waitClose(perf,n+2);await report(perf).waitFor();
   await perf.evaluate(()=>{const m=window.__releaseMetrics;m.active=false;m.end=performance.now();});
   const endMetrics=await metrics();
   const raw=await perf.evaluate(()=>window.__releaseMetrics);
   const endState=await current(perf);
   const ordinary=raw.dates.slice(1).flatMap((d,i)=>parseInt(d.text,10)===parseInt(raw.dates[i].text,10)+1?[d.at-raw.dates[i].at]:[]);
   const first=raw.dates[0],last=raw.dates.at(-1);
   assert.ok(ordinary.length>=50,'ordinary date samples');
   assert.equal(endState.worthHistory.length,n+2);
   assert.equal(raw.sent.length,2);assert.equal(raw.received.length,2);
   assert.ok(raw.storage.length>0);
   result.performance={
     scenario:before.scenarioId,roads:Object.keys(before.companies).length,calendarDays:raw.dates.length-1,
     wallMs:raw.end-raw.start,ordinaryRenderedDayIntervalMs:stats(ordinary),targetNominalMs:187.5,
     clockCallbackSyncMs:stats(raw.ticks),workerRequestJsonBytes:raw.sent.map(s=>s.bytes),workerReplyJsonBytes:raw.received.map(s=>s.bytes),
     workerRoundTripMs:raw.received.map(s=>s.roundTripMs),flowPlanReplies:raw.received.map(s=>({hasFlow:s.hasFlow,key:s.key??null})),
     knownPlanCounts:raw.sent.map(s=>s.knownKeys),measurementOverheadMs:[...raw.sent,...raw.received].reduce((s,x)=>s+(x.measurementMs??0),0),
     autosaveWrites:raw.storage.length,autosaveWriteMs:stats(raw.storage.map(x=>x.duration)),largestAutosaveUtf8Bytes:Math.max(...raw.storage.map(x=>x.bytes)),
     domMutationBatches:raw.mutations,domDateChanges:raw.dates.length-1,heapStartBytes:startMetrics.JSHeapUsedSize,heapEndBytes:endMetrics.JSHeapUsedSize,
     layoutCountDelta:endMetrics.LayoutCount-startMetrics.LayoutCount,scriptDurationSeconds:endMetrics.ScriptDuration-startMetrics.ScriptDuration,
     firstDate:first.text,lastDate:last.text
   };
   console.log('PERFORMANCE',JSON.stringify(result.performance));
   await report(perf).getByRole('button',{name:'Pause after report',exact:true}).click();
   await report(perf).getByRole('button',{name:'Carry On',exact:true}).click();
   await perf.getByRole('button',{name:'Traffic',exact:true}).click();
   await perf.waitForFunction(()=>document.querySelector('.map-stage .track .segment title')?.textContent.includes('tons and passengers'));
   await perf.getByRole('button',{name:'Town names',exact:true}).click();
   await perf.waitForFunction(()=>document.querySelectorAll('.map-stage .city-label').length===0);
   await perf.getByRole('button',{name:'Town names',exact:true}).click();
   await perf.waitForFunction(()=>document.querySelectorAll('.map-stage .city-label').length>0);
   console.log('PASS memoized map switches traffic and town names');
   await perf.context().close();
   assert.deepEqual(errors,[]);
   console.log('PASS zero uncaught browser errors');
 }finally{
   fs.writeFileSync(path.join(dir,'browser-metrics.json'),JSON.stringify(result,null,2));
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
