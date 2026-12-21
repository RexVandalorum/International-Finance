const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const dir=path.resolve('playtest'),url=pathToFileURL(path.join(dir,'The Iron Barons - Step 5A.html')).href;
const prefix='international-finance:rail:',auto=prefix+'save:v7';
const readState=f=>JSON.parse(fs.readFileSync(path.join(dir,f))).state;
const current=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.state,auto);
const rail=p=>p.getByRole('navigation',{name:'Drawers',exact:true});
const desk=p=>p.getByRole('complementary',{name:'Baron’s Desk',exact:true});
const overview=p=>desk(p).getByRole('region',{name:'Live overview',exact:true});
const tabs=p=>desk(p).getByRole('tablist',{name:'Baron’s Desk views'});
const map=p=>p.locator('.map-stage');
const openDesk=async p=>{
 if(await rail(p).getByRole('button',{name:'Baron’s Desk',exact:true}).getAttribute('aria-pressed')!=='true')await rail(p).getByRole('button',{name:'Baron’s Desk',exact:true}).click();
 await desk(p).waitFor();
 if(await tabs(p).getByRole('tab',{name:'Overview'}).getAttribute('aria-selected')!=='true')await tabs(p).getByRole('tab',{name:'Overview'}).click();
 await overview(p).waitFor();
};
const openReports=async p=>{await openDesk(p);await tabs(p).getByRole('tab',{name:'Reports'}).click();};
async function load(p,file){
 await p.goto(url);
 await p.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await p.locator('input[type=file]').setInputFiles(path.join(dir,file));
 await p.locator('.title-card').waitFor({state:'detached'});
 await overview(p).waitFor();await map(p).waitFor();await p.waitForFunction(k=>!!localStorage.getItem(k),auto);
 assert.deepEqual(await current(p),readState(file),'dashboard import changes authoritative game state');
}
const popup=p=>p.getByRole('dialog',{name:'Report',exact:true});
async function testScheduled(p,file,frequency,pop){
 await load(p,file);
 const before=await current(p);
 assert.equal(await p.locator('.modal-back:visible').count(),0,'report-gate test must not start with an unrelated required decision');
 await openReports(p);
 await desk(p).getByRole('group',{name:'How often the report comes'}).getByRole('button',{name:frequency,exact:true}).click();
 await desk(p).getByRole('checkbox',{name:'Pop up automatically'}).setChecked(pop);
 await rail(p).getByRole('button',{name:'Markets',exact:true}).click();
 await p.getByRole('button',{name:'4× speed',exact:true}).click();
 const panel=pop?popup(p):desk(p);
 await panel.getByRole('region',{name:frequency+' report',exact:true}).waitFor({timeout:120000});
 await p.waitForFunction(({key,n})=>JSON.parse(localStorage.getItem(key))?.state?.worthHistory?.length===n,{key:auto,n:before.worthHistory.length+1},{timeout:120000});
 const closed=await current(p);assert.equal(closed.clock.day,1);
 assert.ok(closed.monthClose?.reports,'actual completed accounts must be recorded');
 const date=await p.locator('.dateline').innerText();
 await p.waitForTimeout(1000);assert.equal(await p.locator('.dateline').innerText(),date,'report holds the clock');
 if(pop){
   await panel.getByRole('button',{name:'Carry on, paused',exact:true}).click();await popup(p).waitFor({state:'detached'});
   await p.getByRole('tablist',{name:'Markets',exact:true}).waitFor();
 }else{
   assert.equal(await tabs(p).getByRole('tab',{name:'Reports'}).getAttribute('aria-selected'),'true');
   await map(p).waitFor();await tabs(p).getByRole('tab',{name:'Overview'}).click();
 }
 await p.waitForTimeout(600);assert.equal(await p.locator('.dateline').innerText(),date,'dismissal stays paused');
 console.log('PASS scheduled '+frequency+' report '+(pop?'pop-up':'drawer')+' pauses and dismisses correctly');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(prefix=>{
   for (const [k,v] of Object.entries({'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'quarterly','report-popup':'1'}))
     if(localStorage.getItem(prefix+k)===null)localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 },prefix);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000);
 try{
   await load(p,'desk-start.json');
   const original=await current(p);
   const initialDate=await p.locator('.dateline').innerText();
   assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await overview(p).locator('.baron-metric').filter({hasText:'Cash in hand'}).locator('dd').textContent(),'$'+Math.round(original.cash).toLocaleString('en-US'));
   const companies=overview(p).locator('.company-accounts');
   assert.equal(await companies.locator('tbody tr').count(),Object.values(original.companies).filter(c=>c.controller==='player').length);
   const bounds=await Promise.all([desk(p).boundingBox(),map(p).boundingBox()]);
   assert.ok(bounds[1].x>=bounds[0].x+bounds[0].width-2&&bounds[1].width>600,'drawer and map must sit side by side');
   await p.evaluate(()=>window.__deskMapNode=document.querySelector('.map-stage'));
   await p.screenshot({path:path.join(dir,'desk-desktop.png')});
   await p.getByRole('button',{name:'Traffic',exact:true}).click();
   await p.waitForFunction(()=>document.querySelector('.map-stage .track .segment title')?.textContent.includes('tons and passengers'));
   await overview(p).waitFor();
   await p.getByRole('button',{name:'Who controls',exact:true}).click();
   await companies.getByRole('button',{name:'+ New view',exact:true}).click();
   await companies.getByRole('textbox',{name:'Name'}).fill('Debt watch');
   await companies.getByRole('checkbox',{name:'Bonded debt',exact:true}).check();
   await companies.getByRole('button',{name:'Move Bonded debt left',exact:true}).click();
   await companies.getByRole('checkbox',{name:'Dividend cover',exact:true}).uncheck();
   await companies.getByRole('button',{name:'Done',exact:true}).click();
   const cols=await companies.locator('thead th').allTextContents();
   assert.ok(cols.includes('Bonded debt')&&!cols.includes('Dividend cover'));
   await companies.scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(dir,'desk-companies.png')});
   await openReports(p);
   await desk(p).getByRole('tab',{name:'Your roads',exact:true}).click();
   const periodic=desk(p).locator('.company-accounts');
   await periodic.waitFor();
   await periodic.getByRole('button',{name:'+ New view',exact:true}).click();
   await periodic.getByRole('textbox',{name:'Name'}).fill('Period earnings');
   await periodic.getByRole('checkbox',{name:'Gross earnings',exact:true}).check();
   await periodic.getByRole('button',{name:'Done',exact:true}).click();
   assert.ok((await periodic.locator('thead th').allTextContents()).includes('Gross earnings'));
   await periodic.locator('tbody th button').first().click();
   await desk(p).locator('.report-road').waitFor();
   await p.screenshot({path:path.join(dir,'desk-report.png')});
   await p.keyboard.press('d');await overview(p).waitFor();
   assert.deepEqual(await companies.locator('thead th').allTextContents(),cols);
   await overview(p).getByRole('button',{name:'Your banker',exact:true}).click();
   await p.getByRole('tab',{name:'Banker',exact:true}).waitFor();
   assert.equal(await p.getByRole('tab',{name:'Banker',exact:true}).getAttribute('aria-selected'),'true');
   await openDesk(p);
   await companies.locator('tbody th button').first().click();
   const finance=p.getByRole('tab',{name:'Finances',exact:true});await finance.waitFor();
   assert.equal(await finance.getAttribute('aria-selected'),'true');await overview(p).waitFor();
   await p.keyboard.press('Escape');
   await overview(p).getByRole('button',{name:'Open markets',exact:true}).click();
   await p.getByRole('tablist',{name:'Markets',exact:true}).waitFor();
   await openDesk(p);await overview(p).getByRole('button',{name:'Political office',exact:true}).click();
   await p.getByRole('complementary',{name:'Politics',exact:true}).waitFor();
   await openDesk(p);await desk(p).getByRole('button',{name:'Close drawer',exact:true}).click();
   await desk(p).waitFor({state:'detached'});await map(p).waitFor();
   await openDesk(p);await p.keyboard.press('q');await desk(p).getByRole('region',{name:'Quarterly report',exact:true}).waitFor();
   await p.keyboard.press('d');await overview(p).waitFor();
   assert.ok(await p.evaluate(()=>window.__deskMapNode===document.querySelector('.map-stage')),'map DOM must not remount');
   assert.equal(await p.locator('.dateline').innerText(),initialDate);
   assert.deepEqual(await current(p),original,'read-only navigation changed save');
   await p.setViewportSize({width:390,height:844});await overview(p).waitFor();
   assert.ok(await desk(p).evaluate(e=>e.scrollWidth<=e.clientWidth+2),'drawer must fit narrow viewport');
   const nb=await desk(p).boundingBox();assert.ok(nb.width<390*.83,'narrow drawer must leave map exposed');
   await p.screenshot({path:path.join(dir,'desk-narrow.png')});
   await desk(p).getByRole('button',{name:'Close drawer',exact:true}).click();await map(p).waitFor();
   await p.setViewportSize({width:1440,height:900});await p.reload();await p.getByRole('button',{name:/Continue/}).first().click();await overview(p).waitFor();
   assert.deepEqual(await current(p),original,'reload changed save');
   assert.deepEqual(await companies.locator('thead th').allTextContents(),cols,'live company view persisted');
   await openReports(p);await desk(p).getByRole('tab',{name:'Your roads',exact:true}).click();
   assert.ok((await periodic.locator('thead th').allTextContents()).includes('Gross earnings'),'period company view persisted');
   const empty=await ctx.newPage();empty.on('pageerror',e=>errors.push(e.message));await load(empty,'desk-empty.json');
   await overview(empty).getByText('You do not control a railroad at present.',{exact:true}).waitFor();
   for(const [file,frequency,pop] of [['desk-quarter-end.json','Quarterly',true],['desk-year-end.json','Yearly',true],['desk-quarter-end.json','Quarterly',false]]){
     const scheduled=await ctx.newPage();scheduled.on('pageerror',e=>errors.push(e.message));
     await testScheduled(scheduled,file,frequency,pop);await scheduled.close();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS unified drawer, map identity and controls, column views and persistence, report drilldown, direct actions, narrow layout, reload and no state mutation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
