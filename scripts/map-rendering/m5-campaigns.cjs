const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'playtest/map-rendering/campaigns');
const port = 4175;
const origin = 'http://127.0.0.1:' + port;
const fixture = origin + '/scripts/map-rendering/m5-preview.html';
const shard = Number(process.env.MAP_SHARD || 0), shards = Number(process.env.MAP_SHARDS || 1);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function ready() {
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(fixture)).ok) return; } catch {}
    await delay(250);
  }
  throw new Error('Map preview server did not start');
}
const capture = (locator, file) => locator.screenshot({ path: file, animations: 'disabled', timeout: 45000 });
const audit = map => map.evaluate(el => {
  const groups = [...el.querySelectorAll('.track .segment')];
  const picks = [...el.querySelectorAll('.track-picks .hit')];
  const byKey = new Map(picks.map(p => [p.dataset.pickKey, p]));
  const track = el.querySelector('.track');
  const scale = el.getScreenCTM().a;
  return { scale, ink: Number(track.dataset.trackInk), view: [...['x','y','width','height'].map(k=>el.viewBox.baseVal[k])],
    paths: groups.map(g => {
      const p = g.querySelector('path'), pick = byKey.get(g.dataset.trackKey);
      return { key:g.dataset.trackKey, d:p.getAttribute('d'), width:Number(p.getAttribute('stroke-width')),
        cap:p.getAttribute('stroke-linecap'), dash:p.getAttribute('stroke-dasharray'),
        hit:!!pick && pick.getAttribute('d')===p.getAttribute('d') && pick.getAttribute('pointer-events')==='stroke' &&
          !!(pick.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING),
      };
    }), pickCount:picks.length };
});
function verify(data, expected, name) {
  assert.ok(data.view.every(Number.isFinite) && data.view[2]>0 && data.view[3]>0, name+' finite viewBox');
  assert.ok(Number.isFinite(data.scale) && data.scale>0, name+' finite map scale');
  assert.deepEqual([...new Set(data.paths.map(p=>p.key))].sort(), expected, name+' segment identities');
  assert.equal(data.pickCount,data.paths.length,name+' one pick path per segment');
  for (const p of data.paths) {
    assert.ok(/^M-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+(?:L-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+)+$/.test(p.d),name+' valid path '+p.key);
    assert.ok(Number.isFinite(p.width) && p.width>0,name+' positive width '+p.key);
    assert.ok(p.hit,name+' independent pick beneath painted paths '+p.key);
  }
}
const geometry = data => data.paths.map(p=>[p.key,p.d]);
const viewBoxOk = locator => locator.evaluate(el => {
  const v=el.viewBox.baseVal;
  return [v.x,v.y,v.width,v.height].every(Number.isFinite) && v.width>0 && v.height>0;
});
async function officeAudit(office, name) {
  const result = await office.evaluate(el => {
    const b=el.getBoundingClientRect();
    const rect=node=>{ const r=node.getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom]; };
    const labels=[...el.querySelectorAll('.office-names text')].map(rect);
    const markers=[...el.querySelectorAll('.office-names circle')].map(rect);
    const boxes=[...labels,...markers];
    const intersects=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>0.5 && Math.min(a[3],b[3])-Math.max(a[1],b[1])>0.5;
    const view=el.viewBox.baseVal;
    return { labels:labels.length, overlaps:boxes.some((a,i)=>boxes.slice(i+1).some(b=>intersects(a,b))),
      clipped:boxes.some(r=>r[0]<b.left-0.5||r[1]<b.top-0.5||r[2]>b.right+0.5||r[3]>b.bottom+0.5),
      widths:[...el.querySelectorAll('.office-bands .paid,.office-bands .lost')].map(p=>parseFloat(getComputedStyle(p).strokeWidth)),
      geometry:[...el.querySelectorAll('.office-band')].map(p=>p.getAttribute('d')), view:[view.x,view.y,view.width,view.height] };
  });
  assert.ok(!result.overlaps,name+' no overlapping Office labels/markers');
  assert.ok(!result.clipped,name+' no clipped Office labels/markers');
  assert.ok(result.widths.every(w=>w>0&&w<=13.01),name+' Office traffic width cap');
  return result;
}
async function chooseVisible(page,map) {
  // Locate a point where the actual painted road is the topmost hit. This
  // avoids clicking underneath city markers, labels or unrelated overlays.
  const target = await map.evaluate(el=>{
    const b=el.getBoundingClientRect();
    for(const group of el.querySelectorAll('.track .segment')){
      const p=group.querySelector('path'), n=p.getTotalLength();
      for(const fraction of [.5,.35,.65,.2,.8]){
        const pt=p.getPointAtLength(n*fraction).matrixTransform(p.getScreenCTM());
        if(pt.x<b.left+8||pt.x>b.right-8||pt.y<b.top+8||pt.y>b.bottom-8)continue;
        const hit=document.elementFromPoint(pt.x,pt.y);
        if(hit?.closest('.segment')===group)return {x:pt.x,y:pt.y,road:group.dataset.trackKey.split('|')[0]};
      }
    }
    return null;
  });
  if(!target)return false;
  await page.mouse.click(target.x,target.y);
  await page.waitForFunction(road=>document.querySelector('[data-selection]')?.dataset.selection===road,target.road);
  return true;
}

