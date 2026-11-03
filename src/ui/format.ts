const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDate(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPounds(n: number): string {
  const digits = Math.abs(n) >= 1000 ? 0 : 2;
  const s = Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${n < 0 ? '−' : ''}£${s}`;
}
