import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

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
