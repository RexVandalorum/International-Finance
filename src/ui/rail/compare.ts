import { useSyncExternalStore } from 'react';

// The railroads set side by side in the Compare window, kept in this browser.

/** Most roads the window sets side by side. */
export const MAX_COMPARE = 4;
const KEY = 'international-finance:rail:compare';
export interface CompareState { ids: string[]; open: boolean }
const listeners = new Set<() => void>();

function read(): CompareState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as CompareState | null;
    if (raw && Array.isArray(raw.ids)) return { ids: raw.ids.filter((x) => typeof x === 'string').slice(0, MAX_COMPARE), open: !!raw.open };
  } catch {
    // Nothing kept.
  }
  return { ids: [], open: false };
}

let state = read();

function set(next: CompareState): void {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useCompare = (): CompareState => useSyncExternalStore(subscribe, () => state);
export const compareNow = (): CompareState => state;

/** Add a road and show the window, or take it out if it is there. The oldest gives way past the limit. */
export function toggleCompare(id: string): void {
  if (state.ids.includes(id)) set({ ...state, ids: state.ids.filter((x) => x !== id) });
  else set({ ids: [...state.ids, id].slice(-MAX_COMPARE), open: true });
}

export function addCompare(id: string): void {
  if (!state.ids.includes(id)) set({ ids: [...state.ids, id].slice(-MAX_COMPARE), open: true });
}

export function removeCompare(id: string): void {
  set({ ...state, ids: state.ids.filter((x) => x !== id) });
}

export function showCompare(open: boolean): void {
  set({ ...state, open });
}
