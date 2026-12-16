import { useState, type ReactNode } from 'react';
import { Icon } from './Icons';
import { MONTH_NAMES } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';

// Bonds as tiles: one tile for each lender's offer, or each issue the road
// owes. The tile shows who, the rate and when it falls due; a click opens it
// across the row with the rest of the terms.

export const dueWord = (due?: { year: number; month: number }) => due ? `${MONTH_NAMES[due.month - 1]!.slice(0, 3)} ${due.year}` : 'Various dates';

export interface BondTileProps {
  id: string;
  name: string;
  rate: number;
  due?: { year: number; month: number };
  /** The sum, where the tile is for an issue owed. */
  amount?: number;
  /** Grey: the lender won't, with its reason as the tooltip. */
  off?: string | null;
  /** A short tooltip on the head. */
  tip?: string;
  /** Always on the tile, under the head: the call-in menu. */
  foot?: ReactNode;
  /** What the tile shows when opened. */
  more: ReactNode;
}

/** The row of bond tiles; the open one stretches across the row. */
export function BondTiles({ tiles, label }: { tiles: BondTileProps[]; label: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="bond-tiles" role="group" aria-label={label}>
      {tiles.map((t) => {
        const isOpen = open === t.id;
        return (
          <section key={t.id} className={`bond-tile${isOpen ? ' open' : ''}${t.off ? ' off' : ''}`}>
            <button type="button" className="bond-tile-head" aria-expanded={isOpen} data-tip={t.off ?? t.tip}
              onClick={() => setOpen(isOpen ? null : t.id)}>
              <Icon name="bonds" size={15} />
              <span className="bond-tile-name">{t.name}</span>
              {t.amount !== undefined && <span className="bond-tile-amount num">{formatDollars(t.amount)}</span>}
              <span className="bond-tile-rate num">{t.off ? '—' : formatPct(t.rate, 1)}</span>
              <span className="bond-tile-due small quiet">{t.off ? 'No offer' : t.due ? `Due ${dueWord(t.due)}` : dueWord(t.due)}</span>
            </button>
            {t.foot && <div className="bond-tile-foot">{t.foot}</div>}
            {isOpen && <div className="bond-tile-more">{t.more}</div>}
          </section>
        );
      })}
    </div>
  );
}

/** The terms, as a two-column table. Null rows are left out. */
export function Terms({ rows }: { rows: ([string, ReactNode] | null | false)[] }) {
  return (
    <table className="kv bond-terms">
      <tbody>
        {rows.filter((r): r is [string, ReactNode] => !!r).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
      </tbody>
    </table>
  );
}
