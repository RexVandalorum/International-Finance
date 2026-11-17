import { assetProblem, exchangeOf, instrument, quote, tradeAsset } from './exchange';
import { buyShares, sellShares, sharesCost, worldOf, type RailGameState, type RailNews } from './railGame';
import { cur } from './money';

// Your broker's book: orders left with him to be filled when the price comes
// to them, as a modern trading app keeps them. A limit order buys at or below
// a price, or sells at or above it. A stop order waits for the price to cross
// a line and then deals at the market: the stop-loss. A stop-limit waits for
// the line and then becomes a limit order. A trailing stop follows the price
// as it moves your way and sells (or buys) when it turns back by the margin
// you set. The broker looks at the book whenever prices move: every week and
// at the month's close.

export type OrderType = 'limit' | 'stop' | 'stopLimit' | 'trailing';
export type OrderMarket = 'rail' | 'exchange';

export interface StandingOrder {
  id: string;
  market: OrderMarket;
  /** A railroad's id or an instrument's. */
  asset: string;
  side: 'buy' | 'sell';
  /** Shares of a railroad, lots on the Exchange. */
  qty: number;
  type: OrderType;
  limit?: number;
  stop?: number;
  /** For a trailing stop, how far the price may turn back, as a share of it. */
  trail?: number;
  /** The best price seen since the order went in, for a trailing stop. */
  mark?: number;
  /** A stop-limit whose stop has been crossed and now waits on its limit. */
  armed?: boolean;
  /** Good until cancelled, or for the rest of this month only. */
  good: 'gtc' | 'month';
  /** Months since the start of the year 0 when it was placed. */
  placed: number;
}

export const ORDER_LABEL: Record<OrderType, string> = { limit: 'Limit', stop: 'Stop', stopLimit: 'Stop-limit', trailing: 'Trailing stop' };
/** The most orders a broker will hold for you. */
export const MAX_ORDERS = 20;

/** The price an order is watching. */
export function orderPrice(state: RailGameState, o: Pick<StandingOrder, 'market' | 'asset'>): number | null {
  if (o.market === 'rail') return state.companies[o.asset]?.price ?? null;
  const i = instrument(o.asset);
  return i ? exchangeOf(state).prices[o.asset] ?? i.base : null;
}

/** A name for what the order deals in. */
export function orderAssetName(state: RailGameState, o: Pick<StandingOrder, 'market' | 'asset'>): string {
  if (o.market === 'rail') return worldOf(state).network.railroads.get(o.asset)?.short ?? o.asset;
  return instrument(o.asset)?.short ?? o.asset;
}

export function orderProblem(state: RailGameState, o: Omit<StandingOrder, 'id' | 'placed' | 'mark' | 'armed'>): string | null {
  if (state.finished) return 'The game is over.';
  if ((state.orders?.length ?? 0) >= MAX_ORDERS) return `Your broker holds ${MAX_ORDERS} orders at most.`;
  const price = orderPrice(state, o);
  if (price === null) return 'Nothing of that name is dealt in.';
  if (!Number.isInteger(o.qty) || o.qty <= 0) return 'Name a quantity.';
  const needs = { limit: ['limit'], stop: ['stop'], stopLimit: ['stop', 'limit'], trailing: ['trail'] }[o.type] as ('limit' | 'stop' | 'trail')[];
  for (const k of needs) if (!(Number(o[k]) > 0)) return k === 'trail' ? 'Set how far it may trail.' : `Set a ${k} price.`;
  if (o.type === 'trailing' && o.trail! >= 0.5) return 'Trail by less than half the price.';
  if (o.side === 'sell' && o.market === 'rail' && (state.holdings[o.asset] ?? 0) <= 0) return 'You hold none of it to sell.';
  if (o.side === 'sell' && o.market === 'exchange' && (exchangeOf(state).held[o.asset] ?? 0) <= 0) return 'You hold none of it to sell.';
  // An order that would fill at once is a market order: say so rather than take it.
  if (o.type === 'limit' && (o.side === 'buy' ? price <= o.limit! : price >= o.limit!)) return `The price is ${o.side === 'buy' ? 'already at or below' : 'already at or above'} your limit: deal at the market instead.`;
  if ((o.type === 'stop' || o.type === 'stopLimit') && (o.side === 'buy' ? price >= o.stop! : price <= o.stop!)) return `The price is already past your stop.`;
  return null;
}

/** Leave an order with the broker. Mutates the state; the caller checks orderProblem first. */
export function placeOrder(state: RailGameState, o: Omit<StandingOrder, 'id' | 'placed' | 'mark' | 'armed'>): void {
  const price = orderPrice(state, o)!;
  (state.orders ??= []).push({ ...o, id: `o${state.nextId++}`, placed: state.year * 12 + state.month - 1, ...(o.type === 'trailing' ? { mark: price } : {}) });
}

export function cancelOrder(state: RailGameState, id: string): void {
  state.orders = (state.orders ?? []).filter((o) => o.id !== id);
}

