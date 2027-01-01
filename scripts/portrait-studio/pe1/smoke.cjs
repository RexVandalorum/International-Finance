const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createServer } = require('node:http');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const output = path.resolve(process.env.PE1_ARTIFACTS || path.join(__dirname, 'test-output'));
fs.mkdirSync(output, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.webp': 'image/webp' };
const allowed = new Set(['index.html', 'app.mjs', 'mesh.mjs', 'calibration.mjs', ...fs.readdirSync(path.join(__dirname, 'assets')).filter(f=>f.endsWith('.webp')).map(f=>'assets/'+f)]);
function startServer() {
  const server = createServer((req,res)=>{
    const name = new URL(req.url, 'http://127.0.0.1').pathname.slice(1) || 'index.html';
    if (!allowed.has(name)) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type': MIME[path.extname(name)], 'Cache-Control':'no-store'});
    res.end(fs.readFileSync(path.join(__dirname,name)));
  });
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+'/'}));
  });
}
async function ready(page,url) {
  await page.goto(url);
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true',null,{timeout:20000});
  assert.equal(await page.locator('#bases button').count(),4);
  await page.waitForFunction(()=>[...document.querySelectorAll('#bases img')].every(i=>i.complete&&i.naturalWidth>0));
}
async function snapshot(page) {
  const data=await page.locator('#portrait').evaluate(c=>{
    if(c.width!==360||c.height!==480)throw Error('Unexpected canvas dimensions');
    const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let opaque=0;for(let i=3;i<p.length;i+=4)if(p[i]===255)opaque++;
    if(opaque!==c.width*c.height)throw Error('Blank or incompletely rendered portrait');
    return c.toDataURL('image/png');
  });
  return createHash('sha256').update(data).digest('hex');
}
async function chooseBase(page,i) {
  await page.locator('#bases button').nth(i).click();
  assert.equal(await page.locator('#bases button').nth(i).getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#facial').isDisabled(),i===3);
}
async function dragPoint(page, layer, mirror, dx) {
  await page.selectOption('#active',layer);
  const before=await page.evaluate(l=>window.pe1.points(l),layer);
  const rect=await page.locator('#portrait').boundingBox();
  assert.ok(rect);
  const from=before[4];
  const to=[from[0]+dx,from[1]];
  const at=p=>({x:rect.x+3+(mirror?360-p[0]:p[0])*(rect.width-6)/360,y:rect.y+3+p[1]*(rect.height-6)/480});
  const a=at(from),b=at(to);
  await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:5});await page.mouse.up();
  const after=await page.evaluate(l=>window.pe1.points(l),layer);
  assert.ok(Math.abs(after[4][0]-to[0])<=2,'Drag should change the selected landmark in original portrait coordinates');
  assert.ok(Math.abs(after[4][1]-to[1])<=2);
  assert.notDeepEqual(after,before);
  return before;
}
async function main(){
  const local=process.env.PE1_URL?null:await startServer();
  let browser;
  try {
    browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:1100,height:810},acceptDownloads:true});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await ready(page,process.env.PE1_URL||local.url);
    let count=0;const designs=new Set();
    for(let i=0;i<4;i++){
      await chooseBase(page,i);
      for(const hair of ['none','parted','swept','silver','bun']){
        await page.selectOption('#hair',hair);
        for(const facial of i===3?['none']:['none','mustache','beard']){
          if(i!==3)await page.selectOption('#facial',facial);
          await page.uncheck('#mirror');const normal=await snapshot(page);
          await page.check('#mirror');const mirrored=await snapshot(page);
          assert.notEqual(normal,mirrored,'Mirror must alter rendered pixels');
          assert.ok(!designs.has(normal),'Every grooming combination must change rendered pixels');
          designs.add(normal);count++;
        }
      }
      await page.uncheck('#mirror');await chooseBase(page,i);
      await page.locator('#portrait').screenshot({path:path.join(output,'preview-'+i+'.png')});
    }
    assert.equal(count,50);
    await chooseBase(page,0);await page.uncheck('#mirror');const original=await snapshot(page);
    await page.check('#debug');assert.notEqual(await snapshot(page),original);
    const hair=await dragPoint(page,'hair',false,9);
    await page.check('#mirror');
    const facial=await dragPoint(page,'facial',true,8);
    await page.click('#reset');assert.deepEqual(await page.evaluate(()=>window.pe1.points('hair')),hair);
    assert.deepEqual(await page.evaluate(()=>window.pe1.points('facial')),facial);
    // Export while debug is enabled: the PNG must match the clean portrait.
    await page.uncheck('#debug');const expected=await snapshot(page);
    await page.check('#debug');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
    assert.equal(download.suggestedFilename(),'iron-barons-pe1.png');
    const png=path.join(output,'export.png');await download.saveAs(png);
    const actual=createHash('sha256').update('data:image/png;base64,'+fs.readFileSync(png).toString('base64')).digest('hex');
    assert.equal(actual,expected,'Export should omit the diagnostic mesh');
    await page.click('#random');assert.ok(await snapshot(page));
    await page.screenshot({path:path.join(output,'desktop.png')});
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    await page.screenshot({path:path.join(output,'mobile.png'),fullPage:true});
    assert.deepEqual(errors,[]);
    // Generated review file must operate offline (file://, no HTTP requests).
    const standalone=path.join(output,'portrait-review.html');
    execFileSync(process.execPath,[path.join(__dirname,'build-review.cjs'),standalone]);
    const offline=await browser.newContext({offline:true});
    const review=await offline.newPage();const remote=[],offlineErrors=[];
    review.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
    review.on('pageerror',e=>offlineErrors.push(e.message));
    await ready(review,pathToFileURL(standalone).href);
    await chooseBase(review,2);
    const before=await snapshot(review);await review.selectOption('#hair','none');assert.notEqual(await snapshot(review),before);
    assert.deepEqual(remote,[]);assert.deepEqual(offlineErrors,[]);
    await offline.close();await context.close();
    console.log('PASS: 50 unique grooming combinations, 100 orientations, drag/reset, diagnostic mesh, clean PNG export, randomize, desktop/mobile, standalone offline; no page errors');
  } finally {
    if(browser)await browser.close();
    if(local)await new Promise(resolve=>local.server.close(resolve));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
