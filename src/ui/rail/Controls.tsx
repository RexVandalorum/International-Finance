import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

// Small controls shared by the share list and the Exchange: a stepper for the
// size of a trade, and one menu for the views of a table.

/** − and + either side of the size of a trade, stepping through the sizes allowed. */
export function LotStepper({ sizes, value, set, label, tip }: { sizes: number[]; value: number; set: (n: number) => void; label: string; tip: string }) {
  const i = Math.max(0, sizes.indexOf(value));
  return (
    <span className="lot-stepper" role="group" aria-label={label} data-tip={tip}>
      <button type="button" aria-label={`Smaller, ${sizes[i - 1]?.toLocaleString('en-US') ?? 'none'}`} disabled={i === 0} onClick={() => set(sizes[i - 1]!)}>−</button>
      <output aria-live="polite">{value.toLocaleString('en-US')}</output>
      <button type="button" aria-label={`Larger, ${sizes[i + 1]?.toLocaleString('en-US') ?? 'none'}`} disabled={i === sizes.length - 1} onClick={() => set(sizes[i + 1]!)}>+</button>
    </span>
  );
}

export interface ViewChoice {
  id: string;
  name: string;
  /** The number key it is pinned to, if any. */
  key?: string;
}

/** A table's views as a row of buttons: pick one, make a new one, or change the one you are on. */
export function ViewMenu({ views, current, pick, onNew, onEdit, editing }: {
  views: ViewChoice[]; current: string; pick: (id: string) => void;
  onNew?: () => void; onEdit?: () => void; editing?: boolean;
}) {
  return (
    <span className="view-bar" role="group" aria-label="Views of the list">
      <span className="label" data-tip="Views, the columns shown">View</span>
      {views.map((v) => (
        <button key={v.id} type="button" className={v.id === current ? 'chip active' : 'chip'} aria-pressed={v.id === current} onClick={() => pick(v.id)}>
          {v.name}{v.key && <kbd>{v.key}</kbd>}
        </button>
      ))}
      {onNew && <button type="button" className="link small" data-tip="Make a view of your own and choose its columns" onClick={onNew}>+ New view</button>}
      {onEdit && <button type="button" className="link small" aria-expanded={!!editing} onClick={onEdit}>{editing ? 'Done' : 'Edit this view'}</button>}
    </span>
  );
}

const foldKey = (id: string) => `international-finance:rail:fold:${id}`;

/** A section's fold, remembered between visits; `shut` is how it starts the first time. */
export function useFold(id: string, shut: boolean): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    try {
      const s = localStorage.getItem(foldKey(id));
      return s === null ? shut : s === '1';
    } catch {
      return shut;
    }
  });
  return [v, (n: boolean) => {
    setV(n);
    try {
      localStorage.setItem(foldKey(id), n ? '1' : '0');
    } catch {
      // Lasts for this visit.
    }
  }];
}

/** A section heading that folds the section away, with a line of summary while it is shut. */
export function FoldHead({ shut, setShut, title, sum, help, id }: { shut: boolean; setShut: (v: boolean) => void; title: ReactNode; sum?: ReactNode; help?: ReactNode; id?: string }) {
  return (
    <h2 className="fold-head" id={id}>
      <button type="button" className="fold-toggle" aria-expanded={!shut} onClick={() => setShut(!shut)}>
        <span aria-hidden="true">{shut ? '▸' : '▾'}</span> {title}
      </button>
      {help}
      {shut && sum && <span className="fold-sum quiet small">{sum}</span>}
    </h2>
  );
}

/** One section a drawer's jump bar can take you to: found by a selector inside the drawer. */
export interface Jump { icon: IconName; label: string; sel: string }

