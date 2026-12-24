import type { CompanyState, RailGameState } from './railGame';

// A browser gives the game about five million characters to keep its saves in,
// and seventy years of half-yearly accounts for sixty railroads take one of
// them, most of it the names of the same eight fields. The accounts and the
// monthly results are saved with their fields named once, and the figures of
// each row after them in the same order.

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

/** The lists of each railroad that are kept this way. */
const LISTS = ['accounts', 'results'] as const;
type List = (typeof LISTS)[number];
export type PackedCompany = Omit<CompanyState, List> & { [K in List]?: CompanyState[K] | PackedRows };
export type PackedGame = Omit<RailGameState, 'companies'> & { companies: Record<string, PackedCompany> };

function eachRoad(companies: Row, change: (list: unknown) => unknown): Row {
  return Object.fromEntries(Object.entries(companies).map(([id, c]) => (isRecord(c) ? [id, { ...c, ...Object.fromEntries(LISTS.filter((k) => c[k] !== undefined).map((k) => [k, change(c[k])])) }] : [id, c])));
}

/** A game as it goes into a save. The game itself is not touched. */
export function packGame(state: RailGameState): PackedGame {
  const companies = eachRoad(state.companies as unknown as Row, (list) => (Array.isArray(list) && list.length > 1 ? packRows(list as object[]) : list));
  return { ...state, companies: companies as unknown as PackedGame['companies'] };
}

/** A game as it comes out of one, whether it was saved packed or before there was packing. */
export function unpackGame(value: unknown): unknown {
  return isRecord(value) && isRecord(value.companies) ? { ...value, companies: eachRoad(value.companies, unpackRows) } : value;
}
