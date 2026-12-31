// PE5: versioned, JSON-only portrait recipe and production compositor.
// The PE4C calibration/math and raster assets remain the source of truth.
import {drawWarp} from './mesh.mjs';
import {BASES,STYLES,sourceMesh,targetMesh,HAIR_STYLES,FACIAL_STYLES} from './calibration.mjs';
import {PALETTE,groomImage} from './grooming.mjs';
import {FACE_FIELDS,DEFAULT_FACE,SKIN_TONES,EYE_COLORS,normalizeFace,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels} from './face.mjs';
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
export const SITTERS=BASES.map(b=>({id:b.id,label:b.label}));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function studioBaseFor(age,gender){
 if(gender==='female')return age==='mature'?'base-3':undefined;
 if(gender!=='male')return undefined;
 return age==='young'?'base-0':age==='mature'?'base-1':age==='senior'?'base-2':undefined;
}
export function defaultStudioRecipe(base){
 if(!SITTERS.some(b=>b.id===base))throw Error('Unknown studio sitter');
 const woman=base==='base-3',elder=base==='base-2';
 return {version:1,base,hair:woman?'bun':elder?'silver':'parted',facial:woman?'none':elder?'beard':'mustache',
  hairColor:elder?'grey':'original',facialColor:elder?'grey':'original',mirror:false,face:{...DEFAULT_FACE},skin:'original',eyes:'original',...defaultFinish()};
}
/** Reject unknown bases/versions; clamp numeric fields and ignore arbitrary paths/fields. */
export function readStudioRecipe(raw){
 if(!record(raw)||raw.version!==1||!SITTERS.some(b=>b.id===raw.base))return undefined;
 const result=defaultStudioRecipe(raw.base);
 for(const key of Object.keys(OPTIONS))if(OPTIONS[key].some(([id])=>id===raw[key]))result[key]=raw[key];
 if(raw.base==='base-3')result.facial='none';
 result.face=normalizeFace(record(raw.face)?raw.face:{});
 result.eyeFit=normalizeFit(record(raw.eyeFit)?raw.eyeFit:{});
 result.ornamentFit=normalizeFit(record(raw.ornamentFit)?raw.ornamentFit:{});
 result.mirror=raw.mirror===true;
 return result;
}
// Stable independent art-only RNG. No gameplay random stream is consumed.
// NPC callers can use their identity and campaign seed once the pool expands.
export function randomStudioRecipe(base,seed,identity=''){
 const recipe=defaultStudioRecipe(base);
 let n=2166136261;
 for(const c of String(seed)+'\0'+identity){n=Math.imul(n^c.charCodeAt(0),16777619)>>>0}
 const random=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};
 const pick=key=>OPTIONS[key][Math.floor(random()*OPTIONS[key].length)][0];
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
 const i=BASES.findIndex(b=>b.id===s.base),base=BASES[i],w=360,h=480;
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
 for(const [layer,color] of [[s.hair,s.hairColor],[s.facial,s.facialColor]]){
  if(layer==='none')continue;
  const im=groomImage(images[layer],color,makeCanvas,STYLES[layer].kind==='hair'?.25:.65);
  const mesh=targetMesh(base,layer);if(!mesh)continue;
  const work=makeCanvas(w,h);drawWarp(work.getContext('2d'),im,sourceMesh(layer,im.width,im.height),mesh);cc.drawImage(work,0,0);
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
