import { JAPANESE_DOWN, JAPANESE_UP } from './japaneseWords';
import { roadBondName } from './bondBlocks';
import { inNation } from './era';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { knownFor, type Speculator } from './speculators';
import { roll } from './street';
import { BOND_LOT, bondQuote, bondWorth, interestCover, leanOnBonds, TONE_LIMIT } from './wrecking';

// The market in railroad bonds. A road's bonds are worth what its earnings
// behind the coupon say they are worth, but they do not trade there. The
// money markets have a temper for railroad paper as a whole, easy one season
// and tight the next. Under that, each road's bonds are carried up or down by
// whoever has lately been dealing in them: London houses buying for their
// clients, an estate's executors selling, a savings bank putting its
// depositors' money somewhere safe. And the plungers deal in bonds too: the
// value man buys them below their worth, the trend man runs with them, the
// bear sells short the bonds of a road he thinks will pass its coupon, and the
// crooked ones get up pools and raids in bonds as they do in shares.
//
// None of it moves the bonds' worth: the Street always comes back to it.

/** A plunger's position in one road's bonds. */
export interface SpecBond {
  road: string;
  /** Face value: more than nothing long, less than nothing short. */
  face: number;
  /** What he dealt at, as a share of the face. */
  cost: number;
  /** Months he has held it. */
  months: number;
  /** A pool or a raid in the bonds: months it has left to run, and the push each month. */
  op?: { kind: 'pool' | 'raid'; left: number; push: number };
}

/** How much of the gap to its worth the general temper closes in a month. */
export const MOOD_PULL = 0.2;
/** How much of each road's own drift the market forgets in a month. */
export const TONE_FADE = 0.18;
/** The month-to-month shake in each road's bonds, as a share of the face. */
export const TONE_NOISE = 0.012;
/** The chance a month that some unnamed buyer or seller takes up a road's bonds in size. */
export const FLOW_CHANCE = 0.035;
/** The least bonded debt a plunger troubles with. */
export const SPEC_MIN_BONDS = 100_000;
/** No plunger holds more than this share of a road's bonds. */
export const SPEC_BOND_CAP = 0.12;
/** A plunger lets go of a bond position after this many months whatever it has done. */
export const SPEC_BOND_MONTHS = 8;

const money = (x: number) => `${coin(Math.abs(x))}`;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const lot = (x: number) => Math.floor(Math.abs(x) / BOND_LOT) * BOND_LOT * Math.sign(x);
const monthIndex = (s: { year: number; month: number }) => s.year * 12 + s.month;

