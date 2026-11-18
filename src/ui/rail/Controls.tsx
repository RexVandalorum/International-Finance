import { useRef } from 'react';
import { Icon } from './Icons';

// Small controls shared by the share list and the Exchange: a stepper for the
// size of a trade, and one menu for the views of a table.

/** − and + either side of the size of a trade, stepping through the sizes allowed. */
export function LotStepper({ sizes, value, set, label, tip }: { sizes: number[]; value: number; set: (n: number) => void; label: string; tip: string }) {
  const i = Math.max(0, sizes.indexOf(value));
  return (
    <span className="lot-stepper" role="group" aria-label={label} data-tip={tip}>
      <button type="button" aria-label={`Smaller: ${sizes[i - 1]?.toLocaleString('en-US') ?? 'none'}`} disabled={i === 0} onClick={() => set(sizes[i - 1]!)}>−</button>
      <output aria-live="polite">{value.toLocaleString('en-US')}</output>
      <button type="button" aria-label={`Larger: ${sizes[i + 1]?.toLocaleString('en-US') ?? 'none'}`} disabled={i === sizes.length - 1} onClick={() => set(sizes[i + 1]!)}>+</button>
    </span>
  );
}

export interface ViewChoice {
  id: string;
  name: string;
  /** The number key it is pinned to, if any. */
  key?: string;
}

/** One menu for a table's views: pick one, make a new one, or change the one you are on. */
export function ViewMenu({ views, current, pick, onNew, onEdit, editing }: {
  views: ViewChoice[]; current: string; pick: (id: string) => void;
  onNew?: () => void; onEdit?: () => void; editing?: boolean;
}) {
  const box = useRef<HTMLDetailsElement>(null);
  const shut = () => {
    if (box.current) box.current.open = false;
  };
  const now = views.find((v) => v.id === current) ?? views[0]!;
  return (
    <details ref={box} className="view-menu">
      <summary data-tip="Views: the columns shown" aria-label={`View: ${now.name}`}><Icon name="legend" size={14} /> {now.name} <span aria-hidden="true">▾</span></summary>
      <div className="view-pop" role="menu">
        {views.map((v) => (
          <button key={v.id} type="button" role="menuitemradio" aria-checked={v.id === current} className={v.id === current ? 'active' : ''} onClick={() => { pick(v.id); shut(); }}>
            {v.name}{v.key && <kbd>{v.key}</kbd>}
          </button>
        ))}
        {onEdit && <button type="button" role="menuitem" className="view-act" onClick={() => { onEdit(); shut(); }}>{editing ? 'Done editing' : 'Edit this view…'}</button>}
        {onNew && <button type="button" role="menuitem" className="view-act" onClick={() => { onNew(); shut(); }}>+ New view</button>}
      </div>
    </details>
  );
}
