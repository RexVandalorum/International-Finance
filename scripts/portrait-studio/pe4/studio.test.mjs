import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {SITTERS,OPTIONS,FACE_FIELDS,defaultStudioRecipe,readStudioRecipe,studioBaseFor,studioBasesFor,studioHairOptions,studioColorLabel,studioColorSwatch,randomStudioRecipe,studioAssetIds,studioDisplayMesh,moveStudioMeshPoint} from './studio.mjs';
test('calibrated age and gender coverage is explicit',()=>{
 assert.deepEqual(['young','mature','senior'].map(a=>studioBaseFor(a,'male')),['base-0','base-1','base-2']);
 assert.deepEqual(['young','mature','senior'].map(a=>studioBaseFor(a,'female')),['base-eur-f-y','base-3','base-eur-f-s']);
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
  for(const {id,gender} of SITTERS){
   const variants=Array.from({length:60},(_,i)=>randomStudioRecipe(id,100,'npc:'+i));
   assert.equal(new Set(variants.map(JSON.stringify)).size,60);
   assert.deepEqual(variants[0],randomStudioRecipe(id,100,'npc:0'));assert.notDeepEqual(variants[0],randomStudioRecipe(id,101,'npc:0'));
   for(const p of variants){assert.deepEqual(readStudioRecipe(p),p);if(gender==='female')assert.equal(p.facial,'none')}
  }
 }finally{Math.random=old}
});

test('full beard source aperture is registered to each sitter lip line',async()=>{
 const {BASES,sourceMesh,targetMesh}=await import('./calibration.mjs');
 const {FACE_CALIBRATION}=await import('./face.mjs');
 assert.equal(sourceMesh('beard',320,283)[4][1],120);
 for(let i=0;i<3;i++){
  const anchor=targetMesh(BASES[i],'beard')[4],lip=FACE_CALIBRATION[i].mouth;
  assert.ok(Math.hypot(anchor[0]-lip[0],anchor[1]-lip[1])<3);
 }
});
test('independent grooming controls survive serialization and display morph/reflection',()=>{
 let p={...defaultStudioRecipe('base-1'),facial:'beard',mirror:true,face:{faceWidth:.55,jawWidth:-.3,mouthWidth:.3}};
 p=readStudioRecipe(p);
 const hair=studioDisplayMesh(p,'hair'),facial=studioDisplayMesh(p,'facial');
 const target=[hair[4][0]+7,hair[4][1]+4];
 const moved=moveStudioMeshPoint(p,'hair',4,target);
 assert.ok(moved.hairMesh);
 assert.equal(moved.facialMesh,undefined);
 const actual=studioDisplayMesh(moved,'hair')[4];
 assert.ok(Math.hypot(actual[0]-target[0],actual[1]-target[1])<1);
 assert.deepEqual(studioDisplayMesh(moved,'facial'),facial);
 const adjusted=moveStudioMeshPoint(moved,'facial',4,[facial[4][0]+5,facial[4][1]+3]);
 assert.ok(adjusted.facialMesh);
 assert.deepEqual(adjusted.hairMesh,moved.hairMesh);
 assert.deepEqual(readStudioRecipe(JSON.parse(JSON.stringify(adjusted))),adjusted);
 assert.deepEqual(studioDisplayMesh(readStudioRecipe({...adjusted,mirror:false}),'hair').map(([x,y])=>[360-x,y]),studioDisplayMesh(adjusted,'hair'));
 assert.equal(readStudioRecipe({...adjusted,hair:'swept'}).hairMesh,undefined);
 assert.equal(readStudioRecipe({...adjusted,facial:'none'}).facialMesh,undefined);
 assert.equal(studioDisplayMesh({...adjusted,facial:'none'},'facial'),undefined);
 assert.equal(studioDisplayMesh(defaultStudioRecipe('base-3'),'facial'),undefined);
});
test('invalid or folded custom meshes fail safely; extreme drags stay bounded',()=>{
 const p={...defaultStudioRecipe('base-0'),facial:'mustache'};
 const bogus={style:'mustache',offsets:Array.from({length:9},()=>[0,0])};
 bogus.offsets[4]=[0,28]; // collapses a narrow mustache cell
 assert.equal(readStudioRecipe({...p,facialMesh:bogus}).facialMesh,undefined);
 assert.equal(readStudioRecipe({...p,hairMesh:{style:p.hair,offsets:Array(9)}}).hairMesh,undefined);
 const start=studioDisplayMesh(p,'facial');
 const bad=moveStudioMeshPoint(p,'facial',4,[start[4][0],start[4][1]+1000]);
 assert.deepEqual(bad,p);
 const hair=studioDisplayMesh(p,'hair');
 const clamped=moveStudioMeshPoint(p,'hair',0,[hair[0][0]-1000,hair[0][1]]);
 assert.ok(clamped.hairMesh.offsets[0][0]===-28);
 assert.deepEqual(readStudioRecipe(clamped),clamped);
});

