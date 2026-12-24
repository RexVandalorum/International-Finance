import { useSyncExternalStore } from 'react';

// The player's own views of a table, each a name and the columns it shows, in
// the player's order. They are kept in this browser under the table's own key,
// beside a standard view that cannot be changed.

export interface TableView<T extends string = string> { id: string; name: string; cols: T[] }

export const MAX_TABLE_VIEWS = 8;

interface Store<T extends string> { views: TableView<T>[]; active: string }

/** The views kept in what storage held, without columns the table no longer has. */
export function readViews<T extends string>(raw: string | null, standard: TableView<T>, known: readonly T[]): Store<T> {
  try {
    const s = JSON.parse(raw ?? 'null') as Store<T> | null;
    if (s && Array.isArray(s.views)) {
      const views = s.views
        .filter((v) => v && typeof v.id === 'string' && v.id !== standard.id)
        .slice(0, MAX_TABLE_VIEWS)
        .map((v) => ({ id: v.id, name: String(v.name || 'My view').slice(0, 24), cols: [...new Set((Array.isArray(v.cols) ? v.cols : []).filter((c) => known.includes(c)))] }));
      return { views, active: views.some((v) => v.id === s.active) ? s.active : standard.id };
    }
  } catch {
    // It cannot be read: the standard view alone.
  }
  return { views: [], active: standard.id };
}

/** The views of one table: call it once, outside the component, and use the hook it gives. */
export function tableViews<T extends string>(storeKey: string, standard: TableView<T>, known: readonly T[], first: T[]) {
  const kept = () => {
    try {
      return localStorage.getItem(storeKey);
    } catch {
      return null;
    }
  };
  let store = readViews(kept(), standard, known);
  const listeners = new Set<() => void>();
  const save = (s: Store<T>) => {
    store = s;
    try {
      localStorage.setItem(storeKey, JSON.stringify(s));
    } catch {
      // Lasts for this visit.
    }
    for (const l of listeners) l();
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => { listeners.delete(l); };
  };
  return () => {
    const s = useSyncExternalStore(subscribe, () => store);
    return {
      views: s.views,
      view: s.views.find((v) => v.id === s.active) ?? standard,
      pick: (id: string) => save({ ...store, active: id }),
      add: () => {
        const id = `t${Date.now().toString(36)}`;
        save({ views: [...store.views, { id, name: `View ${store.views.length + 1}`, cols: first }], active: id });
      },
      change: (v: TableView<T>) => save({ ...store, views: store.views.map((x) => (x.id === v.id ? v : x)) }),
      remove: (id: string) => save({ views: store.views.filter((x) => x.id !== id), active: standard.id }),
    };
  };
}
