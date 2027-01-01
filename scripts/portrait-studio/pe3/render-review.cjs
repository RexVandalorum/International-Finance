const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {BASES,STYLES,sourceMesh,targetMesh}=await import('./calibration.mjs'),{drawWarp}=await import('./mesh.mjs'),{groomImage}=await import('./grooming.mjs'),{DEFAULT_FACE,FACE_FIELDS,SKIN_TONES,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels}=await import('./face.mjs');
 const images={},cache=new Map();for(const id of [...BASES.map(b=>b.id),...Object.keys(STYLES)])images[id]=await loadImage(path.join(__dirname,'assets',id+'.webp'));
 function render(i,hair,facial,shape=DEFAULT_FACE,skin='original',eyes='original'){
  const c=createCanvas(360,480),ctx=c.getContext('2d');
  ctx.drawImage(images[BASES[i].id],0,0,360,480);
  if(skin!=='original'||eyes!=='original'){const p=ctx.getImageData(0,0,360,480);p.data.set(pigmentPixels(p.data,i,skin,eyes));ctx.putImageData(p,0,0)}
  const color=i===2?'grey':'original';
  for(const s of [hair,facial]){
   if(s==='none')continue;const key=s+':'+color;
   if(!cache.has(key))cache.set(key,groomImage(images[s],color,createCanvas,STYLES[s].kind==='hair'?.25:.65));
   const im=cache.get(key),layer=createCanvas(360,480);drawWarp(layer.getContext('2d'),im,sourceMesh(s,im.width,im.height),targetMesh(BASES[i],s));ctx.drawImage(layer,0,0);
  }
  const p=ctx.getImageData(0,0,360,480),map=buildWarpMap(makeFaceTransform(i,shape));if(map){p.data.set(warpPixels(p.data,map));ctx.putImageData(p,0,0)}
  return c;
 }
 const wide={faceWidth:1,jawWidth:1,cheekbones:1,chinLength:-.6,eyeSpacing:1,eyeSize:.65,browHeight:.7,noseWidth:1,noseLength:-.6,mouthWidth:1,lipFullness:.7};
 const narrow=Object.fromEntries(Object.keys(FACE_FIELDS).map(k=>[k,-(wide[k]??0)]));
 const choices=[['parted','mustache'],['swept','beard'],['silver','chops'],['braid','none']];
 const sheet=createCanvas(1200,1250),g=sheet.getContext('2d');g.fillStyle='#192e26';g.fillRect(0,0,1200,1250);g.fillStyle='#efe6d3';g.font='29px Georgia';g.fillText('PE3 — facial feature and complexion pilot',24,40);
 for(let i=0;i<4;i++){
  const x=24+i*294;
  for(let j=0;j<3;j++){
   const y=64+j*394,shape=[DEFAULT_FACE,wide,narrow][j],skin=['original','warm','olive'][j],eyes=['original','blue','green'][j];
   const c=render(i,...choices[i],shape,skin,eyes);g.drawImage(c,x,y,270,360);g.fillStyle='#e8dec6';g.font='15px Georgia';g.fillText(BASES[i].label+' · '+['Original','Broader / shorter','Narrower / longer'][j],x,y+375);g.font='13px Georgia';g.fillText(SKIN_TONES[skin].label+' / '+eyes+' eyes',x,y+389);
  }
 }
 fs.writeFileSync(path.join(__dirname,'review.png'),sheet.toBuffer('image/png'));
 const tones=createCanvas(1200,352),t=tones.getContext('2d');t.fillStyle='#192e26';t.fillRect(0,0,1200,352);t.fillStyle='#e8dec6';t.font='25px Georgia';t.fillText('Five relative complexion options — same original sitter',24,32);
 let i=0;for(const [id,k] of Object.entries(SKIN_TONES)){const x=24+i++*235;t.drawImage(render(1,'swept','none',DEFAULT_FACE,id,'original'),x,48,210,280);t.fillStyle='#e8dec6';t.font='15px Georgia';t.fillText(k.label,x+5,345)}
 fs.writeFileSync(path.join(__dirname,'skin-review.png'),tones.toBuffer('image/png'));
 let count=0;for(let i=0;i<4;i++)for(const field of Object.keys(FACE_FIELDS))for(const v of [-1,1]){const c=render(i,...choices[i],{[field]:v});assert.equal(c.width,360);count++}
 console.log('PASS: '+count+' isolated endpoint renders, 12 combined examples and 5 skin-tone previews');
})().catch(e=>{console.error(e);process.exit(1)});