test('57 additional sitters cover all requested ancestries, ages and genders with valid independent grooming meshes',async()=>{
 const {ALL_BASES,targetMesh,HAIR_STYLES,FACIAL_STYLES}=await import('./calibration.mjs');
 const {FACE_CALIBRATION}=await import('./face.mjs');
 const {FINISH_CALIBRATION,EAR_ANCHORS,EAR_BEHIND}=await import('./finish.mjs');
 const {validMesh}=await import('./mesh.mjs');
 assert.equal(SITTERS.length,61);
 assert.equal(SITTERS.filter(s=>s.gender==='male').length,42);
 assert.equal(SITTERS.filter(s=>s.gender==='female').length,19);
 for(const ancestry of ['European','African','Middle Eastern','South Asian','East Asian','Indigenous American'])for(const age of ['young','mature','senior'])for(const gender of ['male','female']){
  const sitters=studioBasesFor(age,gender,ancestry);
  assert.equal(sitters.length,gender==='male'?(ancestry==='European'?4:2):(ancestry==='European'&&age==='mature'?2:1));
  assert.ok(sitters.some(b=>!/^base-[0-3]$/.test(b.id)));
  for(const b of sitters){const i=ALL_BASES.findIndex(x=>x.id===b.id);
   assert.ok(FACE_CALIBRATION[i]&&FINISH_CALIBRATION[i]&&EAR_ANCHORS[i]&&EAR_BEHIND[i]);
   for(const style of [...HAIR_STYLES,...(gender==='male'?FACIAL_STYLES:[])].filter(x=>x!=='none'))assert.ok(validMesh(targetMesh(ALL_BASES[i],style)),b.id+' '+style);
   if(gender==='female')assert.equal(readStudioRecipe({...defaultStudioRecipe(b.id),facial:'beard'}).facial,'none');
   else assert.ok(Math.hypot(...targetMesh(ALL_BASES[i],'beard')[4].map((v,j)=>v-FACE_CALIBRATION[i].mouth[j]))<3);
  }
 }
});

