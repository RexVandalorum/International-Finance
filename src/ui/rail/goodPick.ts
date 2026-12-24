import { useSyncExternalStore } from 'react';
import { GOODS, type Good } from '../../sim/rail/regionMarkets';

// What the Goods page and the map's price layer show, one of the goods or the
// wages, the same for both and kept in this browser.

export type RegionPick = Good | 'wages';
export const REGION_PICKS: RegionPick[] = [...GOODS, 'wages'];

const KEY = 'international-finance:rail:good';
const listeners = new Set<() => void>();

function read(): RegionPick {
  try {
    const g = localStorage.getItem(KEY) as RegionPick | null;
    if (g && REGION_PICKS.includes(g)) return g;
  } catch {
    // Nothing kept.
  }
  return 'grain';
}

let good = read();

export function pickGood(next: RegionPick): void {
  good = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useGood = (): RegionPick => useSyncExternalStore(subscribe, () => good);
