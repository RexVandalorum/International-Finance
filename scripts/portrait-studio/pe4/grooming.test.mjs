import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tintPixels,PALETTE} from './grooming.mjs';
import {BASES,STYLES,targetMesh,sourceMesh} from './calibration.mjs';
import {validMesh} from './mesh.mjs';
test('color preserves texture ordering, alpha and transparent pixels',()=>{
 const data=new Uint8ClampedArray([20,15,10,255,80,50,35,255,160,140,115,255,18,17,16,0]);
 const original=tintPixels(data,4,1,'original');assert.deepEqual(original,data);
 for(const id of Object.keys(PALETTE).filter(x=>x!=='original')){
  const result=tintPixels(data,4,1,id);
  assert.ok(result[0]<result[4]&&result[4]<result[8]);
  assert.equal(result[3],255);assert.equal(result[7],255);assert.equal(result[11],255);assert.deepEqual(result.slice(12),data.slice(12));
 }
});
test('edge feather never increases alpha or modifies clear pixels',()=>{
 const src=new Uint8ClampedArray([0,0,0,0,50,40,30,255,10,9,8,0]);const out=tintPixels(src,3,1,'brown',{feather:.45});
 assert.equal(out[3],0);assert.equal(out[11],0);assert.ok(out[7]<255&&out[7]>0);
});
test('every supported style has valid source and per-sitter target mesh',()=>{
 for(const b of BASES)for(const id of Object.keys(STYLES)){
  const t=targetMesh(b,id);if(!t)continue;
  assert.ok(validMesh(t),b.id+':'+id);assert.ok(validMesh(sourceMesh(id,200,150)),id);
 }
});
