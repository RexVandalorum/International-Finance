import {EXPANDED_SITTERS} from './expanded-sitters.mjs';
// All target anchors are reference-space pixels on the 360x480 original.
// Three rows = crown, hairline/temple, ear ends. Beard rows track sideburns,
// mouth opening and jaw rather than the scalp. Sitter-specific geometry only.
export const BASES=[
 {id:'base-0',label:'Young man',hair:[[55,10],[179,13],[305,10],[54,103],[179,96],[305,103],[70,158],[179,166],[292,158]],mouth:[[148,204],[185,199],[222,204],[142,214],[185,212],[227,214],[145,228],[185,226],[224,228]],beard:[[93,155],[181,174],[271,155],[100,225],[184,225],[264,225],[116,287],[184,305],[251,287]]},
 {id:'base-1',label:'Middle-aged man',hair:[[52,10],[179,12],[307,10],[53,103],[179,97],[307,103],[68,155],[179,165],[295,155]],mouth:[[145,201],[182,198],[219,201],[139,212],[182,209],[225,212],[142,225],[182,223],[222,225]],beard:[[91,151],[182,173],[274,151],[95,222],[182,220],[269,222],[114,283],[182,310],[252,283]]},
 {id:'base-2',label:'Elderly man',hair:[[55,10],[179,12],[305,10],[54,101],[179,95],[305,101],[70,154],[179,162],[292,154]],mouth:[[143,203],[178,199],[213,203],[138,216],[178,212],[218,216],[142,230],[178,228],[214,230]],beard:[[93,151],[179,175],[270,151],[100,225],[178,226],[262,225],[117,286],[178,307],[248,286]]},
 {id:'base-3',label:'Middle-aged woman',hair:[[51,8],[180,9],[309,8],[52,105],[180,106],[309,105],[69,159],[180,162],[296,159]]},
];
// Close-shaven hair follows the scalp, not the larger stylized hair silhouette.
// The four original bases use their own measured crown and ear-line widths.
const buzzMesh=(cx,cy,lx,ly,rx,ry)=>[[lx-5,cy-3],[cx,cy-3],[rx+5,cy-3],[lx-5,cy+(ly-cy)*.55],[cx,cy+52],[rx+5,cy+(ry-cy)*.55],[lx-4,ly-1],[cx,(ly+ry)/2],[rx+4,ry-1]];
const oldScalps=[[180,46,99,158,261,158],[180,46,98,150,262,151],[180,43,100,153,260,154],[180,42,101,151,259,151]];
BASES.forEach((b,i)=>{b.buzz=buzzMesh(...oldScalps[i])});
export const ALL_BASES=[...BASES.map((b,i)=>({...b,ancestry:'European',gender:i===3?'female':'male',age:['young','mature','senior','mature'][i]})),...EXPANDED_SITTERS.map(s=>s.base)];
export const STYLES={
 parted:{label:'Side-parted',kind:'hair',mid:.37},
 swept:{label:'Swept back',kind:'hair',mid:.36},
 silver:{label:'Silver waves',kind:'hair',mid:.37},
 bun:{label:'Pinned curls',kind:'hair',mid:.42},
 mustache:{label:'Mustache',kind:'mouth',mid:.47},
 beard:{label:'Full beard',kind:'beard',mid:120/283},
};
export function sourceMesh(style,w,h){
 const mid=STYLES[style].mid*h;
 return [[0,0],[w/2,0],[w,0],[0,mid],[w/2,mid],[w,mid],[0,h],[w/2,h],[w,h]];
}

