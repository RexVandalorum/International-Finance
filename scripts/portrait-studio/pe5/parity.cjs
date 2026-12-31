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
   const {SITTERS,defaultStudioRecipe,studioAssetIds,renderStudioPortrait,studioDisplayMesh}=await import('/studio.mjs');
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
   // Exercise all new art and a second full finish recipe, using real browser decoding.
   const expanded=SITTERS.filter(s=>!/^base-[0-3]$/.test(s.id)),images={};
   const sheet=create(1080,Math.ceil(expanded.length/3)*240),g=sheet.getContext('2d');
   for(let i=0;i<expanded.length;i++){
    const s=expanded[i],d=defaultStudioRecipe(s.id);
    for(const [j,r] of [d,{...d,facial:s.gender==='male'?'beard':'none',eyewear:'gold',ornament:'rosette',cloth:'navy',backdrop:'slate',face:{...d.face,eyeSpacing:.3}}].entries()){
     for(const id of studioAssetIds(r))if(!images[id]){const im=new Image();im.src='/assets/'+id+'.webp';await im.decode();images[id]=im;}
     const c=renderStudioPortrait(r,images,create),data=c.getContext('2d').getImageData(0,0,360,480).data;
     if(data.length!==360*480*4||data.some((v,k)=>k%4===3&&v!==255))throw Error('Invalid expanded render '+s.id);
     if(!studioDisplayMesh(r,'hair'))throw Error('Missing hair mesh '+s.id);
     g.drawImage(c,(i%3)*360+j*180,Math.floor(i/3)*240,180,240);
    }
   }
   // No full beard may cover the central nose or actual mouth opening.
   const {ALL_BASES}=await import('/calibration.mjs'),{FACE_CALIBRATION}=await import('/face.mjs');
   let protectedPixels=0;
   for(const sitter of SITTERS.filter(s=>s.gender==='male')){
    const r={...defaultStudioRecipe(sitter.id),hair:'none',facial:'beard'};
    for(const id of studioAssetIds(r))if(!images[id]){const im=new Image();im.src='/assets/'+id+'.webp';await im.decode();images[id]=im;}
    const beard=renderStudioPortrait(r,images,create).getContext('2d').getImageData(0,0,360,480).data;
    const bare=renderStudioPortrait({...r,facial:'none'},images,create).getContext('2d').getImageData(0,0,360,480).data;
    const cal=FACE_CALIBRATION[ALL_BASES.findIndex(b=>b.id===sitter.id)];
    for(const [cx,cy] of [cal.nose,cal.mouth])for(let dy=-2;dy<=2;dy++)for(let dx=-6;dx<=6;dx++){
     const k=((cy+dy)*360+cx+dx)*4;
     for(let j=0;j<4;j++)if(beard[k+j]!==bare[k+j])throw Error('Beard obscures nose/lip: '+sitter.id);
     protectedPixels++;
    }
   }
   const newHair=[
    ['base-afr-m-m','coils-close'],['base-afr-m-y','coils-full'],['base-eas-m-m','straight-side'],['base-ind-m-m','straight-center'],
    ['base-afr-f-m','coiled-updo'],['base-afr-f-y','braided-updo'],['base-ind-f-m','smooth-low-bun'],['base-eas-f-y','smooth-chignon'],
   ];
   const hairReview=create(1080,752),hc=hairReview.getContext('2d');
   hc.fillStyle='#e5d7bd';hc.fillRect(0,0,1080,752);
   for(let i=0;i<newHair.length;i++){
    const [base,hair]=newHair[i],r={...defaultStudioRecipe(base),hair,hairColor:'original',facial:i===1||i===3?'beard':'none'};
    for(const id of studioAssetIds(r))if(!images[id]){const im=new Image();im.src='/assets/'+id+'.webp';await im.decode();images[id]=im;}
    const c=renderStudioPortrait(r,images,create),x=i%4*270,y=Math.floor(i/4)*376;
    hc.drawImage(c,x,y,270,360);hc.fillStyle='#382b20';hc.font='13px serif';hc.fillText(hair,x+5,y+373);
   }
   const newcomers=expanded.filter(s=>/-[23]$/.test(s.id));
   const extra=create(1080,Math.ceil(newcomers.length/5)*306),ec=extra.getContext('2d');
   ec.fillStyle='#e5d7bd';ec.fillRect(0,0,extra.width,extra.height);
   const finishPairs=[['monocle','carnation'],['tortoise','pearl-pin'],['monocle','watch-chain'],['tortoise','navy-ribbon']];
   for(let i=0;i<newcomers.length;i++){
    const sitter=newcomers[i],d=defaultStudioRecipe(sitter.id),[eyewear,ornament]=finishPairs[i%4];
    const r={...d,eyewear,ornament,facial:i%3===1?'beard':'none'};
    for(const id of studioAssetIds(r))if(!images[id]){const im=new Image();im.src='/assets/'+id+'.webp';await im.decode();images[id]=im;}
    const c=renderStudioPortrait(r,images,create),x=i%5*216,y=Math.floor(i/5)*306;
    ec.drawImage(c,x,y,216,288);ec.fillStyle='#382b20';ec.font='13px serif';ec.fillText(sitter.id+' · '+ornament,x+3,y+302);
   }
   return {extraReview:extra.toDataURL('image/png'),cases,expanded:expanded.length,protectedPixels,review:sheet.toDataURL('image/png'),hairReview:hairReview.toDataURL('image/png')};
  });
  for(const c of results.cases)assert.equal(c.differences,0,JSON.stringify(c));
  assert.equal(results.expanded,39);assert.equal(results.protectedPixels,3900);
  fs.mkdirSync("playtest",{recursive:true});fs.writeFileSync("playtest/PE5C expanded sitter review.png",Buffer.from(results.review.split(",")[1],"base64"));
  fs.writeFileSync("playtest/PE5D hairstyle review.png",Buffer.from(results.hairReview.split(",")[1],"base64"));
  fs.writeFileSync("playtest/PE5E new male faces and accessories.png",Buffer.from(results.extraReview.split(",")[1],"base64"));
  console.log('PASS: '+results.cases.length+' production renders pixel-identical to PE4C, across all four original sitters; '+results.expanded+' new sitters render with two finishes.');
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
