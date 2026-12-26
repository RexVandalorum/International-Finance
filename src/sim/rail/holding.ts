import { hash } from './executives';
import { BOARD_SEATS } from './board';
import { BOARD, PLAYER, publicShares } from './control';
import { coin } from './money';
import type { Network } from './network';
import { baronActive } from './rivals';
import type { Baron, HoldingRules } from './types';
import { putInReceiver, recordDeal, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// Holding companies. A company that builds nothing and runs no trains: it
// raises money in New York, buys the control of weak roads at a premium over
// the market, and holds them. The Pennsylvania's friends had one for the
// South, the Southern Railway Security Company, in 1871, and the Richmond
// Terminal followed it in the 1880s on borrowed money. In Japan the great
// families hold their banks and mines the same way, and after the panic of 1927
// the Yasuda and the power companies gather electric roads.
//
// On the map a holding company is a rival like any baron: it sits in the
// chair of its roads, votes its stock and defends it. It has no aims of its
// own, so it starts no rate wars and builds no lines. What it does is here:
// it bids for a road's controlling block, one road at a time, and it may be
// outbid. It takes your shares at its price. You may buy its own stock, and a
// partner names the roads it goes after and sells it his own. When money goes
// it stops, and in the end it sells what it has for what it can get.

/** A failed company leaves its roads this share of a year's expenses in cash. */
const TILL_LEFT = 0.1;

export type HoldingStatus = 'buying' | 'holding' | 'selling' | 'failed';

/** A bid out for a road: the insiders' block and the public's shares, at a premium. */
export interface HoldingBid {
  railroad: string;
  /** Over the market price, 0.25 for a quarter more. */
  premium: number;
  /** Months since year 0 when it was made. */
  since: number;
  /** Times it has been raised against you. */
  raises: number;
  /** For a road of yours: buying in the open market, against your will. */
  hostile?: boolean;
}

/** A block of a road's stock put up for sale, first come. */
export interface HoldingSale {
  railroad: string;
  /** Under the market price. */
  discount: number;
  /** Months since year 0 when it goes to someone else. */
  until: number;
}

export interface HoldingCo {
  status: HoldingStatus;
  /** Its own shares out, and what one sells for. */
  shares: number;
  price: number;
  /** Shares of it you hold, and what you gave for them. */
  mine: number;
  cost: number;
  /** Its collateral trust bonds, secured on the stocks it holds. */
  bonds: number;
  bid?: HoldingBid;
  sale?: HoldingSale;
  /** The road a partner has asked it to go after next. */
  next?: string;
  /** Roads it was outbid for or gave up, and when it may try again, in months since year 0. */
  rested: Record<string, number>;
  /** Wound up, and gone. */
  ended?: boolean;
}

/** What a share of the company is issued at. */
export const HOLDING_PAR = 100;
/** The share of a road's stock it means to have. */
export const CONTROL_SHARE = 0.4;
/** The coupon on its bonds, and what the bankers give for each dollar of them. */
export const TRUST_RATE = 0.06;
export const TRUST_PRICE = 0.95;
/** The premium it opens at, and the most it adds before it lets a road go. */
export const BID_PREMIUM = 0.2;
const BID_ROOM = 0.35;
/** Each raise over the last bid. */
export const RAISE = 0.05;
/** What it gives over the market for the chair of a road of yours when it has no bid out, and what it gives a partner for one. Loose shares it takes at the market. */
export const TENDER_PREMIUM = 0.1;
export const PARTNER_PREMIUM = 0.25;
/** The part of its stock that makes you a partner, and the most you can gather. */
export const PARTNER_SHARE = 0.1;
export const HOLDING_MAX = 0.4;
/** Selling your own road to a company you are a partner in is noticed. */
export const SELF_SALE_NOTORIETY = 6;
/** Odds a month that it opens a bid, and that it turns on a road of yours. */
const BID_CHANCE = 0.3;
const HOSTILE_CHANCE = 0.1;
/** What it buys of your road in a month, and how long it keeps at it. */
const HOSTILE_PACE = 0.03;
const HOSTILE_MONTHS = 18;
/** Months a block on sale waits for you. */
export const SALE_MONTHS = 2;
/** Months a road it lost is left alone. */
const REST_MONTHS = 36;
/** Roads shorter than this are not worth its trouble. */
const LEAST_MILES = 40;
/** Above this, the insiders are a state or a family, and do not sell. */
const CLOSED_BLOCK = 0.5;
/** Impact of your dealing in its stock, and the broker's charge. */
const STOCK_IMPACT = 0.6;
export const STOCK_COST = 0.0075;

const monthNo = (year: number, month: number) => year * 12 + month - 1;
const nowOf = (s: Pick<RailGameState, 'year' | 'month'>) => monthNo(s.year, s.month);
const after = (s: Pick<RailGameState, 'year' | 'month'>, at: readonly [number, number]) => nowOf(s) >= monthNo(at[0], at[1]);
const money = (n: number) => `${coin(Math.abs(n))}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const milesOf = (network: Network, id: string) => (network.railroads.get(id)?.segments ?? []).reduce((s, x) => s + x.miles, 0);

/** The holding companies of the scenario, with their rules. */
export function holdingFirms(state: RailGameState): (Baron & { firm: HoldingRules })[] {
  return worldOf(state).scenario.barons.filter((b): b is Baron & { firm: HoldingRules } => !!b.firm);
}

export const firmOf = (state: RailGameState, id: string) => holdingFirms(state).find((b) => b.id === id);
const leastOf = (state: RailGameState, id: string) => firmOf(state, id)?.firm.least ?? LEAST_MILES;
export const holdingOf = (state: Pick<RailGameState, 'holdingCos'>, id: string): HoldingCo | undefined => state.holdingCos?.[id];

/** The companies in business now. */
export function holdingsNow(state: RailGameState): { firm: Baron & { firm: HoldingRules }; co: HoldingCo }[] {
  return holdingFirms(state).flatMap((firm) => {
    const co = holdingOf(state, firm.id);
    return co && !co.ended ? [{ firm, co }] : [];
  });
}

/** The roads whose chair it has. */
export const holdingRoads = (state: RailGameState, id: string) => Object.keys(state.companies).filter((r) => state.companies[r]!.controller === id);

/** Its stocks at the market. */
export function holdingAssets(state: RailGameState, id: string): number {
  return Object.values(state.companies).reduce((s, c) => s + (c.stakes[id] ?? 0) * c.price, 0);
}

/** What it is worth to its shareholders. */
export function holdingWorth(state: RailGameState, id: string): number {
  return holdingAssets(state, id) + (state.baronCash[id] ?? 0) - (holdingOf(state, id)?.bonds ?? 0);
}

/** What it could still raise on bonds. */
export function trustRoom(state: RailGameState, id: string): number {
  const f = firmOf(state, id), co = holdingOf(state, id);
  if (!f?.firm.borrows || !co || co.status !== 'buying' || state.creditCrunch > 0) return 0;
  return Math.max(0, holdingAssets(state, id) * f.firm.borrows - co.bonds);
}

/** What it can lay out: money in hand, and what the bankers would give on its stocks. New purchases are pledged in their turn. */
export function holdingPurse(state: RailGameState, id: string): number {
  return Math.max(0, state.baronCash[id] ?? 0) + trustRoom(state, id) * TRUST_PRICE;
}

export const isPartner = (state: Pick<RailGameState, 'holdingCos'>, id: string): boolean => {
  const co = holdingOf(state, id);
  return !!co && !co.ended && co.mine >= co.shares * PARTNER_SHARE;
};

/** Shares it wants of a road beyond those it has. */
function wants(state: RailGameState, id: string, railroad: string): number {
  const c = state.companies[railroad]!;
  return Math.max(0, Math.round(c.shares * CONTROL_SHARE) - (c.stakes[id] ?? 0));
}

/** What the company's bid gives for one share. */
export const bidPrice = (c: Pick<CompanyState, 'price'>, premium: number) => Math.round(c.price * (1 + premium) * 8) / 8;

/** The insiders' block of a road it bids for: what you must buy to keep the road from it. */
export const boardBlock = (c: CompanyState) => c.stakes[BOARD] ?? 0;

function touchesSystem(state: RailGameState, id: string, railroad: string): boolean {
  const { network } = worldOf(state);
  const reach = new Set(holdingRoads(state, id).flatMap((r) => (network.railroads.get(r)?.segments ?? []).flatMap((s) => [s.from, s.to])));
  return (network.railroads.get(railroad)?.segments ?? []).some((s) => reach.has(s.from) || reach.has(s.to));
}

/** Why it would not bid for a road, or null if it would. */
export function bidBar(state: RailGameState, id: string, railroad: string): string | null {
  const c = state.companies[railroad];
  const co = holdingOf(state, id);
  if (!c || !co || co.status !== 'buying') return 'It is buying nothing now.';
  if (c.controller === id) return 'It has this road.';
  if (c.controller !== BOARD) return 'A baron holds this road.';
  if (c.receivership > 0 || c.sale || c.lease) return 'The courts or a lessee have this road.';
  if (milesOf(worldOf(state).network, railroad) < leastOf(state, id)) return 'The road is too short to trouble with.';
  if (boardBlock(c) > c.shares * CLOSED_BLOCK) return 'Its insiders hold more than half, and will not sell.';
  if ((state.holdings[railroad] ?? 0) > c.shares * 0.3) return 'You hold too much of it.';
  if ((co.rested[railroad] ?? 0) > nowOf(state)) return 'It has just let this road go.';
  if (wants(state, id, railroad) * bidPrice(c, BID_PREMIUM) > holdingPurse(state, id)) return 'It has not the money.';
  return null;
}

/** The road it would go after next: a date of history first, then a partner's word, then its own list, then any weak road that meets its system. */
function nextTarget(state: RailGameState, f: Baron & { firm: HoldingRules }): string | null {
  const co = holdingOf(state, f.id)!;
  const open = (r: string) => bidBar(state, f.id, r) === null;
  const dated = f.firm.dated?.find((d) => after(state, d.at) && nowOf(state) < monthNo(...d.at) + 24 && open(d.railroad));
  if (dated) return dated.railroad;
  if (hash(`${state.seed}|holding|${f.id}|${state.year}|${state.month}`) >= BID_CHANCE) return null;
  if (co.next && open(co.next)) return co.next;
  const waiting = new Set(f.firm.dated?.filter((d) => !after(state, d.at)).map((d) => d.railroad));
  let best: { id: string; score: number } | null = null;
  for (const [id, c] of Object.entries(state.companies)) {
    if (waiting.has(id) || !open(id)) continue;
    const listed = f.firm.targets.indexOf(id);
    const near = touchesSystem(state, f.id, id);
    if (listed < 0 && !near) continue;
    const weak = c.price < 70 ? 0.6 : 0;
    const score = (listed >= 0 ? 2 - listed * 0.12 : 0) + weak + (near ? 0.3 : 0) + 0.3 * hash(`${state.seed}|pick|${f.id}|${id}|${state.year}`);
    if (!best || score > best.score) best = { id, score };
  }
  return best && best.score >= 0.7 ? best.id : null;
}

/** Raise the money for a purchase on bonds, as far as the bankers will go. Mutates the state. */
function borrowFor(state: RailGameState, id: string, need: number): void {
  const co = holdingOf(state, id)!;
  const short = need - (state.baronCash[id] ?? 0);
  if (short <= 0) return;
  const face = Math.min(trustRoom(state, id), Math.ceil(short / TRUST_PRICE));
  if (face <= 0) return;
  co.bonds += face;
  state.baronCash[id] = (state.baronCash[id] ?? 0) + face * TRUST_PRICE;
}

/** The chair passes to a new holder, or to you. Mutates the state. */
function passChair(state: RailGameState, railroad: string, to: string): void {
  const c = state.companies[railroad]!;
  const wasYours = c.controller === PLAYER;
  c.controller = to;
  c.challenge = false;
  c.canvassed = false;
  if (to === PLAYER || !wasYours) return;
  if (c.directors) c.directors = Math.min(4, Math.max(1, Math.round((BOARD_SEATS * (state.holdings[railroad] ?? 0)) / c.shares)));
  c.payout = 0.75;
  c.maintenance = 'normal';
}

/** The company takes shares off the board and the public at its price. How many it had the money for. Mutates the state. */
function gather(state: RailGameState, id: string, railroad: string, want: number, price: number): number {
  const c = state.companies[railroad]!;
  borrowFor(state, id, want * price);
  const block = Math.min(boardBlock(c), want);
  const n = Math.max(0, Math.floor(Math.min(want, block + publicShares(state, railroad) * 0.6, (state.baronCash[id] ?? 0) / price)));
  if (n <= 0) return 0;
  const fromBoard = Math.min(block, n);
  if (fromBoard) c.stakes[BOARD] = boardBlock(c) - fromBoard;
  if (c.stakes[BOARD] === 0) delete c.stakes[BOARD];
  c.stakes[id] = (c.stakes[id] ?? 0) + n;
  state.baronCash[id] = (state.baronCash[id] ?? 0) - n * price;
  return n;
}

/** The most it will add to the market price for a road. Not shown. */
function bidLimit(state: RailGameState, id: string, railroad: string): number {
  return BID_PREMIUM + BID_ROOM * hash(`${state.seed}|limit|${id}|${railroad}|${holdingOf(state, id)?.bid?.since ?? 0}`);
}

/** A bid runs its month: the block and the public's shares are taken up, and the chair with them. */
function settleBid(state: RailGameState, f: Baron, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  const bid = co.bid!;
  const c = state.companies[bid.railroad];
  if (!c || c.controller !== BOARD || c.receivership > 0 || c.sale || co.status !== 'buying') {
    delete co.bid;
    return;
  }
  if (nowOf(state) - bid.since < 1) return;
  delete co.bid;
  const short = shortOf(state, bid.railroad);
  const price = bidPrice(c, bid.premium);
  const n = gather(state, f.id, bid.railroad, wants(state, f.id, bid.railroad), price);
  const held = c.stakes[f.id] ?? 0;
  const yours = state.holdings[bid.railroad] ?? 0;
  if (held < c.shares * 0.25 || held <= yours) {
    co.rested[bid.railroad] = nowOf(state) + REST_MONTHS;
    news.push({ kind: 'rivals', railroad: bid.railroad, text: `${f.name} gets only ${pct(held / c.shares)} of the ${short}, and its board keeps the chair.` });
    return;
  }
  if (co.next === bid.railroad) delete co.next;
  passChair(state, bid.railroad, f.id);
  c.price = Math.round(c.price * (1 + bid.premium / 3) * 8) / 8;
  news.push({ kind: 'rivals', railroad: bid.railroad, text: `${f.name} takes ${n.toLocaleString('en-US')} shares of the ${short} at ${money(price)}, the board's block among them, and names its president.` });
}

