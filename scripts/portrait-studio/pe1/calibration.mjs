// All target anchors are reference-space pixels on the 360x480 original.
// Three rows = crown, hairline/temple, ear ends. Beard rows track sideburns,
// mouth opening and jaw rather than the scalp. Sitter-specific geometry only.
export const BASES=[
 {id:'base-0',label:'Young man',hair:[[55,10],[179,13],[305,10],[54,103],[179,96],[305,103],[70,158],[179,166],[292,158]],mouth:[[148,204],[185,199],[222,204],[142,214],[185,212],[227,214],[145,228],[185,226],[224,228]],beard:[[93,155],[181,174],[271,155],[100,225],[184,225],[264,225],[116,287],[184,305],[251,287]]},
 {id:'base-1',label:'Middle-aged man',hair:[[52,10],[179,12],[307,10],[53,103],[179,97],[307,103],[68,155],[179,165],[295,155]],mouth:[[145,201],[182,198],[219,201],[139,212],[182,209],[225,212],[142,225],[182,223],[222,225]],beard:[[91,151],[182,173],[274,151],[95,222],[182,220],[269,222],[114,283],[182,310],[252,283]]},
 {id:'base-2',label:'Elderly man',hair:[[55,10],[179,12],[305,10],[54,101],[179,95],[305,101],[70,154],[179,162],[292,154]],mouth:[[143,203],[178,199],[213,203],[138,216],[178,212],[218,216],[142,230],[178,228],[214,230]],beard:[[93,151],[179,175],[270,151],[100,225],[178,226],[262,225],[117,286],[178,307],[248,286]]},
 {id:'base-3',label:'Middle-aged woman',hair:[[51,8],[180,9],[309,8],[52,105],[180,106],[309,105],[69,159],[180,162],[296,159]]},
];
export const STYLES={
 parted:{label:'Side-parted',kind:'hair',mid:.37},
 swept:{label:'Swept back',kind:'hair',mid:.36},
 silver:{label:'Silver waves',kind:'hair',mid:.37},
 bun:{label:'Pinned curls',kind:'hair',mid:.42},
 mustache:{label:'Mustache',kind:'mouth',mid:.47},
 beard:{label:'Full beard',kind:'beard',mid:.47},
};
export function sourceMesh(style,w,h){
 const mid=STYLES[style].mid*h;
 return [[0,0],[w/2,0],[w,0],[0,mid],[w/2,mid],[w,mid],[0,h],[w/2,h],[w,h]];
}
