const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {BASES,STYLES,sourceMesh,targetMesh}=await import('./calibration.mjs'),{drawWarp}=await import('./mesh.mjs'),{groomImage}=await import('./grooming.mjs'),{DEFAULT_FACE,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels}=await import('./face.mjs'),{CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,FINISH_ASSETS,masksFor,applyFinishPixels,eyewearPose,ornamentPose,drawAccessory}=await import('./finish.mjs');
 const images={},cache=new Map();for(const id of [...BASES.map(b=>b.id),...Object.keys(STYLES),...FINISH_ASSETS])images[id]=await loadImage(path.join(__dirname,'assets',id+'.webp'));
 const masks=BASES.map((_,i)=>masksFor(i,createCanvas));
 const choices=[['parted','mustache'],['swept','beard'],['silver','chops'],['braid','none']];
 function render(i,{cloth='original',backdrop='original',eyewear='none',ornament='none',shape=DEFAULT_FACE,mirror=false,skin='original',eyes='original',groom=true}={}){
  const c=createCanvas(360,480),ctx=c.getContext('2d');ctx.drawImage(images[BASES[i].id],0,0);
  const p=ctx.getImageData(0,0,360,480);if(skin!=='original'||eyes!=='original')p.data.set(pigmentPixels(p.data,i,skin,eyes));
  if(cloth!=='original'||backdrop!=='original')p.data.set(applyFinishPixels(p.data,masks[i],cloth,backdrop!=='original'));ctx.putImageData(p,0,0);
  const color=i===2?'grey':'original';let hairMask=null;
  if(groom)for(const s of choices[i]){
   if(s==='none')continue;const key=s+':'+color;if(!cache.has(key))cache.set(key,groomImage(images[s],color,createCanvas,STYLES[s].kind==='hair'?.25:.65));
   const im=cache.get(key),layer=createCanvas(360,480);drawWarp(layer.getContext('2d'),im,sourceMesh(s,im.width,im.height),targetMesh(BASES[i],s));ctx.drawImage(layer,0,0);if(STYLES[s].kind==='hair'&&EYEWEAR[eyewear].hinges)hairMask=layer;
  }
  const t=makeFaceTransform(i,shape),map=buildWarpMap(t);if(map){const p=ctx.getImageData(0,0,360,480);p.data.set(warpPixels(p.data,map));ctx.putImageData(p,0,0);if(hairMask){const hc=hairMask.getContext('2d'),hp=hc.getImageData(0,0,360,480);hp.data.set(warpPixels(hp.data,map));hc.putImageData(hp,0,0)}}
  const out=createCanvas(360,480),g=out.getContext('2d');if(mirror){g.translate(360,0);g.scale(-1,1)}
  if(backdrop!=='original')g.drawImage(images['bg-'+backdrop],0,0,360,480);g.drawImage(c,0,0);
  if(eyewear!=='none'){const im=images['acc-'+eyewear];drawAccessory(g,im,eyewearPose(i,eyewear,t,im.width,im.height),{hairMask,makeCanvas:createCanvas})}
  if(ornament!=='none'){const im=images['acc-'+ornament];drawAccessory(g,im,ornamentPose(i,ornament,im.width,im.height))}
  const pixels=g.getImageData(0,0,360,480).data;for(let j=3;j<pixels.length;j+=4)assert.equal(pixels[j],255);
  return out;
 }
 const sheet=createCanvas(1200,1250),g=sheet.getContext('2d');g.fillStyle='#192e26';g.fillRect(0,0,1200,1250);g.fillStyle='#e8dec6';g.font='29px Georgia';g.fillText('PE4 — portrait finishes and calibrated accessories',24,40);
 const poses=[
  [{},{},{},{}],
  [{cloth:'navy',backdrop:'office',eyewear:'gold',ornament:'rosette'},{cloth:'tobacco',backdrop:'library',eyewear:'steel',ornament:'stickpin'},{cloth:'olive',backdrop:'slate',eyewear:'pince',ornament:'rosette'},{cloth:'burgundy',backdrop:'drapery',eyewear:'gold',ornament:'cameo'}],
  [{cloth:'burgundy',backdrop:'library',eyewear:'steel',ornament:'stickpin',shape:{faceWidth:.75,eyeSpacing:.9,eyeSize:.65},mirror:true},{cloth:'charcoal',backdrop:'office',eyewear:'pince',ornament:'rosette',shape:{eyeSpacing:-.9,noseWidth:.85},mirror:true},{cloth:'navy',backdrop:'drapery',eyewear:'gold',ornament:'stickpin',shape:{eyeSpacing:1,faceWidth:.6},mirror:true},{cloth:'olive',backdrop:'slate',eyewear:'pince',ornament:'cameo',shape:{faceWidth:-.65,eyeSpacing:-.7},mirror:true}]
 ];
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const s=poses[j][i],x=24+i*294,y=64+j*394;g.drawImage(render(i,s),x,y,270,360);g.fillStyle='#e8dec6';g.font='15px Georgia';g.fillText(BASES[i].label+' · '+(j===0?'Original':j===1?'Custom finish':'Altered + mirrored'),x,y+375);g.font='13px Georgia';g.fillText((CLOTH_TONES[s.cloth||'original'].label)+' / '+(BACKDROPS[s.backdrop||'original']),x,y+389)}
 fs.writeFileSync(path.join(__dirname,'review.png'),sheet.toBuffer('image/png'));
 const inspect=createCanvas(1440,480),ig=inspect.getContext('2d');for(let i=0;i<4;i++)ig.drawImage(render(i,{backdrop:'slate',cloth:'navy',groom:false}),i*360,0);fs.writeFileSync(path.join(__dirname,'silhouette-review.png'),inspect.toBuffer('image/png'));
 const palette=createCanvas(1200,350),p=palette.getContext('2d');p.fillStyle='#192e26';p.fillRect(0,0,1200,350);p.font='25px Georgia';p.fillStyle='#e8dec6';p.fillText('Clothing tones — original painting and five alternatives',24,32);
 let k=0;for(const [id,v] of Object.entries(CLOTH_TONES)){const x=24+k++*195;p.drawImage(render(0,{cloth:id}),x,48,180,240);p.fillStyle='#e8dec6';p.font='16px Georgia';p.fillText(v.label,x,312)}
 fs.writeFileSync(path.join(__dirname,'cloth-review.png'),palette.toBuffer('image/png'));
 const eyewearSheet=createCanvas(1200,638),e=eyewearSheet.getContext('2d');e.fillStyle='#192e26';e.fillRect(0,0,1200,638);e.fillStyle='#e8dec6';e.font='28px Georgia';e.fillText('PE4C — spectacles stop at the inner ear ridge',25,38);
 const labels=['Gold wire · original shape','Steel wire · widened face','Pince-nez · no temples'];
 e.font='17px Georgia';for(let i=0;i<4;i++)e.fillText(BASES[i].label,24+i*294,64);
 for(let j=0;j<3;j++){e.font='16px Georgia';e.fillText(labels[j],24,90+j*182);for(let i=0;i<4;i++){const p=render(i,{eyewear:['gold','steel','pince'][j],shape:j===1?{faceWidth:.85,eyeSpacing:-.75,eyeSize:.4}:DEFAULT_FACE,mirror:j===1,groom:true});e.drawImage(p,55,95,250,135,24+i*294,100+j*182,270,146)}}
 fs.writeFileSync(path.join(__dirname,'spectacle-review.png'),eyewearSheet.toBuffer('image/png'));
 const ears=createCanvas(1200,605),eg=ears.getContext('2d');eg.fillStyle='#192e26';eg.fillRect(0,0,1200,605);eg.fillStyle='#e8dec6';eg.font='28px Georgia';eg.fillText('PE4C — close-up of the visible ear contact',24,40);
 const cols=[0,1,2,3];eg.font='17px Georgia';for(const i of cols)eg.fillText(BASES[i].label,24+i*294,68);
 const rows=[{eyewear:'gold',groom:true,label:'Gold wire · hair in place'},{eyewear:'steel',groom:false,label:'Steel wire · hair removed'},{eyewear:'steel',groom:true,shape:{faceWidth:.7,eyeSpacing:-.7},mirror:true,label:'Steel wire · wider face and mirrored'}];
 for(let j=0;j<rows.length;j++){const r=rows[j],y=105+j*168;eg.font='16px Georgia';eg.fillText(r.label,24,y-7);for(const i of cols){const p=render(i,r),x=24+i*294;eg.drawImage(p,73,135,57,53,x,y,128,119);eg.drawImage(p,230,135,57,53,x+136,y,128,119);eg.font='13px Georgia';eg.fillText('Left side',x,y+140);eg.fillText('Right side',x+136,y+140)}}
 fs.writeFileSync(path.join(__dirname,'ear-contact-review.png'),ears.toBuffer('image/png'));
 // 4 × 6 × 5 independently rendered color/backdrop permutations plus all
 // individual eyewear and ornament choices on four base paintings.
 let count=0;for(let i=0;i<4;i++){for(const cloth of Object.keys(CLOTH_TONES))for(const backdrop of Object.keys(BACKDROPS)){render(i,{cloth,backdrop});count++}for(const eyewear of Object.keys(EYEWEAR))for(const ornament of Object.keys(ORNAMENTS)){render(i,{eyewear,ornament,shape:{eyeSpacing:.8,faceWidth:.7},mirror:true});count++}}
 console.log('PASS: '+count+' complete finish combinations');
})().catch(e=>{console.error(e);process.exitCode=1});
