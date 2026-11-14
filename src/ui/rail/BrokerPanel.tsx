import { useState } from 'react';
import { exchangeOf, GROUPS, INSTRUMENTS, instrument, listed, quote } from '../../sim/rail/exchange';
import { MAX_ORDERS, ORDER_LABEL, orderAssetName, orderPrice, orderProblem, type OrderMarket, type OrderType, type StandingOrder } from '../../sim/rail/orders';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { Help } from './Icons';

// The broker's desk: orders left to be filled when the price comes to them.

const TRAILS = [0.05, 0.1, 0.15, 0.2, 0.25];
const TYPES: OrderType[] = ['limit', 'stop', 'stopLimit', 'trailing'];

const TYPE_HELP: Record<OrderType, string> = {
  limit: 'Deals only at your price or better.',
  stop: 'Waits for the price to cross your stop, then deals at the market. To sell, it is a stop-loss.',
  stopLimit: 'Waits for the price to cross your stop, then deals only at your limit or better.',
  trailing: 'Follows the price as it moves your way, and deals when it turns back by the margin you set.',
};

const round = (n: number) => (n >= 10 ? Math.round(n * 8) / 8 : Math.round(n * 1000) / 1000);

export function BrokerPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const { network } = worldOf(game);
  const roads = Object.keys(game.companies).filter((id) => network.railroads.has(id)).sort((a, b) => network.railroads.get(a)!.short.localeCompare(network.railroads.get(b)!.short));
  const [key, setKey] = useState(() => (roads[0] ? `rail:${roads[0]}` : `exchange:${INSTRUMENTS[0]!.id}`));
  const [market, asset] = key.split(':') as [OrderMarket, string];
  const price = orderPrice(game, { market, asset }) ?? 0;
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [qty, setQty] = useState(100);
  const [type, setType] = useState<OrderType>('limit');
  const [limit, setLimit] = useState(() => round(price * 0.95));
  const [stop, setStop] = useState(() => round(price * 1.05));
  const [trail, setTrail] = useState(0.1);
  const [good, setGood] = useState<'gtc' | 'month'>('gtc');

  // Sensible prices whenever what or which way changes: a limit a little better than the market, a stop a little beyond it.
  const reset = (m: OrderMarket, a: string, s: 'buy' | 'sell') => {
    const p = orderPrice(game, { market: m, asset: a }) ?? 0;
    setLimit(round(p * (s === 'buy' ? 0.95 : 1.05)));
    setStop(round(p * (s === 'buy' ? 1.05 : 0.9)));
  };
  const pick = (k: string) => {
    const [m, a] = k.split(':') as [OrderMarket, string];
    setKey(k);
    setQty(m === 'rail' ? 100 : 1);
    reset(m, a, side);
  };
  const turn = (s: 'buy' | 'sell') => {
    setSide(s);
    reset(market, asset, s);
  };

  const order = {
    market, asset, side, qty: Math.floor(qty), type, good,
    ...(type === 'limit' || type === 'stopLimit' ? { limit } : {}),
    ...(type === 'stop' || type === 'stopLimit' ? { stop } : {}),
    ...(type === 'trailing' ? { trail } : {}),
  };
  const problem = orderProblem(game, order);
  const unit = market === 'rail' ? 'shares' : 'lots';
  const fmt = (n: number) => (market === 'rail' ? `$${n.toFixed(2)}` : quote(instrument(asset)!, n));
  const name = orderAssetName(game, { market, asset });
  const held = market === 'rail' ? game.holdings[asset] ?? 0 : exchangeOf(game).held[asset] ?? 0;
  const words = `${side === 'buy' ? 'Buy' : 'Sell'} ${Math.floor(qty).toLocaleString('en-US')} ${unit} of ${name}`
    + (type === 'limit' ? ` at ${fmt(limit)} or ${side === 'buy' ? 'less' : 'more'}`
      : type === 'stop' ? ` at the market once it ${side === 'buy' ? 'rises to' : 'falls to'} ${fmt(stop)}`
      : type === 'stopLimit' ? ` once it ${side === 'buy' ? 'rises to' : 'falls to'} ${fmt(stop)}, at ${fmt(limit)} or ${side === 'buy' ? 'less' : 'more'}`
      : ` when it ${side === 'buy' ? 'rises' : 'falls'} ${Math.round(trail * 100)}% from its ${side === 'buy' ? 'lowest' : 'highest'} since now`)
    + (good === 'month' ? ', this month only.' : ', until you cancel it.');
  const orders = game.orders ?? [];

  return (
    <section className="panel broker">
      <h2>Your Broker<Help topic="broker" /></h2>
      <p className="quiet small">Leave orders to be filled when the price comes to them. Your broker looks at his book whenever prices move: each week and at the month's close. He holds {MAX_ORDERS} at most.</p>
      <div className="broker-form">
        <label className="desk-row"><span>Deal in</span>
          <select value={key} onChange={(e) => pick(e.target.value)}>
            {roads.length > 0 && <optgroup label="Railroad shares">{roads.map((id) => <option key={id} value={`rail:${id}`}>{network.railroads.get(id)!.short}, ${game.companies[id]!.price.toFixed(2)}</option>)}</optgroup>}
            {GROUPS.map((g) => {
              const items = INSTRUMENTS.filter((i) => g.has(i) && listed(game, i));
              return items.length ? <optgroup key={g.id} label={g.label}>{items.map((i) => <option key={i.id} value={`exchange:${i.id}`}>{i.short}, {quote(i, exchangeOf(game).prices[i.id] ?? i.base)}</option>)}</optgroup> : null;
            })}
          </select>
        </label>
        <div className="desk-row"><span>Order</span><span className="broker-pair">
          <span className="seg" role="group" aria-label="Buy or sell">
            {(['buy', 'sell'] as const).map((s) => <button key={s} type="button" className={side === s ? 'chip active' : 'chip'} aria-pressed={side === s} onClick={() => turn(s)}>{s === 'buy' ? 'Buy' : 'Sell'}</button>)}
          </span>
          <select value={type} onChange={(e) => setType(e.target.value as OrderType)}>{TYPES.map((t) => <option key={t} value={t}>{ORDER_LABEL[t]}</option>)}</select>
        </span></div>
        <p className="quiet small">{TYPE_HELP[type]} The price now: <strong>{fmt(price)}</strong>{held ? `. You hold ${held.toLocaleString('en-US')} ${unit}` : ''}.</p>
        <label className="desk-row"><span>How many</span>
          <span className="broker-pair"><input type="number" min={1} step={market === 'rail' ? 10 : 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /> <span className="small quiet">{unit}</span></span>
        </label>
        {(type === 'stop' || type === 'stopLimit') && (
          <label className="desk-row"><span>Stop</span><input type="number" min={0} step="any" value={stop} onChange={(e) => setStop(Number(e.target.value))} /></label>
        )}
        {(type === 'limit' || type === 'stopLimit') && (
          <label className="desk-row"><span>Limit</span><input type="number" min={0} step="any" value={limit} onChange={(e) => setLimit(Number(e.target.value))} /></label>
        )}
        {type === 'trailing' && (
          <label className="desk-row"><span>Trail by</span>
            <select value={trail} onChange={(e) => setTrail(Number(e.target.value))}>{TRAILS.map((t) => <option key={t} value={t}>{Math.round(t * 100)}%</option>)}</select>
          </label>
        )}
        <label className="desk-row"><span>Good for</span>
          <select value={good} onChange={(e) => setGood(e.target.value as 'gtc' | 'month')}>
            <option value="gtc">Until cancelled</option>
            <option value="month">This month only</option>
          </select>
        </label>
        <p className="small">{words}</p>
        <div className="broker-go">
          <button className="primary" disabled={!!problem} data-tip={problem ?? 'Leave the order with your broker'} onClick={() => act({ type: 'placeOrder', order })}>Place the order</button>
          {problem && <span className="small down">{problem}</span>}
        </div>
      </div>
      {orders.length > 0 && (
        <table className="accounts broker-orders">
          <thead><tr><th>Order</th><th>Terms</th><th className="num">Now</th><th /></tr></thead>
          <tbody>
            {orders.map((o) => <OrderRow key={o.id} game={game} o={o} act={act} />)}
          </tbody>
        </table>
      )}
    </section>
  );
}

