import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FACE_CALIBRATION,FACE_FIELDS,makeFaceTransform} from './face.mjs';
import {CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,FINISH_ASSETS,FINISH_CALIBRATION,defaultFinish,normalizeFit,applyFinishPixels,eyewearPose,ornamentPose,mapAccessoryPoint} from './finish.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('finish options, independent defaults and bounded fit',()=>{
 assert.equal(Object.keys(CLOTH_TONES).length,6);assert.equal(Object.keys(BACKDROPS).length,5);assert.equal(FINISH_ASSETS.length,10);
 assert.equal(new Set(FINISH_ASSETS).size,10);assert.deepEqual(normalizeFit({x:100,y:-100,scale:300}),{x:12,y:-12,scale:115});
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
 for(let b=0;b<4;b++)for(const s of Object.keys(EYEWEAR).filter(k=>k!=='none'))for(const raw of configs){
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
  const info=ORNAMENTS[style],cal=FINISH_CALIBRATION[b],anchor=style==='stickpin'?cal.pin:style==='cameo'?cal.cameo:cal.lapel;
  const w=100,h=150,pose=ornamentPose(b,style,w,h),p=mapAccessoryPoint(pose,[info.pivot[0]*w,info.pivot[1]*h]);
  assert.deepEqual(p,anchor);
  const q=ornamentPose(b,style,w,h,{x:100,y:-100,scale:300});assert.ok(distance(mapAccessoryPoint(q,[info.pivot[0]*w,info.pivot[1]*h]),[anchor[0]+12,anchor[1]-12])<1e-8);assert.ok(Math.abs(q.scale/pose.scale-1.15)<1e-8);
  assert.ok(anchor[1]>330&&anchor[1]<400);
 }
});
