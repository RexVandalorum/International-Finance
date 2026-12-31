import { coin, inCoin } from '../sim/rail/money';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDate(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function formatDollars(n: number): string {
  return `${n < 0 ? '−' : ''}${coin(Math.abs(n))}`;
}

/** Large dollar sums in the style of a railroad manual: $24.6m, $850k. */
export function formatDollarsCompact(n: number): string {
  const a = Math.abs(n);
  const said = inCoin(a);
  const sign = n < 0 ? '−' : '';
  if (said >= 1_000_000) return `${sign}${coin(a / 1_000_000, 1, 'm')}`;
  if (said >= 10_000) return `${sign}${coin(a / 1000, 0, 'k')}`;
  return `${sign}${coin(a)}`;
}
