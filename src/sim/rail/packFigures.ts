import type { CarriageBook, CarriageYear, LaneKey, LaneSum } from './carriage';

// How figures are written down in a save. A list of rows names its fields once.
// The freight books of three years, lane by lane, would be most of what a long
// game has to save, so each lane's months are one short string in place of a
// list of numbers, and the closed years name each lane once.

export interface PackedRows {
  /** Names, with a dot where a field is itself a record. */
  fields: string[];
  rows: unknown[][];
}

type Row = Record<string, unknown>;
const isRecord = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Rows of figures with their fields named once. A field that a row lacks is null. */
export function packRows(rows: readonly object[]): PackedRows {
  const at = new Map<string, number>();
  const place = (name: string) => at.get(name) ?? (at.set(name, at.size), at.size - 1);
  const out = rows.map((row) => {
    const line: unknown[] = [];
    for (const [k, v] of Object.entries(row)) {
      if (v === undefined) continue;
      if (isRecord(v)) for (const [k2, v2] of Object.entries(v)) line[place(`${k}.${k2}`)] = v2;
      else line[place(k)] = v;
    }
    return line;
  });
  for (const line of out) for (let i = 0; i < at.size; i++) line[i] ??= null;
  return { fields: [...at.keys()], rows: out };
}

/** The rows again, or what was given where it is not packed. The save's validator has the last word on either. */
export function unpackRows(value: unknown): unknown {
  if (!isRecord(value) || !Array.isArray(value.fields) || !Array.isArray(value.rows)) return value;
  const names = value.fields.map((f) => String(f).split('.'));
  if (names.some((n) => n.length > 2 || n.includes('__proto__'))) return value;
  return value.rows.map((line: unknown) => {
    const row: Row = {};
    if (!Array.isArray(line)) return row;
    names.forEach(([k, k2], i) => {
      const v: unknown = line[i];
      if (v === null || v === undefined) return;
      if (k2 === undefined) row[k!] = v;
      else (isRecord(row[k!]) ? (row[k!] as Row) : (row[k!] = {} as Row))[k2] = v;
    });
    return row;
  });
}

const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...DIGITS].map((c, i) => [c, i]));
const NOTHING = '.';

/** A whole number as digits of 32, smallest first, with every digit but the last marked to say that more follow. */
function digits(n: number): string {
  let out = '';
  for (let x = n; ; x = Math.floor(x / 32)) {
    if (x < 32) return out + DIGITS[x]!;
    out += DIGITS[32 + (x % 32)]!;
  }
}

/** Whole numbers of nought or more as a string, a run of noughts as its length. Anything else is given back as it came. */
export function packFigures(row: readonly number[]): string | readonly number[] {
  if (!row.every((n) => Number.isSafeInteger(n) && n >= 0)) return row;
  let out = '';
  for (let i = 0; i < row.length; i++) {
    let run = 0;
    while (row[i + run] === 0) run++;
    if (run > 2) {
      out += NOTHING + digits(run);
      i += run - 1;
    } else out += digits(row[i]!);
  }
  return out;
}

/** The numbers again. A string that is no such row gives undefined. */
export function unpackFigures(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const out: number[] = [];
  let run = false;
  let n = 0;
  let unit = 1;
  for (const c of value) {
    if (c === NOTHING && unit === 1 && !run) { run = true; continue; }
    const d = VALUE.get(c);
    if (d === undefined) return undefined;
    n += (d % 32) * unit;
    unit *= 32;
    if (d >= 32) continue;
    if (n > 1e6 && run) return undefined;
    if (run) for (let k = 0; k < n; k++) out.push(0);
    else out.push(n);
    run = false;
    n = 0;
    unit = 1;
  }
  return unit === 1 && !run ? out : undefined;
}

const each = (r: Row, change: (v: unknown) => unknown): Row => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, change(v)]));
const lines = (rows: readonly (readonly number[])[]): unknown[] => rows.map(packFigures);

/** A road's freight book as it goes into a save. */
export function packBook(book: CarriageBook): Row {
  const { lanes, local, years, ...rest } = book;
  const names = [...new Set(years.flatMap((y) => Object.keys(y.lanes)))];
  const stretches = [...new Set(years.flatMap((y) => Object.keys(y.local?.r ?? {})))];
  return {
    ...rest,
    lanes: Object.fromEntries(Object.entries(lanes).map(([k, l]) => [k, lines(l.c ? [l.v, l.r, l.c] : [l.v, l.r])])),
    ...(local ? { local: { r: each(local.r, (row) => packFigures(row as number[])), c: packFigures(local.c) } } : {}),
    years: !years.length ? [] : {
      heads: packRows(years.map(({ lanes: _, local: along, ...head }) => ({ ...head, ...(along ? { localCost: along.c } : {}) }))),
      lanes: Object.fromEntries(names.map((k) => [k, lines([0, 1, 2].map((i) => years.map((y) => y.lanes[k]?.[i] ?? 0)))])),
      ...(stretches.length ? { local: Object.fromEntries(stretches.map((k) => [k, packFigures(years.map((y) => y.local?.r[k] ?? 0))])) } : {}),
    },
  };
}

/** The book again, or what was given where it is not packed. The save's validator has the last word on either. */
export function unpackBook(value: unknown): unknown {
  if (!isRecord(value) || !isRecord(value.lanes)) return value;
  const lanes = each(value.lanes, (l) => {
    if (!Array.isArray(l)) return l;
    const [v, r, c] = l.map(unpackFigures);
    return { v, r, ...(l.length > 2 ? { c } : {}) };
  });
  const local = isRecord(value.local) && isRecord(value.local.r) ? { r: each(value.local.r, unpackFigures), c: unpackFigures(value.local.c) } : value.local;
  return { ...value, lanes, ...(local === undefined ? {} : { local }), years: unpackYears(value.years) };
}

function unpackYears(value: unknown): unknown {
  if (!isRecord(value) || !isRecord(value.lanes)) return value;
  const heads = unpackRows(value.heads);
  if (!Array.isArray(heads)) return value;
  const rows = Object.entries(value.lanes).map(([k, l]) => [k, Array.isArray(l) ? l.map(unpackFigures) : []] as [LaneKey, number[][]]);
  const along = Object.entries(isRecord(value.local) ? value.local : {}).map(([k, row]) => [k, unpackFigures(row)] as [string, number[]]);
  return (heads as Row[]).map(({ localCost, ...head }, i) => {
    const costed = localCost !== undefined;
    const lanes = rows.flatMap(([k, [v, r, c]]): [LaneKey, LaneSum][] => {
      const sum: LaneSum = [v?.[i] ?? 0, r?.[i] ?? 0];
      if (!sum[0] && !sum[1]) return [];
      return [[k, costed ? [sum[0], sum[1], c?.[i] ?? 0] : sum]];
    });
    const year: Row = { ...head, lanes: Object.fromEntries(lanes) };
    if (costed) year.local = { r: Object.fromEntries(along.flatMap(([k, row]) => (row?.[i] ? [[k, row[i]]] : []))), c: localCost };
    return year as unknown as CarriageYear;
  });
}