/** It buys into a road of yours in the open market. */
function pressBid(state: RailGameState, f: Baron, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  const bid = co.bid!;
  const c = state.companies[bid.railroad];
  const quit = (why?: string) => {
    delete co.bid;
    if (c) co.rested[bid.railroad] = nowOf(state) + REST_MONTHS;
    if (why) news.push({ kind: 'control', railroad: bid.railroad, text: why });
  };
  if (!c || c.controller !== PLAYER || c.receivership > 0) return quit();
  const short = shortOf(state, bid.railroad);
  if (co.status !== 'buying') return quit(`${f.name} stops buying your ${short}.`);
  if (isPartner(state, f.id)) return quit(`${f.name} leaves your ${short} alone, now that you are a partner.`);
  if ((state.holdings[bid.railroad] ?? 0) > c.shares / 2) return quit(`${f.name} gives up on your ${short}. You hold the majority.`);
  if (nowOf(state) - bid.since > HOSTILE_MONTHS) return quit(`${f.name} tires of the ${short} and stops buying.`);
  if (c.injunction && c.injunction.months > 0 && c.injunction.against === f.id) return;
  const before = (c.stakes[f.id] ?? 0) / c.shares;
  const want = Math.min(Math.round(c.shares * HOSTILE_PACE), Math.round(publicShares(state, bid.railroad) * 0.3));
  const n = gather(state, f.id, bid.railroad, want + (before === 0 ? boardBlock(c) : 0), bidPrice(c, bid.premium));
  if (n <= 0) return quit(`${f.name} can find no more ${short} shares and stops buying.`);
  const share = (c.stakes[f.id] ?? 0) / c.shares;
  if (share > 0.5) {
    delete co.bid;
    passChair(state, bid.railroad, f.id);
    news.push({ pop: 'lost', kind: 'control', railroad: bid.railroad, text: `${f.name} has a majority of your ${short}, calls a special meeting and takes the chair.` });
  } else if (Math.floor(share * 10) > Math.floor(before * 10)) {
    news.push({ kind: 'control', railroad: bid.railroad, text: `${f.name} now holds ${pct(share)} of your ${short}, and means to vote it against you at the annual meeting.` });
  }
}

