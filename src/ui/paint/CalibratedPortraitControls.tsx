import { useState } from 'react';
import { FACE_FIELDS, OPTIONS, SITTERS, defaultStudioRecipe, randomStudioRecipe, studioHairOptions, studioColorLabel, type StudioFit, type StudioOption, type StudioRecipe, type StudioLayer, type StudioSitter, type StudioAncestry, type StudioBase } from '../../../scripts/portrait-studio/pe4/studio.mjs';
import { AGE_LABELS, type CatalogAge, type CatalogGender } from '../../sim/rail/portraitCatalog';
import { useStudioImage, studioBaseImage } from './studioImage';
import { GroomingOverlay } from './GroomingOverlay';
import './calibratedPortrait.css';

type Props={value?:StudioRecipe;onChange:(recipe:StudioRecipe)=>void;age:CatalogAge;years:number;gender:CatalogGender;onGender:(gender:CatalogGender)=>void;name:string;choices:StudioSitter[];ancestry:StudioAncestry|'';onAncestry:(a:StudioAncestry|'')=>void;onBase:(id:StudioBase)=>void;onCatalog:()=>void};
export function CalibratedPortraitControls({value,onChange,age,years,gender,onGender,name,choices,ancestry,onAncestry,onBase,onCatalog}:Props){
 const preview=useStudioImage(value,true);
 const [showMesh,setShowMesh]=useState(false);
 const [meshLayer,setMeshLayer]=useState<StudioLayer>('hair');
 const [fitTarget,setFitTarget]=useState<'eyeFit'|'ornamentFit'>('eyeFit');
 const update=(change:Partial<StudioRecipe>)=>{if(value)onChange({...value,...change});};
 const select=(key:StudioOption,label:string,disabled=false)=><label><span>{label}</span><select aria-label={label} value={value?.[key]??''} disabled={disabled} onChange={e=>{
  if(key==='eyewear')update({eyewear:e.target.value,eyeFit:{x:0,y:0,scale:100}});
  else if(key==='ornament')update({ornament:e.target.value,ornamentFit:{x:0,y:0,scale:100}});
  else if(key==='hair')update({hair:e.target.value,hairMesh:undefined});
  else if(key==='facial')update({facial:e.target.value,facialMesh:undefined});
  else update({[key]:e.target.value});
 }}>{(key==='hair'?studioHairOptions(gender,value?.hair):OPTIONS[key]).map(([id,text])=><option key={id} value={id}>{key==='hairColor'||key==='facialColor'?studioColorLabel(key,id,key==='hairColor'?value?.hair:value?.facial):text}</option>)}</select></label>;
 const activeLayer=value?.[meshLayer]!=='none'?meshLayer:meshLayer==='hair'?'facial':'hair';
 const hasMesh=!!value&&(value.hair!=='none'||value.facial!=='none');
 const meshOpen=showMesh&&hasMesh;
 const fit=value?.[fitTarget];
 const available=!!value&&(fitTarget==='eyeFit'?value.eyewear!=='none':value.ornament!=='none');
 return <section className="calibrated-studio" aria-label="Custom portrait studio">
  <div className="catalog-filters catalog-main">
   <div className="catalog-age"><span>Portrait age</span><output aria-label="Portrait age">{AGE_LABELS[age]} ({years} years)</output></div>
   <label><span>Gender</span><select aria-label="Gender" value={gender} onChange={e=>onGender(e.target.value as CatalogGender)}><option value="male">Male</option><option value="female">Female</option></select></label>
   <label><span>Ancestry</span><select aria-label="Studio ancestry" value={ancestry} onChange={e=>onAncestry(e.target.value as StudioAncestry|'')}><option value="">Any</option><option value="European">European</option><option value="African">African</option><option value="South Asian">Indian / South Asian</option><option value="East Asian">East Asian</option></select></label>
  </div>
  {choices.length>0&&<div className="calibrated-base-picker" role="group" aria-label="Base face">
   {choices.map((s,i)=><button key={s.id} type="button" aria-pressed={value?.base===s.id} aria-label={s.label+' (face '+(i+1)+')'} onClick={()=>onBase(s.id)}><img src={studioBaseImage(s.id)} alt=""/><span>{s.ancestry==='South Asian'?'Indian':s.ancestry}{choices.filter(x=>x.ancestry===s.ancestry).length>1?' '+(choices.filter(x=>x.ancestry===s.ancestry).findIndex(x=>x.id===s.id)+1):''}</span></button>)}
  </div>}
  {!value?<p role="status">No calibrated sitter for this age and gender yet. <button type="button" className="link" onClick={onCatalog}>Choose from the painted catalog</button>.</p>:<div className={`calibrated-layout${meshOpen?' mesh-open':''}`}>
   <div className="calibrated-easel">
    <div className="calibrated-frame" aria-busy={preview.pending}>
     {preview.src?<img src={preview.src} alt={name?'Portrait of '+name:'Your custom painted portrait'}/>:<span role="status">{preview.failed?'Portrait unavailable':'Painting…'}</span>}
     {meshOpen&&preview.src&&<GroomingOverlay recipe={value} layer={activeLayer} onChange={onChange}/>}
    </div>
    <p className="quiet small">{SITTERS.find(b=>b.id===value.base)?.label}</p>
    <div className="calibrated-buttons"><button type="button" className="secondary small" onClick={()=>onChange(randomStudioRecipe(value.base,Date.now(),String(Math.random())))}>Random</button><button type="button" className="secondary small" onClick={()=>onChange(defaultStudioRecipe(value.base))}>Reset</button></div>
    <div className="calibrated-buttons grooming-toggle"><button type="button" className="secondary small" aria-pressed={meshOpen} disabled={!hasMesh} onClick={()=>setShowMesh(!meshOpen)}>{meshOpen?'Done adjusting':'Adjust hair / beard'}</button></div>
    {meshOpen&&<div className="grooming-panel">
     <div className="calibrated-buttons" role="group" aria-label="Grooming layer">
      <button type="button" className="secondary small" aria-pressed={activeLayer==='hair'} disabled={value.hair==='none'} onClick={()=>setMeshLayer('hair')}>Hair</button>
      <button type="button" className="secondary small" aria-pressed={activeLayer==='facial'} disabled={value.facial==='none'} onClick={()=>setMeshLayer('facial')}>Facial hair</button>
      <button type="button" className="secondary small" onClick={()=>update(activeLayer==='hair'?{hairMesh:undefined}:{facialMesh:undefined})}>Reset alignment</button>
     </div>
     <p className="quiet small">{activeLayer==='facial'&&value.facial==='beard'?'Beard rows stay level. Drag a side to adjust width, the center to reposition, or a row to adjust height.':'Drag a gold point to fit the selected layer.'} Use arrow keys on a point (Shift for larger steps).</p>
    </div>}
    {preview.failed&&<p role="alert">Unable to draw this portrait. <button type="button" className="link" onClick={onCatalog}>Use painted catalog</button>.</p>}
   </div>
   <div className="calibrated-controls">
    <details open><summary>Hair and facial hair</summary><div className="calibrated-fields">
     {select('hair','Hairstyle')}{select('hairColor','Hair color',value.hair==='none')}
     {select('facial','Facial hair',gender==='female')}{select('facialColor','Facial hair color',value.facial==='none')}
    </div><button type="button" className="secondary small" disabled={value.hair==='none'||value.facial==='none'} onClick={()=>update({facialColor:value.hairColor})}>Match hair color</button></details>
    <details><summary>Face and complexion</summary><div className="calibrated-fields">
     {select('skin','Skin tone')}{select('eyes','Eye color')}
     {Object.entries(FACE_FIELDS).map(([key,label])=><label key={key}><span>{label} <output>{Math.round((value.face[key]??0)*100)}</output></span><input aria-label={label} type="range" min={-100} max={100} step={5} value={Math.round((value.face[key]??0)*100)} onChange={e=>update({face:{...value.face,[key]:Number(e.target.value)/100}})}/></label>)}
    </div><button type="button" className="secondary small" onClick={()=>{const d=defaultStudioRecipe(value.base);update({face:d.face,skin:d.skin,eyes:d.eyes});}}>Reset face</button></details>
    <details open><summary>Portrait finish</summary><div className="calibrated-fields">
     {select('backdrop','Backdrop')}{select('cloth','Cloth tone')}{select('eyewear','Eyewear')}{select('ornament','Ornament')}
     <label className="calibrated-mirror"><input type="checkbox" checked={value.mirror} onChange={e=>update({mirror:e.target.checked})}/> Face the other way</label>
    </div><button type="button" className="secondary small" onClick={()=>{const d=defaultStudioRecipe(value.base);update({cloth:d.cloth,backdrop:d.backdrop,eyewear:d.eyewear,ornament:d.ornament,eyeFit:d.eyeFit,ornamentFit:d.ornamentFit});}}>Reset finish</button></details>
    <details><summary>Accessory fit</summary><div className="calibrated-fields"><label><span>Adjust</span><select aria-label="Accessory to adjust" value={fitTarget} onChange={e=>setFitTarget(e.target.value as typeof fitTarget)}><option value="eyeFit">Eyewear</option><option value="ornamentFit">Ornament</option></select></label>
     {([['x','Horizontal',-12,12],['y','Vertical',-12,12],['scale','Size',85,115]] as const).map(([key,label,min,max])=><label key={key}><span>{label} <output>{fit?.[key]}{key==='scale'?'%':''}</output></span><input aria-label={label+' fit'} disabled={!available} type="range" min={min} max={max} value={fit?.[key]} onChange={e=>update({[fitTarget]:{...fit,[key]:Number(e.target.value)} as StudioFit})}/></label>)}
    </div><button type="button" className="secondary small" disabled={!available} onClick={()=>update({[fitTarget]:{x:0,y:0,scale:100}})}>Reset fit</button></details>
   </div>
  </div>}

 </section>;
}
