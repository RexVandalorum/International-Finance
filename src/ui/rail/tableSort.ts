import { useState } from 'react';

/** A table's sort: a column, or null for the order the rows come in. */
export interface TableSort { key: string | null; desc: boolean }

/** Compare two cells' sort values; a missing value goes last whichever way the column runs. */
export function compareSort(a: number | string | undefined, b: number | string | undefined, desc: boolean): number {
  const na = a === undefined || (typeof a === 'number' && Number.isNaN(a));
  const nb = b === undefined || (typeof b === 'number' && Number.isNaN(b));
  if (na || nb) return na === nb ? 0 : na ? 1 : -1;
  const d = typeof a === 'string' || typeof b === 'string' ? String(a).localeCompare(String(b)) : (a as number) - (b as number);
  return desc ? -d : d;
}

/** Sort rows by a column, keeping their own order where the values tie. */
export function sortRows<T>(rows: T[], sort: TableSort, value: (row: T, key: string) => number | string | undefined): T[] {
  if (!sort.key) return rows;
  const k = sort.key;
  return rows.map((r, i) => ({ r, i, v: value(r, k) })).sort((a, b) => compareSort(a.v, b.v, sort.desc) || a.i - b.i).map((x) => x.r);
}

/**
 * The next sort after a click on a column's head. Numbers start high first and text A to Z; a second
 * click turns it round. The name column steps from the listed order to A to Z, to Z to A, and back.
 */
export function nextSort(sort: TableSort, key: string, text = false, name = false): TableSort {
  if (sort.key !== key) return { key, desc: !text };
  if (name && sort.desc) return { key: null, desc: false };
  return { key, desc: !sort.desc };
}

/** A sort kept between visits under its own key. */
export function useTableSort(storeKey: string): [TableSort, (s: TableSort) => void] {
  const [sort, setState] = useState<TableSort>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(storeKey) ?? 'null') as TableSort | null;
      if (v && (v.key === null || typeof v.key === 'string') && typeof v.desc === 'boolean') return v;
    } catch {
      // Nothing kept.
    }
    return { key: null, desc: false };
  });
  const set = (s: TableSort) => {
    setState(s);
    try {
      localStorage.setItem(storeKey, JSON.stringify(s));
    } catch {
      // Lasts for this visit.
    }
  };
  return [sort, set];
}

/** The arrow after a sorted column's name. */
export const sortMark = (sort: TableSort, key: string) => (sort.key === key ? (sort.desc ? ' ▾' : ' ▴') : '');
export const ariaSort = (sort: TableSort, key: string) => (sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none') as 'ascending' | 'descending' | 'none';