/** Open a bid, if it has the money and sees a road it wants. */
function openBid(state: RailGameState, f: Baron & { firm: HoldingRules }, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  const now = nowOf(state);
  const target = nextTarget(state, f);
  if (target) {
    const c = state.companies[target]!;
    co.bid = { railroad: target, premium: BID_PREMIUM, since: now, raises: 0 };
    news.push({ kind: 'rivals', railroad: target, text: `${f.name} bids ${money(bidPrice(c, BID_PREMIUM))} a share for control of the ${shortOf(state, target)}, ${pct(BID_PREMIUM)} over the market. Its board will sell to the highest bidder before the month is out.` });
    return;
  }
  if (isPartner(state, f.id) || hash(`${state.seed}|hostile|${f.id}|${state.year}|${state.month}`) >= HOSTILE_CHANCE) return;
  // Your roads tempt it where you hold little of them.
  const yours = Object.keys(state.companies).filter((id) => {
    const c = state.companies[id]!;
    return c.controller === PLAYER && c.receivership === 0 && !c.lease && (co.rested[id] ?? 0) <= now && (state.holdings[id] ?? 0) < c.shares * 0.4
      && milesOf(worldOf(state).network, id) >= leastOf(state, f.id) && (f.firm.targets.includes(id) || touchesSystem(state, f.id, id))
      && wants(state, f.id, id) * bidPrice(c, TENDER_PREMIUM) <= holdingPurse(state, f.id);
  }).sort((a, b) => (state.holdings[a] ?? 0) / state.companies[a]!.shares - (state.holdings[b] ?? 0) / state.companies[b]!.shares)[0];
  if (!yours) return;
  co.bid = { railroad: yours, premium: TENDER_PREMIUM, since: now, raises: 0, hostile: true };
  news.push({ kind: 'control', railroad: yours, text: `${f.name} begins buying your ${shortOf(state, yours)} in the market, at ${pct(TENDER_PREMIUM)} over the price. It will take your shares too, at that price, and it lets its own partners' roads alone.` });
}

