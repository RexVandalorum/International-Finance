import type { Baron } from './types';

/** Whether a baron has yet to come to the Street: before his year, or before his month in it. */
export function notYetArrived(b: Pick<Baron, 'arrives' | 'arrivesMonth'>, year: number, month: number): boolean {
  if (!b.arrives) return false;
  return year < b.arrives || (year === b.arrives && month < (b.arrivesMonth ?? 1));
}