/** A normal draw from the month's dice. */
function gauss(state: RailGameState, salt: string): number {
  const u = Math.max(1e-9, roll(state, `${salt}-u`));
  const v = roll(state, `${salt}-v`);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Roads with bonds out, in a steady order. */
function bonded(state: RailGameState, least = 1): string[] {
  const roads = worldOf(state).network.railroads;
  return Object.keys(state.companies).filter((id) => roads.has(id) && (state.companies[id]!.bonds ?? 0) >= least).sort();
}

/** You would want to hear of it: the road's bonds have a line on the Exchange, or you hold some. */
function yours(state: RailGameState, id: string): boolean {
  return !!state.listedBonds?.includes(id) || (state.bondsHeld?.[id]?.face ?? 0) > 0;
}

const youIn = (state: RailGameState, id: string) => ((state.bondsHeld?.[id]?.face ?? 0) > 0 ? ' You hold some.' : '');

/** How far a road's bonds moved last month, as a share of the face. */
export function bondMomentum(state: RailGameState, id: string): number {
  const was = state.bondPrev?.[id];
  return was === undefined ? 0 : bondQuote(state, id) - was;
}

// ─── The market at large ─────────────────────────────────────────

/** Where the temper for railroad bonds settles in this stock market: a little up in a boom, down in a slump. */
export function moodTarget(state: Pick<RailGameState, 'market'>): number {
  return clamp(0.15 * (state.market - 1), -0.06, 0.045);
}

const UP_FLOWS = [
  (r: string) => `London houses are buying ${r} for their clients.`,
  (r: string) => `The savings banks are putting their depositors' money into ${r}.`,
  (r: string) => `An insurance company takes a large parcel of ${r}.`,
];
const UP_FLOWS_UK = [
  (r: string) => `The country banks are buying ${r}.`,
  (r: string) => `An insurance office takes a large parcel of ${r}.`,
  (r: string) => `Dutch money is coming into ${r}.`,
];
const UP_FLOWS_DE = [
  (r: string) => `The Cologne houses are buying ${r} for their clients.`,
  (r: string) => `The savings banks and the orphans' trustees are putting money into ${r}.`,
  (r: string) => `Frankfurt takes a large parcel of ${r}.`,
];
const DOWN_FLOWS = [
  (r: string) => `The executors of an estate put a parcel of ${r} on the market.`,
  (r: string) => `A German syndicate is unloading ${r}.`,
  (r: string) => `A bank short of cash sells ${r} at whatever they will fetch.`,
];
const DOWN_FLOWS_UK = [
  (r: string) => `The executors of an estate put a parcel of ${r} on the market.`,
  (r: string) => `A country bank short of cash sells ${r} at whatever they will fetch.`,
];

const DOWN_FLOWS_DE = [
  (r: string) => `The heirs of an estate put a parcel of ${r} on the market.`,
  (r: string) => `Dutch holders are unloading ${r}.`,
  (r: string) => `A private bank short of cash sells ${r} at whatever they will fetch.`,
];

/** The temper of the market, the shake in every road's bonds, and the odd big buyer or seller. Mutates the state. */
function streetMonth(state: RailGameState, news: RailNews[]): void {
  const vol = state.sandbox?.volatility ?? 1;
  const target = moodTarget(state);
  const mood = state.bondMood ?? 0;
  state.bondMood = clamp(target + (1 - MOOD_PULL) * (mood - target) + 0.008 * vol * gauss(state, 'bond-mood'), -0.1, 0.06);
  const ids = bonded(state);
  const tone = (state.bondTone ??= {});
  for (const id of Object.keys(tone)) if (!ids.includes(id)) delete tone[id];
  for (const id of ids) {
    const c = state.companies[id]!;
    // Thin bonds of a weak road jump about; a sound road's hardly stir.
    const thin = (interestCover(c) < 1.2 ? 1.8 : 1) * (c.receivership > 0 ? 2.5 : 1);
    let t = (1 - TONE_FADE) * (tone[id] ?? 0) + TONE_NOISE * thin * vol * gauss(state, `bond-${id}`);
    if (roll(state, `bond-flow-${id}`) < FLOW_CHANCE) {
      const up = roll(state, `bond-flow-side-${id}`) < 0.5;
      const push = (0.025 + 0.025 * roll(state, `bond-flow-size-${id}`)) * (up ? 1 : -1);
      t += push;
      if (yours(state, id)) {
        const list = up ? inNation(state.scenarioId, UP_FLOWS, UP_FLOWS_UK, UP_FLOWS_DE, JAPANESE_UP) : inNation(state.scenarioId, DOWN_FLOWS, DOWN_FLOWS_UK, DOWN_FLOWS_DE, JAPANESE_DOWN);
        const say = list[Math.floor(roll(state, `bond-flow-say-${id}`) * list.length)]!;
        news.push({ kind: 'market', railroad: id, text: `${say(`the ${roadBondName(state, id)}`)} They go ${up ? 'up' : 'down'} ${Math.round(Math.abs(push) * 100)} points.${youIn(state, id)}` });
      }
    }
    tone[id] = clamp(t, -TONE_LIMIT, TONE_LIMIT);
  }
}

// ─── The plungers in bonds ───────────────────────────────────────

/** What his bonds are worth at today's price: less than nothing if he is short. */
export function specBondValue(state: RailGameState, s: Speculator): number {
  return s.bond ? s.bond.face * bondQuote(state, s.bond.road) : 0;
}

/** He gets out of his bonds, and his dealing moves the price. Mutates the state. */
export function closeSpecBond(state: RailGameState, s: Speculator, cap = 0.05): void {
  const b = s.bond;
  if (!b) return;
  delete s.bond;
  const c = state.companies[b.road];
  if (!c || c.bonds <= 0) {
    // Paid off or gone: he is settled at what he paid.
    s.cash += b.face * b.cost;
    return;
  }
  s.cash += b.face * bondQuote(state, b.road);
  leanOnBonds(state, b.road, -b.face, cap);
}

function open(state: RailGameState, s: Speculator, road: string, side: 1 | -1, share: number, op?: SpecBond['op']): boolean {
  const c = state.companies[road]!;
  const q = bondQuote(state, road);
  if (q <= 0) return false;
  const face = lot(Math.min((s.cash * share) / q, c.bonds * SPEC_BOND_CAP)) * side;
  if (Math.abs(face) < BOND_LOT) return false;
  s.cash -= face * q;
  s.bond = { road, face, cost: q, months: 0, ...(op ? { op } : {}) };
  leanOnBonds(state, road, face);
  return true;
}

/** Pick the road whose bonds score best for him, or none. */
function best(ids: string[], score: (id: string) => number): string | null {
  let pick: string | null = null;
  let top = 0;
  for (const id of ids) {
    const v = score(id);
    if (v > top) {
      top = v;
      pick = id;
    }
  }
  return pick;
}

/** A plunger's month in bonds: in, out, or working a pool or a raid. Mutates the state. */
export function specBondMonth(state: RailGameState, s: Speculator, news: RailNews[]): void {
  const salt = `spec-${s.id}-bond-${monthIndex(state)}`;
  const who = knownFor(state, s) ? s.name : 'Somebody';
  const b = s.bond;
  if (b) {
    const c = state.companies[b.road];
    if (!c || c.bonds <= 0) {
      closeSpecBond(state, s);
      return;
    }
    b.months += 1;
    if (b.op && b.op.left > 0) {
      const tone = (state.bondTone ??= {});
      tone[b.road] = clamp((tone[b.road] ?? 0) + b.op.push, -TONE_LIMIT, TONE_LIMIT);
      b.op.left -= 1;
      if (b.op.left > 0) return;
    }
    const q = bondQuote(state, b.road);
    const gain = Math.sign(b.face) * (q - b.cost) / b.cost;
    const worth = bondWorth(state, b.road) + (state.bondMood ?? 0);
    const m = bondMomentum(state, b.road);
    const done =
      b.op ? true
      : s.style === 'floor' ? true
      : s.style === 'value' ? q >= worth || gain < -0.12
      : s.style === 'trend' ? gain > 0.06 || Math.sign(m) === -Math.sign(b.face) && Math.abs(m) > 0.005
      : gain > 0.06 || gain < -0.08;
    if (!done && b.months < SPEC_BOND_MONTHS) return;
    const name = roadBondName(state, b.road);
    const caught = b.face < 0 && gain < -0.08;
    closeSpecBond(state, s, caught ? 0.08 : 0.05);
    if (caught && yours(state, b.road)) news.push({ kind: 'market', railroad: b.road, text: `${s.name} was short of the ${name} and they have gone against him. He buys in, and they jump.${youIn(state, b.road)}` });
    else if (b.op && yours(state, b.road)) news.push({ kind: 'market', railroad: b.road, text: b.op.kind === 'pool' ? `The pool in the ${name} is selling out to the public.${youIn(state, b.road)}` : `The raid on the ${name} is over. ${who} buys in what he sold.${youIn(state, b.road)}` });
    return;
  }
  if (s.style === 'promoter' || s.cash < s.start * 0.1) return;
  const want: Record<string, number> = { value: 0.3, trend: 0.25, bear: 0.25, floor: 0.4, pool: 0.12, painter: 0.1, cornerer: 0.08, raider: 0.15 };
  if (roll(state, `${salt}-go`) >= (want[s.style] ?? 0)) return;
  const ids = bonded(state, SPEC_MIN_BONDS);
  if (!ids.length) return;
  const gap = (id: string) => bondWorth(state, id) + (state.bondMood ?? 0) - bondQuote(state, id);
  switch (s.style) {
    case 'value': {
      const road = best(ids, (id) => gap(id) - 0.02);
      if (road && open(state, s, road, 1, 0.3) && yours(state, road)) news.push({ kind: 'market', railroad: road, text: `${s.name} is buying the ${roadBondName(state, road)}. He says they are cheap.${youIn(state, road)}` });
      return;
    }
    case 'trend': {
      const road = best(ids, (id) => Math.abs(bondMomentum(state, id)) - 0.01);
      if (road) open(state, s, road, bondMomentum(state, road) >= 0 ? 1 : -1, 0.3);
      return;
    }
    case 'bear': {
      // Bonds run above their worth, or a road he thinks will pass its coupon.
      const road = best(ids, (id) => -gap(id) - 0.02 + (interestCover(state.companies[id]!) < 1.1 && state.companies[id]!.receivership <= 0 ? 0.05 : 0));
      if (road && open(state, s, road, -1, 0.25) && yours(state, road)) news.push({ kind: 'market', railroad: road, text: `${s.name} is selling the ${roadBondName(state, road)} short. He says the coupon is not safe.${youIn(state, road)}` });
      return;
    }
    case 'floor': {
      const road = ids[Math.floor(roll(state, `${salt}-road`) * ids.length)]!;
      open(state, s, road, roll(state, `${salt}-side`) < 0.5 ? 1 : -1, 0.15);
      return;
    }
    case 'raider': {
      // He hammers bonds that are already shaky, or yours.
      const mine = ids.filter((id) => (state.bondsHeld?.[id]?.face ?? 0) > 0);
      const shaky = ids.filter((id) => interestCover(state.companies[id]!) < 1.4);
      const pool = mine.length && roll(state, `${salt}-you`) < 0.4 ? mine : shaky.length ? shaky : ids;
      const road = pool[Math.floor(roll(state, `${salt}-road`) * pool.length)]!;
      const push = -(0.02 + 0.02 * roll(state, `${salt}-size`));
      if (open(state, s, road, -1, 0.3, { kind: 'raid', left: 3, push }) && yours(state, road))
        news.push({ kind: 'market', railroad: road, text: `${who} is hammering the ${roadBondName(state, road)}, with stories in the evening papers that the road will pass its coupon.${youIn(state, road)}` });
      return;
    }
    default: {
      // Pool, painter or cornerer: a bull pool in a sound road's bonds, to sell to the savings banks at the top.
      const sound = ids.filter((id) => interestCover(state.companies[id]!) >= 1.2 && state.companies[id]!.receivership <= 0);
      if (!sound.length) return;
      const road = sound[Math.floor(roll(state, `${salt}-road`) * sound.length)]!;
      const push = 0.015 + 0.015 * roll(state, `${salt}-size`);
      if (open(state, s, road, 1, 0.35, { kind: 'pool', left: 3, push }) && yours(state, road))
        news.push({ kind: 'market', railroad: road, text: `${who} has a pool buying the ${roadBondName(state, road)}.${youIn(state, road)}` });
    }
  }
}

// ─── The month ───────────────────────────────────────────────────

/** A month in railroad bonds: the market's temper, its unnamed buyers and sellers, and the plungers. Mutates the state. */
export function bondMarketMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  streetMonth(state, news);
  for (const s of [...(state.speculators ?? [])]) specBondMonth(state, s, news);
  const prev: Record<string, number> = {};
  for (const id of bonded(state)) prev[id] = bondQuote(state, id);
  state.bondPrev = prev;
}

/** One line on a plunger's bonds, for the Street's list, or null. */
export function specBondDoing(state: RailGameState, s: Speculator): string | null {
  const b = s.bond;
  if (!b || !state.companies[b.road]) return null;
  const name = roadBondName(state, b.road);
  if (b.op && knownFor(state, s)) return b.op.kind === 'pool' ? `running a pool in the ${name}` : `raiding the ${name}`;
  return `${b.face > 0 ? 'long' : 'short'} of the ${name} (${money(Math.abs(b.face))})`;
}
