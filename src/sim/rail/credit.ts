import { COST_PER_MILE, type bondOffer } from './building';
import { PLAYER } from './control';
import { coverOf, coverWanted, creditParts, priceAt, USUAL_GROWTH, usualCoupon, yieldWanted, type RoadCredit } from './creditRule';
import { strain } from './cycle';
import { coin } from './money';
import { routeMiles } from './network';
import { bondRoom, floatingDebt, parOf, receivershipLimit, refundOffer, trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { hasRegionMarkets, interestLevel } from './regionMarkets';
import { marketMapOf } from './scenarios/marketRegions';

// Credit that answers to earnings. On the maps with regional markets, one
// rule (creditRule.ts) sets what every road pays to borrow and what its bonds
// fetch, yours and the barons' alike. And it runs the other way too: when the
// railroads of the country earn less than they did, or too much of their debt
// is not being earned, the men who lend to them grow careful, and money
// tightens for all of them.
//
// Elsewhere nothing here is used, and bankers go by the older table in
// building.ts.

/** The most caution railroad earnings alone can bring about. */
export const MAX_CAUTION = 0.5;
/** How much of the way to where it is going lenders' caution moves in a month. */
const CAUTION_PULL = 0.2;
/** How much of their caution spreads from railroad paper to money at large. */
const CAUTION_SPREADS = 0.5;
/** Caution in ordinary times. */
const USUAL_CAUTION = 0.1;
/** Tightness of a market after a panic, whatever the strain. */
const CRUNCH_TIGHT = 0.8;
/** How long before bonds fall due the treasurer says they could not be refunded, in months. */
export const REFUND_WARNINGS = [12, 6] as const;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Whether a road's credit follows its earnings on this map. */
export const creditFollowsEarnings = (state: Pick<RailGameState, 'scenarioId'>): boolean => hasRegionMarkets(state);

/** Earnings before interest, last twelve months. */
function earned(c: CompanyState): number {
  const t = trailing(c.results);
  return t.gross - t.expenses;
}

/** Earnings before interest over the twelve months before those, or null without two years of books. */
function earnedBefore(c: CompanyState): number | null {
  if (c.results.length < 24) return null;
  const t = trailing(c.results.slice(-24, -12));
  return t.gross - t.expenses;
}

/** This year's earnings against last year's, or undefined without two years of books. */
export function earningsTrend(c: CompanyState): number | undefined {
  const before = earnedBefore(c);
  if (before === null) return undefined;
  const now = earned(c);
  if (before <= 0) return now > 0 ? 0.3 : -0.3;
  return clamp(now / before - 1, -0.5, 0.5);
}

/** How tight lenders are with railroads, 0 to 1: the strain of the money market, or their own caution if that is more. */
export function tightness(state: RailGameState): number {
  return Math.max(strain(state), state.cycle?.caution ?? USUAL_CAUTION, state.creditCrunch > 0 ? CRUNCH_TIGHT : 0);
}

/** What a lender sees in this road, or null where credit does not follow earnings. */
export function creditOf(state: RailGameState, id: string): RoadCredit | null {
  const c = state.companies[id];
  if (!c || !creditFollowsEarnings(state)) return null;
  const { network, scenario } = worldOf(state);
  const rr = network.railroads.get(id);
  const debt = c.bonds + floatingDebt(c);
  const line = (rr ? routeMiles(rr) : 0) * COST_PER_MILE * (scenario.buildCost ?? 1);
  const income = earned(c);
  const backed = marketMapOf(state.scenarioId)?.backed?.[id];
  const level = interestLevel(state);
  return {
    income,
    interest: c.bondInterest,
    trend: earningsTrend(c),
    debt,
    property: Math.max(line, c.price * c.shares + debt),
    floating: Math.min(1, floatingDebt(c) / Math.max(1, receivershipLimit(c))),
    tight: tightness(state),
    crunch: state.creditCrunch > 0,
    ...(backed !== undefined ? { backed } : {}),
    ...(level !== 1 ? { level } : {}),
    // A road still building its first line, or in its first year of trains, is not judged yet.
    failing: (c.results.at(-12)?.gross ?? 0) > 0 && c.bondInterest > 0 && income < c.bondInterest * 0.9,
  };
}

/** What a careful man thinks the road's bonds are worth on their earnings, as a share of their face, with this much more borrowed. Null where credit does not follow earnings. */
export function creditWorth(state: RailGameState, id: string, more: { interest: number; debt: number } = { interest: 0, debt: 0 }): number | null {
  const credit = creditOf(state, id);
  if (!credit) return null;
  const c = state.companies[id]!;
  // With no bonds out, what an ordinary issue would fetch: sevens, in America.
  const coupon = c.bonds > 0 ? c.bondInterest / c.bonds : usualCoupon(credit.level);
  return priceAt(coupon, yieldWanted(credit, more.interest, more.debt));
}

/** The rest of what bankers go by for another man's road, as they do for yours, on maps where credit follows earnings. Nothing elsewhere. */
export function rivalTerms(state: RailGameState, id: string): Partial<Parameters<typeof bondOffer>[0]> {
  const credit = creditOf(state, id);
  if (!credit) return {};
  const c = state.companies[id]!;
  return { credit, room: bondRoom(c), capital: c.shares * parOf(c), debt: c.bonds };
}

/** How ready men are to put money into new railroads, 1 in quiet times and less as money tightens. Always 1 where credit does not follow earnings. */
export function buildingMood(state: RailGameState): number {
  return creditFollowsEarnings(state) ? 1 - 0.7 * clamp((tightness(state) - 0.25) / 0.5, 0, 1) : 1;
}

/** The rate at which a careful baron would sooner wait than borrow. */
const TOO_DEAR = 0.1;
export const tooDear = (state: RailGameState, rate: number): boolean => rate >= TOO_DEAR * interestLevel(state);

export type CreditWord = 'Excellent' | 'Good' | 'Fair' | 'Thin' | 'Poor';

export interface CreditReport {
  word: CreditWord;
  /** What a new issue would have to pay, before any house's own terms. */
  rate: number;
  cover: number;
  coverWanted: number;
  trend?: number;
  /** Debt as a share of what stands behind it. */
  lien: number;
  /** What each thing adds to the rate, or takes off it. */
  parts: { trend: number; pledge: number; floating: number; money: number };
  tight: number;
}

/** The road's standing with lenders, or null where credit does not follow earnings. */
export function creditReport(state: RailGameState, id: string): CreditReport | null {
  const credit = creditOf(state, id);
  if (!credit) return null;
  const parts = creditParts(credit);
  const rate = yieldWanted(credit);
  // The word is the road's own, whatever the money market is doing.
  const own = (rate - parts.money) / (credit.level ?? 1);
  const cover = coverOf(credit);
  return {
    word: own < 0.0605 ? 'Excellent' : own < 0.068 ? 'Good' : own < 0.077 ? 'Fair' : own < 0.09 ? 'Thin' : 'Poor',
    rate, cover, coverWanted: coverWanted(credit), trend: credit.trend, lien: credit.property > 0 ? credit.debt / credit.property : 1, parts, tight: credit.tight,
  };
}

export const tightWord = (t: number) => (t >= 0.8 ? 'Very tight' : t >= 0.55 ? 'Tight' : t >= 0.3 ? 'Careful' : 'Willing');

export interface RailroadHealth {
  /** Earnings of the country's railroads before interest, this year against last, or null too early in a game. */
  growth: number | null;
  /** The part of their bonded debt that is hardly earned, or not at all. */
  unearned: number;
}

/** How the country's railroads are doing, taken together. */
export function railroadHealth(state: RailGameState): RailroadHealth {
  let now = 0, before = 0, bonds = 0, weak = 0;
  for (const c of Object.values(state.companies)) {
    if (c.results.length >= 12 && c.bonds > 0) {
      bonds += c.bonds;
      if (c.receivership > 0 || earned(c) < c.bondInterest * 1.2) weak += c.bonds;
    }
    const last = earnedBefore(c);
    if (last === null) continue;
    now += earned(c);
    before += last;
  }
  return { growth: before > 0 ? now / before - 1 : null, unearned: bonds > 0 ? weak / bonds : 0 };
}

/** Where lenders' caution settles with the railroads doing as they are. */
export function cautionTarget(h: RailroadHealth): number {
  return clamp(USUAL_CAUTION + 2 * Math.max(0, USUAL_GROWTH - (h.growth ?? USUAL_GROWTH)) - 0.3 * Math.max(0, (h.growth ?? 0) - 0.06) + 0.5 * Math.max(0, h.unearned - 0.12), 0, MAX_CAUTION);
}

/** Railroad earnings work on the money market. Returns the strain below which it cannot ease this month. Mutates the state. */
export function cautionMonth(state: RailGameState, news: RailNews[]): number {
  if (!creditFollowsEarnings(state)) return 0;
  const cycle = (state.cycle ??= { strain: 0, warned: -1, grain: 1 });
  const health = railroadHealth(state);
  const was = cycle.caution ?? USUAL_CAUTION;
  const now = was + CAUTION_PULL * (cautionTarget(health) - was);
  cycle.caution = now;
  if (state.creditCrunch <= 0 && health.growth !== null) {
    if (was < 0.3 && now >= 0.3 && !cycle.careful) {
      cycle.careful = true;
      news.push({ kind: 'finance', text: health.growth < 0
        ? `The railroads of the country earned ${Math.max(1, Math.round(-health.growth * 100))}% less this year than last. Bankers ask more for railroad paper, and the weaker roads find few takers.`
        : 'Too many railroad bonds are not earning their interest. Bankers ask more for railroad paper, and the weaker roads find few takers.' });
    } else if (cycle.careful && now < 0.2) {
      delete cycle.careful;
      news.push({ kind: 'finance', text: 'Railroad earnings are mending, and bankers are willing to look at railroad paper again.' });
    }
  }
  return Math.max(0, now - USUAL_CAUTION) * CAUTION_SPREADS;
}

/** Bonds of yours that fall due within a year and that their house would not refund today. Mutates nothing but the news. */
export function refundWarnings(state: RailGameState, news: RailNews[]): void {
  if (!creditFollowsEarnings(state)) return;
  const now = state.year * 12 + state.month;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0) continue;
    for (const issue of c.issues ?? []) {
      const left = issue.year * 12 + issue.month - now;
      if (issue.lender || !REFUND_WARNINGS.some((m) => m === left) || refundOffer(state, id, issue, Math.min(issue.amount, c.bonds))) continue;
      const short = worldOf(state).network.railroads.get(id)?.short ?? id;
      news.push({ kind: 'finance', railroad: id, text: `The treasurer of the ${short} reminds you that ${coin(issue.amount)} of its bonds fall due in ${left} months. On its present earnings the house would not refund them, and the road would have to pay in cash.` });
    }
  }
}
