import { packBook, packRows, unpackBook, unpackRows, type PackedRows } from './packFigures';
import type { CarriageBook } from './carriage';
import type { CompanyState, RailGameState } from './railGame';

// A browser gives the game about five million characters to keep its saves in,
// and seventy years of half-yearly accounts for sixty railroads take one of
// them, most of it the names of the same eight fields. The accounts and the
// monthly results are saved with their fields named once, and the figures of
// each row after them in the same order. The freight books go through
// packFigures.ts.

export { packRows, unpackRows, type PackedRows };

type Row = Record<string, unknown>;
const isRecord = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The lists of each railroad that are kept this way. */
const LISTS = ['accounts', 'results'] as const;
type List = (typeof LISTS)[number];
export type PackedCompany = Omit<CompanyState, List> & { [K in List]?: CompanyState[K] | PackedRows };
export type PackedGame = Omit<RailGameState, 'companies' | 'carriage'> & { companies: Record<string, PackedCompany>; carriage?: unknown };

function eachRoad(companies: Row, change: (list: unknown) => unknown): Row {
  return Object.fromEntries(Object.entries(companies).map(([id, c]) => (isRecord(c) ? [id, { ...c, ...Object.fromEntries(LISTS.filter((k) => c[k] !== undefined).map((k) => [k, change(c[k])])) }] : [id, c])));
}

/** A game as it goes into a save. The game itself is not touched. */
export function packGame(state: RailGameState): PackedGame {
  const companies = eachRoad(state.companies as unknown as Row, (list) => (Array.isArray(list) && list.length > 1 ? packRows(list as object[]) : list));
  const carriage = state.carriage && Object.fromEntries(Object.entries(state.carriage).map(([id, book]) => [id, packBook(book as CarriageBook)]));
  return { ...state, companies: companies as unknown as PackedGame['companies'], ...(carriage ? { carriage } : {}) };
}

/** A game as it comes out of one, whether it was saved packed or before there was packing. */
export function unpackGame(value: unknown): unknown {
  if (!isRecord(value) || !isRecord(value.companies)) return value;
  const carriage = isRecord(value.carriage) ? Object.fromEntries(Object.entries(value.carriage).map(([id, book]) => [id, unpackBook(book)])) : value.carriage;
  return { ...value, companies: eachRoad(value.companies, unpackRows), ...(carriage === undefined ? {} : { carriage }) };
}
