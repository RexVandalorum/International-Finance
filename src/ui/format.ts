const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDate(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPounds(n: number): string {
  const digits = Math.abs(n) >= 1000 ? 0 : 2;
  const s = Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${n < 0 ? '−' : ''}£${s}`;
}

/** Large sums in the style of a City article: £3.2m, £874k, £950. */
export function formatCompact(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1_000_000) return `${sign}£${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1)}m`;
  if (a >= 10_000) return `${sign}£${Math.round(a / 1000)}k`;
  return `${sign}£${Math.round(a).toLocaleString('en-GB')}`;
}

export function formatPct(fraction: number, digits = 1): string {
  return `${(fraction * 100).toFixed(digits)}%`;
}

export function formatDollars(n: number): string {
  const s = Math.round(Math.abs(n)).toLocaleString('en-US');
  return `${n < 0 ? '−' : ''}$${s}`;
}

/** Large dollar sums in the style of a railroad manual: $24.6m, $850k. */
export function formatDollarsCompact(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(1)}m`;
  if (a >= 10_000) return `${sign}$${Math.round(a / 1000)}k`;
  return `${sign}$${Math.round(a).toLocaleString('en-US')}`;
}
