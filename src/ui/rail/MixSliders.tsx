import { useState, type ReactNode } from 'react';
import { Icon } from './Icons';

// Cash, bonds and shares, each a slider with a lock: the same control pays for
// new construction and for a merger. Each slider moves on its own, and the
// picker warns until the three come to the whole.

export type MixPart = 'cash' | 'bonds' | 'stock';
export type Mix = Record<MixPart, number>;
export const MIX_PARTS: MixPart[] = ['cash', 'bonds', 'stock'];
/** The width of a slider's dot in pixels, for placing a limit's line where the dot's centre would stand. */
const MIX_THUMB = 16;

/** The three parts together, in whole per cent. */
export function mixTotal(mix: Mix): number {
  return Math.round((mix.cash + mix.bonds + mix.stock) * 100);
}

/** Whether a mix pays the whole, no more and no less. */
export function wholeMix(mix: Mix): boolean {
  return mixTotal(mix) === 100;
}

/** Move one part to a share of the whole, leaving the others where they are. A held part does not move. */
export function moveMix<M extends Mix>(mix: M, part: MixPart, value: number, held: (p: MixPart) => boolean): M {
  if (held(part)) return mix;
  return { ...mix, [part]: Math.max(0, Math.min(1, value)) } as M;
}

/**
 * The three sliders with their locks and the bar beneath. What each part comes to sits under its slider, or a refusal
 * in its place, in a slot of set height. Double-clicking a slider locks or unlocks it, as its lock button does.
 */
export function MixSliders<M extends Mix>({ mix, setMix, label, note, refusal, limit, barred, legend, legendTip, whole, wholeName, className = '' }: {
  mix: M; setMix: (m: M) => void;
  label: Record<MixPart, string>;
  /** What the part comes to, on a line under its slider. */
  note: (p: MixPart) => ReactNode;
  refusal?: (p: MixPart) => ReactNode;
  /** The most of the whole a part can take, as a share: marked by a small line on its slider. Null where there is no limit. */
  limit?: (p: MixPart) => number | null;
  /** A part that cannot be used at all: it stays where it is and cannot be locked. */
  barred?: (p: MixPart) => boolean;
  legend: string; legendTip?: string;
  /** What the sliders divide, for screen readers: "the bill", "the price". */
  whole: string;
  /** What must come to 100%, opening the warning: "The contract", "The offer". */
  wholeName: string;
  className?: string;
}) {
  const [locked, setLocked] = useState<Record<MixPart, boolean>>({ cash: false, bonds: false, stock: false });
  const held = (p: MixPart) => locked[p] || !!barred?.(p);
  const toggle = (p: MixPart) => { if (!barred?.(p)) setLocked({ ...locked, [p]: !locked[p] }); };
  const total = mixTotal(mix);
  const off = total !== 100;
  // Past the whole, the bar shows each part's share of what was asked, with the warning beneath.
  const scale = Math.max(100, total) / 100;
  return (
    <fieldset className={`mix-picker${off ? ' mix-off' : ''} ${className}`.trim()}>
      <legend data-tip={legendTip}>{legend}</legend>
      {MIX_PARTS.map((p) => {
        const why = refusal?.(p);
        const said = note(p);
        const most = limit?.(p);
        const cap = most != null && most > 0 && most < 1 ? most : null;
        return (
          <div key={p} className={`mix-row mix-${p}${mix[p] > 0 ? '' : ' off'}${locked[p] ? ' locked' : ''}`}>
            <span className="mix-label small">
              <button type="button" className={`mix-lock${locked[p] ? ' on' : ''}`} aria-pressed={locked[p]} disabled={!!barred?.(p)}
                aria-label={`${locked[p] ? 'Unlock' : 'Lock'} ${label[p].toLowerCase()}`} data-tip={locked[p] ? `Locked at ${Math.round(mix[p] * 100)}%. Press or double-click the slider to let it move.` : 'Lock it where it is. Double-clicking the slider does the same.'}
                onClick={() => toggle(p)}>
                <Icon name={locked[p] ? 'lock' : 'unlock'} size={13} />
              </button>
              {label[p]}
            </span>
            <span className="mix-slide">
              <input type="range" min={0} max={100} step={5} aria-label={`${label[p]}, percent of ${whole}`} disabled={!!barred?.(p)} aria-readonly={locked[p] || undefined}
                value={Math.round(mix[p] * 100)}
                onChange={(e) => setMix(moveMix(mix, p, Number(e.target.value) / 100, held))}
                onDoubleClick={() => toggle(p)} />
              {cap !== null && (
                <span className="mix-cap" aria-hidden="true"
                  style={{ left: `calc(${cap * 100}% + ${(0.5 - cap) * MIX_THUMB}px)` }} />
              )}
            </span>
            <span className="mix-pct">{Math.round(mix[p] * 100)}%</span>
            {/* One slot of set height for what the part comes to or why it is refused, so the picker keeps its size as the sliders move. */}
            <span className={`small mix-note ${why ? 'down mix-refused' : 'quiet'}`} data-tip={typeof (why || said) === 'string' ? (why || said) as string : undefined}>{why || said || null}</span>
          </div>
        );
      })}
      <div className="mix-bar" role="img" aria-label={`${label.cash} ${Math.round(mix.cash * 100)}%, ${label.bonds.toLowerCase()} ${Math.round(mix.bonds * 100)}%, ${label.stock.toLowerCase()} ${Math.round(mix.stock * 100)}%`}>
        {MIX_PARTS.map((p) => <span key={p} className={p} style={{ width: `${(mix[p] * 100) / scale}%` }} />)}
      </div>
      {/* The warning keeps its line when there is nothing to warn of, so the picker does not grow when the parts stop coming to the whole. */}
      <p className="small down mix-warn" role="status">{off ? `${wholeName} needs to equal 100%. It comes to ${total}% now.` : null}</p>
    </fieldset>
  );
}
