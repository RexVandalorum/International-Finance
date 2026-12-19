const {chromium}=require('playwright');
const fs=require('fs'), path=require('path'), assert=require('node:assert/strict'), {pathToFileURL}=require('url');
const dir=path.resolve('playtest');
const html=path.join(dir,'The Iron Barons - Step 3E.html');
const AUTO='international-finance:rail:save:v4';
const readAuto=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),AUTO);
const date=page=>page.locator('.dateline').innerText();
const selectFile=(page,file)=>page.locator('input[type=file]').setInputFiles({name:path.basename(file),mimeType:'application/json',buffer:fs.readFileSync(file)});
const pause=async page=>{await page.getByRole('button',{name:'Pause',exact:true}).click();};
async function upload(page,file){
 await page.goto(pathToFileURL(html).href);
 await page.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await selectFile(page,file);
 await page.locator('.title-card').waitFor({state:'detached'});
 await page.locator('summary[aria-label^="Game menu"]').waitFor();
}
async function exported(page,file){
 await page.locator('summary[aria-label^="Game menu"]').click();
 await page.getByRole('menuitem',{name:'Save the game'}).click();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download as a file'}).click();
 await (await dl).saveAs(file);
 await page.getByRole('button',{name:'Close',exact:true}).click();
 return JSON.parse(fs.readFileSync(file,'utf8'));
}
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox']});
const errors=[];
const newPage=async fallback=>{
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 if(fallback) await context.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}));
 const page=await context.newPage(); page.setDefaultTimeout(30000);page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});return page;
};
try{
 const page=await newPage(false);
 await page.goto(pathToFileURL(html).href);
 await page.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await selectFile(page,path.join(dir,'damaged.json'));
 try { await page.getByText('That saved game is not valid JSON.',{exact:false}).waitFor({timeout:15000}); } catch(e) { console.log('Invalid upload page:',(await page.locator('body').innerText()).slice(0,3000)); throw e; }
 await selectFile(page,path.join(dir,'legacy.json'));
 await page.locator('.title-card').waitFor({state:'detached'});
 await page.locator('summary[aria-label^="Game menu"]').waitFor();
 await page.waitForFunction(key=>!!localStorage.getItem(key),AUTO);
 let auto=await readAuto(page);
 assert.equal(auto.version,4);assert.equal(auto.state.clock.day,1);assert.equal(auto.state.clock.legacyMonth,true);
 assert.match(await date(page),/estimated day/);
 await page.waitForTimeout(1000);assert.equal((await readAuto(page)).state.clock.day,1);
 console.log('PASS: v0 import, invalid JSON, versioned migration and paused load');
 await page.getByRole('button',{name:'4× speed',exact:true}).click();
 await page.waitForFunction(()=>Number(document.querySelector('.dateline').textContent.match(/^\d+/)?.[0])>=10);
 await pause(page);
 const before=await date(page);
 await page.waitForTimeout(900);
 assert.equal(await date(page),before);
 const saved=await exported(page,path.join(dir,'midmonth.json'));
 assert.equal(saved.state.clock.day,Number(before.match(/^\d+/)[0]));
 assert.equal(saved.state.exchange.week,Math.min(3,Math.floor((saved.state.clock.day-1)/7)));
 console.log('PASS: 4× tick, weekly market cursor, pause and exact-date download',saved.state.clock);
 await page.reload();
 await page.getByRole('button',{name:/Continue/}).first().click();
 assert.match(await date(page),new RegExp('^'+saved.state.clock.day+' '));
 await page.waitForTimeout(800);assert.match(await date(page),new RegExp('^'+saved.state.clock.day+' '));
 console.log('PASS: autosave reload returns to exact day, paused');
 await page.getByRole('button',{name:'4× speed',exact:true}).click();
 await page.waitForFunction(()=>Number(document.querySelector('.dateline').textContent.match(/^\d+/)?.[0])>=22);
 await pause(page);
 const end=await exported(page,path.join(dir,'late.json'));
 assert.equal(end.state.exchange.week,3);
 const v1={...end,version:1,state:{...end.state}};delete v1.state.clock;
 fs.writeFileSync(path.join(dir,'v1-late.json'),JSON.stringify(v1));
 const migration=await newPage(false);
 await upload(migration,path.join(dir,'v1-late.json'));
 await migration.waitForFunction(key=>!!localStorage.getItem(key),AUTO);
 let m=await readAuto(migration);
 assert.equal(m.state.clock.day,22); assert.equal(m.state.exchange.week,3); assert.deepEqual(m.state.exchange.prices,end.state.exchange.prices);
 console.log('PASS: v1 migration preserves completed exchange week and market data');
 end.state.clock.sequence+=31-end.state.clock.day;end.state.clock.day=31;
 fs.writeFileSync(path.join(dir,'lastday.json'),JSON.stringify(end));
 const states=[];
 for(const fallback of [false,true]){
  const p=await newPage(fallback);
  await upload(p,path.join(dir,'lastday.json'));
  await p.getByRole('button',{name:'4× speed',exact:true}).click();
  await p.waitForFunction(({key,month})=>{const s=JSON.parse(localStorage.getItem(key)||'null');return s&&s.state.month!==month;},{key:AUTO,month:end.state.month},{timeout:60000});
  let state=(await readAuto(p)).state;
  assert.equal(state.clock.legacyMonth,undefined);assert.equal(state.exchange.week,0);
  assert.equal(state.worthHistory.length,end.state.worthHistory.length+1);
  states.push(state);
 }
 for(const s of states) delete s.clock;
 assert.deepEqual(states[0],states[1]);
 console.log('PASS: worker and fallback month-boundary state are identical (excluding pacing field)');
 // Exercise the actual event date in the compiled game.
 const pilot=await newPage(false);
 await upload(pilot,path.join(dir,'black-friday.json'));
 await pilot.waitForFunction(key=>!!localStorage.getItem(key),AUTO);
 let beforePilot=await readAuto(pilot);
 assert.equal(beforePilot.state.clock.day,23);
 assert.equal(beforePilot.state.operatingAccrual.days,22);
 assert.equal(beforePilot.state.events.includes('black-friday'),false);
 await pilot.getByRole('navigation',{name:'Drawers'}).getByRole('button',{name:'Railroads',exact:true}).click();
 await pilot.locator('tr[data-road="ny-central"]').getByRole('button',{name:'NY Central',exact:true}).click();
 const finance=pilot.locator('#road-win-ny-central');
 await finance.getByRole('tab',{name:'Finances',exact:true}).click();
 await finance.getByRole('heading',{name:'This Month — Local Traffic',exact:true}).waitFor();
 assert.match(await finance.innerText(),/Through 22 completed days/);
 assert.match(await finance.innerText(),/Posted to treasury/i);
 assert.match(await finance.innerText(),/Local receipts/i);
 assert.match(await finance.innerText(),/Local working costs/i);
 const postedTile=finance.locator('.fin-tile').filter({hasText:/Posted to treasury/i});
 const expectedPosted=beforePilot.state.operatingAccrual.roads['ny-central'].posted;
 assert.ok((await postedTile.innerText()).includes(expectedPosted.toLocaleString('en-US')));
 console.log('PASS: Finance report displays elapsed days, local receipts, expenses and posted cash');

 await pilot.getByRole('button',{name:'1× speed',exact:true}).click();
 await pilot.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.state?.events?.includes('black-friday'),AUTO,{timeout:30000});
 let event=await readAuto(pilot);
 const stories=event.state.news.filter(n=>n.text.includes('Black Friday.')||n.text.includes('Gold is run up to 162'));
 assert.equal(stories.length,2);
 assert.ok(stories.every(n=>n.day===24&&n.id&&n.occurred.day===24&&n.arrival.day===24));
 assert.ok(event.state.events.includes('exchange-shock:gold:1869-9'));
 console.log('PASS: compiled game commits both Black Friday notices and prices on the 24th');
 assert.equal(event.state.operatingAccrual.days,event.state.clock.day-1);
 const b=beforePilot.state.operatingAccrual.roads['ny-central'], a=event.state.operatingAccrual.roads['ny-central'];
 assert.equal(event.state.companies['ny-central'].treasury-beforePilot.state.companies['ny-central'].treasury,a.posted-b.posted);
 console.log('PASS: compiled game restores daily ledger and posts exact incremental local treasury contribution');
 assert.deepEqual(errors,[]);
 console.log('PASS: no uncaught browser exceptions');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
