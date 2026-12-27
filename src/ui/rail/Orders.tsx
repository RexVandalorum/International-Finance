import { railShortOf } from '../../sim/rail/railShort';
import { useState } from 'react';
import { exchangeOf, instrument, quote } from '../../sim/rail/exchange';
import { MAX_ORDERS, ORDER_LABEL, orderAssetName, orderPrice, orderProblem, SIDE_LABEL, type OrderMarket, type OrderSide, type OrderType, type StandingOrder } from '../../sim/rail/orders';
import { SHORT_MAINTAIN, shortEquity, shortOf, shortValue } from '../../sim/rail/street';
import { railShortEquity, railShortValue } from '../../sim/rail/railShort';
import { firmAt, firmShortEquity, firmShortValue, listedFirms, shortOfFirm } from '../../sim/rail/firmMarket';
import { formatDollars } from '../format';
import { averageCost, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { Help } from './Icons';
import { CoinInput } from './CoinInput';
import { coin } from '../../sim/rail/money';
import { WarnLine } from './WarnLine';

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
export function OrderForm({ game, act, market, asset, qty: start }: { game: RailGameState; act: (a: RailAction) => void; market: OrderMarket; asset: string; qty?: number }) {
  const price = orderPrice(game, { market, asset }) ?? 0;
  // While you are short of a thing, the only order to leave on it is one to buy the short back.
  const railShort = market === 'rail' ? railShortOf(game, asset) : market === 'firm' ? shortOfFirm(game, asset) : undefined;
  const byShare = market !== 'exchange';
  const short = market === 'exchange' ? shortOf(game, asset) : railShort ? { lots: railShort.shares } : undefined;
  const sides: OrderSide[] = short ? ['cover'] : ['buy', 'sell'];
  const [chosen, setSide] = useState<OrderSide>('buy');
  const side: OrderSide = sides.includes(chosen) ? chosen : sides[0]!;
  const buying = side !== 'sell';
  const [qty, setQty] = useState(short?.lots ?? start ?? (byShare ? 100 : 1));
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
  const unit = byShare ? 'shares' : 'lots';
  const fmt = (n: number) => (byShare ? `${coin(n, 2)}` : quote(instrument(asset)!, n));
  const name = orderAssetName(game, { market, asset });
  const held = market === 'rail' ? game.holdings[asset] ?? 0 : market === 'firm' ? firmAt(game, asset)?.f.mine ?? 0 : exchangeOf(game).held[asset] ?? 0;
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
            data-tip={s === 'cover' ? 'Buy back what you sold short. A limit takes the profit as it falls, and a stop cuts the loss as it rises.' : undefined}>{SIDE_LABEL[s]}</button>)}
        </span>
        <label>Type <select value={type} onChange={(e) => setType(e.target.value as OrderType)}>{TYPES.map((t) => <option key={t} value={t}>{ORDER_LABEL[t]}</option>)}</select></label>
        <label>{byShare ? 'Shares' : 'Lots'} <input type="number" min={1} step={byShare ? 10 : 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></label>
        {(type === 'stop' || type === 'stopLimit') && <label>Stop <CoinInput min={0} step="any" value={stop} onSum={setStop} /></label>}
        {(type === 'limit' || type === 'stopLimit') && <label>Limit <CoinInput min={0} step="any" value={limit} onSum={setLimit} /></label>}
        {type === 'trailing' && (
          <label>Trail by <select value={trail} onChange={(e) => setTrail(Number(e.target.value))}>{TRAILS.map((t) => <option key={t} value={t}>{Math.round(t * 100)}%</option>)}</select></label>
        )}
        <label>Good for <select value={good} onChange={(e) => setGood(e.target.value as 'gtc' | 'month')}>
          <option value="gtc">Until canceled</option>
          <option value="month">This month only</option>
        </select></label>
      </div>
      <div className="order-go">
        <button className="place-order" disabled={!!problem} data-tip={problem ?? 'It waits on the book until the price is reached, or you cancel it'} onClick={() => act({ type: 'placeOrder', order })}>Place the Order</button>
        <span className="small">{words}</span>
      </div>
      <p className="quiet small">{TYPE_HELP[type]} The price now is <strong>{fmt(price)}</strong>{held ? `. You hold ${held.toLocaleString('en-US')} ${unit}` : ''}{short ? `. You are short ${short.lots.toLocaleString('en-US')} ${short.lots === 1 ? unit.slice(0, -1) : unit}` : ''}.</p>
      <WarnLine>{problem}</WarnLine>
      {mine.length > 0 && <OrderTable game={game} act={act} orders={mine} />}
    </div>
  );
}

