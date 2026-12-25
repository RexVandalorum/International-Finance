import { asTheirs, ownersFor, rivalWorksOf } from './capitalists';
import { asksOf, mayGrab, payBaron, purseOf } from './baronInterests';
import { ABSENTEE_PENALTY, ABSENTEE_STAKE, CANVASS_COST_PER_SHARE, CANVASS_SWING, MANAGEMENT_LOYALTY, MIN_STAKE_TO_STAND, POOR_RESULTS_PENALTY, PUBLIC_TURNOUT } from './control';
import { loyaltyPenalty } from './darkArts';
import { hash } from './executives';
import { firmAffords, firmAt, firmDividends, firmEarnings, firmEntries, firmFloat, firmName, firmWorth, isLine, noteCost, printFirm, stockOf, type Firm, type FirmEntry } from './firmMarket';
import { type Works } from './industry';
import { coin } from './money';
import { priced } from './prices';
import { buyCost, recordDeal, sellProceeds, worldOf, type RailGameState, type RailNews } from './railGame';
import { logLine } from './shipping';
import { loyaltyTrait } from './traits';
import { baronActive } from './rivals';
import type { Baron } from './types';
import { blockMen, companiesOf, forMen, logCompany, newOwner, otherCosOf } from './worksCompany';

// Who runs an industrial company. Once a year its shareholders meet, and
// whoever carries the votes takes the chair, as at a railroad. The public
// votes some of its shares, mostly for the men in charge while the company
// earns and pays. Hold more than half yourself and nobody can put you out.
// Hold less, and sooner or later a syndicate sees its chance, buys on the
// Exchange and stands against you. You can do the same to other men's
// companies, or pay the owners over the market for the block they run it by.

/** Printing and lawyers for a slate of directors of an industrial company, in the money of 1865. */
export const FIRM_STAND_COST = 2_000;
/** What the men who run a company ask for their block, over the market, and what raiders ask to go away. */
export const BLOCK_PREMIUM = 1.3;
export const RAIDER_PREMIUM = 1.2;
/** A year clearing less than this on what was paid in is a poor one. */
const POOR_RETURN = 0.02;
/** The most of a company a syndicate buys, what it buys in a month, and the most of the public's shares it can find in one. */
const SIEGE_MOST = 0.45;
const SIEGE_PACE = 0.04;
const SIEGE_FLOAT = 0.25;
/** Months a syndicate keeps at it before it gives up and sells. */
const SIEGE_MONTHS = 24;
/** What it sells in a month, of the company's shares, when it gives up. */
const RETREAT = 0.05;
/** How often it is a baron who comes for a firm of yours, where one has the taste and the room for it. */
const RAIDER_ODDS = 0.6;
/** The part of the money he would put into one venture that he spends on it in a month. */
const RAID_MONTH = 0.25;

export type FirmMove = 'stand' | 'withdraw' | 'canvass' | 'take' | 'block';

/** The month a firm's shareholders meet. */
export const firmMeeting = (f: Pick<Firm, 'id'>): number => ((f.id * 5) % 12) + 1;

/** Earning next to nothing on what was paid in, or a year without a dividend. */
export function firmPoor(f: Firm): boolean {
  if (firmEarnings(f) < f.capital * POOR_RETURN) return true;
  return f.books.length >= 12 && firmDividends(f) <= 0;
}

export interface FirmVotes {
  yours: number;
  theirs: number;
  /** The share of the public's votes that go to the men in charge. */
  loyalty: number;
  publicVotes: number;
  /** Whether you would hold the chair after a meeting today. */
  chair: boolean;
  /** Why the public is cooling on the men in charge. */
  reasons: string[];
}

