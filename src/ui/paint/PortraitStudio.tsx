import { useRef, useState } from 'react';
import {
  COLLARS, DEFAULT_FIT, HAIR_COLORS, HAIRS, HATS, WHISKERS,
  type Portrait, type PortraitFit, type PortraitPhoto, type PortraitTune,
} from '../../sim/rail/player';
import { DONORS } from '../photofit/donors';
import { Likeness } from './Likeness';
import { shrinkPhoto } from './photos';

// The photographer's studio, where a baron of your own making sits for his
// likeness: a face put together from photographs of the period, the hair,
// whiskers and coat of any of them, the fine work of each feature and the
// print, or a photograph of your own instead.

const FEATURES: { key: keyof PortraitTune; label: string; low: string; high: string }[] = [
  { key: 'faceWidth', label: 'Face', low: 'Narrow', high: 'Broad' },
  { key: 'faceLength', label: 'Length', low: 'Short', high: 'Long' },
  { key: 'jaw', label: 'Jaw', low: 'Fine', high: 'Square' },
  { key: 'chin', label: 'Chin', low: 'Receding', high: 'Strong' },
  { key: 'eyeSpacing', label: 'Eyes', low: 'Close', high: 'Wide' },
  { key: 'browHeight', label: 'Brows', low: 'Low', high: 'High' },
  { key: 'noseLength', label: 'Nose', low: 'Short', high: 'Long' },
  { key: 'noseWidth', label: 'Nose width', low: 'Fine', high: 'Broad' },
  { key: 'mouthWidth', label: 'Mouth', low: 'Small', high: 'Wide' },
];

const TABS = ['Face', 'Hair and coat', 'Features', 'Print', 'Photograph', 'Saved'] as const;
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

/** A portrait as a short code to copy, without its photograph, which is too long to pass about. */
export const portraitCode = (p: Portrait) => btoa(unescape(encodeURIComponent(JSON.stringify({ ...p, photo: undefined }))));

export function readCode(code: string, fallback: Portrait): Portrait | null {
  try {
    const v = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!v || typeof v !== 'object') return null;
    const pick = <T,>(x: unknown, ok: readonly T[], d: T) => (ok.includes(x as T) ? (x as T) : d);
    return {
      face: pick(v.face, [0, 1, 2] as const, fallback.face),
      skin: pick(v.skin, [0, 1, 2] as const, fallback.skin),
      hair: pick(v.hair, HAIRS, fallback.hair),
      hairColor: pick(v.hairColor, HAIR_COLORS, fallback.hairColor),
      whiskers: pick(v.whiskers, WHISKERS, fallback.whiskers),
      hat: pick(v.hat, HATS, fallback.hat),
      collar: pick(v.collar, COLLARS, fallback.collar),
      tune: v.tune && typeof v.tune === 'object' ? v.tune : undefined,
      fit: readFit(v.fit),
      photo: fallback.photo,
    };
  } catch {
    return null;
  }
}

const DONOR_IDS = DONORS.map((d) => d.id);

/** A photofit from a code, keeping only donors the game has. */
export function readFit(v: unknown): PortraitFit | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const f = v as Record<string, unknown>;
  const pick = (x: unknown, d: string) => (typeof x === 'string' && DONOR_IDS.includes(x) ? x : d);
  const face = Object.fromEntries(Object.entries(f.face && typeof f.face === 'object' ? f.face : {}).filter(([id, w]) => DONOR_IDS.includes(id) && typeof w === 'number' && w >= 0 && w <= 1)) as Record<string, number>;
  const num = (x: unknown, d: number) => (typeof x === 'number' && x >= 0 && x <= 1 ? x : d);
  return {
    face: Object.keys(face).length ? face : DEFAULT_FIT.face,
    hair: pick(f.hair, DEFAULT_FIT.hair), whiskers: pick(f.whiskers, DEFAULT_FIT.whiskers), coat: pick(f.coat, DEFAULT_FIT.coat),
    tone: num(f.tone, DEFAULT_FIT.tone!), grain: num(f.grain, DEFAULT_FIT.grain!), oval: typeof f.oval === 'boolean' ? f.oval : true,
  };
}

const NEW_PHOTO = (src: string): PortraitPhoto => ({ src, zoom: 1, x: 0, y: 0 });

