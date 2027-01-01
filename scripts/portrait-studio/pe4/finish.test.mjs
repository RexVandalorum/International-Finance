import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FACE_CALIBRATION,FACE_FIELDS,makeFaceTransform} from './face.mjs';
import {CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,FINISH_ASSETS,FINISH_CALIBRATION,EAR_ANCHORS,EAR_BEHIND,defaultFinish,normalizeFit,applyFinishPixels,eyewearPose,ornamentPose,mapAccessoryPoint} from './finish.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('finish options, independent defaults and bounded fit',()=>{
 assert.equal(Object.keys(CLOTH_TONES).length,6);assert.equal(Object.keys(BACKDROPS).length,5);assert.equal(FINISH_ASSETS.length,16);
 assert.equal(new Set(FINISH_ASSETS).size,16);assert.deepEqual(normalizeFit({x:100,y:-100,scale:300}),{x:12,y:-12,scale:115});
 assert.deepEqual(normalizeFit({x:NaN,y:'5',scale:Infinity}),{x:0,y:0,scale:100});
 const f=defaultFinish(),g=defaultFinish();f.eyeFit.x=7;assert.equal(g.eyeFit.x,0);
});
test('cloth tint and cutout respect independent pixel masks and preserve original',()=>{
 const data=new Uint8ClampedArray([90,80,70,255, 65,57,50,255, 63,57,50,255]);
 const masks={subject:new Float32Array([0,1,.5]),cloth:new Float32Array([0,0,1])};
 assert.deepEqual(applyFinishPixels(data,masks),data);
 for(const k of Object.keys(CLOTH_TONES).filter(k=>k!=='original')){
  const out=applyFinishPixels(data,masks,k);assert.deepEqual(out.slice(0,8),data.slice(0,8));assert.notDeepEqual(out.slice(8,11),data.slice(8,11));assert.equal(out[11],255);
 }
 const out=applyFinishPixels(data,masks,'original',true);assert.deepEqual([out[3],out[7],out[11]],[0,255,128]);assert.deepEqual(out.slice(4,7),data.slice(4,7));
});
test('rigid eyewear registers both lens centers across all sitters and face extremes',()=>{
 const keys=Object.keys(FACE_FIELDS),configs=[{},Object.fromEntries(keys.map(k=>[k,1])),Object.fromEntries(keys.map(k=>[k,-1])),...keys.flatMap(k=>[{[k]:1},{[k]:-1}])];
 for(let b=0;b<4;b++)for(const s of Object.keys(EYEWEAR).filter(k=>EYEWEAR[k].left))for(const raw of configs){
  const info=EYEWEAR[s],t=makeFaceTransform(b,raw),w=320,h=s==='pince'?111:125;
  const pose=eyewearPose(b,s,t,w,h);const eyes=FACE_CALIBRATION[b].eye.map(([x,y])=>t.forward([x,y+3]));
  const anchors=[info.left,info.right].map(([x,y])=>mapAccessoryPoint(pose,[x*w,y*h]));
  assert.ok(distance(eyes[0],anchors[0])<1e-8);assert.ok(distance(eyes[1],anchors[1])<1e-8);
  // Orthogonal equal-length source segments remain orthogonal and equal-length.
  const a=mapAccessoryPoint(pose,[100,60]),p=mapAccessoryPoint(pose,[120,60]),q=mapAccessoryPoint(pose,[100,80]);
  assert.ok(Math.abs(distance(a,p)-distance(a,q))<1e-8);
  assert.ok(Math.abs((p[0]-a[0])*(q[0]-a[0])+(p[1]-a[1])*(q[1]-a[1]))<1e-8);
  assert.ok(pose.scale>0&&pose.scale<1);
 }
});
test('ornaments maintain individual anchors and bounded fit independently of face geometry',()=>{
 for(let b=0;b<4;b++)for(const style of Object.keys(ORNAMENTS).filter(k=>k!=='none')){
  const info=ORNAMENTS[style],cal=FINISH_CALIBRATION[b],key=info.anchor??(style==='stickpin'?'pin':style==='cameo'?'cameo':'lapel'),anchor=cal[key]??(key==='watch'?[180,425]:cal.lapel);
  const w=100,h=150,pose=ornamentPose(b,style,w,h),p=mapAccessoryPoint(pose,[info.pivot[0]*w,info.pivot[1]*h]);
  assert.deepEqual(p,anchor);
  const q=ornamentPose(b,style,w,h,{x:100,y:-100,scale:300});assert.ok(distance(mapAccessoryPoint(q,[info.pivot[0]*w,info.pivot[1]*h]),[anchor[0]+12,anchor[1]-12])<1e-8);assert.ok(Math.abs(q.scale/pose.scale-1.15)<1e-8);
  assert.ok(anchor[1]>330&&anchor[1]<440);
 }
});

