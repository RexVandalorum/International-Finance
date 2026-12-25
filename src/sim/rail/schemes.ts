import { inNation } from './era';
import { priced } from './prices';
import { detectiveLegal } from './agents';
import { noteIllicit } from './illicit';
import { publicShares } from './control';
import { defaulted, exchangeOf, instrument, listed, type Instrument } from './exchange';
import { coin } from './money';
import { canManage, closelyHeld, FLOAT_SHARE, MARKET_IMPACT, recordDeal, worldOf, type RailGameState, type RailNews } from './railGame';
import { specShorts, squeezedByYou } from './speculators';
import { barredReason, committeeHears, roll } from './street';
import { estimateRebate, shippersFor } from './rebates';
import { offence, statesOf } from './legal';
import { legalChance } from './difficulty';
import { baronActive } from './rivals';
import type { Freight } from './types';
import type { Rng } from '../rng';

// Your own work on the Street. A bull pool: you and the boys put up money,
// push a stock up for a few months and sell out on the public. Painted tape:
// you trade with yourself so a stock looks busy and climbs. A bear raid: short
// of a stock, you pay men to hammer it and spread stories. And the corner:
// hold enough of the floating supply and the shorts must buy from you, at
// your price, unless the directors print shares or the Treasury sells gold.
// Every one of them can be found out, and it is your name in the papers.

// And the rest of the period's repertoire. A rate squeeze: the road you run puts
// its rates on a staple through the roof, so little of it reaches market and the
// price rises (or carries it for nothing, and floods the market). Locking up
// greenbacks: you draw a great sum out of the banks and sit on it, money goes
// tight, and every stock falls. And a man at the Treasury, to tell you before it
// sells gold into your corner.

export type SchemeKind = 'pool' | 'wash' | 'raid' | 'squeeze' | 'flood' | 'lockup';
/** The kinds you start on a single name from its scheme desk. */
export const DESK_KINDS = ['pool', 'wash', 'raid'] as const;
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
  /** A rate squeeze or flood: the road whose rates do it, and the freight. Its treasury pays the keep. */
  railroad?: string;
  freight?: Freight;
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
  squeeze: { label: 'Rate squeeze', months: 3, heat: 0.06, notoriety: 6, blurb: 'Your road puts its rate on the staple up threefold. Little reaches market and the price rises. The road loses half its earnings on it.' },
  flood: { label: 'Rate flood', months: 3, heat: 0.04, notoriety: 3, blurb: 'Your road carries the staple for next to nothing. It pours into market and the price falls. The road gives up its earnings on it.' },
  lockup: { label: 'Lock up greenbacks', months: 2, heat: 0.1, notoriety: 8, blurb: 'You draw a great sum out of the banks and sit on it. Money goes tight and every stock falls. Your money comes back at the end, less the interest.' },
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

const money = (x: number) => `${coin(Math.abs(x))}`;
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
  if (kind !== 'wash' && kind !== 'raid') return 0;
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
    if (closelyHeld(state, asset)) return 'It is too closely held, and the public owns too little of it to fool.';
    return null;
  }
  const i = instrument(asset);
  if (!i) return 'Nothing of that name is dealt in.';
  if (i.kind !== 'stock' && i.kind !== 'commodity') return 'Bonds are too sober for it, so only shares and commodities.';
  if (!listed(state, i) || defaulted(state, i)) return 'It is not dealt in now.';
  return null;
}

export function schemeProblem(state: RailGameState, kind: SchemeKind, market: SchemeMarket, asset: string, stake = 0): string | null {
  const field = fieldProblem(state, market, asset);
  if (field) return field;
  if (kind !== 'pool' && kind !== 'wash' && kind !== 'raid') return 'Start that from its own desk.';
  const barred = barredReason(state);
  if (barred) return barred;
  const t = targetOf(state, market, asset)!;
  const mine = state.schemes ?? [];
  if (mine.some((s) => s.market === market && s.asset === asset)) return 'You already have something running in it.';
  if (mine.length >= MAX_SCHEMES) return `You can keep only ${MAX_SCHEMES} schemes going at once.`;
  if (kind === 'pool') {
    if (!Number.isFinite(stake) || stake < MIN_STAKE) return `Put up at least ${money(MIN_STAKE)}.`;
    if (stake > state.cash) return 'You have not got that much cash.';
    return null;
  }
  if (kind === 'raid' && !shortIn(state, market, asset)) return 'Sell it short first, since a raid pays only the bears.';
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
    news.push({ kind: 'market', text: `You organize a pool in ${t.name}, with ${money(stake)} of yours and as much again from the boys. The brokers begin to buy.` });
  } else {
    state.cash -= s.monthly;
    s.push = kind === 'wash' ? 0.025 : -0.04;
    news.push({ kind: 'market', text: kind === 'wash'
      ? `Your brokers begin to trade ${t.name} back and forth between your accounts, ${money(s.monthly)} a month in commissions. The tape will show a busy stock.`
      : `Your men go to work on ${t.name} with heavy selling, and stories about its affairs, at ${money(s.monthly)} a month.` });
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
  news.push({ kind: 'market', text: `${why} The pool in ${t.name} sells out. Your half comes to ${money(back)} on the ${money(s.stake ?? 0)} you put in, ${gain >= 0 ? 'a profit' : 'a loss'} of ${money(gain)}.` });
}

