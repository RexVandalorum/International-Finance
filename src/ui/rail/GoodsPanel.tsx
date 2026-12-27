import { useState, type ReactNode } from 'react';
import { GOOD_LABEL, marketsNow, offMap, ordinaryPrice, regionNotes, type Good, type GoodsRow } from '../../sim/rail/regionMarkets';
import { coin } from '../../sim/rail/money';
import type { Step } from '../../sim/rail/officeBooks';
import { railsPrice } from '../../sim/rail/industry';
import { railIndex, trackPrice } from '../../sim/rail/railPrice';
import { buildPrice } from '../../sim/rail/prices';
import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import { formatDate } from '../format';
import { Sparkline } from '../Sparkline';
import { Help, Icon } from './Icons';
import { pickGood, REGION_PICKS, useGood } from './goodPick';
import { OfficeDoor } from './officeDoor';
import { WagesTable } from './WagesTable';
import { priceTip } from './whyView';
import { ariaSort, nextSort, sortMark, sortRows, useTableSort } from './tableSort';

// The Goods page of the Markets drawer: what grain, coal and iron fetch in
// each part of the country, and what is in store there.

const tonPrice = (p: number) => coin(p, 2);
/** Thousands of tons as tons, to three figures or so. */
const tonsOf = (k: number) => {
  const t = k * 1000;
  const step = t >= 100_000 ? 1000 : t >= 10_000 ? 100 : 10;
  return (Math.round(t / step) * step).toLocaleString('en-US');
};
const signedPct = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x)}%`;

/** The buttons that pick a good or the wages, for this page and for the map. */
export function GoodPicker() {
  const good = useGood();
  return (
    <div className="segmented" role="group" aria-label="Good">
      {REGION_PICKS.map((g) => <button key={g} type="button" className={g === good ? 'active' : ''} aria-pressed={g === good} onClick={() => pickGood(g)}>{g === 'wages' ? 'Wages' : GOOD_LABEL[g]}</button>)}
    </div>
  );
}

/** A region's page of one good in the Statistician's Office. */
const marketOf = (good: Good, region: string): Step[] => [{ k: 'markets' }, { k: 'good', id: good }, { k: 'region', id: region }];

interface Line { id: string; name: string; row: GoodsRow; history: number[]; move: number }

const value = (l: Line, key: string): number | string => (
  key === 'name' ? l.name : key === 'price' ? l.row.price : key === 'move' ? l.move : key === 'store' ? l.row.stock : l.row.inward - l.row.outward
);

/** The Goods page: one good's markets, or what a day's work fetches in each region. */
export function GoodsPanel({ game, onMap, mapOn }: { game: RailGameState; onMap: () => void; mapOn: boolean }) {
  const good = useGood();
  const bar = (tip: string) => (
    <div className="goods-bar">
      <GoodPicker />
      <button type="button" className={`secondary small-button${mapOn ? ' active' : ''}`} aria-pressed={mapOn} data-tip={tip} onClick={onMap}><Icon name="map" /> On the map</button>
    </div>
  );
  return good === 'wages'
    ? <WagesTable game={game} bar={bar('Mark each region\'s wages on the map')} />
    : <GoodTable game={game} good={good} bar={bar('Mark each region\'s price on the map')} />;
}

function GoodTable({ game, good, bar }: { game: RailGameState; good: Good; bar: ReactNode }) {
  const [sort, setSort] = useTableSort('international-finance:rail:goods-sort');
  const [open, setOpen] = useState<string | null>(null);
  const markets = marketsNow(game);
  if (!markets) return null;
  const { network } = worldOf(game);
  const book = markets.goods[good];
  const notes = regionNotes(game, good);
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const lines: Line[] = Object.entries(book.rows).map(([id, row]) => {
    const history = book.history[id] ?? [];
    const before = history[history.length - 2];
    return { id, name: name(id), row, history, move: before ? Math.round((row.price / before - 1) * 100) : 0 };
  });
  const head = (key: string, label: string, tip: string, num = true) => (
    <th scope="col" className={num ? 'num' : ''} aria-sort={ariaSort(sort, key)}>
      <button type="button" className="sort-head" data-tip={tip} onClick={() => setSort(nextSort(sort, key, !num, !num))}>{label}{sortMark(sort, key)}</button>
    </th>
  );
  return (
    <section className="panel goods">
      <h2 data-tip={`Prices a ton at the end of ${formatDate(markets.year, markets.month)}`}>Goods by Region<Help topic="goods" /></h2>
      {bar}
      {good === 'iron' && <RailsLine game={game} />}
      <table className="accounts goods-table">
        <thead>
          <tr>
            {head('name', 'Market', 'Each town trades at the center nearest to it', false)}
            {head('price', 'A ton', `The price a ton. An ordinary price is ${tonPrice(ordinaryPrice(game, good))}`)}
            {head('move', 'Month', 'The change since last month')}
            {head('store', 'In store', 'Tons in the elevators and yards at the end of the month')}
            {head('net', 'Net in', 'Tons brought in from other regions last month, less tons sent to them')}
            <th scope="col"><span data-tip="Up to two years of prices">Trend</span></th>
          </tr>
        </thead>
        <tbody>
          {sortRows(lines, sort, value).map((l) => {
            const net = l.row.inward - l.row.outward;
            const shown = open === l.id;
            return [
              <tr key={l.id} className={shown ? 'open' : ''}>
                <td><button type="button" className="link" aria-expanded={shown} onClick={() => setOpen(shown ? null : l.id)}>{l.name}</button>{notes[l.id]?.map((n) => <span key={n.tip} className="tag" data-tip={n.tip}>{n.label}</span>)}</td>
                <td className="num"><strong data-tip={priceTip(game, good, l.id)}><OfficeDoor to={{ path: marketOf(good, l.id), period: { unit: 'month' } }} tip={priceTip(game, good, l.id)}>{tonPrice(l.row.price)}</OfficeDoor></strong></td>
                <td className={`num ${l.move > 0 ? 'up' : l.move < 0 ? 'down' : 'quiet'}`}>{signedPct(l.move)}</td>
                <td className="num"><OfficeDoor to={{ path: [...marketOf(good, l.id), { k: 'store' }], period: { unit: 'month' } }}>{tonsOf(l.row.stock)}</OfficeDoor></td>
                <td className="num">{net === 0 ? '—' : `${net > 0 ? '+' : '−'}${tonsOf(Math.abs(net))}`}</td>
                <td><Sparkline values={l.history} width={64} height={18} label={`${l.name}, ${GOOD_LABEL[good].toLowerCase()} prices over ${l.history.length} months`} /></td>
              </tr>,
              shown && <tr key={`${l.id}-more`} className="goods-more"><td colSpan={6}><Ledger game={game} good={good} row={l.row} id={l.id} trades={book.trades} name={name} /></td></tr>,
            ];
          })}
        </tbody>
      </table>
    </section>
  );
}

/** What rails fetch at the mills, and what that does to the cost of new track. */
function RailsLine({ game }: { game: RailGameState }) {
  const off = Math.round((railIndex(game) - 1) * 100);
  const track = Math.round((trackPrice(game) / buildPrice(game) - 1) * 100);
  return (
    <p className="small goods-rails" data-tip={`Rails follow the price of iron, and of coal a little. A new line costs ${track ? `about ${Math.abs(track)}% ${track > 0 ? 'more' : 'less'} than usual` : 'about the usual'} for the price of its rails, and a relay in steel moves more`}>
      <span className="label">Rails at the mills</span> <strong>{coin(Math.round(railsPrice(game)))}</strong> a ton{off ? <span className={off > 0 ? 'up' : 'down'}> {signedPct(off)} on the usual</span> : null}
    </p>
  );
}

/** One region's month, line by line, from what it opened with to what is left. */
function Ledger({ game, good, row, id, trades, name }: { game: RailGameState; good: Good; row: GoodsRow; id: string; trades: [string, string, number][]; name: (id: string) => string }) {
  const list = (rows: [string, number][]) => rows.sort((a, b) => b[1] - a[1]).map(([c, q]) => `${name(c)} ${tonsOf(q)}`).join(', ');
  const from = list(trades.filter((t) => t[1] === id).map((t) => [t[0], t[2]]));
  const to = list(trades.filter((t) => t[0] === id).map((t) => [t[1], t[2]]));
  const off = offMap(game, good, id);
  const lines: { label: string; tons: number; sign: '' | '+' | '−'; tip?: string; note?: string }[] = [
    { label: 'In store when the month began', tons: row.opening, sign: '' },
    { label: good === 'grain' ? 'Came in from the farms' : good === 'coal' ? 'Raised at the mines' : 'Made at the furnaces', tons: row.made, sign: '+' },
    { label: 'Brought from other regions', tons: row.inward, sign: '+', note: from },
    { label: off.from, tons: row.landed, sign: '+', tip: off.fromTip },
    { label: 'Used here', tons: row.used, sign: '−' },
    { label: 'Sent to other regions', tons: row.outward, sign: '−', note: to },
    { label: 'Shipped off the map', tons: row.exported, sign: '−', tip: off.toTip },
  ];
  return (
    <dl className="goods-ledger">
      {lines.filter((l) => !l.sign || l.tons > 0).map((l) => (
        <div key={l.label}><dt data-tip={l.tip}>{l.label}{l.note && <span className="quiet"> {l.note}</span>}</dt><dd>{l.sign}{tonsOf(l.tons)}</dd></div>
      ))}
      <div className="total"><dt>In store at the end</dt><dd>{tonsOf(row.stock)}</dd></div>
      {(row.held ?? 0) > 0 && <div className="down"><dt data-tip="Sold to other regions, and still in store because the railroads could not move it">Of that, waiting for cars</dt><dd>{tonsOf(row.held!)}</dd></div>}
      {row.short > 0 && <div className="down"><dt>Wanted and not to be had</dt><dd>{tonsOf(row.short)}</dd></div>}
    </dl>
  );
}
