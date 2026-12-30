const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
(async()=>{
 const {BASES,STYLES,sourceMesh}=await import('./calibration.mjs'),{drawWarp,validMesh}=await import('./mesh.mjs');
 const images={};for(const id of [...BASES.map(b=>b.id),...Object.keys(STYLES)])images[id]=await loadImage(path.join(__dirname,'assets',id+'.webp'));
 let count=0;
 function render(i,hair,facial,mirror=false){
  const base=BASES[i], c=createCanvas(360,480), ctx=c.getContext('2d');
  if(mirror){ctx.translate(360,0);ctx.scale(-1,1)}
  ctx.drawImage(images[base.id],0,0,360,480);
  for(const s of [hair,facial]){
   if(s==='none')continue;
   const im=images[s],target=base[STYLES[s].kind];assert.ok(validMesh(target));
   const layer=createCanvas(360,480);
   drawWarp(layer.getContext('2d'),im,sourceMesh(s,im.width,im.height),target);
   ctx.drawImage(layer,0,0);
  }return c;
 }
 for(let i=0;i<4;i++)for(const hair of ['none','parted','swept','silver','bun'])for(const facial of i===3?['none']:['none','mustache','beard']){
  render(i,hair,facial);render(i,hair,facial,true);count++;
 }
 const sheet=createCanvas(1200,880),g=sheet.getContext('2d');g.fillStyle='#192e26';g.fillRect(0,0,1200,880);g.fillStyle='#e8dec6';g.font='28px Georgia';g.fillText('PE1 – alignment pilot',24,36);
 for(let i=0;i<4;i++){
  const base=BASES[i];const choices=i===3?[['none','none'],['bun','none']]:i===2?[['silver','mustache'],['silver','beard']]:[['parted','mustache'],['swept','beard']];
  const x=24+i*294;
  g.font='20px Georgia';g.fillText(base.label,x,72);
  for(let j=0;j<2;j++){const [h,f]=choices[j];const c=render(i,h,f);g.drawImage(c,x,88+j*375,270,360);g.fillStyle='#e8dec6';g.font='14px Georgia';g.fillText(h+' / '+f,x+5,462+j*375)}
 }
 fs.writeFileSync(path.join(__dirname,'review.png'),sheet.toBuffer('image/png'));
 console.log('PASS: '+count+' portrait combinations, both mirror orientations, valid meshes and rendered pixels');
})().catch(e=>{console.error(e);process.exit(1)});
