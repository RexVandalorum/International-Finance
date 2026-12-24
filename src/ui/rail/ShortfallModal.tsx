import { coin } from '../../sim/rail/money';
import { useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { saleLots } from '../../sim/rail/personal';
import { sellProceeds, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { coverProblem, saleProceeds } from '../../sim/rail/shortfall';
import { firmProceeds, listedFirms } from '../../sim/rail/firmMarket';
import { formatDollars } from '../format';

/** The household bills are due and the banker will not lend: choose what to sell. */
export function ShortfallModal({ network, game, act, onLater }: { network: Network; game: RailGameState; act: (a: RailAction) => void; onLater: () => void }) {
  const s = game.shortfall!;
  const owned = saleLots(game);
  const roads = Object.entries(game.holdings).filter(([id, n]) => n > 0 && game.companies[id]).sort((a, b) => b[1] * game.companies[b[0]]!.price - a[1] * game.companies[a[0]]!.price);
  const firms = listedFirms(game).filter((e) => (e.f.mine ?? 0) > 0).sort((a, b) => b.f.mine! * b.f.quote!.price - a.f.mine! * a.f.quote!.price);
  const [items, setItems] = useState<string[]>([]);
  const [shares, setShares] = useState<Record<string, number>>({});
  const sale = { items, shares };
  const got = saleProceeds(game, sale);
  const short = Math.max(0, s.due - game.cash);
  const why = coverProblem(game, sale);
  const setLot = (id: string, n: number, max: number) => setShares({ ...shares, [id]: Math.max(0, Math.min(max, Math.floor(n) || 0)) });
  return (
    <div className="modal-back" role="presentation">
      <div className="modal shortfall" role="dialog" aria-modal="true" aria-labelledby="shortfall-title">
        <p className="label">Private life</p>
        <h2 id="shortfall-title">The Household Bills Are Due</h2>
        <p className="small">
          The month's bills come to <strong>{formatDollars(s.due)}</strong> and you have {formatDollars(Math.max(0, game.cash))} in cash. Your banker will not lend a year's expenses on what you own.
          {' '}You must raise at least <strong>{formatDollars(short)}</strong>; a year of the household costs {formatDollars(s.year)}.
        </p>
        {owned.length > 0 && (
          <>
            <h3>Possessions</h3>
            <ul className="plain sale-list">
              {owned.map(({ key: id, label, value, upkeep, standing }) => (
                <li key={id}>
                  <label className="check">
                    <input type="checkbox" checked={items.includes(id)} onChange={(e) => setItems(e.target.checked ? [...items, id] : items.filter((x) => x !== id))} />
                    <span>{label} <span className="quiet small">fetches {formatDollars(value)}{upkeep ? `, saves ${formatDollars(upkeep)} a month` : ''}, costs {Math.round(standing / 2)} standing</span></span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        {roads.length > 0 && (
          <>
            <h3>Shares</h3>
            <ul className="plain sale-list">
              {roads.map(([id, held]) => {
                const c = game.companies[id]!;
                const n = shares[id] ?? 0;
                return (
                  <li key={id} className="sale-shares">
                    <span>{network.railroads.get(id)?.short ?? id} <span className="quiet small">{held.toLocaleString('en-US')} at {coin(c.price, 2)}</span></span>
                    <span className="sale-lot">
                      <input type="number" min={0} max={held} step={100} value={n || ''} placeholder="0" aria-label={`Shares of ${network.railroads.get(id)?.short ?? id} to sell`} onChange={(e) => setLot(id, Number(e.target.value), held)} />
                      <button className="link small" onClick={() => setLot(id, Math.ceil(Math.max(0, short - got + (n ? sellProceeds(c, n) : 0)) / Math.max(1, c.price) / 100) * 100 + 100, held)}>Enough</button>
                      <button className="link small" onClick={() => setLot(id, held, held)}>All</button>
                      <span className="quiet small">{n ? formatDollars(sellProceeds(c, n)) : ''}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {firms.length > 0 && (
          <>
            <h3>Shares in industry</h3>
            <ul className="plain sale-list">
              {firms.map(({ key, f }) => {
                const n = shares[key] ?? 0;
                const now = n ? firmProceeds(game, f, n) : 0;
                return (
                  <li key={key} className="sale-shares">
                    <span>{f.name} <span className="quiet small">{f.mine!.toLocaleString('en-US')} at {coin(f.quote!.price, 2)}</span></span>
                    <span className="sale-lot">
                      <input type="number" min={0} max={f.mine} step={10} value={n || ''} placeholder="0" aria-label={`Shares of ${f.name} to sell`} onChange={(e) => setLot(key, Number(e.target.value), f.mine!)} />
                      <button className="link small" onClick={() => setLot(key, Math.ceil(Math.max(0, short - got + now) / Math.max(1, f.quote!.price) / 10) * 10 + 20, f.mine!)}>Enough</button>
                      <button className="link small" onClick={() => setLot(key, f.mine!, f.mine!)}>All</button>
                      <span className="quiet small">{n ? formatDollars(now) : ''}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <p className="small">
          This sale brings <strong>{formatDollars(got)}</strong>.{' '}
          {why ? <span className="down">{why}</span> : `After the bills you would have ${formatDollars(game.cash + got - s.due)} in hand.`}
        </p>
        <p className="quiet small">Society notices a house or a yacht on the market. Shares sold to pay the butcher are marked down by the Street, and your rivals learn you are pressed.</p>
        <div className="modal-actions">
          <button className="primary" disabled={!!why} data-tip={why ?? undefined} onClick={() => act({ type: 'coverShortfall', items, shares })}>Sell and pay the bills</button>
          <button className="secondary" data-tip="Unpaid for a month, the tradesmen sue, the sheriff sells what he chooses, and it costs you more standing" onClick={onLater}>Let the bills wait</button>
        </div>
      </div>
    </div>
  );
}
