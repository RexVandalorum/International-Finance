import { DEFAULT_PAINTED_PORTRAIT, PAINTED_SITTERS, PAINTED_BACKDROPS, randomPaintedPortrait, readPaintedPortrait, type PaintedPortrait } from '../../sim/rail/portraitDesign';
import type { Portrait } from '../../sim/rail/player';
import { Likeness } from './Likeness';

export function PaintedPortraitControls({ value, onChange }: { value: Portrait; onChange: (value: Portrait) => void }) {
  const active = !value.photo && !value.sitter && readPaintedPortrait(value.painted);
  const design = active || DEFAULT_PAINTED_PORTRAIT;
  const set = (patch: Partial<PaintedPortrait>) => onChange({ ...value, painted: { ...design, ...patch }, photo: undefined, sitter: undefined });
  const randomize = () => {
    // Interface-only randomness; no game state or seeded simulation RNG touched.
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    const p = randomPaintedPortrait(seed, 'studio', 'baron');
    set(p.sitter === design.sitter && p.backdrop === design.backdrop && p.framing === design.framing && p.mirror === design.mirror
      ? { ...p, mirror: !p.mirror } : p);
  };
  return <div className="painted-portrait-controls">
    <div className="painted-sitter-grid" role="radiogroup" aria-label="Painted likeness">
      {PAINTED_SITTERS.map(s => <button key={s.id} type="button" role="radio" aria-checked={!!active && design.sitter === s.id} aria-label={s.label} title={s.label}
        className={active && design.sitter === s.id ? 'selected' : ''} onClick={() => set({ sitter: s.id })}>
        <Likeness p={{ ...value, photo: undefined, sitter: undefined, painted: { ...design, sitter: s.id, framing: 'bust', mirror: false } }} size={52} label={s.label} mount={false} />
      </button>)}
    </div>
    <div className="painted-portrait-options">
      <label className="desk-row"><span>Setting</span><select aria-label="Setting" value={design.backdrop} onChange={e => set({ backdrop: e.target.value as PaintedPortrait['backdrop'] })}>
        {PAINTED_BACKDROPS.map(b => <option value={b.id} key={b.id}>{b.label}</option>)}
      </select></label>
      <label className="desk-row"><span>Framing</span><select aria-label="Framing" value={design.framing} onChange={e => set({ framing: e.target.value as PaintedPortrait['framing'] })}>
        <option value="bust">Bust</option><option value="close">Close portrait</option>
      </select></label>
      <label className="desk-row"><span>Face the other way</span><input type="checkbox" checked={design.mirror} onChange={e => set({ mirror: e.target.checked })} /></label>
      <button type="button" className="secondary small" onClick={randomize}>Randomize portrait</button>
    </div>
  </div>;
}
