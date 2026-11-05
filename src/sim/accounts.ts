import type { Rng } from './rng';
import type { GameState, HalfYearReport, InstrumentDef, MarketState } from './types';

/**
 * Company accounts and other investor information.
 *
 * The hidden fundamental value drives true earnings: a company worth 20%
 * more than at the start earns 20% more per share. Published figures are
 * drawn from those true earnings with some noise, so they are a real but
 * imperfect signal. Cooked books inflate the published earnings (but not
 * the weekly traffic returns), which is how a careful reader can catch a
 * fraud before it is exposed.
 */

const REPORT_NOISE = 0.05;
const RECEIPTS_NOISE = 0.04;
/** Dividends are declared in steps of this much per share per year. */
const DIVIDEND_STEP = 0.05;
/** How many half-year reports to keep. */
const REPORTS_KEPT = 14;
/** How many months of receipts to keep. */
const RECEIPTS_KEPT = 36;

/** True annual earnings per share right now (hidden from the player). */
export function trueAnnualEps(def: InstrumentDef, m: MarketState): number {
  const c = def.company;
  if (!c) return 0;
  const eps0 = def.annualIncome / (c.payout * (1 + (c.cooked ?? 0)));
  return (eps0 * m.fundamental) / def.startPrice;
}

/** True annual revenue right now: enough to cover working expenses, interest and earnings. */
function trueAnnualRevenue(def: InstrumentDef, m: MarketState): number {
  const c = def.company;
  if (!c) return 0;
  const operatingProfit = trueAnnualEps(def, m) * m.float + c.debt * c.debtRate;
  return operatingProfit / (1 - c.opRatio);
}

/** Record one month of operating receipts (real, never cooked). */
export function recordReceipts(def: InstrumentDef, m: MarketState, rng: Rng) {
  if (!def.company) return;
  const month = (trueAnnualRevenue(def, m) / 12) * (1 + RECEIPTS_NOISE * rng.gaussian());
  m.receipts.push(Math.round(month));
  if (m.receipts.length > RECEIPTS_KEPT) m.receipts.splice(0, m.receipts.length - RECEIPTS_KEPT);
}

/**
 * Publish a half year's accounts and declare a dividend. Returns the old and
 * new annual dividend so the caller can report a change.
 */
export function publishReport(def: InstrumentDef, m: MarketState, year: number, half: 1 | 2, rng: Rng): { before: number; after: number } {
  const c = def.company;
  const before = m.dividend;
  if (!c) return { before, after: before };

  const trueEps = (trueAnnualEps(def, m) / 2) * (1 + REPORT_NOISE * rng.gaussian());
  const eps = trueEps * (m.cooked && c.cooked ? 1 + c.cooked : 1);
  const netEarnings = eps * m.float;
  const interest = (c.debt * c.debtRate) / 2;
  const operatingProfit = netEarnings + interest;
  const revenue = Math.max(operatingProfit, 0) / (1 - c.opRatio);
  const expenses = revenue - operatingProfit;

  const annualDividend = m.defaulted ? 0 : round4(Math.max(0, Math.round((c.payout * eps * 2) / DIVIDEND_STEP) * DIVIDEND_STEP));
  m.dividend = annualDividend;

  const report: HalfYearReport = {
    year, half,
    revenue: Math.round(revenue),
    expenses: Math.round(expenses),
    interest: Math.round(interest),
    netEarnings: Math.round(netEarnings),
    eps: round4(eps),
    dividend: round4(annualDividend / 2),
  };
  m.reports.push(report);
  if (m.reports.length > REPORTS_KEPT) m.reports.splice(0, m.reports.length - REPORTS_KEPT);
  return { before, after: annualDividend };
}

/** Fill in the accounts a new investor would find on day one: two half years and a year of receipts. */
export function seedHistory(def: InstrumentDef, m: MarketState, startYear: number, rng: Rng) {
  if (!def.company) return;
  for (let i = 0; i < 12; i++) recordReceipts(def, m, rng);
  const declared = m.dividend;
  publishReport(def, m, startYear - 1, 1, rng);
  publishReport(def, m, startYear - 1, 2, rng);
  // The opening dividend is the scenario's figure, so the first months match the table.
  m.dividend = declared;
  for (const r of m.reports) r.dividend = round4(declared / 2);
}

