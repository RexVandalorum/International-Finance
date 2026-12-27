// The one rule every lender works by, on maps where credit answers to a
// road's earnings. It reads five things: how many times the earnings cover
// the interest, which way they have been going, what is already borrowed
// against the property, what the road owes on the street, and how tight money
// is. It gives the return a careful man wants on the road's bonds, and from
// that come both the rate on a new issue and the price of the old ones.
//
// The strengths below are from judgment. They were set so that an ordinary
// road in ordinary times borrows about where it did under the older table of
// six, seven and eight percent.

/** What a lender sees when he looks at a road. */
export interface RoadCredit {
  /** Earnings before interest, last twelve months. */
  income: number;
  /** Interest due in a year on the bonds out. */
  interest: number;
  /** Earnings against the twelve months before, 0.1 for a tenth more. None for a road without two years of books. */
  trend?: number;
  /** Bonds and floating debt. */
  debt: number;
  /** What stands behind the debt: the cost of its line, or what the market gives for the whole road if that is more. */
  property: number;
  /** Floating debt against the sum that brings a receiver, 0 to 1. */
  floating: number;
  /** How tight lenders are with railroads, 0 to 1. */
  tight: number;
  /** After a panic. */
  crunch: boolean;
  /** The road has run a year and does not earn its interest. */
  failing: boolean;
  /** What men ask on its bonds for a line not yet built, where the government stands behind the line with its own bonds or its land. */
  backed?: number;
  /** What good railroad bonds pay in this country, against America's. */
  level?: number;
}

/** The return wanted at each level of cover, in quiet times. */
const YIELDS: readonly (readonly [cover: number, yieldWanted: number])[] = [
  [0, 0.125], [0.5, 0.104], [1, 0.0875], [1.3, 0.08], [1.8, 0.07], [2.5, 0.063], [4, 0.06],
];
/** No railroad borrows for less, however strong. */
const LEAST_YIELD = 0.055;
/** What an ordinary issue pays, before anyone has looked at the road. */
const USUAL_COUPON = 0.07;
export const usualCoupon = (level = 1): number => USUAL_COUPON * level;
/** Earnings are expected to grow about this much in a year. */
export const USUAL_GROWTH = 0.03;
/** Debt against property that lenders think ordinary. */
const USUAL_LIEN = 0.4;
/** What the tightest money adds to the return wanted, a year. */
export const TIGHT_YIELD = 0.02;
/** What a floating debt at the receiver's limit adds. */
const FLOATING_YIELD = 0.03;
/** The least cover, with the new bonds counted, that an ordinary house takes in quiet times. */
export const LEAST_COVER = 1.3;
/** How much more cover lenders want when money is tightest. */
const TIGHT_COVER = 0.45;
/** What panic does to the cover wanted. */
const CRUNCH_COVER = 1.5;
/** How much of the price over par buyers will pay for bonds the road may call in. */
const PREMIUM_KEPT = 0.08;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Times the earnings cover the interest, with this much more to pay. */
export function coverOf(c: RoadCredit, more = 0): number {
  const due = c.interest + more;
  if (c.income <= 0) return 0;
  return due > 0 ? c.income / due : Infinity;
}

function byCover(cover: number): number {
  if (cover <= 0) return YIELDS[0]![1];
  for (let i = 1; i < YIELDS.length; i++) {
    const [x1, y1] = YIELDS[i]!;
    if (cover > x1) continue;
    const [x0, y0] = YIELDS[i - 1]!;
    return y0 + ((y1 - y0) * (cover - x0)) / (x1 - x0);
  }
  return YIELDS[YIELDS.length - 1]![1];
}

/** The parts of what a lender adds to or takes off the return, apart from the cover. */
export function creditParts(c: RoadCredit, moreDebt = 0): { trend: number; pledge: number; floating: number; money: number } {
  const lien = c.property > 0 ? (c.debt + moreDebt) / (c.property + moreDebt) : 1;
  const level = c.level ?? 1;
  return {
    trend: c.trend === undefined ? 0 : level * clamp(-0.04 * (c.trend - USUAL_GROWTH), -0.005, 0.0075),
    pledge: level * clamp(0.015 * (lien - USUAL_LIEN), -0.004, 0.0125),
    floating: level * FLOATING_YIELD * clamp(c.floating, 0, 1),
    money: TIGHT_YIELD * clamp(c.tight, 0, 1),
  };
}

/** The return a careful man wants on the road's bonds, a year. */
export function yieldWanted(c: RoadCredit, moreInterest = 0, moreDebt = 0): number {
  const p = creditParts(c, moreDebt);
  const level = c.level ?? 1;
  return Math.max(LEAST_YIELD * level, byCover(coverOf(c, moreInterest)) * level + p.trend + p.pledge + p.floating + p.money);
}

/** The least cover an ordinary house wants before it takes an issue. */
export function coverWanted(c: RoadCredit): number {
  const falling = c.trend === undefined ? 0 : clamp(-c.trend - 0.05, 0, 0.15);
  return LEAST_COVER * (1 + TIGHT_COVER * clamp((c.tight - 0.2) / 0.6, 0, 1)) * (1 + falling) * (c.crunch ? CRUNCH_COVER : 1);
}

/** How freely lenders advance money on track not yet laid, against quiet times. */
export function buildingCredit(c: RoadCredit): number {
  if (c.backed !== undefined) return 1;
  return (1 - 0.5 * clamp((c.tight - 0.3) / 0.5, 0, 1)) * (c.failing ? 0.5 : 1);
}

/** What bonds paying this coupon are worth as a share of their face, to a man who wants that return. */
export function priceAt(coupon: number, wanted: number): number {
  const p = coupon / wanted;
  return p > 1 ? 1 + (p - 1) * PREMIUM_KEPT : p;
}

/** Rates are quoted to the tenth of a percent. */
export const quoted = (rate: number) => Math.round(rate * 1000) / 1000;