/** Whether an order's terms are met at this price, moving its trail and arming its stop as it goes. Mutates the order. */
function due(o: StandingOrder, price: number): boolean {
  const buy = o.side === 'buy';
  if (o.type === 'limit') return buy ? price <= o.limit! : price >= o.limit!;
  if (o.type === 'stop') return buy ? price >= o.stop! : price <= o.stop!;
  if (o.type === 'stopLimit') {
    if (!o.armed && (buy ? price >= o.stop! : price <= o.stop!)) o.armed = true;
    return !!o.armed && (buy ? price <= o.limit! : price >= o.limit!);
  }
  // Trailing: the mark follows the price your way, and the order goes when it turns back by the trail.
  o.mark = buy ? Math.min(o.mark ?? price, price) : Math.max(o.mark ?? price, price);
  return buy ? price >= o.mark * (1 + o.trail!) : price <= o.mark * (1 - o.trail!);
}

const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;

/** The broker goes through the book at the new prices: fills what is due, and drops what can no longer be. Mutates the state. */
export function runOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length || state.finished) return;
  const keep: StandingOrder[] = [];
  for (const o of state.orders) {
    const price = orderPrice(state, o);
    const name = orderAssetName(state, o);
    if (price === null) {
      news.push({ kind: 'market', text: `Your broker cancels your order in ${name}: it is no longer dealt in.` });
      continue;
    }
    if (!due(o, price)) {
      keep.push(o);
      continue;
    }
    const what = `${ORDER_LABEL[o.type].toLowerCase()} order to ${o.side}`;
    if (o.market === 'rail') {
      const n = o.side === 'sell' ? Math.min(o.qty, state.holdings[o.asset] ?? 0) : o.qty;
      if (n <= 0) {
        news.push({ kind: 'market', text: `Your ${what} ${name} comes due, but you no longer hold any. Your broker cancels it.` });
        continue;
      }
      if (o.side === 'buy') {
        const cost = sharesCost(state, o.asset, n);
        if (!buyShares(state, o.asset, n)) {
          news.push({ kind: 'market', text: `Your ${what} ${n.toLocaleString('en-US')} ${name} comes due at ${cur()}${price.toFixed(2)}, but you have not the ${money(cost)} it would take. Your broker cancels it.` });
          continue;
        }
        news.push({ kind: 'market', text: `Your broker fills your ${what} ${n.toLocaleString('en-US')} ${name} shares at about ${cur()}${price.toFixed(2)}: ${money(cost)}.` });
      } else {
        const got = sellShares(state, o.asset, n);
        news.push({ kind: 'market', text: `Your broker fills your ${what} ${n.toLocaleString('en-US')} ${name} shares at about ${cur()}${price.toFixed(2)}, for ${money(got)}.` });
      }
      continue;
    }
    const i = instrument(o.asset)!;
    const lots = o.side === 'sell' ? -Math.min(o.qty, exchangeOf(state).held[o.asset] ?? 0) : o.qty;
    const why = lots === 0 ? 'You no longer hold any' : assetProblem(state, o.asset, lots);
    if (why) {
      news.push({ kind: 'market', text: `Your ${what} ${name} comes due at ${quote(i, price)}, but it cannot be filled: ${why.replace(/\.$/, '').toLowerCase()}. Your broker cancels it.` });
      continue;
    }
    tradeAsset(state, o.asset, lots, news);
  }
  state.orders = keep;
  trimSellOrders(state, news);
}

/**
 * Sell orders follow what you hold: one for more than you have is cut down to it, and one for
 * something you no longer hold at all is struck from the book. Mutates the state.
 */
export function trimSellOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length) return;
  const held = (o: StandingOrder) => (o.market === 'rail' ? state.holdings[o.asset] ?? 0 : exchangeOf(state).held[o.asset] ?? 0);
  const gone: StandingOrder[] = [];
  state.orders = state.orders.filter((o) => {
    if (o.side !== 'sell') return true;
    const h = Math.max(0, held(o));
    if (h <= 0) { gone.push(o); return false; }
    if (o.qty > h) o.qty = h;
    return true;
  });
  if (gone.length) news.push({ kind: 'market', text: `You hold no more ${[...new Set(gone.map((o) => orderAssetName(state, o)))].join(' or ')}, so your broker strikes the sell ${gone.length === 1 ? 'order' : 'orders'} for it from the book.` });
}

/** At the month's close, orders good for the month only lapse. Mutates the state. */
export function lapseOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length) return;
  const lapsed = state.orders.filter((o) => o.good === 'month');
  if (!lapsed.length) return;
  state.orders = state.orders.filter((o) => o.good !== 'month');
  news.push({ kind: 'market', text: `${lapsed.length === 1 ? 'An order' : `${lapsed.length} orders`} left with your broker for the month ${lapsed.length === 1 ? 'lapses' : 'lapse'} unfilled: ${lapsed.map((o) => `${o.side} ${orderAssetName(state, o)}`).join(', ')}.` });
}