/** The block on sale goes to whoever waits behind you: the banker who takes such roads, or the public and a new board. */
function letGo(state: RailGameState, f: Baron & { firm: HoldingRules }, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  const sale = co.sale!;
  const c = state.companies[sale.railroad];
  if (!c || !(c.stakes[f.id]! > 0)) {
    delete co.sale;
    return;
  }
  if (nowOf(state) < sale.until) return;
  const { scenario } = worldOf(state);
  const n = c.stakes[f.id]!;
  const price = bidPrice(c, -sale.discount);
  const heir = f.firm.heir ? scenario.barons.find((b) => b.id === f.firm.heir) : undefined;
  const buys = heir && baronActive(state, heir) && (state.baronCash[heir.id] ?? 0) >= n * price ? heir : null;
  // A company in ruins with a banker coming keeps its stock for him.
  if (heir && !buys && !baronActive(state, heir) && heir.arrives && state.year <= heir.arrives) return;
  delete co.sale;
  delete c.stakes[f.id];
  state.baronCash[f.id] = (state.baronCash[f.id] ?? 0) + n * price;
  if (buys) {
    state.baronCash[buys.id] = (state.baronCash[buys.id] ?? 0) - n * price;
    c.stakes[buys.id] = (c.stakes[buys.id] ?? 0) + n;
  } else c.stakes[BOARD] = boardBlock(c) + Math.round(n * 0.4);
  if (c.controller === f.id) passChair(state, sale.railroad, buys ? buys.id : BOARD);
  news.push({ kind: 'rivals', railroad: sale.railroad, text: buys
    ? `${buys.name} takes ${lower(f.name)}'s ${shortOf(state, sale.railroad)} shares at ${money(price)}, and the road with them.`
    : `${f.name} sells its ${shortOf(state, sale.railroad)} shares at ${money(price)} to a syndicate of the road's old friends, who put in a board of their own.` });
}

