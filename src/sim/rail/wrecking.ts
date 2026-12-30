import { creditWorth } from './credit';
import { ruinOf } from './reconstruction';
import type { Rng } from '../rng';
import { noteIncome } from './yearbook';
import { noteIllicit } from './illicit';
import { BOARD, controllerName, noteLoot, PLAYER } from './control';
import { legalChance } from './difficulty';
import { darkNotorietyTrait } from './traits';
import { directorLoansOwed, isDirectorLoan, MAX_DISAFFECTION } from './directorLoans';
import { offence, stakesWeight, statesOf } from './legal';
import { coin } from './money';
import { dissolve } from './indiana';
import { baronActive } from './rivals';
import { paperForeclosed, writeDownPaper } from './bankBooks';
import { backing, couponShare, disowned } from './endorsements';
import {
  canManage, floatingDebt, putInReceiver, receivershipLimit, recordDeal, trailing, worldOf,
  type CompanyState, type RailGameState, type RailNews,
} from './railGame';

// The receivership game, as Gould played it on the Erie and the Kansas Pacific
// and as the Morgan men played it a generation later. Buy a road's bonds while
// they are cheap. If you run the road, milk it: let a supply company of your own
// skim its receipts while the shops go starved, until it cannot meet its
// coupons. Then pass the coupon, let a court name a receiver, and bid for the
// road when it is sold under foreclosure at the courthouse door. The old stock
// is wiped out, your bonds pay for most of the bid, and you come out owning a
// reorganised road with its debts written down.
//
// The risks are the period's own. The receiver goes through the books and may
// find the skimming; the shareholders sue; a baron may outbid you on the
// courthouse steps; and every paper in the country knows who wrecked the road.

/** What you hold of a road's bonds: the face value, and what you paid. */
export interface BondHolding {
  face: number;
  cost: number;
  /** The road's bonds outstanding when last reckoned, to retire yours pro rata as its sinking funds and maturities pay them off. */
  of?: number;
}

/** A foreclosure sale ordered by the court, held when the receivership ends. */
export interface ForeclosureSale {
  /** The least the court will accept. */
  upset: number;
  /** Your sealed bid, if you have put one in. */
  bid?: number;
  /** You pushed the road into receivership yourself. */
  forced?: boolean;
  /** The receiver is your man, named by a judge you own. */
  friendly?: boolean;
}

/** The broker's commission on bonds, each way. */
export const BOND_COMMISSION_STREET = 0.005;
/** The smallest parcel of bonds the Street deals in. */
export const BOND_LOT = 10_000;
/** The parcels a click buys or sells, in face value. */
export const BOND_STEPS = [50_000, 250_000, 1_000_000];
/** How far a parcel the size of the whole issue moves the price. */
export const BOND_IMPACT = 0.25;
/** Bondholders with this share of the bonds form a committee and can make the court sell the road. */
export const COMMITTEE_SHARE = 0.25;
/** A supply contract with your own firm skims this share of the road's gross each month, unless you set another. */
export const MILK_SHARE = 0.15;
/** The shares of the gross you can have the supply company take, from a little padding to bleeding the road. */
export const MILK_LEVELS = [0.05, 0.1, 0.15, 0.2] as const;
/** Extra wear each month while the shops are starved. */
export const MILK_WEAR = 0.006;
/** Notoriety each month the skimming runs. */
export const MILK_NOTORIETY = 1;
/** Chance a month that a clerk or a rival finds the skimming. */
export const MILK_EXPOSURE = 0.04;
/** Notoriety for passing the coupon on purpose. */
export const PASS_NOTORIETY = 12;
/** Chance an independent receiver's report finds the skimming. */
export const RECEIVER_FINDS = 0.5;
/** Months a receiver of your own choosing needs to bring the road to sale. */
export const FRIENDLY_MONTHS = 6;
/** The upset price as a share of the bonded debt, and lower with a judge of your own. */
export const UPSET_SHARE = 0.4;
export const FRIENDLY_UPSET = 0.3;
/** Of the price the road fetches, this much becomes new first-mortgage bonds of the reorganised company; the rest is its equity. */
export const NEW_BOND_SHARE = 0.6;
/** Of the new stock, the purchaser keeps this much and sells the rest to the public for working capital. */
export const PURCHASER_STOCK = 0.6;
/** Notoriety for buying back a road you wrecked. */
export const BUYBACK_NOTORIETY = 6;

const money = (x: number) => `${coin(Math.abs(x))}`;
const short = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const round8 = (x: number) => Math.round(x * 8) / 8;
const lot = (x: number) => Math.floor(x / BOND_LOT) * BOND_LOT;

export function bondsHeld(state: Pick<RailGameState, 'bondsHeld'>, id: string): BondHolding | undefined {
  return state.bondsHeld?.[id];
}