/** Every order on the book, with a cancel for each. */
/** All your positions together: what they are worth, what they have gained on what you paid, and shorts near a buy-in. */
export function positionsSummary(game: RailGameState): { value: number; gain: number; base: number; atRisk: string[] } {
  const { network } = worldOf(game);
  let value = 0;
  let gain = 0;
  let base = 0;
  const atRisk: string[] = [];
  for (const [id, n] of Object.entries(game.holdings)) {
    const c = game.companies[id];
    if (!c || n <= 0) continue;
    const avg = averageCost(game, id) ?? c.price;
    value += n * c.price;
    gain += n * (c.price - avg);
    base += n * avg;
  }
  for (const [id, p] of Object.entries(game.railShorts ?? {})) {
    const eq = railShortEquity(game, id);
    value += eq;
    gain += eq - p.deposit;
    base += p.proceeds;
    // Within half the broker's margin of a buy-in.
    if (eq < railShortValue(game, id) * SHORT_MAINTAIN * 1.5) atRisk.push(network.railroads.get(id)?.short ?? id);
  }
  for (const { f, key } of listedFirms(game)) {
    if (f.mine && f.cost) {
      value += f.mine * f.quote!.price;
      gain += f.mine * f.quote!.price - f.cost;
      base += f.cost;
    }
    const p = shortOfFirm(game, key);
    if (!p) continue;
    const eq = firmShortEquity(game, key);
    value += eq;
    gain += eq - p.deposit;
    base += p.proceeds;
    if (eq < firmShortValue(game, key) * SHORT_MAINTAIN * 1.5) atRisk.push(f.name);
  }
  const x = exchangeOf(game);
  for (const [id, lots] of Object.entries(x.held)) {
    const i = instrument(id);
    if (!i || lots <= 0) continue;
    const v = lots * i.lot * (x.prices[id] ?? i.base);
    value += v;
    gain += v - (x.cost[id] ?? v);
    base += x.cost[id] ?? v;
  }
  for (const [id, p] of Object.entries(x.short ?? {})) {
    const eq = shortEquity(x, id);
    value += eq;
    gain += eq - p.deposit;
    base += p.proceeds;
    if (eq < shortValue(x, id) * SHORT_MAINTAIN * 1.5) atRisk.push(instrument(id)?.short ?? id);
  }
  return { value, gain, base, atRisk };
}

const FOLD_KEY = 'international-finance:rail:orders-shut';

/** The orders on the book, folded to one line: how many, what they come to, how your positions stand, and any short near a buy-in. */
export function StandingOrders({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const orders = game.orders ?? [];
  const [shut, setShutState] = useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const setShut = (v: boolean) => {
    setShutState(v);
    try {
      localStorage.setItem(FOLD_KEY, v ? '1' : '0');
    } catch {
      // Lasts for this visit.
    }
  };
  const sum = positionsSummary(game);
  const onBook = orders.reduce((s, o) => s + o.qty * (orderPrice(game, o) ?? 0) * (o.market === 'exchange' ? instrument(o.asset)?.lot ?? 1 : 1), 0);
  const pct = sum.base > 0 ? sum.gain / sum.base : 0;
  const line = (
    <>
      {orders.length} {orders.length === 1 ? 'order' : 'orders'}, {formatDollars(onBook)}
      {' · '}positions {formatDollars(sum.value)}, <span className={sum.gain < 0 ? 'down' : sum.gain > 0 ? 'up' : ''}>{sum.gain < 0 ? '−' : '+'}{formatDollars(Math.abs(sum.gain))} ({sum.gain < 0 ? '−' : '+'}{(Math.abs(pct) * 100).toFixed(1)}%)</span>
      {sum.atRisk.length > 0 && <strong className="risk-flag" data-tip={`Near a buy-in are ${sum.atRisk.join(', ')}. Your broker buys a short in if the price climbs much further.`} aria-label={`Shorts near a buy-in, ${sum.atRisk.join(', ')}`}> !</strong>}
    </>
  );
  return (
    <section className={`panel broker-book${shut ? ' shut' : ''}`}>
      <h2 className="fold-head">
        <button type="button" className="fold-toggle" aria-expanded={!shut} onClick={() => setShut(!shut)}>
          <span aria-hidden="true">{shut ? '▸' : '▾'}</span> Orders and Positions
        </button>
        <Help topic="orders" />
        <span className="fold-sum quiet small">{line}</span>
      </h2>
      {!shut && (orders.length
        ? <>
            <p className="quiet small" data-tip="Your broker looks at the book each week and at the month's close. Leave a new order from the order form under any stock, bond or commodity.">{orders.length} of {MAX_ORDERS} at most.</p>
            <OrderTable game={game} act={act} orders={orders} />
          </>
        : <p className="quiet small" data-tip="Leave one from the order form under any stock, bond or commodity. Your broker looks at the book each week and at the month's close.">No orders on the book.</p>)}
      {!shut && sum.atRisk.length > 0 && <p className="small down">Near a buy-in are {sum.atRisk.join(', ')}. Your broker buys a short in, without asking, if the price climbs much further.</p>}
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
  const fmt = (n: number) => (o.market !== 'exchange' ? `${coin(n, 2)}` : quote(instrument(o.asset)!, n));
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