/** The last of it: the debts are paid, and what is left goes to the shareholders. */
function windUp(state: RailGameState, f: Baron, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  const left = Math.max(0, (state.baronCash[f.id] ?? 0) - co.bonds);
  const each = left / co.shares;
  const yours = Math.round(co.mine * each);
  state.cash += yours;
  state.baronCash[f.id] = 0;
  Object.assign(co, { ended: true, mine: 0, cost: 0, bonds: 0, price: 0 });
  delete co.bid;
  delete co.sale;
  news.push({ kind: 'rivals', text: `${f.name} is wound up. ${each >= 1 ? `Its shareholders get ${money(each)} a share` : 'Its shareholders get nothing'}${yours > 0 ? `, ${money(yours)} of it yours` : ''}.` });
}

/** Its share price goes toward what it is worth, with a premium while the public thinks it is going up. */
function quote(state: RailGameState, id: string): void {
  const co = holdingOf(state, id)!;
  const tone = { buying: 1.1, holding: 0.9, selling: 0.8, failed: 0.25 }[co.status];
  const fair = Math.max(0.25, (holdingWorth(state, id) / co.shares) * tone);
  co.price = Math.max(0.25, Math.round((co.price + (fair - co.price) * (co.status === 'failed' ? 0.6 : 0.35)) * 8) / 8);
}

/** After June and December it hands on part of what its roads paid it. */
function payHolders(state: RailGameState, f: Baron & { firm: HoldingRules }, news: RailNews[]): void {
  const co = holdingOf(state, f.id)!;
  if ((state.month !== 6 && state.month !== 12) || co.status === 'failed') return;
  const half = state.month === 6 ? 1 : 2;
  const got = Object.values(state.companies).reduce((s, c) => {
    const a = c.accounts.at(-1);
    return s + (a && a.year === state.year && a.half === half ? a.dividend * (c.stakes[f.id] ?? 0) : 0);
  }, 0);
  // A company in a hurry to please pays more than its roads paid it, and borrows the difference.
  let extra = 0;
  if (f.firm.milks && co.status === 'buying' && after(state, f.firm.milks.at)) {
    extra = Math.min(trustRoom(state, f.id), holdingAssets(state, f.id) * f.firm.milks.share) * TRUST_PRICE;
    borrowFor(state, f.id, (state.baronCash[f.id] ?? 0) + extra);
  }
  const each = Math.floor((Math.min(Math.max(0, got * 0.7 - (co.bonds * TRUST_RATE) / 2) + extra, state.baronCash[f.id] ?? 0) / co.shares) * 4) / 4;
  if (each <= 0) return;
  state.baronCash[f.id] = (state.baronCash[f.id] ?? 0) - each * co.shares;
  if (co.mine <= 0) return;
  state.cash += co.mine * each;
  news.push({ kind: 'dividend', text: `${f.name} pays ${coin(each, 2)} a share for the half-year, ${money(co.mine * each)} of it to you.` });
}

