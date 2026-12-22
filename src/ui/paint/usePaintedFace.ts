import { useEffect, useState } from 'react';
import { isNeutralFace, type PaintedPortrait } from '../../sim/rail/portraitDesign';
import { FACE_CALIBRATION } from './faceCalibration';
import { editFacePixels } from './facePixels';
import { drawGrooming, groomingRect } from './groomingPixels';

const FULL_BEARDS = new Set(['03','08','10','14','16','20','21','29','33']);
const cache = new Map<string,string>();
function loadImage(src:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=src;});
}
export function usePaintedFace(src?:string, design?:PaintedPortrait, hairSrc?:string, beardSrc?:string):string|undefined {
  const face=design && design.version>=3?design.face:undefined;
  const groom=design?.version===4?design.grooming:undefined;
  const edited=!!(face&&!isNeutralFace(face));
  const key=src && (edited||hairSrc||beardSrc)?JSON.stringify([design?.sitter,face,groom]):undefined;
  const [result,setResult]=useState<{key:string,src:string}>();
  useEffect(()=>{
    if(!key||!src||typeof document==='undefined')return;
    const cached=cache.get(key);
    if(cached){setResult({key,src:cached});return;}
    let canceled=false;
    Promise.all([loadImage(src),hairSrc?loadImage(hairSrc):undefined,beardSrc?loadImage(beardSrc):undefined]).then(([image,hair,beard])=>{
      if(canceled)return;
      const lm=FACE_CALIBRATION[Number(design?.sitter)-1];
      if(!lm)return;
      const canvas=document.createElement('canvas');
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      if(!context)return;
      context.drawImage(image,0,0);
      if(face&&edited){
        const data=context.getImageData(0,0,canvas.width,canvas.height);
        data.data.set(editFacePixels(data.data,canvas.width,canvas.height,lm,face,FULL_BEARDS.has(design?.sitter ?? '')));
        context.putImageData(data,0,0);
      }
      if(groom&&hair){const rect=groomingRect(groom.hair,lm);if(rect)drawGrooming(context,hair,rect,groom.hairColor);}
      if(groom&&beard){const rect=groomingRect(groom.beard,lm);if(rect)drawGrooming(context,beard,rect,groom.beardColor);}
      const url=canvas.toDataURL('image/png');
      cache.set(key,url);
      if(cache.size>64){const first=cache.keys().next().value;if(first)cache.delete(first);}
      if(!canceled)setResult({key,src:url});
    }).catch(()=>{/* Leave original painting as fallback if browser cannot composite. */});
    return()=>{canceled=true;};
  },[key,src,hairSrc,beardSrc]); // key contains complete cosmetic descriptor
  return key?(cache.get(key)??(result?.key===key?result.src:src)):src;
}
