import { useEffect, useState } from 'react';
import { readStudioRecipe, renderStudioPortrait, studioAssetIds } from '../../../scripts/portrait-studio/pe4/studio.mjs';

// Vite handles the same assets for web, desktop and single-file offline builds.
// URL modules are bundled; the browser decodes only the images selected by the recipe.
const urls=import.meta.glob<string>('../../../scripts/portrait-studio/pe4/assets/*.webp',{eager:true,import:'default'});
const images=new Map<string,Promise<HTMLImageElement>>();
const cache=new Map<string,string>();
const makeCanvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function load(id:string):Promise<HTMLImageElement>{
 const found=images.get(id);if(found)return found;
 const url=urls[`../../../scripts/portrait-studio/pe4/assets/${id}.webp`];
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{
  if(!url){reject(new Error('Missing studio asset'));return;}
  const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Could not load studio asset'));im.src=url;
 });
 images.set(id,promise);void promise.catch(()=>images.delete(id));return promise;
}
async function paint(key:string):Promise<string>{
 const saved=cache.get(key);if(saved){cache.delete(key);cache.set(key,saved);return saved;}
 const recipe=readStudioRecipe(JSON.parse(key));if(!recipe)throw new Error('Unknown studio recipe');
 const pairs=await Promise.all(studioAssetIds(recipe).map(async id=>[id,await load(id)] as const));
 const canvas=renderStudioPortrait(recipe,Object.fromEntries(pairs),makeCanvas);
 const src=canvas.toDataURL('image/png');
 cache.set(key,src);if(cache.size>24){const first=cache.keys().next().value;if(first!==undefined)cache.delete(first);}
 return src;
}
/** Unknown recipe or asset/render failure is non-fatal: callers retain the catalog fallback. */
export function useStudioImage(raw:unknown){
 const recipe=readStudioRecipe(raw),key=recipe?JSON.stringify(recipe):'';
 const [result,setResult]=useState<{key:string;src?:string;failed:boolean}>();
 useEffect(()=>{
  if(!key)return;
  let valid=true;
  const timer=window.setTimeout(()=>{void paint(key).then(src=>{if(valid)setResult({key,src,failed:false});}).catch(()=>{if(valid)setResult({key,failed:true});});},70);
  return ()=>{valid=false;window.clearTimeout(timer);};
 },[key]);
 if(!key)return {src:undefined,pending:false,failed:false};
 return {src:result?.key===key?result.src:undefined,pending:result?.key!==key,failed:result?.key===key&&result.failed};
}
