import { useState, type PointerEvent } from 'react';

// The drawer on the left and the details on the right can be dragged wider
// or narrower by their inner edge. Each width is kept in this browser.

const MIN = 280;

function load(key: string, fallback: number): number {
  try {
    const n = Number(localStorage.getItem(key));
    return n >= MIN ? n : fallback;
  } catch {
    return fallback;
  }
}

/** A panel width the player can drag, remembered between visits. */
export function usePanelWidth(key: string, fallback: number): [number, (w: number) => void] {
  const [w, setW] = useState(() => load(key, fallback));
  const set = (n: number) => {
    const max = Math.max(MIN, (typeof window === 'undefined' ? 1600 : window.innerWidth) - 320);
    const v = Math.round(Math.min(max, Math.max(MIN, n)));
    setW(v);
    try {
      localStorage.setItem(key, String(v));
    } catch {
      // Only a convenience.
    }
  };
  return [w, set];
}

/** The grip on a panel's inner edge. `side` is the panel's side of the screen. */
export function ResizeHandle({ side, width, setWidth, label, reset }: { side: 'left' | 'right'; width: number; setWidth: (w: number) => void; label: string; reset: number }) {
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX;
    const w0 = width;
    const move = (ev: globalThis.PointerEvent) => setWidth(side === 'left' ? w0 + ev.clientX - x0 : w0 - (ev.clientX - x0));
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      document.body.classList.remove('resizing');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    document.body.classList.add('resizing');
  };
  return (
    <div
      className={`resize-handle ${side}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={down}
      onDoubleClick={() => setWidth(reset)}
      title="Drag to resize, or double-click to reset"
      onKeyDown={(e) => {
        const step = e.shiftKey ? 60 : 20;
        if (e.key === 'ArrowLeft') setWidth(width + (side === 'left' ? -step : step));
        if (e.key === 'ArrowRight') setWidth(width + (side === 'left' ? step : -step));
      }}
    />
  );
}
