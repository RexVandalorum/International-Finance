import { validOrderInput } from './actionValidation';
import { assetProblem, exchangeOf, instrument, quote, tradeAsset } from './exchange';
import { buyShares, sellShares, sharesCost, worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { coverFirm, firmAt, firmCoverProblem, firmTradeProblem, shortOfFirm, tradeFirm } from './firmMarket';
import { coverProblem, coverShort, shortOf } from './street';
import { coverRailShort, railCoverProblem, railShortOf } from './railShort';

// Your broker's book: orders left with him to be filled when the price comes
// to them, as a modern trading app keeps them. A limit order buys at or below
// a price, or sells at or above it. A stop order waits for the price to cross
// a line and then deals at the market: the stop-loss. A stop-limit waits for
// the line and then becomes a limit order. A trailing stop follows the price
// as it moves your way and sells (or buys) when it turns back by the margin
// you set. A cover order buys back what you sold short on the Exchange: a
// limit to take the profit when the price falls to it, a stop to cut the loss
// when it rises to it. The broker looks at the book whenever prices move:
// every week and at the month's close.

export type OrderType = 'limit' | 'stop' | 'stopLimit' | 'trailing';
export type OrderMarket = 'rail' | 'exchange' | 'firm';
export type OrderSide = 'buy' | 'sell' | 'cover';

export interface StandingOrder {
  id: string;
  market: OrderMarket;
  /** A railroad's id, an instrument's, or an industrial firm's key. */
  asset: string;
  /** A cover buys back a short on the Exchange; it watches the price as a buy does. */
  side: OrderSide;
  /** Shares of a railroad or a firm, lots on the Exchange. */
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

/** What each side is called in the book. */
export const SIDE_LABEL: Record<OrderSide, string> = { buy: 'Buy', sell: 'Sell', cover: 'Cover' };

export const ORDER_LABEL: Record<OrderType, string> = { limit: 'Limit', stop: 'Stop', stopLimit: 'Stop-limit', trailing: 'Trailing stop' };
/** The most orders a broker will hold for you. */
export const MAX_ORDERS = 20;

/** The price an order is watching. */
export function orderPrice(state: RailGameState, o: Pick<StandingOrder, 'market' | 'asset'>): number | null {
  if (o.market === 'rail') return state.companies[o.asset]?.price ?? null;
  if (o.market === 'firm') return firmAt(state, o.asset)?.f.quote?.price ?? null;
  const i = instrument(o.asset);
  return i ? exchangeOf(state).prices[o.asset] ?? i.base : null;
}

/** A name for what the order deals in. */
export function orderAssetName(state: RailGameState, o: Pick<StandingOrder, 'market' | 'asset'>): string {
  if (o.market === 'rail') return worldOf(state).network.railroads.get(o.asset)?.short ?? o.asset;
  if (o.market === 'firm') return firmAt(state, o.asset)?.f.name ?? 'a company';
  return instrument(o.asset)?.short ?? o.asset;
}

export function orderProblem(state: RailGameState, o: Omit<StandingOrder, 'id' | 'placed' | 'mark' | 'armed'>): string | null {
  if (state.finished) return 'The game is over.';
  if (!validOrderInput(o)) return 'Name valid order terms and a whole quantity.';
  if ((state.orders?.length ?? 0) >= MAX_ORDERS) return `Your broker holds ${MAX_ORDERS} orders at most.`;
  const price = orderPrice(state, o);
  if (price === null) return 'Nothing of that name is dealt in.';
  if (!Number.isInteger(o.qty) || o.qty <= 0) return 'Name a quantity.';
  const needs = { limit: ['limit'], stop: ['stop'], stopLimit: ['stop', 'limit'], trailing: ['trail'] }[o.type] as ('limit' | 'stop' | 'trail')[];
  for (const k of needs) if (!(Number(o[k]) > 0)) return k === 'trail' ? 'Set how far it may trail.' : `Set a ${k} price.`;
  if (o.type === 'trailing' && o.trail! >= 0.5) return 'Trail by less than half the price.';
  if (o.side === 'sell' && o.market === 'rail' && (state.holdings[o.asset] ?? 0) <= 0) return 'You hold none of it to sell.';
  if (o.side === 'sell' && o.market === 'firm' && (firmAt(state, o.asset)?.f.mine ?? 0) <= 0) return 'You hold none of it to sell.';
  if (o.side === 'sell' && o.market === 'exchange' && (exchangeOf(state).held[o.asset] ?? 0) <= 0) return 'You hold none of it to sell.';
  const short = o.market === 'exchange' ? shortOf(state, o.asset) : undefined;
  const railShort = o.market === 'rail' ? railShortOf(state, o.asset) : o.market === 'firm' ? shortOfFirm(state, o.asset) : undefined;
  if (o.side === 'buy' && (short || railShort)) return 'You are short of it, so leave a cover order to buy back your short at a price.';
  if (o.side === 'cover') {
    if (railShort) {
      if (o.qty > railShort.shares) return `You are short only ${railShort.shares.toLocaleString('en-US')} shares.`;
    } else {
      if (!short) return 'You are not short of it.';
      if (o.qty > short.lots) return `You are short only ${short.lots.toLocaleString('en-US')} ${short.lots === 1 ? 'lot' : 'lots'}.`;
    }
  }
  // An order that would fill at once is a market order: say so rather than take it.
  const buy = o.side !== 'sell';
  if (o.type === 'limit' && (buy ? price <= o.limit! : price >= o.limit!)) return `The price is ${buy ? 'already at or below' : 'already at or above'} your limit, so deal at the market instead.`;
  if ((o.type === 'stop' || o.type === 'stopLimit') && (buy ? price >= o.stop! : price <= o.stop!)) return `The price is already past your stop.`;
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
  const buy = o.side !== 'sell';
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

const money = (n: number) => `${coin(n)}`;

/** Fill an order in an industrial firm's shares that has come due, or cancel it and say why. Mutates the state. */
function fillFirmOrder(state: RailGameState, o: StandingOrder, price: number, what: string, news: RailNews[]): void {
  const name = orderAssetName(state, o);
  const f = firmAt(state, o.asset)!.f;
  const most = o.side === 'sell' ? f.mine ?? 0 : o.side === 'cover' ? shortOfFirm(state, o.asset)?.shares ?? 0 : o.qty;
  const n = Math.min(o.qty, most);
  const why = n <= 0 ? (o.side === 'cover' ? 'You are no longer short of it' : 'You no longer hold any') : o.side === 'cover' ? firmCoverProblem(state, o.asset, n) : firmTradeProblem(state, o.asset, o.side, n);
  if (why) {
    news.push({ kind: 'market', text: `Your ${what} ${name} comes due at ${coin(price, 2)}, but it cannot be filled (${why.replace(/\.$/, '').toLowerCase()}). Your broker cancels it.` });
    return;
  }
  if (o.side === 'cover') return coverFirm(state, o.asset, n, news);
  const amount = tradeFirm(state, o.asset, o.side, n);
  news.push({ kind: 'market', text: `Your broker fills your ${what} ${n.toLocaleString('en-US')} ${name} shares at about ${coin(price, 2)}, for ${money(amount)}.` });
}

/** The broker goes through the book at the new prices: fills what is due, and drops what can no longer be. Mutates the state. */
export function runOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length || state.finished) return;
  const keep: StandingOrder[] = [];
  for (const o of state.orders) {
    const price = orderPrice(state, o);
    const name = orderAssetName(state, o);
    if (price === null) {
      news.push({ kind: 'market', text: `Your broker cancels your order in ${name}, as it is no longer dealt in.` });
      continue;
    }
    if (!due(o, price)) {
      keep.push(o);
      continue;
    }
    const what = `${ORDER_LABEL[o.type].toLowerCase()} order to ${o.side === 'cover' ? 'cover your short in' : o.side}`;
    if (o.market === 'rail' && o.side === 'cover') {
      const n = Math.min(o.qty, railShortOf(state, o.asset)?.shares ?? 0);
      const why = n <= 0 ? 'You are no longer short of it' : railCoverProblem(state, o.asset, n);
      if (why) {
        news.push({ kind: 'market', text: `Your ${what} ${name} comes due at ${coin(price, 2)}, but it cannot be filled (${why.replace(/\.$/, '').toLowerCase()}). Your broker cancels it.` });
        continue;
      }
      coverRailShort(state, o.asset, n, news);
      continue;
    }
    if (o.market === 'rail') {
      const n = o.side === 'sell' ? Math.min(o.qty, state.holdings[o.asset] ?? 0) : o.qty;
      if (n <= 0) {
        news.push({ kind: 'market', text: `Your ${what} ${name} comes due, but you no longer hold any. Your broker cancels it.` });
        continue;
      }
      if (o.side === 'buy') {
        const cost = sharesCost(state, o.asset, n);
        if (!buyShares(state, o.asset, n)) {
          news.push({ kind: 'market', text: `Your ${what} ${n.toLocaleString('en-US')} ${name} comes due at ${coin(price, 2)}, but you have not the ${money(cost)} it would take. Your broker cancels it.` });
          continue;
        }
        news.push({ kind: 'market', text: `Your broker fills your ${what} ${n.toLocaleString('en-US')} ${name} shares at about ${coin(price, 2)}, for ${money(cost)}.` });
      } else {
        const got = sellShares(state, o.asset, n);
        news.push({ kind: 'market', text: `Your broker fills your ${what} ${n.toLocaleString('en-US')} ${name} shares at about ${coin(price, 2)}, for ${money(got)}.` });
      }
      continue;
    }
    if (o.market === 'firm') {
      fillFirmOrder(state, o, price, what, news);
      continue;
    }
    const i = instrument(o.asset)!;
    if (o.side === 'cover') {
      const n = Math.min(o.qty, shortOf(state, o.asset)?.lots ?? 0);
      const why = n <= 0 ? 'You are no longer short of it' : coverProblem(state, o.asset, n);
      if (why) {
        news.push({ kind: 'market', text: `Your ${what} ${name} comes due at ${quote(i, price)}, but it cannot be filled (${why.replace(/\.$/, '').toLowerCase()}). Your broker cancels it.` });
        continue;
      }
      coverShort(state, o.asset, n, news);
      continue;
    }
    const lots = o.side === 'sell' ? -Math.min(o.qty, exchangeOf(state).held[o.asset] ?? 0) : o.qty;
    const why = lots === 0 ? 'You no longer hold any' : assetProblem(state, o.asset, lots);
    if (why) {
      news.push({ kind: 'market', text: `Your ${what} ${name} comes due at ${quote(i, price)}, but it cannot be filled (${why.replace(/\.$/, '').toLowerCase()}). Your broker cancels it.` });
      continue;
    }
    tradeAsset(state, o.asset, lots, news);
  }
  state.orders = keep;
  trimSellOrders(state, news);
}

/**
 * Sell orders follow what you hold: one for more than you have is cut down to it, and one for
 * something you no longer hold at all is struck from the book. Cover orders follow your shorts
 * the same way. Mutates the state.
 */
export function trimSellOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length) return;
  const held = (o: StandingOrder) => (o.market === 'rail' ? state.holdings[o.asset] ?? 0 : o.market === 'firm' ? firmAt(state, o.asset)?.f.mine ?? 0 : exchangeOf(state).held[o.asset] ?? 0);
  const gone: StandingOrder[] = [];
  const covers: StandingOrder[] = [];
  state.orders = state.orders.filter((o) => {
    if (o.side === 'cover') {
      const lots = o.market === 'rail' ? railShortOf(state, o.asset)?.shares ?? 0 : o.market === 'firm' ? shortOfFirm(state, o.asset)?.shares ?? 0 : shortOf(state, o.asset)?.lots ?? 0;
      if (lots <= 0) { covers.push(o); return false; }
      if (o.qty > lots) o.qty = lots;
      return true;
    }
    if (o.side !== 'sell') return true;
    const h = Math.max(0, held(o));
    if (h <= 0) { gone.push(o); return false; }
    if (o.qty > h) o.qty = h;
    return true;
  });
  if (gone.length) news.push({ kind: 'market', text: `You hold no more ${[...new Set(gone.map((o) => orderAssetName(state, o)))].join(' or ')}, so your broker strikes the sell ${gone.length === 1 ? 'order' : 'orders'} for it from the book.` });
  if (covers.length) news.push({ kind: 'market', text: `You are no longer short of ${[...new Set(covers.map((o) => orderAssetName(state, o)))].join(' or ')}, so your broker strikes the cover ${covers.length === 1 ? 'order' : 'orders'} from the book.` });
}

/** At the month's close, orders good for the month only lapse. Mutates the state. */
export function lapseOrders(state: RailGameState, news: RailNews[]): void {
  if (!state.orders?.length) return;
  const lapsed = state.orders.filter((o) => o.good === 'month');
  if (!lapsed.length) return;
  state.orders = state.orders.filter((o) => o.good !== 'month');
  news.push({ kind: 'market', text: `${lapsed.length === 1 ? 'An order' : `${lapsed.length} orders`} left with your broker for the month ${lapsed.length === 1 ? 'lapses' : 'lapse'} unfilled, for ${lapsed.map((o) => `${o.side} ${orderAssetName(state, o)}`).join(', ')}.` });
}
