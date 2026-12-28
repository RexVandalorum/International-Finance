const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(60000);
    await page.goto(pathToFileURL(path.resolve('iron-barons.html')).href);
    await page.getByRole('button',{name:'Start a New Game',exact:true}).click();
    await page.getByRole('button',{name:'Choose a Scenario'}).click();
    await page.getByRole('button',{name:'Play The Trunk Line Wars',exact:true}).click();
    await page.getByRole('button',{name:/^Play as /}).click();
    await page.locator('.title-card').waitFor({state:'detached'});
    const map=page.locator('.map-stage .rail-map.fill');
    await map.waitFor();
    const chicago=map.locator('.city[aria-label^="Chicago,"] circle').nth(1);
    await chicago.waitFor();
    const read=()=>map.evaluate(el=>{
      const scale=el.getScreenCTM().a;
      const track=el.querySelector('.track'), groups=[...track.querySelectorAll('.segment')];
      const g=groups.find(g=>g.dataset.trackKey.includes('chicago') && g.querySelector('path')?.getAttribute('stroke-width')==='3')
        || groups.find(g=>g.dataset.trackKey.includes('chicago') && g.querySelector('path')?.getAttribute('stroke-linecap')==='round');
      return {scale,ink:Number(track.dataset.trackInk),
        routes:groups.map(g=>[g.dataset.trackKey,g.querySelector('path').getAttribute('d')]),
        sample:g?{key:g.dataset.trackKey,cap:g.querySelector('path').getAttribute('stroke-linecap')}:null};
    });
    const before=await read();
    // M3: each independent Chicago railroad meets the visible station marker.
    // Check local SVG coordinates, so this assertion is independent of zoom.
    const checkHub=()=>map.evaluate(el=>{
      const marker=el.querySelector('.city[aria-label^="Chicago,"] circle:nth-of-type(2)');
      const x=Number(marker.getAttribute('cx')),y=Number(marker.getAttribute('cy'));
      return [...el.querySelectorAll('.track .segment')].filter(g=>g.dataset.trackKey.split('|')[1].split('~').includes('chicago')).map(g=>{
        const track=g.querySelector('path'),hit=[...el.querySelectorAll('.track-picks .hit')].find(p=>p.dataset.pickKey===g.dataset.trackKey);
        const ends=[track.getPointAtLength(0),track.getPointAtLength(track.getTotalLength())];
        return {key:g.dataset.trackKey,gap:Math.min(...ends.map(p=>Math.hypot(p.x-x,p.y-y))),hit:hit.getAttribute('d')===track.getAttribute('d')};
      });
    });
    const hub=await checkHub();
    assert.ok(hub.length>=5,'Chicago has multiple separate approaches');
    for(const entry of hub){
      assert.ok(entry.gap<=.09,entry.key+' meets the Chicago station');
      assert.ok(entry.hit,entry.key+' retains its independent path hit target');
    }

    assert.ok(before.sample);
    const sample=map.locator(`.segment[data-track-key="${before.sample.key}"] > path`).first();
    const width=()=>sample.evaluate(el=>({units:Number(el.getAttribute('stroke-width')),pixels:Number(el.getAttribute('stroke-width'))*el.getScreenCTM().a}));
    const first=await width();
    fs.mkdirSync('playtest/map-rendering',{recursive:true});
    await map.screenshot({path:'playtest/map-rendering/m4-overview.png'});
    for(let i=0;i<16;i++){
      const p=await chicago.boundingBox();
      assert.ok(p);
      const b=await map.boundingBox();
      assert.ok(b);
      await page.mouse.move(Math.min(b.x+b.width-5,Math.max(b.x+5,p.x+p.width/2)),Math.min(b.y+b.height-5,Math.max(b.y+5,p.y+p.height/2)));
      await page.mouse.wheel(0,-120);
      await page.waitForTimeout(100);
    }
    const after=await read(), last=await width();
    assert.ok(after.scale>before.scale*1.5,'map actually zoomed');
    assert.ok(after.ink<1,'stroke ink capped');
    assert.deepEqual(after.routes,before.routes,'path data and segment keys remain unchanged');
    assert.deepEqual(await checkHub(),hub,'hub geometry and hit targets remain unchanged with zoom');
    assert.equal(after.sample.cap,'round');
    assert.ok(last.units<first.units);
    const unscaled=first.units/before.ink;
    assert.ok(last.pixels<=unscaled*1.25+0.15,'screen thickness capped');
    await map.screenshot({path:'playtest/map-rendering/m4-chicago-zoom.png'});
    await page.getByRole('button',{name:'Traffic',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.map-stage .segment title')?.textContent.includes('tons and passengers'));
    await map.screenshot({path:'playtest/map-rendering/m4-chicago-traffic.png'});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({before:{scale:before.scale,ink:before.ink,width:first},after:{scale:after.scale,ink:after.ink,width:last},segment:before.sample.key,segments:before.routes.length,hub},null,2));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
