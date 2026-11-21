import { useRef, useState } from 'react';
import {
  COLLARS, HAIR_COLORS, HAIRS, HATS, WHISKERS,
  type Portrait, type PortraitPhoto, type PortraitTune,
} from '../../sim/rail/player';
import { Likeness } from './Likeness';
import { shrinkPhoto } from './photos';
import { BACKDROPS, COAT_TONES, EYE_TONES, HAIR_TONES, SKIN_TONES } from './sitter';

// The photographer's studio, where a baron of your own making sits for his
// likeness: the parts of his face, the fine work of each feature, his
// colouring, or a photograph of your own instead.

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

const TABS = ['Likeness', 'Features', 'Colours', 'Photograph', 'Saved'] as const;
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
      photo: fallback.photo,
    };
  } catch {
    return null;
  }
}

const NEW_PHOTO = (src: string): PortraitPhoto => ({ src, zoom: 1, x: 0, y: 0 });

export function PortraitStudio({ value: p, onChange, name }: { value: Portrait; onChange: (p: Portrait) => void; name?: string }) {
  const [tab, setTab] = useState<Tab>('Likeness');
  const [saved, setSaved] = useState(readSaved);
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const tune = p.tune ?? {};
  const setTune = (t: Partial<PortraitTune>) => onChange({ ...p, tune: { ...tune, ...t } });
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
          {tab === 'Photograph' && <>
            <p className="small quiet">Use a photograph instead of the drawn face: your own, or an old public-domain likeness. It stays in this game and is never sent anywhere.</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try { onChange({ ...p, photo: NEW_PHOTO(await shrinkPhoto(f)) }); setNote(''); } catch { setNote('That file is not a picture the game can read.'); }
            }} />
            <div className="studio-presets">
              <button type="button" className="secondary small" onClick={() => file.current?.click()}>{p.photo ? 'Another photograph' : 'Choose a photograph'}</button>
              {p.photo && <button type="button" className="link small" onClick={() => onChange({ ...p, photo: undefined })}>Use the drawn face instead</button>}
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
