const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),serve=require('./serve.cjs');
const dir=path.resolve('playtest');
let html;
const AUTO='international-finance:rail:save:v7';
const prefix='international-finance:rail:';
const getState=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.state,AUTO);
const date=page=>page.locator('.dateline').innerText();
const readDay=async page=>Number((await date(page)).match(/^\d+/)?.[0]);
const speed=(page,s)=>page.getByRole('button',{name:s+' speed',exact:true});
const pause=page=>page.getByRole('button',{name:'Pause',exact:true}).click();
const reason=page=>page.getByRole('status',{name:'Clock pause reason'});
const waitReason=(page,label)=>page.waitForFunction(label=>document.querySelector('[aria-label="Clock pause reason"]')?.textContent.includes(label),label);
const file=(page,f)=>page.locator('input[type=file]').setInputFiles({name:f,mimeType:'application/json',buffer:fs.readFileSync(path.join(dir,f))});
const waitDay=(page,d)=>page.waitForFunction(d=>Number(document.querySelector('.dateline')?.textContent.match(/^\d+/)?.[0])>=d,d);
async function upload(page,f) {
 await page.goto(html);
 await page.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
 await file(page,f);
 await page.locator('.title-card').waitFor({state:'detached'});
 await page.locator('summary[aria-label^="Game menu"]').waitFor();
 await page.waitForFunction(key=>!!localStorage.getItem(key),AUTO);
}
async function stays(page,d,ms=850) {
 await page.waitForTimeout(ms);
 assert.equal(await date(page),d);
 assert.equal(await page.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');
}
(async()=>{
 const server=await serve(path.join(dir,'The Iron Barons - Step 3J.html'));html=server.url;
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',args:['--no-sandbox']});
 const errors=[];
 const noAgents=['lobby','press','detective','attorney','wire','guards','broker'];
 const newPage=async settings=>{
  const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  await context.addInitScript(({prefix,settings})=>{
    for (const [key,value] of Object.entries(settings)) localStorage.setItem(prefix+key,typeof value==='string'?value:JSON.stringify(value));
  },{prefix,settings});
  const page=await context.newPage();page.setDefaultTimeout(30000);
  page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});
  return page;
 };
 try {
  const legacy=await newPage({'agent-word-off':noAgents,popups:{on:false,off:[],mineOnly:false}});
  await legacy.goto(html);
  await legacy.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
  await file(legacy,'damaged.json');
  await legacy.getByText('That file is not a readable saved game.',{exact:false}).waitFor();
  await file(legacy,'legacy.json');
  await legacy.getByText('saved by an older version',{exact:false}).waitFor();
  await file(legacy,'fresh.json');
  await legacy.locator('.title-card').waitFor({state:'detached'});
  await legacy.waitForFunction(key=>!!localStorage.getItem(key),AUTO);
  assert.equal(await readDay(legacy),1);
  await stays(legacy,await date(legacy));
  for (const s of ['½×','1×','2×','4×']) assert.ok(await speed(legacy,s).isEnabled());
  assert.equal(await legacy.getByRole('group',{name:'Clock'}).getByRole('button').count(),5);
  await speed(legacy,'½×').click();
  await legacy.keyboard.press('ArrowUp');
  assert.equal(await speed(legacy,'1×').getAttribute('aria-pressed'),'true');
  await legacy.keyboard.press('ArrowUp');
  assert.equal(await speed(legacy,'2×').getAttribute('aria-pressed'),'true');
  await legacy.keyboard.press('ArrowUp');
  assert.equal(await speed(legacy,'4×').getAttribute('aria-pressed'),'true');
  await waitDay(legacy,4);
  await legacy.keyboard.press('Space');
  await stays(legacy,await date(legacy));
  console.log('PASS: invalid/legacy save handling, all four speeds, keyboard ladder, exact manual pause, no skip control');

  const opts={gazette:{hide:{yours:[],others:[]},pause:['market','event']}};
  const p=await newPage(opts);
  await upload(p,'overlap.json');
  assert.equal(await readDay(p),23);
  const initial=await date(p);
  await stays(p,initial);
  await speed(p,'4×').click();
  const picture=p.locator('.popup90').filter({hasText:/Black Friday/});
  await picture.waitFor();
  const stop=await date(p);
  assert.equal(await readDay(p),24);
  await waitReason(p,'Event notice');
  assert.equal(await p.locator('[role=dialog][aria-modal=true]').count(),1);
  for(const s of ['½×','1×','2×','4×']) assert.equal(await speed(p,s).isEnabled(),false);
  await p.keyboard.press('Space');
  await p.keyboard.press('ArrowUp');
  await stays(p,stop,1000);
  const event=await getState(p);
  assert.ok(event.events.includes('black-friday'));
  const stories=event.news.filter(n=>n.text.includes('Black Friday.')||n.text.includes('Gold is run up to 162'));
  assert.equal(stories.length,2);
  assert.ok(stories.every(n=>n.id&&n.occurred.day===24&&n.arrival.day===24));
  console.log('PASS: 4× stops on actual Black Friday arrival, real occurrence/arrival dates, no keyboard bypass');

  await picture.getByRole('button',{name:'Review next notice',exact:true}).click();
  const agent=p.locator('.agent-word-popup');
  await agent.getByText('Broker test letter arrives on the 24th.',{exact:true}).waitFor();
  await waitReason(p,'Agent report');
  assert.equal(await p.locator('[role=dialog][aria-modal=true]').count(),1);
  await stays(p,stop);
  await agent.getByRole('button',{name:'Review next notice',exact:true}).click();
  await waitReason(p,'Gazette news');
  assert.equal(await p.locator('[role=dialog][aria-modal=true]').count(),0);
  await stays(p,stop);
  await p.keyboard.press('Space');
  await waitDay(p,25);
  await pause(p);
  assert.ok(await readDay(p)>=25);
  assert.equal(await p.locator('.agent-word-popup').count(),0);
  console.log('PASS: picture, separate agent letter, and Gazette pause resolve in order without advancing or replaying');

  const stay=await newPage(opts);
  await upload(stay,'overlap.json');
  await speed(stay,'4×').click();
  await stay.locator('.popup90').filter({hasText:/Black Friday/}).getByRole('button',{name:'Carry on, paused',exact:true}).click();
  await stay.locator('.agent-word-popup').getByRole('button',{name:'Carry on, paused',exact:true}).click();
  await waitReason(stay,'Gazette news');
  assert.equal(await readDay(stay),24);
  await stays(stay,await date(stay));
  await stay.reload();
  await stay.getByRole('button',{name:/Continue/}).first().click();
  assert.equal(await readDay(stay),24);
  assert.equal(await stay.locator('.popup90').count(),0);
  await stays(stay,await date(stay));
  console.log('PASS: explicit carry-on-paused survives the queue; exact-date reload does not replay old news');

  const disabled=await newPage({'agent-word-off':noAgents,popups:{on:false,off:[],mineOnly:false},gazette:{hide:{yours:[],others:[]},pause:[]}});
  await upload(disabled,'overlap.json');
  await speed(disabled,'4×').click();
  await waitDay(disabled,25);
  await pause(disabled);
  assert.equal(await disabled.locator('.popup90').count(),0);
  assert.equal(await reason(disabled).count(),0);
  console.log('PASS: opt-out preferences do not cause unwanted news stops');

  const closing=await newPage({'agent-word-off':noAgents,popups:{on:false,off:[],mineOnly:false},report:'monthly','report-popup':'1'});
  await upload(closing,'month-close.json');
  await speed(closing,'4×').click();
  const report=closing.getByRole('dialog',{name:'Report',exact:true});
  await report.waitFor({timeout:60000});
  const closeDate=await date(closing);
  assert.equal(await readDay(closing),1);
  await waitReason(closing,'Report');
  await stays(closing,closeDate);
  const closed=await getState(closing);
  assert.equal(closed.clock.day,1);
  assert.equal(closed.monthClose.cash.closing,closed.cash);
  await report.getByRole('button',{name:'Pause after report',exact:true}).click();
  await report.getByRole('button',{name:'Carry On',exact:true}).click();
  await report.waitFor({state:'detached'});
  await stays(closing,closeDate);
  console.log('PASS: actual monthly close report pauses on opening day before next tick and stays paused after dismissal');
  assert.deepEqual(errors,[]);
  console.log('PASS: no uncaught browser exceptions');
 } finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

