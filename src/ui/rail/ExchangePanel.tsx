import { Fragment, useState } from 'react';
import { assetFill, assetIncome, assetProblem, exchangeOf, exchangeWorth, INSTRUMENTS, KIND_LABEL, KIND_ORDER, lotWords, quote, type Instrument } from '../../sim/rail/exchange';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Sparkline } from '../Sparkline';
import { Help } from './Icons';

/** The wider market: governments, other stocks and the commodity pits, with a desk to deal at under each name. */
export function ExchangePanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [lots, setLots] = useState(1);
  const x = exchangeOf(game);
  const held = exchangeWorth(game);
  const income = assetIncome(game);
  return (
    <section className="panel exchange">
      <h2>The Exchange<Help topic="exchange" /></h2>
      <p className="quiet small">
        {held > 0 ? `You hold ${formatDollars(held)} here${income > 0 ? `, paying ${formatDollars(income)} a year` : ''}. ` : ''}
        Click a name to deal in it.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr><th scope="col">Name</th><th scope="col" className="num">Price</th><th scope="col" className="num">Month</th><th scope="col" className="num">Pays</th><th scope="col" className="num">You hold</th></tr>
          </thead>
          <tbody>
            {KIND_ORDER.map((kind) => (
              <Fragment key={kind}>
                <tr className="kind"><th scope="colgroup" colSpan={5}>{KIND_LABEL[kind]}</th></tr>
                {INSTRUMENTS.filter((i) => i.kind === kind).map((i) => {
                  const price = x.prices[i.id] ?? i.base;
                  const h = x.history[i.id] ?? [];
                  const before = h.length > 1 ? h[h.length - 2]! : price;
                  const change = before > 0 ? price / before - 1 : 0;
                  const mine = x.held[i.id] ?? 0;
                  const isOpen = open === i.id;
                  return (
                    <Fragment key={i.id}>
                      <tr className={`${isOpen ? 'open' : ''}${mine > 0 ? ' held' : ''}`}>
                        <th scope="row"><button className="name" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : i.id); setLots(1); }}>{i.short}</button></th>
                        <td className="num">{quote(i, price)}</td>
                        <td className={`num ${change < -0.0005 ? 'down' : change > 0.0005 ? 'up' : 'quiet'}`}>{Math.abs(change) < 0.0005 ? 'unch.' : `${change > 0 ? '+' : '−'}${(Math.abs(change) * 100).toFixed(1)}%`}</td>
                        <td className="num">{i.income ? `${((i.income / price) * 100).toFixed(1)}%` : <span className="quiet">—</span>}</td>
                        <td className="num">{mine > 0 ? formatDollars(mine * i.lot * price) : ''}</td>
                      </tr>
                      {isOpen && <tr className="desk"><td colSpan={5}><Desk game={game} act={act} i={i} lots={lots} setLots={setLots} /></td></tr>}
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Desk({ game, act, i, lots, setLots }: { game: RailGameState; act: (a: RailAction) => void; i: Instrument; lots: number; setLots: (n: number) => void }) {
  const x = exchangeOf(game);
  const mine = x.held[i.id] ?? 0;
  const cost = x.cost[i.id] ?? 0;
  const price = x.prices[i.id] ?? i.base;
  const n = Math.max(1, Math.floor(lots) || 1);
  const buyAt = assetFill(game, i.id, n);
  const sellAt = assetFill(game, i.id, -n);
  const buyWhy = assetProblem(game, i.id, n);
  const sellWhy = assetProblem(game, i.id, -n);
  const gain = mine * i.lot * price - cost;
  return (
    <>
      <strong>{i.name}</strong>
      <div className="quiet small">{i.blurb}</div>
      <div className="small">
        Priced for each {i.unit}. A lot is {lotWords(i)}, {formatDollars(i.lot * price)} at today's price.
        {i.income ? ` Pays ${quote(i, i.income)} a year on each, half in June and half in December.` : ''}
      </div>
      {mine > 0 && (
        <div className="small">
          You hold {mine.toLocaleString('en-US')} {mine === 1 ? 'lot' : 'lots'}, bought for {formatDollars(cost)} and worth {formatDollars(mine * i.lot * price)}:{' '}
          <span className={gain < 0 ? 'down' : 'up'}>{gain < 0 ? 'a loss' : 'a gain'} of {formatDollars(Math.abs(gain))}</span>.
        </div>
      )}
      <div className="desk-chart"><Sparkline values={x.history[i.id] ?? []} width={300} height={44} label={`${i.short} price by month, two years`} /></div>
      <div className="desk-row">
        <label>Lots <input type="number" min={1} step={1} value={lots} onChange={(e) => setLots(Number(e.target.value))} /></label>
        <button disabled={!!buyWhy} title={buyWhy ?? undefined} onClick={() => act({ type: 'tradeAsset', id: i.id, lots: n })}>Buy for {formatDollars(buyAt * n * i.lot)}</button>
        <button className="secondary" disabled={!!sellWhy} title={sellWhy ?? undefined} onClick={() => act({ type: 'tradeAsset', id: i.id, lots: -n })}>Sell for {formatDollars(sellAt * n * i.lot)}</button>
        {mine > 0 && mine !== n && <button className="link" onClick={() => setLots(mine)}>all {mine}</button>}
      </div>
      {buyWhy && sellWhy && <div className="quiet small">{buyWhy}</div>}
    </>
  );
}
