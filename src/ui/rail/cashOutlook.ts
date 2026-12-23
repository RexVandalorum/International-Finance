import type { RailGameState } from '../../sim/rail/railGame';
import { callRate, marginLoan } from '../../sim/rail/margin';
import { loanRate, personalLoan } from '../../sim/rail/loans';
import { upkeep } from '../../sim/rail/personal';
import { wageForecast } from '../../sim/rail/wagesWatch';

/** The income lines of the cash book that recur: dividends and coupons. */
export const INCOME_LINES = ['Dividends on railroad shares', 'Coupons on railroad bonds', 'Coupons and dividends on the Exchange'];
/** Months of the cash book averaged for income. Dividends come by halves, so half a year evens them out. */
const INCOME_MONTHS = 6;
/** How far income may fall short or run over the average, for the outlook's range. */
export const INCOME_SWING = 0.5;

export interface CashOutlook {
  /** Average dividends and coupons a month over the last closed months. */
  income: number;
  wages: number;
  household: number;
  /** Margin and bank loan interest a month at today's rates. */
  interest: number;
  /** Cash at the end of each coming month: low and high, with income at the low and high end of its swing. */
  months: { low: number; high: number }[];
}

/** Your own cash over the coming months, from recurring income and outgoings only. Trades, purchases and windfalls are left out. */
export function cashOutlook(game: RailGameState, ahead = 3): CashOutlook {
  const book = (game.cashBook ?? []).slice(-INCOME_MONTHS);
  const income = book.length ? book.reduce((s, m) => s + INCOME_LINES.reduce((t, k) => t + (m.lines[k] ?? 0), 0), 0) / book.length : 0;
  const wages = wageForecast(game).due;
  const household = upkeep(game);
  const interest = (marginLoan(game) * callRate(game) + personalLoan(game) * loanRate(game)) / 12;
  const out = wages + household + interest;
  const months = Array.from({ length: ahead }, (_, i) => ({
    low: game.cash + (i + 1) * (income * (1 - INCOME_SWING) - out),
    high: game.cash + (i + 1) * (income * (1 + INCOME_SWING) - out),
  }));
  return { income, wages, household, interest, months };
}
