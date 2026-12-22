import { isNeutralFace, type PaintedFace, type SkinTone } from '../../sim/rail/portraitDesign';
import type { FaceLandmarks } from './faceCalibration';

// Midtone reference colors, intentionally muted to match the painted palette.
const TONES: Record<Exclude<SkinTone,'original'>, readonly [number,number,number]> = {
  porcelain:[218,182,159], fair:[200,157,133], light:[183,142,112],
  medium:[163,120,90], olive:[149,123,83], tan:[139,96,65], brown:[114,76,51], deep:[82,53,40],
};
const clamp = (n:number, lo=0, hi=1) => Math.min(hi,Math.max(lo,n));
const falloff = (x:number,y:number,cx:number,cy:number,rx:number,ry:number) => {
  const d = 1-((x-cx)/rx)**2-((y-cy)/ry)**2;
  return d > 0 ? d*d : 0;
};
const median = (xs:number[]) => xs.sort((a,b)=>a-b)[Math.floor(xs.length/2)] ?? 128;

export function editFacePixels(source: Uint8ClampedArray, width:number, height:number, lm:FaceLandmarks, f:PaintedFace): Uint8ClampedArray {
  if (isNeutralFace(f)) return source;
  const [cx,ey,span,ny,my,chin,top,fw] = lm;
  const output = new Uint8ClampedArray(source);
  const scaleX=width/300, scaleY=height/388;
  const ref: number[][] = [[],[],[]];
  // Sample forehead and upper cheeks, staying away from the eyes, lips and beard.
  for (const [px,py] of [[cx,ey-23],[cx-span*.65,ey+24],[cx+span*.65,ey+24]] as const) {
    for(let dy=-4;dy<=4;dy+=2) for(let dx=-4;dx<=4;dx+=2) {
      const i=(Math.round((py+dy)*scaleY)*width+Math.round((px+dx)*scaleX))*4;
      if(source[i+3]!>200 && source[i]!>source[i+2]!+9) for(let c=0;c<3;c++) ref[c]!.push(source[i+c]!);
    }
  }
  const rgb=ref.map(median); const target=f.skin==='original'?undefined:TONES[f.skin];
  const shift=target?.map((v,c)=>clamp(v-rgb[c]!, -95,95)*.86);
  const refLum=rgb[0]!*.3+rgb[1]!*.6+rgb[2]!*.1;
  for(let iy=Math.max(0,Math.floor((top-24)*scaleY));iy<Math.min(height,Math.ceil((chin+24)*scaleY));iy++){
    for(let ix=Math.max(0,Math.floor((cx-fw-30)*scaleX));ix<Math.min(width,Math.ceil((cx+fw+30)*scaleX));ix++){
      const x=ix/scaleX,y=iy/scaleY;
      let dx=0,dy=0;
      const shape=(cy:number,rx:number,ry:number,n:number) => (x-cx)*n*.055*falloff(x,y,cx,cy,rx,ry);
      dx+=shape((ey+my)/2,fw+30,75,f.faceWidth);
      dx+=shape(chin-27,fw+20,52,f.jawWidth);
      for(const side of [-1,1]){
        const ex=cx+side*span, weight=falloff(x,y,ex,ey,30,24);
        dx+=(x-ex)*f.eyeSize*.14*weight+side*f.eyeSpacing*3*weight;
        dy+=(y-ey)*f.eyeSize*.14*weight;
      }
      const nw=falloff(x,y,cx,ny-7,36,39);
      dx+=(x-cx)*f.noseWidth*.14*nw;
      dy+=f.noseLength*4*falloff(x,y,cx,ny,27,32);
      dx+=(x-cx)*f.mouthWidth*.14*falloff(x,y,cx,my,48,24);
      const sx=clamp(ix-dx*scaleX,0,width-1), sy=clamp(iy-dy*scaleY,0,height-1);
      const x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(width-1,x0+1),y1=Math.min(height-1,y0+1);
      const a=sx-x0,b=sy-y0,i=(iy*width+ix)*4;
      if(dx||dy) for(let c=0;c<4;c++){
        output[i+c]=(source[(y0*width+x0)*4+c]!*(1-a)+source[(y0*width+x1)*4+c]!*a)*(1-b)+(source[(y1*width+x0)*4+c]!*(1-a)+source[(y1*width+x1)*4+c]!*a)*b;
      }
      if(shift && output[i+3]!>0){
        const r=output[i]!,g=output[i+1]!,b0=output[i+2]!;
        const lum=r*.3+g*.6+b0*.1;
        const cy=(top+chin)/2, ry=(chin-top)/2+9;
        const region=clamp((1-((sx/scaleX-cx)/(fw+5))**2-((sy/scaleY-cy)/ry)**2)*3);
        const chroma=clamp((r-b0-7)/16)*clamp((r-g+3)/9);
        const brightness=clamp((lum-refLum*.49)/(Math.max(15,refLum*.24)));
        const strength=region*chroma*brightness;
        for(let c=0;c<3;c++) output[i+c]=output[i+c]!+shift[c]!*strength;
      }
    }
  }
  return output;
}