function OrderRow({ game, o, act }: { game: RailGameState; o: StandingOrder; act: (a: RailAction) => void }) {
  const fmt = (n: number) => (o.market === 'rail' ? `$${n.toFixed(2)}` : quote(instrument(o.asset)!, n));
  const now = orderPrice(game, o);
  const terms = o.type === 'limit' ? `limit ${fmt(o.limit!)}`
    : o.type === 'stop' ? `stop ${fmt(o.stop!)}`
    : o.type === 'stopLimit' ? `stop ${fmt(o.stop!)}, limit ${fmt(o.limit!)}${o.armed ? ' (stop crossed)' : ''}`
    : `trail ${Math.round(o.trail! * 100)}% from ${fmt(o.mark ?? now ?? 0)}`;
  return (
    <tr>
      <td><span className={o.side === 'buy' ? 'up' : 'down'}>{o.side === 'buy' ? 'Buy' : 'Sell'}</span> {o.qty.toLocaleString('en-US')} {orderAssetName(game, o)}</td>
      <td className="small">{ORDER_LABEL[o.type]}, {terms}{o.good === 'month' ? ', this month' : ''}</td>
      <td className="num">{now === null ? '—' : fmt(now)}</td>
      <td><button className="link small" onClick={() => act({ type: 'cancelOrder', id: o.id })}>Cancel</button></td>
    </tr>
  );
}