/** A month of the holding companies. Mutates the state. */
export function holdingsMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  for (const f of holdingFirms(state)) {
    const old = holdingOf(state, f.id);
    if (old?.ended || (!old && !baronActive(state, f))) continue;
    const rules = f.firm;
    let co = old;
    const was = co?.status;
    // Calls on the subscribers bring in the money it buys with.
    for (const call of rules.calls) {
      if (call.at[0] !== state.year || call.at[1] !== state.month) continue;
      if (co && co.status !== 'buying') continue;
      if (!co) co = (state.holdingCos ??= {})[f.id] = { status: 'buying', shares: 0, price: HOLDING_PAR, mine: 0, cost: 0, bonds: 0, rested: {} };
      co.shares += Math.round(call.amount / Math.max(20, co.price));
      state.baronCash[f.id] = (state.baronCash[f.id] ?? 0) + call.amount;
      if (call.text) news.push({ kind: 'rivals', text: call.text });
    }
    if (!co) continue;

    if (co.bonds > 0 && co.status !== 'failed') state.baronCash[f.id] = (state.baronCash[f.id] ?? 0) - (co.bonds * TRUST_RATE) / 12;
    // Interest its roads' dividends do not cover is met with more borrowing, while anyone will lend.
    if ((state.baronCash[f.id] ?? 0) < 0) borrowFor(state, f.id, 0);
    payHolders(state, f, news);

    const broke = (state.baronCash[f.id] ?? 0) < 0;
    if (co.status !== 'failed' && rules.fails && ((broke && co.bonds > 0) || (after(state, rules.fails.at) && co.bonds > holdingAssets(state, f.id) * 0.3))) {
      co.status = 'failed';
      state.baronCash[f.id] = Math.max(0, state.baronCash[f.id] ?? 0);
      delete co.bid;
      for (const id of holdingRoads(state, f.id)) state.companies[id]!.price = Math.max(1, Math.round(state.companies[id]!.price * 0.85 * 8) / 8);
      news.push({ kind: 'rivals', text: rules.fails.text });
      if (rules.fails.receivers) for (const id of holdingRoads(state, f.id)) {
        const c = state.companies[id]!;
        if (c.receivership > 0 || c.lease) continue;
        // It had borrowed what was in their tills, and that is gone with it.
        c.treasury = Math.min(c.treasury, Math.round((trailing(c.results).expenses * TILL_LEFT) / 1000) * 1000);
        putInReceiver(state, id, news);
      }
    } else if (co.status === 'buying' && (after(state, rules.until) || (state.creditCrunch > 0 && rules.stopsInPanic))) {
      co.status = 'holding';
      if (co.bid) delete co.bid;
      news.push({ kind: 'rivals', text: rules.stopText });
    }
    if (co.status === 'holding' && rules.sells && after(state, rules.sells.at)) {
      co.status = 'selling';
      news.push({ kind: 'rivals', text: rules.sells.text });
    }

    if (co.bid) (co.bid.hostile ? pressBid : settleBid)(state, f, news);
    else if (co.status === 'buying') openBid(state, f, news);

    if (co.status === 'selling' || co.status === 'failed') {
      if (co.sale) letGo(state, f, news);
      // The first block goes up the month after the news that they are for sale.
      if (!co.sale && co.status === was) {
        const id = Object.keys(state.companies).filter((r) => (state.companies[r]!.stakes[f.id] ?? 0) > 0 && !state.companies[r]!.sale)
          .sort((a, b) => state.companies[a]!.price * state.companies[a]!.stakes[f.id]! - state.companies[b]!.price * state.companies[b]!.stakes[f.id]!)[0];
        if (id) {
          const c = state.companies[id]!;
          co.sale = { railroad: id, discount: rules.discount, until: nowOf(state) + SALE_MONTHS };
          news.push({ kind: 'rivals', railroad: id, text: `${f.name} offers its ${c.stakes[f.id]!.toLocaleString('en-US')} shares of the ${shortOf(state, id)} at ${money(bidPrice(c, -rules.discount))}, ${pct(rules.discount)} under the market, to whoever comes first.` });
        } else windUp(state, f, news);
      }
    }
    if (!co.ended) quote(state, f.id);
  }
}

// What you can do about it.

/** What one of your shares fetches from it, and how many it can pay for; or why it will not deal. */
export function tenderFor(state: RailGameState, id: string, railroad: string): { price: number; shares: number; chair: boolean } | string {
  const f = firmOf(state, id), co = holdingOf(state, id), c = state.companies[railroad];
  if (!f || !co || co.ended || !c || state.finished) return 'It is not in business.';
  if (co.status !== 'buying') return 'It is buying nothing now.';
  const held = state.holdings[railroad] ?? 0;
  if (held <= 0) return 'You have no shares of this road.';
  if (c.receivership > 0 || c.sale || c.lease) return 'The courts or a lessee have this road.';
  const bid = co.bid?.railroad === railroad ? co.bid : undefined;
  const partner = isPartner(state, id);
  const keen = !!bid || c.controller === id || partner || f.firm.targets.includes(railroad) || touchesSystem(state, id, railroad);
  if (!keen) return 'It does not want this road.';
  const premium = Math.max(bid?.premium ?? 0, c.controller !== PLAYER ? 0 : partner ? PARTNER_PREMIUM : TENDER_PREMIUM);
  // Your own buying this month does not raise what it pays.
  const price = bidPrice({ price: Math.min(c.price, c.priceHistory.at(-1) ?? c.price) }, premium);
  // It pays for control. Once it has that, it takes no more than would make a majority sure.
  const room = Math.max(0, Math.ceil(c.shares * 0.55) - (c.stakes[id] ?? 0));
  const n = Math.min(held, room, Math.floor(holdingPurse(state, id) / price));
  if (n <= 0) return room <= 0 ? 'It has all of this road it needs.' : 'It has not the money.';
  const chair = c.controller === PLAYER && (c.stakes[id] ?? 0) + n > held - n;
  return { price, shares: n, chair };
}