/** What the rival barons hold of a road's bonds, all together. */
export function baronBondFace(state: Pick<RailGameState, 'baronBonds'>, id: string): number {
  return Object.values(state.baronBonds ?? {}).reduce((s, held) => s + (held[id]?.face ?? 0), 0);
}

/** A rival baron's railroad bonds at what the Street would pay for them. */
export function baronBondsWorth(state: RailGameState, baronId: string): number {
  return Object.entries(state.baronBonds?.[baronId] ?? {}).reduce((s, [id, h]) => s + h.face * bondQuote(state, id), 0);
}

/** All the bonds of a road you hold a claim on: those bought on the Street and your director's loans. */
export function yourBondClaim(state: RailGameState, id: string): number {
  return (state.bondsHeld?.[id]?.face ?? 0) + directorLoansOwed(state, id);
}

/** Your share of a road's bonded debt. */
export function yourBondShare(state: RailGameState, id: string): number {
  const c = state.companies[id];
  return c && c.bonds > 0 ? Math.min(1, yourBondClaim(state, id) / c.bonds) : 0;
}

/** Earnings over interest in the last year: below one, the road cannot pay its coupons out of its trains. */
export function interestCover(c: CompanyState): number {
  const t = trailing(c.results);
  return c.bondInterest > 0 ? (t.gross - t.expenses) / c.bondInterest : Infinity;
}

/** The highest a road's bonds trade, as a share of their face: a sound road's sevens at a premium. */
export const BOND_TOP = 1.08;

/** What bonds lose when the state that endorsed them repudiates its name. */
export const DISOWNED_DROP = 0.3;

/** What a careful man thinks a road's bonds are worth, as a share of their face: the earnings behind the coupon and the debts ahead of it. */
export function bondWorth(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c) return 0;
  // Where credit follows earnings, the old bonds are priced by the rule that sets the rate on new ones.
  const onCredit = creditWorth(state, id);
  const cover = Math.min(1.8, Math.max(0, interestCover(c)));
  const strain = Math.min(1, floatingDebt(c) / Math.max(1, receivershipLimit(c)));
  let q = onCredit ?? 0.55 + 0.25 * cover - 0.25 * strain - (state.creditCrunch > 0 ? 0.05 : 0);
  if (c.receivership > 0) q *= 0.6;
  // Bonds a state stands behind are worth its word, whatever the road earns.
  const b = backing(state, id);
  if (b.share > 0) q = q * (1 - b.share) + Math.max(q, b.price) * b.share;
  return q - DISOWNED_DROP * disowned(state, id);
}

/**
 * What a road's bonds fetch on the Street, as a share of their face: their
 * worth, moved by the market's temper for railroad paper and by whoever has
 * lately been buying or selling this road's (see bondMarket.ts).
 */
export function bondQuote(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c) return 0;
  const q = bondWorth(state, id) + (state.bondMood ?? 0) + (state.bondTone?.[id] ?? 0);
  return Math.max(0.15, Math.min(BOND_TOP, Math.round(q * 200) / 200));
}

/** Bonds of the road still in other hands, that the Street could sell you. */
export function bondsAvailable(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c) return 0;
  const director = (c.issues ?? []).filter(isDirectorLoan).reduce((s, i) => s + i.amount, 0);
  return lot(Math.max(0, c.bonds - director - (state.bondsHeld?.[id]?.face ?? 0) - baronBondFace(state, id)));
}

/** The price a parcel would fill at, after its own push on the market. */
export function bondFill(state: RailGameState, id: string, face: number, side: 'buy' | 'sell'): number {
  const c = state.companies[id]!;
  const push = (BOND_IMPACT * face) / Math.max(1, c.bonds) / 2;
  return bondQuote(state, id) * (side === 'buy' ? 1 + push : Math.max(0.3, 1 - push));
}

export function bondBuyCost(state: RailGameState, id: string, face: number): number {
  return Math.round(face * bondFill(state, id, face, 'buy') * (1 + BOND_COMMISSION_STREET));
}

export function bondSellProceeds(state: RailGameState, id: string, face: number): number {
  return Math.round(face * bondFill(state, id, face, 'sell') * (1 - BOND_COMMISSION_STREET));
}

export function bondTradeProblem(state: RailGameState, id: string, face: number, side: 'buy' | 'sell'): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (state.finished) return 'The game is over.';
  if (!(face >= BOND_LOT) || face % BOND_LOT) return `The Street deals in parcels of ${money(BOND_LOT)}.`;
  if (side === 'buy') {
    if (c.bonds <= 0) return 'It has no bonds out.';
    if (face > bondsAvailable(state, id)) return bondsAvailable(state, id) ? `Only ${money(bondsAvailable(state, id))} of its bonds are on the Street.` : 'You hold all the bonds the Street has.';
    if (bondBuyCost(state, id, face) > state.cash) return 'You do not have the cash.';
    return null;
  }
  if (face > (state.bondsHeld?.[id]?.face ?? 0)) return 'You do not hold so many.';
  return null;
}

