import { FREIGHTS } from './traffic';
import type { CarriedFlow, LocalStretches, MonthResult, Revenue, StretchKey } from './operations';
import type { Freight } from './types';

// What your roads carried, shipment by shipment, kept for the statistician. A
// month's traffic is worked out and thrown away, all but each road's largest
// flows, and it cannot be had again afterward. This keeps it for the roads you
// run: every lane of any size month by month for three years, with what it paid
// and what hauling it cost, the local business by stretch of line, and the
// year's totals after that. Lanes too small to matter are lumped by freight.
// Nothing here changes what a road earns.

/** Months kept in full, as many as a road's own monthly results. */
export const LANE_MONTHS = 36;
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

/** Tons or passengers carried, dollars earned, and dollars spent hauling it where that was kept. */
export type LaneSum = [volume: number, revenue: number, cost?: number];

export interface CarriageYear {
  year: number;
  /** Months of the year you ran the road. */
  months: number;
  revenue: Revenue;
  gross: number;
  runningCost: number;
  upkeep: number;
  /** Working expenses with what was settled besides, such as contracts with the works. Missing in older books. */
  expenses?: number;
  interest: number;
  net: number;
  lanes: Record<LaneKey, LaneSum>;
  /** The local business of each stretch of line, and what working all of it cost. Missing for years before these were kept. */
  local?: { r: Record<StretchKey, number>; c: number };
}

export interface CarriageBook {
  /** The months kept, oldest first. */
  months: [year: number, month: number][];
  /** Each lane's volume, dollars earned and dollars spent on hauling it in each of those months. */
  lanes: Record<LaneKey, { v: number[]; r: number[]; c?: number[] }>;
  /** The local business of each stretch of line in each of those months, and what working all of it cost. */
  local?: { r: Record<StretchKey, number[]>; c: number[] };
  /** The first month that has the hauling costs and the stretches. Months before it, in a game begun earlier, show none. */
  since?: [year: number, month: number];
  years: CarriageYear[];
}

/** Lanes under this share of the whole go in with the rest of their freight. */
function sift(lanes: Iterable<[LaneKey, LaneSum]>, least: number): Record<LaneKey, LaneSum> {
  const all = [...lanes];
  const floor = all.reduce((s, [, [, r]]) => s + r, 0) * least;
  const out: Record<LaneKey, LaneSum> = {};
  for (const [k, [v, r, c]] of all) {
    const key = r >= floor ? k : restKey(laneOf(k).freight);
    const row = (out[key] ??= c === undefined ? [0, 0] : [0, 0, 0]);
    row[0] += v;
    row[1] += r;
    if (c !== undefined) row[2] = (row[2] ?? 0) + c;
  }
  return out;
}

/** Whole dollars that add up to the whole sum rounded: each figure carries the fractions of those before it. */
function wholeDollars(): (x: number) => number {
  let sum = 0;
  let given = 0;
  return (x) => {
    sum += x;
    const out = Math.round(sum) - given;
    given += out;
    return out;
  };
}

/** Enter a road's month in its book. Mutates the books. */
export function keepCarriage(books: Record<string, CarriageBook>, road: string, flows: CarriedFlow[], results: MonthResult[], local?: LocalStretches): void {
  const now = results[results.length - 1];
  if (!now) return;
  const book = (books[road] ??= { months: [], lanes: {}, years: [] });
  const month = sift(flows.filter((f) => f.volume > 0).map((f) => [laneKey(f.from, f.to, f.freight), [f.volume, f.revenue, f.cost ?? 0]]), LEAST_MONTH);
  const n = book.months.length;
  const none = () => new Array<number>(n).fill(0);
  book.since ??= [now.year, now.month];
  book.months.push([now.year, now.month]);
  // The lanes of a freight come to its line in the accounts, to the dollar.
  const paid = Object.fromEntries(FREIGHTS.map((f) => [f, wholeDollars()])) as Record<Freight, (x: number) => number>;
  const spent = wholeDollars();
  for (const [k, [v, r, c]] of Object.entries(month)) {
    const lane = (book.lanes[k] ??= { v: none(), r: none(), c: none() });
    lane.v.push(Math.round(v));
    lane.r.push(paid[laneOf(k).freight](r));
    (lane.c ??= none()).push(spent(c ?? 0));
  }
  for (const lane of Object.values(book.lanes)) {
    lane.c ??= none();
    for (const row of [lane.v, lane.r, lane.c]) if (row.length <= n) row.push(0);
  }
  const line = (book.local ??= { r: {}, c: none() });
  line.c.push(spent(local?.cost ?? 0));
  const got = wholeDollars();
  for (const [k, part] of Object.entries(local?.parts ?? {})) (line.r[k] ??= none()).push(got(part * now.revenue.local));
  for (const row of Object.values(line.r)) if (row.length <= n) row.push(0);

  trim(book, now);
}