// ---------------------------------------------------------------------------
// Figures the detail panel shows. Everything here is what an investor of the
// day could know or work out; nothing reads the hidden fundamental.
// ---------------------------------------------------------------------------

export interface CompanyFigures {
  sharesInIssue: number;
  marketCap: number;
  paidUpCapital: number;
  debt: number;
  /** Earnings per share over the last two published half years. */
  trailingEps: number | null;
  priceEarnings: number | null;
  dividendYield: number;
  /** Trailing earnings divided by the current dividend. Below 1 means paying out more than it earns. */
  dividendCover: number | null;
  /** Receipts over the last 12 months against the 12 before, as a fraction. */
  receiptsGrowth: number | null;
  receiptsLast12: number | null;
}

export function companyFigures(def: InstrumentDef, m: MarketState): CompanyFigures | null {
  const c = def.company;
  if (!c) return null;
  const last2 = m.reports.slice(-2);
  const trailingEps = last2.length === 2 ? last2[0]!.eps + last2[1]!.eps : null;
  const r = m.receipts;
  const last12 = r.length >= 12 ? sum(r.slice(-12)) : null;
  const prev12 = r.length >= 24 ? sum(r.slice(-24, -12)) : null;
  return {
    sharesInIssue: m.float,
    marketCap: m.float * m.price,
    paidUpCapital: m.float * c.par,
    debt: c.debt,
    trailingEps,
    priceEarnings: trailingEps && trailingEps > 0 ? m.price / trailingEps : null,
    dividendYield: m.price > 0 ? m.dividend / m.price : 0,
    dividendCover: trailingEps !== null && m.dividend > 0 ? trailingEps / m.dividend : null,
    receiptsGrowth: last12 !== null && prev12 ? last12 / prev12 - 1 : null,
    receiptsLast12: last12,
  };
}

export interface BondFigures {
  nominal: number;
  marketValue: number;
  couponRate: number;
  currentYield: number | null;
  /** Current yield minus the consols yield, in percentage points. */
  spreadOverConsols: number | null;
  annualInterestBill: number;
  /** Interest bill on this loan as a share of the government's revenue. */
  debtService: number;
}

export function bondFigures(state: GameState, def: InstrumentDef, m: MarketState): BondFigures | null {
  const b = def.bond;
  if (!b) return null;
  const couponRate = def.annualIncome / 100;
  const currentYield = m.defaulted || m.price <= 0 ? null : def.annualIncome / m.price;
  const consols = state.markets.consols;
  const consolsYield = consols && consols.price > 0 ? 3 / consols.price : null;
  return {
    nominal: b.nominal,
    marketValue: (b.nominal * m.price) / 100,
    couponRate,
    currentYield,
    spreadOverConsols: currentYield !== null && consolsYield !== null && def.id !== 'consols' ? (currentYield - consolsYield) * 100 : null,
    annualInterestBill: b.nominal * couponRate,
    debtService: (b.nominal * couponRate) / b.revenue,
  };
}

export interface CommodityFigures {
  stocks: number;
  monthsOfSupply: number;
}

/** Warehouse stocks move against price: scarce goods are dear. */
export function commodityFigures(def: InstrumentDef, m: MarketState): CommodityFigures | null {
  const c = def.commodity;
  if (!c) return null;
  const stocks = Math.round((c.stocks0 * Math.pow(def.startPrice / m.price, 1.5)) / 1000) * 1000;
  return { stocks, monthsOfSupply: stocks / c.monthlyUse };
}

/** Highest and lowest price over the last `months` months. */
export function priceRange(m: MarketState, months: number): { high: number; low: number } {
  const recent = m.history.slice(-months - 1);
  return { high: Math.max(...recent), low: Math.min(...recent) };
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}
