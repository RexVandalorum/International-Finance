import type { PaintedHairColor, PaintedHairStyle, PaintedBeardStyle } from '../../sim/rail/portraitDesign';
import type { FaceLandmarks } from './faceCalibration';

type Rect = readonly [number,number,number,number];
/** Reference-space placement, calibrated against the 300 × 388 artwork. */
export function groomingRect(style: PaintedHairStyle | PaintedBeardStyle, lm:FaceLandmarks): Rect | undefined {
  const [cx,ey,,ny,my,chin,,fw]=lm;
  const factor=fw/70;
  const scalp=(x:number,y:number,w:number,h:number):Rect=>[cx+x*factor,ey+y,w*factor,h];
  // Closest cheek is on the left in the source art. Mirror the whole portrait, not individual layers.
  switch(style){
    case 'parted': return scalp(-120,-103,188,140);
    case 'swept': return scalp(-121,-108,189,146);
    case 'curly': return scalp(-118,-99,185,128);
    case 'receding': return scalp(-96,-75,165,100);
    case 'bun': return scalp(-136,-111,194,165);
    case 'ringlets': return scalp(-136,-113,198,189);
    case 'braided': return scalp(-137,-110,195,173);
    case 'waves': return scalp(-137,-112,197,177);
    case 'trimmed-mustache': return [cx-33*factor,Math.max(ny+1,my-18),65*factor,20];
    case 'handlebar': return [cx-42*factor,Math.max(ny,my-21),82*factor,25];
    case 'goatee': return [cx-19*factor,my+6,37*factor,Math.min(44,chin-my+8)];
    case 'sideburns': return [cx-88*factor,ey+5,150*factor,80];
    case 'muttonchops': return [cx-90*factor,ey+7,151*factor,94];
    case 'boxed': return [cx-90*factor,my-55,150*factor,104];
    case 'full': return [cx-94*factor,my-63,156*factor,119];
    case 'long': return [cx-96*factor,my-59,160*factor,145];
    default:return undefined;
  }
}
const TONES:Record<PaintedHairColor,readonly [number,number,number]>={
  brown:[102,83,68], 'dark-brown':[65,49,38],black:[41,38,36],auburn:[111,63,42],
  blond:[145,116,77],grey:[130,124,115],white:[177,171,157],
};
export function recolorHair(data:Uint8ClampedArray,color:PaintedHairColor):Uint8ClampedArray {
  if(color==='brown')return data;
  const target=TONES[color]; const out=new Uint8ClampedArray(data);
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const lum=data[i]!*.3+data[i+1]!*.6+data[i+2]!*.1;
    const contrast=(lum-78)*.83;
    for(let c=0;c<3;c++)out[i+c]=target[c]!+contrast;
  }
  return out;
}
export function drawGrooming(context:CanvasRenderingContext2D,image:HTMLImageElement,rect:Rect,color:PaintedHairColor){
  const layer=document.createElement('canvas');layer.width=image.naturalWidth;layer.height=image.naturalHeight;
  const c=layer.getContext('2d',{willReadFrequently:true});if(!c)return;
  c.drawImage(image,0,0);
  if(color!=='brown'){
    const data=c.getImageData(0,0,layer.width,layer.height);
    data.data.set(recolorHair(data.data,color));
    c.putImageData(data,0,0);
  }
  const sx=context.canvas.width/300,sy=context.canvas.height/388;
  context.drawImage(layer,rect[0]*sx,rect[1]*sy,rect[2]*sx,rect[3]*sy);
}
