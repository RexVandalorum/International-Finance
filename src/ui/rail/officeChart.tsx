import { useLayoutEffect, useRef, useState } from 'react';
import type { TrendPoint, Unit } from '../../sim/rail/officeBooks';
import { FINE, SAY, SHORT } from './officeFigures';

// The Office's two pictures: ranked bars for the parts of a figure, and a line
// for its months. Each has one ink of its own, and what it is set beside is
// drawn in the soft ink, broken, so the two are told apart without color.

export interface Bar { key: string; label: string; tip: string; value: number; beside?: number; open?: () => void; rest?: boolean }

/** Bars from one line, which is nothing unless told otherwise, longest scale shared. Losses run to the left of it. */
export function Bars({ bars, say, besideName, signed, from: base = 0 }: { bars: Bar[]; say: (n: number) => string; besideName?: string; signed?: boolean; from?: number }) {
  const all = bars.flatMap((b) => [b.value, b.beside ?? base]);
  const lo = Math.min(base, ...all);
  const hi = Math.max(base, ...all);
  const span = hi - lo || 1;
  const at = (x: number) => ((x - lo) / span) * 100;
  return (
    <div className="office-bars" role="list" aria-label="The largest lines, as bars">
      {bars.map((b) => {
        const from = Math.min(at(base), at(b.value));
        const width = Math.abs(at(b.value) - at(base));
        const inner = (
          <>
            <span className="office-bar-name">{b.label}</span>
            <span className="office-bar-track" aria-hidden="true">
              <span className={`office-bar${b.rest ? ' rest' : ''}${signed && b.value < 0 ? ' loss' : b.value < base ? ' under' : ''}`} style={{ left: `${from}%`, width: `${width}%` }} />
              {b.beside !== undefined && <span className="office-bar-was" style={{ left: `${at(b.beside)}%` }} />}
              {lo < base && <span className="office-bar-zero" style={{ left: `${at(base)}%` }} />}
            </span>
            <span className="office-bar-sum">{say(b.value)}</span>
          </>
        );
        return (
          <div key={b.key} role="listitem">
            {b.open ? <button type="button" className="office-bar-row" data-tip={b.tip} onClick={b.open}>{inner}</button> : <div className="office-bar-row" data-tip={b.tip}>{inner}</div>}
          </div>
        );
      })}
      {besideName && bars.some((b) => b.beside !== undefined) && <p className="office-key"><span className="office-key-was" aria-hidden="true" /> {besideName}</p>}
    </div>
  );
}

/** Round steps for a scale of about four lines. */
function steps(lo: number, hi: number): number[] {
  const span = hi - lo || Math.abs(hi) || 1;
  const rough = span / 4;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * unit).find((x) => x >= rough)!;
  const out: number[] = [];
  for (let x = Math.ceil(lo / step) * step; x <= hi + step * 1e-6; x += step) out.push(Math.abs(x) < step * 1e-6 ? 0 : x);
  return out;
}

/** The width a picture has to be drawn in. */
export function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setWidth(Math.max(220, Math.round(el.clientWidth)));
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [box, width];
}

export interface LinePoint { key: string; label: string; short: string; value: number; beside?: number; within?: boolean; open?: () => void }