/** How a meeting of a firm's shareholders held today would go. */
export function firmVotes(state: RailGameState, e: Pick<FirmEntry, 'f' | 'yours'>, block = e.f.block ?? 0): FirmVotes {
  const { f, yours } = e;
  const mine = f.mine ?? 0;
  const float = Math.max(0, (f.shares ?? 0) - mine - block);
  const publicVotes = float * PUBLIC_TURNOUT;
  const reasons: string[] = [];
  let loyalty = MANAGEMENT_LOYALTY;
  if (firmPoor(f)) {
    loyalty -= POOR_RESULTS_PENALTY;
    reasons.push(firmEarnings(f) < f.capital * POOR_RETURN ? 'it earns next to nothing' : 'it has paid no dividend in a year');
  }
  if (yours) {
    const absent = ABSENTEE_PENALTY * Math.max(0, 1 - mine / Math.max(1, f.shares ?? 1) / ABSENTEE_STAKE);
    if (absent > 0.01) reasons.push('you hold little of its stock');
    if (loyaltyPenalty(state) > 0) reasons.push('your name');
    loyalty += loyaltyTrait(state) - loyaltyPenalty(state) - absent + (f.canvassed ? CANVASS_SWING : 0);
  } else loyalty += loyaltyPenalty(state) - (f.stand ? loyaltyTrait(state) : 0) - (f.canvassed ? CANVASS_SWING : 0);
  loyalty = Math.max(0.05, Math.min(0.95, loyalty));
  const inCharge = publicVotes * loyalty;
  const against = publicVotes - inCharge;
  const votes = yours ? { yours: mine + inCharge, theirs: block + against } : { yours: mine + (f.stand ? against : 0), theirs: block + inCharge };
  return { ...votes, loyalty, publicVotes, chair: yours ? votes.yours >= votes.theirs : votes.yours > votes.theirs, reasons };
}

/** What a block changes hands for, away from the Exchange. */
export function blockPrice(state: RailGameState, e: Pick<FirmEntry, 'f' | 'yours'>): { shares: number; price: number; total: number } {
  const { f, yours } = e;
  const shares = f.block ?? 0;
  const baron = f.baron ? worldOf(state).scenario.barons.find((b) => b.id === f.baron) : undefined;
  // Trustees take what the market gives. A baron names his own price for a company he runs.
  const over = f.forced ? 1 : yours ? RAIDER_PREMIUM : (baron && asksOf(state, baron)) || BLOCK_PREMIUM;
  const worth = f.quote ? Math.max(f.quote.price, f.quote.fair * state.market) : Math.max(1, firmWorth(state, f) / Math.max(1, f.shares ?? 1));
  const price = Math.round(worth * over * 100) / 100;
  return { shares, price, total: Math.round(shares * price) };
}

export const firmStandCost = (state: RailGameState): number => priced(state, FIRM_STAND_COST);
export const firmCanvassCost = (f: Firm): number => Math.max(500, Math.round(firmFloat(f) * CANVASS_COST_PER_SHARE));

/** Why you cannot make a move for the chair of a firm, or null. */
export function firmMoveProblem(state: RailGameState, key: string, move: FirmMove): string | null {
  if (state.finished) return 'The game is over.';
  const e = firmAt(state, key);
  // The men who run a private company will sell it to you all the same.
  if (!e || (!e.f.quote && move !== 'block')) return 'Its shares are not dealt in on the Exchange.';
  const { f, yours } = e;
  const mine = f.mine ?? 0;
  if (move === 'block') {
    if (!(f.block ?? 0)) return yours ? 'Nobody holds a block against you.' : 'Nobody holds a block of it.';
    if (state.firmShorts?.[key]) return 'You are short of it, so buy back your short first.';
    return state.cash < blockPrice(state, e).total ? `${forMen(f, 'He wants', 'They want')} ${coin(blockPrice(state, e).total)}, and you have not the cash.` : null;
  }
  if (move === 'canvass') {
    if (f.canvassed) return 'You have been round the shareholders already.';
    if (!yours && !f.stand) return 'Put up directors of your own first.';
    return state.cash < firmCanvassCost(f) ? `It would cost ${coin(firmCanvassCost(f))}, and you have not the cash.` : null;
  }
  if (yours) return 'You have the chair already.';
  if (move === 'withdraw') return f.stand ? null : 'You have no directors standing.';
  if (move === 'take') return mine > f.shares! / 2 ? null : 'You need more than half the shares to call a meeting of your own.';
  if (f.stand) return 'Your directors are standing already.';
  if (mine < f.shares! * MIN_STAKE_TO_STAND) return `Hold ${Math.round(MIN_STAKE_TO_STAND * 100)}% of its shares first.`;
  return state.cash < firmStandCost(state) ? `It would cost ${coin(firmStandCost(state))}, and you have not the cash.` : null;
}

