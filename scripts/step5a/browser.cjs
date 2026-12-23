const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),serve=require('../step3j/serve.cjs');
const dir=path.resolve('playtest');let url;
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
const tab=(p,name)=>tabs(p).getByRole('tab',{name,exact:true}).click();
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
 await openDesk(p);
 await desk(p).getByLabel('Report frequency').selectOption(frequency.toLowerCase());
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
 if(pop&&frequency==='Quarterly')await p.screenshot({path:path.join(dir,'desk-popup.png')});
 await panel.locator('.desk-books summary').click();
 assert.ok((await panel.locator('.desk-books').innerText()).includes('Your Own Account'));
 await panel.locator('.desk-books summary').click();
 const controls=panel.getByRole('group',{name:'Speed after report'});
 const selected=pop&&frequency==='Yearly'?'1× speed after report':'Pause after report';
 await controls.getByRole('button',{name:selected,exact:true}).click();
 assert.equal(await controls.getByRole('button',{name:selected,exact:true}).getAttribute('aria-pressed'),'true');
 const selectedColor=await controls.getByRole('button',{name:selected,exact:true}).evaluate(e=>getComputedStyle(e).backgroundColor);
 const otherColor=await controls.getByRole('button',{name:selected==='Pause after report'?'1× speed after report':'Pause after report',exact:true}).evaluate(e=>getComputedStyle(e).backgroundColor);
 assert.notEqual(selectedColor,otherColor,'selected report speed must be visually distinct');
 if(pop){
   const [check,select,carry]=await Promise.all([
     panel.getByRole('checkbox',{name:'Pop up automatically'}).boundingBox(),
     panel.getByRole('combobox',{name:'Report frequency'}).boundingBox(),
     panel.getByRole('button',{name:'Carry On',exact:true}).boundingBox()]);
   assert.ok(Math.abs(check.y-select.y)<10&&Math.abs(carry.y-select.y)<10,'delivery and carry controls share a line');
 }
 await panel.getByRole('button',{name:'Carry On',exact:true}).click();
 if(pop){
   await popup(p).waitFor({state:'detached'});
   await p.getByRole('tablist',{name:'Markets',exact:true}).waitFor();
 }else{
   await map(p).waitFor();
 }
 if(selected==='1× speed after report'){
   await p.getByRole('button',{name:'1× speed',exact:true}).waitFor();
   await p.waitForFunction(()=>document.querySelector('[aria-label="1× speed"]')?.getAttribute('aria-pressed')==='true');
   await p.getByRole('button',{name:'Pause',exact:true}).click();
 }
 await p.waitForTimeout(600);assert.equal(await p.locator('.dateline').innerText(),date,'dismissal stays paused');
 console.log('PASS scheduled '+frequency+' report '+(pop?'pop-up':'drawer')+' pauses and dismisses correctly');
}
(async()=>{
 const server=await serve(path.join(dir,'The Iron Barons - Step 5A.html'));url=server.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox']});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(prefix=>{
   for (const [k,v] of Object.entries({'agent-word-off':['lobby','press','detective','attorney','wire','guards','broker'],popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]},report:'quarterly','report-popup':'1'}))
     if(localStorage.getItem(prefix+k)===null)localStorage.setItem(prefix+k,typeof v==='string'?v:JSON.stringify(v));
 },prefix);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 try{
   await load(p,'desk-start.json');
   const original=await current(p);
   const initialDate=await p.locator('.dateline').innerText();
   assert.equal(await p.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
   assert.equal(await overview(p).locator('.desk-balances>div').filter({hasText:'Cash in hand'}).locator('strong').textContent(),'$'+Math.round(original.cash).toLocaleString('en-US'));
   const companies=desk(p).locator('.company-accounts');
   assert.equal(await tabs(p).getByRole('tab').count(),5);
   const bounds=await Promise.all([desk(p).boundingBox(),map(p).boundingBox()]);
   assert.ok(bounds[1].x>=bounds[0].x+bounds[0].width-2&&bounds[1].width>600,'drawer and map must sit side by side');
   await p.evaluate(()=>window.__deskMapNode=document.querySelector('.map-stage'));
   await p.screenshot({path:path.join(dir,'desk-desktop.png')});
   await p.getByRole('button',{name:'Traffic',exact:true}).click();
   await p.waitForFunction(()=>document.querySelector('.map-stage .track .segment title')?.textContent.includes('tons and passengers'));
   await overview(p).waitFor();
   await p.getByRole('button',{name:'Who controls',exact:true}).click();
   await overview(p).getByRole('button',{name:'Customize tiles'}).click();
   await overview(p).getByRole('checkbox',{name:'Markets'}).check();
   await overview(p).getByRole('checkbox',{name:'Personal spending'}).uncheck();
   await overview(p).getByRole('button',{name:'Move Politics up'}).click();
   await overview(p).getByRole('button',{name:'Done',exact:true}).click();
   assert.equal(await overview(p).locator('.tile-spending').count(),0);
   await desk(p).getByRole('button',{name:'Custom',exact:true}).click();
   await tabs(p).getByRole('tab',{name:'Overview'}).press('ArrowRight');
   assert.equal(await tabs(p).getByRole('tab',{name:'Your Dealings',exact:true}).getAttribute('aria-selected'),'true');
   await desk(p).getByRole('combobox',{name:'From',exact:true}).waitFor();
   await tab(p,'Agents');await desk(p).getByText('Active today',{exact:true}).waitFor();
   await tab(p,'Investments');await desk(p).locator('.holdings').waitFor();
   await desk(p).getByRole('button',{name:'Year',exact:true}).click();
   await tab(p,'Companies');
   assert.equal(await companies.locator('.company-tile').count(),Object.values(original.companies).filter(c=>c.controller==='player').length);
   await companies.locator('.company-name').first().click();
   await companies.getByRole('button',{name:'+ New view',exact:true}).click();
   await companies.getByRole('textbox',{name:'Name'}).fill('Debt watch');
   await companies.getByRole('checkbox',{name:'Bonded debt',exact:true}).check();
   await companies.getByRole('button',{name:'Move Bonded debt left',exact:true}).click();
   await companies.getByRole('checkbox',{name:'Share price',exact:true}).uncheck();
   await companies.getByRole('button',{name:'Done',exact:true}).click();
   const cols=await companies.locator('.company-tile').first().locator('.company-facts dt').allTextContents();
   assert.ok(cols.includes('Bonded debt')&&!cols.includes('Share price'));
   await companies.scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(dir,'desk-companies.png')});
   await tab(p,'Overview');
   await overview(p).getByRole('button',{name:'Your banker',exact:true}).click();
   await p.getByRole('tab',{name:'Banker',exact:true}).waitFor();
   assert.equal(await p.getByRole('tab',{name:'Banker',exact:true}).getAttribute('aria-selected'),'true');
   await openDesk(p);
   await tab(p,'Companies');
   await companies.locator('.company-name').first().click();
   await companies.getByRole('button',{name:'Open finances'}).first().click();
   const finance=p.getByRole('tab',{name:'Finances',exact:true});await finance.waitFor();
   assert.equal(await finance.getAttribute('aria-selected'),'true');await companies.waitFor();
   await p.getByRole('tablist',{name:'Railroad report'}).getByRole('tab',{name:'Overview',exact:true}).click();
   const yours=p.locator('.boardroom .seat.yours');
   await yours.first().waitFor();
   assert.equal(await yours.first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(224, 66, 11)');
   const color=p.getByLabel('Color for your roads');
   await color.evaluate(e=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'#2784d6');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});
   await p.waitForFunction(()=>getComputedStyle(document.querySelector('.boardroom .seat.yours')).backgroundColor==='rgb(39, 132, 214)');
   await color.evaluate(e=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'#e0420b');e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));});
   await p.keyboard.press('Escape');
   await tab(p,'Overview');await overview(p).getByRole('button',{name:'Open markets',exact:true}).click();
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
   assert.equal(await overview(p).locator('.tile-spending').count(),0);
   await overview(p).locator('.tile-market').waitFor();
   await tab(p,'Companies');await companies.locator('.company-name').first().click();
   assert.deepEqual(await companies.locator('.company-tile').first().locator('.company-facts dt').allTextContents(),cols,'company view persisted');
   await p.screenshot({path:path.join(dir,'desk-report.png')});
   const empty=await ctx.newPage();empty.on('pageerror',e=>errors.push(e.message));await load(empty,'desk-empty.json');
   await tab(empty,'Companies');await desk(empty).getByText('No controlled companies recorded.',{exact:true}).waitFor();
   const custom=await ctx.newPage();await load(custom,'desk-year-end.json');
   await desk(custom).getByRole('button',{name:'Custom',exact:true}).click();
   await desk(custom).getByRole('combobox',{name:'From',exact:true}).selectOption({label:'Oct 1865'});
   await desk(custom).getByRole('combobox',{name:'Through',exact:true}).selectOption({label:'Nov 1865'});
   for(const name of ['Companies','Investments','Agents','Your Dealings','Overview']){
     await tab(custom,name);await desk(custom).getByText('Oct 1865 – Nov 1865',{exact:true}).waitFor();
   }
   await custom.close();
   const history=await ctx.newPage();history.on('pageerror',e=>errors.push(e.message));
   await load(history,'desk-history.json');
   await tab(history,'Your Dealings');await desk(history).getByText('Changed maintenance',{exact:true}).waitFor();
   await tab(history,'Agents');await desk(history).getByText(/returned from the wharf/).waitFor();
   assert.ok(!(await desk(history).innerText()).includes('Not yet delivered'));
   await history.reload();await history.getByRole('button',{name:/Continue/}).first().click();
   await tab(history,'Your Dealings');await desk(history).getByText('Changed maintenance',{exact:true}).waitFor();
   await history.close();
   for(const [file,frequency,pop] of [['desk-quarter-end.json','Quarterly',true],['desk-year-end.json','Yearly',true],['desk-quarter-end.json','Quarterly',false]]){
     const scheduled=await ctx.newPage();scheduled.on('pageerror',e=>errors.push(e.message));
     await testScheduled(scheduled,file,frequency,pop);await scheduled.close();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS unified drawer, map identity and controls, column views and persistence, report drilldown, direct actions, narrow layout, reload and no state mutation');
 }catch(e){
   await p.screenshot({path:path.join(dir,'desk-error.png')});
   console.error(errors,await desk(p).innerText({timeout:1000}).catch(()=>'Drawer closed'));throw e;
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
