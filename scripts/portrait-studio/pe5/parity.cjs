// Compare actual browser pixels against the approved PE4C editor.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../pe4');
(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.webp')?'image/webp':'text/html');fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox']});
  const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
  const results=await page.evaluate(async()=>{
   const {defaultStudioRecipe,studioAssetIds,renderStudioPortrait}=await import('/studio.mjs');
   const {state,selectBase,update}=window.pe4;
   const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
   const cases=[];
   for(let i=0;i<4;i++)for(const choice of [
    {},
    {hair:'curls',hairColor:'auburn',facial:i===3?'none':'goatee',facialColor:'brown',skin:'warm',eyes:'green',eyewear:'gold',ornament:'rosette',cloth:'navy',backdrop:'office'},
    {hair:'none',facial:'none',eyewear:'steel',eyeFit:{x:-3,y:2,scale:105},ornament:'stickpin',ornamentFit:{x:3,y:-2,scale:95},cloth:'burgundy',backdrop:'slate',mirror:true,face:{faceWidth:.7,eyeSpacing:-.7,eyeSize:.4}},
    {eyewear:'pince',ornament:'cameo',backdrop:'library',skin:'deeper',eyes:'blue',face:{noseWidth:.8,jawWidth:-.6,lipFullness:.5}},
   ]){
    const d=defaultStudioRecipe('base-'+i),recipe={...d,...choice,face:{...d.face,...choice.face}};
    selectBase(i);Object.assign(state,recipe,{base:i});update();
    const expected=document.getElementById('portrait').getContext('2d').getImageData(0,0,360,480).data;
    const pairs=await Promise.all(studioAssetIds(recipe).map(async id=>{const im=new Image();im.src='/assets/'+id+'.webp';await im.decode();return [id,im]}));
    const actual=renderStudioPortrait(recipe,Object.fromEntries(pairs),create).getContext('2d').getImageData(0,0,360,480).data;
    let differences=0,max=0;for(let k=0;k<actual.length;k++){const diff=Math.abs(actual[k]-expected[k]);if(diff){differences++;max=Math.max(max,diff)}}
    cases.push({base:i,eyewear:recipe.eyewear,differences,max});
   }
   return cases;
  });
  for(const c of results)assert.equal(c.differences,0,JSON.stringify(c));
  console.log('PASS: '+results.length+' production renders pixel-identical to PE4C, across all four sitters.');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
