import { railShortOf } from '../../sim/rail/railShort';
import { useState } from 'react';
import { exchangeOf, instrument, quote } from '../../sim/rail/exchange';
import { MAX_ORDERS, ORDER_LABEL, orderAssetName, orderPrice, orderProblem, SIDE_LABEL, type OrderMarket, type OrderSide, type OrderType, type StandingOrder } from '../../sim/rail/orders';
import { shortOf } from '../../sim/rail/street';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { Help } from './Icons';
import { cur } from '../../sim/rail/money';

// Orders left on the book, to be filled when the price comes to them: a
// form under each expanded name on the Exchange and the railroad list, and
// the book itself in the Markets drawer.

const TRAILS = [0.05, 0.1, 0.15, 0.2, 0.25];
const TYPES: OrderType[] = ['limit', 'stop', 'stopLimit', 'trailing'];

const TYPE_HELP: Record<OrderType, string> = {
  limit: 'Deals only at your price or better.',
  stop: 'Waits for the price to cross your stop, then deals at the market. To sell, it is a stop-loss.',
  stopLimit: 'Waits for the price to cross your stop, then deals only at your limit or better.',
  trailing: 'Follows the price as it moves your way, and deals when it turns back by the margin you set.',
};

const round = (n: number) => (n >= 10 ? Math.round(n * 8) / 8 : Math.round(n * 1000) / 1000);

