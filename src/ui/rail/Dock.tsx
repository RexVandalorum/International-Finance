import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { Network } from '../../sim/rail/network';
import type { RailGameState } from '../../sim/rail/railGame';
import { assignKey, DIGITS, useHotkeys, type KeyTarget } from './hotkeys';
import { Icon } from './Icons';
import { useParked, type Parked } from './parked';
import { baronColor } from './selection';
import { shareViewName } from './shareColumns';

// The dock along the tab row: the roads and views pinned to the number keys on
// the left, the windows sent out of the way on the right. A road is pinned by
// dragging its name here, and unpinned by dragging its chip off or by its ×.

/** What a road's name carries when it is dragged. */
export const ROAD_DRAG = 'application/x-if-road';
const SLOT_DRAG = 'application/x-if-slot';

/** Let a road's name be dragged onto the dock. */
export function roadDrag(id: string) {
  return {
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData(ROAD_DRAG, id);
      e.dataTransfer.setData('text/plain', id);
      e.dataTransfer.effectAllowed = 'copyMove';
    },
  };
}

/** The first number key with nothing on it, counting 1 to 9 and then 0; or '' if all are taken. */
export function freeDigit(keys: Partial<Record<string, KeyTarget>>): string {
  return DIGITS.find((d) => !keys[d]) ?? '';
}

interface Slot {
  digit: string;
  target: KeyTarget;
  label: string;
  tip: string;
  color?: string;
  alert?: string;
}

export function Dock({ network, game, onTarget }: {
  network: Network; game: RailGameState; onTarget: (t: KeyTarget) => void;
}) {
  const keys = useHotkeys();
  const parked = useParked();
  const [over, setOver] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(12);

  // As many chips as the row has room for; the rest wait behind ».
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setRoom(Math.max(1, Math.floor((el.clientWidth - 60) / 118))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const slots: Slot[] = DIGITS.flatMap((d): Slot[] => {
    const t = keys[d];
    if (!t) return [];
    if (t.kind === 'railroad') {
      const rr = network.railroads.get(t.id);
      if (!rr) return [];
      const c = game.companies[t.id];
      const alert = c && c.treasury < 0 ? 'Its treasury is overdrawn' : undefined;
      return [{ digit: d, target: t, label: rr.short, tip: `${rr.name} (${d})${alert ? `. ${alert}` : ''}`, color: baronColor(network, c?.controller), alert }];
    }
    const name = shareViewName(t.id) ?? t.id;
    return [{ digit: d, target: t, label: name, tip: `Share list, ${name} (${d})` }];
  });
  const items = slots.length + parked.length;
  const shown = items > room ? Math.max(0, room - 1) : items;
  const slotsShown = slots.slice(0, shown);
  const parkedShown = parked.slice(0, Math.max(0, shown - slots.length));
  const hiddenSlots = slots.slice(slotsShown.length);
  const hiddenParked = parked.slice(parkedShown.length);

  const accepts = (e: DragEvent) => e.dataTransfer.types.includes(ROAD_DRAG) || e.dataTransfer.types.includes(SLOT_DRAG);
  const drop = (e: DragEvent, onto?: string) => {
    setOver(false);
    if (!accepts(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const road = e.dataTransfer.getData(ROAD_DRAG);
    const from = e.dataTransfer.getData(SLOT_DRAG);
    if (road) {
      if (!network.railroads.has(road)) return;
      const d = onto ?? (DIGITS.find((x) => keys[x]?.kind === 'railroad' && keys[x]?.id === road) || freeDigit(keys));
      if (d) assignKey(d, { kind: 'railroad', id: road });
    } else if (from && onto && from !== onto) {
      // Two chips change places.
      const a = keys[from];
      const b = keys[onto];
      if (!a) return;
      assignKey(onto, a);
      if (b) assignKey(from, b);
    }
  };

  const chip = (s: Slot) => (
    <span key={s.digit} className="dock-chip" draggable
      onDragStart={(e) => { e.dataTransfer.setData(SLOT_DRAG, s.digit); e.dataTransfer.effectAllowed = 'move'; }}
      onDragEnd={(e) => { if (e.dataTransfer.dropEffect === 'none') assignKey(s.digit, null); }}
      onDragOver={(e) => { if (accepts(e)) { e.preventDefault(); e.stopPropagation(); } }}
      onDrop={(e) => drop(e, s.digit)}>
      <button type="button" className="dock-go" data-tip={s.tip} onClick={() => onTarget(s.target)}>
        <kbd>{s.digit}</kbd>
        {s.color && <span className="dock-swatch" style={{ background: s.color }} aria-hidden="true" />}
        <span className="dock-label">{s.label}</span>
        {s.alert && <span className="dock-dot" aria-label={s.alert} />}
      </button>
      <button type="button" className="dock-x" aria-label={`Unpin ${s.label} from ${s.digit}`} data-tip="Unpin" onClick={() => assignKey(s.digit, null)}>×</button>
    </span>
  );
  const parkedChip = (p: Parked) => (
    <span key={p.key} className="dock-chip parked-chip">
      <button type="button" className="dock-go" data-tip={`Bring back ${p.title}`} onClick={p.restore}>
        <Icon name="window" size={14} />
        <span className="dock-label">{p.title}</span>
      </button>
    </span>
  );
  const menuItem = (label: string, run: () => void, key: string, digit?: string) => (
    <button key={key} type="button" role="menuitem" onClick={(e) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; run(); }}>
      {digit ? <kbd>{digit}</kbd> : <Icon name="window" size={14} />} {label}
    </button>
  );

  return (
    <div ref={box} className={`dock${over ? ' drop-here' : ''}`} role="toolbar" aria-label="Dock for pinned roads and parked windows"
      onDragOver={(e) => { if (accepts(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => drop(e)}>
      <div className="dock-row">
        {slotsShown.map(chip)}
        {slots.length === 0 && <span className="dock-hint" role="note" tabIndex={0} aria-label="Drag a road here to pin it to a number key" data-tip="Drag a road here to pin it to a number key, or select a road and press Shift with a number"><Icon name="pin" size={14} /></span>}
        {parkedShown.length > 0 && <span className="dock-rule" aria-hidden="true" />}
        {parkedShown.map(parkedChip)}
        {shown < items && (
          <details className="dock-more">
            <summary data-tip={`${items - shown} more on the dock`} aria-label={`${items - shown} more on the dock`}>»</summary>
            <div className="dock-pop" role="menu">
              {hiddenSlots.map((s) => menuItem(s.label, () => onTarget(s.target), s.digit, s.digit))}
              {hiddenParked.map((p) => menuItem(p.title, p.restore, p.key))}
            </div>
          </details>
        )}
      </div>
      <details className="dock-pinned">
        <summary aria-label="Pinned" data-tip="Pinned"><Icon name="pin" size={14} /> <span className="dock-word">Pinned</span>{items > 0 && <span className="badge-count static">{items}</span>}</summary>
        <div className="dock-pop" role="menu">
          {items === 0 && <p className="quiet small">Select a road and press Shift with a number to pin it.</p>}
          {slots.map((s) => menuItem(s.label, () => onTarget(s.target), s.digit, s.digit))}
          {parked.map((p) => menuItem(p.title, p.restore, p.key))}
        </div>
      </details>
    </div>
  );
}
