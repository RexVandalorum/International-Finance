const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=path.resolve('playtest'),url=pathToFileURL(path.join(dir,'The Iron Barons - Step 5A.html')).href;
const prefix='international-finance:rail:',auto=prefix+'save:v7';
const readState=f=>JSON.parse(fs.readFileSync(path.join(dir,f))).state;
const current=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.state,auto);
const workspace=p=>p.getByRole('group',{name:'Workspace',exact:true});
const desk=p=>p.getByRole('main',{name:"Baron's Desk",exact:true});
const openDesk=p=>workspace(p).getByRole('button',{name:'Baron’s Desk',exact:true}).click();
const openMap=p=>workspace(p).getByRole('button',{name:'Map',exact:true}).click();
async function load(p,file){
 await p.goto(url);
 await p.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await p.locator('input[type=file]').setInputFiles(path.join(dir,file));
 await p.locator('.title-card').waitFor({state:'detached'});
 await desk(p).waitFor();await p.waitForFunction(k=>!!localStorage.getItem(k),auto);
 assert.deepEqual(await current(p),readState(file),'dashboard import changes authoritative game state');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(prefix=>{
   for (const [k,v] of Object.entries({'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'monthly','report-popup':'1'}))
     localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 },prefix);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
 try{
   await load(p,'desk-start.json');
   const original=await current(p);
   const initialDate=await p.locator('.dateline').innerText();
   assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await desk(p).locator('.baron-metric').filter({hasText:'Cash in hand'}).locator('dd').textContent(),'$'+Math.round(original.cash).toLocaleString('en-US'));
   assert.equal(await desk(p).locator('.baron-table tbody tr').count(),Object.values(original.companies).filter(c=>c.controller==='player').length);
   await p.screenshot({path:path.join(dir,'desk-desktop.png')});
   await desk(p).getByRole('button',{name:'Your banker',exact:true}).click();
   await p.getByRole('tab',{name:'Banker',exact:true}).waitFor();
   assert.equal(await p.getByRole('tab',{name:'Banker',exact:true}).getAttribute('aria-selected'),'true');
   await openDesk(p);
   await desk(p).locator('.baron-table tbody th button').first().click();
   const finance=p.getByRole('tab',{name:'Finances',exact:true});await finance.waitFor();
   assert.equal(await finance.getAttribute('aria-selected'),'true');
   await openDesk(p);await desk(p).getByRole('button',{name:'Open markets',exact:true}).click();
   await p.getByRole('tablist',{name:'Markets',exact:true}).waitFor();
   await openDesk(p);await desk(p).getByRole('button',{name:'Political office',exact:true}).click();
   await p.getByRole('complementary',{name:'Politics',exact:true}).waitFor();
   await openDesk(p);await openMap(p);await p.locator('.map-stage').waitFor();
   await openDesk(p);await desk(p).waitFor();
   assert.equal(await p.locator('.dateline').innerText(),initialDate);
   assert.deepEqual(await current(p),original,'read-only navigation changed save');
   await p.setViewportSize({width:390,height:844});
   await desk(p).waitFor();
   assert.ok(await desk(p).evaluate(e=>e.scrollWidth<=e.clientWidth+2),'dashboard must fit narrow viewport');
   await p.screenshot({path:path.join(dir,'desk-narrow.png')});
   await p.setViewportSize({width:1440,height:900});
   await p.reload();await p.getByRole('button',{name:/Continue/}).first().click();await desk(p).waitFor();
   assert.deepEqual(await current(p),original,'reload changed save');
   const empty=await ctx.newPage();empty.on('pageerror',e=>errors.push(e.message));await load(empty,'desk-empty.json');
   await desk(empty).getByText('You do not control a railroad at present.',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS desk landing, actual balances/control, direct banker/company/market/politics navigation, map, reload, narrow layout, no-controlled-roads state and no state mutation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