/** Make a move for the chair of a firm, or to keep it. Mutates the state; returns false if it cannot be made. */
export function firmMove(state: RailGameState, key: string, move: FirmMove, news: RailNews[]): boolean {
  if (firmMoveProblem(state, key, move)) return false;
  const e = firmAt(state, key)!;
  const { f } = e;
  if (move === 'stand') {
    state.cash -= firmStandCost(state);
    f.stand = true;
  } else if (move === 'withdraw') {
    delete f.stand;
    delete f.canvassed;
  } else if (move === 'canvass') {
    state.cash -= firmCanvassCost(f);
    f.canvassed = true;
  } else if (move === 'take') gainFirm(state, e, news, `You hold more than half of ${firmName(f)}, call a meeting and take the chair.`);
  else {
    const { shares, price, total } = blockPrice(state, e);
    const who = blockMen(f);
    state.cash -= total;
    if (f.baron) payBaron(state, f.baron, total);
    noteCost(f, shares, total);
    f.mine = (f.mine ?? 0) + shares;
    delete f.block;
    delete f.siege;
    delete f.forced;
    delete f.baron;
    if (e.yours) delete f.owner;
    recordDeal(state, { side: 'buy', id: key, firm: f.name, qty: shares, amount: total });
    news.push({ kind: 'control', tab: 'industry', text: `You buy ${shares.toLocaleString('en-US')} shares of ${firmName(f)} from ${who} at ${coin(price, 2)}, for ${coin(total)}.` });
    // The men you bought out leave the chair to you. That is what the price over the market is for.
    if (!e.yours) gainFirm(state, e, news, `With the block goes the chair, and you now run ${firmName(f)}.`);
  }
  return true;
}

function note(state: RailGameState, f: Firm, text: string): void {
  if (isLine(f)) logLine(f, state, text);
  else logCompany(f, state, text);
}

const settled = (f: Firm) => {
  delete f.stand;
  delete f.canvassed;
  delete f.siege;
};

/** You take the chair of another man's company: it joins yours, with its works, its debts and its shareholders. Mutates the state. */
export function gainFirm(state: RailGameState, e: FirmEntry, news: RailNews[], text: string): void {
  const { f } = e;
  settled(f);
  if (isLine(f)) {
    state.otherLines = (state.otherLines ?? []).filter((l) => l !== f);
    (state.shippingLines ??= []).push(f);
  } else {
    state.otherCos = otherCosOf(state).filter((c) => c !== f);
    (state.industryCos ??= []).push(f);
    f.officerPay = 1;
    for (const r of rivalWorksOf(state).filter((x) => x.co === f.id)) {
      const id = state.nextWorks ?? 1;
      state.nextWorks = id + 1;
      const w: Works = {
        id, kind: r.kind, city: r.city, name: r.name, co: f.id, size: r.size, building: r.building, output: 'full', wages: 'fair', shipping: 'cheapest', yield: r.yield, invested: r.invested,
        founded: r.founded, books: r.books ?? [], paid: 0, plant: r.plant ?? [], ...(r.bonds?.length ? { bonds: r.bonds } : {}), ...(r.localHands ? { localHands: r.localHands } : {}), ...(r.expanding ? { expanding: r.expanding } : {}),
      };
      (state.industries ??= []).push(w);
    }
    state.rivalWorks = rivalWorksOf(state).filter((x) => x.co !== f.id);
  }
  if (!f.block) {
    delete f.owner;
    delete f.baron;
  }
  note(state, f, 'You take the chair.');
  news.push({ kind: 'control', pop: 'won', tab: 'industry', text });
}