/** Sell it your shares. The caller checks tenderFor first. Mutates the state. */
export function tenderShares(state: RailGameState, id: string, railroad: string, news: RailNews[]): void {
  const t = tenderFor(state, id, railroad);
  if (typeof t === 'string') return;
  const f = firmOf(state, id)!, co = holdingOf(state, id)!, c = state.companies[railroad]!;
  const short = shortOf(state, railroad);
  const sum = Math.round(t.shares * t.price);
  const partner = isPartner(state, id);
  borrowFor(state, id, sum);
  const left = state.holdings[railroad]! - t.shares;
  if (left > 0) state.holdings[railroad] = left;
  else delete state.holdings[railroad];
  recordDeal(state, { side: 'sell', id: railroad, qty: t.shares, amount: sum });
  state.cash += sum;
  state.baronCash[id] = (state.baronCash[id] ?? 0) - sum;
  c.stakes[id] = (c.stakes[id] ?? 0) + t.shares;
  let text = `You sell ${t.shares.toLocaleString('en-US')} shares of the ${short} to ${lower(f.name)} at ${money(t.price)}, ${money(sum)} in all.`;
  if (t.chair) {
    passChair(state, railroad, id);
    if (co.bid?.railroad === railroad) delete co.bid;
    text += ' Your men resign, and it names a president of its own.';
    if (partner) {
      state.notoriety = Math.min(100, state.notoriety + SELF_SALE_NOTORIETY);
      text += ' Its other shareholders ask who set the price.';
    }
  }
  news.push({ kind: 'control', railroad, text });
}

/** A firm's name inside a sentence. */
export const lower = (name: string) => name.replace(/^The /, 'the ');

/** What it takes to outbid it for a road's insiders, or why you cannot. */
export function outbidFor(state: RailGameState, id: string): { railroad: string; price: number; shares: number; cost: number; why: string | null } | null {
  const co = holdingOf(state, id);
  const bid = co?.bid;
  const c = bid && state.companies[bid.railroad];
  if (!bid || !c || bid.hostile || c.controller !== BOARD) return null;
  const shares = boardBlock(c);
  if (shares <= 0) return null;
  const price = bidPrice(c, bid.premium + RAISE);
  const cost = Math.round(shares * price);
  return { railroad: bid.railroad, price, shares, cost, why: state.finished ? 'The game is over.' : state.cash < cost ? `Takes ${money(cost)} in ready money.` : state.railShorts?.[bid.railroad] ? 'You are short of this stock. Cover first.' : null };
}

/** Bid over it for the insiders' block. It raises you while it can and will; if it does not, the block is yours, and the chair. Mutates the state. */
export function outbid(state: RailGameState, id: string, news: RailNews[]): void {
  const o = outbidFor(state, id);
  if (!o || o.why) return;
  const f = firmOf(state, id)!, co = holdingOf(state, id)!, bid = co.bid!, c = state.companies[o.railroad]!;
  const short = shortOf(state, o.railroad);
  const over = bid.premium + RAISE * 2;
  if (over <= bidLimit(state, id, o.railroad) && wants(state, id, o.railroad) * bidPrice(c, over) <= holdingPurse(state, id)) {
    bid.premium = over;
    bid.raises += 1;
    news.push({ kind: 'control', railroad: o.railroad, text: `You offer ${money(o.price)} for the ${short} board's block. ${f.name} goes to ${money(bidPrice(c, over))}.` });
    return;
  }
  delete co.bid;
  co.rested[o.railroad] = nowOf(state) + REST_MONTHS;
  state.cash -= o.cost;
  delete c.stakes[BOARD];
  state.holdings[o.railroad] = (state.holdings[o.railroad] ?? 0) + o.shares;
  recordDeal(state, { side: 'buy', id: o.railroad, qty: o.shares, amount: o.cost });
  passChair(state, o.railroad, PLAYER);
  news.push({ pop: 'won', kind: 'control', railroad: o.railroad, text: `${f.name} will go no higher. The ${short}'s directors sell you their ${o.shares.toLocaleString('en-US')} shares at ${money(o.price)}, and hand you the chair.` });
}

