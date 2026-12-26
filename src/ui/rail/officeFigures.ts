import { coin } from '../../sim/rail/money';
import type { Unit } from '../../sim/rail/officeBooks';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';

// How the Office writes a figure, by what it is counted in.

const minus = (s: string) => s.replace('-', '−');
export const count = (n: number): string => minus(Math.round(n).toLocaleString('en-US'));
/** A price or a charge for one of something, to the cent. */
export const toTheCent = (n: number): string => `${n < 0 ? '−' : ''}${coin(Math.abs(n), 2)}`;
const part = (digits: number) => (n: number) => minus(formatPct(n, digits));
const compact = (n: number): string => {
  const a = Math.abs(n);
  return minus(a >= 1_000_000 ? `${Math.round(n / 100_000) / 10}m` : a >= 10_000 ? `${Math.round(n / 1000)}k` : count(n));
};

export const SAY: Record<Unit, (n: number) => string> = { money: formatDollars, price: toTheCent, tons: count, count, usual: part(1), share: part(1) };
/** The same on the scale of a picture, where there is little room. */
export const SHORT: Record<Unit, (n: number) => string> = { money: formatDollarsCompact, price: toTheCent, tons: compact, count: compact, usual: part(0), share: part(0) };
/** With more places, for a scale whose steps would read alike. */
export const FINE: Record<Unit, (n: number) => string> = { ...SAY, price: (n) => `${n < 0 ? '−' : ''}${coin(Math.abs(n), 3)}`, usual: part(1), share: part(1) };
/** Less than this is written as nothing. */
export const LEAST: Record<Unit, number> = { money: 0.5, price: 0.005, tons: 0.5, count: 0.5, usual: 0.0005, share: 0.0005 };
/** A change with its sign. */
export const signed = (unit: Unit, n: number): string => `${n >= LEAST[unit] ? '+' : ''}${SAY[unit](n)}`;
