import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import { callRate, marginLoan } from '../../sim/rail/margin';
import { loanRate, personalLoan } from '../../sim/rail/loans';
import { upkeep } from '../../sim/rail/personal';
import { wageForecast } from '../../sim/rail/wagesWatch';
import { planContext, planWorks, worksOf } from '../../sim/rail/industry';
import { linesOf } from '../../sim/rail/shipping';
import { lotRent, lotsOf } from '../../sim/rail/townLots';
import { companiesOf, companyOf } from '../../sim/rail/worksCompany';

/** The income lines of the cash book that recur: dividends and coupons. */
export const INCOME_LINES = ['Dividends on railroad shares', 'Coupons on railroad bonds', 'Coupons and dividends on the Exchange'];
/** Months of the cash book averaged for income. Dividends come by halves, so half a year evens them out. */
const INCOME_MONTHS = 6;
/** How far income may fall short or run over the average, for the outlook's range. */
export const INCOME_SWING = 0.5;
/** Months of a works' books averaged for what it clears, and the least that may move either way, as a share of it. */
const WORKS_MONTHS = 3;
const WORKS_SWING = 0.15;

export interface CashOutlook {
  /** Average dividends and coupons a month, those of your shipping lines too, over the last closed months. */
  income: number;
  /** What your works clear a month, by their last books, and how far the prices they sell and buy at could move it. */
  works: number;
  worksSwing: number;
  /** Rent of your town lots and houses a month. */
  rents: number;
  wages: number;
  household: number;
  /** Margin and bank loan interest a month at today's rates. */
  interest: number;
  /** Cash at the end of each coming month: low and high, with income and the works at the low and high end of their swing. */
  months: { low: number; high: number }[];
}

/** What your works clear a month, and how far it may move: by the gap between this month's prices and the usual ones, and a little besides. */
function worksCash(game: RailGameState): { works: number; swing: number } {
  let works = 0;
  let swing = 0;
  const open = worksOf(game).filter((w) => !companyOf(game, w) && w.building <= 0 && w.books.length > 0);
  if (!open.length) return { works, swing };
  const ctx = planContext(game, worldOf(game));
  const usual = ctx.usualGoods ? { ...ctx, goods: ctx.usualGoods, rails: 1 } : undefined;
  for (const w of open) {
    const last = w.books.slice(-WORKS_MONTHS);
    const net = last.reduce((s, b) => s + b.net, 0) / last.length;
    works += net;
    swing += Math.max(WORKS_SWING * Math.abs(net), usual ? Math.abs(planWorks(ctx, w).net - planWorks(usual, w).net) : 0);
  }
  return { works, swing };
}

/** Your own cash over the coming months, from recurring income and outgoings only. Trades, purchases and windfalls are left out. */
export function cashOutlook(game: RailGameState, ahead = 3): CashOutlook {
  const book = (game.cashBook ?? []).slice(-INCOME_MONTHS);
  const booked = book.length ? book.reduce((s, m) => s + INCOME_LINES.reduce((t, k) => t + (m.lines[k] ?? 0), 0), 0) / book.length : 0;
  // Your shipping lines pay by halves too. Their line in the cash book has the boats you bought in it, so their own books are read.
  // So do the companies your works belong to.
  const boats = [...linesOf(game), ...companiesOf(game)].reduce((s, l) => s + l.books.slice(-INCOME_MONTHS).reduce((t, b) => t + (b.dividend ?? 0), 0), 0) / INCOME_MONTHS;
  const income = booked + boats;
  const { works, swing: worksSwing } = worksCash(game);
  const rents = lotsOf(game).reduce((s, h) => s + lotRent(game, h), 0);
  const wages = wageForecast(game).due;
  const household = upkeep(game);
  const interest = (marginLoan(game) * callRate(game) + personalLoan(game) * loanRate(game)) / 12;
  const steady = works + rents - wages - household - interest;
  const swing = Math.abs(income) * INCOME_SWING + worksSwing;
  const months = Array.from({ length: ahead }, (_, i) => ({
    low: game.cash + (i + 1) * (income + steady - swing),
    high: game.cash + (i + 1) * (income + steady + swing),
  }));
  return { income, works, worksSwing, rents, wages, household, interest, months };
}