/** Drop the months more than three years old. A road you gave up and took again leaves a gap, so they go by their date. */
function trim(book: CarriageBook, now: { year: number; month: number }): void {
  const live = book.months.findIndex(([y, m]) => (now.year - y) * 12 + now.month - m < LANE_MONTHS);
  const drop = live < 0 ? book.months.length : live;
  if (!drop) return;
  book.months.splice(0, drop);
  for (const [k, lane] of Object.entries(book.lanes)) {
    for (const row of [lane.v, lane.r, lane.c]) row?.splice(0, drop);
    if (!lane.v.some((x) => x > 0)) delete book.lanes[k];
  }
  if (book.local) {
    book.local.c.splice(0, drop);
    for (const [k, row] of Object.entries(book.local.r)) {
      row.splice(0, drop);
      if (!row.some((x) => x > 0)) delete book.local.r[k];
    }
  }
}

/** At the year's end, once everything has been settled: add the year up in every road's book. Mutates the books. */
export function closeCarriageYear(books: Record<string, CarriageBook>, year: number, resultsOf: (road: string) => MonthResult[] | undefined): void {
  for (const [road, book] of Object.entries(books)) {
    const results = resultsOf(road);
    if (results && book.months.some(([y]) => y === year) && !book.years.some((y) => y.year === year)) book.years.push(yearOf(book, year, results));
    trim(book, { year, month: 12 });
  }
}

/** Whether the hauling costs and the stretches were kept for a month. */
export const costsKept = (book: Pick<CarriageBook, 'since'>, [year, month]: [number, number]): boolean =>
  !!book.since && year * 12 + month >= book.since[0] * 12 + book.since[1];

function yearOf(book: CarriageBook, year: number, results: MonthResult[]): CarriageYear {
  const at = book.months.flatMap(([y], i) => (y === year ? [i] : []));
  const kept = new Set(at.map((i) => book.months[i]![1]));
  const costed = at.every((i) => costsKept(book, book.months[i]!));
  const rows = results.filter((r) => r.year === year && kept.has(r.month));
  const total = (f: (r: MonthResult) => number) => rows.reduce((s, r) => s + f(r), 0);
  const over = (row: number[]) => at.reduce((s, i) => s + row[i]!, 0);
  const revenue: Revenue = { grain: 0, livestock: 0, coal: 0, merchandise: 0, passengers: 0, local: 0 };
  for (const k of [...FREIGHTS, 'local'] as const) {
    const x = total((r) => r.revenue[k] ?? 0);
    if (k !== 'iron' || x) revenue[k] = x;
  }
  const lanes = Object.entries(book.lanes)
    .map(([k, l]): [LaneKey, LaneSum] => [k, costed && l.c ? [over(l.v), over(l.r), over(l.c)] : [over(l.v), over(l.r)]])
    .filter(([, [v, r]]) => v > 0 || r > 0);
  return {
    year, months: rows.length, revenue, gross: total((r) => r.gross), runningCost: total((r) => r.runningCost), upkeep: total((r) => r.upkeep),
    expenses: total((r) => r.expenses), interest: total((r) => r.interest), net: total((r) => r.net), lanes: sift(lanes, LEAST_YEAR),
    ...(costed && book.local ? { local: { r: Object.fromEntries(Object.entries(book.local.r).map(([k, row]) => [k, over(row)] as const).filter(([, x]) => x > 0)), c: over(book.local.c) } } : {}),
  };
}
