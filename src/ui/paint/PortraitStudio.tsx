import { useRef, useState } from 'react';
import {
  COLLARS, HAIR_COLORS, HAIRS, HATS, WHISKERS,
  type Portrait, type PortraitPaint, type PortraitPhoto, type PortraitTune,
} from '../../sim/rail/player';
import { STYLES, type PaintStyle } from './painter';
import { PaintedPortrait } from './PaintedPortrait';
import { paintedUrl, shrinkPhoto } from './raster';
import { BACKDROPS, COAT_TONES, EYE_TONES, HAIR_TONES, SKIN_TONES } from './sitter';

// The painter's studio, where a baron of your own making sits for his
// portrait: the parts of his face, the fine work of each feature, his
// colouring, the painter's hand, and a photograph to paint from instead.

export const PART_WORDS: Record<string, string> = {
  bald: 'Bald', short: 'Cropped', parted: 'Side parting', wild: 'Unruly', black: 'Black', brown: 'Brown', red: 'Red', grey: 'Grey', white: 'White',
  none: 'None', mustache: 'Moustache', muttonchops: 'Mutton chops', full: 'Full beard', goatee: 'Goatee', chincurtain: 'Chin curtain',
  top: 'Top hat', bowler: 'Bowler', cravat: 'Cravat', bowtie: 'Bow tie',
};

const FEATURES: { key: keyof PortraitTune; label: string; low: string; high: string }[] = [
  { key: 'faceWidth', label: 'Face', low: 'Narrow', high: 'Broad' },
  { key: 'faceLength', label: 'Length', low: 'Short', high: 'Long' },
  { key: 'jaw', label: 'Jaw', low: 'Fine', high: 'Square' },
  { key: 'chin', label: 'Chin', low: 'Receding', high: 'Strong' },
  { key: 'eyeSize', label: 'Eyes', low: 'Small', high: 'Large' },
  { key: 'eyeSpacing', label: 'Set', low: 'Close', high: 'Wide' },
  { key: 'browHeight', label: 'Brows', low: 'Low', high: 'High' },
  { key: 'browWeight', label: 'Brow weight', low: 'Fine', high: 'Heavy' },
  { key: 'noseLength', label: 'Nose', low: 'Short', high: 'Long' },
  { key: 'noseWidth', label: 'Nose width', low: 'Fine', high: 'Broad' },
  { key: 'mouthWidth', label: 'Mouth', low: 'Small', high: 'Wide' },
  { key: 'lips', label: 'Lips', low: 'Thin', high: 'Full' },
];

const COLOURS: { key: 'skin' | 'hair' | 'eyes' | 'coat' | 'backdrop'; label: string; swatches: string[] }[] = [
  { key: 'skin', label: 'Complexion', swatches: SKIN_TONES },
  { key: 'hair', label: 'Hair', swatches: Object.values(HAIR_TONES) },
  { key: 'eyes', label: 'Eyes', swatches: EYE_TONES },
  { key: 'coat', label: 'Coat', swatches: COAT_TONES },
  { key: 'backdrop', label: 'Ground', swatches: BACKDROPS },
];

/** Ready-made manners, a starting point for the painter's settings. */
export const PRESETS: { id: string; label: string; paint: PortraitPaint; backdrop?: string }[] = [
  { id: 'boardroom', label: 'Boardroom', paint: { style: 'academic', stroke: 0.9, detail: 0.8, palette: 0.4, age: 0.3 }, backdrop: BACKDROPS[0] },
  { id: 'romantic', label: 'Romantic', paint: { style: 'romantic', stroke: 1.1, detail: 0.6, palette: 0.6, age: 0.5 }, backdrop: BACKDROPS[4] },
  { id: 'sketch', label: 'Oil sketch', paint: { style: 'loose', stroke: 1.4, detail: 0.3, palette: 0.3, age: 0.2 }, backdrop: BACKDROPS[1] },
  { id: 'oldmaster', label: 'Old and varnished', paint: { style: 'romantic', stroke: 1, detail: 0.7, palette: 0.8, age: 1 }, backdrop: BACKDROPS[2] },
];

const TABS = ['Likeness', 'Features', 'Colours', 'Painter', 'Photograph', 'Saved'] as const;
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
      paint: v.paint && typeof v.paint === 'object' ? v.paint : undefined,
      photo: fallback.photo,
    };
  } catch {
    return null;
  }
}

const NEW_PHOTO = (src: string): PortraitPhoto => ({ src, zoom: 1, x: 0, y: 0, face: { x: 0.5, y: 0.4, r: 0.22 }, colour: 0.8 });

