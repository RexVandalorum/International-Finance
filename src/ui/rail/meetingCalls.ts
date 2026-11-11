import { useSyncExternalStore } from 'react';

// Whether the annual meetings of your roads call you in when they sit.
// Kept with the other preferences of the desk, and shared by every place that shows the box.

const KEY = 'international-finance:rail:meetings';
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

let calls = read();

function set(v: boolean): void {
  calls = v;
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    // Private windows keep nothing; the choice lasts the session.
  }
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useMeetingCalls(): [boolean, (v: boolean) => void] {
  return [useSyncExternalStore(subscribe, () => calls), set];
}