test('gender-specific hairstyle menus, randomizer and meaningful labels preserve saved IDs',()=>{
 const men=studioHairOptions('male').map(([id])=>id),women=studioHairOptions('female').map(([id])=>id);
 assert.deepEqual(men.filter(s=>women.includes(s)),['none']);
 assert.deepEqual(men.slice(0,3),['none','buzz-stubble','coils-close']);
 for(const id of ['buzz-stubble','coils-close','coils-full','straight-side','straight-center'])assert.ok(men.includes(id));
 for(const id of ['coiled-updo','braided-updo','smooth-low-bun','smooth-chignon'])assert.ok(women.includes(id));
 for(const s of SITTERS){
  const allowed=s.gender==='female'?women:men;
  assert.ok(allowed.includes(defaultStudioRecipe(s.id).hair));
  for(let i=0;i<32;i++)assert.ok(allowed.includes(randomStudioRecipe(s.id,i,'npc').hair));
 }
 const legacy={...defaultStudioRecipe('base-3'),hair:'parted',hairColor:'original'};
 assert.equal(readStudioRecipe(legacy).hair,'parted');
 assert.equal(readStudioRecipe(legacy).hairColor,'original');
 assert.ok(studioHairOptions('female','parted').some(([id])=>id==='parted'));
 assert.equal(studioColorLabel('hairColor','original','silver'),'Silver grey (painted)');
 for(const key of ['hairColor','facialColor','skin','eyes','cloth'])assert.doesNotMatch(studioColorLabel(key,'original','parted'),/natural|original/i);
});
test('all full beard meshes stay level and mouth-centered under linked adjustments',()=>{
 for(const s of SITTERS.filter(s=>s.gender==='male')){
  const r={...defaultStudioRecipe(s.id),facial:'beard'};
  const untouched=studioDisplayMesh(r,'facial');
  function level(points){for(let i=0;i<3;i++){
   assert.equal(points[i*3][1],points[i*3+1][1]);assert.equal(points[i*3+1][1],points[i*3+2][1]);
   assert.equal(points[i][0],points[i+3][0]);assert.equal(points[i+3][0],points[i+6][0]);
  }}
  level(untouched);
  const adjusted=moveStudioMeshPoint(r,'facial',0,[untouched[0][0]-6,untouched[0][1]+5]);
  const next=studioDisplayMesh(adjusted,'facial');level(next);
  assert.equal(next[4][0],untouched[4][0]);assert.equal(next[4][1],untouched[4][1]);
  assert.equal(next[0][1],untouched[0][1]+5);assert.equal(next[6][0],untouched[6][0]-6);
  const translated=moveStudioMeshPoint(adjusted,'facial',4,[next[4][0]+3,next[4][1]+4]);
  const translatedPoints=studioDisplayMesh(translated,'facial');level(translatedPoints);
  assert.equal(translatedPoints[0][0],next[0][0]+3);
  assert.equal(translatedPoints[4][1],next[4][1]+4);
  assert.deepEqual(readStudioRecipe(JSON.parse(JSON.stringify(translated))),translated);
  const legacy={...r,facialMesh:{style:'beard',offsets:Array.from({length:9},(_,i)=>[i%3===0?4:0,i===0?15:0])}};
  level(studioDisplayMesh(legacy,'facial'));
 }
});

test('grooming swatches expose every existing color and reflect the original painted layer',()=>{
 assert.equal(studioColorSwatch('hairColor','auburn','parted'),'#8e5035');
 assert.equal(studioColorSwatch('hairColor','original','silver'),'#96938b');
 assert.equal(studioColorSwatch('hairColor','original','coiled-updo'),'#38312c');
 assert.equal(studioColorSwatch('hairColor','original','parted'),'#776254');
 assert.equal(studioColorSwatch('facialColor','original','beard'),'#776254');
 for(const key of ['hairColor','facialColor'])for(const [id] of OPTIONS[key]){
  assert.match(studioColorSwatch(key,id,'parted'),/^#[0-9a-f]{6}$/i);
  assert.ok(studioColorLabel(key,id,'parted'));
 }
});

test('close-shaven hair follows a separately measured scalp and preserves editable recipe IDs',async()=>{
 const {ALL_BASES,targetMesh}=await import('./calibration.mjs');
 for(const sitter of ALL_BASES){
  const buzz=targetMesh(sitter,'buzz-stubble'),coils=targetMesh(sitter,'coils-close');
  assert.ok(buzz[1][1]>coils[1][1],sitter.id+' scalp hug');
  assert.ok(buzz[2][0]-buzz[0][0]<coils[2][0]-coils[0][0],sitter.id+' narrower crown');
  const recipe={...defaultStudioRecipe(sitter.id),hair:'buzz-stubble',hairColor:'auburn'};
  assert.equal(readStudioRecipe(recipe).hair,'buzz-stubble');
  assert.ok(studioAssetIds(recipe).includes('buzz-stubble'));
  const grid=studioDisplayMesh(recipe,'hair'),fitted=moveStudioMeshPoint(recipe,'hair',4,[grid[4][0]+2,grid[4][1]+2]);
  assert.ok(fitted.hairMesh);
  assert.deepEqual(readStudioRecipe(JSON.parse(JSON.stringify(fitted))),fitted);
 }
});
