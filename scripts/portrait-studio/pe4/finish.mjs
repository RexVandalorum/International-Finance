import {EXPANDED_SITTERS} from './expanded-sitters.mjs';
// PE4: fixed reference-space sitter silhouettes, garment masks and rigid accessories.
// Every calibration belongs to the original 360x480 fictional painting.
import {FACE_CALIBRATION} from './face.mjs';
export const CLOTH_TONES={
 original:{label:'Painted garment shade',swatch:'#38312e',d:[0,0,0]},
 charcoal:{label:'Charcoal',swatch:'#343938',d:[-5,2,5]},
 navy:{label:'Midnight navy',swatch:'#303b4b',d:[-3,9,23]},
 tobacco:{label:'Tobacco brown',swatch:'#514033',d:[21,11,1]},
 olive:{label:'Dark olive',swatch:'#3b4432',d:[8,16,0]},
 burgundy:{label:'Oxblood',swatch:'#4d3037',d:[24,1,8]},
};
export const BACKDROPS={original:'Warm painted studio',office:'Industrial office',drapery:'Olive drapery',slate:'Slate studio',library:'Private library'};
export const EYEWEAR={
 none:{label:'None'},
 gold:{label:'Gold wire spectacles',left:[.258,.46],right:[.748,.46],hinges:[[.067,.45],[.934,.45]],frontClip:{y:.49,left:.081,right:.919},metal:['#70512a','#ad8952','#d9bd83']},
 steel:{label:'Steel wire spectacles',left:[.246,.46],right:[.749,.46],hinges:[[.049,.445],[.943,.445]],frontClip:{y:.49,left:.073,right:.928},metal:['#38332e','#73716b','#aaa49b']},
 pince:{label:'Gold oval pince-nez',left:[.219,.56],right:[.765,.56]},
 monocle:{label:'Gold monocle',single:[.424,.504],eye:1,diameter:.84},
 tortoise:{label:'Oval tortoiseshell spectacles',left:[.236,.485],right:[.763,.490],hinges:[[.029,.465],[.969,.465]],metal:['#38251b','#71503b','#a28059']},
};
// The visible arm ends at the INNER upper ear ridge (nearest the face).
// A second landmark locates the portion behind the ear: that part must
// remain concealed, not painted over the helix. Both follow the face warp.
export const EAR_ANCHORS=[[[100,162],[261,161]],[[99,157],[262,155]],[[100,158],[262,158]],[[101,161],[263,159]]];
export const EAR_BEHIND=[[[91,164],[270,163]],[[91,157],[270,157]],[[93,159],[269,158]],[[94,161],[269,160]]];
EAR_ANCHORS.push(...EXPANDED_SITTERS.map(s=>s.ear));
EAR_BEHIND.push(...EXPANDED_SITTERS.map(s=>s.behind));
export const ORNAMENTS={
 none:{label:'None'},
 rosette:{label:'Burgundy lapel rosette',height:25,pivot:[.5,.5]},
 stickpin:{label:'Ruby stickpin',height:38,pivot:[.5,.19]},
 cameo:{label:'Cameo brooch',height:28,pivot:[.5,.5]},
 'pearl-pin':{label:'Pearl stickpin',height:38,pivot:[.496,.194],anchor:'pin'},
 carnation:{label:'White carnation boutonniere',height:35,pivot:[.55,.48],anchor:'lapel'},
 'watch-chain':{label:'Gold Albert watch chain',width:110,pivot:[.491,.279],anchor:'watch'},
 'navy-ribbon':{label:'Navy silk lapel ribbon',height:31,pivot:[.512,.406],anchor:'lapel'},
};
export const FINISH_ASSETS=[
 ...Object.keys(BACKDROPS).filter(id=>id!=='original').map(id=>'bg-'+id),
 ...[EYEWEAR,ORNAMENTS].flatMap(group=>Object.keys(group).filter(id=>id!=='none').map(id=>'acc-'+id)),
];
export const EMPTY_FIT=Object.freeze({x:0,y:0,scale:100});
export function defaultFinish(){return {cloth:'original',backdrop:'original',eyewear:'none',ornament:'none',eyeFit:{...EMPTY_FIT},ornamentFit:{...EMPTY_FIT}}}
const bound=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
export function normalizeFit(fit={}){return {x:bound(fit.x,-12,12,0),y:bound(fit.y,-12,12,0),scale:bound(fit.scale,85,115,100)}}
// Actual painted silhouette, not a generic oval. Cubic curve runs clockwise
// from the left shoulder up to scalp, around the ears and right shoulder.
export const FINISH_CALIBRATION=[
 {outline:[
  ['M',0,373],['C',40,351,84,320,113,275],['L',117,267],['C',110,249,105,224,102,214],
  ['C',83,217,79,186,85,166],['C',87,157,92,158,100,162],['C',96,144,99,113,105,95],
  ['C',118,66,146,46,178,46],['C',216,44,246,63,256,93],['C',264,113,263,140,262,160],
  ['C',268,152,276,158,276,173],['C',278,191,269,214,259,214],['C',253,225,248,245,244,267],
  ['C',267,312,315,345,360,363],['L',360,480],['L',0,480]],
  cloth:[[[0,265],[112,267],[113,290],[119,315],[135,354],[149,404],[158,480],[0,480]],[[247,267],[360,266],[360,480],[262,480],[250,419],[247,358],[252,318],[250,290]]],
  lapel:[284,382],pin:[185,361],cameo:[281,385]},
 {outline:[
  ['M',0,347],['C',47,319,85,288,108,266],['C',108,246,104,224,101,208],
  ['C',84,211,80,182,83,163],['C',85,151,92,151,99,158],['C',97,142,97,116,103,96],
  ['C',115,65,144,46,179,46],['C',211,45,246,62,255,92],['C',262,113,262,138,262,157],
  ['C',268,150,274,154,277,164],['C',279,185,267,209,259,209],['C',260,233,256,251,260,266],
  ['C',285,290,325,326,360,340],['L',360,480],['L',0,480]],
  cloth:[[[0,260],[107,264],[110,295],[123,337],[139,391],[173,480],[0,480]],[[260,263],[360,262],[360,480],[190,480],[225,404],[246,346],[255,308]]],
  lapel:[282,377],pin:[278,379],cameo:[281,379]},
 {outline:[
  ['M',0,361],['C',42,337,85,315,113,270],['C',112,251,107,231,103,209],
  ['C',89,213,82,188,85,165],['C',87,153,95,152,101,158],['C',98,144,98,111,104,92],
  ['C',119,60,146,43,179,43],['C',213,42,245,61,254,91],['C',262,112,262,136,259,158],
  ['C',268,152,274,157,276,170],['C',279,192,268,209,258,210],['C',248,227,241,248,239,267],
  ['C',264,298,314,339,360,358],['L',360,480],['L',0,480]],
  cloth:[[[0,265],[113,268],[114,294],[122,319],[139,355],[152,413],[161,480],[0,480]],[[246,266],[360,265],[360,480],[257,480],[249,422],[249,358],[248,314]]],
  lapel:[279,381],pin:[187,357],cameo:[278,381]},
 {outline:[
  ['M',0,350],['C',21,345,36,349,52,339],['C',79,323,103,302,115,284],
  ['C',114,262,107,237,104,211],['C',89,215,83,190,87,167],['C',89,155,96,155,101,161],
  ['C',99,145,99,115,106,94],['C',118,67,146,47,180,47],['C',213,47,244,65,256,94],
  ['C',264,115,263,145,261,159],['C',270,152,275,158,276,171],['C',279,193,268,213,259,213],
  ['C',251,225,243,245,239,267],['C',244,274,248,280,249,284],['C',253,301,278,322,308,337],['C',327,349,343,346,360,350],
  ['L',360,480],['L',0,480]],
  cloth:[[[0,285],[113,285],[132,306],[157,322],[182,326],[206,317],[228,303],[246,282],[360,285],[360,480],[0,480]]],
  lapel:[253,374],pin:[252,377],cameo:[182,337]},
];
FINISH_CALIBRATION.push(...EXPANDED_SITTERS.map(s=>s.finish));
function trace(ctx,outline){ctx.beginPath();for(const [op,...args] of outline){if(op==='M')ctx.moveTo(...args);else if(op==='L')ctx.lineTo(...args);else ctx.bezierCurveTo(...args)}ctx.closePath()}
function polygon(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath()}
// Canvas rasterization yields anti-aliased boundaries. Small edge-only
// feather keeps foreground and garment transitions painterly.
function alphaMask(canvas,makeCanvas,blur){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d'),src=ctx.getImageData(0,0,w,h).data,mask=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const index=y*w+x,alpha=src[index*4+3]/255;if(!blur){mask[index]=alpha;continue}
  let sum=0,count=0;for(let dy=-blur;dy<=blur;dy++)for(let dx=-blur;dx<=blur;dx++){
   const j=Math.max(0,Math.min(h-1,y+dy))*w+Math.max(0,Math.min(w-1,x+dx));const weight=(blur+1-Math.abs(dx))*(blur+1-Math.abs(dy));sum+=src[j*4+3]/255*weight;count+=weight;
  }mask[index]=sum/count;
 }return mask;
}
export function masksFor(baseIndex,makeCanvas){
 const cal=FINISH_CALIBRATION[baseIndex];if(!cal)throw Error('Invalid sitter');
 const foreground=makeCanvas(360,480),f=foreground.getContext('2d');f.fillStyle='white';trace(f,cal.outline);f.fill();
 const garment=makeCanvas(360,480),g=garment.getContext('2d');g.fillStyle='white';cal.cloth.forEach(poly=>{polygon(g,poly);g.fill()});
 const subject=alphaMask(foreground,makeCanvas,1),cloth=alphaMask(garment,makeCanvas,3);
 for(let i=0;i<cloth.length;i++)cloth[i]*=subject[i];
 return {subject,cloth};
}
// The source painting stays untouched. Add muted color to existing cloth
// luminance, never recolor skin/shirt or erase brushwork. Cutout only when
// a replacement backdrop is selected.
export function applyFinishPixels(data,masks,tone='original',cutout=false){
 if(!CLOTH_TONES[tone])throw Error('Invalid cloth tone');
 const out=new Uint8ClampedArray(data),d=CLOTH_TONES[tone].d;
 for(let i=0,j=0;i<out.length;i+=4,j++){
  if(tone!=='original'&&masks.cloth[j]>0){
   const l=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2],shade=.35+.65*Math.min(1,l/65),w=masks.cloth[j]*shade;
   for(let c=0;c<3;c++)out[i+c]=data[i+c]+d[c]*w;
  }
  if(cutout)out[i+3]=Math.round(data[i+3]*masks.subject[j]);
 }
 return out;
}
// Similarity transform, never warp the metal frames themselves. Centers
// of the two empty lenses map to transformed eye centers by default.
export function eyewearPose(baseIndex,style,transform,imageWidth,imageHeight,fit={}){
 const info=EYEWEAR[style];if(!info?.left&&!info?.single)return null;
 const manual=normalizeFit(fit),eyes=FACE_CALIBRATION[baseIndex].eye.map(([x,y])=>transform.forward([x,y+3]));
 if(info.single){
  // One lens fits the sitter's eye, not a fictitious second lens. Maintain
  // a rigid painted ring, and scale relative to the warped inter-eye span.
  const a=eyes[info.eye],span=Math.hypot(eyes[1][0]-eyes[0][0],eyes[1][1]-eyes[0][1]);
  return {x:a[0]+manual.x,y:a[1]+manual.y,angle:0,scale:(span*.49)/(info.diameter*imageWidth)*manual.scale/100,px:info.single[0]*imageWidth,py:info.single[1]*imageHeight};
 }
 const [a,b]=eyes,s=info.left.map((v,i)=>v*(i?imageHeight:imageWidth)),t=info.right.map((v,i)=>v*(i?imageHeight:imageWidth));
 const srcAngle=Math.atan2(t[1]-s[1],t[0]-s[0]),dstAngle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 const scale=Math.hypot(b[0]-a[0],b[1]-a[1])/Math.hypot(t[0]-s[0],t[1]-s[1])*manual.scale/100;
 const pose={x:(a[0]+b[0])/2+manual.x,y:(a[1]+b[1])/2+manual.y,angle:dstAngle-srcAngle,scale,px:(s[0]+t[0])/2,py:(s[1]+t[1])/2};
 // The fronts remain rigid, while the temples run independently from their
 // actual hinges to calibrated ear roots. Pince-nez is intentionally armless.
 if(info.hinges){
  pose.frontClip=info.frontClip;pose.metal=info.metal;
  pose.temples=info.hinges.map((h,j)=>{
   const from=mapAccessoryPoint(pose,[h[0]*imageWidth,h[1]*imageHeight]),to=transform.forward(EAR_ANCHORS[baseIndex][j]),hiddenTo=transform.forward(EAR_BEHIND[baseIndex][j]);
   const dx=to[0]-from[0],dy=to[1]-from[1];
   // Slight curve at the back of the temple, not a downward hook over the cheek.
   return {from,to,hiddenTo,side:j,c1:[from[0]+dx*.35,from[1]+dy*.28-.4],c2:[from[0]+dx*.83,to[1]-.5]};
  });
 }
 return pose;
}
export function ornamentPose(baseIndex,style,imageWidth,imageHeight,fit={}){
 const info=ORNAMENTS[style];if(!info?.pivot)return null;
 const manual=normalizeFit(fit),cal=FINISH_CALIBRATION[baseIndex],key=info.anchor??(style==='stickpin'?'pin':style==='cameo'?'cameo':'lapel'),anchor=cal[key]??(key==='watch'?[180,425]:cal.lapel);
 return {x:anchor[0]+manual.x,y:anchor[1]+manual.y,angle:0,scale:(info.width?info.width/imageWidth:info.height/imageHeight)*manual.scale/100,px:info.pivot[0]*imageWidth,py:info.pivot[1]*imageHeight};
}
export function mapAccessoryPoint(pose,[x,y]){
 const u=(x-pose.px)*pose.scale,v=(y-pose.py)*pose.scale,c=Math.cos(pose.angle),s=Math.sin(pose.angle);return [pose.x+u*c-v*s,pose.y+u*s+v*c];
}
function drawTemples(ctx,pose){
 const [dark,mid,light]=pose.metal;
 // The small wire arms are painterly shaded in the same metal tones as the
 // original front. Taper/darken at the ear where the end turns out of sight.
 ctx.save();ctx.lineCap='butt';ctx.lineJoin='round';
 const stroke=(arm,dy,width,color)=>{
  ctx.beginPath();ctx.moveTo(arm.from[0],arm.from[1]+dy);
  ctx.bezierCurveTo(arm.c1[0],arm.c1[1]+dy,arm.c2[0],arm.c2[1]+dy,arm.to[0],arm.to[1]+dy);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 };
 for(const arm of pose.temples){
  const length=Math.hypot(arm.to[0]-arm.from[0],arm.to[1]-arm.from[1]);
  if(length<.25)continue;
  if(arm.side===0?arm.from[0]<=arm.to[0]:arm.from[0]>=arm.to[0])continue;
  ctx.save();ctx.beginPath();
  // Clip at the inner edge of the upper ear, before the visible helix.
  // Do not let line width, highlights or shadow extend across that ridge.
  if(arm.side===0)ctx.rect(arm.to[0],0,360-arm.to[0],480);else ctx.rect(0,0,arm.to[0],480);
  ctx.clip();
  const w=bound(pose.scale*5.3,1.5,2.6,2);
  // The far end is subdued to read as going away from the camera.
  const gradient=ctx.createLinearGradient(...arm.from,...arm.to);
  gradient.addColorStop(0,mid);gradient.addColorStop(.48,mid);gradient.addColorStop(1,dark);
  const highlight=ctx.createLinearGradient(...arm.from,...arm.to);
  highlight.addColorStop(0,light);highlight.addColorStop(.64,mid);highlight.addColorStop(1,dark);
  stroke(arm,.35,w+.5,'rgba(35,24,18,.40)');stroke(arm,0,w,dark);stroke(arm,-.12,w*.64,gradient);
  stroke(arm,-.35,w*.25,highlight);ctx.restore();
 }
 ctx.restore();
}
export function drawAccessory(ctx,image,pose,{hairMask,makeCanvas}={}){
 if(!pose)return;
 if(pose.temples?.length){
  // Render only the flexible arm layer behind visible hair. The front still
  // sits over the face; the arm can legitimately disappear beneath a lock.
  if(hairMask&&makeCanvas){
   const arms=makeCanvas(360,480),a=arms.getContext('2d');drawTemples(a,pose);
   a.globalCompositeOperation='destination-out';a.drawImage(hairMask,0,0);a.globalCompositeOperation='source-over';
   ctx.drawImage(arms,0,0);
  }else drawTemples(ctx,pose);
 }
 ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.angle);ctx.scale(pose.scale,pose.scale);
 if(pose.frontClip){
  // Discard the source art's old, too-short downward arms only. Preserve
  // both lenses, the bridge and painted hinge hardware in the rigid front.
  const {y,left,right}=pose.frontClip,w=image.width,h=image.height;
  ctx.beginPath();ctx.moveTo(-pose.px,-pose.py);ctx.lineTo(w-pose.px,-pose.py);
  ctx.lineTo(w-pose.px,y*h-pose.py);ctx.lineTo(right*w-pose.px,y*h-pose.py);
  ctx.lineTo(right*w-pose.px,h-pose.py);ctx.lineTo(left*w-pose.px,h-pose.py);
  ctx.lineTo(left*w-pose.px,y*h-pose.py);ctx.lineTo(-pose.px,y*h-pose.py);ctx.closePath();ctx.clip();
 }
 ctx.drawImage(image,-pose.px,-pose.py);ctx.restore();
}
