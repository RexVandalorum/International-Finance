import { Fragment, useState } from 'react';
import { groupTotals, infrastructureOf } from '../../sim/rail/infrastructure';
import type { Network } from '../../sim/rail/network';
import type { RailGameState } from '../../sim/rail/railGame';
import { formatDollarsCompact } from '../format';
import type { Selection } from './selection';

// The road's infrastructure as a sheet: one row a kind, how many, their state,
// upkeep and what they bring in. Click a kind to see each piece and where it is.

const money = (n: number | null) => (n === null ? '—' : formatDollarsCompact(n));
const cond = (x: number) => `${Math.round(x * 100)}`;
const LINE_TIP = 'Kept up with the track';

export function InfrastructureSheet({ network, game, railroad, onSelect }: { network: Network; game: RailGameState; railroad: string; onSelect: (s: Selection) => void }) {
  const groups = infrastructureOf(game, network, railroad);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) => setOpen((o) => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });
  if (!groups.length) return <p className="quiet small">Nothing built yet.</p>;
  const totals = groups.map(groupTotals);
  const all = {
    count: totals.reduce((s, t) => s + t.count, 0),
    upkeep: totals.reduce((s, t) => s + (t.upkeep ?? 0), 0),
    gain: totals.reduce((s, t) => s + (t.gain ?? 0), 0),
  };
  return (
    <div className="table-scroll sheet-scroll">
      <table className="sheet infra-sheet">
        <thead>
          <tr>
            <th scope="col">Type</th>
            <th scope="col" className="num" data-tip="How many">No.</th>
            <th scope="col" className="num" data-tip="Condition, of 100">Cond.</th>
            <th scope="col" className="num" data-tip="Upkeep a year">Upkeep</th>
            <th scope="col" className="num" data-tip="Business it brings or running costs it saves, a year">Benefit</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g, i) => {
            const t = totals[i]!;
            const isOpen = open.has(g.id);
            return (
              <Fragment key={g.id}>
                <tr className={`infra-group${isOpen ? ' open' : ''}`} onClick={() => toggle(g.id)}>
                  <th scope="row" data-tip={g.tip}>
                    <button type="button" className="link infra-toggle" aria-expanded={isOpen} onClick={(e) => { e.stopPropagation(); toggle(g.id); }}>
                      <span className="infra-caret" aria-hidden>{isOpen ? '▾' : '▸'}</span>{g.label}
                    </button>
                  </th>
                  <td className="num">{t.count}</td>
                  <td className={`num${t.condition < 0.6 ? ' down' : ''}`}>{cond(t.condition)}</td>
                  <td className="num" data-tip={t.upkeep === null ? LINE_TIP : undefined}>{money(t.upkeep)}</td>
                  <td className="num">{money(t.gain)}</td>
                </tr>
                {isOpen && g.pieces.map((p) => (
                  <tr key={p.key} className="infra-piece">
                    <th scope="row">{p.city ? <button type="button" className="link" onClick={() => onSelect({ kind: 'city', id: p.city! })}>{p.where}</button> : p.where}</th>
                    <td />
                    <td className={`num${p.condition < 0.6 ? ' down' : ''}`} data-tip={p.note}>{cond(p.condition)}</td>
                    <td className="num" data-tip={p.upkeep === null ? LINE_TIP : undefined}>{money(p.upkeep)}</td>
                    <td className="num">{money(p.gain)}</td>
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">In all</th>
            <td className="num">{all.count}</td>
            <td />
            <td className="num">{formatDollarsCompact(all.upkeep)}</td>
            <td className="num">{formatDollarsCompact(all.gain)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
