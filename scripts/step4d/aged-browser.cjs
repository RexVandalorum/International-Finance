/** Import a five-year save, reload autosave, and settle the next real month. */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),serve=require('../step3j/serve.cjs');
const [html,dir,out]=process.argv.slice(2);
const prefix='international-finance:rail:',auto=prefix+'save:v7';
const initial=JSON.parse(fs.readFileSync(path.join(dir,'aged-start.json'))).state;
const expected=JSON.parse(fs.readFileSync(path.join(dir,'aged-closed.json'))).state;
const current=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key))?.state,auto);
const referenceMatch=(actual,expected)=>{
 const summary={roundedValues:0,maxAbs:0,maxRelative:0};
 function compare(a,b,p){
  if(a===b)return;
  if(typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&!(Number.isInteger(a)&&Number.isInteger(b))){
   const abs=Math.abs(a-b),scale=Math.max(Math.abs(a),Math.abs(b));
   assert.ok(abs<=Math.min(.001,Math.max(1e-9,scale*1e-12)),p+': '+a+' != '+b);
   summary.roundedValues++;summary.maxAbs=Math.max(summary.maxAbs,abs);summary.maxRelative=Math.max(summary.maxRelative,scale?abs/scale:0);return;
  }
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
   assert.equal(Array.isArray(a),Array.isArray(b),p);
   if(Array.isArray(a))assert.equal(a.length,b.length,p);
   assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),p+' keys');
   for(const k of Object.keys(b))compare(a[k],b[k],p+'.'+k);
   return;
  }
  assert.equal(a,b,p);
 }
 compare(actual,expected,'state');return summary;
};
(async()=>{
 const server=await serve(path.resolve(html));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 await context.addInitScript(prefix=>{
  const items={'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'monthly','report-popup':'1','trade-size':'1'};
  for(const [k,v] of Object.entries(items))localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 },prefix);
 const p=await context.newPage();p.setDefaultTimeout(45000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  const start=Date.now();
  await p.goto(server.url);
  await p.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
  await p.locator('input[type=file]').setInputFiles(path.resolve(dir,'aged-start.json'));
  await p.locator('.title-card').waitFor({state:'detached'});
  await p.waitForFunction(key=>!!localStorage.getItem(key),auto);
  const loadMs=Date.now()-start;
  assert.deepEqual(await current(p),initial,'import changed aged state');
  assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
  await p.reload();
  await p.getByRole('button',{name:/Continue/}).first().click();
  await p.locator('.title-card').waitFor({state:'detached'});
  assert.deepEqual(await current(p),initial,'autosave did not restore aged state');
  const t=Date.now();
  await p.getByRole('button',{name:'4× speed',exact:true}).click();
  await p.waitForFunction(({auto,n})=>JSON.parse(localStorage.getItem(auto))?.state?.worthHistory?.length===n,{auto,n:expected.worthHistory.length},{timeout:120000});
  const report=p.getByRole('dialog',{name:'Report',exact:true});await report.waitFor();
  const roundoff=referenceMatch(await current(p),expected);
  assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
  await report.getByRole('button',{name:'Pause after report',exact:true}).click();
  await report.getByRole('button',{name:'Carry On',exact:true}).click();
  await p.waitForTimeout(1000);
  const actual=await current(p);
  referenceMatch(actual,expected);assert.deepEqual(errors,[]);
  const result={loadMs,closeAndReportMs:Date.now()-t-1000,ageMonths:initial.worthHistory.length-1,start:[initial.year,initial.month,initial.clock.day],end:[actual.year,actual.month,actual.clock.day],archiveMonths:actual.archive.length,saveChars:await p.evaluate(k=>localStorage.getItem(k).length,auto),roundoff,result:'aged import, autosave reload and actual monthly settlement passed'};
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log('PASS aged save',JSON.stringify(result));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