/** End a scheme early, at your word. Mutates the state. */
export function endScheme(state: RailGameState, id: number, news: RailNews[]): void {
  const k = (state.schemes ?? []).findIndex((s) => s.id === id);
  if (k < 0) return;
  const s = state.schemes!.splice(k, 1)[0]!;
  const t = targetOf(state, s.market, s.asset);
  if (s.kind === 'pool') unloadPool(state, s, 1, 'You tell the boys it is time.', news);
  else if (s.kind === 'lockup') releaseLockup(state, s, 'You let the money go back to the banks.', news);
  else news.push({ kind: 'market', text: `You call off the ${SCHEMES[s.kind].label.toLowerCase()} in ${t?.name ?? 'it'}.` });
}

/** Money you have put into your own schemes and will see again: pool stakes and greenbacks locked up. */
export function schemeStakes(state: Pick<RailGameState, 'schemes'>): number {
  return (state.schemes ?? []).reduce((sum, s) => sum + (s.kind === 'pool' || s.kind === 'lockup' ? s.stake ?? 0 : 0), 0);
}

/** A month of your schemes: each moves its price, costs its keep, and may be found out. Mutates the state. */
export function schemesMonth(state: RailGameState, news: RailNews[], rng?: Rng): void {
  treasuryManMonth(state, news);
  if (!state.schemes?.length) return;
  const keep: Scheme[] = [];
  for (const s of state.schemes) {
    if (s.kind === 'lockup') {
      if (lockupMonth(state, s, news)) keep.push(s);
      continue;
    }
    if (s.kind === 'squeeze' || s.kind === 'flood') {
      if (squeezeMonth(state, s, news, rng)) keep.push(s);
      continue;
    }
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
      else news.push({ pop: 'exposed', kind: 'scandal', text: `The Herald prints the names behind ${what} in ${t.name}, yours first. Your men lie low.` });
      // Wash sales are against the rules of the Board, and the committee reads the Herald.
      if (s.kind === 'wash') committeeHears(state, news, `wash sales in ${t.name}`);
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

/** How much a baron's printing press takes off your odds of cornering his road. */
export const BARON_PRESS = 0.15;
/** How much your man at the Treasury adds to your odds of cornering gold. */
export const TREASURY_EDGE = 0.2;

/** The baron who runs a road and would print shares into your corner this year, or null. */
export function baronPress(state: RailGameState, market: SchemeMarket, asset: string): { id: string; name: string } | null {
  if (market !== 'rail') return null;
  const c = state.companies[asset];
  const b = worldOf(state).scenario.barons.find((x) => x.id === c?.controller);
  if (!c || !b || !baronActive(state, b) || (b.aims?.aggression ?? 0) < 0.5 || (c.printedYear ?? 0) >= state.year) return null;
  return { id: b.id, name: b.name };
}

/** Whether it is gold, which the Treasury sells to break a corner. */
export function isGold(market: SchemeMarket, asset: string): boolean {
  return market === 'exchange' && instrument(asset)?.kind === 'commodity' && /gold/i.test(asset);
}

/** The odds a corner holds, as it stands. */
export function cornerChance(state: RailGameState, market: SchemeMarket, asset: string): number {
  const press = baronPress(state, market, asset) ? BARON_PRESS : 0;
  const treasury = isGold(market, asset) && (state.treasuryMan ?? 0) > 0 ? TREASURY_EDGE : 0;
  return clamp(0.5 + (floatShare(state, market, asset) - CORNER_NEED) - state.notoriety / 400 - press + treasury, 0.15, 0.9);
}

export function cornerProblem(state: RailGameState, market: SchemeMarket, asset: string): string | null {
  const field = fieldProblem(state, market, asset);
  if (field) return field;
  const barred = barredReason(state);
  if (barred) return barred;
  const last = state.corners?.[`${market}:${asset}`];
  if (last !== undefined && state.year * 12 + state.month - last < CORNER_WAIT) return 'The shorts are still licking their wounds, so wait a year.';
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
    const press = baronPress(state, market, asset);
    if (press) {
      // He prints in earnest: a fifth more stock, sold to the shorts at your price.
      const c = state.companies[asset]!;
      const n = Math.round(c.shares * 0.2);
      c.treasury += n * c.price * 0.85;
      c.shares += n;
      c.printedYear = state.year;
    }
    setPrice(state, market, asset, t.price * (1 - CORNER_FAIL));
    state.notoriety = Math.min(100, state.notoriety + CORNER_NOTORIETY.broken);
    const how = press ? `${press.name} has his directors print new shares overnight and sells them to the shorts` : market === 'rail' ? 'The directors print new shares overnight and sell them to the shorts' : isGold(market, asset) ? 'The Treasury sells gold' : 'Fresh supply comes in from every quarter';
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
  news.push({ kind: 'market', text: `You have ${t.name} cornered. The shorts must buy ${units.toLocaleString('en-US')} ${t.unit} from you at ${coin(at, 2)}, ${Math.round(squeeze * 100)}% over the market, for ${money(amount)}. The Street will not forget it.` });
}


// ---- The rate squeeze ----

/** Which freight carries which staple to market. */
const STAPLES: Record<string, RegExp> = { grain: /wheat|corn|oats|flour/i, livestock: /pork|tallow|cattle|beef/i, coal: /coal/i };

/** The road's earnings a year on a freight from the great shippers of the towns it serves. */
export function freightEarnings(state: RailGameState, railroad: string, freight: Freight): number {
  return shippersFor(state, railroad, 99).filter((x) => x.freight === freight).reduce((sum, x) => sum + estimateRebate(state, railroad, x.city, freight, 0).before, 0);
}

/** Thousands of tons a year of a freight the road's towns send by rail. */
function freightTons(state: RailGameState, railroad: string, freight: Freight): number {
  return shippersFor(state, railroad, 99).filter((x) => x.freight === freight).reduce((sum, x) => sum + x.tons, 0);
}

export interface SqueezeOption {
  freight: Freight;
  /** Staples on the Exchange that freight carries. */
  staples: string[];
  /** The road's earnings a year on it. */
  earnings: number;
  /** How far a month of it moves the staple. */
  push: number;
}

/** The staples a road you run could squeeze or flood. */
export function squeezeOptions(state: RailGameState, railroad: string): SqueezeOption[] {
  if (!canManage(state, railroad)) return [];
  const x = exchangeOf(state);
  const out: SqueezeOption[] = [];
  for (const freight of Object.keys(STAPLES) as Freight[]) {
    const staples = Object.keys(x.prices).filter((id) => {
      const i = instrument(id);
      return !!i && i.kind === 'commodity' && STAPLES[freight]!.test(i.short) && listed(state, i) && !defaulted(state, i);
    });
    if (!staples.length) continue;
    const tons = freightTons(state, railroad, freight);
    if (tons <= 0) continue;
    out.push({ freight, staples, earnings: freightEarnings(state, railroad, freight), push: clamp(0.015 + tons / 8000, 0.015, 0.06) });
  }
  return out;
}

export function squeezeProblem(state: RailGameState, kind: 'squeeze' | 'flood', railroad: string, freight: Freight, asset: string): string | null {
  if (state.finished) return 'The game is over.';
  if (!canManage(state, railroad)) return 'You must run the road.';
  const o = squeezeOptions(state, railroad).find((x) => x.freight === freight);
  if (!o || !o.staples.includes(asset)) return 'The road carries too little of it to matter.';
  const mine = state.schemes ?? [];
  if (mine.some((x) => x.market === 'exchange' && x.asset === asset)) return 'You already have something running in it.';
  if (mine.some((x) => x.railroad === railroad)) return 'The road is squeezing one staple already.';
  if (mine.length >= MAX_SCHEMES) return `You can keep only ${MAX_SCHEMES} schemes going at once.`;
  void kind;
  return null;
}

/** Begin a squeeze or a flood. Mutates the state; the caller checks squeezeProblem first. */
export function startSqueeze(state: RailGameState, kind: 'squeeze' | 'flood', railroad: string, freight: Freight, asset: string, news: RailNews[]): void {
  const o = squeezeOptions(state, railroad).find((x) => x.freight === freight)!;
  const t = targetOf(state, 'exchange', asset)!;
  const id = state.nextScheme ?? 1;
  state.nextScheme = id + 1;
  const monthly = Math.round((o.earnings * (kind === 'squeeze' ? 0.5 : 1)) / 12 / 100) * 100;
  (state.schemes ??= []).push({ id, kind, market: 'exchange', asset, left: SCHEMES[kind].months, push: kind === 'squeeze' ? o.push : -o.push, monthly, started: t.price, railroad, freight });
  const road = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'market', railroad, text: kind === 'squeeze'
    ? `The ${road} puts its rate on ${freight} up threefold, "for the season". The shippers along it rage, and ${t.name} begins to climb.`
    : `The ${road} carries ${freight} for next to nothing. It pours down the line, and ${t.name} begins to fall.` });
}

