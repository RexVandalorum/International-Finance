import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactElement } from 'react';

// Columns the player can drag wider or narrower by a grip at the right edge of
// each column's head. The widths are kept between visits under the table's own
// key. Once every shown column has a width the table is laid out to them
// exactly; a double-click on any grip lets the table fit itself again.

const MIN = 36;
const STEP = 16;

type Widths = Record<string, number>;

function load(key: string): Widths {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
    if (v && typeof v === 'object') {
      const out: Widths = {};
      for (const [k, w] of Object.entries(v as Record<string, unknown>)) if (typeof w === 'number' && w >= MIN) out[k] = Math.round(w);
      return out;
    }
  } catch {
    // Nothing kept.
  }
  return {};
}

export interface ColumnWidths {
  /** Props for the table: laid out fixed to the widths once every shown column has one. */
  table: (ids: string[]) => { className: string; style?: CSSProperties };
  /** Props for a column's head cell. */
  head: (id: string) => { 'data-col': string; style?: CSSProperties };
  /** The drag grip to put inside a column's head cell. */
  grip: (id: string, label: string) => ReactElement;
}

export function useColumnWidths(storeKey: string): ColumnWidths {
  const [widths, setWidths] = useState<Widths>(() => load(storeKey));
  const save = (w: Widths) => {
    try {
      if (Object.keys(w).length) localStorage.setItem(storeKey, JSON.stringify(w));
      else localStorage.removeItem(storeKey);
    } catch {
      // Lasts for this visit.
    }
  };
  // Every head in the row as it is drawn now, so the other columns hold still while one moves.
  const measure = (el: Element): Widths => {
    const out: Widths = {};
    el.closest('tr')?.querySelectorAll(':scope > th[data-col]').forEach((th) => {
      out[th.getAttribute('data-col')!] = Math.max(MIN, Math.round(th.getBoundingClientRect().width));
    });
    return out;
  };
  const down = (id: string) => (e: PointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const grip = e.currentTarget;
    const base = { ...widths, ...measure(grip) };
    const start = base[id] ?? MIN;
    const x0 = e.clientX;
    let latest = base;
    setWidths(base);
    grip.setPointerCapture(e.pointerId);
    grip.classList.add('dragging');
    const move = (ev: globalThis.PointerEvent) => {
      latest = { ...base, [id]: Math.max(MIN, Math.round(start + ev.clientX - x0)) };
      setWidths(latest);
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      grip.classList.remove('dragging');
      save(latest);
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  };
  const key = (id: string) => (e: KeyboardEvent<HTMLSpanElement>) => {
    const d = e.key === 'ArrowRight' ? STEP : e.key === 'ArrowLeft' ? -STEP : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const base = { ...widths, ...measure(e.currentTarget) };
    const next = { ...base, [id]: Math.max(MIN, (base[id] ?? MIN) + d) };
    setWidths(next);
    save(next);
  };
  const reset = () => {
    setWidths({});
    save({});
  };
  return {
    table: (ids) => {
      const fixed = ids.length > 0 && ids.every((id) => widths[id]);
      return fixed
        ? { className: 'cols-fixed', style: { tableLayout: 'fixed', width: ids.reduce((s, id) => s + widths[id]!, 0) } }
        : { className: '' };
    },
    head: (id) => {
      const w = widths[id];
      return { 'data-col': id, style: w ? { width: w } : undefined };
    },
    grip: (id, label) => (
      <span key="grip" className="col-grip" role="separator" aria-orientation="vertical" aria-label={`Width of ${label}`} tabIndex={0}
        aria-valuenow={Math.round(widths[id] ?? 0)} aria-valuemin={0} aria-valuemax={1000}
        data-tip="Drag to resize · double-click to fit" onPointerDown={down(id)} onKeyDown={key(id)} onDoubleClick={reset} onClick={(e) => e.stopPropagation()} />
    ),
  };
}