/** The men who held a company against you put you out of the chair. Your shares stay yours. Mutates the state. */
export function loseFirm(state: RailGameState, e: FirmEntry, news: RailNews[], text: string): void {
  const { f } = e;
  settled(f);
  f.owner ??= syndicate(state, f);
  delete f.officers;
  if (isLine(f)) {
    state.shippingLines = (state.shippingLines ?? []).filter((l) => l !== f);
    delete f.keepHand;
    (state.otherLines ??= []).push(f);
  } else {
    state.industryCos = companiesOf(state).filter((c) => c !== f);
    (state.rivalWorks ??= []).push(...(state.industries ?? []).filter((x) => x.co === f.id).map((w) => asTheirs(state, w, f.owner!)));
    state.industries = (state.industries ?? []).filter((x) => x.co !== f.id);
    (state.otherCos ??= []).push(f);
  }
  note(state, f, `${blockMen(f, true)} ${forMen(f, 'takes', 'take')} the chair from you.`);
  news.push({ kind: 'control', pop: 'lost', tab: 'industry', text });
}

/** Who would come for a firm: the money of the nearest big city. */
export function syndicate(state: RailGameState, f: Firm): string {
  const city = isLine(f) ? f.home : (state.industries ?? []).find((w) => w.co === f.id)?.city ?? rivalWorksOf(state).find((r) => r.co === f.id)?.city;
  const world = worldOf(state);
  return city && world.network.cities.has(city) ? ownersFor(world, city) : 'New York capitalists';
}

/** A throw of this month's dice. The month comes first, for a hash hardly changes when only its last letters do. */
const dice = (state: RailGameState, what: string): number => hash(`${state.year * 12 + state.month}|${state.seed}|${what}`);

/** The baron who would come for a firm of yours, or nobody. The bolder raiders are the likelier, and none comes without the money for a fight. */
function raiderFor(state: RailGameState, f: Firm): Baron | undefined {
  if (isLine(f)) return undefined;
  if (dice(state, `raider|${f.id}`) >= RAIDER_ODDS) return undefined;
  const need = f.shares! * f.quote!.price * SIEGE_MOST;
  const men = worldOf(state).scenario.barons.filter((b) => baronActive(state, b) && mayGrab(state, b) && purseOf(state, b.id) >= need * 0.5);
  let pick = dice(state, `who|${f.id}`) * men.reduce((s, b) => s + (b.aims?.raiding ?? 0), 0);
  return men.find((b) => (pick -= b.aims?.raiding ?? 0) < 0);
}

/** The chance this month that someone starts buying into a firm you run without holding half of it. */
export function siegeOdds(state: RailGameState, f: Firm): number {
  const stake = (f.mine ?? 0) / Math.max(1, f.shares ?? 1);
  if (!f.quote || stake > 0.5) return 0;
  return 0.02 + 0.12 * (0.5 - stake) + (firmPoor(f) ? 0.04 : 0) + (f.quote.price < f.quote.fair * state.market * 0.88 ? 0.03 : 0);
}

/** The shares a syndicate would need to carry a meeting today, with a little over. */
function siegeAim(state: RailGameState, e: FirmEntry): number {
  const shares = e.f.shares!;
  const most = Math.floor(Math.min(shares * SIEGE_MOST, shares - (e.f.mine ?? 0)));
  let [lo, hi] = [0, most];
  if (firmVotes(state, e, most).chair) return Infinity;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (firmVotes(state, e, mid).chair) lo = mid + 1;
    else hi = mid;
  }
  return Math.min(most, Math.ceil(lo + shares * 0.02));
}

