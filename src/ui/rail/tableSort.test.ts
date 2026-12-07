import { describe, expect, it } from 'vitest';
import { compareSort, nextSort, sortRows } from './tableSort';

describe('table sorting', () => {
  it('puts missing values last either way', () => {
    const rows = [{ v: 2 }, { v: undefined }, { v: 5 }, { v: 1 }];
    const val = (r: { v?: number }) => r.v;
    expect(sortRows(rows, { key: 'v', desc: false }, val).map((r) => r.v)).toEqual([1, 2, 5, undefined]);
    expect(sortRows(rows, { key: 'v', desc: true }, val).map((r) => r.v)).toEqual([5, 2, 1, undefined]);
  });
  it('keeps the listed order with no column and on ties', () => {
    const rows = ['b', 'a', 'c'];
    expect(sortRows(rows, { key: null, desc: false }, (r) => r)).toEqual(rows);
    expect(sortRows(rows, { key: 'x', desc: true }, () => 1)).toEqual(rows);
    expect(compareSort('a', 'b', false)).toBeLessThan(0);
  });
  it('steps through the sorts on clicks', () => {
    let s = nextSort({ key: null, desc: false }, 'price');
    expect(s).toEqual({ key: 'price', desc: true });
    s = nextSort(s, 'price');
    expect(s).toEqual({ key: 'price', desc: false });
    s = nextSort(s, 'name', true, true);
    expect(s).toEqual({ key: 'name', desc: false });
    s = nextSort(s, 'name', true, true);
    expect(s).toEqual({ key: 'name', desc: true });
    expect(nextSort(s, 'name', true, true)).toEqual({ key: null, desc: false });
  });
});
