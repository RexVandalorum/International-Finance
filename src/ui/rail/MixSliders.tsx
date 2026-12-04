import { useState, type ReactNode } from 'react';
import { Icon } from './Icons';

// Cash, bonds and shares, each a slider with a lock, always adding to the
// whole: the same control pays for new construction and for a merger.

export type MixPart = 'cash' | 'bonds' | 'stock';
export type Mix = Record<MixPart, number>;
export const MIX_PARTS: MixPart[] = ['cash', 'bonds', 'stock'];

/**
 * Move one part to a share of the whole. It can take only what the held parts leave; the difference
 * comes out of, or goes into, the free parts: shares first, then bonds, then cash.
 */
export function moveMix<M extends Mix>(mix: M, part: MixPart, value: number, held: (p: MixPart) => boolean): M {
  const others = MIX_PARTS.filter((q) => q !== part && !held(q));
  if (!others.length) return mix;
  const room = 1 - MIX_PARTS.filter((q) => q !== part && held(q)).reduce((t, q) => t + mix[q], 0);
  const out = { ...mix, [part]: Math.max(0, Math.min(value, room)) } as M;
  let over = out.cash + out.bonds + out.stock - 1;
  for (const q of (['stock', 'bonds', 'cash'] as MixPart[]).filter((x) => others.includes(x))) {
    const take = over > 0 ? Math.min(out[q], over) : over;
    out[q] -= take;
    over -= take;
    if (Math.abs(over) < 1e-9) break;
  }
  return out;
}

/** The three sliders with their locks and the bar beneath. Rows say what each part comes to; a refusal sits under its row. */
export function MixSliders<M extends Mix>({ mix, setMix, label, note, tip, refusal, barred, legend, legendTip, whole, className = '' }: {
  mix: M; setMix: (m: M) => void;
  label: Record<MixPart, string>;
  /** What the part comes to, shown beside its slider. */
  note: (p: MixPart) => ReactNode;
  /** Hover text for a row. */
  tip?: (p: MixPart) => string;
  refusal?: (p: MixPart) => ReactNode;
  /** A part that cannot be used at all: it stays where it is and cannot be locked. */
  barred?: (p: MixPart) => boolean;
  legend: string; legendTip?: string;
  /** What the sliders divide, for screen readers: "the bill", "the price". */
  whole: string;
  className?: string;
}) {
  const [locked, setLocked] = useState<Record<MixPart, boolean>>({ cash: false, bonds: false, stock: false });
  const held = (p: MixPart) => locked[p] || !!barred?.(p);
  return (
    <fieldset className={`mix-picker ${className}`.trim()}>
      <legend data-tip={legendTip}>{legend}</legend>
      {MIX_PARTS.map((p) => {
        const stuck = held(p) || !MIX_PARTS.some((q) => q !== p && !held(q));
        const why = refusal?.(p);
        return (
          <div key={p} className={`mix-row${mix[p] > 0 ? '' : ' off'}${locked[p] ? ' locked' : ''}`} data-tip={tip?.(p)}>
            <span className="mix-label small">
              <button type="button" className={`mix-lock${locked[p] ? ' on' : ''}`} aria-pressed={locked[p]} disabled={!!barred?.(p)}
                aria-label={`${locked[p] ? 'Unlock' : 'Lock'} ${label[p].toLowerCase()}`} data-tip={locked[p] ? `Locked at ${Math.round(mix[p] * 100)}%. Press to let it move.` : 'Lock it where it is'}
                onClick={() => setLocked({ ...locked, [p]: !locked[p] })}>
                <Icon name={locked[p] ? 'lock' : 'unlock'} size={13} />
              </button>
              {label[p]}
            </span>
            <input type="range" min={0} max={100} step={5} aria-label={`${label[p]}, per cent of ${whole}`} disabled={stuck} value={Math.round(mix[p] * 100)}
              onChange={(e) => setMix(moveMix(mix, p, Number(e.target.value) / 100, held))} />
            <span className="mix-pct">{Math.round(mix[p] * 100)}%</span>
            <span className="quiet small mix-note">{note(p)}</span>
            {why && <span className="small down mix-refused">{why}</span>}
          </div>
        );
      })}
      <div className="mix-bar" role="img" aria-label={`${label.cash} ${Math.round(mix.cash * 100)}%, ${label.bonds.toLowerCase()} ${Math.round(mix.bonds * 100)}%, ${label.stock.toLowerCase()} ${Math.round(mix.stock * 100)}%`}>
        <span className="cash" style={{ width: `${Math.min(100, mix.cash * 100)}%` }} />
        <span className="bonds" style={{ width: `${Math.min(100, mix.bonds * 100)}%` }} />
        <span className="stock" style={{ width: `${Math.min(100, mix.stock * 100)}%` }} />
      </div>
    </fieldset>
  );
}
