import { useSyncExternalStore } from 'react';

// Windows sent to the dock. A minimised window leaves the map and waits on the
// dock as a chip with its title; a click on the chip brings it back.

export interface Parked {
  key: string;
  title: string;
  restore: () => void;
}

let parked: Parked[] = [];
const listeners = new Set<() => void>();
const tell = () => {
  for (const l of listeners) l();
};

/** Put a window on the dock, or bring its title up to date. */
export function park(p: Parked): void {
  const i = parked.findIndex((x) => x.key === p.key);
  if (i >= 0 && parked[i]!.title === p.title && parked[i]!.restore === p.restore) return;
  parked = i >= 0 ? parked.map((x, j) => (j === i ? p : x)) : [...parked, p];
  tell();
}

/** Take a window off the dock: it was restored or closed. */
export function unpark(key: string): void {
  if (!parked.some((x) => x.key === key)) return;
  parked = parked.filter((x) => x.key !== key);
  tell();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useParked(): Parked[] {
  return useSyncExternalStore(subscribe, () => parked);
}

export const parkedNow = (): Parked[] => parked;