/** Men buying into the firms you run, or giving it up and selling out. Mutates the state. */
export function siegesMonth(state: RailGameState, news: RailNews[]): void {
  for (const e of firmEntries(state)) {
    const { f, key, yours } = e;
    if (!yours || !f.quote) continue;
    const shares = f.shares!;
    const held = f.block ?? 0;
    const safe = (f.mine ?? 0) > shares / 2;
    const aim = safe ? Infinity : siegeAim(state, e);
    if (!held) {
      if (safe || aim === Infinity || dice(state, `siege|${key}`) >= siegeOdds(state, f)) continue;
      const raider = raiderFor(state, f);
      newOwner(state, f, raider?.name ?? syndicate(state, f), raider?.id);
      f.siege = 0;
    }
    const months = (f.siege = (f.siege ?? 0) + 1);
    if (safe || aim === Infinity || months > SIEGE_MONTHS) {
      const n = Math.min(held, Math.max(1, Math.round(shares * RETREAT)));
      if (n > 0) {
        if (f.baron) payBaron(state, f.baron, Math.round(sellProceeds(stockOf(f), n)));
        printFirm(f, n, 'sell', true);
      }
      f.block = held - n;
      if (f.block <= 0) {
        news.push({ kind: 'control', tab: 'industry', text: `${blockMen(f, true)} ${forMen(f, 'gives', 'give')} up on ${firmName(f)} and ${forMen(f, 'sells', 'sell')} the last of ${forMen(f, 'his', 'their')} shares.` });
        delete f.block;
        delete f.siege;
        delete f.owner;
        delete f.baron;
      }
      continue;
    }
    let n = Math.floor(Math.min(aim - held, shares * SIEGE_PACE, firmFloat(f) * SIEGE_FLOAT));
    // A baron pays for his out of his own purse, and buys no more than it runs to.
    const cost = (k: number) => buyCost(stockOf(f), k);
    if (f.baron) n = firmAffords(state, f, purseOf(state, f.baron) * RAID_MONTH, n, cost);
    if (n > 0) {
      if (f.baron) payBaron(state, f.baron, -Math.round(cost(n)));
      printFirm(f, n, 'buy', true);
      f.block = held + n;
    }
    const part = `${Math.round(((f.block ?? 0) / shares) * 100)}%`;
    const next = (state.month % 12) + 1 === firmMeeting(f);
    if (!held && n > 0) news.push({ kind: 'control', tab: 'industry', text: `Somebody is buying ${firmName(f)} on the Exchange. ${blockMen(f, true)} ${forMen(f, 'holds', 'hold')} ${part} of it already, and ${forMen(f, 'he means', 'they mean')} to have the chair. Your ${Math.round(((f.mine ?? 0) / shares) * 100)}% will not hold it for certain.` });
    else if (next && f.block) {
      const v = firmVotes(state, e);
      news.push({ kind: 'control', tab: 'industry', text: `The shareholders of ${firmName(f)} meet next month. ${blockMen(f, true)} ${forMen(f, 'holds', 'hold')} ${part}, and as things stand ${v.chair ? 'you would keep the chair' : 'you would lose the chair'}.` });
    }
  }
}

/** The firms whose shareholders meet this month: the votes are counted, and the chair goes where they say. Mutates the state. */
export function firmMeetings(state: RailGameState, news: RailNews[]): void {
  for (const e of firmEntries(state)) {
    const { f, yours } = e;
    if (!f.quote || firmMeeting(f) !== state.month) continue;
    const v = firmVotes(state, e);
    const votes = (n: number) => Math.round(n).toLocaleString('en-US');
    const tally = `${votes(v.yours)} votes to ${votes(v.theirs)}`;
    if (yours) {
      if (!v.chair) {
        f.owner ??= syndicate(state, f);
        loseFirm(state, e, news, `The shareholders of ${firmName(f)} meet, and ${blockMen(f)} ${forMen(f, 'carries', 'carry')} it against you, ${votes(v.theirs)} votes to ${votes(v.yours)}. ${forMen(f, 'He takes', 'They take')} the chair. Your ${(f.mine ?? 0).toLocaleString('en-US')} shares are still yours.`);
      } else if (f.block) news.push({ kind: 'control', tab: 'industry', text: `The shareholders of ${firmName(f)} keep you in the chair, ${tally}.` });
    } else if (f.stand) {
      if (v.chair) gainFirm(state, e, news, `Your directors carry the meeting of ${firmName(f)}, ${tally}, and you take the chair.`);
      else news.push({ kind: 'control', tab: 'industry', text: `Your directors lose at the meeting of ${firmName(f)}, ${tally}. You may stand again next year.` });
    }
    delete f.stand;
    delete f.canvassed;
  }
}
