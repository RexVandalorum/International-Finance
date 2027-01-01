import {test} from 'node:test';
import assert from 'node:assert/strict';
import {affine,mapPoint,validMesh,TRIANGLES} from './mesh.mjs';
test('all three anchors land exactly on target',()=>{
  const s=[[2,3],[24,8],[10,31]],t=[[80,100],[220,93],[99,245]];
  const m=affine(...s,...t);
  s.forEach((p,i)=>mapPoint(m,p).forEach((v,k)=>assert.ok(Math.abs(v-t[i][k])<1e-8)));
});
test('rejects folded, degenerate and nonfinite geometry',()=>{
 const good=[[0,0],[10,0],[20,0],[0,10],[10,10],[20,10],[0,20],[10,20],[20,20]];
 assert.ok(validMesh(good));const bad=structuredClone(good);bad[4]=[-10,-10];assert.ok(!validMesh(bad));
 bad[4]=[NaN,10];assert.ok(!validMesh(bad));
 assert.throws(()=>affine([0,0],[1,1],[2,2],[0,0],[1,0],[0,1]));
 assert.equal(TRIANGLES.length,8);
});