/** Leave an order for one stock, bond or commodity. */
export function OrderForm({ game, act, market, asset }: { game: RailGameState; act: (a: RailAction) => void; market: OrderMarket; asset: string }) {
  const price = orderPrice(game, { market, asset }) ?? 0;
  // While you are short of a thing, the only order to leave on it is one to buy the short back.
  const railShort = market === 'rail' ? railShortOf(game, asset) : undefined;
  const short = market === 'exchange' ? shortOf(game, asset) : railShort ? { lots: railShort.shares } : undefined;
  const sides: OrderSide[] = short ? ['cover'] : ['buy', 'sell'];
  const [chosen, setSide] = useState<OrderSide>('buy');
  const side: OrderSide = sides.includes(chosen) ? chosen : sides[0]!;
  const buying = side !== 'sell';
  const [qty, setQty] = useState(market === 'rail' ? 100 : short ? short.lots : 1);
  const [type, setType] = useState<OrderType>('limit');
  const [limit, setLimit] = useState(() => round(price * 0.95));
  const [stop, setStop] = useState(() => round(price * 1.05));
  const [trail, setTrail] = useState(0.1);
  const [good, setGood] = useState<'gtc' | 'month'>('gtc');

  // Sensible prices when the side changes: a limit a little better than the market, a stop a little beyond it.
  const turn = (s: OrderSide) => {
    setSide(s);
    setLimit(round(price * (s !== 'sell' ? 0.95 : 1.05)));
    setStop(round(price * (s !== 'sell' ? 1.05 : 0.9)));
  };

  const order = {
    market, asset, side, qty: Math.floor(qty), type, good,
    ...(type === 'limit' || type === 'stopLimit' ? { limit } : {}),
    ...(type === 'stop' || type === 'stopLimit' ? { stop } : {}),
    ...(type === 'trailing' ? { trail } : {}),
  };
  const problem = orderProblem(game, order);
  const unit = market === 'rail' ? 'shares' : 'lots';
  const fmt = (n: number) => (market === 'rail' ? `${cur()}${n.toFixed(2)}` : quote(instrument(asset)!, n));
  const name = orderAssetName(game, { market, asset });
  const held = market === 'rail' ? game.holdings[asset] ?? 0 : exchangeOf(game).held[asset] ?? 0;
  const words = `${side === 'cover' ? 'Buy back' : SIDE_LABEL[side]} ${Math.floor(qty).toLocaleString('en-US')} ${Math.floor(qty) === 1 ? unit.slice(0, -1) : unit} of ${name}${side === 'cover' ? ' to close your short' : ''}`
    + (type === 'limit' ? ` at ${fmt(limit)} or ${buying ? 'less' : 'more'}`
      : type === 'stop' ? ` at the market once it ${buying ? 'rises to' : 'falls to'} ${fmt(stop)}`
      : type === 'stopLimit' ? ` once it ${buying ? 'rises to' : 'falls to'} ${fmt(stop)}, at ${fmt(limit)} or ${buying ? 'less' : 'more'}`
      : ` when it ${buying ? 'rises' : 'falls'} ${Math.round(trail * 100)}% from its ${buying ? 'lowest' : 'highest'} since now`)
    + (good === 'month' ? ', this month only.' : ', until you cancel it.');
  const mine = (game.orders ?? []).filter((o) => o.market === market && o.asset === asset);

  return (
    <div className="order-form">
      <div className="order-head"><strong>Leave an order</strong><Help topic="orders" /></div>
      <div className="order-grid">
        <span className="seg" role="group" aria-label={short ? 'Cover your short' : 'Buy or sell'}>
          {sides.map((s) => <button key={s} type="button" className={side === s ? 'chip active' : 'chip'} aria-pressed={side === s} onClick={() => turn(s)}
            data-tip={s === 'cover' ? 'Buy back what you sold short. A limit takes the profit as it falls; a stop cuts the loss as it rises.' : undefined}>{SIDE_LABEL[s]}</button>)}
        </span>
        <label>Type <select value={type} onChange={(e) => setType(e.target.value as OrderType)}>{TYPES.map((t) => <option key={t} value={t}>{ORDER_LABEL[t]}</option>)}</select></label>
        <label>{market === 'rail' ? 'Shares' : 'Lots'} <input type="number" min={1} step={market === 'rail' ? 10 : 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></label>
        {(type === 'stop' || type === 'stopLimit') && <label>Stop <input type="number" min={0} step="any" value={stop} onChange={(e) => setStop(Number(e.target.value))} /></label>}
        {(type === 'limit' || type === 'stopLimit') && <label>Limit <input type="number" min={0} step="any" value={limit} onChange={(e) => setLimit(Number(e.target.value))} /></label>}
        {type === 'trailing' && (
          <label>Trail by <select value={trail} onChange={(e) => setTrail(Number(e.target.value))}>{TRAILS.map((t) => <option key={t} value={t}>{Math.round(t * 100)}%</option>)}</select></label>
        )}
        <label>Good for <select value={good} onChange={(e) => setGood(e.target.value as 'gtc' | 'month')}>
          <option value="gtc">Until cancelled</option>
          <option value="month">This month only</option>
        </select></label>
      </div>
      <p className="quiet small">{TYPE_HELP[type]} The price now: <strong>{fmt(price)}</strong>{held ? `. You hold ${held.toLocaleString('en-US')} ${unit}` : ''}{short ? `. You are short ${short.lots.toLocaleString('en-US')} ${short.lots === 1 ? 'lot' : 'lots'}` : ''}.</p>
      <div className="order-go">
        <span className="small">{words}</span>
        <button className="secondary" disabled={!!problem} data-tip={problem ?? 'Leave the order on the book'} onClick={() => act({ type: 'placeOrder', order })}>Place the order</button>
      </div>
      {problem && <p className="small down">{problem}</p>}
      {mine.length > 0 && <OrderTable game={game} act={act} orders={mine} />}
    </div>
  );
}

/** Every order on the book, with a cancel for each. */
export function StandingOrders({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const orders = game.orders ?? [];
  if (!orders.length) return null;
  return (
    <section className="panel broker-book">
      <h2>Orders on the Book<Help topic="orders" /></h2>
      <p className="quiet small">Looked at each week and at the month's close. {orders.length} of {MAX_ORDERS} at most. Leave a new one from the order form under any stock, bond or commodity.</p>
      <OrderTable game={game} act={act} orders={orders} />
    </section>
  );
}

function OrderTable({ game, act, orders }: { game: RailGameState; act: (a: RailAction) => void; orders: StandingOrder[] }) {
  return (
    <table className="accounts broker-orders">
      <thead><tr><th>Order</th><th>Terms</th><th className="num">Now</th><th /></tr></thead>
      <tbody>
        {orders.map((o) => <OrderRow key={o.id} game={game} o={o} act={act} />)}
      </tbody>
    </table>
  );
}

function OrderRow({ game, o, act }: { game: RailGameState; o: StandingOrder; act: (a: RailAction) => void }) {
  const fmt = (n: number) => (o.market === 'rail' ? `${cur()}${n.toFixed(2)}` : quote(instrument(o.asset)!, n));
  const now = orderPrice(game, o);
  const terms = o.type === 'limit' ? `limit ${fmt(o.limit!)}`
    : o.type === 'stop' ? `stop ${fmt(o.stop!)}`
    : o.type === 'stopLimit' ? `stop ${fmt(o.stop!)}, limit ${fmt(o.limit!)}${o.armed ? ' (stop crossed)' : ''}`
    : `trail ${Math.round(o.trail! * 100)}% from ${fmt(o.mark ?? now ?? 0)}`;
  return (
    <tr>
      <td><span className={o.side === 'sell' ? 'down' : 'up'}>{SIDE_LABEL[o.side]}</span> {o.qty.toLocaleString('en-US')} {orderAssetName(game, o)}</td>
      <td className="small">{ORDER_LABEL[o.type]}, {terms}{o.good === 'month' ? ', this month' : ''}</td>
      <td className="num">{now === null ? '—' : fmt(now)}</td>
      <td><button className="link small" onClick={() => act({ type: 'cancelOrder', id: o.id })}>Cancel</button></td>
    </tr>
  );
}
