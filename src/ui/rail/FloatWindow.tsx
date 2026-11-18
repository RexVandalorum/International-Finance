import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { park, unpark } from './parked';

// A window that floats over the map: dragged by its title bar, sent to the
// dock when minimised, resized from its corner. It never changes the map's size.

const KEY = 'international-finance:rail:window';

interface Place {
  x: number;
  y: number;
  min: boolean;
}

function load(key: string): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? 'null') as Place | null;
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y, min: !!p.min } : null;
  } catch {
    return null;
  }
}

/** The last wake any window answered, so a new window knows whether it was asked for. */
let seenWake = 0;

export function FloatWindow({ title, onClose, children, wake = 0, storeKey, start, tools, onFront, z, domId }: {
  title: string; onClose: () => void; children: ReactNode;
  /** Small buttons in the title bar, before minimise. */
  tools?: ReactNode;
  /** Called when the window is clicked, to bring it in front of the others. */
  onFront?: () => void;
  /** Its place in the stack of windows. */
  z?: number;
  domId?: string;
  /** Changes whenever something asks to see the window, which unrolls it. */
  wake?: number;
  /** For a second kind of window: where it was left is kept apart from the road window's. */
  storeKey?: string;
  /** Where it first opens, if not at the right. */
  start?: { x: number; y: number };
}) {
  const key = storeKey ? `${KEY}:${storeKey}` : KEY;
  const box = useRef<HTMLElement>(null);
  // A window opened by a click on a name opens unrolled, however the last one was left.
  const [place, setPlace] = useState<Place>(() => {
    const p = load(key) ?? { x: start?.x ?? -1, y: start?.y ?? 12, min: false };
    return wake !== seenWake ? { ...p, min: false } : p;
  });
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  /** Keep the title bar where it can be reached, whatever the screen or the stage has become. */
  const fit = (p: Place): Place => {
    const el = box.current;
    const stage = el?.offsetParent as HTMLElement | null;
    if (!el || !stage) return p;
    const maxX = Math.max(0, stage.clientWidth - 120);
    const maxY = Math.max(0, stage.clientHeight - 40);
    const x = p.x < 0 ? Math.max(0, stage.clientWidth - el.offsetWidth - 12) : Math.min(maxX, Math.max(80 - el.offsetWidth, p.x));
    return { ...p, x, y: Math.min(maxY, Math.max(0, p.y)) };
  };

  useEffect(() => {
    setPlace((p) => fit(p));
    const again = () => setPlace((p) => fit(p));
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, []);
  const woken = useRef(wake);
  useEffect(() => {
    seenWake = wake;
    if (woken.current === wake) return;
    woken.current = wake;
    setPlace((p) => (p.min ? { ...p, min: false } : p));
  }, [wake]);
  // A minimised window waits on the dock, under its title, until it is called back.
  const restore = useCallback(() => setPlace((p) => ({ ...p, min: false })), []);
  useEffect(() => {
    if (place.min) park({ key, title, restore });
    else unpark(key);
  }, [place.min, title, key, restore]);
  useEffect(() => () => unpark(key), [key]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(place));
    } catch {
      // Only a convenience.
    }
  }, [place]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const x = place.x < 0 ? (box.current?.offsetLeft ?? 0) : place.x;
    drag.current = { dx: e.clientX - x, dy: e.clientY - place.y };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d) setPlace((p) => fit({ ...p, x: e.clientX - d.dx, y: e.clientY - d.dy }));
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <aside ref={box} id={domId} onPointerDownCapture={onFront} className={`float-window${storeKey ? ` float-${storeKey}` : ''}${place.min ? ' parked' : ''}`} hidden={place.min} aria-label={title} style={{ ...(place.x < 0 ? { right: 12 } : { left: place.x }), top: place.y, ...(z !== undefined ? { zIndex: z } : {}), maxHeight: `calc(100% - ${place.y + 8}px)` }}>
      <div className="float-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => setPlace((p) => ({ ...p, min: !p.min }))}>
        <span className="float-title">{title}</span>
        {tools && <span className="float-tools">{tools}</span>}
        <button type="button" className="float-min" aria-label={place.min ? 'Restore the window' : 'Send the window to the dock'} data-tip={place.min ? 'Restore' : 'Send to the dock (W)'} onClick={() => setPlace((p) => ({ ...p, min: !p.min }))}>{place.min ? '▢' : '–'}</button>
        <button type="button" aria-label="Close the window" data-tip="Close" onClick={onClose}>×</button>
      </div>
      {!place.min && <div className="float-body">{children}</div>}
    </aside>
  );
}
