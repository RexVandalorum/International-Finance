import type { ReactNode } from 'react';

export interface Slice { key: string; label: string; value: number; color: string; tip: string }

/** A ring of slices with a key beside it. Hover a slice or its key line for the tip. */
export function PieChart({ title, titleTip, slices, center, caption, label }: {
  title: string; titleTip?: string; slices: Slice[]; center?: ReactNode; caption?: ReactNode; label: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const R = 40;
  const r = 24;
  let at = -Math.PI / 2;
  const arcs = slices.map((s) => {
    const sweep = (s.value / total) * Math.PI * 2;
    const a0 = at;
    const a1 = at + Math.min(sweep, Math.PI * 2 - 1e-4);
    at += sweep;
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad: number, a: number) => `${(50 + rad * Math.cos(a)).toFixed(2)} ${(50 + rad * Math.sin(a)).toFixed(2)}`;
    return { s, d: `M ${p(R, a0)} A ${R} ${R} 0 ${big} 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 ${big} 0 ${p(r, a0)} Z` };
  });
  return (
    <figure className="pie-chart">
      <figcaption><h3 data-tip={titleTip}>{title}</h3></figcaption>
      <div className="pie-body">
        <span className="pie-ring">
          <svg viewBox="0 0 100 100" role="img" aria-label={label}>
            {arcs.map(({ s, d }) => <path key={s.key} d={d} fill={s.color} stroke="var(--paper)" strokeWidth="1" data-tip={s.tip} />)}
          </svg>
          {center !== undefined && <span className="pie-center">{center}</span>}
        </span>
        <ul className="pie-key">
          {slices.map((s) => (
            <li key={s.key} data-tip={s.tip}><i style={{ background: s.color }} /><span className="pie-key-label">{s.label}</span><span className="num">{s.value}</span></li>
          ))}
        </ul>
      </div>
      {caption && <p className="pie-caption small">{caption}</p>}
    </figure>
  );
}