export function PortraitStudio({ value: p, onChange, name }: { value: Portrait; onChange: (p: Portrait) => void; name?: string }) {
  const [tab, setTab] = useState<Tab>('Likeness');
  const [saved, setSaved] = useState(readSaved);
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const tune = p.tune ?? {};
  const paint = p.paint ?? {};
  const setTune = (t: Partial<PortraitTune>) => onChange({ ...p, tune: { ...tune, ...t } });
  const setPaint = (t: Partial<PortraitPaint>) => onChange({ ...p, paint: { ...paint, ...t } });
  const setPhoto = (t: Partial<PortraitPhoto>) => p.photo && onChange({ ...p, photo: { ...p.photo, ...t } });
  const part = <K extends 'face' | 'skin' | 'hair' | 'hairColor' | 'whiskers' | 'hat' | 'collar'>(key: K, values: readonly Portrait[K][], label: string, words?: string[]) => (
    <label className="desk-row">
      <span>{label}</span>
      <select value={String(p[key])} onChange={(e) => {
        const v = values.find((x) => String(x) === e.target.value)!;
        // Picking a hair colour or complexion from the list puts aside a colour chosen by hand.
        const t = key === 'hairColor' ? { ...tune, hair: undefined } : key === 'skin' ? { ...tune, skin: undefined } : tune;
        onChange({ ...p, [key]: v, tune: t });
      }}>
        {values.map((v, i) => <option key={String(v)} value={String(v)}>{words?.[i] ?? PART_WORDS[String(v)] ?? String(v)}</option>)}
      </select>
    </label>
  );
  const slider = (label: string, value: number, min: number, max: number, step: number, set: (v: number) => void, ends?: [string, string]) => (
    <label className="studio-slider">
      <span>{label}</span>
      {ends && <span className="quiet small">{ends[0]}</span>}
      <input type="range" className={ends ? '' : 'wide'} min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-label={label} />
      {ends && <span className="quiet small">{ends[1]}</span>}
    </label>
  );
  const download = async () => {
    setNote('Painting…');
    try {
      const url = await paintedUrl(p);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(name || 'portrait').replace(/[^\w -]+/g, '').trim() || 'portrait'}.png`;
      a.click();
      setNote('');
    } catch {
      setNote('The painting could not be made.');
    }
  };
  const saveLook = () => {
    const label = (name || 'Sitter').trim() + ` ${saved.length + 1}`;
    const list = [{ name: label, p }, ...saved].slice(0, 12);
    if (writeSaved(list)) { setSaved(list); setNote(`Kept as ${label}.`); } else setNote('There is no room to keep it in this browser. Try without the photograph.');
  };
  return (
    <div className="portrait-studio">
      <div className="studio-easel">
        <PaintedPortrait p={p} size={200} label={name ? `Portrait of ${name}` : 'Your portrait'} delay={350} />
        <div className="studio-easel-actions">
          <button type="button" className="secondary small" onClick={() => setPaint({ seed: ((paint.seed ?? 1) % 999983) + 1 })} data-tip="The same sitter, painted again with other strokes">Another sitting</button>
          <button type="button" className="link small" onClick={download}>Save the picture</button>
        </div>
        {note && <p className="small quiet" role="status">{note}</p>}
      </div>
      <div className="studio-desk">
        <div className="studio-tabs" role="tablist" aria-label="Portrait">
          {TABS.map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}
        </div>
        <div className="studio-pane" role="tabpanel" aria-label={tab}>
          {tab === 'Likeness' && <>
            {part('face', [0, 1, 2] as const, 'Face', ['Lean', 'Square', 'Broad'])}
            {part('skin', [0, 1, 2] as const, 'Complexion', ['Fair', 'Ruddy', 'Weathered'])}
            {part('hair', HAIRS, 'Hair')}
            {part('hairColor', HAIR_COLORS, 'Colour')}
            {part('whiskers', WHISKERS, 'Whiskers')}
            {part('hat', HATS, 'Hat')}
            {part('collar', COLLARS, 'Neckwear')}
          </>}
          {tab === 'Features' && <>
            {FEATURES.map((f) => <div key={f.key}>{slider(f.label, (tune[f.key] as number | undefined) ?? 0, -1, 1, 0.05, (v) => setTune({ [f.key]: v }), [f.low, f.high])}</div>)}
            {slider('Lines of age', tune.lines ?? 0.3, 0, 1, 0.05, (v) => setTune({ lines: v }), ['Smooth', 'Lined'])}
            <button type="button" className="link small" onClick={() => onChange({ ...p, tune: { ...tune, ...Object.fromEntries(FEATURES.map((f) => [f.key, 0])), lines: 0.3 } })}>Set the features back</button>
          </>}
          {tab === 'Colours' && <>
            {COLOURS.map((c) => (
              <div key={c.key} className="studio-colour">
                <span>{c.label}</span>
                <span className="swatches">
                  {c.swatches.map((s) => <button key={s} type="button" className={`swatch${tune[c.key] === s ? ' active' : ''}`} style={{ background: s }} aria-label={`${c.label} ${s}`} onClick={() => setTune({ [c.key]: s })} />)}
                  <input type="color" value={tune[c.key] ?? c.swatches[0]} onChange={(e) => setTune({ [c.key]: e.target.value })} aria-label={`${c.label}, any colour`} />
                </span>
              </div>
            ))}
            <label className="desk-row"><span>Light from</span>
              <select value={tune.light ?? 'left'} onChange={(e) => setTune({ light: e.target.value === 'right' ? 'right' : 'left' })}>
                <option value="left">The left</option>
                <option value="right">The right</option>
              </select>
            </label>
          </>}
          {tab === 'Painter' && <>
            <div className="studio-presets">
              {PRESETS.map((s) => <button key={s.id} type="button" className="secondary small" onClick={() => onChange({ ...p, paint: { ...paint, ...s.paint }, tune: s.backdrop ? { ...tune, backdrop: s.backdrop } : tune })}>{s.label}</button>)}
            </div>
            <label className="desk-row"><span>Manner</span>
              <select value={paint.style ?? 'academic'} onChange={(e) => setPaint({ style: e.target.value as PaintStyle })}>
                {(Object.keys(STYLES) as PaintStyle[]).map((s) => <option key={s} value={s}>{STYLES[s].label}</option>)}
              </select>
            </label>
            {slider('Brush', paint.stroke ?? 1, 0.5, 2, 0.05, (v) => setPaint({ stroke: v }), ['Fine', 'Broad'])}
            {slider('Finish', paint.detail ?? 0.6, 0, 1, 0.05, (v) => setPaint({ detail: v }), ['Sketched', 'Finished'])}
            {slider('Palette', paint.palette ?? 0.5, 0, 1, 0.05, (v) => setPaint({ palette: v }), ['As seen', 'Earth colours'])}
            {slider('Age', paint.age ?? 0.5, 0, 1, 0.05, (v) => setPaint({ age: v }), ['Fresh', 'Old and cracked'])}
          </>}
          {tab === 'Photograph' && <>
            <p className="small quiet">Paint from a photograph instead: your own, or an old public-domain likeness. Black-and-white photographs are coloured by region, flesh inside the marked face and the ground and coat outside it. The photograph stays in this game and is never sent anywhere.</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try { onChange({ ...p, photo: NEW_PHOTO(await shrinkPhoto(f)) }); setNote(''); } catch { setNote('That file is not a picture the painter can read.'); }
            }} />
            <div className="studio-presets">
              <button type="button" className="secondary small" onClick={() => file.current?.click()}>{p.photo ? 'Another photograph' : 'Choose a photograph'}</button>
              {p.photo && <button type="button" className="link small" onClick={() => onChange({ ...p, photo: undefined })}>Paint the built face instead</button>}
            </div>
            {p.photo && <>
              <PhotoMarker photo={p.photo} />
              {slider('Zoom', p.photo.zoom, 0.5, 3, 0.05, (v) => setPhoto({ zoom: v }))}
              {slider('Across', p.photo.x, -1, 1, 0.02, (v) => setPhoto({ x: v }), ['Left', 'Right'])}
              {slider('Up and down', p.photo.y, -1, 1, 0.02, (v) => setPhoto({ y: v }), ['Up', 'Down'])}
              <p className="small"><strong>Mark the face</strong> <span className="quiet">(the oval on the photograph)</span></p>
              {slider('Face across', p.photo.face.x, 0, 1, 0.01, (v) => setPhoto({ face: { ...p.photo!.face, x: v } }))}
              {slider('Face up and down', p.photo.face.y, 0, 1, 0.01, (v) => setPhoto({ face: { ...p.photo!.face, y: v } }))}
              {slider('Face size', p.photo.face.r, 0.05, 0.5, 0.01, (v) => setPhoto({ face: { ...p.photo!.face, r: v } }))}
              {slider('Colour', p.photo.colour, 0, 1, 0.05, (v) => setPhoto({ colour: v }), ['As taken', 'In colour'])}
              <p className="small quiet">The complexion, coat and ground under Colours set the colours it is given.</p>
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
                    <button type="button" className="link" onClick={() => onChange(s.p)}><PaintedPortrait p={s.p} size={48} frame={false} label={s.name} /> {s.name}</button>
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

/** The photograph as it sits in the frame, fitted as the painter fits it, with the marked face drawn over it. */
function PhotoMarker({ photo }: { photo: PortraitPhoto }) {
  const W = 120, H = 144;
  const [size, setSize] = useState<[number, number] | null>(null);
  const k = size ? Math.max(W / size[0], H / size[1]) * Math.max(0.5, Math.min(3, photo.zoom || 1)) : 1;
  const dw = size ? size[0] * k : W, dh = size ? size[1] * k : H;
  return (
    <div className="photo-marker" style={{ width: W, height: H }} aria-label="The photograph, with the face marked" role="img">
      <img src={photo.src} alt="" onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
        style={{ left: (W - dw) / 2 - photo.x * (dw / 2), top: (H - dh) / 2 - photo.y * (dh / 2), width: dw, height: dh }} />
      <span className="face-mark" style={{ left: (photo.face.x - photo.face.r) * W, top: photo.face.y * H - photo.face.r * W * 1.3, width: photo.face.r * W * 2, height: photo.face.r * W * 2.6 }} />
    </div>
  );
}