/** The furthest the Street's dealing can carry a road's bonds from their worth. */
export const TONE_LIMIT = 0.15;

/**
 * Buying or selling a parcel leaves its mark on the price after the deal is
 * done: half the push it filled at, fading as the market forgets. Face more
 * than nothing is buying, less is selling. Mutates the state.
 */
export function leanOnBonds(state: RailGameState, id: string, face: number, cap = 0.05): void {
  const c = state.companies[id];
  if (!c || c.bonds <= 0 || face === 0) return;
  const push = Math.max(-cap, Math.min(cap, (BOND_IMPACT * face) / c.bonds / 2));
  const tone = (state.bondTone ??= {});
  tone[id] = Math.max(-TONE_LIMIT, Math.min(TONE_LIMIT, (tone[id] ?? 0) + push));
}

/** Buy or sell a road's bonds on the Street. Mutates the state; the caller checks bondTradeProblem first. */
export function tradeBonds(state: RailGameState, id: string, face: number, side: 'buy' | 'sell', news: RailNews[]): void {
  const held = (state.bondsHeld ??= {})[id] ?? { face: 0, cost: 0 };
  const quote = bondFill(state, id, face, side);
  if (side === 'buy') {
    const cost = bondBuyCost(state, id, face);
    state.cash -= cost;
    state.bondsHeld[id] = { face: held.face + face, cost: held.cost + cost, of: state.companies[id]!.bonds };
    news.push({ kind: 'finance', railroad: id, text: `You buy ${money(face)} of ${short(state, id)} bonds at ${Math.round(quote * 100)} for ${money(cost)}.` });
  } else {
    const got = bondSellProceeds(state, id, face);
    state.cash += got;
    const left = held.face - face;
    if (left <= 0) delete state.bondsHeld[id];
    else state.bondsHeld[id] = { face: left, cost: (held.cost * left) / held.face, of: state.companies[id]!.bonds };
    news.push({ kind: 'finance', railroad: id, text: `You sell ${money(face)} of ${short(state, id)} bonds at ${Math.round(quote * 100)} for ${money(got)}.` });
  }
  leanOnBonds(state, id, side === 'buy' ? face : -face);
}

/** A foreclosure writes every bond of the road down by the same share: yours too. Mutates the state. */
export function writeDownBonds(state: RailGameState, id: string, k: number): void {
  writeDownPaper(state, id, k);
  const h = state.bondsHeld?.[id];
  if (h) {
    h.face = Math.round(h.face * k);
    h.of = state.companies[id]!.bonds;
  }
  for (const held of Object.values(state.baronBonds ?? {})) {
    const b = held[id];
    if (!b) continue;
    b.face = Math.round(b.face * k);
    b.of = state.companies[id]!.bonds;
  }
}

/** The bonds at what the Street would pay for them. */
export function bondsWorth(state: RailGameState): number {
  return Object.entries(state.bondsHeld ?? {}).reduce((s, [id, h]) => s + h.face * bondQuote(state, id), 0);
}

/** Coupons your bonds pay in a year, from roads not with a receiver. */
export function bondsIncome(state: RailGameState): number {
  return Object.entries(state.bondsHeld ?? {}).reduce((s, [id, h]) => {
    const c = state.companies[id];
    return s + (c && c.bonds > 0 ? couponShare(state, id) * h.face * (c.bondInterest / c.bonds) : 0);
  }, 0);
}

// ─── Milking the road ─────────────────────────────────────────────

/** The share of the receipts the road's supply contract skims. */
export const milkRate = (c: { milkRate?: number }) => c.milkRate ?? MILK_SHARE;

/** How a heavier skim scales the wear and notoriety (in step) and the odds of exposure (faster: fat invoices are noticed). */
export const milkScale = (rate: number) => rate / MILK_SHARE;
export const milkExposure = (rate: number) => MILK_EXPOSURE * milkScale(rate) ** 1.5;

export function milkProblem(state: RailGameState, id: string, on: boolean, rate?: number): string | null {
  if (rate !== undefined && !MILK_LEVELS.includes(rate as (typeof MILK_LEVELS)[number])) return 'No such contract.';
  if (!on) return state.companies[id]?.milking ? null : 'The road is not being milked.';
  if (!canManage(state, id)) return 'You must run the line.';
  const c = state.companies[id]!;
  if (c.milking && (rate === undefined || rate === milkRate(c))) return 'Your supply company already has the contract.';
  return null;
}

