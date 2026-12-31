const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve('playtest/The Iron Barons - PE5.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const ctx=await browser.newContext({viewport,offline:true}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.getByRole('button',{name:'Start a New Game',exact:true}).click();
   await page.getByRole('button',{name:'Choose a Scenario'}).click();
   await page.locator('.scenario-play').first().click();
   await page.getByRole('tab',{name:'Make your own',exact:true}).click();
   await page.locator('.studio-easel .painted-portrait-sitter').waitFor();
   const catalog=page.getByRole('button',{name:'Painted catalog',exact:true}),studio=page.getByRole('button',{name:'Custom portrait studio',exact:true});
   const birth=page.getByLabel('Year of birth',{exact:true});
   const arrival=Math.max(...await birth.locator('option').evaluateAll(els=>els.map(el=>Number(el.value))))+20;
   await studio.click();
   const preview=page.locator('.calibrated-frame img');
   const ready=async()=>{await preview.waitFor();await page.waitForFunction(()=>document.querySelector('.calibrated-frame')?.getAttribute('aria-busy')==='false');await preview.evaluate(im=>im.decode());return preview.getAttribute('src')};
   const first=await ready();assert.ok(first.startsWith('data:image/png'));
   await birth.selectOption(String(arrival-20));assert.notEqual(await ready(),first);
   await page.getByLabel('Gender',{exact:true}).selectOption('female');
   assert.equal(await page.getByRole('button',{name:'Begin',exact:true}).isDisabled(),true);
   await birth.selectOption(String(arrival-40));await ready();
   assert.equal(await page.getByLabel('Facial hair',{exact:true}).isDisabled(),true);
   await page.getByLabel('Gender',{exact:true}).selectOption('male');
   await birth.selectOption(String(arrival-40));await ready();
   const select=(label,value)=>page.getByLabel(label,{exact:true}).selectOption(value);
   await select('Hairstyle','swept');await select('Facial hair','beard');await select('Hair color','auburn');
   await select('Eyewear','gold');await select('Ornament','stickpin');await select('Cloth tone','navy');await select('Backdrop','office');
   await page.getByText('Face and complexion',{exact:true}).click();
   await select('Skin tone','olive');await select('Eye color','green');
   await page.getByLabel('Eye spacing',{exact:true}).fill('60');
   await page.getByText('Accessory fit',{exact:true}).click();
   await page.getByLabel('Horizontal fit',{exact:true}).fill('3');
   await page.getByLabel('Face the other way',{exact:true}).check();
   const selected=await ready();assert.notEqual(selected,first);
   // Mode switch must not lose the custom draft or affect catalog filters.
   await catalog.click();await page.locator('.studio-easel .painted-portrait-sitter').waitFor();
   await studio.click();assert.equal(await ready(),selected);
   await page.getByLabel('Name',{exact:true}).fill('Portrait Pilot');
   await page.locator('.new-game').evaluate(el=>el.scrollTop=0);
   await page.screenshot({path:'playtest/PE5-'+viewport.width+'.png',fullPage:true});
   await page.getByRole('button',{name:'Begin',exact:true}).click();
   await page.locator('.title-card').waitFor({state:'detached'});
   await page.getByRole('button',{name:'Private life',exact:true}).click();
   const live=page.locator('.studio-rendered-portrait').first();await live.waitFor();assert.equal(await live.getAttribute('src'),selected);
   assert.deepEqual(errors,[]);
   await ctx.close();console.log('PASS: PE5 offline custom baron, '+viewport.width+'px, catalog switch, age/gender and in-game portrait');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
