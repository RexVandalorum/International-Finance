const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {BASES,STYLES,sourceMesh,targetMesh}=await import('../pe4/calibration.mjs'),{drawGroomingWarp}=await import('../pe4/mesh.mjs'),{groomImage}=await import('../pe4/grooming.mjs'),{FACE_CALIBRATION,DEFAULT_FACE,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels}=await import('../pe4/face.mjs'),{CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,FINISH_ASSETS,masksFor,applyFinishPixels,eyewearPose,ornamentPose,drawAccessory}=await import('../pe4/finish.mjs');
 const images={},cache=new Map();for(const id of [...BASES.map(b=>b.id),...Object.keys(STYLES),...FINISH_ASSETS])images[id]=await loadImage(path.join(__dirname,'../pe4/assets',id+'.webp'));
 const masks=BASES.map((_,i)=>masksFor(i,createCanvas));
 const choices=[['parted','mustache'],['swept','beard'],['silver','chops'],['braid','none']];
 function render(i,{cloth='original',backdrop='original',eyewear='none',ornament='none',shape=DEFAULT_FACE,mirror=false,skin='original',eyes='original',groom=true}={}){
  const c=createCanvas(360,480),ctx=c.getContext('2d');ctx.drawImage(images[BASES[i].id],0,0);
  const p=ctx.getImageData(0,0,360,480);if(skin!=='original'||eyes!=='original')p.data.set(pigmentPixels(p.data,i,skin,eyes));
  if(cloth!=='original'||backdrop!=='original')p.data.set(applyFinishPixels(p.data,masks[i],cloth,backdrop!=='original'));ctx.putImageData(p,0,0);
  const color=i===2?'grey':'original';let hairMask=null;
  if(groom)for(const s of choices[i]){
   if(s==='none')continue;const key=s+':'+color;if(!cache.has(key))cache.set(key,groomImage(images[s],color,createCanvas,STYLES[s].kind==='hair'?.25:.65));
   const im=cache.get(key),layer=createCanvas(360,480);drawGroomingWarp(layer.getContext('2d'),im,sourceMesh(s,im.width,im.height),targetMesh(BASES[i],s),s,FACE_CALIBRATION[i].nose[1]);ctx.drawImage(layer,0,0);if(STYLES[s].kind==='hair'&&EYEWEAR[eyewear].hinges)hairMask=layer;
  }
  const t=makeFaceTransform(i,shape),map=buildWarpMap(t);if(map){const p=ctx.getImageData(0,0,360,480);p.data.set(warpPixels(p.data,map));ctx.putImageData(p,0,0);if(hairMask){const hc=hairMask.getContext('2d'),hp=hc.getImageData(0,0,360,480);hp.data.set(warpPixels(hp.data,map));hc.putImageData(hp,0,0)}}
  const out=createCanvas(360,480),g=out.getContext('2d');if(mirror){g.translate(360,0);g.scale(-1,1)}
  if(backdrop!=='original')g.drawImage(images['bg-'+backdrop],0,0,360,480);g.drawImage(c,0,0);
  if(eyewear!=='none'){const im=images['acc-'+eyewear];drawAccessory(g,im,eyewearPose(i,eyewear,t,im.width,im.height),{hairMask,makeCanvas:createCanvas})}
  if(ornament!=='none'){const im=images['acc-'+ornament];drawAccessory(g,im,ornamentPose(i,ornament,im.width,im.height))}
  const pixels=g.getImageData(0,0,360,480).data;for(let j=3;j<pixels.length;j+=4)assert.equal(pixels[j],255);
  return out;
 }

 const {defaultStudioRecipe,renderStudioPortrait,studioDisplayMesh,moveStudioMeshPoint}=await import('../pe4/studio.mjs');
 let count=0;
 for(let i=0;i<4;i++)for(const opts of [
  {},{cloth:'navy',backdrop:'office',eyewear:'gold',ornament:'rosette'},
  {cloth:'burgundy',backdrop:'slate',eyewear:'steel',ornament:'stickpin',shape:{faceWidth:.7,eyeSpacing:-.7},mirror:true},
  {eyewear:'pince',ornament:'cameo',backdrop:'library',skin:'deeper',eyes:'blue',shape:{noseWidth:.8,jawWidth:-.6,lipFullness:.5}},
  ...Object.keys(EYEWEAR).flatMap(eyewear=>Object.keys(ORNAMENTS).map(ornament=>({eyewear,ornament,shape:{eyeSpacing:.8,faceWidth:.7},mirror:true}))),
 ]){
  const {shape,...rest}=opts,d=defaultStudioRecipe('base-'+i);
  const recipe={...d,...rest,hair:choices[i][0],facial:choices[i][1],face:{...d.face,...shape}};
  const reference=render(i,opts).getContext('2d').getImageData(0,0,360,480).data;
  const actual=renderStudioPortrait(recipe,images,createCanvas).getContext('2d').getImageData(0,0,360,480).data;
  assert.deepEqual(actual,reference,'Pixel mismatch '+JSON.stringify([i,opts]));count++;
 }
 console.log('PASS: '+count+' native render comparisons against the existing PE4C reference compositor');
 for(let i=0;i<3;i++){
  const p={...defaultStudioRecipe('base-'+i),hair:'none',facial:'beard',facialColor:'original'};
  const beard=renderStudioPortrait(p,images,createCanvas).getContext('2d').getImageData(0,0,360,480).data;
  const bare=renderStudioPortrait({...p,facial:'none'},images,createCanvas).getContext('2d').getImageData(0,0,360,480).data;
  const [cx,cy]=FACE_CALIBRATION[i].mouth;
  for(let dy=-2;dy<=2;dy++)for(let dx=-8;dx<=8;dx++){
   const k=((cy+dy)*360+cx+dx)*4;assert.deepEqual(beard.slice(k,k+4),bare.slice(k,k+4),'Beard should not paint over the central lip line');
  }
  const [x,y]=studioDisplayMesh(p,'facial')[4];
  const fitted=moveStudioMeshPoint(p,'facial',4,[x+6,y+3]);
  assert.ok(fitted.facialMesh);
  assert.notDeepEqual(renderStudioPortrait(fitted,images,createCanvas).getContext('2d').getImageData(0,0,360,480).data,beard);
 }
 console.log('PASS: 255 central lip pixels remain unobstructed; independent fitting modifies rendered beard artwork');
})().catch(e=>{console.error(e);process.exitCode=1});
