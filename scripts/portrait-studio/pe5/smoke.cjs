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
   await ready();assert.equal(await page.getByRole('button',{name:'Begin',exact:true}).isDisabled(),false);
   await page.getByLabel('Studio ancestry').selectOption('East Asian');await ready();
   assert.equal(await page.getByRole('group',{name:'Base face'}).getByRole('button').count(),1);
   await birth.selectOption(String(arrival-40));await ready();
   assert.equal(await page.getByLabel('Facial hair',{exact:true}).isDisabled(),true);
   const styles=async()=>page.getByLabel('Hairstyle',{exact:true}).locator('option').evaluateAll(opts=>opts.map(o=>o.value));
   assert.ok((await styles()).includes('smooth-chignon'));assert.ok(!(await styles()).includes('straight-side'));
   await page.getByLabel('Hairstyle',{exact:true}).selectOption('smooth-chignon');await ready();
   await page.getByLabel('Gender',{exact:true}).selectOption('male');
   await birth.selectOption(String(arrival-40));await ready();
   for(const [ancestry,count] of [['European',4],['African',2],['South Asian',2],['East Asian',2]]){
    await page.getByLabel('Studio ancestry').selectOption(ancestry);await ready();
    assert.equal(await page.getByRole('group',{name:'Base face'}).getByRole('button').count(),count);
   }
   await page.getByLabel('Studio ancestry').selectOption('');await ready();
   await page.getByRole('button',{name:/South Asian · Middle-aged man/}).last().click();await ready();
   const select=(label,value)=>page.getByLabel(label,{exact:true}).selectOption(value);
   assert.ok((await styles()).includes('straight-center'));assert.ok(!(await styles()).includes('smooth-chignon'));
   await select('Hairstyle','straight-center');await ready();
   assert.match(await page.getByLabel('Hair color',{exact:true}).locator('option[value="original"]').textContent(),/Deep brown-black/);
   await select('Facial hair','beard');await select('Hair color','auburn');
   await select('Eyewear','tortoise');await select('Ornament','watch-chain');await select('Cloth tone','navy');await select('Backdrop','office');
   await page.getByText('Face and complexion',{exact:true}).click();
   await select('Skin tone','olive');await select('Eye color','green');
   await page.getByLabel('Eye spacing',{exact:true}).fill('60');
   await page.getByText('Accessory fit',{exact:true}).click();
   await page.getByLabel('Horizontal fit',{exact:true}).fill('3');
   await page.getByLabel('Face the other way',{exact:true}).check();
   const beforeMesh=await ready();assert.notEqual(beforeMesh,first);
   await page.getByRole('button',{name:'Adjust hair / beard',exact:true}).click();
   const hairGrid=page.getByRole('group',{name:'Hair alignment grid'});
   await hairGrid.waitFor();
   const hairPoint=hairGrid.getByRole('button',{name:'Hair point 5: middle center'});
   const hairDot=hairPoint.locator('.grooming-dot');
   const startHair=Number(await hairDot.getAttribute('cx'));
   // Keyboard works in mirrored display coordinates.
   await hairPoint.focus();await hairPoint.press('Shift+ArrowRight');
   const movedHair=Number(await hairDot.getAttribute('cx'));assert.ok(movedHair>startHair);
   const hairFit=await ready();assert.notEqual(hairFit,beforeMesh);
   await page.getByRole('button',{name:'Facial hair',exact:true}).click();
   const beardGrid=page.getByRole('group',{name:'Facial hair alignment grid'});
   const beardDot=beardGrid.locator('[data-mesh-point="4"] .grooming-dot');
   await beardDot.scrollIntoViewIfNeeded();
   const box=await beardDot.boundingBox(),startBeard=Number(await beardDot.getAttribute('cy'));
   assert.ok(box);await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height/2+7,{steps:4});await page.mouse.up();
   assert.ok(Number(await beardDot.getAttribute('cy'))>startBeard);
   const adjusted=await ready();assert.notEqual(adjusted,hairFit);
   // Reset affects only the active layer, and a second adjustment persists.
   await page.getByRole('button',{name:'Reset alignment',exact:true}).click();
   assert.equal(await ready(),hairFit);
   await page.getByRole('button',{name:'Hair',exact:true}).click();
   assert.equal(Number(await hairDot.getAttribute('cx')),movedHair);
   await page.getByRole('button',{name:'Facial hair',exact:true}).click();
   const beardPoint=beardGrid.getByRole('button',{name:'Facial hair point 5: middle center'});
   await beardPoint.focus();await beardPoint.press('Shift+ArrowDown');
   const selected=await ready();assert.notEqual(selected,hairFit);
   await page.screenshot({path:'playtest/PE5B-fitting-'+viewport.width+'.png',fullPage:true});
   await page.getByRole('button',{name:'Done adjusting',exact:true}).click();
   assert.equal(await page.locator('.grooming-overlay').count(),0);
   assert.equal(await ready(),selected);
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
   await ctx.close();console.log('PASS: PE5 offline custom baron, '+viewport.width+'px, catalog switch, age/gender, independent grooming overlay and in-game portrait');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
