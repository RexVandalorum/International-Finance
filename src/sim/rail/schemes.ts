import { detectiveLegal } from './agents';
import { noteIllicit } from './illicit';
import { publicShares } from './control';
import { defaulted, exchangeOf, instrument, listed, type Instrument } from './exchange';
import { cur } from './money';
import { closelyHeld, FLOAT_SHARE, MARKET_IMPACT, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { specShorts, squeezedByYou } from './speculators';
import { roll } from './street';

// Your own work on the Street. A bull pool: you and the boys put up money,
// push a stock up for a few months and sell out on the public. Painted tape:
// you trade with yourself so a stock looks busy and climbs. A bear raid: short
// of a stock, you pay men to hammer it and spread stories. And the corner:
// hold enough of the floating supply and the shorts must buy from you, at
// your price, unless the directors print shares or the Treasury sells gold.
// Every one of them can be found out, and it is your name in the papers.

export type SchemeKind = 'pool' | 'wash' | 'raid';
export type SchemeMarket = 'rail' | 'exchange';

export interface Scheme {
  id: number;
  kind: SchemeKind;
  market: SchemeMarket;
  asset: string;
  /** Months still to run. */
  left: number;
  /** How far it moves the price each month, as a share of it. */
  push: number;
  /** What it costs you each month: the commissions on painted tape, the men on a raid. */
  monthly: number;
  /** A pool's money: yours, matched by your partners'. */
  stake?: number;
  /** What the pool bought: shares, or lots on the Exchange. Half of it is yours. */
  units?: number;
  /** The price when it began. */
  started: number;
}

export interface SchemeSpec {
  label: string;
  months: number;
  /** Monthly chance it is found out, before your detective. */
  heat: number;
  /** What being found out adds to your notoriety. */
  notoriety: number;
  blurb: string;
}

export const SCHEMES: Record<SchemeKind, SchemeSpec> = {
  pool: { label: 'Bull pool', months: 4, heat: 0.03, notoriety: 8, blurb: 'You and the boys each put up the same money and push the price up for four months, then sell out on the public. A partner may sell first.' },
  wash: { label: 'Painted tape', months: 3, heat: 0.04, notoriety: 5, blurb: 'Your brokers buy and sell to each other for three months, so the tape shows a busy stock and the public buys.' },
  raid: { label: 'Bear raid', months: 3, heat: 0.04, notoriety: 6, blurb: 'Short of it already, you pay men to sell and to spread ugly stories for three months. Whoever runs it may buy every share offered.' },
};

/** The most schemes you can keep running at once. */
export const MAX_SCHEMES = 3;
/** The least you can put into a pool. */
export const MIN_STAKE = 10_000;
/** The share of the floating supply you must hold to call a corner. */
export const CORNER_NEED = 0.4;
/** How far a broken corner drops the price. */
export const CORNER_FAIL = 0.22;
/** What a corner, made or broken, adds to your notoriety. */
export const CORNER_NOTORIETY = { made: 12, broken: 6 };
/** Months before you may try to corner the same thing again. */
export const CORNER_WAIT = 12;

const money = (x: number) => `${cur()}${Math.round(Math.abs(x)).toLocaleString('en-US')}`;
const tick = (i: Instrument, p: number) => (i.base < 10 ? Math.round(p * 1000) / 1000 : Math.round(p * 8) / 8);
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** The thing a scheme works on: its name, price, and what it takes to move it. */
export interface Target {
  name: string;
  price: number;
  /** Money that moves the price one per cent. */
  onePct: number;
  /** Units in the floating supply: shares, or lots. */
  float: number;
  /** Shares, or lots. */
  unit: string;
  /** Dollars in one unit at a price of one. */
  size: number;
}

export function targetOf(state: RailGameState, market: SchemeMarket, asset: string): Target | null {
  if (market === 'rail') {
    const c = state.companies[asset];
    const r = worldOf(state).network.railroads.get(asset);
    if (!c || !r) return null;
    const float = c.shares * FLOAT_SHARE;
    return { name: r.short, price: c.price, onePct: ((0.01 * float) / MARKET_IMPACT) * c.price, float: (state.holdings[asset] ?? 0) + publicShares(state, asset), unit: 'shares', size: 1 };
  }
  const i = instrument(asset);
  if (!i) return null;
  const x = exchangeOf(state);
  const price = x.prices[asset] ?? i.base;
  return { name: i.short, price, onePct: i.depth * i.lot * price, float: i.depth * 10, unit: 'lots', size: i.lot };
}

export function setPrice(state: RailGameState, market: SchemeMarket, asset: string, p: number): void {
  if (market === 'rail') {
    const c = state.companies[asset]!;
    c.price = Math.max(2, Math.round(p * 8) / 8);
    if (c.priceHistory.length) c.priceHistory[c.priceHistory.length - 1] = c.price;
    return;
  }
  const i = instrument(asset)!;
  const x = (state.exchange ??= exchangeOf(state));
  x.prices[asset] = Math.max(i.base * 0.02, tick(i, p));
  const h = x.history[asset];
  if (h?.length) h[h.length - 1] = x.prices[asset]!;
}

/** What you hold of it: shares, or lots. */
export function heldOf(state: RailGameState, market: SchemeMarket, asset: string): number {
  return market === 'rail' ? state.holdings[asset] ?? 0 : exchangeOf(state).held[asset] ?? 0;
}

function shortIn(state: RailGameState, market: SchemeMarket, asset: string): boolean {
  return market === 'rail' ? !!state.railShorts?.[asset] : !!exchangeOf(state).short?.[asset];
}

/** What painted tape or a raid costs a month on this target. */
export function schemeMonthly(kind: SchemeKind, t: Target): number {
  if (kind === 'pool') return 0;
  return Math.round(Math.max(kind === 'wash' ? 1_000 : 1_500, (kind === 'wash' ? 0.25 : 0.35) * t.onePct) / 100) * 100;
}

/** How far a pool of this size pushes the price each month. */
export function poolPush(stake: number, t: Target): number {
  return clamp(0.5 * 0.01 * ((2 * stake) / t.onePct), 0.015, 0.08);
}

/** Why it cannot be worked on at all, or null. */
function fieldProblem(state: RailGameState, market: SchemeMarket, asset: string): string | null {
  if (state.finished) return 'The game is over.';
  if (market === 'rail') {
    if (!state.companies[asset]) return 'No such road.';
    if (closelyHeld(state, asset)) return 'It is too closely held: the public owns too little of it to fool.';
    return null;
  }
  const i = instrument(asset);
  if (!i) return 'Nothing of that name is dealt in.';
  if (i.kind !== 'stock' && i.kind !== 'commodity') return 'Bonds are too sober for it: only shares and commodities.';
  if (!listed(state, i) || defaulted(state, i)) return 'It is not dealt in now.';
  return null;
}

export function schemeProblem(state: RailGameState, kind: SchemeKind, market: SchemeMarket, asset: string, stake = 0): string | null {
  const field = fieldProblem(state, market, asset);
  if (field) return field;
  const t = targetOf(state, market, asset)!;
  const mine = state.schemes ?? [];
  if (mine.some((s) => s.market === market && s.asset === asset)) return 'You already have something running in it.';
  if (mine.length >= MAX_SCHEMES) return `You can keep only ${MAX_SCHEMES} schemes going at once.`;
  if (kind === 'pool') {
    if (!Number.isFinite(stake) || stake < MIN_STAKE) return `Put up at least ${money(MIN_STAKE)}.`;
    if (stake > state.cash) return 'You have not got that much cash.';
    return null;
  }
  if (kind === 'raid' && !shortIn(state, market, asset)) return 'Sell it short first: a raid pays only the bears.';
  const m = schemeMonthly(kind, t);
  if (state.cash < m) return `It wants ${money(m)} a month, and you have not got the first month.`;
  return null;
}

/** Begin a scheme. Mutates the state; the caller checks schemeProblem first. */
export function startScheme(state: RailGameState, kind: SchemeKind, market: SchemeMarket, asset: string, stake: number, news: RailNews[]): void {
  const t = targetOf(state, market, asset)!;
  const spec = SCHEMES[kind];
  const id = (state.nextScheme ?? 1);
  state.nextScheme = id + 1;
  const s: Scheme = { id, kind, market, asset, left: spec.months, push: 0, monthly: schemeMonthly(kind, t), started: t.price };
  if (kind === 'pool') {
    state.cash -= stake;
    s.stake = stake;
    s.units = (2 * stake) / (t.price * t.size);
    s.push = poolPush(stake, t);
    news.push({ kind: 'market', text: `You organise a pool in ${t.name}: ${money(stake)} of yours and as much again from the boys. The brokers begin to buy.` });
  } else {
    state.cash -= s.monthly;
    s.push = kind === 'wash' ? 0.025 : -0.04;
    news.push({ kind: 'market', text: kind === 'wash'
      ? `Your brokers begin to trade ${t.name} back and forth between your accounts, ${money(s.monthly)} a month in commissions. The tape will show a busy stock.`
      : `Your men go to work on ${t.name}: heavy selling, and stories about its affairs, at ${money(s.monthly)} a month.` });
  }
  (state.schemes ??= []).push(s);
}

/** The pool sells out: it pushes the price down as it goes, and your half comes back to you. Mutates the state. */
function unloadPool(state: RailGameState, s: Scheme, factor: number, why: string, news: RailNews[]): void {
  const t = targetOf(state, s.market, s.asset);
  if (!t) return;
  const rise = t.price / s.started - 1;
  const drop = rise > 0 ? Math.min(0.5, 0.5 * rise) : 0.05;
  const avg = t.price * (1 - drop / 2) * factor;
  const back = ((s.units ?? 0) / 2) * avg * t.size;
  state.cash += back;
  setPrice(state, s.market, s.asset, t.price * (1 - drop));
  const gain = back - (s.stake ?? 0);
  noteIllicit(state, 'pools', gain);
  news.push({ kind: 'market', text: `${why} The pool in ${t.name} sells out. Your half comes to ${money(back)} on the ${money(s.stake ?? 0)} you put in: ${gain >= 0 ? 'a profit' : 'a loss'} of ${money(gain)}.` });
}

/** End a scheme early, at your word. Mutates the state. */
export function endScheme(state: RailGameState, id: number, news: RailNews[]): void {
  const k = (state.schemes ?? []).findIndex((s) => s.id === id);
  if (k < 0) return;
  const s = state.schemes!.splice(k, 1)[0]!;
  const t = targetOf(state, s.market, s.asset);
  if (s.kind === 'pool') unloadPool(state, s, 1, 'You tell the boys it is time.', news);
  else news.push({ kind: 'market', text: `You call off the ${s.kind === 'wash' ? 'painted tape' : 'raid'} in ${t?.name ?? 'it'}.` });
}

/** A month of your schemes: each moves its price, costs its keep, and may be found out. Mutates the state. */
export function schemesMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.schemes?.length) return;
  const keep: Scheme[] = [];
  for (const s of state.schemes) {
    const t = targetOf(state, s.market, s.asset);
    const spec = SCHEMES[s.kind];
    if (!t || fieldProblem(state, s.market, s.asset)) {
      if (s.kind === 'pool' && t) unloadPool(state, s, 0.9, 'The pool cannot go on.', news);
      continue;
    }
    const salt = `scheme-${s.id}-${s.left}`;
    // The keep of painted tape and of a raid, after the first month's.
    if (s.kind !== 'pool' && s.left < spec.months) {
      if (state.cash < s.monthly) {
        news.push({ kind: 'market', text: `Your men on ${t.name} go unpaid and stop work.` });
        continue;
      }
      state.cash -= s.monthly;
    }
    // A raid on a road a baron runs: he may buy every share offered.
    const baron = s.market === 'rail' ? worldOf(state).scenario.barons.find((b) => b.id === state.companies[s.asset]?.controller) : undefined;
    if (s.kind === 'raid' && baron && roll(state, `${salt}-defend`) < 0.25) {
      setPrice(state, s.market, s.asset, t.price * 1.03);
      news.push({ kind: 'market', text: `${baron.name} buys every share of ${t.name} your men offer, and the price holds.` });
    } else setPrice(state, s.market, s.asset, t.price * (1 + s.push));
    if (roll(state, `${salt}-heat`) < spec.heat * detectiveLegal(state)) {
      state.notoriety = Math.min(100, state.notoriety + spec.notoriety);
      const what = s.kind === 'pool' ? 'the pool' : s.kind === 'wash' ? 'the painted tape' : 'the raid';
      if (s.kind === 'pool') unloadPool(state, s, 0.85, `The Herald prints the names behind ${what} in ${t.name}, yours first, and the public sells.`, news);
      else news.push({ kind: 'scandal', text: `The Herald prints the names behind ${what} in ${t.name}, yours first. Your men lie low.` });
      continue;
    }
    if (s.kind === 'pool' && roll(state, `${salt}-betray`) < 0.06) {
      setPrice(state, s.market, s.asset, targetOf(state, s.market, s.asset)!.price * 0.92);
      unloadPool(state, s, 0.95, 'One of the boys sells out ahead of the rest.', news);
      continue;
    }
    s.left -= 1;
    if (s.left <= 0) {
      if (s.kind === 'pool') unloadPool(state, s, 1, 'The pool has run its time.', news);
      else {
        const now = targetOf(state, s.market, s.asset)!;
        const moved = now.price / s.started - 1;
        news.push({ kind: 'market', text: `The ${s.kind === 'wash' ? 'painted tape' : 'raid'} in ${t.name} is done. The price has moved ${moved >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(moved * 100))}% since it began.` });
      }
      continue;
    }
    keep.push(s);
  }
  state.schemes = keep;
}

