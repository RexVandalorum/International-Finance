const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {BASES,STYLES,sourceMesh,targetMesh,HAIR_STYLES,FACIAL_STYLES}=await import('./calibration.mjs'),{drawWarp,validMesh}=await import('./mesh.mjs'),{PALETTE,groomImage}=await import('./grooming.mjs');
 const images={},cache=new Map();for(const id of [...BASES.map(b=>b.id),...Object.keys(STYLES)])images[id]=await loadImage(path.join(__dirname,'assets',id+'.webp'));
 function render(i,hair,facial,hairColor='original',facialColor='original',mirror=false){
  const base=BASES[i],c=createCanvas(360,480),ctx=c.getContext('2d');
  if(mirror){ctx.translate(360,0);ctx.scale(-1,1)}
  ctx.drawImage(images[base.id],0,0,360,480);
  for(const [s,color] of [[hair,hairColor],[facial,facialColor]]){
   if(s==='none')continue;
   const k=s+':'+color;if(!cache.has(k))cache.set(k,groomImage(images[s],color,createCanvas,STYLES[s].kind==='hair'?.25:.65));
   const im=cache.get(k),target=targetMesh(base,s);assert.ok(validMesh(target),s);
   const layer=createCanvas(360,480);
   drawWarp(layer.getContext('2d'),im,sourceMesh(s,im.width,im.height),target);ctx.drawImage(layer,0,0);
  }return c;
 }
 let count=0;for(let i=0;i<4;i++)for(const h of HAIR_STYLES)for(const f of i===3?['none']:FACIAL_STYLES){render(i,h,f);render(i,h,f,'original','original',true);count++}
 const examples=[
  [0,'parted','mustache','dark-brown','dark-brown'],[0,'curls','handlebar','auburn','brown'],[1,'swept','beard','black','grey'],[2,'receding','chops','grey','grey'],
  [1,'receding','goatee','brown','auburn'],[2,'silver','beard','white','white'],[3,'braid','none','dark-brown','original'],[3,'bun','none','blond','original'],
  [0,'swept','none','black','original'],[0,'curls','none','blond','original'],[1,'parted','chops','grey','white'],[2,'silver','handlebar','grey','dark-brown'],
 ];
 const sheet=createCanvas(1200,1250),g=sheet.getContext('2d');g.fillStyle='#192e26';g.fillRect(0,0,1200,1250);g.fillStyle='#e8dec6';g.font='30px Georgia';g.fillText('PE2 – grooming and color review',24,40);
 for(let n=0;n<examples.length;n++){const [i,h,f,hc,fc]=examples[n],x=24+n%4*294,y=64+Math.floor(n/4)*394;const c=render(i,h,f,hc,fc);g.drawImage(c,x,y,270,360);g.fillStyle='#e8dec6';g.font='15px Georgia';g.fillText(STYLES[h].label+' / '+(f==='none'?'Clean-shaven':STYLES[f].label),x,y+375);g.font='13px Georgia';g.fillText(PALETTE[hc].label+' / '+(f==='none'?'—':PALETTE[fc].label),x,y+389)}
 fs.writeFileSync(path.join(__dirname,'review.png'),sheet.toBuffer('image/png'));
 console.log('PASS: '+count+' base/style combinations, both orientations; color review rendered');
})().catch(e=>{console.error(e);process.exit(1)});