/** Let a supply company of yours skim the road at a rate, change the rate, or end the contract. Mutates the state. */
export function setMilking(state: RailGameState, id: string, on: boolean, news: RailNews[], rate?: number): void {
  const c = state.companies[id]!;
  if (on) {
    const was = c.milking ? milkRate(c) : 0;
    const r = rate ?? MILK_SHARE;
    c.milking = true;
    if (r === MILK_SHARE) delete c.milkRate;
    else c.milkRate = r;
    const pctText = `${Math.round(r * 100)}%`;
    if (!was) news.push({ pop: 'fraud', kind: 'scandal', railroad: id, text: `A supply company in a cousin's name takes the ${short(state, id)}'s contracts for coal, ties and rails at prices nobody else would pay. About ${pctText} of the receipts will find their way to you, and the shops make do.` });
    else news.push({ kind: 'finance', railroad: id, text: `Your cousin's firm ${r > was ? 'raises' : 'trims'} its prices to the ${short(state, id)}, about ${pctText} of the receipts now.` });
  } else {
    delete c.milking;
    delete c.milkRate;
    news.push({ kind: 'finance', railroad: id, text: `The ${short(state, id)}'s supply contract with your cousin's firm is quietly let lapse.` });
  }
}

/** A month of skimming on each road being milked. Mutates the state. */
function milkMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.milking) continue;
    if (c.controller !== PLAYER || c.receivership > 0) { delete c.milking; delete c.milkRate; continue; }
    const rate = milkRate(c);
    const scale = milkScale(rate);
    const last = c.results[c.results.length - 1];
    const skim = Math.round(Math.max(0, last?.gross ?? 0) * rate);
    c.treasury -= skim;
    state.cash += skim;
    noteIllicit(state, 'milking', skim);
    noteLoot(state, id, skim);
    c.milked = (c.milked ?? 0) + skim;
    c.condition = Math.max(0.2, c.condition - MILK_WEAR * scale);
    state.notoriety = Math.min(100, state.notoriety + MILK_NOTORIETY * scale * darkNotorietyTrait(state));
    if (rng.chance(legalChance(state, milkExposure(rate)))) {
      delete c.milking;
      delete c.milkRate;
      exposeMilking(state, rng, id, news, `A bookkeeper at the ${short(state, id)} takes the supply company's invoices to the papers.`, 1);
    }
  }
}

/** The skimming comes out: the papers, the shareholders and maybe a prosecutor. Mutates the state. */
function exposeMilking(state: RailGameState, rng: Rng, id: string, news: RailNews[], lead: string, weight: number): void {
  const c = state.companies[id]!;
  const taken = c.milked ?? 0;
  const stakes = Math.min(1, stakesWeight(state, [id], taken));
  state.notoriety = Math.min(100, state.notoriety + Math.round(15 * weight * stakes));
  c.disaffection = Math.min(MAX_DISAFFECTION, (c.disaffection ?? 0) + 0.1);
  c.price = Math.max(2, round8(c.price * 0.85));
  news.push({ pop: 'fraud', kind: 'scandal', railroad: id, text: `${lead} The road has paid ${money(taken)} to a firm of yours for supplies it never had. The shares fall and every paper calls you a wrecker.` });
  offence(state, rng, news, { states: statesOf(state, id), severity: 0.3 * weight * stakes, cause: 'milking the road', suit: { railroad: id, damages: taken * (weight > 1 ? 1.5 : 1) } });
  c.milked = 0;
}

// ─── Passing the coupon ───────────────────────────────────────────

/** You own a judge in one of the road's states, who will name your man receiver. */
export function friendlyCourt(state: RailGameState, id: string): boolean {
  return statesOf(state, id).some((s) => (state.judges?.[s] ?? 0) > 0);
}

/** The upset price a court would set for the road. */
export function upsetPrice(state: RailGameState, id: string, friendly = friendlyCourt(state, id)): number {
  const c = state.companies[id]!;
  return Math.max(BOND_LOT, lot(c.bonds * (friendly ? FRIENDLY_UPSET : UPSET_SHARE)));
}

export function passCouponProblem(state: RailGameState, id: string): string | null {
  if (!canManage(state, id)) return 'You must run the line.';
  const c = state.companies[id]!;
  if (c.bonds <= 0) return 'The road has no bonds to default on.';
  if (!c.distress && interestCover(c) >= 1) return 'The road earns its coupons and owes little on the street. No court would believe it cannot pay, so starve it first.';
  return null;
}

