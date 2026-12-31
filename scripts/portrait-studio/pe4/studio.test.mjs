import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {SITTERS,OPTIONS,FACE_FIELDS,defaultStudioRecipe,readStudioRecipe,studioBaseFor,randomStudioRecipe,studioAssetIds} from './studio.mjs';
test('calibrated age and gender coverage is explicit',()=>{
 assert.deepEqual(['young','mature','senior'].map(a=>studioBaseFor(a,'male')),['base-0','base-1','base-2']);
 assert.deepEqual(['young','mature','senior'].map(a=>studioBaseFor(a,'female')),[undefined,'base-3',undefined]);
 assert.equal(studioBaseFor('constructor','male'),undefined);
});
test('versioned recipe is compact, canonical and JSON round-trippable',()=>{
 for(const {id} of SITTERS){
  const recipe=defaultStudioRecipe(id);
  assert.deepEqual(readStudioRecipe(JSON.parse(JSON.stringify(recipe))),recipe);
  assert.ok(JSON.stringify(recipe).length<800);
  assert.equal(Object.keys(recipe.face).length,Object.keys(FACE_FIELDS).length);
  assert.notEqual(recipe.face,defaultStudioRecipe(id).face);
 }
});
test('bad values, unknown versions and asset paths fail safely',()=>{
 for(const raw of [undefined,null,[],{}, {version:2,base:'base-0'},{version:1,base:'../../bogus'}])assert.equal(readStudioRecipe(raw),undefined);
 const p=readStudioRecipe({version:1,base:'base-3',hair:'constructor',facial:'beard',backdrop:'../../bad',eyewear:'gold',face:{faceWidth:8,eyeSpacing:-8,eyeSize:null,noseWidth:'0.8'},eyeFit:{x:99,y:-99,scale:999},ornamentFit:null,mirror:'true',bogus:'data:image'});
 assert.equal(p.hair,'bun');assert.equal(p.facial,'none');assert.equal(p.backdrop,'original');assert.equal(p.eyewear,'gold');
 assert.equal(p.face.faceWidth,1);assert.equal(p.face.eyeSpacing,-1);assert.equal(p.face.eyeSize,0);assert.equal(p.face.noseWidth,0);
 assert.deepEqual(p.eyeFit,{x:12,y:-12,scale:115});assert.deepEqual(p.ornamentFit,{x:0,y:0,scale:100});assert.equal(p.mirror,false);assert.equal(p.bogus,undefined);
});
test('every supported art option resolves to an approved asset or no layer',()=>{
 for(const {id} of SITTERS)for(const [key,opts] of Object.entries(OPTIONS))for(const [choice] of opts){
  const recipe={...defaultStudioRecipe(id),[key]:choice};
  for(const asset of studioAssetIds(recipe))assert.ok(existsSync(new URL('assets/'+asset+'.webp',import.meta.url)),asset);
 }
});
test('seeded NPC-ready art helper is stable, varied and independent of Math.random',()=>{
 const old=Math.random;Math.random=()=>{throw Error('simulation random stream accessed')};
 try{
  for(const {id} of SITTERS){
   const variants=Array.from({length:60},(_,i)=>randomStudioRecipe(id,100,'npc:'+i));
   assert.equal(new Set(variants.map(JSON.stringify)).size,60);
   assert.deepEqual(variants[0],randomStudioRecipe(id,100,'npc:0'));assert.notDeepEqual(variants[0],randomStudioRecipe(id,101,'npc:0'));
   for(const p of variants){assert.deepEqual(readStudioRecipe(p),p);if(id==='base-3')assert.equal(p.facial,'none')}
  }
 }finally{Math.random=old}
});
