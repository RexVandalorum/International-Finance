const { chromium } = require('playwright');
const { pathToFileURL } = require('url');
const path = require('path');
const fs = require('fs');
const assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve('playtest/The Iron Barons - G5A.html')).href;
const expected = ['rooms','townhouse','mansion','newport',null,null,'opera',null,'art',null,null,null,null];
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
      for(let i=0;i<expected.length;i++){
        const img=images.nth(i); await img.evaluate(el => el.decode());
        const actual=await img.evaluate(el=>({src:el.src, w:el.naturalWidth,h:el.naturalHeight,mode:getComputedStyle(el).imageRendering,width:el.getBoundingClientRect().width,painted:el.classList.contains('painted-item-art')}));
        const id=expected[i];
        if(id){
          assert.equal(actual.src, 'data:image/webp;base64,'+fs.readFileSync('src/assets/spending/'+id+'.webp').toString('base64'));
          assert.equal(actual.w,440);assert.equal(actual.h,260);
          assert.equal(actual.mode,'auto');assert.equal(actual.painted,true);
        }else{
          assert.match(actual.src,/^data:image\/png;base64,/);
          assert.equal(actual.mode,'pixelated');assert.equal(actual.painted,false);
        }
        assert.ok(actual.width>0&&actual.width<=viewport.width);
      }
      const before = await images.nth(3).getAttribute('src');
      const resort = page.locator('.item-card').nth(3).locator('select');
      if(await resort.locator('option').count()>1){
        await resort.selectOption({index:1});
        assert.equal(await images.nth(3).getAttribute('src'),before);
      }
      await page.screenshot({path:'playtest/spending-'+viewport.width+'.png',fullPage:true});
      assert.deepEqual(errors,[]);
      console.log('PASS',viewport.width,'all 13 spending tiles, six exact painted images, seven legacy fallbacks, smooth/pixel render modes');
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