/** Default on the coupon on purpose and hand the road to a receiver, with a sale to follow. Mutates the state. */
export function passCoupon(state: RailGameState, rng: Rng, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const friendly = friendlyCourt(state, id);
  delete c.milking;
  state.notoriety = Math.min(100, state.notoriety + PASS_NOTORIETY * darkNotorietyTrait(state));
  news.push({ kind: 'scandal', railroad: id, text: `The ${short(state, id)} passes its coupon. As president you tell the bondholders the road cannot pay, and ask the court to protect it from its creditors.` });
  putInReceiver(state, id, news);
  if (friendly) c.receivership = FRIENDLY_MONTHS;
  c.sale = { upset: upsetPrice(state, id, friendly), forced: true, friendly };
  news.push({
    pop: 'foreclosure', kind: 'finance', railroad: id,
    text: friendly
      ? `Your judge names your own man receiver and orders the road sold in ${FRIENDLY_MONTHS} months, at an upset price of ${money(c.sale.upset)}.`
      : `The court names a receiver of its own and orders the road sold under foreclosure in ${c.receivership} months, at an upset price of ${money(c.sale.upset)}.`,
  });
  if (!friendly && (c.milked ?? 0) > 0 && rng.chance(legalChance(state, RECEIVER_FINDS))) {
    exposeMilking(state, rng, id, news, `The receiver goes through the ${short(state, id)}'s books.`, 1.5);
  }
  offence(state, rng, news, { states: statesOf(state, id), severity: friendly ? 0.05 : 0.15, cause: 'wrecking the road' });
}

// ─── The foreclosure sale ─────────────────────────────────────────

export function bidProblem(state: RailGameState, id: string, amount: number): string | null {
  const c = state.companies[id];
  if (!c) return 'No such road.';
  if (state.finished) return 'The game is over.';
  if (!c.sale || c.receivership <= 0) return 'No sale has been ordered.';
  if (amount === 0) return c.sale.bid ? null : 'You have no bid in.';
  if (!(amount >= c.sale.upset)) return `The court will take nothing under the upset price of ${money(c.sale.upset)}.`;
  if (amount % BOND_LOT) return `Bid in round sums of ${money(BOND_LOT)}.`;
  if (bidCash(state, id, amount) > state.cash) return `You would need ${money(bidCash(state, id, amount))} in cash beyond what your bonds bring.`;
  return null;
}

/** The cash a bid takes: your own bonds are paid out of it, so you put up only the rest. */
export function bidCash(state: RailGameState, id: string, amount: number): number {
  const c = state.companies[id]!;
  return Math.round(amount - yourBondShare(state, id) * Math.min(amount, c.bonds));
}

/** Put in a sealed bid for the road, or withdraw it with 0. Mutates the state. */
export function placeBid(state: RailGameState, id: string, amount: number, news: RailNews[]): void {
  const sale = state.companies[id]!.sale!;
  if (amount === 0) {
    delete sale.bid;
    news.push({ kind: 'finance', railroad: id, text: `You withdraw your bid for the ${short(state, id)}.` });
    return;
  }
  sale.bid = amount;
  news.push({ kind: 'finance', railroad: id, text: `You lodge a sealed bid of ${money(amount)} for the ${short(state, id)} with the master in chancery. Your bonds count toward it at their share of the price.` });
}

/** Most barons who come to one sale. */
export const MAX_BIDDERS = 3;

/** The barons who might bid against you: the hungriest of those who run lines in the road's states. */
export function rivalBidders(state: RailGameState, id: string): { id: string; name: string; aggression: number }[] {
  const { scenario } = worldOf(state);
  const c = state.companies[id]!;
  const here = new Set(statesOf(state, id));
  const near = (baron: string) => Object.entries(state.companies).some(([k, x]) => k !== id && x.controller === baron && statesOf(state, k).some((s) => here.has(s)));
  return scenario.barons
    .filter((b) => baronActive(state, b) && (b.aims?.aggression ?? 0) > 0 && near(b.id))
    // A receiver of your own keeps the timid ones away.
    .filter((b) => !(c.sale?.friendly && b.aims!.aggression < 0.5))
    .map((b) => ({ id: b.id, name: b.name, aggression: b.aims!.aggression }))
    .sort((a, b) => b.aggression - a.aggression)
    .slice(0, MAX_BIDDERS);
}

/** Old stock is wiped out: your shares, a short, orders on the book, and every block. Mutates the state. */
function cancelOldStock(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const mine = state.holdings[id] ?? 0;
  if (mine > 0) {
    recordDeal(state, { side: 'sell', id, qty: mine, amount: 0 });
    delete state.holdings[id];
    news.push({ kind: 'finance', railroad: id, text: `Your ${mine.toLocaleString('en-US')} old ${short(state, id)} shares are wiped out with everyone else's.` });
  }
  delete state.shareBasis?.[id];
  const s = state.railShorts?.[id];
  if (s) {
    state.cash += s.deposit + s.proceeds;
    recordDeal(state, { side: 'buy', id, qty: s.shares, amount: 0, short: true });
    delete state.railShorts![id];
    news.push({ kind: 'market', railroad: id, text: `The old ${short(state, id)} stock is worthless, so your short of ${s.shares.toLocaleString('en-US')} shares closes for nothing, a profit of ${money(s.proceeds)}.` });
  }
  if (state.orders) state.orders = state.orders.filter((o) => !(o.market === 'rail' && o.asset === id));
  c.stakes = {};
}

/** Cents on the dollar the bondholders and noteholders of a wound-up road get from the sale of its rails and engines. */
export const SALVAGE = 0.2;
/** Share of a new line a road without track must have built for the court to think it worth finishing. */
export const HALF_BUILT = 0.5;

