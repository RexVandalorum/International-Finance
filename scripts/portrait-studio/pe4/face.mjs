import {EXPANDED_SITTERS} from './expanded-sitters.mjs';
// PE3: calibrated frontal facial editing. Geometry and pigment are separate;
// all decisions refer to the original unmirrored 360x480 artwork.
export const FACE_FIELDS={
 faceWidth:'Face width',jawWidth:'Jaw width',chinLength:'Chin length',cheekbones:'Cheekbones',
 eyeSize:'Eye size',eyeSpacing:'Eye spacing',browHeight:'Brow height',
 noseWidth:'Nose width',noseLength:'Nose length',mouthWidth:'Mouth width',lipFullness:'Lip fullness',
};
export const DEFAULT_FACE=Object.freeze(Object.fromEntries(Object.keys(FACE_FIELDS).map(k=>[k,0])));
export const SKIN_TONES={
 original:{label:'Natural complexion',swatch:'#b58a6b',d:[0,0,0]},
 lighter:{label:'Light warm',swatch:'#c6a383',d:[10,9,8]},
 warm:{label:'Warm',swatch:'#b98767',d:[5,0,-3]},
 olive:{label:'Olive',swatch:'#a18a6b',d:[-4,2,-4]},
 deeper:{label:'Deeper warm',swatch:'#967557',d:[-11,-12,-13]},
};
export const EYE_COLORS={
 original:{label:'Natural eye color',swatch:'#665747',d:null},
 brown:{label:'Brown',swatch:'#71543b',d:[13,2,-12]},
 amber:{label:'Amber',swatch:'#a27e47',d:[21,7,-16]},
 green:{label:'Green',swatch:'#68775e',d:[-6,14,-3]},
 blue:{label:'Blue',swatch:'#6a8190',d:[-13,5,20]},
 grey:{label:'Grey',swatch:'#858889',d:[-5,1,5]},
};
export const FACE_CALIBRATION=[
 {cx:181,eye:[[146,153],[221,152]],brow:[[146,135],[220,134]],nose:[184,195],mouth:[185,223],chin:[185,266],cheeks:[[133,194],[232,193]],jaw:[[130,244],[240,243]],
 skin:[[180,46],[209,50],[235,66],[253,88],[260,120],[263,157],[271,158],[277,172],[274,193],[266,211],[257,218],[252,241],[245,261],[242,276],[232,284],[215,297],[204,316],[180,330],[159,310],[147,294],[118,279],[117,263],[111,242],[105,220],[95,216],[87,199],[84,177],[87,161],[98,161],[99,121],[108,91],[128,67],[150,52]]},
 {cx:181,eye:[[146,150],[215,149]],brow:[[146,133],[215,132]],nose:[182,190],mouth:[182,221],chin:[181,272],cheeks:[[132,196],[232,196]],jaw:[[125,247],[241,247]],
 skin:[[180,47],[211,52],[235,66],[252,88],[260,117],[262,150],[272,150],[277,165],[273,183],[263,205],[258,214],[256,241],[249,264],[246,280],[232,290],[210,307],[177,315],[154,304],[122,288],[113,277],[110,260],[105,235],[102,215],[91,209],[85,190],[83,170],[86,153],[97,154],[99,116],[109,87],[130,65],[155,51]]},
 {cx:179,eye:[[143,148],[217,147]],brow:[[143,130],[217,129]],nose:[179,190],mouth:[178,226],chin:[177,274],cheeks:[[126,198],[236,196]],jaw:[[132,251],[231,249]],
 skin:[[179,43],[209,49],[237,68],[252,93],[259,121],[262,154],[270,154],[276,167],[273,184],[266,206],[258,217],[245,247],[241,266],[239,280],[224,292],[202,314],[187,327],[169,329],[152,310],[139,297],[121,283],[121,271],[111,247],[102,219],[91,211],[86,192],[85,170],[88,155],[99,157],[100,116],[110,86],[133,62],[154,49]]},
 {cx:180,eye:[[143,150],[218,150]],brow:[[142,131],[217,131]],nose:[181,188],mouth:[181,220],chin:[181,271],cheeks:[[133,190],[231,190]],jaw:[[137,246],[232,246]],
 skin:[[180,47],[210,51],[236,66],[254,90],[261,122],[263,155],[272,155],[277,170],[273,190],[266,206],[258,213],[253,238],[245,258],[239,273],[234,287],[223,296],[203,303],[181,309],[158,301],[135,295],[121,284],[123,270],[116,251],[109,230],[103,214],[93,209],[88,191],[85,169],[89,156],[99,157],[101,117],[109,88],[132,64],[155,51]]}
];
FACE_CALIBRATION.push(...EXPANDED_SITTERS.map(s=>s.face));
const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
export function normalizeFace(input={}){
 return Object.fromEntries(Object.keys(FACE_FIELDS).map(k=>[k,Number.isFinite(input[k])?limit(input[k],-1,1):0]));
}
export function activeFace(f){return Object.values(f).some(n=>n!==0)}
// Compact quadratic falloff. Bounded displacements act in local face regions;
// no global stretch, no movement of clothes/border/background outside the
// measured support. Use the same transform for the composite and its anchors.
function influence(x,y,cx,cy,rx,ry){
 const r=((x-cx)/rx)**2+((y-cy)/ry)**2;return r>=1?0:(1-r)**2;
}
export function makeFaceTransform(baseIndex,raw={}){
 const b=FACE_CALIBRATION[baseIndex],f=normalizeFace(raw);
 const entries=[];
 function add(n,cx,cy,rx,ry,dx,dy,sx=0,sy=0){
  if(n!==0)entries.push([cx,cy,rx,ry,n*dx*.72,n*dy*.72,n*sx*.72,n*sy*.72]);
 }
 add(f.faceWidth,b.cx,175,141,136,0,0,.229,0);
 for(let j=0;j<2;j++){
  const side=j?1:-1,[x,y]=b.jaw[j];add(f.jawWidth,x,y,51,51,side*7,0);
  const [a,z]=b.cheeks[j];add(f.cheekbones,a,z,48,47,side*5,-2);
  const [ex,ey]=b.eye[j];add(f.eyeSize,ex,ey,30,25,0,0,.36,.43);
  add(f.eyeSpacing,ex,ey,38,32,side*4.5,0);
  const [bx,by]=b.brow[j];add(f.browHeight,bx,by,37,21,0,-4.5);
 }
 add(f.chinLength,...b.chin,51,39,0,6.5);
 add(f.noseWidth,...b.nose,36,36,0,0,.47,0);
 add(f.noseLength,b.nose[0],b.nose[1]-5,30,47,0,4.8,0,.14);
 add(f.mouthWidth,...b.mouth,51,29,0,0,.39,0);
 add(f.lipFullness,...b.mouth,40,15,0,0,0,.6);
 function displacement(x,y){
  let dx=0,dy=0;
  for(const [cx,cy,rx,ry,tx,ty,sx,sy] of entries){
   const w=influence(x,y,cx,cy,rx,ry);if(w){dx+=w*(tx+(x-cx)*sx);dy+=w*(ty+(y-cy)*sy)}
  }
  return [dx,dy];
 }
 function forward(p){const [dx,dy]=displacement(p[0],p[1]);return [p[0]+dx,p[1]+dy]}
 function inverse(p){
  let x=p[0],y=p[1];
  for(let i=0;i<36;i++){const [dx,dy]=displacement(x,y),nx=p[0]-dx,ny=p[1]-dy;const e=Math.abs(nx-x)+Math.abs(ny-y);x=nx;y=ny;if(e<.002)break}
  return [x,y];
 }
 return {active:entries.length>0,forward,inverse};
}
// A dense inverse grid avoids a jagged triangular boundary and makes slider
// previews responsive. Bilinear sample original brushwork, including grooming.
export function buildWarpMap(transform,w=360,h=480,step=3){
 if(!transform.active)return null;
 const cols=Math.ceil((w-1)/step)+1,rows=Math.ceil((h-1)/step)+1,grid=new Float32Array(cols*rows*2);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const p=transform.inverse([x*step,y*step]);const i=(y*cols+x)*2;grid[i]=p[0];grid[i+1]=p[1];
 }
 return {w,h,step,cols,rows,grid};
}
export function warpPixels(data,map){
 if(!map)return new Uint8ClampedArray(data);
 const {w,h,step,cols,grid}=map,out=new Uint8ClampedArray(data);
 for(let y=0;y<h;y++){
  const iy=Math.floor(y/step),fy=y/step-iy;
  for(let x=0;x<w;x++){
   const ix=Math.floor(x/step),fx=x/step-ix,g=(iy*cols+ix)*2;
   const g1=g+2,g2=g+2*cols,g3=g2+2;
   function at(c){return ((grid[g+c]*(1-fx)+grid[g1+c]*fx)*(1-fy)+(grid[g2+c]*(1-fx)+grid[g3+c]*fx)*fy)}
   // At exact last grid vertex, use its exact coordinates (no neighbor read).
   let u,v;if(ix===cols-1||iy===map.rows-1){const i=(iy*cols+ix)*2;u=grid[i];v=grid[i+1]}else{u=at(0);v=at(1)}
   if(Math.abs(u-x)+Math.abs(v-y)<.015)continue;
   u=limit(u,0,w-1);v=limit(v,0,h-1);
   const a=Math.floor(u),b=Math.floor(v),du=u-a,dv=v-b;
   const p=(b*w+a)*4,p1=(b*w+Math.min(a+1,w-1))*4,p2=(Math.min(b+1,h-1)*w+a)*4,p3=(Math.min(b+1,h-1)*w+Math.min(a+1,w-1))*4,k=(y*w+x)*4;
   for(let c=0;c<4;c++)out[k+c]=Math.round((data[p+c]*(1-du)+data[p1+c]*du)*(1-dv)+(data[p2+c]*(1-du)+data[p3+c]*du)*dv);
  }
 }
 return out;
}
function smooth(t){t=limit(t,0,1);return t*t*(3-2*t)}
function polygonWeight(x,y,poly){
 let inside=false,best=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1];
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  const t=limit(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
  best=Math.min(best,(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2);
 }
 return inside?smooth(Math.sqrt(best)/6):0;
}
function oval(x,y,cx,cy,rx,ry){return smooth(1-((x-cx)/rx)**2-((y-cy)/ry)**2)}
export function pigmentPixels(data,baseIndex,skin='original',eyes='original',w=360,h=480){
 const out=new Uint8ClampedArray(data),b=FACE_CALIBRATION[baseIndex],s=SKIN_TONES[skin],e=EYE_COLORS[eyes];
 if(!b||!s||!e)throw Error('Invalid facial pigment');
 if(skin==='original'&&eyes==='original')return out;
 for(let y=40;y<Math.min(333,h);y++)for(let x=75;x<Math.min(283,w);x++){
  const i=(y*w+x)*4;let mask=skin==='original'?0:polygonWeight(x,y,b.skin);let eye=0;
  for(const [ex,ey] of b.eye){
   // Preserve whites/lashes and dark pupil; avoid tinting eyebrows.
   mask*=1-oval(x,y,ex,ey,20,9);
   eye=Math.max(eye,oval(x,y,ex,ey,8,6));
  }
  for(const [bx,by] of b.brow)mask*=1-.86*oval(x,y,bx,by,22,8);
  mask*=1-.85*oval(x,y,...b.mouth,25,8);
  const l=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
  const shade=.65+.35*smooth((l-35)/120);
  const em=e.d?eye*smooth((l-24)/28)*(1-smooth((l-108)/55)):0;
  for(let c=0;c<3;c++)out[i+c]=Math.round(limit(data[i+c]+s.d[c]*mask*shade+(e.d?.[c]||0)*em,0,255));
 }
 return out;
}