export function PortraitStudio({ value: p, onChange, name }: { value: Portrait; onChange: (p: Portrait) => void; name?: string }) {
  const [tab, setTab] = useState<Tab>('Face');
  const [saved, setSaved] = useState(readSaved);
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const tune = p.tune ?? {};
  const setTune = (t: Partial<PortraitTune>) => onChange({ ...p, tune: { ...tune, ...t } });
  const fit = p.fit ?? DEFAULT_FIT;
  const setFit = (f: Partial<PortraitFit>) => onChange({ ...p, fit: { ...fit, ...f } });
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
          {tab === 'Face' && <>
            <p className="small quiet">The face is a mix of these sitters, photographed in their day. Turn each up or down.</p>
            {DONORS.map((d) => (
              <div key={d.id} className="donor-row">
                <img className="donor-thumb" src={d.src} alt="" />
                {slider(d.name, fit.face[d.id] ?? 0, 0, 1, 0.05, (v) => setFit({ face: { ...fit.face, [d.id]: v } }), ['None', 'All'])}
              </div>
            ))}
          </>}
          {tab === 'Hair and coat' && <>
            {([['hair', 'Hair and the top of the head'], ['whiskers', 'Beard and whiskers'], ['coat', 'Coat and collar']] as const).map(([k, label]) => (
              <div key={k} className="donor-pick">
                <p className="small"><strong>{label}</strong></p>
                <div className="donor-choices" role="radiogroup" aria-label={label}>
                  {DONORS.map((d) => (
                    <button key={d.id} type="button" role="radio" aria-checked={fit[k] === d.id} className={`donor-choice${fit[k] === d.id ? ' active' : ''}`} onClick={() => setFit({ [k]: d.id })} title={d.note}>
                      <img className="donor-thumb" src={d.src} alt="" />
                      <span className="small">{d.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>}
          {tab === 'Features' && <>
            {FEATURES.map((f) => <div key={f.key}>{slider(f.label, (tune[f.key] as number | undefined) ?? 0, -1, 1, 0.05, (v) => setTune({ [f.key]: v }), [f.low, f.high])}</div>)}
            <button type="button" className="link small" onClick={() => onChange({ ...p, tune: { ...tune, ...Object.fromEntries(FEATURES.map((f) => [f.key, 0])) } })}>Set the features back</button>
          </>}
          {tab === 'Print' && <>
            {slider('Tone', fit.tone ?? 0.6, 0, 1, 0.05, (v) => setFit({ tone: v }), ['Silver', 'Albumen'])}
            {slider('Grain', fit.grain ?? 0.35, 0, 1, 0.05, (v) => setFit({ grain: v }), ['Fine', 'Coarse'])}
            <label className="desk-row"><span>Oval mount</span><input type="checkbox" checked={fit.oval ?? true} onChange={(e) => setFit({ oval: e.target.checked })} /></label>
          </>}
          {tab === 'Photograph' && <>
            <p className="small quiet">Use a photograph instead of the studio's face: your own, or an old public-domain likeness. It stays in this game and is never sent anywhere.</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try { onChange({ ...p, photo: NEW_PHOTO(await shrinkPhoto(f)) }); setNote(''); } catch { setNote('That file is not a picture the game can read.'); }
            }} />
            <div className="studio-presets">
              <button type="button" className="secondary small" onClick={() => file.current?.click()}>{p.photo ? 'Another photograph' : 'Choose a photograph'}</button>
              {p.photo && <button type="button" className="link small" onClick={() => onChange({ ...p, photo: undefined })}>Use the studio's face instead</button>}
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
            <p className="small"><strong>Pass it on</strong> <span className="quiet">A code for this face, to share or keep. The photograph does not go with it.</span></p>
            <div className="studio-code">
              <input value={code} placeholder="Paste a code here" onChange={(e) => setCode(e.target.value)} aria-label="Portrait code" />
              <button type="button" className="secondary small" onClick={() => { const v = readCode(code, p); if (v) { onChange(v); setNote('The portrait is set from the code.'); } else setNote('That code is not a portrait.'); }}>Use code</button>
              <button type="button" className="link small" onClick={() => { const c = portraitCode(p); setCode(c); navigator.clipboard?.writeText(c).then(() => setNote('The code is copied.'), () => setNote('Copy the code from the box.')); }}>Copy this face's code</button>
            </div>
          </>}
        </div>
      </div>
    </div>
  );
}