function squeezeMonth(state: RailGameState, s: Scheme, news: RailNews[], rng?: Rng): boolean {
  const t = targetOf(state, s.market, s.asset);
  const c = state.companies[s.railroad ?? ''];
  if (!t || !c || !canManage(state, s.railroad!)) return false;
  const road = worldOf(state).network.railroads.get(s.railroad!)?.short ?? s.railroad!;
  c.treasury -= s.monthly;
  setPrice(state, s.market, s.asset, t.price * (1 + s.push));
  const salt = `scheme-${s.id}-${s.left}`;
  if (roll(state, `${salt}-heat`) < SCHEMES[s.kind].heat * detectiveLegal(state)) {
    state.notoriety = Math.min(100, state.notoriety + SCHEMES[s.kind].notoriety);
    news.push({ pop: 'exposed', kind: 'scandal', railroad: s.railroad, text: `The papers trace the ${road}'s ${s.kind === 'squeeze' ? 'ruinous' : 'giveaway'} rate on ${s.freight} to your account in ${t.name}. The Grange meets, and the road puts its rate back.` });
    if (rng && s.kind === 'squeeze' && rng.chance(legalChance(state, 0.5))) offence(state, rng, news, { states: statesOf(state, s.railroad!), severity: 0.2, cause: 'extortionate rates' });
    return false;
  }
  s.left -= 1;
  if (s.left > 0) return true;
  const moved = targetOf(state, s.market, s.asset)!.price / s.started - 1;
  news.push({ kind: 'market', railroad: s.railroad, text: `The ${road} puts its rate on ${s.freight} back. ${t.name} has moved ${moved >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(moved * 100))}% since it began.` });
  return false;
}

