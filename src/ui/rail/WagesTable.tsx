import { OfficeDoor } from './officeDoor';
import { useState, type ReactNode } from 'react';
import { coin } from '../../sim/rail/money';
import { usualDay, wageTarget } from '../../sim/rail/regionWages';
import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import type { WageParts, WageRow } from '../../sim/rail/wageBook';
import { formatDate } from '../format';
import { Sparkline } from '../Sparkline';
import { Help } from './Icons';
import { ariaSort, nextSort, sortMark, sortRows, useTableSort } from './tableSort';

// What a day's work fetches in each region, and why it is more in one than
// in another.

const pct = (x: number, places = 0) => {
  const n = Math.round(Math.abs(x) * 100 * 10 ** places) / 10 ** places;
  return `${n === 0 ? '' : x > 0 ? '+' : '\u2212'}${n.toFixed(places)}%`;
};

const PARTS: Record<keyof WageParts, [up: string, down: string, tip: string]> = {
  works: ['Hands wanted at the works', 'Hands wanted at the works', 'Works founded here, yours and other men\'s, until the hands have come'],
  building: ['Gangs on new railroads and works', 'Little building', 'Against what is built in an ordinary year'],
  mines: ['Coal and iron selling well', 'Coal and iron selling poorly', 'Miners\' and furnace men\'s pay slides with the price'],
  times: ['Good times', 'Hard times', 'All over the country alike'],
  settled: ['Fewer newcomers to share the work', 'Newcomers who came for the pay', 'Good pay draws people, and they want work themselves'],
};

interface Line { id: string; name: string; row: WageRow; history: number[]; move: number }
const value = (l: Line, key: string): number | string => (key === 'name' ? l.name : key === 'move' ? l.move : l.row.level);

export function WagesTable({ game, bar }: { game: RailGameState; bar: ReactNode }) {
  const [sort, setSort] = useTableSort('international-finance:rail:wages-sort');
  const [open, setOpen] = useState<string | null>(null);
  const book = game.wages;
  const day = usualDay(game);
  const { network } = worldOf(game);
  const lines: Line[] = Object.entries(book?.rows ?? {}).map(([id, row]) => {
    const history = book!.history[id] ?? [];
    return { id, name: network.cities.get(id)?.name ?? id, row, history, move: row.level - (history[Math.max(0, history.length - 13)] ?? row.level) };
  });
  const head = (key: string, label: string, tip: string, num = true) => (
    <th scope="col" className={num ? 'num' : ''} aria-sort={ariaSort(sort, key)}>
      <button type="button" className="sort-head" data-tip={tip} onClick={() => setSort(nextSort(sort, key, !num, !num))}>{label}{sortMark(sort, key)}</button>
    </th>
  );
  const tone = (x: number) => (Math.round(x * 100) > 0 ? 'up' : Math.round(x * 100) < 0 ? 'down' : 'quiet');
  return (
    <section className="panel goods">
      <h2 data-tip={book ? `A laborer's day at the end of ${formatDate(book.year, book.month)}` : 'A laborer\'s day'}>Wages by Region<Help topic="regionWages" /></h2>
      {bar}
      {!book && <p className="quiet">The first count of the wages comes at the end of the month.</p>}
      {book && (
        <table className="accounts goods-table">
          <thead>
            <tr>
              {head('name', 'Region', 'Each town belongs to the center nearest to it', false)}
              {head('level', 'A day', `What a laborer earns. The country's usual is ${coin(day, 2)}`)}
              {head('usual', 'On usual', 'Against the country\'s usual wage')}
              {head('move', 'Year', 'The change over the last year')}
              <th scope="col"><span data-tip="Up to two years of wages">Trend</span></th>
            </tr>
          </thead>
          <tbody>
            {sortRows(lines, sort, value).map((l) => {
              const shown = open === l.id;
              return [
                <tr key={l.id} className={shown ? 'open' : ''}>
                  <td><button type="button" className="link" aria-expanded={shown} onClick={() => setOpen(shown ? null : l.id)}>{l.name}</button></td>
                  <td className="num"><strong><OfficeDoor to={{ path: [{ k: 'markets' }, { k: 'good', id: 'wages' }, { k: 'region', id: l.id }], period: { unit: 'month' } }}>{coin(day * l.row.level, 2)}</OfficeDoor></strong></td>
                  <td className={`num ${tone(l.row.level - 1)}`}>{pct(l.row.level - 1)}</td>
                  <td className={`num ${tone(l.move)}`}>{pct(l.move)}</td>
                  <td><Sparkline values={l.history} width={64} height={18} label={`${l.name}, wages over ${l.history.length} months`} /></td>
                </tr>,
                shown && <tr key={`${l.id}-more`} className="goods-more"><td colSpan={5}><Why row={l.row} day={day} /></td></tr>,
              ];
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

/** What moves a region's wage, and where it is heading. */
function Why({ row, day }: { row: WageRow; day: number }) {
  const parts = (Object.keys(PARTS) as (keyof WageParts)[]).filter((k) => Math.abs(row[k]) >= 0.0005).sort((a, b) => Math.abs(row[b]) - Math.abs(row[a]));
  return (
    <dl className="goods-ledger">
      {parts.map((k) => <div key={k}><dt data-tip={PARTS[k][2]}>{PARTS[k][row[k] > 0 ? 0 : 1]}</dt><dd>{pct(row[k], 1)}</dd></div>)}
      <div className="total"><dt data-tip="A wage climbs over most of a year and falls more slowly">Heading for</dt><dd>{coin(day * wageTarget(row), 2)}</dd></div>
    </dl>
  );
}
