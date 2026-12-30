const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--no-sandbox']});
try{
const page=await browser.newPage({viewport:{width:1100,height:810}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(process.env.PE1_URL||'http://127.0.0.1:8765');
await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
for(let i=0;i<4;i++){
 await page.evaluate(i=>window.pe1.selectBase(i),i);
 for(const hair of ['none','parted','swept','silver','bun']){
   await page.selectOption('#hair',hair);
   for(const facial of i===3?['none']:['none','mustache','beard']){
    if(i!==3)await page.selectOption('#facial',facial);
    await page.locator('#portrait').evaluate(c=>{if(c.width!==360||c.height!==480)throw Error('Invalid dimensions')});
   }
 }
 await page.evaluate(i=>window.pe1.selectBase(i),i);
 await page.locator('#portrait').screenshot({path:require('node:path').join(__dirname,'preview-'+i+'.png')});
}
await page.evaluate(()=>window.pe1.selectBase(0));await page.check('#debug');
let before=await page.evaluate(()=>window.pe1.points('hair'));
const rect=await page.locator('#portrait').boundingBox();
await page.mouse.move(rect.x+3+before[4][0]*(rect.width-6)/360,rect.y+3+before[4][1]*(rect.height-6)/480);await page.mouse.down();await page.mouse.move(rect.x+3+(before[4][0]+9)*(rect.width-6)/360,rect.y+3+before[4][1]*(rect.height-6)/480);await page.mouse.up();
const after=await page.evaluate(()=>window.pe1.points('hair'));assert.notDeepEqual(after,before);
await page.click('#reset');assert.deepEqual(await page.evaluate(()=>window.pe1.points('hair')),before);
await page.check('#mirror');await page.screenshot({path:require('node:path').join(__dirname,'desktop.png')});
await page.setViewportSize({width:390,height:844});await page.screenshot({path:require('node:path').join(__dirname,'mobile.png'),fullPage:true});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
assert.deepEqual(errors,[]);
console.log('PASS: 50 grooming combinations, drag/reset, mirror, responsive layout; no page errors');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
