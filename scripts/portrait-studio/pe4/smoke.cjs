const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createServer } = require('node:http');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');

const output = path.resolve(process.env.PE4_ARTIFACTS || path.join(__dirname, 'test-output'));
fs.mkdirSync(output, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.webp': 'image/webp' };
const allowed = new Set(['index.html', 'app.mjs', 'mesh.mjs', 'calibration.mjs', 'expanded-sitters.mjs', 'grooming.mjs', 'face.mjs', 'finish.mjs', ...fs.readdirSync(path.join(__dirname, 'assets')).filter(f=>f.endsWith('.webp')).map(f=>'assets/'+f)]);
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
  assert.equal(await page.locator('#face-fields input').count(),11);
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
async function main(){
  const local=process.env.PE4_URL?null:await startServer();
  let browser;
  try {
    browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:1100,height:810},acceptDownloads:true});
    const page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await ready(page,process.env.PE4_URL||local.url);
    const cloths=['original','charcoal','navy','tobacco','olive','burgundy'];
    const backdrops=['original','office','drapery','slate','library'];
    const glasses=['none','gold','steel','pince'],pins=['none','rosette','stickpin','cameo'];
    assert.equal(await page.locator('#cloth option').count(),6);
    assert.equal(await page.locator('#backdrop option').count(),5);
    assert.equal(await page.locator('#eyewear option').count(),6);
    assert.equal(await page.locator('#ornament option').count(),8);
    const region=async(x,y,w,h)=>page.locator('#portrait').evaluate((c,box)=>Array.from(c.getContext('2d').getImageData(...box).data).reduce((a,b)=>Math.imul(a^b,16777619)>>>0,2166136261),[x,y,w,h]);
    const range=async(id,v)=>page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
    let count=0,accessoryCount=0;
    for(let i=0;i<4;i++){
      await chooseBase(page,i);await page.uncheck('#mirror');await page.uncheck('#debug');
      const original=await snapshot(page),face=await region(160,180,38,30),hair=await region(150,70,55,45),corner=await region(0,0,35,35);
      const seen=new Set();
      for(const cloth of cloths)for(const backdrop of backdrops){
        await page.selectOption('#cloth',cloth);await page.selectOption('#backdrop',backdrop);
        const value=await snapshot(page);assert.ok(!seen.has(value),'Every finish combination should render differently');seen.add(value);count++;
        assert.equal(await region(160,180,38,30),face,'Finish changes must not alter center facial detail');
        assert.equal(await region(150,70,55,45),hair,'Finish changes must not alter interior grooming pixels');
        if(backdrop==='original')assert.equal(await region(0,0,35,35),corner,'Cloth tone must not affect background');
        else assert.notEqual(await region(0,0,35,35),corner);
      }
      await page.click('#resetFinish');assert.equal(await snapshot(page),original);
      // Morph the face, then test all pairs of accessories.
      await range('face-eyeSpacing',100);await range('face-faceWidth',65);
      await page.selectOption('#backdrop','office');await page.selectOption('#cloth','navy');
      const accessories=new Set();const unadorned=await snapshot(page);
      for(const eyewear of glasses)for(const ornament of pins){
        await page.selectOption('#eyewear',eyewear);await page.selectOption('#ornament',ornament);
        const value=await snapshot(page);assert.ok(!accessories.has(value),'Every accessory combination must render differently');accessories.add(value);accessoryCount++;
        assert.ok(await page.evaluate(async()=>{
          const {FACE_CALIBRATION,makeFaceTransform}=await import('./face.mjs');
          const {EYEWEAR,mapAccessoryPoint}=await import('./finish.mjs');
          const {state,accessoryPoses}=window.pe4,p=accessoryPoses();
          if(!p.eyewear)return state.eyewear==='none';
          const {pose,im}=p.eyewear,{left,right}=EYEWEAR[state.eyewear],t=makeFaceTransform(state.base,state.face);
          return [left,right].every((pt,j)=>{
            const eye=FACE_CALIBRATION[state.base].eye[j],dst=t.forward([eye[0],eye[1]+3]),actual=mapAccessoryPoint(pose,[pt[0]*im.width,pt[1]*im.height]);
            return Math.hypot(dst[0]-actual[0],dst[1]-actual[1])<.01;
          });
        }), 'Lens centers must follow transformed eyes');
      }
      await page.selectOption('#eyewear','gold');await page.selectOption('#ornament','rosette');const normal=await snapshot(page);
      const pose=await page.evaluate(()=>window.pe4.accessoryPoses().eyewear.pose);
      await page.check('#mirror');assert.notEqual(await snapshot(page),normal);
      assert.deepEqual(await page.evaluate(()=>window.pe4.accessoryPoses().eyewear.pose),pose,'Mirror applies to entire composite, not canonical pose');
      await page.uncheck('#mirror');assert.equal(await snapshot(page),normal);
      await page.locator('#portrait').screenshot({path:path.join(output,'finish-'+i+'.png')});
      await page.click('#resetFinish');assert.equal(await page.locator('#face-eyeSpacing').inputValue(),'100');assert.equal(await page.locator('#face-faceWidth').inputValue(),'65');
      await page.click('#resetFace');assert.equal(await snapshot(page),original,'Reset restores source painting and grooming exactly');
    }
    assert.equal(count,120);assert.equal(accessoryCount,64);
    // Real pixels at each visible inner ear ridge must be present, but
    // the outer ear where the arm is concealed must be identical to the
    // unadorned painting. Remove hair to avoid occluding the test regions.
    const earGeometry=async(hidden)=>page.evaluate(async(hidden)=>{
      const {EAR_ANCHORS,EAR_BEHIND}=await import('./finish.mjs'),{makeFaceTransform}=await import('./face.mjs');
      const s=window.pe4.state,t=makeFaceTransform(s.base,s.face);
      return (hidden?EAR_BEHIND:EAR_ANCHORS)[s.base].map(p=>{const [x,y]=t.forward(p);return [s.mirror?360-x:x,y]});
    },hidden);
    const earHashes=async(hidden=false)=>{const points=await earGeometry(hidden),size=hidden?5:7,half=Math.floor(size/2);return Promise.all(points.map(([x,y])=>region(Math.round(x)-half,Math.round(y)-half,size,size)))};
    let earChecks=0,protectedChecks=0;
    for(let i=0;i<4;i++){
      await chooseBase(page,i);await page.selectOption('#hair','none');if(i!==3)await page.selectOption('#facial','none');
      for(const width of [-100,100])for(const mirror of [false,true]){
        await range('face-faceWidth',width);await range('face-eyeSpacing',-width);await page.locator('#mirror').setChecked(mirror);
        await page.selectOption('#eyewear','none');const before=await earHashes(),protectedEar=await earHashes(true);
        for(const style of ['gold','steel']){
          await page.selectOption('#eyewear',style);
          const after=await earHashes();assert.notEqual(after[0],before[0],'Left inner ridge must receive temple pixels');assert.notEqual(after[1],before[1],'Right inner ridge must receive temple pixels');earChecks+=2;
          assert.deepEqual(await earHashes(true),protectedEar,'Concealed ends must never paint over the visible outer ears');protectedChecks+=2;
        }
        await page.selectOption('#eyewear','pince');assert.deepEqual(await earHashes(true),protectedEar,'Pince-nez has no temples');
      }
    }
    assert.equal(earChecks,64);assert.equal(protectedChecks,64);
    await page.uncheck('#mirror');
    // Fit is independently adjustable; resetting one accessory must preserve the other.
    await chooseBase(page,0);await page.selectOption('#eyewear','steel');await page.selectOption('#ornament','stickpin');
    await page.locator('details').filter({hasText:'Accessory fit'}).locator('summary').click();
    await page.selectOption('#fit-target','eyewear');const initial=await snapshot(page);
    const p=await page.evaluate(()=>window.pe4.accessoryPoses().eyewear.pose);
    await range('fit-x',8);await range('fit-y',-5);await range('fit-scale',110);
    const shifted=await page.evaluate(()=>window.pe4.accessoryPoses().eyewear.pose);
    assert.equal(shifted.x,p.x+8);assert.equal(shifted.y,p.y-5);assert.ok(Math.abs(shifted.scale/p.scale-1.1)<1e-8);assert.notEqual(await snapshot(page),initial);
    await page.selectOption('#fit-target','ornament');await range('fit-y',7);
    await page.selectOption('#fit-target','eyewear');await page.click('#resetFitAccessory');
    assert.equal(await page.locator('#fit-x').inputValue(),'0');assert.equal(await page.locator('#fit-scale').inputValue(),'100');
    assert.equal(await page.evaluate(()=>window.pe4.state.ornamentFit.y),7);
    await page.selectOption('#fit-target','ornament');await page.click('#resetFitAccessory');assert.equal(await snapshot(page),initial);
    await page.selectOption('#eyewear','none');await page.selectOption('#fit-target','eyewear');assert.ok(await page.locator('#fit-x').isDisabled());
    await page.selectOption('#eyewear','pince');await page.selectOption('#backdrop','library');await page.selectOption('#cloth','burgundy');
    await range('face-eyeSpacing',-100);await page.check('#mirror');await page.uncheck('#debug');const expected=await snapshot(page);
    await page.check('#debug');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);assert.equal(download.suggestedFilename(),'iron-barons-pe4.png');
    const png=path.join(output,'export.png');await download.saveAs(png);
    const actual=createHash('sha256').update('data:image/png;base64,'+fs.readFileSync(png).toString('base64')).digest('hex');assert.equal(actual,expected);
    await page.uncheck('#debug');await page.click('#randomFinish');assert.equal(await page.locator('#face-eyeSpacing').inputValue(),'-100');assert.ok(await snapshot(page));
    await page.screenshot({path:path.join(output,'desktop.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    await page.screenshot({path:path.join(output,'mobile.png'),fullPage:true});assert.deepEqual(errors,[]);
    // Standalone HTML must work offline with embedded painted assets.
    const standalone=path.join(output,'portrait-review.html');
    execFileSync(process.execPath,[path.join(__dirname,'build-review.cjs'),standalone]);
    const offline=await browser.newContext({offline:true});
    const review=await offline.newPage();const remote=[],offlineErrors=[];review.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});review.on('pageerror',e=>offlineErrors.push(e.message));
    await ready(review,pathToFileURL(standalone).href);await chooseBase(review,3);
    const before=await snapshot(review);await review.selectOption('#backdrop','slate');await review.selectOption('#cloth','navy');await review.selectOption('#eyewear','gold');await review.selectOption('#ornament','cameo');
    assert.notEqual(await snapshot(review),before);await review.click('#resetFinish');assert.equal(await snapshot(review),before);
    assert.deepEqual(remote,[]);assert.deepEqual(offlineErrors,[]);await offline.close();await context.close();
    console.log('PASS: 120 cloth/backdrop combinations, 64 accessory combinations on morphed faces, calibrated lens centers and 64 visible ear contact and 64 concealed-ear pixel checks, mirroring, independent bounded fit/reset, clean export and offline/mobile UI');
  } finally {
    if(browser)await browser.close();
    if(local)await new Promise(resolve=>local.server.close(resolve));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});

