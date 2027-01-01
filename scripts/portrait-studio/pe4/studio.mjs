// PE5: versioned, JSON-only portrait recipe and production compositor.
// The PE4C calibration/math and raster assets remain the source of truth.
import {drawGroomingWarp,validMesh,triangleArea,TRIANGLES} from './mesh.mjs';
import {ALL_BASES as BASES,STYLES,sourceMesh,targetMesh,HAIR_STYLES,FACIAL_STYLES,hairStylesFor} from './calibration.mjs';
import {PALETTE,groomImage} from './grooming.mjs';
import {FACE_CALIBRATION,FACE_FIELDS,DEFAULT_FACE,SKIN_TONES,EYE_COLORS,normalizeFace,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels} from './face.mjs';
import {CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,defaultFinish,normalizeFit,masksFor,applyFinishPixels,eyewearPose,ornamentPose,drawAccessory} from './finish.mjs';

const labelOptions=group=>Object.entries(group).map(([id,v])=>[id,typeof v==='string'?v:v.label]);
export const OPTIONS=Object.freeze({
 hair:HAIR_STYLES.map(id=>[id,id==='none'?'Bald / shaved':STYLES[id].label]),
 facial:FACIAL_STYLES.map(id=>[id,id==='none'?'Clean-shaven':STYLES[id].label]),
 hairColor:labelOptions(PALETTE),facialColor:labelOptions(PALETTE),
 skin:labelOptions(SKIN_TONES),eyes:labelOptions(EYE_COLORS),cloth:labelOptions(CLOTH_TONES),
 backdrop:labelOptions(BACKDROPS),eyewear:labelOptions(EYEWEAR),ornament:labelOptions(ORNAMENTS),
});
export {FACE_FIELDS};
export function studioHairOptions(gender,selected){
 const allowed=hairStylesFor(gender);
 // Already-saved cross-category legacy styles remain selectable so a
 // previously authored portrait is never silently changed.
 return OPTIONS.hair.filter(([id])=>allowed.includes(id)||id===selected);
}
export function studioColorLabel(key,id,style){
 if(id==='original'&&(key==='hairColor'||key==='facialColor')){
  if(key==='hairColor'&&style==='silver')return 'Silver grey (painted)';
  if(key==='hairColor'&&['buzz-stubble','coils-close','coils-full','straight-side','straight-center','coiled-updo','braided-updo','smooth-low-bun','smooth-chignon'].includes(style))return 'Deep brown-black (painted)';
  return 'Warm brown (painted)';
 }
 return OPTIONS[key]?.find(([value])=>value===id)?.[1]??id;
}
// The unmodified painted shade depends on the selected grooming artwork.
export function studioColorSwatch(key,id,style){
 if(id==='original'&&key==='hairColor'){
  if(style==='silver')return '#96938b';
  if(['buzz-stubble','coils-close','coils-full','straight-side','straight-center','coiled-updo','braided-updo','smooth-low-bun','smooth-chignon'].includes(style))return '#38312c';
 }
 return PALETTE[id]?.swatch??PALETTE.original.swatch;
}
export const MESH_TRIANGLES=TRIANGLES;
export const SITTERS=BASES.map(({id,label,ancestry,gender,age})=>({id,label,ancestry,gender,age}));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function studioBasesFor(age,gender,ancestry){
 return SITTERS.filter(b=>b.age===age&&b.gender===gender&&(!ancestry||b.ancestry===ancestry));
}
export function studioBaseFor(age,gender){return studioBasesFor(age,gender)[0]?.id;}
export function defaultStudioRecipe(base){
 const sitter=SITTERS.find(b=>b.id===base);
 if(!sitter)throw Error('Unknown studio sitter');
 const woman=sitter.gender==='female',elder=sitter.age==='senior',legacy=/^base-[0-3]$/.test(base);
 const preferred=!legacy&&({
  African:woman?'coiled-updo':elder?'coils-close':'coils-full',
  'South Asian':woman?'smooth-low-bun':'straight-center',
  'East Asian':woman?'smooth-chignon':'straight-side',
  'Middle Eastern':woman?'bun':'swept',
  'Indigenous American':woman?'braid':'straight-center',
 }[sitter.ancestry]);
 const color=elder?'grey':!legacy&&sitter.ancestry!=='European'?'black':'original';
 return {version:1,base,hair:preferred||(woman?'bun':elder?'silver':'parted'),facial:woman||!legacy?'none':elder?'beard':'mustache',
  hairColor:color,facialColor:color,mirror:false,face:{...DEFAULT_FACE},skin:'original',eyes:'original',...defaultFinish()};
}
// Store only bounded offsets relative to the calibrated geometry, not screen
// coordinates. This keeps saved adjustments independent of resizing, mirror
// and face morphs, and prevents applying one hairstyle's fit to another.
const MESH_LIMIT=28;
const layers=['hair','facial'];
const meshKey=layer=>layer==='hair'?'hairMesh':'facialMesh';
const baseMesh=(s,layer)=>s[layer]==='none'?undefined:targetMesh(BASES.find(b=>b.id===s.base),s[layer]);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const withOffsets=(points,offsets)=>points.map(([x,y],i)=>[x+offsets[i][0],y+offsets[i][1]]);
function safeMesh(original,adjusted){
 return validMesh(adjusted)&&TRIANGLES.every(tri=>triangleArea(tri.map(i=>adjusted[i]))>=.15*triangleArea(tri.map(i=>original[i])));
}
// Old manual beard edits can contain skew. Canonicalize them to linked
// vertical columns and horizontal rows; existing offsets remain readable.
const linkedOffsets=offsets=>offsets.map((_,i)=>[
 Math.round((offsets[i%3][0]+offsets[i%3+3][0]+offsets[i%3+6][0])/3),
 Math.round((offsets[Math.floor(i/3)*3][1]+offsets[Math.floor(i/3)*3+1][1]+offsets[Math.floor(i/3)*3+2][1])/3),
]);
function normalizeMesh(s,layer,raw){
 const original=baseMesh(s,layer);
 if(!original||!record(raw)||raw.style!==s[layer]||!Array.isArray(raw.offsets)||raw.offsets.length!==9)return undefined;
 if(!Array.from(raw.offsets).every(p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])))return undefined;
 let offsets=raw.offsets.map(([dx,dy],i)=>[Math.round(clamp(dx,Math.max(-MESH_LIMIT,-original[i][0]),Math.min(MESH_LIMIT,360-original[i][0]))),Math.round(clamp(dy,Math.max(-MESH_LIMIT,-original[i][1]),Math.min(MESH_LIMIT,480-original[i][1])))]);
 if(layer==='facial'&&s.facial==='beard')offsets=linkedOffsets(offsets);
 if(!offsets.some(p=>p[0]||p[1])||!safeMesh(original,withOffsets(original,offsets)))return undefined;
 return {style:s[layer],offsets};
}
function adjustedMesh(s,layer){
 const original=baseMesh(s,layer),fit=s[meshKey(layer)];
 return original&&fit?withOffsets(original,fit.offsets):original;
}
// Same coordinates used by the renderer, transformed into the final portrait
// for the player's overlay; never include this diagnostic geometry in the art.
export function studioDisplayMesh(raw,layer){
 const s=readStudioRecipe(raw);if(!s||!layers.includes(layer))return undefined;
 const points=adjustedMesh(s,layer);if(!points)return undefined;
 const t=makeFaceTransform(BASES.findIndex(b=>b.id===s.base),s.face);
 return points.map(p=>{const [x,y]=t.forward(p);return [s.mirror?360-x:x,y]});
}
// Move one vertex in *visible portrait* coordinates. Invert reflection/morph
// before storing offsets. A folded or nearly collapsed triangle is rejected,
// leaving the last accepted fit intact instead of corrupting the recipe.
export function moveStudioMeshPoint(raw,layer,index,point){
 const s=readStudioRecipe(raw);if(!s||!layers.includes(layer)||!Number.isInteger(index)||index<0||index>8||!Array.isArray(point)||point.length!==2||!Number.isFinite(point[0])||!Number.isFinite(point[1]))return s;
 const original=baseMesh(s,layer);if(!original)return s;
 const t=makeFaceTransform(BASES.findIndex(b=>b.id===s.base),s.face);
 const [x,y]=t.inverse([s.mirror?360-point[0]:point[0],point[1]]);
 const offsets=(s[meshKey(layer)]?.offsets??original.map(()=>[0,0])).map(p=>[...p]);
 const [ox,oy]=original[index];
 if(layer==='facial'&&s.facial==='beard'){
  // Level rows are resized vertically together. The center column moves
  // the entire beard left/right; side columns adjust width without shifting
  // the mustache opening. Never allow a corner to rotate individual patches.
  const row=Math.floor(index/3),col=index%3;
  const nextX=Math.round(clamp(x-ox,-MESH_LIMIT,MESH_LIMIT));
  const nextY=Math.round(clamp(y-oy,-MESH_LIMIT,MESH_LIMIT));
  const dx=nextX-offsets[index][0];
  if(col===1){
   const lo=Math.max(...offsets.map((p,i)=>Math.max(-MESH_LIMIT,-original[i][0])-p[0]));
   const hi=Math.min(...offsets.map((p,i)=>Math.min(MESH_LIMIT,360-original[i][0])-p[0]));
   const d=clamp(dx,lo,hi);for(const p of offsets)p[0]+=d;
  }else for(let i=col;i<9;i+=3)offsets[i][0]=Math.round(clamp(nextX,Math.max(-MESH_LIMIT,-original[i][0]),Math.min(MESH_LIMIT,360-original[i][0])));
  for(let i=row*3;i<row*3+3;i++)offsets[i][1]=Math.round(clamp(nextY,Math.max(-MESH_LIMIT,-original[i][1]),Math.min(MESH_LIMIT,480-original[i][1])));
 }else offsets[index]=[Math.round(clamp(x-ox,Math.max(-MESH_LIMIT,-ox),Math.min(MESH_LIMIT,360-ox))),Math.round(clamp(y-oy,Math.max(-MESH_LIMIT,-oy),Math.min(MESH_LIMIT,480-oy)))];
 if(!safeMesh(original,withOffsets(original,offsets)))return s;
 const key=meshKey(layer);
 if(offsets.some(p=>p[0]||p[1]))s[key]={style:s[layer],offsets};else delete s[key];
 return s;
}
/** Reject unknown bases/versions; clamp numeric fields and ignore arbitrary paths/fields. */
export function readStudioRecipe(raw){
 if(!record(raw)||raw.version!==1||!SITTERS.some(b=>b.id===raw.base))return undefined;
 const result=defaultStudioRecipe(raw.base);
 for(const key of Object.keys(OPTIONS))if(OPTIONS[key].some(([id])=>id===raw[key]))result[key]=raw[key];
 if(SITTERS.find(b=>b.id===raw.base)?.gender==='female')result.facial='none';
 result.face=normalizeFace(record(raw.face)?raw.face:{});
 result.eyeFit=normalizeFit(record(raw.eyeFit)?raw.eyeFit:{});
 result.ornamentFit=normalizeFit(record(raw.ornamentFit)?raw.ornamentFit:{});
 result.mirror=raw.mirror===true;
 for(const layer of layers){const fit=normalizeMesh(result,layer,raw[meshKey(layer)]);if(fit)result[meshKey(layer)]=fit;}
 return result;
}
// Stable independent art-only RNG. No gameplay random stream is consumed.
// NPC callers can use their identity and campaign seed once the pool expands.
export function randomStudioRecipe(base,seed,identity=''){
 const recipe=defaultStudioRecipe(base);
 let n=2166136261;
 for(const c of String(seed)+'\0'+identity){n=Math.imul(n^c.charCodeAt(0),16777619)>>>0}
 const random=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
 const gender=SITTERS.find(s=>s.id===base).gender;
 const pick=key=>{const options=key==='hair'?studioHairOptions(gender):OPTIONS[key];return options[Math.floor(random()*options.length)][0]};
 for(const key of ['hair','facial','hairColor','skin','eyes','cloth','backdrop'])recipe[key]=pick(key);
 recipe.facialColor=recipe.hairColor;
 recipe.eyewear=random()<.3?pick('eyewear'):'none';
 recipe.ornament=random()<.3?pick('ornament'):'none';
 for(const key of Object.keys(FACE_FIELDS))recipe.face[key]=Math.round((random()*1.2-.6)*20)/20;
 return readStudioRecipe(recipe);
}
// Only the images needed for the current recipe are requested. All asset IDs
// are validated before lookup; no user URL or external source can enter here.
export function studioAssetIds(recipe){
 const s=readStudioRecipe(recipe);if(!s)return [];
 return [...new Set([s.base,s.hair==='none'?null:s.hair,s.facial==='none'?null:s.facial,
  s.backdrop==='original'?null:'bg-'+s.backdrop,s.eyewear==='none'?null:'acc-'+s.eyewear,s.ornament==='none'?null:'acc-'+s.ornament].filter(Boolean))];
}
// The same drawing order as approved PE4C: pigments, groomed layers, face
// warp, backdrop, rigid frames/ear contact, ornament, mirror. Inject canvas
// creation so production and headless tests use exactly the same compositor.
export function renderStudioPortrait(raw,images,makeCanvas){
 const s=readStudioRecipe(raw);if(!s)throw Error('Unsupported portrait recipe');
 const i=BASES.findIndex(b=>b.id===s.base),w=360,h=480;
 for(const id of studioAssetIds(s))if(!images[id])throw Error('Missing portrait asset: '+id);
 const composed=makeCanvas(w,h),cc=composed.getContext('2d',{willReadFrequently:true});
 cc.drawImage(images[s.base],0,0,w,h);
 const cutout=s.backdrop!=='original';
 if(s.skin!=='original'||s.eyes!=='original'||s.cloth!=='original'||cutout){
  const pixels=cc.getImageData(0,0,w,h);
  if(s.skin!=='original'||s.eyes!=='original')pixels.data.set(pigmentPixels(pixels.data,i,s.skin,s.eyes));
  if(s.cloth!=='original'||cutout)pixels.data.set(applyFinishPixels(pixels.data,masksFor(i,makeCanvas),s.cloth,cutout));
  cc.putImageData(pixels,0,0);
 }
 let hairMask=null;
 for(const kind of layers){
  const layer=s[kind],color=s[kind==='hair'?'hairColor':'facialColor'];
  if(layer==='none')continue;
  const im=groomImage(images[layer],color,makeCanvas,STYLES[layer].kind==='hair'?.25:.65);
  const mesh=adjustedMesh(s,kind);if(!mesh)continue;
  const work=makeCanvas(w,h);drawGroomingWarp(work.getContext('2d'),im,sourceMesh(layer,im.width,im.height),mesh,layer,FACE_CALIBRATION[i].nose[1]);cc.drawImage(work,0,0);
  if(STYLES[layer].kind==='hair'&&EYEWEAR[s.eyewear].hinges)hairMask=work;
 }
 const t=makeFaceTransform(i,s.face);
 if(t.active){
  const map=buildWarpMap(t),pixels=cc.getImageData(0,0,w,h);pixels.data.set(warpPixels(pixels.data,map));cc.putImageData(pixels,0,0);
  if(hairMask){const hc=hairMask.getContext('2d'),hp=hc.getImageData(0,0,w,h);hp.data.set(warpPixels(hp.data,map));hc.putImageData(hp,0,0)}
 }
 const out=makeCanvas(w,h),ctx=out.getContext('2d');
 if(s.mirror){ctx.translate(w,0);ctx.scale(-1,1)}
 if(cutout)ctx.drawImage(images['bg-'+s.backdrop],0,0,w,h);
 ctx.drawImage(composed,0,0);
 if(s.eyewear!=='none'){
  const im=images['acc-'+s.eyewear];drawAccessory(ctx,im,eyewearPose(i,s.eyewear,t,im.width,im.height,s.eyeFit),{hairMask,makeCanvas});
 }
 if(s.ornament!=='none'){
  const im=images['acc-'+s.ornament];drawAccessory(ctx,im,ornamentPose(i,s.ornament,im.width,im.height,s.ornamentFit));
 }
 return out;
}
