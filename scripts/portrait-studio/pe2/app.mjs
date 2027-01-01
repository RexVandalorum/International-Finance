import {drawWarp,validMesh,TRIANGLES} from './mesh.mjs';
import {BASES,STYLES,sourceMesh,targetMesh,HAIR_STYLES,FACIAL_STYLES} from './calibration.mjs';
import {PALETTE,groomImage} from './grooming.mjs';
const $=id=>document.getElementById(id);
const canvas=$('portrait'),ctx=canvas.getContext('2d');
const images={}, state={base:0,hair:'parted',facial:'mustache',hairColor:'original',facialColor:'original',mirror:false};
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
function draw(){
 if(!ready)return;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,360,480);ctx.save();
 if(state.mirror){ctx.translate(360,0);ctx.scale(-1,1)}
 ctx.drawImage(images[BASES[state.base].id],0,0,360,480);
 for(const layer of ['hair','facial']){
  const s=state[layer],p=points(layer);if(!p||!available(layer,s))continue;
  const im=tinted(s,state[layer+'Color']); const work=makeCanvas(360,480);
  drawWarp(work.getContext('2d'),im,sourceMesh(s,im.width,im.height),p);ctx.drawImage(work,0,0);
 }
 if($('debug').checked){
  const p=points($('active').value);
  if(p){ctx.strokeStyle='#e7c66c';ctx.lineWidth=1.3;ctx.fillStyle='#e7c66c';
   for(const t of TRIANGLES){ctx.beginPath();t.forEach((n,i)=>i?ctx.lineTo(...p[n]):ctx.moveTo(...p[n]));ctx.closePath();ctx.stroke()}
   p.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,4.2,0,Math.PI*2);ctx.fill()});
  }
 }
 ctx.restore();
 canvas.classList.toggle('debug',$('debug').checked);
}
function update(){
 const woman=state.base===3;
 if(woman)state.facial='none';
 $('hairColor').disabled=state.hair==='none';$('facialColor').disabled=state.facial==='none';$('match').disabled=state.hair==='none'||state.facial==='none';
 for(const layer of ['hair','facial']){$(layer+'Color').value=state[layer+'Color'];$(layer+'-swatch').style.background=PALETTE[state[layer+'Color']].swatch;}
 $('facial').disabled=woman;$('hair').value=state.hair;$('facial').value=state.facial;$('mirror').checked=state.mirror;
 document.querySelectorAll('#bases button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.base)));
 $('status').textContent=BASES[state.base].label+' · '+(state.hair==='none'?'Bald / shaved':STYLES[state.hair].label)+' · '+(state.facial==='none'?'Clean-shaven':STYLES[state.facial].label);
 draw();
}
function selectBase(i){state.base=i;state.hair=i===3?'bun':i===2?'silver':'parted';state.facial=i===3?'none':i===2?'beard':'mustache';state.hairColor=i===2?'grey':'original';state.facialColor=i===2?'grey':'original';update()}
function addOptions(id,items){for(const [value,label] of items){const option=new Option(label,value);$(id).add(option)}}
addOptions('hair',HAIR_STYLES.map(id=>[id,id==='none'?'Bald / shaved':STYLES[id].label]));
addOptions('facial',FACIAL_STYLES.map(id=>[id,id==='none'?'Clean-shaven':STYLES[id].label]));
for(const layer of ['hair','facial'])addOptions(layer+'Color',Object.entries(PALETTE).map(([id,c])=>[id,c.label]));
BASES.forEach((base,i)=>{const b=document.createElement('button'),im=new Image();im.src=url(base.id);im.alt='';b.type='button';b.append(im,base.label);b.onclick=()=>selectBase(i);$('bases').append(b)});
$('hair').onchange=e=>{state.hair=e.target.value;update()};
$('facial').onchange=e=>{state.facial=e.target.value;update()};
for(const layer of ['hair','facial'])$(layer+'Color').onchange=e=>{state[layer+'Color']=e.target.value;update()};
$('match').onclick=()=>{state.facialColor=state.hairColor;update()};
$('mirror').onchange=e=>{state.mirror=e.target.checked;update()};
$('debug').onchange=draw;$('active').onchange=draw;
$('random').onclick=()=>{const pick=xs=>xs[Math.floor(Math.random()*xs.length)];state.hair=pick(HAIR_STYLES);state.facial=state.base===3?'none':pick(FACIAL_STYLES);state.hairColor=pick(Object.keys(PALETTE).filter(x=>x!=='original'));state.facialColor=Math.random()<.7?state.hairColor:pick(Object.keys(PALETTE));update()};
$('reset').onclick=()=>{for(const layer of ['hair','facial'])overrides.delete(BASES[state.base].id+':'+state[layer]);update()};
function pos(e){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-canvas.clientLeft)*360/canvas.clientWidth,y=(e.clientY-r.top-canvas.clientTop)*480/canvas.clientHeight;return [state.mirror?360-x:x,y]}
canvas.onpointerdown=e=>{if(!$('debug').checked)return;const layer=$('active').value,p=points(layer);if(!p)return;const q=pos(e);let best=-1,d=13;p.forEach((v,i)=>{const n=Math.hypot(v[0]-q[0],v[1]-q[1]);if(n<d){best=i;d=n}});if(best!==-1){dragging={layer,index:best};canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(!dragging)return;const {layer,index}=dragging,p=points(layer).map(x=>[...x]),v=pos(e);p[index]=[Math.round(Math.min(360,Math.max(0,v[0]))),Math.round(Math.min(480,Math.max(0,v[1])))];if(validMesh(p)){setPoints(layer,p);draw()}};
canvas.onpointerup=canvas.onpointercancel=()=>{dragging=null};
$('copy').onclick=async()=>{const v=JSON.stringify({base:BASES[state.base].id,hair:state.hair,facial:state.facial,hairColor:state.hairColor,facialColor:state.facialColor,hairMesh:points('hair'),facialMesh:points('facial')},null,2);try{await navigator.clipboard.writeText(v);$('status').textContent='Calibration copied'}catch{window.prompt('Copy calibration',v)}};
$('save').onclick=()=>{const old=$('debug').checked;$('debug').checked=false;draw();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='iron-barons-pe2.png';a.click();$('debug').checked=old;draw()};
window.pe2={state,selectBase,update,points};
Promise.all([...BASES.map(b=>b.id),...Object.keys(STYLES)].map(load)).then(()=>{ready=true;update();document.documentElement.dataset.ready='true'}).catch(e=>{$('status').textContent=e.message});
