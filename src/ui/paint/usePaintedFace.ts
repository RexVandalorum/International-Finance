import { useEffect, useState } from 'react';
import { isNeutralFace, type PaintedPortrait } from '../../sim/rail/portraitDesign';
import { FACE_CALIBRATION } from './faceCalibration';
import { editFacePixels } from './facePixels';

const FULL_BEARDS = new Set(['03','08','10','14','16','20','21','29','33']);
const cache = new Map<string,string>();
export function usePaintedFace(src?:string, design?:PaintedPortrait):string|undefined {
  const face=design?.version===3?design.face:undefined;
  const key=src && face && !isNeutralFace(face)?JSON.stringify([design?.sitter,face]):undefined;
  const [result,setResult]=useState<{key:string,src:string}>();
  useEffect(()=>{
    if(!key||!src||!face||typeof document==='undefined')return;
    const cached=cache.get(key);
    if(cached){setResult({key,src:cached});return;}
    let canceled=false;
    const image=new Image();
    image.onload=()=>{
      if(canceled)return;
      try{
        const lm=FACE_CALIBRATION[Number(design?.sitter)-1];
        if(!lm)return;
        const canvas=document.createElement('canvas');
        canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        if(!context)return;
        context.drawImage(image,0,0);
        const data=context.getImageData(0,0,canvas.width,canvas.height);
        data.data.set(editFacePixels(data.data,canvas.width,canvas.height,lm,face,FULL_BEARDS.has(design?.sitter ?? '')));
        context.putImageData(data,0,0);
        const edited=canvas.toDataURL('image/png');
        cache.set(key,edited);
        if(cache.size>64){const first=cache.keys().next().value;if(first)cache.delete(first);}
        setResult({key,src:edited});
      }catch{/* Original painting remains available in unsupported browsers. */}
    };
    image.src=src;
    return()=>{canceled=true;image.onload=null;};
  },[key,src]); // key contains the complete cosmetic descriptor
  return key?(cache.get(key)??(result?.key===key?result.src:src)):src;
}