// ---- Locking up greenbacks ----

/** The least you can lock up. */
export const MIN_LOCKUP = 250_000;
/** What holding it costs a month: the interest on what you borrow to do it. */
export const LOCKUP_RATE = 0.01;

/** Everything on the market that tight money knocks down: railroad shares and Exchange stocks. */
function marketValue(state: RailGameState): number {
  return Object.values(state.companies).reduce((sum, c) => sum + c.price * c.shares, 0);
}

/** How far each month of a lock-up of this size knocks the market. */
export function lockupPush(state: RailGameState, stake: number): number {
  const m = marketValue(state);
  return m > 0 ? clamp(0.01 + (3 * stake) / m, 0.015, 0.08) : 0.015;
}

export function lockupProblem(state: RailGameState, stake: number): string | null {
  if (state.finished) return 'The game is over.';
  const barred = barredReason(state);
  if (barred) return barred;
  const mine = state.schemes ?? [];
  if (mine.some((s) => s.kind === 'lockup')) return 'You have money locked up already.';
  if (mine.length >= MAX_SCHEMES) return `You can keep only ${MAX_SCHEMES} schemes going at once.`;
  if (!Number.isFinite(stake) || stake < MIN_LOCKUP) return `It wants at least ${money(MIN_LOCKUP)}.`;
  if (stake > state.cash) return 'You have not got that much cash.';
  return null;
}

/** Lock up greenbacks. Mutates the state; the caller checks lockupProblem first. */
export function startLockup(state: RailGameState, stake: number, news: RailNews[]): void {
  const id = state.nextScheme ?? 1;
  state.nextScheme = id + 1;
  state.cash -= stake;
  (state.schemes ??= []).push({ id, kind: 'lockup', market: 'exchange', asset: '', left: SCHEMES.lockup.months, push: -lockupPush(state, stake), monthly: Math.round((stake * LOCKUP_RATE) / 100) * 100, stake, started: 0 });
  news.push({ kind: 'market', text: `You draw ${money(stake)} in ${inNation(state.scenarioId, 'greenbacks', 'notes', 'notes', 'notes')} out of the banks and lock it in your vaults. The call-loan rate jumps, and the brokers' borrowers begin to sell.` });
}

