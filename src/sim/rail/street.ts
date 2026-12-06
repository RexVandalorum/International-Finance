import { BROKERS } from './broker';
import { assetFill, defaulted, exchangeOf, instrument, INSTRUMENTS, listed, quote, type Exchange, type Instrument } from './exchange';
import { recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { baronActive } from './rivals';
import { cur } from './money';

// The Street's rougher trade. Selling short: you sell what you do not own,
// borrowed through your broker, and buy it back later, cheaper if you are
// right. The broker keeps the money from the sale and half as much again of
// yours as a deposit, charges for the loan of the paper, and buys you in if
// the price runs too far against you. And the operators: now and then one of
// the barons works a bear raid or a corner on the Exchange, and those long or
// short of the thing he picks feel it.

/** Your own money put up against a short sale, as a share of what it brought. */
export const SHORT_MARGIN = 0.5;
/** Below this share of what the paper would cost to buy back, the broker buys you in. */
export const SHORT_MAINTAIN = 0.25;
/** What the loan of the paper costs a year, on its value. */
export const SHORT_FEE = 0.06;

export interface ShortPosition {
  lots: number;
  /** What the sales brought, held by the broker. */
  proceeds: number;
  /** Your own money held with it. */
  deposit: number;
}

export type OpKind = 'raid' | 'corner';

/** A baron's operation on the Exchange. */
export interface StreetOp {
  baron: string;
  id: string;
  kind: OpKind;
  /** Months still to run. */
  left: number;
  /** How far he moves the price each month, as a share of it. */
  push: number;
}

const money = (x: number) => `${cur()}${Math.round(Math.abs(x)).toLocaleString('en-US')}`;
const lotsWord = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'lot' : 'lots'}`;
const tick = (i: Instrument, p: number) => (i.base < 10 ? Math.round(p * 1000) / 1000 : Math.round(p * 8) / 8);

/** What can be sold short: shares, commodities and company bonds. Governments are not lent. */
export function shortable(i: Instrument): boolean {
  return i.kind !== 'government';
}

export function shortOf(state: RailGameState, id: string): ShortPosition | undefined {
  return state.exchange?.short?.[id];
}

/** What a short position is worth to you now: the money held against it, less what buying it back would cost. */
export function shortEquity(x: Exchange, id: string): number {
  const p = x.short?.[id];
  const i = instrument(id);
  if (!p || !i) return 0;
  return p.deposit + p.proceeds - p.lots * i.lot * (x.prices[id] ?? i.base);
}

/** What it would cost to buy a short position back at the quoted price. */
export function shortValue(x: Exchange, id: string): number {
  const p = x.short?.[id];
  const i = instrument(id);
  return p && i ? p.lots * i.lot * (x.prices[id] ?? i.base) : 0;
}

/** The price at which the broker would buy you in. */
export function buyInPrice(x: Exchange, id: string): number {
  const p = x.short?.[id];
  const i = instrument(id);
  if (!p || !i) return 0;
  return (p.deposit + p.proceeds) / ((1 + SHORT_MAINTAIN) * p.lots * i.lot);
}

export function shortProblem(state: RailGameState, id: string, lots: number): string | null {
  const i = instrument(id);
  if (!i) return 'Nothing of that name is dealt in.';
  if (state.finished) return 'The game is over.';
  if (!Number.isInteger(lots) || lots <= 0) return 'Name a number of lots.';
  if (!shortable(i)) return 'Nobody lends government bonds to sell short.';
  if (!listed(state, i) || defaulted(state, i)) return 'It is not dealt in now.';
  const x = exchangeOf(state);
  if ((x.held[id] ?? 0) > 0) return 'Sell what you hold before you go short.';
  if (state.orders?.some((o) => o.market === 'exchange' && o.asset === id && o.side === 'buy')) return 'You have an order on the book to buy it: cancel that before you go short.';
  if (lots > i.depth * 20) return 'The market will not take so much at once.';
  const deposit = assetFill(state, id, -lots) * lots * i.lot * SHORT_MARGIN;
  if (state.cash < deposit) return `Your broker wants ${money(deposit)} of your own money put up, and you have not got it.`;
  return null;
}

/** Sell short. Mutates the state; the caller checks shortProblem first. */
export function sellShort(state: RailGameState, id: string, lots: number, news: RailNews[]): void {
  const i = instrument(id)!;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const fill = assetFill(state, id, -lots);
  const proceeds = fill * lots * i.lot;
  const deposit = proceeds * SHORT_MARGIN;
  state.cash -= deposit;
  const p = (x.short ??= {})[id] ?? { lots: 0, proceeds: 0, deposit: 0 };
  x.short[id] = { lots: p.lots + lots, proceeds: p.proceeds + proceeds, deposit: p.deposit + deposit };
  x.prices[id] = tick(i, x.prices[id]! * (1 - (lots / i.depth) * 0.01));
  recordDeal(state, { side: 'sell', id, qty: lots, amount: proceeds, exchange: true, short: true });
  news.push({ kind: 'market', text: `You sell ${lotsWord(lots)} of ${i.short} short at ${quote(i, fill)}. Your broker holds the ${money(proceeds)} it brings and ${money(deposit)} of your own against the day you buy it back.` });
}

export function coverProblem(state: RailGameState, id: string, lots: number): string | null {
  const p = shortOf(state, id);
  if (!p) return 'You are not short of it.';
  if (!Number.isInteger(lots) || lots <= 0) return 'Name a number of lots.';
  if (lots > p.lots) return `You are short only ${lotsWord(p.lots)}.`;
  return null;
}

/** Buy back what you sold short. Mutates the state; a forced one is the broker's doing. */
export function coverShort(state: RailGameState, id: string, lots: number, news: RailNews[], forced = false): void {
  const i = instrument(id)!;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const p = x.short![id]!;
  const fill = assetFill(state, id, lots);
  const cost = fill * lots * i.lot;
  const part = lots / p.lots;
  const sold = p.proceeds * part;
  const back = p.deposit * part;
  state.cash += back + sold - cost;
  if (lots >= p.lots) delete x.short![id];
  else x.short![id] = { lots: p.lots - lots, proceeds: p.proceeds - sold, deposit: p.deposit - back };
  x.prices[id] = tick(i, x.prices[id]! * (1 + (lots / i.depth) * 0.01));
  recordDeal(state, { side: 'buy', id, qty: lots, amount: cost, exchange: true, short: true });
  const gain = sold - cost;
  const result = `${gain >= 0 ? 'a profit' : 'a loss'} of ${money(gain)}`;
  news.push(forced
    ? { kind: 'market', pop: 'margin', text: `${i.short} has run against you. Your broker buys in your ${lotsWord(lots)} at ${quote(i, fill)} without waiting to be asked: ${result}.` }
    : { kind: 'market', text: `You buy in ${lotsWord(lots)} of ${i.short} at ${quote(i, fill)} and close ${lots >= p.lots ? 'your short' : 'part of your short'}: ${result}.` });
}

/** The month's reckoning on your shorts: the loan of the paper, the dividends you owe, and the broker's patience. Mutates the state. */
export function shortMonth(state: RailGameState, news: RailNews[]): void {
  const x = state.exchange;
  if (!x?.short || Object.keys(x.short).length === 0) return;
  let fee = 0;
  let owed = 0;
  for (const [id, p] of Object.entries(x.short)) {
    const i = instrument(id);
    if (!i) continue;
    fee += (shortValue(x, id) * SHORT_FEE) / 12;
    if ((state.month === 6 || state.month === 12) && i.income && !defaulted(state, i)) owed += (p.lots * i.lot * i.income) / 2;
  }
  state.cash -= fee + owed;
  if (owed > 0) news.push({ kind: 'market', text: `You owe the dividends and coupons on what you have sold short: ${money(owed)} this half year, paid to those who lent you the paper.` });
  for (const id of Object.keys(x.short)) {
    const value = shortValue(state.exchange!, id);
    if (shortEquity(state.exchange!, id) < value * SHORT_MAINTAIN) coverShort(state, id, state.exchange!.short![id]!.lots, news, true);
  }
}

/** A number from nothing to one, fixed for this game, month and purpose, so the railroads' own dice are not disturbed. */
export function roll(state: Pick<RailGameState, 'seed' | 'year' | 'month'>, salt: string): number {
  let h = (state.seed ^ ((state.year * 12 + state.month) * 2654435761)) >>> 0;
  for (let k = 0; k < salt.length; k++) h = Math.imul(h ^ salt.charCodeAt(k), 16777619) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 3266489917) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

/** Chance in a month, with nothing afoot, that some operator starts something. */
export const OP_CHANCE = 0.08;
/** How far a corner falls in the month it breaks. */
export const CORNER_BREAK = 0.22;

/** The barons with the temper and the money to work the Exchange. */
export function operators(state: RailGameState): { id: string; name: string; weight: number }[] {
  return worldOf(state).scenario.barons
    .filter((b) => baronActive(state, b) && (b.aims?.aggression ?? 0) >= 0.5 && (state.baronCash[b.id] ?? 0) >= 250_000)
    .map((b) => ({ id: b.id, name: b.name, weight: b.aims!.aggression }));
}

function baronName(state: RailGameState, id: string): string {
  return worldOf(state).scenario.barons.find((b) => b.id === id)?.name ?? 'An operator';
}

/** Whether your broker hears who is behind an operation. */
function wellConnected(state: RailGameState): boolean {
  return !!state.broker && !state.broker.frozen && BROKERS[state.broker.house].good === 'connected';
}

/** The operation some baron would start this month, if any: who, what, how and for how long. Changes nothing. */
export function planOp(state: RailGameState, x: Exchange): { baron: string; name: string; i: Instrument; kind: OpKind; left: number; push: number } | null {
  const ops = operators(state);
  if (ops.length === 0 || roll(state, 'street-start') >= OP_CHANCE) return null;
  let pick = roll(state, 'street-who') * ops.reduce((s, o) => s + o.weight, 0);
  const who = ops.find((o) => (pick -= o.weight) < 0) ?? ops[0]!;
  // Drew was the great bear; the rest would as soon corner as raid.
  const kind: OpKind = roll(state, 'street-kind') < (who.id === 'drew' ? 0.8 : 0.45) ? 'raid' : 'corner';
  const field = INSTRUMENTS.filter((i) => (i.kind === 'stock' || i.kind === 'commodity') && listed(state, i) && !defaulted(state, i));
  if (field.length === 0) return null;
  // Half the time he goes where you are exposed: a raid on what you hold, a corner in what you are short of.
  const yours = field.filter((i) => (kind === 'raid' ? (x.held[i.id] ?? 0) > 0 : !!x.short?.[i.id]));
  const pool = yours.length > 0 && roll(state, 'street-you') < 0.5 ? yours : field;
  const i = pool[Math.floor(roll(state, 'street-what') * pool.length)]!;
  const size = roll(state, 'street-size');
  return { baron: who.id, name: who.name, i, kind, left: 2 + Math.floor(roll(state, 'street-long') * 3), push: kind === 'raid' ? -(0.05 + 0.04 * size) : 0.06 + 0.05 * size };
}

function startOp(state: RailGameState, x: Exchange, news: RailNews[]): void {
  const plan = planOp(state, x);
  if (!plan) return;
  const { i, kind } = plan;
  x.op = { baron: plan.baron, id: i.id, kind, left: plan.left, push: plan.push };
  const by = wellConnected(state) ? ` Your broker hears it is ${plan.name}.` : '';
  const you = (x.held[i.id] ?? 0) > 0 ? ' You hold it.' : x.short?.[i.id] ? ' You are short of it.' : '';
  news.push({
    kind: 'market',
    text: kind === 'raid'
      ? `A bear party is at work in ${i.short}: heavy selling for an account nobody will name, and ugly stories going round with it.${by}${you}`
      : `Somebody is taking all the ${i.short} that is offered, and the price climbs. The shorts are uneasy.${by}${you}`,
  });
}

/** A month of the operators' work: a running operation moves its price and ends in its time; otherwise one may begin. Mutates the state. */
export function streetMonth(state: RailGameState, news: RailNews[]): void {
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const op = x.op;
  if (!op) {
    if ((x.opRest ?? 0) > 0) x.opRest = x.opRest! - 1;
    else startOp(state, x, news);
  } else {
    const i = instrument(op.id);
    const baron = worldOf(state).scenario.barons.find((b) => b.id === op.baron);
    if (!i || !baron || !baronActive(state, baron)) {
      delete x.op;
    } else {
      x.prices[i.id] = Math.max(i.base * 0.02, tick(i, x.prices[i.id]! * (1 + op.push)));
      op.left -= 1;
      if (op.left <= 0) {
        const name = baronName(state, op.baron);
        const cash = state.baronCash[op.baron] ?? 0;
        if (op.kind === 'raid') {
          state.baronCash[op.baron] = cash * 1.1;
          news.push({ kind: 'market', text: `The bears in ${i.short} buy in and the selling stops. It was ${name}'s party, and he is thought to have done well out of it.` });
        } else if (roll(state, 'street-end') < 0.55) {
          x.prices[i.id] = Math.max(i.base * 0.02, tick(i, x.prices[i.id]! * (1 - CORNER_BREAK)));
          state.baronCash[op.baron] = cash * 0.8;
          news.push({ kind: 'market', text: `The corner in ${i.short} breaks. ${name} could not carry all he had bought, and the price falls ${Math.round(CORNER_BREAK * 100)}% in an afternoon.` });
        } else {
          state.baronCash[op.baron] = cash * 1.2;
          news.push({ kind: 'market', text: `${name} has ${i.short} cornered. The shorts settle with him at his own price, and he lets it go again at his leisure.` });
        }
        delete x.op;
        x.opRest = 5 + Math.floor(roll(state, 'street-rest') * 10);
      }
      const h = x.history[i.id];
      if (h?.length) h[h.length - 1] = x.prices[i.id]!;
    }
  }
  shortMonth(state, news);
}