// Separate style-specific fitting, not an interchangeable rectangle. The
// original base calibration remains unchanged, and each style has its own fit.
const shift=(points,deltas)=>points?.map(([x,y],i)=>[x+(deltas[i]?.[0]||0),y+(deltas[i]?.[1]||0)]);
const FITS={
 'coils-close':[[15,20],[0,22],[-15,20],[15,0],[0,-4],[-15,0],[8,0],[0,0],[-8,0]],
 'coils-full':[[5,7],[0,8],[-5,7],[9,0],[0,-2],[-9,0],[8,1],[0,0],[-8,1]],
 'straight-side':[[7,9],[0,10],[-7,9],[11,0],[0,-4],[-11,0],[8,0],[0,0],[-8,0]],
 'straight-center':[[6,9],[0,10],[-6,9],[9,0],[0,-4],[-9,0],[7,0],[0,0],[-7,0]],
 'coiled-updo':[[3,0],[0,0],[-3,0],[8,0],[0,2],[-8,0],[7,0],[0,0],[-7,0]],
 'braided-updo':[[3,0],[0,0],[-3,0],[8,0],[0,1],[-8,0],[7,0],[0,0],[-7,0]],
 'smooth-low-bun':[[9,15],[0,15],[-9,15],[10,0],[0,-4],[-10,0],[9,0],[0,0],[-9,0]],
 'smooth-chignon':[[3,0],[0,0],[-3,0],[8,0],[0,-1],[-8,0],[7,0],[0,0],[-7,0]],
 curls:[[10,1],[0,0],[-10,1],[13,0],[0,0],[-13,0],[10,1],[0,0],[-10,1]],
 receding:[[7,2],[0,2],[-7,2],[11,0],[0,0],[-11,0],[10,1],[0,0],[-10,1]],
 braid:[[9,0],[0,0],[-9,0],[12,0],[0,0],[-12,0],[14,0],[0,0],[-14,0]],
 parted:[[0,1],[0,0],[0,1],[9,-1],[0,0],[-9,-1],[8,3],[0,0],[-8,3]],
 swept:[[6,1],[0,0],[-6,1],[13,0],[0,0],[-13,0],[12,0],[0,0],[-12,0]],
 silver:[[0,0],[0,0],[0,0],[10,0],[0,0],[-10,0],[7,3],[0,0],[-7,3]],
 bun:[[3,0],[0,0],[-3,0],[10,0],[0,0],[-10,0],[12,0],[0,0],[-12,0]],
 // The transparent lip opening is centered at source y=120, not 47% of
 // the cropped art. Anchor that row to the actual lip line and keep the
 // sides full at the jaw instead of narrowing them toward the chin.
 beard:[[3,0],[0,3],[-3,0],[0,0],[0,0],[0,0],[-6,-2],[0,-2],[6,-2]],
};
Object.assign(STYLES,{
 'buzz-stubble':{label:'Close-shaven textured buzz',kind:'hair',mid:.42,gender:'male'},
 'coils-close':{label:'Close-cropped tight coils',kind:'hair',mid:.407,gender:'male'},
 'coils-full':{label:'Full natural curls',kind:'hair',mid:.429,gender:'male'},
 'straight-side':{label:'Sleek straight side part',kind:'hair',mid:.372,gender:'male'},
 'straight-center':{label:'Straight center part',kind:'hair',mid:.385,gender:'male'},
 'coiled-updo':{label:'Natural coiled updo',kind:'hair',mid:.415,gender:'female'},
 'braided-updo':{label:'Small-braid crown updo',kind:'hair',mid:.435,gender:'female'},
 'smooth-low-bun':{label:'Sleek center-parted low bun',kind:'hair',mid:.404,gender:'female'},
 'smooth-chignon':{label:'Sleek side-parted chignon',kind:'hair',mid:.494,gender:'female'},

 curls:{label:'Short curls',kind:'hair',mid:.40},
 receding:{label:'Receding',kind:'hair',mid:.40},
 braid:{label:'Braided crown',kind:'hair',mid:.40},
 handlebar:{label:'Handlebar mustache',kind:'mouth',mid:.46},
 goatee:{label:'Pointed goatee',kind:'goatee',mid:.48},
 chops:{label:'Muttonchops',kind:'chops',mid:.48},
});
export function targetMesh(base,id){
 const style=STYLES[id];if(!style)return undefined;
 if(style.kind==='goatee'){
  if(!base.mouth)return undefined;const cx=base.mouth[4][0],y=base.mouth[7][1]+5;
  return [[cx-21,y],[cx,y-1],[cx+21,y],[cx-24,y+24],[cx,y+23],[cx+24,y+24],[cx-18,y+53],[cx,y+57],[cx+18,y+53]];
 }
 if(style.kind==='chops'){
  if(!base.beard)return undefined;const b=base.beard;
  return [[b[0][0]-3,b[0][1]],[b[1][0],b[0][1]],[b[2][0]+3,b[2][1]],[b[3][0]+2,b[3][1]-13],[b[4][0],b[4][1]-13],[b[5][0]-2,b[5][1]-13],[b[6][0]-9,b[6][1]-13],[b[7][0],b[7][1]-13],[b[8][0]+9,b[8][1]-13]];
 }
 if(id==='buzz-stubble')return base.buzz;
 const p=base[style.kind];if(!p)return undefined;
 if(id==='beard'){
  // The brushwork already has a U-shaped jaw and curved mustache. The old
  // sloped top and bottom mesh rows added that curvature a second time,
  // shearing triangles across the mouth. Keep straight columns and level
  // rows; the source image supplies the shape, its aperture follows the lip.
  const xs=[Math.min(p[0][0],p[3][0])+2,p[4][0],Math.max(p[2][0],p[5][0])-2];
  const ys=[Math.round((p[0][1]+p[2][1])/2),p[4][1],p[7][1]-2];
  return ys.flatMap(y=>xs.map(x=>[x,y]));
 }
 return shift(p,FITS[id]??[]);
}
export const HAIR_STYLES=['none','buzz-stubble','coils-close',...Object.keys(STYLES).filter(x=>STYLES[x].kind==='hair'&&x!=='buzz-stubble'&&x!=='coils-close')];
// Legacy styles retain IDs. New choices are grouped by period styling,
 // not ancestry restrictions: every face of the selected gender can use them.
export function hairStylesFor(gender){
 return HAIR_STYLES.filter(id=>id==='none'||(STYLES[id].gender??(['bun','braid'].includes(id)?'female':'male'))===gender);
}
export const FACIAL_STYLES=['none',...Object.keys(STYLES).filter(x=>STYLES[x].kind!=='hair')];
