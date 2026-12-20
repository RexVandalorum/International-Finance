const {chromium}=require('playwright');
const {pathToFileURL}=require('url');const path=require('path');const fs=require('fs');const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('playtest/The Iron Barons - G1.html')).href;
const file=path.resolve('playtest/The Iron Barons - G1 Artwork Review.json');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || undefined,args:['--no-sandbox']});const errors=[];try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const context=await browser.newContext({viewport,offline:true});await context.addInitScript(()=>{localStorage.setItem('international-finance:rail:popups',JSON.stringify({on:true,off:[],mineOnly:false}));localStorage.setItem('international-finance:rail:agent-word-off',JSON.stringify(['lobby','press','detective','attorney','wire','guards','broker']));localStorage.setItem('international-finance:rail:gazette',JSON.stringify({hide:{yours:[],others:[]},pause:[]}));});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.getByRole('button',{name:'Load a Saved Game',exact:true}).click();await page.locator('input[type=file]').setInputFiles(file);await page.locator('.title-card').waitFor({state:'detached'});await page.getByRole('button',{name:'4× speed',exact:true}).click();
 const popup=page.locator('.popup90').filter({hasText:'G1 artwork review'});await popup.waitFor({timeout:30000});const got=[];let date=await page.locator('.dateline').innerText();
 for(let i=0;i<9;i++){
  const p=page.locator('.popup90').filter({hasText:'G1 artwork review'});await p.waitFor();let name=(await p.locator('.popup90-paper p').first().innerText()).match(/review — ([^.]+)\./)[1];
  const img=p.locator('img.pixel-scene');await img.evaluate(el=>el.decode());const a=await img.evaluate(el=>({w:el.naturalWidth,h:el.naturalHeight,cls:el.className,alt:el.alt,mode:getComputedStyle(el).imageRendering,overlay:getComputedStyle(el.parentElement,'::after').content,display:el.getBoundingClientRect().width,src:el.src.slice(0,25)}));
  const painted=name!=='panic';assert.equal(a.w,painted?1152:96);assert.equal(a.h,painted?672:56);assert.equal(a.cls,painted?'pixel-scene painted-scene':'pixel-scene');assert.equal(a.mode,painted?'auto':'pixelated');assert.equal(a.overlay,painted?'none':'""');assert.ok(a.alt);assert.ok(a.display>0&&a.display<=viewport.width);assert.equal(await page.locator('.dateline').innerText(),date);assert.equal(await page.getByRole('button',{name:'4× speed',exact:true}).isEnabled(),false);got.push(name);console.log(viewport.width,name,JSON.stringify(a));
  if(name==='charter'||name==='birth')await p.screenshot({path:`playtest/${viewport.width}-${name}.png`});
  if(i<8) await p.getByRole('button',{name:/^Next /}).click();else await p.getByRole('button',{name:'Carry on, paused',exact:true}).click();
 }
 assert.equal(new Set(got).size,9);await page.locator('.popup90').waitFor({state:'detached'});assert.equal(await page.getByRole('button',{name:'Pause',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.dateline').innerText(),date);console.log('PASS',viewport.width,'all 9 notices, exact day, paused, offline');await context.close();
 }assert.deepEqual(errors,[]);console.log('PASS no uncaught browser errors');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
