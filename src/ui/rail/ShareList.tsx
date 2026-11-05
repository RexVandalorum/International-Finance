import { publicShares } from '../../sim/rail/control';
import { useState } from 'react';
import { routeMiles, type Network } from '../../sim/rail/network';
import { buyCost, earningsPerShare, operatingRatio, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import type { Railroad } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { Swatch } from './RailDetail';
import { INDEPENDENT_COLOR, PLAYER_COLOR, type Selection } from './selection';

const LOT_SIZES = [10, 100, 500, 1000, 5000, 10000];

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  selection: Selection;
  onSelect: (s: Selection) => void;
}

/** Every railroad's shares and working results, grouped by who controls the line. */
export function ShareList({ network, game, act, selection, onSelect }: Props) {
  const [lot, setLot] = useState(100);
  const ctl = (id: string) => game.companies[id]!.controller;
  const groups: { title: string; color: string; lines: Railroad[] }[] = [];
  const mine = network.scenario.railroads.filter((r) => ctl(r.id) === 'player');
  if (mine.length) groups.push({ title: 'Your lines', color: PLAYER_COLOR, lines: mine });
  for (const b of network.scenario.barons) {
    const lines = network.scenario.railroads.filter((r) => ctl(r.id) === b.id);
    if (lines.length) groups.push({ title: b.name, color: b.color, lines });
  }
  const boards = network.scenario.railroads.filter((r) => ctl(r.id) === 'board');
  if (boards.length) groups.push({ title: 'Independent boards', color: INDEPENDENT_COLOR, lines: boards });

  return (
    <section className="panel" aria-labelledby="roads-title">
      <div className="panel-head">
        <h2 id="roads-title">The share list</h2>
        <div className="lots" role="group" aria-label="Trade size">
          <span className="label">Lot size</span>
          {LOT_SIZES.map((n) => (
            <button key={n} className={n === lot ? 'chip active' : 'chip'} onClick={() => setLot(n)}>{n.toLocaleString('en-US')}</button>
          ))}
        </div>
      </div>
      <div className="table-scroll">
        <table className="market-table rail-table">
          <thead>
            <tr>
              <th scope="col">Railroad</th>
              <th scope="col" className="num">Price</th>
              <th scope="col" className="num">1 mo</th>
              <th scope="col">Last 3 years</th>
              <th scope="col" className="num">Earnings, 12 mo</th>
              <th scope="col" className="num">Op. ratio</th>
              <th scope="col" className="num">Net a share</th>
              <th scope="col" className="num">Dividend</th>
              <th scope="col" className="num">You hold</th>
              <th scope="col" className="num">Value</th>
              <th scope="col"><span className="sr-only">Trade</span></th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => [
              <tr key={g.title} className="group-row"><th colSpan={11} scope="rowgroup"><Swatch color={g.color} />{g.title}</th></tr>,
              ...g.lines.map((r) => {
                const c = game.companies[r.id]!;
                const hist = c.priceHistory;
                const prev = hist.length > 1 ? hist[hist.length - 2]! : c.price;
                const change = prev ? (c.price - prev) / prev : 0;
                const held = game.holdings[r.id] ?? 0;
                const selected = selection?.kind === 'railroad' && selection.id === r.id;
                const canBuy = !game.finished && buyCost(c, lot) <= game.cash && lot <= publicShares(game, r.id);
                const yieldPct = c.price > 0 ? c.dividend / c.price : 0;
                return (
                  <tr key={r.id} className={selected ? 'selected' : ''}>
                    <td className="inst">
                      <button className="link inst-name" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{r.short}</button>
                      <span className="inst-meta">{routeMiles(r)} miles · {c.shares.toLocaleString('en-US')} shares</span>
                    </td>
                    <td className="num strong">${c.price.toFixed(2)}</td>
                    <td className={`num ${change > 0.0001 ? 'up' : change < -0.0001 ? 'down' : 'quiet'}`}>{hist.length > 1 ? `${change >= 0 ? '+' : ''}${formatPct(change)}` : '–'}</td>
                    <td><Sparkline values={hist} width={96} height={30} label={`${r.short} share price`} /></td>
                    <td className="num">{formatDollarsCompact(trailing(c.results).gross)}</td>
                    <td className="num">{formatPct(operatingRatio(c.results), 0)}</td>
                    <td className={`num ${earningsPerShare(c) < 0 ? 'down' : ''}`}>${earningsPerShare(c).toFixed(2)}</td>
                    <td className="num">{c.dividend > 0 ? <>${c.dividend.toFixed(2)}<span className="sub">{formatPct(yieldPct)}</span></> : <span className="quiet">None</span>}</td>
                    <td className="num">{held ? held.toLocaleString('en-US') : '–'}</td>
                    <td className="num">{held ? formatDollars(held * c.price) : '–'}</td>
                    <td className="trade">
                      <button disabled={!canBuy} onClick={() => act({ type: 'buy', railroad: r.id, shares: lot })} aria-label={`Buy ${lot} ${r.short}`}>Buy</button>
                      <button disabled={game.finished || held === 0} onClick={() => act({ type: 'sell', railroad: r.id, shares: Math.min(lot, held) })} aria-label={`Sell ${Math.min(lot, held) || lot} ${r.short}`}>Sell</button>
                    </td>
                  </tr>
                );
              }),
            ])}
          </tbody>
        </table>
      </div>
    </section>
  );
}
