import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FACE,FACE_FIELDS,FACE_CALIBRATION,normalizeFace,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels,SKIN_TONES,EYE_COLORS} from './face.mjs';
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
test('identity and input clamp',()=>{
 const t=makeFaceTransform(0,DEFAULT_FACE);assert.equal(t.active,false);assert.deepEqual(t.forward([100,150]),[100,150]);assert.equal(buildWarpMap(t),null);
 assert.equal(normalizeFace({faceWidth:500,eyeSize:-500,chinLength:NaN}).faceWidth,1);
 assert.equal(normalizeFace({eyeSize:-500}).eyeSize,-1);assert.equal(normalizeFace({noseWidth:'1'}).noseWidth,0);
});
test('all individual slider endpoints and combined extremes have positive local Jacobian and round-trip',()=>{
 let seed=91;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2**32;
 const keys=Object.keys(FACE_FIELDS),cases=keys.flatMap(k=>[-1,1].map(v=>({[k]:v})));
 cases.push(Object.fromEntries(keys.map(k=>[k,1])),Object.fromEntries(keys.map(k=>[k,-1])));
 for(let i=0;i<24;i++)cases.push(Object.fromEntries(keys.map(k=>[k,rand()<.5?-1:1])));
 for(let b=0;b<4;b++)for(const c of cases){
  const t=makeFaceTransform(b,c);
  for(let y=50;y<320;y+=10)for(let x=80;x<282;x+=10){
   const p=[x,y],a=t.forward(p),r=t.forward([x+.1,y]),d=t.forward([x,y+.1]);
   const det=((r[0]-a[0])*(d[1]-a[1])-(r[1]-a[1])*(d[0]-a[0]))/.01;
   assert.ok(det>.2,`fold ${b} ${x} ${y} ${det}`);assert.ok(dist(t.inverse(a),p)<.25,`inverse ${b} ${x} ${y}`);
  }
 }
});
test('feature controls move relevant anchors while leaving clothing and frame fixed',()=>{
 for(let b=0;b<4;b++){const p=FACE_CALIBRATION[b],t=makeFaceTransform(b,{eyeSpacing:1,jawWidth:1,chinLength:1});
 assert.ok(t.forward(p.eye[0])[0]<p.eye[0][0]);assert.ok(t.forward(p.eye[1])[0]>p.eye[1][0]);assert.ok(t.forward(p.chin)[1]>p.chin[1]);
 for(const v of [[0,0],[359,479],[180,360],[10,150],[350,150]])assert.deepEqual(t.forward(v),v)}
});
test('warp keeps pixels outside calibrated face and entire alpha intact',()=>{
 const data=new Uint8ClampedArray(360*480*4);for(let i=0;i<data.length;i+=4){data[i]=(i/4)%256;data[i+1]=88;data[i+2]=55;data[i+3]=255}
 assert.deepEqual(warpPixels(data,null),data);const out=warpPixels(data,buildWarpMap(makeFaceTransform(0,{mouthWidth:1})));
 assert.notDeepEqual(out,data);assert.deepEqual(out.slice(360*330*4),data.slice(360*330*4));
 for(let i=3;i<out.length;i+=4)assert.equal(out[i],255);
});
test('five skin tones and eye pigments respect mask and alpha',()=>{
 const data=new Uint8ClampedArray(360*480*4);for(let i=0;i<data.length;i+=4)data.set([120,90,70,255],i);
 assert.equal(Object.keys(SKIN_TONES).length,5);
 assert.deepEqual(pigmentPixels(data,0),data);
 const sample=(d,x,y)=>Array.from(d.slice((y*360+x)*4,(y*360+x)*4+4));
 for(let b=0;b<4;b++)for(const k of Object.keys(SKIN_TONES).filter(x=>x!=='original')){
  const out=pigmentPixels(data,b,k);
  assert.notDeepEqual(sample(out,180,101),sample(data,180,101));
  assert.deepEqual(out.slice(360*334*4),data.slice(360*334*4));
  assert.deepEqual(sample(out,8,140),sample(data,8,140));
 }
 for(const k of Object.keys(EYE_COLORS).filter(x=>x!=='original')){
  const out=pigmentPixels(data,0,'original',k);
  assert.notDeepEqual(sample(out,...FACE_CALIBRATION[0].eye[0]),sample(data,...FACE_CALIBRATION[0].eye[0]));
  assert.deepEqual(sample(out,180,101),sample(data,180,101));
 }
});
