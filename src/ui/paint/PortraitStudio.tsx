import { useRef, useState } from 'react';
import {
  COLLARS, HAIR_COLORS, HAIRS, HATS, WHISKERS,
  type Portrait, type PortraitPhoto, type PortraitPrint,
} from '../../sim/rail/player';
import { Likeness } from './Likeness';
import { HISTORICAL_PHOTOS, shrinkPhoto } from './photos';
import { gallery } from './sitters';
import { DEFAULT_PAINTED_PORTRAIT, readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { PaintedPortraitControls } from './PaintedPortraitControls';

// The photographer's studio, where a baron of your own making chooses his
// likeness: a period photograph from the gallery, leaving out the men who
// play in this scenario, printed as he likes; or a photograph of his own.

const TABS = ['Painted', 'Sitter', 'Print', 'Photograph', 'Saved'] as const;
type Tab = (typeof TABS)[number];
const SAVED = 'if-portraits';

function readSaved(): { name: string; p: Portrait }[] {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.name === 'string' && x.p) : [];
  } catch {
    return [];
  }
}

function writeSaved(list: { name: string; p: Portrait }[]): boolean {
  try {
    localStorage.setItem(SAVED, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** A portrait as a short code to copy, without a photograph of your own, which is too long to pass about. */
export const portraitCode = (p: Portrait) => btoa(unescape(encodeURIComponent(JSON.stringify({ ...p, photo: undefined }))));

/** How a print was set, from a code, keeping only what is in range. */
export function readPrint(v: unknown): PortraitPrint | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const f = v as Record<string, unknown>;
  return {
    tone: typeof f.tone === 'number' && f.tone >= 0 && f.tone <= 1 ? f.tone : undefined,
    oval: typeof f.oval === 'boolean' ? f.oval : undefined,
    mirror: typeof f.mirror === 'boolean' ? f.mirror : undefined,
  };
}

export function readCode(code: string, fallback: Portrait): Portrait | null {
  try {
    const v = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!v || typeof v !== 'object') return null;
    const pick = <T,>(x: unknown, ok: readonly T[], d: T) => (ok.includes(x as T) ? (x as T) : d);
    const painted = readPaintedPortrait(v.painted);
    return {
      painted,
      face: pick(v.face, [0, 1, 2] as const, fallback.face),
      skin: pick(v.skin, [0, 1, 2] as const, fallback.skin),
      hair: pick(v.hair, HAIRS, fallback.hair),
      hairColor: pick(v.hairColor, HAIR_COLORS, fallback.hairColor),
      whiskers: pick(v.whiskers, WHISKERS, fallback.whiskers),
      hat: pick(v.hat, HATS, fallback.hat),
      collar: pick(v.collar, COLLARS, fallback.collar),
      tune: v.tune && typeof v.tune === 'object' ? v.tune : undefined,
      sitter: !painted && typeof v.sitter === 'string' && HISTORICAL_PHOTOS[v.sitter] ? v.sitter : undefined,
      print: readPrint(v.print),
      photo: painted ? undefined : fallback.photo,
    };
  } catch {
    return null;
  }
}

const NEW_PHOTO = (src: string): PortraitPhoto => ({ src, zoom: 1, x: 0, y: 0 });

export function PortraitStudio({ value: p, onChange, name, exclude = [] }: { value: Portrait; onChange: (p: Portrait) => void; name?: string; exclude?: string[] }) {
  const [tab, setTab] = useState<Tab>(p.painted ? 'Painted' : 'Sitter');
  const [saved, setSaved] = useState(readSaved);
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const sitters = gallery(exclude);
  const print = p.print ?? {};
  const setPrint = (t: Partial<PortraitPrint>) => onChange({ ...p, print: { ...print, ...t } });
  const setPhoto = (t: Partial<PortraitPhoto>) => p.photo && onChange({ ...p, photo: { ...p.photo, ...t } });
  const slider = (label: string, value: number, min: number, max: number, step: number, set: (v: number) => void, ends?: [string, string]) => (
    <label className="studio-slider">
      <span>{label}</span>
      {ends && <span className="quiet small">{ends[0]}</span>}
      <input type="range" className={ends ? '' : 'wide'} min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} />
      {ends && <span className="quiet small">{ends[1]}</span>}
    </label>
  );
  const saveLook = () => {
    const label = (name || 'Sitter').trim() + ` ${saved.length + 1}`;
    const list = [{ name: label, p }, ...saved].slice(0, 12);
    if (writeSaved(list)) { setSaved(list); setNote(`Kept as ${label}.`); } else setNote('There is no room to keep it in this browser. Try without the photograph.');
  };
  return (
    <div className="portrait-studio">
      <div className="studio-easel">
        <Likeness p={p} size={180} label={name ? `Portrait of ${name}` : 'Your portrait'} />
        {note && <p className="small quiet" role="status">{note}</p>}
      </div>
      <div className="studio-desk">
        <div className="studio-tabs" role="tablist" aria-label="Portrait">
          {TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        <div className="studio-pane" role="tabpanel" aria-label={tab}>
          {tab === 'Painted' && <PaintedPortraitControls value={p} onChange={onChange} />}
          {tab === 'Sitter' && <>
            <p className="small quiet">Sit as one of the men of the railroad age. Those who play in this game are left out.</p>
            <div className="sitter-grid" role="radiogroup" aria-label="Sitter">
              {sitters.map((s) => (
                <button key={s.id} type="button" role="radio" aria-checked={!p.photo && p.sitter === s.id} className={`sitter-choice${!p.photo && p.sitter === s.id ? ' active' : ''}`} onClick={() => onChange({ ...p, sitter: s.id, photo: undefined, painted: undefined })}>
                  <img src={s.src} alt="" />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </>}
          {tab === 'Print' && (p.painted && !p.photo && !p.sitter ? <p className="small quiet">Use the Painted tab for framing and orientation. Print controls apply to photographs.</p> : <>
            {slider('Tone', print.tone ?? 0.5, 0, 1, 0.05, (v) => setPrint({ tone: v }), ['Silver', 'Albumen'])}
            <label className="desk-row"><span>Oval mount</span><input type="checkbox" checked={!!print.oval} onChange={(e) => setPrint({ oval: e.target.checked })} /></label>
            <label className="desk-row"><span>Facing the other way</span><input type="checkbox" checked={!!print.mirror} onChange={(e) => setPrint({ mirror: e.target.checked })} /></label>
          </>)}
          {tab === 'Photograph' && <>
            <p className="small quiet">Use a photograph of your own instead, of yourself or an old public-domain likeness. It stays in this game and is never sent anywhere.</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try { onChange({ ...p, photo: NEW_PHOTO(await shrinkPhoto(f)), painted: undefined, sitter: undefined }); setNote(''); } catch { setNote('That file is not a picture the game can read.'); }
            }} />
            <div className="studio-presets">
              <button type="button" className="secondary small" onClick={() => file.current?.click()}>{p.photo ? 'Another photograph' : 'Choose a photograph'}</button>
              {p.photo && <button type="button" className="link small" onClick={() => onChange({ ...p, photo: undefined, sitter: sitters[0]?.id, painted: sitters[0] ? undefined : DEFAULT_PAINTED_PORTRAIT })}>Use the gallery instead</button>}
            </div>
            {p.photo && <>
              {slider('Zoom', p.photo.zoom, 1, 3, 0.05, (v) => setPhoto({ zoom: v }), ['Whole', 'Close'])}
              {slider('Across', p.photo.x, -1, 1, 0.02, (v) => setPhoto({ x: v }), ['Left', 'Right'])}
              {slider('Up and down', p.photo.y, -1, 1, 0.02, (v) => setPhoto({ y: v }), ['Up', 'Down'])}
            </>}
          </>}
          {tab === 'Saved' && <>
            <div className="studio-presets">
              <button type="button" className="secondary small" onClick={saveLook}>Keep this portrait</button>
            </div>
            {saved.length === 0 ? <p className="small quiet">Portraits you keep are saved in this browser, for your next baron.</p> : (
              <ul className="plain studio-saved">
                {saved.map((s, i) => (
                  <li key={i}>
                    <button type="button" className="link" onClick={() => onChange(s.p)}><Likeness p={s.p} size={40} mount={false} label={s.name} /> {s.name}</button>
                    <button type="button" className="link small" aria-label={`Forget ${s.name}`} onClick={() => { const list = saved.filter((_, j) => j !== i); writeSaved(list); setSaved(list); }}>Forget</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="small"><strong>Pass it on</strong> <span className="quiet">A code for this portrait, to share or keep. A photograph of your own does not go with it.</span></p>
            <div className="studio-code">
              <input value={code} placeholder="Paste a code here" onChange={(e) => setCode(e.target.value)} aria-label="Portrait code" />
              <button type="button" className="secondary small" onClick={() => { const v = readCode(code, p); if (v) { onChange(v); setNote('The portrait is set from the code.'); } else setNote('That code is not a portrait.'); }}>Use code</button>
              <button type="button" className="link small" onClick={() => { const c = portraitCode(p); setCode(c); navigator.clipboard?.writeText(c).then(() => setNote('The code is copied.'), () => setNote('Copy the code from the box.')); }}>Copy this portrait's code</button>
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}
