/** Matched same-browser trials, running only instrumented copies of the builds. */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [baseline,candidate,fixture,output]=process.argv.slice(2);
const prefix='international-finance:rail:',key=prefix+'save:v7';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const init=prefix=>{
 const items={'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'monthly','report-popup':'1','trade-size':'1'};
 for(const [k,v] of Object.entries(items))localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 const m=window.__step4cProbe={active:false,mapRenders:0,appRenders:0,dates:[],longTasks:[],mutations:0};
 let last='';
 new MutationObserver(()=>{
  if(!m.active)return;
  m.mutations++;
  const text=document.querySelector('.dateline')?.textContent;
  if(text&&text!==last){last=text;m.dates.push({text,at:performance.now()});}
 }).observe(document,{subtree:true,childList:true,characterData:true});
 if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{
  if(m.active)m.longTasks.push(...list.getEntries().map(e=>e.duration));
 }).observe({type:'longtask'});
};
const current=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
const stat=a=>{const s=[...a].sort((a,b)=>a-b);return {count:s.length,p50:s[Math.max(0,Math.ceil(s.length*.5)-1)]??null,p95:s[Math.max(0,Math.ceil(s.length*.95)-1)]??null,max:s.at(-1)??null};};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 async function trial(html){
  const c=await browser.newContext({viewport:{width:1440,height:900}});
  try{
   await c.addInitScript(init,prefix);
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(60000);
   await p.goto(pathToFileURL(path.resolve(html)).href);
   await p.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
   await p.locator('input[type=file]').setInputFiles(path.resolve(fixture));
   await p.locator('.title-card').waitFor({state:'detached'});
   await p.locator('summary[aria-label^="Game menu"]').waitFor();
   await p.waitForFunction(key=>!!localStorage.getItem(key),key);
   await p.waitForTimeout(350);
   const n=(await current(p)).worthHistory.length;
   const report=p.getByRole('dialog',{name:'Report',exact:true});
   const cdp=await c.newCDPSession(p);await cdp.send('Performance.enable');
   const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
   const start=await metrics();
   await p.evaluate(()=>{const m=window.__step4cProbe;m.dates.push({text:document.querySelector('.dateline').textContent,at:performance.now()});m.active=true;m.start=performance.now();});
   for(let i=1;i<=2;i++){
    await p.getByRole('button',{name:'4× speed',exact:true}).click();
    await p.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key))?.state?.worthHistory?.length===n,{key,n:n+i},{timeout:120000});
    await report.waitFor();
    if(i===1){await report.getByRole('button',{name:'Carry on, paused',exact:true}).click();await report.waitFor({state:'detached'});}
   }
   const raw=await p.evaluate(()=>{const m=window.__step4cProbe;m.active=false;m.end=performance.now();return m;});
   const finish=await metrics(),state=await current(p);
   await report.getByRole('button',{name:'Carry on, paused',exact:true}).click();
   await p.waitForTimeout(250);
   // Semantic SVG presentation, excluding generated IDs and animation styles.
   const map=await p.evaluate(()=>Array.from(document.querySelectorAll('.map-stage svg .track .segment,.map-stage svg .cities .city,.map-stage svg .city-label,.map-stage svg .projects .project-line')).map(e=>({tag:e.tagName,cls:e.getAttribute('class'),d:e.getAttribute('d'),label:e.getAttribute('aria-label'),title:e.querySelector('title')?.textContent,text:e.textContent,children:Array.from(e.querySelectorAll('path,circle,line')).map(x=>['d','r','cx','cy','x1','y1','x2','y2','stroke','fill','stroke-width'].map(k=>x.getAttribute(k)))})));
   assert.ok(map.length>0,'map elements present');
   const intervals=raw.dates.slice(1).flatMap((d,i)=>parseInt(d.text,10)===parseInt(raw.dates[i].text,10)+1?[d.at-raw.dates[i].at]:[]);
   assert.ok(intervals.length>=50,'ordinary dates observed');assert.ok(raw.mapRenders>0);assert.deepEqual(errors,[]);
   return {state,map,metrics:{stateHash:hash(state),mapHash:hash(map),mapElements:map.length,mapRenders:raw.mapRenders,appRenders:raw.appRenders,wallMs:raw.end-raw.start,ordinaryDayMs:stat(intervals),longTasks:stat(raw.longTasks),mutations:raw.mutations,dates:raw.dates.map(d=>d.text).filter((t,i,a)=>i===0||t!==a[i-1]),scriptSeconds:finish.ScriptDuration-start.ScriptDuration,layouts:finish.LayoutCount-start.LayoutCount,styleRecalculations:finish.RecalcStyleCount-start.RecalcStyleCount}};
  }finally{await c.close();}
 }
 const pairs=[];
 try{
  for(let i=0;i<3;i++){
   const a={};
   for(const v of i%2?['candidate','baseline']:['baseline','candidate'])a[v]=await trial(v==='baseline'?baseline:candidate);
   assert.deepEqual(a.candidate.state,a.baseline.state,'exact Chromium gameplay state');assert.deepEqual(a.candidate.map,a.baseline.map,'same displayed map semantics');
   assert.ok(a.candidate.metrics.mapRenders<a.baseline.metrics.mapRenders,'fewer primary map renders');
   pairs.push({baseline:a.baseline.metrics,candidate:a.candidate.metrics});console.log('PAIR',i+1,JSON.stringify(pairs.at(-1)));
   fs.writeFileSync(output,JSON.stringify({pairs},null,2));
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
