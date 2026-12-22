import { useState } from 'react';
import { DEFAULT_P2C_PAINTED_PORTRAIT, DEFAULT_PAINTED_FACE, SELECTABLE_SKIN_TONES, defaultGrooming, availableHairStyles, availableBeardStyles, isGroomingReady, PAINTED_HAIR_COLORS, type PaintedGrooming, type PaintedHairStyle, type PaintedBeardStyle, type PaintedHairColor, type PaintedSitter, FACE_FEATURES, type FaceFeature, type SkinTone, type PaintedFace, PAINTED_SITTERS, PAINTED_BACKDROPS, PAINTED_FABRICS, PAINTED_ORNAMENTS, filteredPaintedSitters, randomPaintedPortrait, readPaintedPortrait, type PaintedPortrait, type PortraitGender, type PortraitAge } from '../../sim/rail/portraitDesign';
import type { Portrait } from '../../sim/rail/player';
import { Likeness } from './Likeness';

const PAGE_SIZE = 12;
const GROOM_LABELS:Record<string,string>={original:'As painted',bald:'Bald / shaved',parted:'Side-parted',swept:'Swept back',curly:'Short curls',receding:'Receding hairline',bun:'Pinned bun',ringlets:'Pinned curls',braided:'Braided crown',waves:'Waved updo',none:'Clean-shaven', 'trimmed-mustache':'Trimmed mustache',handlebar:'Handlebar mustache',sideburns:'Sideburns',muttonchops:'Muttonchops',goatee:'Goatee',boxed:'Short boxed beard',full:'Full beard',long:'Long beard','dark-brown':'Dark brown',brown:'Brown',black:'Black',auburn:'Auburn',blond:'Blond',grey:'Grey',white:'White'};
const groomLabel=(id:string)=>GROOM_LABELS[id]??id;
const FACE_LABELS: Record<FaceFeature,string> = {
  faceWidth:'Face width', jawWidth:'Jaw width', eyeSize:'Eye size', eyeSpacing:'Eye spacing',
  noseWidth:'Nose width', noseLength:'Nose length', mouthWidth:'Mouth width',
};
export function PaintedPortraitControls({ value, onChange }: { value: Portrait; onChange: (value: Portrait) => void }) {
  const active = !value.photo && !value.sitter && readPaintedPortrait(value.painted);
  const design = active || DEFAULT_P2C_PAINTED_PORTRAIT;
  const [faceOpen, setFaceOpen] = useState(false);
  const [groomOpen, setGroomOpen] = useState(false);
  const [readyOnly, setReadyOnly] = useState(false);
  const [gender, setGender] = useState<PortraitGender>('any');
  const [age, setAge] = useState<PortraitAge>('any');
  const [page, setPage] = useState(() => Math.max(0, Math.floor(PAINTED_SITTERS.findIndex(s => s.id === design.sitter) / PAGE_SIZE)));
  const sitters = filteredPaintedSitters(gender, age).filter(s=>!readyOnly||isGroomingReady(s.id));
  const pages = Math.max(1, Math.ceil(sitters.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const slice = sitters.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const face = design.face ?? DEFAULT_PAINTED_FACE;
  const grooming=design.grooming ?? defaultGrooming(design.sitter);
  const appearance: PaintedPortrait = { ...DEFAULT_P2C_PAINTED_PORTRAIT, ...design, version:4, face, grooming, fabric: design.fabric ?? 'original', ornament: design.ornament ?? 'none' };
  const set = (patch: Partial<PaintedPortrait>) => onChange({ ...value, painted: { ...appearance, ...patch }, photo: undefined, sitter: undefined });
  const setFace = (patch: Partial<PaintedFace>) => set({ face: { ...face, ...patch } });
  const setGrooming=(patch:Partial<PaintedGrooming>)=>set({grooming:{...grooming,...patch}});
  const chooseSitter=(sitter:PaintedSitter)=>set({sitter,grooming:defaultGrooming(sitter)});
  const hairStyles=availableHairStyles(design.sitter), beardStyles=availableBeardStyles(design.sitter);
  const chooseGroomingBase=()=>{
    setReadyOnly(true);setAge('any');setPage(0);
    const wanted=gender==='any'?(PAINTED_SITTERS.find(s=>s.id===design.sitter)?.gender??'male'):gender;
    setGender(wanted);
    const first=filteredPaintedSitters(wanted,'any').find(s=>isGroomingReady(s.id));
    if(first)chooseSitter(first.id);
  };
  const randomFace = () => {
    const numbers = crypto.getRandomValues(new Uint32Array(FACE_FEATURES.length));
    const next = { ...face };
    FACE_FEATURES.forEach((key,i) => { next[key] = numbers[i]! % 5 - 2; });
    setFace(next);
  };
  const randomize = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    const p = randomPaintedPortrait(seed, 'studio', 'baron', {version: 4, gender, age, groomingReady:readyOnly});
    const next = JSON.stringify(p) === JSON.stringify(appearance) ? { ...p, mirror: !p.mirror } : p;
    setPage(Math.max(0, Math.floor(sitters.findIndex(s => s.id === next.sitter) / PAGE_SIZE)));
    set(next);
  };
  return <div className="painted-portrait-controls">
    <div className="painted-filters">
      <label><span>Face group</span><select aria-label="Face group" value={gender} onChange={e => {setGender(e.target.value as PortraitGender);setPage(0);}}><option value="any">All</option><option value="male">Men</option><option value="female">Women</option></select></label>
      <label><span>Apparent age</span><select aria-label="Apparent age" value={age} onChange={e => {setAge(e.target.value as PortraitAge);setPage(0);}}><option value="any">All</option><option value="young">Young adult</option><option value="mature">Middle-aged</option><option value="senior">Older adult</option></select></label>
    </div>
    <label className="painted-groom-filter"><input type="checkbox" checked={readyOnly} onChange={e=>{setReadyOnly(e.target.checked);setPage(0);}} /> Grooming-ready faces only</label>
    <div className="painted-sitter-grid"  role="radiogroup" aria-label="Painted likeness">
      {slice.map(s => <button key={s.id} type="button" role="radio" aria-checked={!!active && design.sitter === s.id} aria-label={s.label + ' (' + s.id + ')'} title={s.label}
        className={active && design.sitter === s.id ? 'selected' : ''} onClick={() => chooseSitter(s.id)}>
        <Likeness p={{ ...value, photo: undefined, sitter: undefined, painted: { ...appearance, version: 4, face: DEFAULT_PAINTED_FACE, grooming: isGroomingReady(s.id)?{...defaultGrooming(s.id),hair:'bald'}:defaultGrooming(s.id), sitter: s.id, framing: 'bust', mirror: false } }} size={52} label={s.label} mount={false} />
      </button>)}
    </div>
    {!sitters.length && <p className="small quiet">No matching faces. Change the face group or age filter.</p>}
    <div className="painted-pagination">
      <button type="button" className="secondary small" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous faces</button>
      <span className="small quiet" role="status">{sitters.length ? current * PAGE_SIZE + 1 : 0}–{Math.min(sitters.length,(current + 1) * PAGE_SIZE)} of {sitters.length}</span>
      <button type="button" className="secondary small" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next faces</button>
    </div>
    <details className="painted-face-editor" onToggle={e=>setFaceOpen(e.currentTarget.open)}>
      <summary>Fine-tune face</summary>
      <div className="painted-face-fields">
        {faceOpen && <div className="painted-face-mini"><Likeness p={{ ...value, photo: undefined, sitter: undefined, painted: appearance }} size={126} label="Live face preview" /></div>}
        <label className="desk-row"><span>Skin tone</span><select aria-label="Skin tone" value={face.skin} onChange={e => setFace({skin:e.target.value as SkinTone})}>
          {!SELECTABLE_SKIN_TONES.some(t=>t===face.skin) && <option value={face.skin} disabled>Saved tone (legacy)</option>}
          {SELECTABLE_SKIN_TONES.map(t => <option key={t} value={t}>{t[0]!.toUpperCase()+t.slice(1)}</option>)}
        </select></label>
        {FACE_FEATURES.map(k => <label className="painted-face-slider" key={k}>
          <span>{FACE_LABELS[k]}</span><input aria-label={FACE_LABELS[k]} type="range" min={-2} max={2} step={1} value={face[k]} onChange={e=>setFace({[k]:Number(e.target.value)})} />
          <output>{face[k] === 0 ? '0' : face[k] > 0 ? '+'+face[k] : face[k]}</output>
        </label>)}
        <div className="painted-face-buttons"><button type="button" className="secondary small" onClick={randomFace}>Randomize features</button><button type="button" className="secondary small" onClick={()=>setFace(DEFAULT_PAINTED_FACE)}>Reset face</button></div>
      </div>
    </details>
    <details className="painted-face-editor painted-grooming-editor" onToggle={e=>setGroomOpen(e.currentTarget.open)}>
      <summary>Hair and facial hair</summary>
      <div className="painted-face-fields">
        {groomOpen && <div className="painted-face-mini"><Likeness p={{...value, photo:undefined, sitter:undefined,painted:appearance}} size={126} label="Live grooming preview" /></div>}
        {hairStyles.length===1 && <p className="small quiet">This face has its original painted hairstyle. Choose a grooming-ready face to change it.</p>}
        <label className="desk-row"><span>Hairstyle</span><select aria-label="Hairstyle" value={grooming.hair} disabled={hairStyles.length===1} onChange={e=>setGrooming({hair:e.target.value as PaintedHairStyle})}>
          {hairStyles.map(s=><option value={s} key={s}>{groomLabel(s)}</option>)}
        </select></label>
        <label className="desk-row"><span>Hair color</span><select aria-label="Hair color" value={grooming.hairColor} disabled={grooming.hair==='original'||grooming.hair==='bald'} onChange={e=>setGrooming({hairColor:e.target.value as PaintedHairColor})}>
          {PAINTED_HAIR_COLORS.map(s=><option key={s} value={s}>{groomLabel(s)}</option>)}
        </select></label>
        {beardStyles.length>1 && <>
          <label className="desk-row"><span>Facial hair</span><select aria-label="Facial hair" value={grooming.beard} onChange={e=>setGrooming({beard:e.target.value as PaintedBeardStyle})}>
            {beardStyles.map(s=><option key={s} value={s}>{groomLabel(s)}</option>)}
          </select></label>
          <label className="desk-row"><span>Facial hair color</span><select aria-label="Facial hair color" value={grooming.beardColor} disabled={grooming.beard==='none'} onChange={e=>setGrooming({beardColor:e.target.value as PaintedHairColor})}>
            {PAINTED_HAIR_COLORS.map(s=><option key={s} value={s}>{groomLabel(s)}</option>)}
          </select></label>
        </>}
        <div className="painted-face-buttons">
          {hairStyles.length===1 && <button type="button" className="secondary small" onClick={chooseGroomingBase}>Choose a grooming-ready face</button>}
          <button type="button" className="secondary small" onClick={()=>set({grooming:defaultGrooming(design.sitter)})}>Reset grooming</button>
        </div>
      </div>
    </details>
    <div className="painted-portrait-options">
      <label className="desk-row"><span>Setting</span><select aria-label="Setting" value={design.backdrop} onChange={e => set({ backdrop: e.target.value as PaintedPortrait['backdrop'] })}>
        {PAINTED_BACKDROPS.map(b => <option value={b.id} key={b.id}>{b.label}</option>)}
      </select></label>
      <label className="desk-row"><span>Framing</span><select aria-label="Framing" value={design.framing} onChange={e => set({ framing: e.target.value as PaintedPortrait['framing'] })}>
        <option value="bust">Bust</option><option value="close">Close portrait</option>
      </select></label>
      <label className="desk-row"><span>Fabric tone</span><select aria-label="Fabric tone" value={appearance.fabric} onChange={e => set({ fabric: e.target.value as PaintedPortrait['fabric'] })}>
        {PAINTED_FABRICS.map(f => <option value={f.id} key={f.id}>{f.label}</option>)}
      </select></label>
      <label className="desk-row"><span>Ornament</span><select aria-label="Ornament" value={appearance.ornament} onChange={e => set({ ornament: e.target.value as PaintedPortrait['ornament'] })}>
        {PAINTED_ORNAMENTS.map(o => <option value={o.id} key={o.id}>{o.label}</option>)}
      </select></label>
      <label className="desk-row"><span>Face the other way</span><input type="checkbox" checked={design.mirror} onChange={e => set({ mirror: e.target.checked })} /></label>
      <button type="button" className="secondary small" disabled={!sitters.length} onClick={randomize}>Randomize portrait</button>
    </div>
  </div>;
}


