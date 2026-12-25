import { Fragment } from 'react';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { isBritain } from '../../sim/rail/era';
import { creditFollowsEarnings } from '../../sim/rail/credit';
import { col, type ColId } from './shareColumns';
import { addCompare, MAX_COMPARE, removeCompare, useCompare } from './compare';
import { Swatch } from './RailDetail';
import { baronColor, type Selection } from './selection';

/** The figures set side by side, in groups that keep your own money apart from the company's. */
const GROUPS: { title: string; tip: string; rows: { id: ColId; best?: 'high' | 'low' }[] }[] = [
  { title: 'Shares', tip: 'The market’s figures for the stock', rows: [
    { id: 'price' }, { id: 'change', best: 'high' }, { id: 'year', best: 'high' }, { id: 'trend' },
    { id: 'pe', best: 'low' }, { id: 'dividend', best: 'high' }, { id: 'yield', best: 'high' }, { id: 'cap' }, { id: 'float' },
  ] },
  { title: 'Earned, last 12 months', tip: 'Actual results from the company’s books, not estimates. Revenue is gross, before working expenses. Net is after interest', rows: [
    { id: 'gross', best: 'high' }, { id: 'net', best: 'high' }, { id: 'ratio', best: 'low' }, { id: 'eps', best: 'high' },
    { id: 'perMile', best: 'high' }, { id: 'cover', best: 'high' },
  ] },
  { title: 'The company’s money', tip: 'The road’s own treasury and debts, not yours', rows: [
    { id: 'treasury', best: 'high' }, { id: 'bonds', best: 'low' }, { id: 'interest', best: 'low' }, { id: 'debtMile', best: 'low' }, { id: 'credit', best: 'low' },
  ] },
  { title: 'The road', tip: 'Who runs it, its length and its state', rows: [{ id: 'owner' }, { id: 'miles' }, { id: 'condition', best: 'high' }] },
  { title: 'Your own position', tip: 'Your own shares in each road, paid for from your own pocket', rows: [{ id: 'held' }, { id: 'value' }, { id: 'stake' }, { id: 'gain' }] },
];

/** Up to four railroads side by side, the best figure in each row marked. */
export function CompareRoads({ network, game, act, onSelect }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
}) {
  const { ids: kept } = useCompare();
  const ids = kept.filter((id) => network.railroads.has(id) && game.companies[id]);
  const british = isBritain(game.scenarioId);
  const word = british ? 'railway' : 'railroad';
  const others = [...network.scenario.railroads].filter((r) => !ids.includes(r.id) && game.companies[r.id] && !game.companies[r.id]!.crown).sort((a, b) => a.short.localeCompare(b.short));
  const ctx = (id: string) => ({ game, network, r: network.railroads.get(id)!, c: game.companies[id]!, act });
  const bestOf = (id: ColId, best: 'high' | 'low' | undefined): string | null => {
    if (!best || ids.length < 2) return null;
    const vals = ids.map((r) => ({ r, v: col(id).value(ctx(r)) as number })).filter((x) => Number.isFinite(x.v));
    if (vals.length < 2 || vals.every((x) => x.v === vals[0]!.v)) return null;
    return vals.reduce((a, b) => ((best === 'high' ? b.v > a.v : b.v < a.v) ? b : a)).r;
  };
  const adder = ids.length < MAX_COMPARE && (
    <select className="compare-add" aria-label={`Add a ${word}`} value="" onChange={(e) => e.target.value && addCompare(e.target.value)}>
      <option value="">Add a {word}…</option>
      {others.map((r) => <option key={r.id} value={r.id}>{r.short}</option>)}
    </select>
  );
  if (!ids.length) return <div className="compare-empty">{adder}</div>;
  return (
    <div className="table-scroll compare-scroll">
      <table className="market-table compare-table" aria-label={`${british ? 'Railways' : 'Railroads'} compared`}>
        <thead>
          <tr>
            <th scope="col" className="compare-corner">{adder}</th>
            {ids.map((id) => {
              const r = network.railroads.get(id)!;
              return (
                <th key={id} scope="col" className="num">
                  <span className="compare-road">
                    <Swatch color={baronColor(network, game.companies[id]!.controller)} />
                    <button type="button" className="link" data-tip={`Open the ${r.short}’s window`} onClick={() => onSelect({ kind: 'railroad', id })}>{r.short}</button>
                    <button type="button" className="link compare-x" aria-label={`Take the ${r.short} out`} data-tip="Take it out" onClick={() => removeCompare(id)}>×</button>
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {GROUPS.map((g) => (
            <Fragment key={g.title}>
              <tr className="group-row"><th scope="rowgroup" colSpan={ids.length + 1}><span data-tip={g.tip}>{g.title}</span></th></tr>
              {g.rows.filter(({ id }) => id !== 'credit' || creditFollowsEarnings(game)).map(({ id, best }) => {
                const k = col(id);
                const top = bestOf(id, best);
                return (
                  <tr key={id}>
                    <th scope="row" data-tip={k.tip}>{k.label}</th>
                    {ids.map((r) => {
                      const x = ctx(r);
                      return (
                        <td key={r} className={`${k.text ? '' : 'num '}${k.cls?.(x) ?? ''}${top === r ? ' compare-best' : ''}`} data-tip={top === r ? (best === 'low' ? 'Lowest here, which is best' : 'Highest here') : undefined}>
                          {k.show(x)}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
