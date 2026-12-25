import { BROKERS } from './broker';
import { assetFill, printAsset, defaulted, exchangeOf, instrument, INSTRUMENTS, listed, quote, type Exchange, type Instrument } from './exchange';
import { recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { PLAYER, publicShares } from './control';
import { thin } from './prospects';
import { baronActive } from './rivals';
import { coin } from './money';
import { hasCompanies } from './worksCompany';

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

const money = (x: number) => `${coin(Math.abs(x))}`;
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
  const barred = barredReason(state);
  if (barred) return barred;
  if (!listed(state, i) || defaulted(state, i)) return 'It is not dealt in now.';
  const x = exchangeOf(state);
  if ((x.held[id] ?? 0) > 0) return 'Sell what you hold before you go short.';
  if (state.orders?.some((o) => o.market === 'exchange' && o.asset === id && o.side === 'buy')) return 'You have an order on the book to buy it, so cancel that before you go short.';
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
  printAsset(state, id, -lots);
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
  printAsset(state, id, lots);
  recordDeal(state, { side: 'buy', id, qty: lots, amount: cost, exchange: true, short: true });
  const gain = sold - cost;
  const result = `${gain >= 0 ? 'a profit' : 'a loss'} of ${money(gain)}`;
  news.push(forced
    ? { kind: 'market', pop: 'margin', text: `${i.short} has run against you. Your broker buys in your ${lotsWord(lots)} at ${quote(i, fill)} without waiting to be asked (${result}).` }
    : { kind: 'market', text: `You buy in ${lotsWord(lots)} of ${i.short} at ${quote(i, fill)} and close ${lots >= p.lots ? 'your short' : 'part of your short'} (${result}).` });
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
  if (owed > 0) news.push({ kind: 'market', text: `You owe the dividends and coupons on what you have sold short, ${money(owed)} this half year, paid to those who lent you the paper.` });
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
/** How often a bear raid fails where the barons are held to your terms, and how far the price comes back when it does. */
export const RAID_FAILS = 0.4;
const RAID_REBOUND = 0.18;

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
      ? `A bear party is at work in ${i.short}, with heavy selling for an account nobody will name, and ugly stories going round with it.${by}${you}`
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
        if (op.kind === 'raid' && hasCompanies(state.scenarioId) && roll(state, 'street-end') < RAID_FAILS) {
          // The buyers stand their ground, and the bears must have the shares back at whatever they ask.
          x.prices[i.id] = Math.max(i.base * 0.02, tick(i, x.prices[i.id]! * (1 + RAID_REBOUND)));
          state.baronCash[op.baron] = cash * 0.88;
          news.push({ kind: 'market', text: `The raid on ${i.short} fails. Buyers stand under the price, and ${name}'s party has to buy in at a loss as it goes up ${Math.round(RAID_REBOUND * 100)}%.` });
        } else if (op.kind === 'raid') {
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
  railCornerMonth(state, news);
  banMonth(state, news);
}

// ---- The Governing Committee ----

/**
 * Wash sales were against the rules of the Exchange: a member caught matching his
 * own orders could be suspended, and a second time expelled. Out of the Board
 * you deal for cash through other men's brokers: no short sales, no margin, and
 * none of the Street's schemes.
 */
export interface ExchangeBan {
  /** Months left out of the Board. */
  months: number;
  /** How many times the committee has had you up. */
  strikes: number;
  expelled?: boolean;
}

/** Months a first suspension lasts; an expulsion lasts three years. */
export const SUSPEND_MONTHS = 6;
export const EXPEL_MONTHS = 36;
/** The chance the committee acts when your painted tape comes out. */
export const COMMITTEE_ACTS = 0.7;

/** Why the Exchange will not deal with you for anything but cash, or null. */
export function barredReason(state: Pick<RailGameState, 'exchangeBan'>): string | null {
  const b = state.exchangeBan;
  if (!b || b.months <= 0) return null;
  return b.expelled
    ? `The Exchange has expelled you for wash sales, with ${b.months} more months before it will hear an appeal.`
    : `The Exchange has suspended you for wash sales for ${b.months} more months.`;
}

/** Your wash sales are before the Governing Committee. Mutates the state. */
export function committeeHears(state: RailGameState, news: RailNews[], why: string): void {
  if (roll(state, `committee-${state.exchangeBan?.strikes ?? 0}`) >= COMMITTEE_ACTS) {
    // The Herald's story that brought this came with its own picture.
    news.push({ kind: 'scandal', text: `The Governing Committee of the Exchange looks into ${why} and lets it drop, this time.` });
    return;
  }
  const strikes = (state.exchangeBan?.strikes ?? 0) + 1;
  const expelled = strikes >= 2;
  const fine = expelled ? 0 : Math.round(Math.max(5_000, state.cash * 0.02) / 1000) * 1000;
  state.cash -= fine;
  state.exchangeBan = { months: expelled ? EXPEL_MONTHS : SUSPEND_MONTHS, strikes, ...(expelled ? { expelled: true } : {}) };
  news.push({
    kind: 'scandal', pop: 'inquiry',
    reasons: [why.charAt(0).toUpperCase() + why.slice(1), ...(expelled ? ['Second offense'] : [])],
    text: expelled
      ? `The Governing Committee expels you from the Exchange for ${why}, your second offense. For three years you may deal only for cash, through other men's brokers, with no short sales, no margin, no pools or corners.`
      : `The Governing Committee suspends you from the Exchange for ${SUSPEND_MONTHS} months over ${why}, and fines you ${money(fine)}. Until then you deal only for cash, with no short sales, no margin, no pools or corners.`,
  });
}

function banMonth(state: RailGameState, news: RailNews[]): void {
  const b = state.exchangeBan;
  if (!b || b.months <= 0) return;
  b.months -= 1;
  if (b.months === 0) news.push({ kind: 'market', text: b.expelled ? 'The Exchange readmits you, on a promise of good behavior.' : 'Your suspension from the Exchange is over.' });
}

// ---- A baron corners your road ----

/**
 * The Erie War: a baron buys every share of your road that is offered, to squeeze
 * the shorts and take a block toward control. The price climbs each month. You may
 * print new shares into his buying (the back room's Break the corner): the road's
 * treasury takes his money at his own price and the corner breaks. Left alone, he
 * settles with the shorts at his price and keeps the stock.
 */
export interface RailCornerOp {
  baron: string;
  railroad: string;
  /** Months still to run. */
  left: number;
  push: number;
  /** Shares he has taken. */
  bought: number;
  /** The price when he began. */
  started: number;
}

/** Monthly chance, with nothing afoot, that a baron starts to corner one of your roads. */
export const RAIL_CORNER_CHANCE = 0.025;

/** Your roads a baron could corner: open, widely held, not in receivership. */
export function cornerable(state: RailGameState): string[] {
  return Object.entries(state.companies)
    .filter(([id, c]) => c.controller === PLAYER && c.receivership <= 0 && !thin(c) && publicShares(state, id) >= c.shares * 0.15)
    .map(([id]) => id);
}

const roadName = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const round8 = (p: number) => Math.max(2, Math.round(p * 8) / 8);

/** Start a corner on one of your roads. Exported for tests. Mutates the state. */
export function startRailCorner(state: RailGameState, baron: string, railroad: string, news: RailNews[]): void {
  const c = state.companies[railroad]!;
  const size = roll(state, 'rail-corner-size');
  state.railCorner = { baron, railroad, left: 3 + Math.floor(size * 2), push: 0.06 + 0.04 * size, bought: 0, started: c.price };
  const by = wellConnected(state) ? baronName(state, baron) : 'Somebody';
  news.push({ kind: 'rivals', railroad, pop: 'cornered', text: `${by} is taking every share of your ${roadName(state, railroad)} that is offered, and the price climbs. A corner, and a block of votes with it. You may print shares into his buying from the road's back room.` });
}

function railCornerMonth(state: RailGameState, news: RailNews[]): void {
  const op = state.railCorner;
  if (!op) {
    if (roll(state, 'rail-corner-start') >= RAIL_CORNER_CHANCE) return;
    const ops = operators(state);
    const roads = cornerable(state);
    if (!ops.length || !roads.length) return;
    const who = ops[Math.floor(roll(state, 'rail-corner-who') * ops.length)]!;
    startRailCorner(state, who.id, roads[Math.floor(roll(state, 'rail-corner-what') * roads.length)]!, news);
    return;
  }
  const c = state.companies[op.railroad];
  const baron = worldOf(state).scenario.barons.find((b) => b.id === op.baron);
  if (!c || !baron || !baronActive(state, baron) || c.controller !== PLAYER || c.receivership > 0) {
    delete state.railCorner;
    return;
  }
  const cash = state.baronCash[op.baron] ?? 0;
  c.price = round8(c.price * (1 + op.push));
  if (c.priceHistory.length) c.priceHistory[c.priceHistory.length - 1] = c.price;
  const n = Math.floor(Math.min(c.shares * 0.04, publicShares(state, op.railroad) * 0.2, cash / c.price));
  if (n > 0) {
    state.baronCash[op.baron] = cash - n * c.price;
    c.stakes[op.baron] = (c.stakes[op.baron] ?? 0) + n;
    op.bought += n;
  }
  op.left -= 1;
  if (op.left > 0) return;
  delete state.railCorner;
  const name = baronName(state, op.baron);
  const at = c.price;
  // The shorts settle with him at his price: yours among them, if you had sold your own road.
  let squeezed = 0;
  for (const s of state.speculators ?? []) {
    const p = s.positions.find((x) => x.market === 'rail' && x.asset === op.railroad && x.qty < 0);
    if (!p) continue;
    s.cash += p.qty * at;
    squeezed -= p.qty;
    s.positions = s.positions.filter((x) => x !== p);
  }
  state.baronCash[op.baron] = (state.baronCash[op.baron] ?? 0) + squeezed * at * 0.3;
  c.price = round8(at * (1 - 0.5 * (1 - op.started / at)));
  if (c.priceHistory.length) c.priceHistory[c.priceHistory.length - 1] = c.price;
  const raid = !state.raids[op.baron] && roll(state, 'rail-corner-raid') < 0.5;
  if (raid) state.raids[op.baron] = { target: op.railroad, months: 0, reported: 0 };
  news.push({ kind: 'rivals', railroad: op.railroad, text: `${name} has your ${roadName(state, op.railroad)} cornered. The shorts settle at his price and he keeps ${op.bought.toLocaleString('en-US')} shares.${raid ? ' He means to use them, and he is still buying, for control.' : ''}` });
}

/** Print new shares into a baron's corner on your road: the treasury takes his money and the corner breaks. Mutates the state; the caller checks first. */
export function printIntoCorner(state: RailGameState, n: number, news: RailNews[]): number {
  const op = state.railCorner!;
  const c = state.companies[op.railroad]!;
  const at = c.price;
  // He takes most of them before he sees where they come from, at his own price.
  const proceeds = n * at * 0.85;
  c.treasury += proceeds;
  c.shares += n;
  c.price = round8(at * (1 - 0.3));
  if (c.priceHistory.length) c.priceHistory[c.priceHistory.length - 1] = c.price;
  const lost = op.bought * (at - c.price);
  state.baronCash[op.baron] = Math.max(0, (state.baronCash[op.baron] ?? 0) - lost * 0.5);
  delete state.railCorner;
  news.push({ pop: 'fraud', kind: 'scandal', railroad: op.railroad, text: `The ${roadName(state, op.railroad)} prints ${n.toLocaleString('en-US')} new shares overnight and sells them into ${baronName(state, op.baron)}'s buying for ${money(proceeds)}. The corner breaks, the price falls 30%, and he is left holding ${op.bought.toLocaleString('en-US')} shares bought at the top.` });
  return proceeds;
}
