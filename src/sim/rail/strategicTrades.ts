import { publicShares } from './control';
import { buyCost, printTrade, type RailGameState } from './railGame';

/** Four reviews in every Gregorian month, including non-leap February. */
export const STRATEGIC_DAYS = [8, 15, 22, 28] as const;
export const STRATEGIC_MONTH_PACE = 0.02;
const REVIEW_PACE = STRATEGIC_MONTH_PACE / STRATEGIC_DAYS.length;

export interface StrategicAccount {
  /** Ready money at the first review; later income cannot inflate this month's trading budget. */
  budget: number;
  spent: number;
  /** Fractions of outstanding shares at execution, robust to stock splits. */
  raid: number;
  defense: Record<string, number>;
  /** The raid's age was already advanced, even if it was subsequently abandoned. */
  aged?: true;
}
export interface StrategicLedger {
  year: number;
  month: number;
  reviews: number;
  accounts: Record<string, StrategicAccount>;
}
export interface StrategicReview {
  ledger: StrategicLedger;
  active: ReadonlySet<string>;
}

export function strategicPilot(g: Pick<RailGameState, 'scenarioId' | 'sandbox'>): boolean {
  return g.scenarioId === 'trunk-lines-1865' && !g.sandbox;
}
export const strategicCount = (day: number): number => STRATEGIC_DAYS.filter(d => d <= day).length;
export function strategicEnabled(g: RailGameState): boolean {
  return strategicPilot(g) && !g.finished && g.clock.phase === 'open' &&
    !g.clock.legacyMonth && g.clock.events !== 'legacy' && g.clock.operations !== 'legacy' &&
    g.clock.construction !== 'legacy' && g.clock.strategy !== 'legacy';
}
export function strategicReviewDue(g: RailGameState): boolean {
  if (!strategicEnabled(g)) return false;
  return STRATEGIC_DAYS.some(d => d === g.clock.day) &&
    strategicCount(g.clock.day) === (g.strategicLedger?.reviews ?? 0) + 1;
}

/** Equivalent cumulative monthly probability under four independent reviews. */
export function reviewChance(monthly: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, monthly)), 1 / STRATEGIC_DAYS.length);
}

export function newStrategicLedger(g: RailGameState, active: ReadonlySet<string>): StrategicLedger {
  return { year: g.year, month: g.month, reviews: 0,
    accounts: Object.fromEntries([...active].map(id => [id, {
      budget: Math.max(0, g.baronCash[id] ?? 0), spent: 0, raid: 0, defense: {},
    }])) };
}

/** Execute a real cash-only public purchase on the same order book and fee
 * schedule as an ordinary player purchase. No insider credit/margin, no
 * synthetic shares, no advance of the monthly budget on a failed order.
 * At most 0.5% of outstanding stock per review and 2% per month for a raid,
 * or separately for each defended railroad. Unused slices do not catch up. */
export function strategicBuy(g: RailGameState, review: StrategicReview, baron: string, id: string,
  kind: 'raid' | 'defense', wanted: number): number {
  const a = review.ledger.accounts[baron], c = g.companies[id];
  if (!review.active.has(baron) || !a || !c || c.receivership > 0 ||
      (c.injunction?.against === baron && c.injunction.months > 0) ||
      (kind === 'raid' ? c.controller === baron : c.controller !== baron) ||
      !Number.isFinite(wanted) || wanted <= 0) return 0;
  const used = kind === 'raid' ? a.raid : a.defense[id] ?? 0;
  const publicFloat = publicShares(g, id);
  const cash = g.baronCash[baron] ?? 0;
  const available = Math.min(cash, a.budget - a.spent);
  if (available <= 0) return 0;
  const max = Math.max(0, Math.floor(Math.min(wanted, c.shares * REVIEW_PACE,
    c.shares * Math.max(0, STRATEGIC_MONTH_PACE - used) + 1e-8,
    // One quarter of the original per-month public float cap.
    publicFloat * (kind === 'raid' ? 0.1 : 0.125))));
  // The impacted quote, spread and commission can cost more than the
  // displayed price. Search the affordable whole-share lot before printing.
  let lo = 0, hi = max;
  while (lo < hi) {
    const mid = lo + Math.ceil((hi - lo) / 2);
    const cost = buyCost(c, mid);
    if (Number.isFinite(cost) && cost > 0 && cost <= available) lo = mid;
    else hi = mid - 1;
  }
  if (!lo) return 0;
  const cost = buyCost(c, lo);
  g.baronCash[baron] = cash - cost;
  c.stakes[baron] = (c.stakes[baron] ?? 0) + lo;
  printTrade(c, lo, 'buy', true);
  a.spent += cost;
  if (kind === 'raid') a.raid = used + lo / c.shares;
  else a.defense[id] = used + lo / c.shares;
  return lo;
}
