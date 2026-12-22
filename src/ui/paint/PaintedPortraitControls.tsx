import { useState } from 'react';
import { DEFAULT_P2_PAINTED_PORTRAIT, PAINTED_SITTERS, PAINTED_BACKDROPS, PAINTED_FABRICS, PAINTED_ORNAMENTS, filteredPaintedSitters, randomPaintedPortrait, readPaintedPortrait, type PaintedPortrait, type PortraitGender, type PortraitAge } from '../../sim/rail/portraitDesign';
import type { Portrait } from '../../sim/rail/player';
import { Likeness } from './Likeness';

const PAGE_SIZE = 12;
export function PaintedPortraitControls({ value, onChange }: { value: Portrait; onChange: (value: Portrait) => void }) {
  const active = !value.photo && !value.sitter && readPaintedPortrait(value.painted);
  const design = active || DEFAULT_P2_PAINTED_PORTRAIT;
  const [gender, setGender] = useState<PortraitGender>('any');
  const [age, setAge] = useState<PortraitAge>('any');
  const [page, setPage] = useState(() => Math.max(0, Math.floor(PAINTED_SITTERS.findIndex(s => s.id === design.sitter) / PAGE_SIZE)));
  const sitters = filteredPaintedSitters(gender, age);
  const pages = Math.max(1, Math.ceil(sitters.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const slice = sitters.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const appearance: PaintedPortrait = { ...DEFAULT_P2_PAINTED_PORTRAIT, ...design, version: 2, fabric: design.fabric ?? 'original', ornament: design.ornament ?? 'none' };
  const set = (patch: Partial<PaintedPortrait>) => onChange({ ...value, painted: { ...appearance, ...patch }, photo: undefined, sitter: undefined });
  const randomize = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    const p = randomPaintedPortrait(seed, 'studio', 'baron', {version: 2, gender, age});
    const next = JSON.stringify(p) === JSON.stringify(appearance) ? { ...p, mirror: !p.mirror } : p;
    setPage(Math.max(0, Math.floor(sitters.findIndex(s => s.id === next.sitter) / PAGE_SIZE)));
    set(next);
  };
  return <div className="painted-portrait-controls">
    <div className="painted-filters">
      <label><span>Face group</span><select aria-label="Face group" value={gender} onChange={e => {setGender(e.target.value as PortraitGender);setPage(0);}}><option value="any">All</option><option value="male">Men</option><option value="female">Women</option></select></label>
      <label><span>Apparent age</span><select aria-label="Apparent age" value={age} onChange={e => {setAge(e.target.value as PortraitAge);setPage(0);}}><option value="any">All</option><option value="young">Young adult</option><option value="mature">Middle-aged</option><option value="senior">Older adult</option></select></label>
    </div>
    <div className="painted-sitter-grid" role="radiogroup" aria-label="Painted likeness">
      {slice.map(s => <button key={s.id} type="button" role="radio" aria-checked={!!active && design.sitter === s.id} aria-label={s.label + ' (' + s.id + ')'} title={s.label}
        className={active && design.sitter === s.id ? 'selected' : ''} onClick={() => set({ sitter: s.id })}>
        <Likeness p={{ ...value, photo: undefined, sitter: undefined, painted: { ...appearance, sitter: s.id, framing: 'bust', mirror: false } }} size={52} label={s.label} mount={false} />
      </button>)}
    </div>
    <div className="painted-pagination">
      <button type="button" className="secondary small" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous faces</button>
      <span className="small quiet" role="status">{sitters.length ? current * PAGE_SIZE + 1 : 0}–{Math.min(sitters.length,(current + 1) * PAGE_SIZE)} of {sitters.length}</span>
      <button type="button" className="secondary small" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next faces</button>
    </div>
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