test('temples attach to both physical hinges and independently transformed ear roots',()=>{
 const keys=Object.keys(FACE_FIELDS),configs=[{},Object.fromEntries(keys.map(k=>[k,1])),Object.fromEntries(keys.map(k=>[k,-1])),...keys.flatMap(k=>[{[k]:1},{[k]:-1}])];
 for(let b=0;b<4;b++)for(const style of ['gold','steel','pince','tortoise','monocle'])for(const raw of configs)for(const fit of [{},{x:12,y:-12,scale:115},{x:-12,y:12,scale:85}]){
  const w=320,h=style==='pince'?111:style==='gold'?122:125,t=makeFaceTransform(b,raw),pose=eyewearPose(b,style,t,w,h,fit);
  if(style==='pince'||style==='monocle'){assert.equal(pose.temples,undefined);assert.equal(pose.frontClip,undefined);continue}
  const info=EYEWEAR[style];assert.equal(pose.temples.length,2);if(style!=='tortoise')assert.ok(pose.frontClip);
  for(let side=0;side<2;side++){
   const arm=pose.temples[side],hinge=info.hinges[side].map((v,k)=>v*(k?h:w));
   assert.ok(distance(arm.from,mapAccessoryPoint(pose,hinge))<1e-8,'Arm must start at physical hinge');
   assert.ok(distance(arm.to,t.forward(EAR_ANCHORS[b][side]))<1e-8,'Arm must end at inner ear ridge, independent of front fit');
   assert.ok(distance(arm.hiddenTo,t.forward(EAR_BEHIND[b][side]))<1e-8,'The hidden physical end remains behind the ear');
   assert.equal(arm.side,side);assert.ok(side===0?arm.hiddenTo[0]<arm.to[0]:arm.hiddenTo[0]>arm.to[0]);
   for(const point of [arm.from,arm.to,arm.hiddenTo,arm.c1,arm.c2])assert.ok(point.every(Number.isFinite));
   // The same mirror applies to eye, hinge and ear together.
   const mirror=p=>[360-p[0],p[1]];
   assert.ok(Math.abs(distance(mirror(arm.from),mirror(arm.to))-distance(arm.from,arm.to))<1e-8);
   assert.ok(distance(arm.from,arm.to)<80);
  }
 }
});

test('single monocle centers on the measured eye and honors manual fit',()=>{
 for(let b=0;b<FACE_CALIBRATION.length;b++)for(const raw of [{},{eyeSpacing:.9,faceWidth:-.6,eyeSize:.7}]){
  const t=makeFaceTransform(b,raw),info=EYEWEAR.monocle;
  const w=220,h=188,fit={x:3,y:-4,scale:110},p=eyewearPose(b,'monocle',t,w,h,fit);
  const [ex,ey]=FACE_CALIBRATION[b].eye[info.eye],eye=t.forward([ex,ey+3]);
  assert.deepEqual(mapAccessoryPoint(p,[info.single[0]*w,info.single[1]*h]),[eye[0]+3,eye[1]-4]);
  assert.ok(p.scale>0&&p.scale<1);
  assert.equal(p.temples,undefined);
 }
});
