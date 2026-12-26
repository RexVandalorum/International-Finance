import { useMemo } from 'react';
import { costBreakdown, type CostLine, type Department, type Quantity } from '../../sim/rail/costs';
import type { RailGameState } from '../../sim/rail/railGame';
import { coin } from '../../sim/rail/money';
import { formatDollarsCompact, formatPct } from '../format';
import { Help } from './Icons';
import { Tile } from './FinanceTab';
import { booksOf, OfficeDoor, type DoorTo } from './officeDoor';

// The road's working expenses for the last twelve months, under the heads of
// its annual report. Each head opens on its wages and goods; goods bought by
// the unit show what the money bought.

const price = (p: number) => coin(p, p < 10 ? 2 : 0);
const bought = (q: Quantity) => `about ${q.amount.toLocaleString('en-US')} ${q.unit} at ${price(q.price)}`;

export function WorkingExpenses({ game, railroad, miles, mine }: { game: RailGameState; railroad: string; miles: number; mine: boolean }) {
  const b = useMemo(() => costBreakdown(game, railroad), [game, railroad]);
  if (b.months === 0 || b.expenses <= 0) return null;
  const share = (x: number) => x / b.expenses;
  /** Your own roads' heads open in the Statistician's Office. Other roads print no more than the total. */
  const door = (dept: Department, line?: string) => mine && booksOf(railroad, { k: 'expenses' }, { k: 'dept', id: dept }, ...(line ? [{ k: 'cost' as const, id: line }] : []));
  const fuel = b.departments.flatMap((d) => d.lines).find((l) => l.id === 'fuel');
  return (
    <>
      <h3>Working Expenses<Help topic="expenses" /></h3>
      <dl className="fin-tiles">
        <Tile label="Wages" value={formatDollarsCompact(b.wages)} sub={`${formatPct(share(b.wages), 0)} of expenses`} />
        <Tile label="Goods bought" value={formatDollarsCompact(b.goods)} sub="Fuel, rails, ties, oil and the rest" />
        <Tile label="A mile of road" value={miles > 0 ? formatDollarsCompact(b.expenses / miles) : '—'} sub={b.months < 12 ? `over ${b.months} month${b.months === 1 ? '' : 's'}` : 'a year'} />
        {b.men > 0 && <Tile label="Men employed" value={b.men.toLocaleString('en-US')} sub={miles > 0 ? `${(b.men / miles).toFixed(1)} to the mile` : undefined} />}
        {b.men > 0 && <Tile label="Average pay" value={`${coin(b.wages / b.months * 12 / b.men)}`} sub="a man, a year" />}
        {fuel?.quantity && <Tile label="Fuel burned" value={`${fuel.quantity.amount.toLocaleString('en-US')}`} sub={`${fuel.quantity.unit}, ${formatDollarsCompact(fuel.amount)}`} />}
        {b.newPlant !== 0 && <Tile label={b.newPlant > 0 ? 'New plant' : 'Saved making do'} value={formatDollarsCompact(Math.abs(b.newPlant))} sub="Engines, cars and shops, in the upkeep" />}
      </dl>
      <div className="cost-heads">
        {b.departments.map((d) => (
          <details key={d.id} className="cost-head">
            <summary>
              <span className="cost-name">{d.label}</span>
              <span className="num"><OfficeDoor to={door(d.id)}>{formatDollarsCompact(d.amount)}</OfficeDoor></span>
              <span className="num quiet">{formatPct(share(d.amount), 0)}</span>
              <span className="cost-bar" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, share(d.amount) * 100))}%` }} /></span>
            </summary>
            <p className="quiet small">{d.blurb}</p>
            <table className="accounts cost-lines">
              <tbody>
                {d.lines.map((l) => <Line key={l.id} line={l} to={door(d.id, l.id)} />)}
              </tbody>
            </table>
          </details>
        ))}
      </div>
      {b.benefits > 0 && <p className="small">Relief fund, hospital and pensions cost {formatDollarsCompact(b.benefits)} {b.months < 12 ? 'so far' : 'a year'}, paid from the treasury besides the working expenses.</p>}
      {b.months < 12 && <p className="quiet small">The road has run {b.months} month{b.months === 1 ? '' : 's'}; the figures are for that time.</p>}
      {b.works.length > 0 && (
        <p className="quiet small">Works kept up under maintenance of way are {b.works.map((w) => `${w.label.toLowerCase()} at ${w.city}`).join(', ')}.</p>
      )}
    </>
  );
}

function Line({ line: l, to }: { line: CostLine; to: DoorTo | false }) {
  const men = l.crafts?.reduce((s, k) => s + k.headcount, 0) ?? 0;
  return (
    <>
      <tr className={l.wages ? 'cost-wages' : undefined}>
        <th scope="row" data-tip={l.blurb}>
          {l.label}
          {l.wages && <span className="quiet small">{men > 0 ? ` · ${men.toLocaleString('en-US')} men` : ' · wages'}</span>}
          {l.quantity && <span className="quiet small cost-qty">{bought(l.quantity)}</span>}
        </th>
        <td className={`num${l.amount < 0 ? ' up' : ''}`}><OfficeDoor to={to}>{formatDollarsCompact(l.amount)}</OfficeDoor></td>
      </tr>
      {l.crafts?.filter((k) => k.headcount > 0 || k.payroll >= 1).map((k) => (
        <tr key={k.id} className="cost-craft">
          <th scope="row">
            {k.label}
            <span className="quiet small cost-qty">{k.headcount.toLocaleString('en-US')} {k.headcount === 1 ? 'man' : 'men'} at {price(k.dailyPay)} a day</span>
          </th>
          <td className="num">{formatDollarsCompact(k.payroll)}</td>
        </tr>
      ))}
    </>
  );
}
