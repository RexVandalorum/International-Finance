const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve('playtest/The Iron Barons - G5D.html')).href;
const expected = ['rooms','townhouse','mansion','newport','yacht-0','railcar-0','opera','trotters-0','art','church-0','university-0','charity-0','trip-0'];
const series = [
  {index:4,kind:'yacht',choices:['launch','coastal','ocean']},
  {index:5,kind:'railcar',choices:['business','palace','hotel']},
  {index:7,kind:'trotters',choices:['saddle','pair','stable']},
  {index:9,kind:'church',choices:['parsonage','chapel','brownstone','cathedral']},
  {index:10,kind:'university',choices:['womens','institute','university','ivy']},
  {index:11,kind:'charity',choices:['alms','hospital','asylum']},
  {index:12,kind:'trip',choices:['saratoga','europe','nile','alaska']}
];
async function checkImage(img,id,viewport){
  await img.evaluate(el=>el.decode());
  const actual=await img.evaluate(el=>({src:el.src,w:el.naturalWidth,h:el.naturalHeight,mode:getComputedStyle(el).imageRendering,width:el.getBoundingClientRect().width,painted:el.classList.contains('painted-item-art')}));
  if(id){
    assert.equal(actual.src,'data:image/webp;base64,'+fs.readFileSync('src/assets/spending/'+id+'.webp').toString('base64'));
    assert.equal(actual.w,440);assert.equal(actual.h,260);
    assert.equal(actual.mode,'auto');assert.equal(actual.painted,true);
  }else{
    assert.match(actual.src,/^data:image\/png;base64,/);
    assert.equal(actual.mode,'pixelated');assert.equal(actual.painted,false);
  }
  assert.ok(actual.width>0&&actual.width<=viewport.width);
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox'] });
  try {
    for (const viewport of [{width:1440,height:900},{width:390,height:844}]) {
      const context = await browser.newContext({viewport, offline:true});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url);
      await page.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
      await page.locator('input[type=file]').setInputFiles(path.resolve('playtest/spending-review.json'));
      await page.locator('.title-card').waitFor({state:'detached'});
      await page.getByRole('button',{name:'Private life',exact:true}).click();
      await page.getByRole('tab',{name:'Spending',exact:true}).click();
      await page.getByRole('heading',{name:'Spending Your Own Money'}).waitFor();
      const images = page.locator('.item-card img.item-art');
      assert.equal(await images.count(), expected.length);
      // Explicitly choose the first entry before checking each series.
      for(const entry of series){
        await page.locator('.item-card').nth(entry.index).locator('select').selectOption(entry.choices[0]);
      }
      for(let i=0;i<expected.length;i++) await checkImage(images.nth(i),expected[i],viewport);
      // Every variant, including Alaska, is visible in the synthetic 1870 review save.
      for(const entry of series){
        const select=page.locator('.item-card').nth(entry.index).locator('select');
        assert.deepEqual(await select.locator('option').evaluateAll(els=>els.map(el=>el.value)),entry.choices);
        for(let i=0;i<entry.choices.length;i++){
          await select.selectOption(entry.choices[i]);
          await checkImage(images.nth(entry.index),entry.kind+'-'+i,viewport);
        }
      }
      const before = await images.nth(3).getAttribute('src');
      const resort = page.locator('.item-card').nth(3).locator('select');
      if(await resort.locator('option').count()>1){
        await resort.selectOption({index:1});
        assert.equal(await images.nth(3).getAttribute('src'),before);
      }
      await page.screenshot({path:'playtest/spending-'+viewport.width+'.png',fullPage:true});
      assert.deepEqual(errors,[]);
      console.log('PASS',viewport.width,'all 13 spending tiles, every one of 30 painted illustrations, smooth rendering');
      await context.close();
      const galleryContext = await browser.newContext({viewport,offline:true});
      const galleryPage = await galleryContext.newPage();
      const galleryErrors = [];
      galleryPage.on('pageerror', e => galleryErrors.push(e.message));
      await galleryPage.goto(url);
      await galleryPage.getByRole('button',{name:'Load a Saved Game',exact:true}).click();
      await galleryPage.locator('input[type=file]').setInputFiles(path.resolve('playtest/gallery-review.json'));
      await galleryPage.locator('.title-card').waitFor({state:'detached'});
      await galleryPage.getByRole('button',{name:'Private life',exact:true}).click();
      await galleryPage.getByRole('tab',{name:'Gallery',exact:true}).click();
      await galleryPage.getByRole('heading',{name:'Your Gallery'}).waitFor();
      const galleryImages=galleryPage.locator('.gallery-piece img');
      assert.equal(await galleryImages.count(),18);
      const expectedGallery=new Set(["mill","aristotle","selfportrait","pitcher","europa","halsman","grimaldi","blueboy","holyfamily","philip","colonna","more","slaveship","wheat","pastoral","eucharist","immaculate","cavalier"].map(id=>'data:image/webp;base64,'+fs.readFileSync('src/assets/spending/painting-'+id+'.webp').toString('base64')));
      for(const image of await galleryImages.all()){
        await image.evaluate(el=>el.decode());
        const actual=await image.evaluate(el=>({src:el.src,w:el.naturalWidth,h:el.naturalHeight,width:el.clientWidth,height:el.clientHeight,mode:getComputedStyle(el).imageRendering,painted:el.classList.contains('painted-gallery-art'),alt:el.alt}));
        assert.ok(expectedGallery.delete(actual.src),'Unexpected or duplicate gallery painting');
        assert.ok(actual.alt.includes(', by '));
        assert.equal(actual.mode,'auto');assert.equal(actual.painted,true);
        assert.ok(actual.w>0&&actual.h>0&&actual.width>0&&actual.width<=150&&actual.height<=120);
        assert.ok(Math.abs(actual.width/actual.height-actual.w/actual.h)<0.06,'Distorted gallery painting');
      }
      assert.equal(expectedGallery.size,0);
      await galleryPage.screenshot({path:'playtest/gallery-'+viewport.width+'.png',fullPage:true});
      assert.deepEqual(galleryErrors,[]);
      console.log('PASS',viewport.width,'all 18 authentic gallery paintings, no distortion, offline');
      await galleryContext.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