/** A row of section icons at the top of a long drawer: one click scrolls to that section. Sections not on the page are left out. */
export function JumpBar({ jumps }: { jumps: Jump[] }) {
  const ref = useRef<HTMLElement>(null);
  const [present, setPresent] = useState('');
  const root = () => ref.current?.closest('.drawer');
  useEffect(() => {
    const r = root();
    if (!r) return;
    const k = jumps.filter((j) => r.querySelector(j.sel)).map((j) => j.sel).join('|');
    if (k !== present) setPresent(k);
  });
  const live = jumps.filter((j) => present.split('|').includes(j.sel));
  return (
    <nav ref={ref} className="jump-bar" aria-label="Jump to a section" hidden={live.length < 2}>
      {live.map((j) => (
        <button key={j.sel} type="button" aria-label={j.label} data-tip={`Jump to ${j.label}`}
          onClick={() => root()?.querySelector(j.sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <Icon name={j.icon} size={16} />
        </button>
      ))}
    </nav>
  );
}

export interface ColumnChoice {
  id: string;
  label: string;
  tip: string;
}

/** Name a view of your own, tick its columns and put them in order: the same editor for any table with views. */
export function ColumnViewEditor<V extends { id: string; name: string; cols: string[] }>({ view, all, change, remove }: {
  view: V; all: ColumnChoice[]; change: (v: V) => void; remove: () => void;
}) {
  const label = (id: string) => all.find((c) => c.id === id)?.label ?? id;
  const flip = (id: string) => change({ ...view, cols: view.cols.includes(id) ? view.cols.filter((c) => c !== id) : [...view.cols, id] });
  return (
    <div className="view-editor">
      <div className="view-editor-head">
        <label className="small">Name <input type="text" value={view.name} maxLength={24} onChange={(e) => change({ ...view, name: e.target.value })} /></label>
        <button className="link small down" onClick={remove}>Delete this view</button>
      </div>
      <fieldset className="col-picker">
        <legend data-tip="Tick the columns you want, then drag them into order in the row below">Columns</legend>
        <div className="col-group">
          {all.map((c) => (
            <label key={c.id} className="check small" data-tip={c.tip}>
              <input type="checkbox" checked={view.cols.includes(c.id)} onChange={() => flip(c.id)} /> {c.label}
            </label>
          ))}
        </div>
        {view.cols.length > 1 && <ColumnOrder ids={view.cols} label={label} onOrder={(cols) => change({ ...view, cols })} />}
      </fieldset>
    </div>
  );
}

/** Put a subset of a list into a new order, leaving the others where they were. */
export function reorderWithin<T>(full: T[], order: T[]): T[] {
  const set = new Set(order);
  let k = 0;
  return full.map((x) => (set.has(x) ? order[k++]! : x));
}

/**
 * The columns of a view as a row of blocks, left to right. Drag a block to
 * where it should go; the arrows either side nudge it one place.
 */
export function ColumnOrder({ ids, label, onOrder }: { ids: string[]; label: (id: string) => string; onOrder: (ids: string[]) => void }) {
  const [drag, setDrag] = useState<{ id: string; order: string[]; pointer: number } | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const order = drag?.order ?? ids;
  const nudge = (id: string, by: -1 | 1) => {
    const at = ids.indexOf(id);
    const next = [...ids];
    next.splice(at, 1);
    next.splice(at + by, 0, id);
    onOrder(next);
  };
  const start = (e: ReactPointerEvent<HTMLLIElement>, id: string) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    setDrag({ id, order: ids, pointer: e.pointerId });
  };
  const over = (e: ReactPointerEvent<HTMLLIElement>) => {
    if (!drag || e.pointerId !== drag.pointer || !list.current) return;
    const from = drag.order.indexOf(drag.id);
    const mine = list.current.querySelector<HTMLElement>(`li[data-col="${CSS.escape(drag.id)}"]`)?.getBoundingClientRect();
    for (const li of list.current.querySelectorAll<HTMLElement>('li[data-col]')) {
      const id = li.dataset.col!;
      if (id === drag.id) continue;
      const r = li.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
      const to = drag.order.indexOf(id);
      // On the same line, only once past the middle of the block, so it does not swap back and forth.
      const sameLine = mine && Math.abs(mine.top - r.top) < r.height / 2;
      const mid = (r.left + r.right) / 2;
      if (sameLine && (to > from ? e.clientX < mid : e.clientX > mid)) return;
      const next = [...drag.order];
      next.splice(from, 1);
      next.splice(to, 0, drag.id);
      setDrag({ ...drag, order: next });
      return;
    }
  };
  const end = () => {
    if (!drag) return;
    if (drag.order.some((id, k) => id !== ids[k])) onOrder(drag.order);
    setDrag(null);
  };
  return (
    <ol ref={list} className={`col-order${drag ? ' dragging' : ''}`} aria-label="Order of the columns, left to right">
      {order.map((id, k) => (
        <li key={id} data-col={id} className={drag?.id === id ? 'held' : ''} data-tip={drag ? undefined : 'Drag to move'}
          onPointerDown={(e) => start(e, id)} onPointerMove={over} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
          <button type="button" aria-label={`Move ${label(id)} left`} disabled={k === 0} onClick={() => nudge(id, -1)}>◂</button>
          <span>{label(id)}</span>
          <button type="button" aria-label={`Move ${label(id)} right`} disabled={k === order.length - 1} onClick={() => nudge(id, 1)}>▸</button>
        </li>
      ))}
    </ol>
  );
}
