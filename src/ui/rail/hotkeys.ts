import { useSyncExternalStore } from 'react';

// The number keys along the top row are the player's own: each may be set to
// open one railroad's window or to show one view of the share list.

export type KeyTarget = { kind: 'railroad'; id: string } | { kind: 'view'; id: string };
export type Hotkeys = Partial<Record<string, KeyTarget>>;

export const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const KEY = 'international-finance:rail:hotkeys';
const listeners = new Set<() => void>();

function read(): Hotkeys {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Hotkeys;
    const out: Hotkeys = {};
    for (const d of DIGITS) {
      const t = raw?.[d];
      if (t && (t.kind === 'railroad' || t.kind === 'view') && typeof t.id === 'string') out[d] = { kind: t.kind, id: t.id };
    }
    return out;
  } catch {
    return {};
  }
}

let keys = read();

/** Give a number key a target, or take it away with null. A target holds one key at a time. */
export function assignKey(digit: string, target: KeyTarget | null): void {
  const next: Hotkeys = {};
  for (const d of DIGITS) {
    const t = keys[d];
    if (t && d !== digit && !(target && t.kind === target.kind && t.id === target.id)) next[d] = t;
  }
  if (target && DIGITS.includes(digit)) next[digit] = target;
  keys = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(keys));
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}

/** The number key a target holds, or ''. */
export function keyOf(all: Hotkeys, target: KeyTarget): string {
  return DIGITS.find((d) => all[d]?.kind === target.kind && all[d]?.id === target.id) ?? '';
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useHotkeys(): Hotkeys {
  return useSyncExternalStore(subscribe, () => keys);
}

export const hotkeysNow = (): Hotkeys => keys;
