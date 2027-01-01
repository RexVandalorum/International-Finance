import { useEffect, useRef, useState } from 'react';
import { readStudioRecipe, renderStudioPortrait, studioAssetIds, type StudioBase } from '../../../scripts/portrait-studio/pe4/studio.mjs';

// Vite handles the same assets for web, desktop and single-file offline builds.
// URL modules are bundled; the browser decodes only the images selected by the recipe.
const urls=import.meta.glob<string>('../../../scripts/portrait-studio/pe4/assets/*.webp',{eager:true,import:'default'});
export const studioAssetImage=(id:string)=>urls[`../../../scripts/portrait-studio/pe4/assets/${id}.webp`];
export const studioBaseImage=(id:StudioBase)=>studioAssetImage(id);
const images=new Map<string,Promise<HTMLImageElement>>();
const cache=new Map<string,string>();
const makeCanvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function load(id:string):Promise<HTMLImageElement>{
 const found=images.get(id);if(found)return found;
 const url=studioAssetImage(id);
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
/** Unknown recipe or asset/render failure is non-fatal: callers retain the catalog fallback.
 * Only the editor opts into a throttled, non-flickering preview while dragging.
 */
export function useStudioImage(raw:unknown,live=false){
 const recipe=readStudioRecipe(raw),key=recipe?JSON.stringify(recipe):'';
 const [sample,setSample]=useState(key);
 const latest=useRef(key);
 const timer=useRef<number|undefined>(undefined);
 useEffect(()=>{
  latest.current=key;
  if(!live||key===sample||timer.current!==undefined)return;
  // Sample the latest drag position rather than restarting a debounce on
  // every pointer event. This lets the artwork track sustained drags.
  timer.current=window.setTimeout(()=>{timer.current=undefined;setSample(latest.current);},45);
 },[key,sample,live]);
 useEffect(()=>()=>{if(timer.current!==undefined)window.clearTimeout(timer.current);timer.current=undefined;},[]);
 const renderKey=live?sample:key;
 const [result,setResult]=useState<{key:string;base?:string;src?:string;failed:boolean}>();
 useEffect(()=>{
  if(!renderKey)return;
  let valid=true;
  const base=readStudioRecipe(JSON.parse(renderKey))?.base;
  const delay=window.setTimeout(()=>{void paint(renderKey).then(src=>{if(valid)setResult({key:renderKey,base,src,failed:false});}).catch(()=>{if(valid)setResult({key:renderKey,base,failed:true});});},live?0:70);
  return ()=>{valid=false;window.clearTimeout(delay);};
 },[renderKey,live]);
 if(!key)return {src:undefined,pending:false,failed:false};
 const current=result?.key===key;
 return {src:current?result?.src:live&&result?.base===recipe?.base?result?.src:undefined,pending:!current,failed:current&&!!result?.failed};
}
