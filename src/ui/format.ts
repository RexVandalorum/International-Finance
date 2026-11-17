import { cur } from '../sim/rail/money';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDate(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function formatDollars(n: number): string {
  const s = Math.round(Math.abs(n)).toLocaleString('en-US');
  return `${n < 0 ? '−' : ''}${cur()}${s}`;
}

/** Large dollar sums in the style of a railroad manual: $24.6m, $850k. */
export function formatDollarsCompact(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1_000_000) return `${sign}${cur()}${(a / 1_000_000).toFixed(1)}m`;
  if (a >= 10_000) return `${sign}${cur()}${Math.round(a / 1000)}k`;
  return `${sign}${cur()}${Math.round(a).toLocaleString('en-US')}`;
}
