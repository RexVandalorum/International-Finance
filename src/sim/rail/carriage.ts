import { FREIGHTS } from './traffic';
import type { CarriedFlow, MonthResult, Revenue } from './operations';
import type { Freight } from './types';

// What your roads carried, shipment by shipment, kept for the statistician. A
// month's traffic is worked out and thrown away, all but each road's largest
// flows, and it cannot be had again afterward. This keeps it for the roads you
// run: every lane of any size month by month for a little over a year, and the
// year's totals after that. Lanes too small to matter are lumped by freight.
// Nothing here changes what a road earns.

/** Months kept in full: a year, and the same month of the year before. */
export const LANE_MONTHS = 13;
/** The least share of a road's month, or of its year, a lane brings in to be kept by itself. */
const LEAST_MONTH = 0.0015;
const LEAST_YEAR = 0.003;

/** One lane of freight: "from>to>freight", or ">>freight" for the small ones together. */
export type LaneKey = string;
export const laneKey = (from: string, to: string, freight: Freight): LaneKey => `${from}>${to}>${freight}`;
export const restKey = (freight: Freight): LaneKey => `>>${freight}`;

/** A lane's key taken apart. The small lanes of a freight have no towns. */
export function laneOf(key: LaneKey): { from?: string; to?: string; freight: Freight } {
  const [from, to, freight] = key.split('>') as [string, string, Freight];
  return from ? { from, to, freight } : { freight };
}

export interface CarriageYear {
  year: number;
  /** Months of the year you ran the road. */
  months: number;
  revenue: Revenue;
  gross: number;
  runningCost: number;
  upkeep: number;
  interest: number;
  net: number;
  /** Tons or passengers carried, and dollars earned. */
  lanes: Record<LaneKey, [volume: number, revenue: number]>;
}

export interface CarriageBook {
  /** The months kept, oldest first. */
  months: [year: number, month: number][];
  /** Each lane's volume and dollars in each of those months. */
  lanes: Record<LaneKey, { v: number[]; r: number[] }>;
  years: CarriageYear[];
}

/** Lanes under this share of the whole go in with the rest of their freight. */
function sift(lanes: Iterable<[LaneKey, [number, number]]>, least: number): Record<LaneKey, [number, number]> {
  const all = [...lanes];
  const floor = all.reduce((s, [, [, r]]) => s + r, 0) * least;
  const out: Record<LaneKey, [number, number]> = {};
  for (const [k, [v, r]] of all) {
    const key = r >= floor ? k : restKey(laneOf(k).freight);
    const row = (out[key] ??= [0, 0]);
    row[0] += v;
    row[1] += r;
  }
  return out;
}

/** Enter a road's month in its book. Mutates the books. */
export function keepCarriage(books: Record<string, CarriageBook>, road: string, flows: CarriedFlow[], results: MonthResult[]): void {
  const now = results[results.length - 1];
  if (!now) return;
  const book = (books[road] ??= { months: [], lanes: {}, years: [] });
  const month = sift(flows.filter((f) => f.volume > 0).map((f) => [laneKey(f.from, f.to, f.freight), [f.volume, f.revenue]]), LEAST_MONTH);
  const n = book.months.length;
  book.months.push([now.year, now.month]);
  for (const [k, [v, r]] of Object.entries(month)) {
    const lane = (book.lanes[k] ??= { v: new Array<number>(n).fill(0), r: new Array<number>(n).fill(0) });
    lane.v.push(Math.round(v));
    lane.r.push(Math.round(r));
  }
  for (const lane of Object.values(book.lanes)) if (lane.v.length <= n) { lane.v.push(0); lane.r.push(0); }

  if (now.month === 12) closeYear(book, now.year, results);

  // A road you gave up and took again leaves a gap, so the old months go by their date.
  const age = ([y, m]: [number, number]) => (now.year - y) * 12 + now.month - m;
  const drop = book.months.findIndex((d) => age(d) < LANE_MONTHS);
  if (drop > 0) {
    book.months.splice(0, drop);
    for (const [k, lane] of Object.entries(book.lanes)) {
      lane.v.splice(0, drop);
      lane.r.splice(0, drop);
      if (!lane.v.some((x) => x > 0)) delete book.lanes[k];
    }
  }
}

/** Add up the year just ended. */
function closeYear(book: CarriageBook, year: number, results: MonthResult[]): void {
  const at = book.months.flatMap(([y], i) => (y === year ? [i] : []));
  const kept = new Set(at.map((i) => book.months[i]![1]));
  const rows = results.filter((r) => r.year === year && kept.has(r.month));
  const total = (f: (r: MonthResult) => number) => rows.reduce((s, r) => s + f(r), 0);
  const revenue: Revenue = { grain: 0, livestock: 0, coal: 0, merchandise: 0, passengers: 0, local: 0 };
  for (const k of [...FREIGHTS, 'local'] as const) {
    const x = total((r) => r.revenue[k] ?? 0);
    if (k !== 'iron' || x) revenue[k] = x;
  }
  const lanes = Object.entries(book.lanes).map(([k, l]): [LaneKey, [number, number]] => [k, [at.reduce((s, i) => s + l.v[i]!, 0), at.reduce((s, i) => s + l.r[i]!, 0)]]).filter(([, [v]]) => v > 0);
  book.years.push({
    year, months: rows.length, revenue, gross: total((r) => r.gross), runningCost: total((r) => r.runningCost), upkeep: total((r) => r.upkeep),
    interest: total((r) => r.interest), net: total((r) => r.net), lanes: sift(lanes, LEAST_YEAR),
  });
}