/** Knock every stock down, as tight money does. */
function tighten(state: RailGameState, k: number): void {
  for (const id of Object.keys(state.companies)) setPrice(state, 'rail', id, state.companies[id]!.price * (1 + k));
  const x = exchangeOf(state);
  for (const id of Object.keys(x.prices)) {
    const i = instrument(id);
    if (i?.kind === 'stock' && listed(state, i) && !defaulted(state, i)) setPrice(state, 'exchange', id, (state.exchange?.prices[id] ?? x.prices[id]!) * (1 + k));
  }
}

function releaseLockup(state: RailGameState, s: Scheme, why: string, news: RailNews[]): void {
  state.cash += s.stake ?? 0;
  // Money comes back, and the market gets some of its fall back with it.
  tighten(state, -s.push * 0.3);
  news.push({ kind: 'market', text: `${why} Your ${money(s.stake ?? 0)} goes back into the banks, money eases and stocks recover a little.` });
}

function lockupMonth(state: RailGameState, s: Scheme, news: RailNews[]): boolean {
  // The interest on what you borrowed to do it.
  state.cash -= s.monthly;
  tighten(state, s.push);
  const salt = `scheme-${s.id}-${s.left}`;
  if (roll(state, `${salt}-heat`) < SCHEMES.lockup.heat * detectiveLegal(state)) {
    state.notoriety = Math.min(100, state.notoriety + SCHEMES.lockup.notoriety);
    releaseLockup(state, s, inNation(state.scenarioId, 'The Secretary of the Treasury hears who is hoarding greenbacks and puts more into the banks.', 'The Bank of England hears who is hoarding notes and puts more into the market.', 'The Bank of Prussia hears who is hoarding notes and puts more into the market.', 'The Bank of Japan hears who is hoarding notes and puts more into the market.'), news);
    return false;
  }
  s.left -= 1;
  if (s.left > 0) {
    news.push({ kind: 'market', text: `Money is tight on the Street, and stocks fall ${Math.round(-s.push * 100)}% across the board.` });
    return true;
  }
  releaseLockup(state, s, 'The lock-up has run its time.', news);
  return false;
}

// ---- A man at the Treasury ----

export const TREASURY_MAN = { cash: 100_000, months: 6, heat: 0.06, notoriety: 15 };

export function treasuryManProblem(state: RailGameState): string | null {
  if (state.finished) return 'The game is over.';
  if ((state.treasuryMan ?? 0) > 0) return 'You have your man there already.';
  const x = exchangeOf(state);
  if (!Object.keys(x.prices).some((id) => isGold('exchange', id) && listed(state, instrument(id)!))) return 'There is no gold dealt in here.';
  if (state.cash < priced(state, TREASURY_MAN.cash)) return `It wants ${money(priced(state, TREASURY_MAN.cash))}.`;
  return null;
}

/** Put a man at the Treasury on your books. Mutates the state; the caller checks first. */
export function hireTreasuryMan(state: RailGameState, news: RailNews[]): void {
  state.cash -= priced(state, TREASURY_MAN.cash);
  state.treasuryMan = TREASURY_MAN.months;
  news.push({ kind: 'market', text: `An official at the Treasury, and a relation of a man close to the President, agree to tell you before the Government sells gold, and to argue against selling at all. ${money(TREASURY_MAN.cash)}, in a gold account opened in their names.` });
}

/** A month of your man at the Treasury: he may be found out. Mutates the state. */
export function treasuryManMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.treasuryMan) return;
  if (roll(state, 'treasury-man') < TREASURY_MAN.heat * detectiveLegal(state)) {
    state.treasuryMan = 0;
    state.notoriety = Math.min(100, state.notoriety + TREASURY_MAN.notoriety);
    news.push({ kind: 'scandal', pop: 'inquiry', reasons: ['A Treasury official in your pay', 'Gold sales tipped in advance'], text: 'The President learns that a Treasury man has a gold account in your pay. The man is dismissed, and Congress wants to know who else was in it.' });
    return;
  }
  state.treasuryMan -= 1;
  if (state.treasuryMan <= 0) {
    state.treasuryMan = 0;
    news.push({ kind: 'market', text: 'Your man at the Treasury is moved to another post. You will have to find another.' });
  }
}