/** A line of months or years. The ones in the period stand on a shaded ground when the line runs longer than it. */
export function Line({ points, name, besideName, height = 230, unit = 'money' }: { points: LinePoint[]; name: string; besideName?: string; height?: number; unit?: Unit }) {
  const say = SAY[unit];
  const [box, width] = useWidth();
  const [over, setOver] = useState<number | null>(null);
  const beside = points.some((p) => p.beside !== undefined);
  const values = points.flatMap((p) => (p.beside === undefined ? [p.value] : [p.value, p.beside]));
  // A line that never comes near nothing keeps its own scale; one that does shows where nothing is.
  const top = Math.max(...values);
  const low = Math.min(...values);
  const near = low >= 0 && low < top * 0.5 ? 0 : low;
  const pad = (top - near || Math.abs(top) || 1) * 0.06;
  const lo = near === 0 ? 0 : near - pad;
  const hi = top + pad;
  const ticks = steps(lo, hi);
  // A line that hardly moves needs its dollars in full, or every step of the scale would read the same.
  const short = ticks.map(SHORT[unit]);
  const scale = new Set(short).size === short.length ? short : ticks.map(FINE[unit]);
  const m = { l: scale === short ? 58 : Math.max(58, ...scale.map((t) => t.length * 6.4 + 10)), r: 14, t: 10, b: 24 };
  const x = (i: number) => m.l + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (width - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo || 1)) * (height - m.t - m.b);
  const path = (f: (p: LinePoint) => number | undefined) => points.map((p, i) => ({ v: f(p), i })).filter((p) => p.v !== undefined).map((p, n) => `${n ? 'L' : 'M'}${x(p.i).toFixed(1)} ${y(p.v!).toFixed(1)}`).join('');
  const half = points.length > 1 ? (x(1) - x(0)) / 2 : (width - m.l - m.r) / 2;
  // The months of the period, where the line runs longer than it does.
  const first = points.findIndex((p) => p.within);
  const last = points.findLastIndex((p) => p.within);
  const ground = first >= 0 && last - first + 1 < points.length ? [Math.max(m.l, x(first) - half), Math.min(width - m.r, x(last) + half)] : undefined;
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor((width - m.l - m.r) / 62))));
  const shown = over !== null ? points[over] : undefined;
  return (
    <div className="office-line" ref={box} onPointerLeave={() => setOver(null)}>
      <svg width={width} height={height} role="img" aria-label={`${name}, ${points[0]?.label} to ${points.at(-1)?.label}, from ${say(points[0]?.value ?? 0)} to ${say(points.at(-1)?.value ?? 0)}`}>
        {ground && <rect className="office-within" x={ground[0]} y={m.t} width={ground[1]! - ground[0]!} height={height - m.t - m.b} />}
        {ticks.map((t, i) => (
          <g key={t}>
            <line className={t === 0 ? 'office-zero' : 'office-grid'} x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} />
            <text className="office-tick" x={m.l - 6} y={y(t)} dy="0.32em" textAnchor="end">{scale[i]}</text>
          </g>
        ))}
        {points.map((p, i) => i % every === 0 && <text key={p.key} className="office-tick" x={x(i)} y={height - 6} textAnchor={i === points.length - 1 && i > 0 ? 'end' : 'middle'}>{p.short}</text>)}
        {beside && <path className="office-was" d={path((p) => p.beside)} />}
        <path className="office-now" d={path((p) => p.value)} />
        {points.length <= 13 && points.map((p, i) => <circle key={p.key} className="office-dot" cx={x(i)} cy={y(p.value)} r={3.5} />)}
        {over !== null && shown && (
          <g aria-hidden="true">
            <line className="office-cross" x1={x(over)} x2={x(over)} y1={m.t} y2={height - m.b} />
            <circle className="office-dot" cx={x(over)} cy={y(shown.value)} r={4.5} />
            {shown.beside !== undefined && <circle className="office-dot was" cx={x(over)} cy={y(shown.beside)} r={4} />}
          </g>
        )}
        {points.map((p, i) => (
          <rect key={p.key} className={p.open ? 'office-hit opens' : 'office-hit'} x={x(i) - half} y={0} width={Math.max(4, half * 2)} height={height}
            onPointerEnter={() => setOver(i)} onClick={p.open} />
        ))}
      </svg>
      {shown && over !== null && (
        <div className="office-tag" style={{ left: `${Math.min(Math.max(x(over), 70), width - 70)}px` }} aria-hidden="true">
          <strong>{shown.label}</strong>
          <span>{say(shown.value)}</span>
          {shown.beside !== undefined && <span className="quiet">{besideName} {say(shown.beside)}</span>}
        </div>
      )}
      {beside && <p className="office-key"><span className="office-key-now" aria-hidden="true" /> {name} <span className="office-key-was line" aria-hidden="true" /> {besideName}</p>}
    </div>
  );
}

/** "Dec 1871" under a line, from the point's own month. */
export const shortMonth = (label: string): string => label.replace(/^([A-Z][a-z]{2})[a-z]* (\d{2})(\d{2})$/, '$1 ’$3');
export const trendPoints = (trend: TrendPoint[], open?: (month: number) => void): LinePoint[] =>
  trend.map((p) => ({ key: String(p.month), label: p.label, short: shortMonth(p.label), value: p.value, within: p.within, ...(open && !p.shut ? { open: () => open(p.month) } : {}) }));
