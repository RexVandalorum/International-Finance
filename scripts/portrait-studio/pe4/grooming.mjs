// Texture-preserving recoloring. A robust luminance range measured only on
// opaque hair (never the background or face) maps to natural shadow/highlight
// pigments. Alpha is handled separately so a tint cannot affect the sitter.
export const PALETTE={
 original:{label:'Painted natural shade',swatch:'#776254'},
 black:{label:'Black',swatch:'#312d2a',shades:[[16,15,14],[38,34,31],[79,72,66]]},
 'dark-brown':{label:'Dark brown',swatch:'#503b2c',shades:[[23,17,14],[59,44,34],[108,89,72]]},
 brown:{label:'Brown',swatch:'#775238',shades:[[31,23,18],[84,63,48],[140,112,86]]},
 auburn:{label:'Auburn',swatch:'#8e5035',shades:[[37,23,19],[98,56,40],[152,99,70]]},
 blond:{label:'Blond',swatch:'#a98a56',shades:[[58,46,31],[124,101,69],[187,165,123]]},
 grey:{label:'Grey',swatch:'#91908a',shades:[[39,36,33],[101,99,93],[171,167,155]]},
 white:{label:'White',swatch:'#d0c9b8',shades:[[74,68,59],[149,146,137],[218,214,201]]},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
function percentile(hist,total,p){
 let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=total*p)return i}return 255;
}
export function tintPixels(data,width,height,color,{feather=0}={}){
 const src=new Uint8ClampedArray(data),out=new Uint8ClampedArray(data),entry=PALETTE[color];
 if(!entry)throw new Error('Unknown grooming color');
 if(src.length!==width*height*4)throw new Error('Invalid pixels');
 let total=0;const hist=new Uint32Array(256);
 for(let i=0;i<src.length;i+=4)if(src[i+3]>180){hist[Math.round(lum(src[i],src[i+1],src[i+2]))]++;total++}
 const lo=total?percentile(hist,total,.03):0, hi=total?percentile(hist,total,.97):255;
 const mid=total?clamp(percentile(hist,total,.5),lo+1,Math.max(lo+1,hi-1)):127;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,a=src[i+3];
  if(a===0)continue;
  if(entry.shades){
   const l=lum(src[i],src[i+1],src[i+2]),low=l<=mid;
   const t=low?clamp((l-lo)/Math.max(1,mid-lo),0,1):clamp((l-mid)/Math.max(1,hi-mid),0,1);
   const p=entry.shades[low?0:1],q=entry.shades[low?1:2];
   for(let c=0;c<3;c++)out[i+c]=Math.round(p[c]+(q[c]-p[c])*t);
  }
  // Suppress only wispy near-transparent halos; pixels inside fully opaque
  // brushwork keep their alpha. A small edge-only blend softens beard contours.
  if(feather){
   const n=(xx,yy)=>src[(clamp(yy,0,height-1)*width+clamp(xx,0,width-1))*4+3];
   const mean=(n(x-1,y)+n(x+1,y)+n(x,y-1)+n(x,y+1)+n(x-2,y)+n(x+2,y)+n(x,y-2)+n(x,y+2))/8;
   out[i+3]=Math.round(clamp((a<12?0:a)-Math.max(0,a-mean)*feather,0,a));
  }
 }
 return out;
}
export function groomImage(img,color,makeCanvas,feather=0){
 const c=makeCanvas(img.width,img.height),ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,img.width,img.height);
 pixels.data.set(tintPixels(pixels.data,img.width,img.height,color,{feather}));ctx.putImageData(pixels,0,0);return c;
}
