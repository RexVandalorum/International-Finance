import { useSyncExternalStore } from 'react';
import { GOODS, type Good } from '../../sim/rail/regionMarkets';

// The good the Goods page and the map's price layer show, the same for both
// and kept in this browser.

const KEY = 'international-finance:rail:good';
const listeners = new Set<() => void>();

function read(): Good {
  try {
    const g = localStorage.getItem(KEY) as Good | null;
    if (g && GOODS.includes(g)) return g;
  } catch {
    // Nothing kept.
  }
  return 'grain';
}

let good = read();

export function pickGood(next: Good): void {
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

export const useGood = (): Good => useSyncExternalStore(subscribe, () => good);