/** The jobs under way on a road: new lines, works, crossings and a change of gauge. */
export function frozenWorks(state: RailGameState, id: string): number {
  const on = (list?: { railroad: string }[]) => (list ?? []).filter((x) => x.railroad === id).length;
  return on(state.projects) + on(state.works) + on(state.bridgeWorks) + on(state.regauges);
}

/**
 * A road at the end of its receivership that no reorganisation can save: one
 * with track that has not covered its running expenses in a year, or one with
 * nothing but a charter and grading less than half done.
 */
export function beyondSaving(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || !rr) return false;
  if (rr.segments.length) {
    // A road still putting back what the war wrecked is worth more than its last year's record.
    if (ruinOf(state, id) > 0) return false;
    const year = trailing(c.results, 12);
    return c.results.length >= 12 && year.gross - year.expenses <= 0;
  }
  return !state.projects.some((p) => p.railroad === id && !p.upgrade && p.stage === 'building' && p.spent >= p.cost * HALF_BUILT);
}

/**
 * The road's new management takes up the work its receiver left standing, where it stopped.
 * Called when a receivership ends in a reorganisation or a sale. Mutates the state.
 */
export function resumeWorks(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id];
  if (!c) return;
  const owner = c.controller === PLAYER ? undefined : c.controller;
  let n = 0;
  for (const list of [state.projects, state.works, state.bridgeWorks] as ({ railroad: string; owner?: string }[] | undefined)[]) {
    for (const x of list ?? []) {
      if (x.railroad !== id) continue;
      if (owner) x.owner = owner;
      else delete x.owner;
      n++;
    }
  }
  // A change of gauge is your own undertaking: another management gives it up.
  if (c.controller === PLAYER) n += (state.regauges ?? []).filter((r) => r.railroad === id).length;
  if (n) news.push({ kind: 'building', railroad: id, text: `${c.controller === PLAYER ? 'You take' : `The new management of the ${short(state, id)} takes`} up the work its receiver left standing, and ${n === 1 ? 'the one job' : `${n} jobs`} under way go on from where they stopped.` });
}

/**
 * The court gives the road up: its rails and engines are sold for what they will
 * fetch, the bondholders and noteholders share the proceeds, and the stock is
 * waste paper. Its track goes from the map. Mutates the state.
 */
export function windUp(state: RailGameState, id: string, news: RailNews[]): void {
  const c = state.companies[id];
  const rr = worldOf(state).network.railroads.get(id);
  if (!c || !rr) return;
  const track = rr.segments.length > 0;
  const mine = state.bondsHeld?.[id];
  const fromBonds = mine ? Math.round(mine.face * SALVAGE) : 0;
  state.cash += fromBonds;
  delete state.bondsHeld?.[id];
  for (const [who, held] of Object.entries(state.baronBonds ?? {})) {
    const h = held[id];
    if (!h) continue;
    state.baronCash[who] = (state.baronCash[who] ?? 0) + Math.round(h.face * SALVAGE);
    delete held[id];
  }
  const notes = (state.loansOut ?? []).filter((l) => l.kind === 'road' && l.borrower === id).reduce((s, l) => s + l.principal, 0);
  const fromNotes = Math.round(notes * SALVAGE);
  state.cash += fromNotes;
  // A road of the scenario's own stays off the map; a road founded in play goes from the books.
  if (!state.founded.some((r) => r.id === id)) state.wound = [...(state.wound ?? []), id];
  const held = dissolve(state, id);
  const got = fromBonds + fromNotes;
  news.push({
    ...(held || got ? { pop: 'receiver' as const } : {}),
    kind: 'finance',
    text: track
      ? `The receiver of the ${rr.name} reports that the road cannot pay its running expenses, let alone its interest, and no one will reorganize it. The court orders it wound up. The trains stop, the rails and engines are sold for what they will fetch, and the creditors get ${Math.round(SALVAGE * 100)} cents on the dollar.${got ? ` Your share comes to ${money(got)}.` : ''}${held ? ` Your ${held.toLocaleString('en-US')} shares are waste paper.` : ''}`
      : `The receiver of the ${rr.name} finds nothing worth finishing, only a charter, some grading and a stack of unpaid bills. The court orders the company wound up, and its creditors get ${Math.round(SALVAGE * 100)} cents on the dollar.${got ? ` Your share comes to ${money(got)}.` : ''}${held ? ` Your ${held.toLocaleString('en-US')} shares are waste paper.` : ''}`,
  });
}

