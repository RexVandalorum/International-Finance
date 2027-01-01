import {drawGroomingWarp,validMesh,TRIANGLES} from './mesh.mjs';
import {BASES,STYLES,sourceMesh,targetMesh,HAIR_STYLES,FACIAL_STYLES} from './calibration.mjs';
import {PALETTE,groomImage} from './grooming.mjs';
import {FACE_CALIBRATION,FACE_FIELDS,DEFAULT_FACE,SKIN_TONES,EYE_COLORS,makeFaceTransform,buildWarpMap,warpPixels,pigmentPixels} from './face.mjs';
import {CLOTH_TONES,BACKDROPS,EYEWEAR,ORNAMENTS,FINISH_ASSETS,EMPTY_FIT,defaultFinish,normalizeFit,masksFor,applyFinishPixels,eyewearPose,ornamentPose,drawAccessory} from './finish.mjs';
const $=id=>document.getElementById(id);
const canvas=$('portrait'),ctx=canvas.getContext('2d');
const images={}, state={base:0,hair:'parted',facial:'mustache',hairColor:'original',facialColor:'original',mirror:false,face:{...DEFAULT_FACE},skin:'original',eyes:'original',...defaultFinish()};
const overrides=new Map(),colored=new Map();
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function tinted(id,color){const k=id+':'+color;if(!colored.has(k))colored.set(k,groomImage(images[id],color,makeCanvas,STYLES[id].kind==='hair'?.25:.65));return colored.get(k)}
let dragging=null,ready=false;
function url(id){return ASSETS[id]??('assets/'+id+'.webp')}
const ASSETS={}; // Standalone release embeds the exact same WebPs here.
const load=id=>new Promise((resolve,reject)=>{ const im=new Image(); im.onload=()=>{images[id]=im;resolve()};im.onerror=()=>reject(Error('Cannot load '+id));im.src=url(id);});
function points(layer){
 const style=state[layer]; if(style==='none')return null;
 const base=BASES[state.base];
 return overrides.get(base.id+':'+style)??targetMesh(base,style);
}
function setPoints(layer,p){overrides.set(BASES[state.base].id+':'+state[layer],p)}
function available(layer,style){return style==='none'||!!targetMesh(BASES[state.base],style)}
let cachedFaceKey='',faceTransform,warpMap,pigmentKey='',pigmentCanvas;
function transform(){
 const k=JSON.stringify([state.base,state.face]);
 if(k!==cachedFaceKey){cachedFaceKey=k;faceTransform=makeFaceTransform(state.base,state.face);warpMap=buildWarpMap(faceTransform)}
 return faceTransform;
}
const finishMasks=new Map();
function baseImage(){
 const im=images[BASES[state.base].id],cutout=state.backdrop!=='original';
 if(state.skin==='original'&&state.eyes==='original'&&state.cloth==='original'&&!cutout)return im;
 const k=JSON.stringify([state.base,state.skin,state.eyes,state.cloth,cutout]);if(k===pigmentKey)return pigmentCanvas;
 pigmentKey=k;pigmentCanvas=makeCanvas(360,480);const pctx=pigmentCanvas.getContext('2d',{willReadFrequently:true});
 pctx.drawImage(im,0,0);const pixels=pctx.getImageData(0,0,360,480);
 if(state.skin!=='original'||state.eyes!=='original')pixels.data.set(pigmentPixels(pixels.data,state.base,state.skin,state.eyes));
 if(state.cloth!=='original'||cutout){
  if(!finishMasks.has(state.base))finishMasks.set(state.base,masksFor(state.base,makeCanvas));
  pixels.data.set(applyFinishPixels(pixels.data,finishMasks.get(state.base),state.cloth,cutout));
 }
 pctx.putImageData(pixels,0,0);return pigmentCanvas;
}
function accessoryPoses(t=transform()){
 const specs={};
 if(state.eyewear!=='none'){const im=images['acc-'+state.eyewear];specs.eyewear={im,pose:eyewearPose(state.base,state.eyewear,t,im.width,im.height,state.eyeFit)}}
 if(state.ornament!=='none'){const im=images['acc-'+state.ornament];specs.ornament={im,pose:ornamentPose(state.base,state.ornament,im.width,im.height,state.ornamentFit)}}
 return specs;
}
const composed=makeCanvas(360,480),cc=composed.getContext('2d',{willReadFrequently:true});
function displayPoints(layer){const p=points(layer);return p?.map(x=>transform().forward(x))}
function draw(){
 if(!ready)return;
 const t=transform();let hairMask=null;cc.clearRect(0,0,360,480);cc.drawImage(baseImage(),0,0,360,480);
 for(const layer of ['hair','facial']){
  const s=state[layer],p=points(layer);if(!p||!available(layer,s))continue;
  const im=tinted(s,state[layer+'Color']); const work=makeCanvas(360,480);
  drawGroomingWarp(work.getContext('2d'),im,sourceMesh(s,im.width,im.height),p,s,FACE_CALIBRATION[state.base].nose[1]);cc.drawImage(work,0,0);
  if(layer==='hair'&&EYEWEAR[state.eyewear].hinges)hairMask=work;
 }
 if(t.active){const pixels=cc.getImageData(0,0,360,480);pixels.data.set(warpPixels(pixels.data,warpMap));cc.putImageData(pixels,0,0);if(hairMask){const h=hairMask.getContext('2d'),hp=h.getImageData(0,0,360,480);hp.data.set(warpPixels(hp.data,warpMap));h.putImageData(hp,0,0)}}
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,360,480);ctx.save();if(state.mirror){ctx.translate(360,0);ctx.scale(-1,1)}if(state.backdrop!=='original')ctx.drawImage(images['bg-'+state.backdrop],0,0,360,480);ctx.drawImage(composed,0,0);
 for(const {im,pose} of Object.values(accessoryPoses(t)))drawAccessory(ctx,im,pose,{hairMask,makeCanvas});
 if($('debug').checked){
  const p=displayPoints($('active').value);
  if(p){ctx.strokeStyle='#e7c66c';ctx.lineWidth=1.3;ctx.fillStyle='#e7c66c';
   for(const t of TRIANGLES){ctx.beginPath();t.forEach((n,i)=>i?ctx.lineTo(...p[n]):ctx.moveTo(...p[n]));ctx.closePath();ctx.stroke()}
   p.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,4.2,0,Math.PI*2);ctx.fill()});
  }
 }
 ctx.restore();
 canvas.classList.toggle('debug',$('debug').checked);
}
function update(){
 for(const id of ['cloth','backdrop','eyewear','ornament'])$(id).value=state[id];
 $('cloth-swatch').style.background=CLOTH_TONES[state.cloth].swatch;updateFitControls();
 const woman=state.base===3;
 for(const [id,opts] of [['skin',SKIN_TONES],['eyes',EYE_COLORS]]){$(id).value=state[id];$(id+'-swatch').style.background=opts[state[id]].swatch}
 for(const [k,v] of Object.entries(state.face)){$('face-'+k).value=Math.round(v*100);$('value-'+k).textContent=Math.round(v*100);}
 if(woman)state.facial='none';
 $('hairColor').disabled=state.hair==='none';$('facialColor').disabled=state.facial==='none';$('match').disabled=state.hair==='none'||state.facial==='none';
 for(const layer of ['hair','facial']){$(layer+'Color').value=state[layer+'Color'];$(layer+'-swatch').style.background=PALETTE[state[layer+'Color']].swatch;}
 $('facial').disabled=woman;$('hair').value=state.hair;$('facial').value=state.facial;$('mirror').checked=state.mirror;
 document.querySelectorAll('#bases button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.base)));
 $('status').textContent=BASES[state.base].label+' · '+(state.hair==='none'?'Bald / shaved':STYLES[state.hair].label)+' · '+(state.facial==='none'?'Clean-shaven':STYLES[state.facial].label);
 draw();
}
function selectBase(i){state.base=i;Object.assign(state,defaultFinish());state.face={...DEFAULT_FACE};state.skin='original';state.eyes='original';state.hair=i===3?'bun':i===2?'silver':'parted';state.facial=i===3?'none':i===2?'beard':'mustache';state.hairColor=i===2?'grey':'original';state.facialColor=i===2?'grey':'original';update()}
function addOptions(id,items){for(const [value,label] of items){const option=new Option(label,value);$(id).add(option)}}
addOptions('hair',HAIR_STYLES.map(id=>[id,id==='none'?'Bald / shaved':STYLES[id].label]));
addOptions('facial',FACIAL_STYLES.map(id=>[id,id==='none'?'Clean-shaven':STYLES[id].label]));
for(const layer of ['hair','facial'])addOptions(layer+'Color',Object.entries(PALETTE).map(([id,c])=>[id,c.label]));
for(const [id,opts] of [['skin',SKIN_TONES],['eyes',EYE_COLORS]]){addOptions(id,Object.entries(opts).map(([k,c])=>[k,c.label]));$(id).onchange=e=>{state[id]=e.target.value;update()}}
for(const [id,opts] of [['cloth',CLOTH_TONES],['backdrop',BACKDROPS],['eyewear',EYEWEAR],['ornament',ORNAMENTS]]){
 addOptions(id,Object.entries(opts).map(([k,c])=>[k,typeof c==='string'?c:c.label]));
 $(id).onchange=e=>{state[id]=e.target.value;if(id==='eyewear')state.eyeFit={...EMPTY_FIT};if(id==='ornament')state.ornamentFit={...EMPTY_FIT};update()};
}
function fitKey(){return $('fit-target').value==='eyewear'?'eyeFit':'ornamentFit'}
function updateFitControls(){
 const key=fitKey(),f=state[key],available=state[$('fit-target').value]!=='none';
 for(const id of ['x','y','scale']){$('fit-'+id).value=f[id];$('fit-value-'+id).textContent=f[id]+(id==='scale'?'%':'');$('fit-'+id).disabled=!available}
 $('resetFitAccessory').disabled=!available;
}
$('fit-target').onchange=updateFitControls;
for(const id of ['x','y','scale'])$('fit-'+id).oninput=e=>{const key=fitKey();state[key]=normalizeFit({...state[key],[id]:Number(e.target.value)});updateFitControls();draw()};
$('resetFitAccessory').onclick=()=>{state[fitKey()]={...EMPTY_FIT};update()};
$('resetFinish').onclick=()=>{Object.assign(state,defaultFinish());update()};
$('randomFinish').onclick=()=>{
 const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
 state.cloth=pick(Object.keys(CLOTH_TONES));state.backdrop=pick(Object.keys(BACKDROPS));state.eyewear=pick(['none','none',...Object.keys(EYEWEAR)]);state.ornament=pick(['none','none',...Object.keys(ORNAMENTS)]);state.eyeFit={...EMPTY_FIT};state.ornamentFit={...EMPTY_FIT};update();
};
for(const [key,label] of Object.entries(FACE_FIELDS)){
 const el=document.createElement('label'),head=document.createElement('span'),name=document.createElement('span'),out=document.createElement('output'),input=document.createElement('input');
 head.className='face-control-head';name.textContent=label;out.id='value-'+key;out.textContent='0';head.append(name,out);
 input.id='face-'+key;input.type='range';input.min=-100;input.max=100;input.step=5;input.value=0;input.setAttribute('aria-label',label);
 input.oninput=()=>{state.face[key]=Number(input.value)/100;out.textContent=input.value;draw()};el.append(head,input);$('face-fields').append(el);
}
$('resetFace').onclick=()=>{state.face={...DEFAULT_FACE};state.skin='original';state.eyes='original';update()};
function randomFace(){for(const k of Object.keys(FACE_FIELDS))state.face[k]=Math.round((Math.random()*1.2-.6)*20)/20;const pick=xs=>xs[Math.floor(Math.random()*xs.length)];state.skin=pick(Object.keys(SKIN_TONES));state.eyes=pick(Object.keys(EYE_COLORS))}
$('randomFace').onclick=()=>{randomFace();update()};
BASES.forEach((base,i)=>{const b=document.createElement('button'),im=new Image();im.src=url(base.id);im.alt='';b.type='button';b.append(im,base.label);b.onclick=()=>selectBase(i);$('bases').append(b)});
$('hair').onchange=e=>{state.hair=e.target.value;update()};
$('facial').onchange=e=>{state.facial=e.target.value;update()};
for(const layer of ['hair','facial'])$(layer+'Color').onchange=e=>{state[layer+'Color']=e.target.value;update()};
$('match').onclick=()=>{state.facialColor=state.hairColor;update()};
$('mirror').onchange=e=>{state.mirror=e.target.checked;update()};
$('debug').onchange=draw;$('active').onchange=draw;
$('random').onclick=()=>{const pick=xs=>xs[Math.floor(Math.random()*xs.length)];state.hair=pick(HAIR_STYLES);state.facial=state.base===3?'none':pick(FACIAL_STYLES);state.hairColor=pick(Object.keys(PALETTE).filter(x=>x!=='original'));state.facialColor=Math.random()<.7?state.hairColor:pick(Object.keys(PALETTE));randomFace();update()};
$('reset').onclick=()=>{for(const layer of ['hair','facial'])overrides.delete(BASES[state.base].id+':'+state[layer]);update()};
function pos(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-canvas.clientLeft)*360/canvas.clientWidth,y=(e.clientY-r.top-canvas.clientTop)*480/canvas.clientHeight;return transform().inverse([state.mirror?360-x:x,y])}
canvas.onpointerdown=e=>{if(!$('debug').checked)return;const layer=$('active').value,p=points(layer);if(!p)return;const q=pos(e);let best=-1,d=13;p.forEach((v,i)=>{const n=Math.hypot(v[0]-q[0],v[1]-q[1]);if(n<d){best=i;d=n}});if(best!==-1){dragging={layer,index:best};canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(!dragging)return;const {layer,index}=dragging,p=points(layer).map(x=>[...x]),v=pos(e);p[index]=[Math.round(Math.min(360,Math.max(0,v[0]))),Math.round(Math.min(480,Math.max(0,v[1])))];if(validMesh(p)){setPoints(layer,p);draw()}};
canvas.onpointerup=canvas.onpointercancel=()=>{dragging=null};
$('copy').onclick=async()=>{const v=JSON.stringify({base:BASES[state.base].id,hair:state.hair,facial:state.facial,hairColor:state.hairColor,facialColor:state.facialColor,face:state.face,skin:state.skin,eyes:state.eyes,cloth:state.cloth,backdrop:state.backdrop,eyewear:state.eyewear,ornament:state.ornament,eyeFit:state.eyeFit,ornamentFit:state.ornamentFit,hairMesh:points('hair'),facialMesh:points('facial')},null,2);try{await navigator.clipboard.writeText(v);$('status').textContent='Calibration copied'}catch{window.prompt('Copy calibration',v)}};
$('save').onclick=()=>{const old=$('debug').checked;$('debug').checked=false;draw();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='iron-barons-pe4.png';a.click();$('debug').checked=old;draw()};
window.pe4={state,selectBase,update,points,displayPoints,accessoryPoses};
Promise.all([...BASES.map(b=>b.id),...Object.keys(STYLES),...FINISH_ASSETS].map(load)).then(()=>{ready=true;update();document.documentElement.dataset.ready='true'}).catch(e=>{$('status').textContent=e.message});