/** The block it has put up for sale, or why you cannot take it. */
export function saleOf(state: RailGameState, id: string): { railroad: string; price: number; shares: number; cost: number; months: number; chair: boolean; why: string | null } | null {
  const sale = holdingOf(state, id)?.sale;
  const c = sale && state.companies[sale.railroad];
  if (!sale || !c) return null;
  const shares = c.stakes[id] ?? 0;
  if (shares <= 0) return null;
  const price = bidPrice(c, -sale.discount);
  const cost = Math.round(shares * price);
  return {
    railroad: sale.railroad, price, shares, cost, months: Math.max(1, sale.until - nowOf(state)), chair: c.controller === id && c.receivership === 0,
    why: state.finished ? 'The game is over.' : state.cash < cost ? `Takes ${money(cost)} in ready money.` : state.railShorts?.[sale.railroad] ? 'You are short of this stock. Cover first.' : null,
  };
}

/** Take the block on sale, and the road with it. Mutates the state. */
export function takeBlock(state: RailGameState, id: string, news: RailNews[]): void {
  const s = saleOf(state, id);
  if (!s || s.why) return;
  const f = firmOf(state, id)!, co = holdingOf(state, id)!, c = state.companies[s.railroad]!;
  delete co.sale;
  delete c.stakes[id];
  state.cash -= s.cost;
  state.baronCash[id] = (state.baronCash[id] ?? 0) + s.cost;
  state.holdings[s.railroad] = (state.holdings[s.railroad] ?? 0) + s.shares;
  recordDeal(state, { side: 'buy', id: s.railroad, qty: s.shares, amount: s.cost });
  if (s.chair) passChair(state, s.railroad, PLAYER);
  news.push({ ...(s.chair ? { pop: 'won' as const } : {}), kind: 'control', railroad: s.railroad, text: `You take ${lower(f.name)}'s ${s.shares.toLocaleString('en-US')} shares of the ${shortOf(state, s.railroad)} at ${money(s.price)}${s.chair ? ', and the chair with them' : ''}.` });
}

/** What dealing in its own stock costs you, or brings: shares below zero sell. Your own buying moves the price along one curve, both ways. */
export function stockDeal(state: RailGameState, id: string, shares: number): { amount: number; price: number } | string {
  const co = holdingOf(state, id);
  if (!co || co.ended || state.finished) return 'It is not in business.';
  if (!Number.isSafeInteger(shares) || shares === 0) return 'Name a number of shares.';
  if (shares > 0 && co.status === 'failed') return 'Its stock is off the board.';
  if (shares < 0 && -shares > co.mine) return 'You have not so many.';
  if (co.mine + shares > co.shares * HOLDING_MAX) return `Its friends keep the rest. ${pct(HOLDING_MAX)} is the most you can gather.`;
  const k = STOCK_IMPACT / co.shares;
  const end = co.price * Math.exp(k * shares);
  const gross = Math.abs((end - co.price) / k);
  const amount = Math.round(shares > 0 ? gross * (1 + STOCK_COST) : gross * (1 - STOCK_COST));
  if (shares > 0 && amount > state.cash) return `Takes ${money(amount)}.`;
  return { amount, price: end };
}

/** Buy or sell its stock. Mutates the state. */
export function tradeStock(state: RailGameState, id: string, shares: number, news: RailNews[]): void {
  const d = stockDeal(state, id, shares);
  if (typeof d === 'string') return;
  const co = holdingOf(state, id)!;
  const was = isPartner(state, id);
  if (shares > 0) co.cost += d.amount;
  else co.cost *= 1 + shares / co.mine;
  state.cash += shares > 0 ? -d.amount : d.amount;
  co.mine += shares;
  // Kept exact, so that selling back what you bought walks the price back to where it was.
  co.price = d.price;
  const is = isPartner(state, id);
  if (is !== was) news.push({ kind: 'control', text: is ? `With ${pct(co.mine / co.shares)} of its stock, you are a partner in ${lower(firmOf(state, id)!.name)}. It leaves your roads alone, and will hear which road you want bought next.` : `You are no longer a partner in ${lower(firmOf(state, id)!.name)}.` });
}

/** Why a partner's word would not send it after a road, or null. */
export function steerProblem(state: RailGameState, id: string, railroad: string): string | null {
  if (!isPartner(state, id)) return `Only a partner, with ${pct(PARTNER_SHARE)} of its stock, is heard.`;
  return bidBar(state, id, railroad);
}

/** Your holding-company stock at the market. */
export function holdingStockWorth(state: Pick<RailGameState, 'holdingCos'>): number {
  return Object.values(state.holdingCos ?? {}).reduce((s, co) => s + co.mine * co.price, 0);
}

/** Who runs it now. */
export function sponsorOf(state: RailGameState, id: string): Baron | undefined {
  const { scenario } = worldOf(state);
  return firmOf(state, id)?.firm.sponsors.map((s) => scenario.barons.find((b) => b.id === s)).find((b) => b && baronActive(state, b));
}