/** The road is sold at the courthouse door. Called when its receivership ends with a sale ordered. Mutates the state. */
export function foreclosureSale(state: RailGameState, rng: Rng, id: string, news: RailNews[]): void {
  const c = state.companies[id]!;
  const sale = c.sale!;
  delete c.sale;
  const { scenario } = worldOf(state);
  const rrName = worldOf(state).network.railroads.get(id)?.name ?? id;
  const B = c.bonds;
  const h = yourBondShare(state, id);
  const heldCost = state.bondsHeld?.[id]?.cost ?? 0;
  const oldShares = state.holdings[id] ?? 0;

  // The barons put in their bids; the bondholders' committee bids the upset price with its bonds.
  let rival: { id: string; name: string; bid: number } | undefined;
  for (const b of rivalBidders(state, id)) {
    if (!rng.chance(Math.min(0.9, b.aggression * 0.7))) continue;
    const bid = lot(sale.upset * (1.05 + rng.next() * 0.6 * b.aggression));
    if (!rival || bid > rival.bid) rival = { id: b.id, name: b.name, bid };
  }
  let mineBid = sale.bid && bidCash(state, id, sale.bid) <= state.cash ? sale.bid : 0;
  if (sale.bid && !mineBid) news.push({ kind: 'finance', railroad: id, text: `Your bid for the ${short(state, id)} is thrown out, as you have not the cash to make it good.` });
  const winner: 'player' | 'rival' | 'committee' = mineBid && mineBid >= (rival?.bid ?? 0) ? 'player' : rival ? 'rival' : 'committee';
  const price = winner === 'player' ? mineBid : winner === 'rival' ? rival!.bid : sale.upset;
  // The result comes as a picture when you had a stake in it: a bid, bonds, the old stock, or the road you wrecked.
  const yours = !!sale.bid || h > 0 || oldShares > 0 || !!sale.forced;
  const pop = yours ? { pop: 'auction' as const } : {};

  cancelOldStock(state, id, news);
  baronsForeclosed(state, id, Math.min(price, B), B, winner === 'committee' ? lot(price * NEW_BOND_SHARE) : 0);
  paperForeclosed(state, id, Math.min(price, B), B, winner === 'committee' ? lot(price * NEW_BOND_SHARE) : 0, lot(price * NEW_BOND_SHARE));
  // The old bonds and director's notes are paid off out of the price, or exchanged for the new ones.
  c.issues = [];
  delete state.bondsHeld?.[id];
  const newBonds = lot(price * NEW_BOND_SHARE);
  c.bonds = newBonds;
  c.bondInterest = newBonds * 0.06;
  c.constructionBonds = 0;
  c.distress = false;
  c.redMonths = 0;
  c.milked = 0;
  c.challenge = false;
  c.canvassed = false;
  c.injunction = undefined;
  // Floating creditors stand behind the mortgage and get nothing.
  const equity = price - newBonds;
  const kept = Math.round(c.shares * PURCHASER_STOCK);
  c.price = Math.max(2, round8(equity / Math.max(1, kept)));
  c.treasury = Math.round((c.shares - kept) * c.price * 0.95);

  if (winner === 'player') {
    // Your bonds were counted before they were paid off: you put up only the rest.
    const paid = Math.round(price - h * Math.min(price, B));
    state.cash -= paid;
    (state.bondsHeld ??= {})[id] = { face: newBonds, cost: newBonds, of: newBonds };
    state.holdings[id] = kept;
    recordDeal(state, { side: 'buy', id, qty: kept, amount: equity });
    c.controller = PLAYER;
    c.directors = 9;
    state.notoriety = Math.min(100, state.notoriety + (sale.forced ? BUYBACK_NOTORIETY : 2) * darkNotorietyTrait(state));
    news.push({ pop: 'auction', kind: 'finance', railroad: id, text: `The ${rrName} is knocked down to you at the courthouse door for ${money(price)}${rival ? `, over ${rival.name}'s ${money(rival.bid)}` : ''}. ${h > 0 ? `Your bonds pay for ${money(price - paid)} of it and you put up ${money(paid)} in cash. ` : ''}The old stock is wiped out. The reorganized company owes ${money(newBonds)} on new first-mortgage bonds, all of them yours, and you hold ${kept.toLocaleString('en-US')} of its ${c.shares.toLocaleString('en-US')} shares.` });
    return;
  }
  const back = Math.round(h * Math.min(price, B));
  if (winner === 'rival') {
    state.cash += back;
    c.stakes = { [rival!.id]: kept };
    c.controller = rival!.id;
    news.push({ ...pop, kind: 'finance', railroad: id, text: `${rival!.name} buys the ${rrName} at the foreclosure sale for ${money(price)}${mineBid ? `, beating your ${money(mineBid)}` : ''}. The old stock is wiped out.${back > 0 ? ` Your bonds are paid off at their share of the price, ${money(back)} for what cost you ${money(heldCost)}.` : ''}` });
    return;
  }
  // No one bid over the upset price: the bondholders take the road for their bonds, new bonds and new stock pro rata.
  const myShares = Math.round(h * c.shares);
  if (h > 0) {
    (state.bondsHeld ??= {})[id] = { face: lot(h * newBonds), cost: heldCost * NEW_BOND_SHARE, of: newBonds };
    if (myShares > 0) {
      state.holdings[id] = myShares;
      recordDeal(state, { side: 'buy', id, qty: myShares, amount: heldCost * (1 - NEW_BOND_SHARE) });
    }
  }
  c.price = Math.max(2, round8(equity / c.shares));
  c.treasury = 0;
  c.controller = myShares > c.shares * 0.2 ? PLAYER : BOARD;
  news.push({ ...pop, kind: 'finance', railroad: id, text: `Nobody bids over the upset price for the ${rrName}, so the bondholders' committee takes it for their bonds. The old stock is wiped out, and the bondholders get ${money(newBonds)} in new bonds and all the new stock between them${myShares > 0 ? `, ${myShares.toLocaleString('en-US')} shares of it yours` : ''}. ${c.controller === PLAYER ? 'You take the chair.' : `${controllerName(scenario, c.controller).replace(/^./, (m) => m.toUpperCase())} takes the chair.`}` });
}

/**
 * The barons' bonds in a road sold under foreclosure: paid their share of the
 * price in cash, or, when the bondholders take the road, their share of the
 * new bonds. Mutates the state.
 */
function baronsForeclosed(state: RailGameState, id: string, paid: number, oldBonds: number, newBonds: number): void {
  for (const [who, held] of Object.entries(state.baronBonds ?? {})) {
    const h = held[id];
    if (!h) continue;
    const share = oldBonds > 0 ? Math.min(1, h.face / oldBonds) : 0;
    delete held[id];
    if (newBonds > 0) {
      const face = lot(share * newBonds);
      if (face > 0) held[id] = { face, cost: h.cost * NEW_BOND_SHARE, of: newBonds };
    } else {
      state.baronCash[who] = (state.baronCash[who] ?? 0) + Math.round(share * paid);
    }
  }
}

/** Coupons and sinking-fund drawings on the rival barons' bonds. Mutates the state. */
export function baronBondsMonth(state: RailGameState): void {
  for (const [who, held] of Object.entries(state.baronBonds ?? {})) {
    for (const [id, h] of Object.entries(held)) {
      const c = state.companies[id];
      if (!c || c.bonds <= 0) { delete held[id]; continue; }
      const of = h.of ?? c.bonds;
      if (c.bonds < of) {
        const k = Math.max(0, c.bonds) / Math.max(1, of);
        const called = Math.round(h.face * (1 - k));
        state.baronCash[who] = (state.baronCash[who] ?? 0) + called;
        h.cost *= k;
        h.face -= called;
      }
      h.of = c.bonds;
      if (h.face < 1) { delete held[id]; continue; }
      state.baronCash[who] = (state.baronCash[who] ?? 0) + (couponShare(state, id) * h.face * (c.bondInterest / c.bonds)) / 12;
    }
    if (!Object.keys(held).length) delete state.baronBonds![who];
  }
}

// ─── Each month ───────────────────────────────────────────────────

/** Coupons in, bonds called, skimming, and committees going to court. Mutates the state. */
export function wreckingMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  milkMonth(state, rng, news);
  baronBondsMonth(state);
  for (const [id, h] of Object.entries(state.bondsHeld ?? {})) {
    const c = state.companies[id];
    if (!c) { delete state.bondsHeld![id]; continue; }
    // Sinking funds and maturities retire bonds at par; yours go pro rata with the rest.
    const of = h.of ?? c.bonds;
    if (c.bonds < of) {
      const k = Math.max(0, c.bonds) / Math.max(1, of);
      const called = Math.round(h.face * (1 - k));
      state.cash += called;
      h.cost *= k;
      h.face -= called;
      if (called >= BOND_LOT) news.push({ kind: 'finance', railroad: id, text: `${money(called)} of your ${short(state, id)} bonds are drawn for the sinking fund and paid off at par.` });
    }
    h.of = c.bonds;
    if (h.face < 1) { delete state.bondsHeld![id]; continue; }
    if (c.bonds > 0) {
      const coupon = (couponShare(state, id) * h.face * (c.bondInterest / c.bonds)) / 12;
      state.cash += coupon;
      noteIncome(state, `bond:${id}`, coupon);
    }
    // A committee with a quarter of the bonds asks the court to sell a road in receivership.
    if (c.receivership > 0 && !c.sale && yourBondShare(state, id) >= COMMITTEE_SHARE) {
      c.sale = { upset: upsetPrice(state, id), friendly: friendlyCourt(state, id) };
      news.push({ pop: 'foreclosure', kind: 'finance', railroad: id, text: `As chairman of the ${short(state, id)} bondholders' committee you petition to foreclose. The court orders the road sold when the receivership ends, at an upset price of ${money(c.sale.upset)}.` });
    }
  }
}