/** Your share of the floating supply. */
export function floatShare(state: RailGameState, market: SchemeMarket, asset: string): number {
  const t = targetOf(state, market, asset);
  return t && t.float > 0 ? Math.min(1, heldOf(state, market, asset) / t.float) : 0;
}

/** The shorts in it: what they must buy back, in shares or lots, a few per cent of the float. */
export function shortInterest(state: RailGameState, market: SchemeMarket, asset: string): number {
  const t = targetOf(state, market, asset);
  if (!t) return 0;
  const baronRaid = market === 'exchange' && exchangeOf(state).op?.id === asset && exchangeOf(state).op?.kind === 'raid';
  return Math.floor(t.float * (0.04 + 0.08 * roll({ seed: state.seed, year: state.year, month: 1 }, `shorts-${asset}`) + (baronRaid ? 0.1 : 0))) + specShorts(state, market, asset);
}

/** The odds a corner holds, as it stands. */
export function cornerChance(state: RailGameState, market: SchemeMarket, asset: string): number {
  return clamp(0.5 + (floatShare(state, market, asset) - CORNER_NEED) - state.notoriety / 400, 0.15, 0.9);
}

export function cornerProblem(state: RailGameState, market: SchemeMarket, asset: string): string | null {
  const field = fieldProblem(state, market, asset);
  if (field) return field;
  const last = state.corners?.[`${market}:${asset}`];
  if (last !== undefined && state.year * 12 + state.month - last < CORNER_WAIT) return 'The shorts are still licking their wounds: wait a year.';
  const share = floatShare(state, market, asset);
  if (share < CORNER_NEED) return `You must hold ${Math.round(CORNER_NEED * 100)}% of the floating supply. You hold ${Math.round(share * 100)}%.`;
  if (shortInterest(state, market, asset) <= 0) return 'Nobody is short of it.';
  return null;
}