(async()=>{
  fs.mkdirSync(output,{recursive:true});
  const server = spawn(process.execPath,[path.join(root,'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:root,stdio:['ignore','inherit','inherit']});
  let browser;
  const report=[];
  try {
    await ready();
    browser = await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
    const page = await browser.newPage({viewport:{width:1280,height:850}});
    page.setDefaultTimeout(45000);
    let errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto(fixture);
    await page.waitForFunction(()=>window.__m5);
    const catalog=await page.evaluate(()=>window.__m5.scenarios);
    assert.ok(catalog.length>=15,'all registered atlas maps discovered');
    const cases=catalog.map(x=>({...x,stage:0}));
    // Later map stages are reviewed without advancing a simulation.
    const germany=catalog.find(x=>x.id==='germany-1844'), japan=catalog.find(x=>x.id==='japan-1881');
    if(germany)cases.push({...germany,stage:2});
    if(japan)cases.push({...japan,stage:2});
    for(const [index,item] of cases.entries()){
      if(index % shards !== shard)continue;
      const id=item.id+(item.stage?'--stage-'+item.stage:'');
      const folder=path.join(output,id);
      fs.mkdirSync(folder,{recursive:true});
      errors=[];
      try {
        await page.setViewportSize({width:1280,height:850});
        await page.goto(fixture+'?scenario='+encodeURIComponent(item.id)+'&stage='+item.stage);
        await page.waitForFunction(({id,stage})=>window.__m5?.scenario===id&&window.__m5.stage===stage,item);
        const info=await page.evaluate(()=>window.__m5);
        const map=page.locator('.map-stage .rail-map');
        await map.waitFor();
        // Allow the production asynchronous watercolor worker to finish.
        await page.waitForFunction(()=>document.querySelector('.rail-map')?.dataset.mapStyle==='watercolor',null,{timeout:45000});
        const before=await audit(map); verify(before,info.expectedKeys,id);
        await capture(page.locator('.map-stage'),path.join(folder,'01-overview.png'));
        const point=await map.evaluate((el,name)=>{
          const city=[...el.querySelectorAll('.city')].find(g=>g.getAttribute('aria-label')===name);
          const rect=el.getBoundingClientRect(), c=city?.querySelector('circle');
          const p=c?new DOMPoint(Number(c.getAttribute('cx')),Number(c.getAttribute('cy'))).matrixTransform(c.getScreenCTM()):{x:rect.left+rect.width/2,y:rect.top+rect.height/2};
          return {x:Math.min(rect.right-5,Math.max(rect.left+5,p.x)),y:Math.min(rect.bottom-5,Math.max(rect.top+5,p.y))};
        },info.hub);
        await page.mouse.move(point.x,point.y);
        for(let i=0;i<16;i++){await page.mouse.wheel(0,-120);await page.waitForTimeout(65);}
        const zoom=await audit(map);verify(zoom,info.expectedKeys,id+' zoom');
        assert.ok(zoom.scale>before.scale*1.4,id+' zoom increased');
        assert.ok(zoom.ink<1,id+' zoom ink capped');
        assert.deepEqual(geometry(zoom),geometry(before),id+' unchanged geometry at zoom');
        assert.ok(zoom.paths.every(p=>p.width*zoom.scale<10),id+' bounded control strokes');
        await capture(page.locator('.map-stage'),path.join(folder,'02-hub-zoom.png'));
        // Check actual click routing on an exposed stroke where one is visible.
        const clicked=await chooseVisible(page,map);
        await page.getByRole('button',{name:'traffic',exact:true}).click();
        const traffic=await audit(map);verify(traffic,info.expectedKeys,id+' traffic');
        assert.deepEqual(geometry(traffic),geometry(before),id+' traffic geometry identical');
        assert.ok(traffic.paths.every(p=>p.cap==='round'&&!p.dash),id+' solid traffic bands');
        await capture(page.locator('.map-stage'),path.join(folder,'03-traffic.png'));
        await page.setViewportSize({width:430,height:850});
        await page.getByRole('button',{name:'compact',exact:true}).click();
        const compact=await audit(map);verify(compact,info.expectedKeys,id+' compact');
        assert.deepEqual(geometry(compact),geometry(before),id+' compact geometry identical');
        await capture(map,path.join(folder,'04-compact.png'));
        await page.getByRole('button',{name:'office',exact:true}).click();
        const office=page.locator('.office-map svg');
        assert.ok(await viewBoxOk(office),id+' valid office map');
        const smallOffice=await officeAudit(office,id+' compact Office');
        await capture(page.locator('.office-map'),path.join(folder,'05-office.png'));
        await page.setViewportSize({width:1280,height:850});
        await page.waitForFunction(()=>Number(document.querySelector('.office-map svg')?.getAttribute('width'))>650);
        const fullOffice=await officeAudit(office,id+' full Office');
        assert.deepEqual(fullOffice.geometry,smallOffice.geometry,id+' Office resize preserves routes');
        await capture(page.locator('.office-map'),path.join(folder,'06-office-desktop.png'));
        await page.getByRole('button',{name:'Zoom in traffic map'}).click();
        const zoomOffice=await officeAudit(office,id+' zoom Office');
        assert.ok(zoomOffice.view[2]<fullOffice.view[2],id+' Office zoom increases detail');
        assert.deepEqual(zoomOffice.geometry,fullOffice.geometry,id+' Office zoom preserves routes');
        if(fullOffice.labels>0)assert.ok(zoomOffice.labels>0,id+' first Office zoom retains a station');
        await capture(page.locator('.office-map'),path.join(folder,'07-office-zoom.png'));
        const direction=zoomOffice.view[0]+zoomOffice.view[2]>=fullOffice.view[0]+fullOffice.view[2]-0.001?'ArrowLeft':'ArrowRight';
        await office.press(direction);
        const panOffice=await officeAudit(office,id+' pan Office');
        assert.ok(direction==='ArrowLeft'?panOffice.view[0]<zoomOffice.view[0]:panOffice.view[0]>zoomOffice.view[0],id+' Office keyboard pan works');
        await capture(page.locator('.office-map'),path.join(folder,'08-office-pan.png'));
        await page.getByRole('button',{name:'Reset',exact:true}).click();
        const resetOffice=await officeAudit(office,id+' reset Office');
        assert.deepEqual(resetOffice.view,fullOffice.view,id+' Office reset restores bounds');
        // A route remains selectable; the test fixture exposes callback state.
        const hit=await office.evaluate(el=>{
          const b=el.getBoundingClientRect();
          for(const p of el.querySelectorAll('.office-band')){
            for(const t of [.5,.25,.75]){
              const pt=p.getPointAtLength(p.getTotalLength()*t).matrixTransform(p.getScreenCTM());
              if(pt.x>b.left+5&&pt.x<b.right-5&&pt.y>b.top+5&&pt.y<b.bottom-5&&document.elementFromPoint(pt.x,pt.y)===p)return {x:pt.x,y:pt.y};
            }
          }
          return null;
        });
        if(hit){ await page.mouse.click(hit.x,hit.y); await page.waitForFunction(()=>!!document.querySelector('[data-office-selection]')?.dataset.officeSelection); }
        await page.getByRole('button',{name:'empty',exact:true}).click();
        assert.ok(await viewBoxOk(office),id+' empty office map finite');
        assert.deepEqual(errors,[],id+' page errors');
        report.push({id,name:item.name,status:'pass',segments:before.paths.length,clicked,officeClicked:!!hit,officeLabels:{compact:smallOffice.labels,desktop:fullOffice.labels,zoom:zoomOffice.labels},wet:info.wet,overview:before.scale,zoom:zoom.scale});
      } catch(error) {
        report.push({id,name:item.name,status:'fail',error:String(error),pageErrors:errors});
        await page.screenshot({path:path.join(folder,'error.png')}).catch(()=>{});
      }
      fs.writeFileSync(path.join(output,'report-'+shard+'.json'),JSON.stringify(report,null,2));
      console.log(JSON.stringify(report.at(-1)));
    }
    assert.ok(report.length>0,'non-empty map shard');
    assert.ok(report.every(r=>r.status==='pass'),'map review failures: '+report.filter(r=>r.status==='fail').map(r=>r.id).join(', '));
  } finally {
    if(browser)await browser.close();
    server.kill();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
