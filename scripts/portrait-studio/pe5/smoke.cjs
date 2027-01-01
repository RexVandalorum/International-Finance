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
   const catalog=page.getByRole('button',{name:'Portrait catalog',exact:true}),studio=page.getByRole('button',{name:'Custom portrait studio',exact:true});
   // Illustrated, offline-decoded method cards and European defaults.
   assert.equal(await page.getByLabel('Ancestry',{exact:true}).inputValue(),'European');
   for(const button of [catalog,studio]){
    assert.equal(await button.locator('img').count(),1);
    await button.locator('img').evaluate(im=>im.decode());
    assert.ok(await button.locator('img').evaluate(im=>im.naturalWidth>0));
   }
   const birth=page.getByLabel('Year of birth',{exact:true});
   const arrival=Math.max(...await birth.locator('option').evaluateAll(els=>els.map(el=>Number(el.value))))+20;
   await studio.click();
   const preview=page.locator('.calibrated-frame img');
   const ready=async()=>{await preview.waitFor();await page.waitForFunction(()=>document.querySelector('.calibrated-frame')?.getAttribute('aria-busy')==='false');await preview.evaluate(im=>im.decode());return preview.getAttribute('src')};
   const first=await ready();assert.ok(first.startsWith('data:image/png'));
   assert.equal(await page.getByLabel('Studio ancestry').inputValue(),'European');
   const bases=page.getByRole('group',{name:'Base face',exact:true});
   assert.equal(await bases.getByRole('button').count(),4);
   assert.ok((await bases.getByRole('button').allTextContents()).every(s=>s.trim()===''));
   for(const button of await bases.getByRole('button').all())assert.ok(await button.getAttribute('aria-label'));
   const tileGroup=label=>page.getByRole('group',{name:label,exact:true});
   const tile=(label,id)=>tileGroup(label).locator('button[data-choice="'+id+'"]');
   const pick=async(label,id)=>{const button=tile(label,id);await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');};
   // Every visible grooming tile has an accessible name and tooltip; there are
   // no grooming dropdowns, and non-empty style thumbnails decode locally.
   for(const label of ['Hairstyle','Facial hair','Hair color','Facial hair color']){
    assert.equal(await page.getByLabel(label,{exact:true}).locator('option').count(),0);
    const buttons=await tileGroup(label).getByRole('button').all();assert.ok(buttons.length>0);
    for(const button of buttons){
     const tip=await button.getAttribute('title');assert.ok(tip);assert.equal(await button.getAttribute('aria-label'),tip);
    }
   }
   for(const label of ['Hairstyle','Facial hair'])for(const im of await tileGroup(label).locator('img').all())await im.evaluate(i=>i.decode());
   for(const label of ['Hair color','Facial hair color']){
    assert.equal(await tileGroup(label).getByRole('button').count(),8);
    for(const button of await tileGroup(label).getByRole('button').all()){
     const box=await button.boundingBox();assert.ok(box);
     assert.equal(Math.round(box.width),28);assert.equal(Math.round(box.height),28);
    }
   }
   await page.screenshot({path:'playtest/PE5F default studio-'+viewport.width+'.png',fullPage:true});
   await birth.selectOption(String(arrival-20));assert.notEqual(await ready(),first);
   await page.getByLabel('Gender',{exact:true}).selectOption('female');
   await ready();assert.equal(await page.getByRole('button',{name:'Begin',exact:true}).isDisabled(),false);
   await page.getByLabel('Studio ancestry').selectOption('East Asian');await ready();
   assert.equal(await page.getByRole('group',{name:'Base face'}).getByRole('button').count(),1);
   await birth.selectOption(String(arrival-40));await ready();
   assert.ok((await Promise.all((await tileGroup('Facial hair').getByRole('button').all()).map(b=>b.isDisabled()))).every(Boolean));
   const styles=async()=>tileGroup('Hairstyle').getByRole('button').evaluateAll(opts=>opts.map(o=>o.dataset.choice));
   assert.ok((await styles()).includes('smooth-chignon'));assert.ok(!(await styles()).includes('straight-side'));
   await pick('Hairstyle','smooth-chignon');await ready();
   await page.getByLabel('Gender',{exact:true}).selectOption('male');
   await birth.selectOption(String(arrival-40));await ready();
   for(const [ancestry,count] of [['European',4],['African',2],['Middle Eastern',2],['South Asian',2],['East Asian',2],['Indigenous American',2]]){
    await page.getByLabel('Studio ancestry').selectOption(ancestry);await ready();
    assert.equal(await page.getByRole('group',{name:'Base face'}).getByRole('button').count(),count);
   }
   // Both added ancestries have independent face libraries at every age and gender.
   for(const ancestry of ['Middle Eastern','Indigenous American'])for(const gender of ['male','female']){
    await page.getByLabel('Gender',{exact:true}).selectOption(gender);await page.getByLabel('Studio ancestry').selectOption(ancestry);await ready();
    for(const [years,age] of [[20,'Young'],[40,'Middle-aged'],[70,'Elderly']]){
     await birth.selectOption(String(arrival-years));await ready();
     assert.equal(await bases.getByRole('button').count(),gender==='male'?2:1);
     assert.match(await bases.getByRole('button').first().getAttribute('aria-label'),new RegExp(ancestry+' · '+age));
     for(const im of await bases.locator('img').all())await im.evaluate(i=>i.decode());
    }
   }
   await page.getByLabel('Gender',{exact:true}).selectOption('male');
   await birth.selectOption(String(arrival-40));await ready();
   await page.getByLabel('Studio ancestry').selectOption('Indigenous American');await ready();
   await bases.getByRole('button').last().click();await ready();
   assert.deepEqual((await styles()).slice(0,3),['none','buzz-stubble','coils-close']);
   await pick('Hairstyle','none');const bare=await ready();
   await pick('Hairstyle','buzz-stubble');const short=await ready();assert.notEqual(short,bare);
   await pick('Hairstyle','coils-close');assert.notEqual(await ready(),short);
   await pick('Hairstyle','buzz-stubble');assert.equal(await ready(),short);
   await page.screenshot({path:'playtest/PE5G close-shaven studio-'+viewport.width+'.png',fullPage:true});
   await page.getByLabel('Studio ancestry').selectOption('South Asian');await ready();
   await page.getByRole('button',{name:/South Asian · Middle-aged man/}).last().click();await ready();
   const select=(label,value)=>page.getByLabel(label,{exact:true}).selectOption(value);
   assert.ok((await styles()).includes('straight-center'));assert.ok(!(await styles()).includes('smooth-chignon'));
   await pick('Hairstyle','straight-center');await ready();
   assert.match(await tile('Hair color','original').getAttribute('title'),/Deep brown-black/);
   await pick('Facial hair','beard');await pick('Hair color','auburn');
   await tile('Facial hair color','auburn').focus();await tile('Facial hair color','auburn').press('Enter');
   assert.equal(await tile('Facial hair color','auburn').getAttribute('aria-pressed'),'true');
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
   assert.equal(await page.getByLabel('Ancestry',{exact:true}).inputValue(),'European');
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