/** Call the corner: the shorts must buy from you, unless it breaks. Mutates the state; the caller checks cornerProblem first. */
export function callCorner(state: RailGameState, market: SchemeMarket, asset: string, news: RailNews[]): void {
  const t = targetOf(state, market, asset)!;
  const key = `${market}:${asset}`;
  (state.corners ??= {})[key] = state.year * 12 + state.month;
  const share = floatShare(state, market, asset);
  const won = roll(state, `corner-${key}`) < cornerChance(state, market, asset);
  if (!won) {
    setPrice(state, market, asset, t.price * (1 - CORNER_FAIL));
    state.notoriety = Math.min(100, state.notoriety + CORNER_NOTORIETY.broken);
    const how = market === 'rail' ? 'The directors print new shares overnight and sell them to the shorts' : instrument(asset)?.kind === 'commodity' && /gold/i.test(asset) ? 'The Treasury sells gold' : 'Fresh supply comes in from every quarter';
    news.push({ kind: 'market', text: `Your corner in ${t.name} breaks. ${how}, and the price falls ${Math.round(CORNER_FAIL * 100)}% in an afternoon. You are left holding it.` });
    return;
  }
  const squeeze = 0.4 + 0.6 * Math.min(1, share);
  const at = t.price * (1 + squeeze);
  const units = Math.min(shortInterest(state, market, asset), heldOf(state, market, asset));
  const amount = units * at * t.size;
  state.cash += amount;
  noteIllicit(state, 'corners', units * (at - t.price) * t.size);
  if (market === 'rail') {
    state.holdings[asset] = (state.holdings[asset] ?? 0) - units;
    if (state.holdings[asset]! <= 0) delete state.holdings[asset];
    recordDeal(state, { side: 'sell', id: asset, qty: units, amount });
  } else {
    const x = (state.exchange ??= exchangeOf(state));
    const held = x.held[asset] ?? 0;
    x.cost[asset] = held > 0 ? (x.cost[asset] ?? 0) * ((held - units) / held) : 0;
    x.held[asset] = held - units;
    if (x.held[asset]! <= 0) {
      delete x.held[asset];
      delete x.cost[asset];
    }
    recordDeal(state, { side: 'sell', id: asset, qty: units, amount, exchange: true });
  }
  squeezedByYou(state, market, asset, at, news);
  setPrice(state, market, asset, t.price * (1 + squeeze / 2));
  state.notoriety = Math.min(100, state.notoriety + CORNER_NOTORIETY.made);
  news.push({ kind: 'market', text: `You have ${t.name} cornered. The shorts must buy ${units.toLocaleString('en-US')} ${t.unit} from you at ${cur()}${at.toFixed(2)}, ${Math.round(squeeze * 100)}% over the market: ${money(amount)}. The Street will not forget it.` });
}
