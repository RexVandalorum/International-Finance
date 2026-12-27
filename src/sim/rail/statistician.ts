import { costsKept, laneOf, restKey, type CarriageBook, type LaneKey } from './carriage';
import { PLAYER } from './control';
import { costBreakdown, departmentLabel, type CostBreakdown, type Department } from './costs';
import { isBritain } from './era';
import type { Network } from './network';
import type { MonthResult, RevenueSource, StretchKey } from './operations';
import type { Carried } from './officeBands';
import { baronsPage } from './officeBarons';
import { countryPage } from './officeCountry';
import { fortuneCrumbs, fortunePage } from './officeFortune';
import { besidesOf, doorsOf, isYours, officeRoads, otherRoads, printedResults, roadFacts, roadParts, runBy, runName, runParts, shelfFacts } from './officeRoads';
import { at, LONG, monthLabel, monthsLabel, type Extra, type Figures, type OfficePage, type OfficeView, type Part, type Period, type SplitId, type Step, type TrendPoint } from './officeBooks';
import { MONTH_NAMES, type RailGameState } from './railGame';
import { FREIGHT_LABEL, FREIGHTS } from './traffic';
import type { Freight } from './types';

// The Statistician's Office: any figure of your own money, of a road or of the
// country, and what it is made of, down to one lane of freight in one month.
// This file has the roads, officeFortune.ts your money, officeBarons.ts the
// barons and officeCountry.ts the markets and the towns. A page is a place on a path
// (the Erie, its gross earnings, coal, Scranton to New York), over a period,
// split one way or another. It reads the road's accounts and its freight book
// and works nothing out that they do not hold. A road that is not yours has only
// the accounts it prints, and no freight book. The parts of every page add up
// to the page itself, and a part opened gives the same figure again as a page
// of its own. Nothing here is kept or changes the game.

// ---- The books of a road ----

/** One month of a road, or one whole year of it where only the year is kept. */
interface Cell {
  year: number;
  month?: number;
  gross: number;
  expenses: number;
  interest: number;
  net: number;
  /** Rows for the expense account, where the running costs and the upkeep are known. */
  row?: MonthResult;
  /** What each source brought in, where it is known. */
  revenue?: Partial<Record<RevenueSource, number>>;
  /** The freight book, where the road was yours, and which month or year of it. */
  book?: { of: CarriageBook; month: number } | { of: CarriageBook; year: number };
}

/** A road's freight book is open to you only while you run it. */
const bookOf = (game: RailGameState, road: string): CarriageBook | undefined => (isYours(game, road) ? game.carriage?.[road] : undefined);

/** Every month a road's results cover, by month. */
function monthCells(game: RailGameState, road: string): Map<number, Cell> {
  const book = bookOf(game, road);
  const where = new Map((book?.months ?? []).map(([year, month], i) => [at({ year, month }), i]));
  return new Map(printedResults(game, road).map((r) => {
    const i = where.get(at(r));
    return [at(r), { year: r.year, month: r.month, gross: r.gross, expenses: r.expenses, interest: r.interest, net: r.net, row: r, revenue: r.revenue, ...(i !== undefined ? { book: { of: book!, month: i } } : {}) }];
  }));
}

/** A year that has gone out of the monthly books: from the freight book's own total where you had the road all year, or else from its half-yearly accounts. */
function yearCell(game: RailGameState, road: string, year: number): Cell | undefined {
  const book = bookOf(game, road);
  const i = book?.years.findIndex((y) => y.year === year) ?? -1;
  const halves = (game.companies[road]?.accounts ?? []).filter((a) => a.year === year);
  const total = (f: (a: (typeof halves)[number]) => number) => halves.reduce((s, a) => s + f(a), 0);
  if (i >= 0) {
    const y = book!.years[i]!;
    const own = y.months >= halves.length * 6;
    const expenses = y.expenses ?? y.gross - y.interest - y.net;
    const row: MonthResult = { year, month: 12, revenue: y.revenue, gross: y.gross, runningCost: y.runningCost, upkeep: y.upkeep, expenses, interest: y.interest, net: y.net, tonMiles: 0, passengerMiles: 0 };
    if (own) return { year, gross: y.gross, expenses, interest: y.interest, net: y.net, row, revenue: y.revenue, book: { of: book!, year: i } };
    return { year, gross: total((a) => a.gross), expenses: total((a) => a.expenses), interest: total((a) => a.interest), net: total((a) => a.net), book: { of: book!, year: i } };
  }
  if (!halves.length) return undefined;
  return { year, gross: total((a) => a.gross), expenses: total((a) => a.expenses), interest: total((a) => a.interest), net: total((a) => a.net) };
}

interface Span {
  cells: Cell[];
  /** The books hold all of the period asked for. */
  whole: boolean;
}

/** The first and last months in a road's results. */
function bounds(game: RailGameState, road: string): [number, number] | undefined {
  const r = game.companies[road]?.results;
  return r?.length ? [at(r[0]!), at(r.at(-1)!)] : undefined;
}

function yearsOf(game: RailGameState, road: string): number[] {
  const c = game.companies[road];
  const years = new Set<number>([...(c?.accounts ?? []).map((a) => a.year), ...(c?.results ?? []).map((r) => r.year), ...(bookOf(game, road)?.years ?? []).map((y) => y.year)]);
  return [...years].sort((a, b) => a - b);
}

/** A year from its months where the results still hold as many of them as there ever were, or else as one cell. */
function cellsOfYear(game: RailGameState, road: string, year: number, months = monthCells(game, road)): Cell[] {
  const kept = [...months.values()].filter((c) => c.year === year);
  const halves = (game.companies[road]?.accounts ?? []).filter((a) => a.year === year).length;
  if (kept.length >= halves * 6 && kept.length) return kept;
  const one = yearCell(game, road, year);
  return one ? [one] : kept;
}

function spanOf(game: RailGameState, road: string, period: Period): Span {
  const months = monthCells(game, road);
  if (period.unit === 'all') return { cells: yearsOf(game, road).flatMap((y) => cellsOfYear(game, road, y, months)), whole: true };
  if (period.unit === 'one') return { cells: cellsOfYear(game, road, period.year, months), whole: true };
  const b = bounds(game, road);
  if (!b) return { cells: [], whole: false };
  const end = period.end ?? b[1];
  const n = LONG[period.unit];
  const cells = Array.from({ length: n }, (_, i) => months.get(end - n + 1 + i)).filter((c): c is Cell => !!c);
  return { cells, whole: cells.length === n };
}

/** The same span moved back, when the books hold all of it. */
function shifted(game: RailGameState, road: string, period: Period, by: 'before' | 'lastYear'): Span | undefined {
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') {
    if (!yearsOf(game, road).includes(period.year - 1)) return undefined;
    const now = cellsOfYear(game, road, period.year);
    const then = cellsOfYear(game, road, period.year - 1);
    // A year still running is set beside no more of the last one than there has been of it.
    const part = now.every((c) => c.month !== undefined) && now.length < 12 ? then.filter((c) => c.month !== undefined && now.some((x) => x.month === c.month)) : then;
    return part.length && (part === then || part.length === now.length) ? { cells: part, whole: true } : undefined;
  }
  const b = bounds(game, road);
  if (!b) return undefined;
  const span = spanOf(game, road, { unit: period.unit, end: (period.end ?? b[1]) - (by === 'before' ? LONG[period.unit] : 12) });
  return span.whole ? span : undefined;
}

/** The period one length earlier or later, when there is one in the books of the roads given. */
export function stepPeriod(game: RailGameState, roads: string[], period: Period, by: -1 | 1): Period | undefined {
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') {
    const year = period.year + by;
    return roads.some((r) => yearsOf(game, r).includes(year)) ? { unit: 'one', year } : undefined;
  }
  const all = roads.map((r) => bounds(game, r)).filter((b): b is [number, number] => !!b);
  if (!all.length) return undefined;
  const [first, last] = [Math.min(...all.map((b) => b[0])), Math.max(...all.map((b) => b[1]))];
  const n = LONG[period.unit];
  const end = (period.end ?? last) + by * n;
  if (end - n + 1 < first || end > last) return undefined;
  return end === last ? { unit: period.unit } : { unit: period.unit, end };
}

/** A period in words, as far as the books go. */
export function periodLabel(game: RailGameState, roads: string[], period: Period): string {
  if (period.unit === 'one') return String(period.year);
  const spans = roads.map((r) => spanOf(game, r, period).cells).filter((c) => c.length);
  if (!spans.length) return '';
  if (period.unit === 'all') {
    const years = spans.flat().map((c) => c.year);
    const [a, b] = [Math.min(...years), Math.max(...years)];
    return a === b ? String(a) : `${a} to ${b}`;
  }
  const ends = spans.flat().map((c) => at({ year: c.year, month: c.month ?? 12 }));
  const [a, b] = [Math.min(...ends), Math.max(...ends)];
  return monthsLabel(a, b);
}

// ---- Adding them up ----

interface Lane { v: number; r: number; c: number }

interface Sums {
  cells: Cell[];
  gross: number;
  expenses: number;
  interest: number;
  net: number;
  /** By source, for the months that have it. */
  revenue: Partial<Record<RevenueSource, number>>;
  /** Every month has its receipts by source. */
  sources: boolean;
  lanes: Map<LaneKey, Lane>;
  local: { r: Map<StretchKey, number>; c: number };
  /** Every month is in the freight book. */
  booked: boolean;
  /** Every month in the freight book has its hauling costs and its stretches of line. */
  costed: boolean;
  /** Settled with the works after the month closed, where the months say. */
  settled: number;
  /** Every month has its running costs and upkeep apart. */
  worked: boolean;
}

function sumsOf(cells: Cell[]): Sums {
  const s: Sums = {
    cells, gross: 0, expenses: 0, interest: 0, net: 0, revenue: {}, sources: cells.length > 0, lanes: new Map(), local: { r: new Map(), c: 0 },
    booked: cells.length > 0, costed: cells.length > 0, settled: 0, worked: cells.length > 0,
  };
  const lane = (k: LaneKey, v: number, r: number, c: number) => {
    if (!v && !r && !c) return;
    const row = s.lanes.get(k);
    if (row) { row.v += v; row.r += r; row.c += c; } else s.lanes.set(k, { v, r, c });
  };
  for (const cell of cells) {
    s.gross += cell.gross;
    s.expenses += cell.expenses;
    s.interest += cell.interest;
    s.net += cell.net;
    if (cell.revenue) for (const [k, x] of Object.entries(cell.revenue) as [RevenueSource, number][]) s.revenue[k] = (s.revenue[k] ?? 0) + x;
    else s.sources = false;
    if (cell.row) {
      // The three are rounded each by itself, so a dollar a month is no settlement.
      const settled = cell.row.expenses - cell.row.runningCost - cell.row.upkeep;
      if (Math.abs(settled) > (cell.month ? 1 : 12)) s.settled += settled;
    }
    else s.worked = false;
    const book = cell.book;
    if (!book) { s.booked = false; s.costed = false; continue; }
    if ('month' in book) {
      const i = book.month;
      for (const [k, l] of Object.entries(book.of.lanes)) lane(k, l.v[i]!, l.r[i]!, l.c?.[i] ?? 0);
      if (costsKept(book.of, book.of.months[i]!) && book.of.local) {
        s.local.c += book.of.local.c[i]!;
        for (const [k, row] of Object.entries(book.of.local.r)) if (row[i]) s.local.r.set(k, (s.local.r.get(k) ?? 0) + row[i]!);
      } else s.costed = false;
    } else {
      const y = book.of.years[book.year]!;
      for (const [k, [v, r, c]] of Object.entries(y.lanes)) lane(k, v, r, c ?? 0);
      if (y.local) {
        s.local.c += y.local.c;
        for (const [k, r] of Object.entries(y.local.r)) s.local.r.set(k, (s.local.r.get(k) ?? 0) + r);
      } else s.costed = false;
      if (!cell.row) { s.booked = false; s.costed = false; }
    }
  }
  return s;
}

// ---- One figure ----

const traffic = (earned: number, cost: number | undefined, spending: boolean, tons?: number, riders?: number): Figures => ({
  main: spending ? cost ?? 0 : earned, earned, ...(cost !== undefined ? { cost, cleared: earned - cost } : {}), ...(tons ? { tons } : {}), ...(riders ? { riders } : {}),
});

interface Where {
  road?: string;
  account?: 'gross' | 'expenses' | 'interest';
  freight?: Freight;
  local?: boolean;
  stretch?: StretchKey;
  from?: string;
  to?: string;
  lane?: LaneKey;
  standing?: boolean;
  settled?: boolean;
  dept?: Department;
  cost?: string;
}

/** A path as what it picks out. Goods, a sending town and a receiving town together are one lane. */
function whereIs(path: Step[]): Where {
  const w: Where = {};
  for (const s of path) {
    switch (s.k) {
      case 'road': w.road = s.id; break;
      case 'gross': case 'expenses': case 'interest': w.account = s.k; break;
      case 'freight': w.freight = s.id; break;
      case 'local': w.local = true; break;
      case 'stretch': w.stretch = s.id; break;
      case 'from': w.from = s.id; break;
      case 'to': w.to = s.id; break;
      case 'lane': w.lane = s.id; break;
      case 'standing': w.standing = true; break;
      case 'settled': w.settled = true; break;
      case 'dept': w.dept = s.id; break;
      case 'cost': w.cost = s.id; break;
      default: break;
    }
  }
  return w;
}

const inWhere = (w: Where, k: LaneKey): boolean => {
  if (w.lane !== undefined) return k === w.lane;
  const l = laneOf(k);
  return (!w.freight || l.freight === w.freight) && (!w.from || l.from === w.from) && (!w.to || l.to === w.to);
};
const ofLanes = (s: Sums, w: Where, spending: boolean): Figures => {
  let r = 0, c = 0, tons = 0, riders = 0;
  for (const [k, l] of s.lanes) {
    if (!inWhere(w, k)) continue;
    r += l.r;
    c += l.c;
    if (laneOf(k).freight === 'passengers') riders += l.v; else tons += l.v;
  }
  return traffic(r, s.costed ? c : undefined, spending, tons, riders);
};
const haulage = (s: Sums): number => s.local.c + [...s.lanes.values()].reduce((a, l) => a + l.c, 0);

/** The expense account over these months, by department and by what the money went on. */
function expensesOf(game: RailGameState, road: string, s: Sums): CostBreakdown | undefined {
  const rows = s.cells.flatMap((c) => (c.row ? [c.row] : []));
  return rows.length === s.cells.length && rows.length ? costBreakdown(game, road, rows.length, rows) : undefined;
}

/** What a place on the path comes to over these months. */
function figuresAt(game: RailGameState, w: Where, s: Sums): Figures {
  if (!w.account) return { main: s.net };
  if (w.account === 'interest') return { main: s.interest };
  const spending = w.account === 'expenses';
  if (w.dept) {
    const d = expensesOf(game, w.road!, s)?.departments.find((x) => x.id === w.dept);
    return { main: w.cost ? d?.lines.find((l) => l.id === w.cost)?.amount ?? 0 : d?.amount ?? 0 };
  }
  if (w.standing) return { main: s.expenses - s.settled - haulage(s) };
  if (w.settled) return { main: s.settled };
  if (w.stretch !== undefined) {
    const r = s.local.r.get(w.stretch) ?? 0;
    const all = [...s.local.r.values()].reduce((a, b) => a + b, 0);
    return traffic(r, s.costed && all ? (s.local.c * r) / all : undefined, spending);
  }
  if (w.local) return traffic(s.revenue.local ?? 0, s.costed ? s.local.c : undefined, spending);
  if (w.lane !== undefined || w.from || w.to) return ofLanes(s, w, spending);
  if (w.freight) {
    const f = ofLanes(s, w, spending);
    const earned = s.revenue[w.freight] ?? 0;
    return traffic(earned, f.cost, spending, f.tons, f.riders);
  }
  if (spending) return { main: s.expenses };
  const all = ofLanes(s, {}, false);
  return traffic(s.gross, s.costed ? haulage(s) : undefined, false, all.tons, all.riders);
}

// ---- Its parts ----

/** The name of a town. */
const townName = (network: Network, id: string) => network.cities.get(id)?.name ?? id.replace(/(^|-)([a-z])/g, (_, a: string, b: string) => (a ? ' ' : '') + b.toUpperCase());
export const laneLabel = (network: Network, key: LaneKey): string => {
  const l = laneOf(key);
  return l.from ? `${townName(network, l.from)} to ${townName(network, l.to!)}` : 'Smaller lanes together';
};
const stretchLabel = (network: Network, key: StretchKey): string => key.split('>').map((id) => townName(network, id)).join(' to ');

/** The ways a place can be split, the usual one first. */
export function splitsOf(game: RailGameState, view: Pick<OfficeView, 'path' | 'period'>): SplitId[] {
  const w = whereIs(view.path);
  const shelf = shelfOf(game, view.path);
  const cells = (w.road ? [w.road] : shelf.roads).flatMap((id) => spanOf(game, id, view.period).cells);
  // One month, or a year of which only the total is kept, is not a line of them.
  const time: SplitId[] = new Set(cells.map((c) => at({ year: c.year, month: c.month ?? 0 }))).size > 1 ? ['time'] : [];
  if (!w.road) return [...(shelf.pre.length === 1 && new Set(shelf.roads.map((id) => runBy(game, id))).size > 1 ? ['run' as const] : []), 'road', ...time];
  if (!w.account) return ['account', ...time];
  if (w.account === 'interest' || w.standing || w.settled || w.lane !== undefined || w.stretch !== undefined) return time;
  if (w.dept) {
    if (!w.cost) return ['cost', ...time];
    const s = sumsOf(cells);
    const line = expensesOf(game, w.road, s)?.departments.find((d) => d.id === w.dept)?.lines.find((l) => l.id === w.cost);
    return line?.crafts?.length ? ['craft', ...time] : time;
  }
  const s = sumsOf(cells);
  if (w.local) return s.local.r.size ? ['stretch', ...time] : time;
  if (w.freight || w.from || w.to) {
    if (!s.lanes.size) return time;
    if (w.from && w.to) return w.freight ? time : ['goods', ...time];
    const ends: SplitId[] = [...(w.from ? [] : ['from' as const]), ...(w.to ? [] : ['to' as const])];
    if (w.freight) return w.from || w.to ? [...ends, ...time] : ['lane', ...ends, ...time];
    return ['goods', ...ends, ...time];
  }
  if (w.account === 'expenses') return [...(s.worked ? ['dept' as const] : []), ...(s.costed && s.booked ? ['traffic' as const] : []), ...time];
  return [...(s.sources || s.booked ? ['goods' as const] : []), ...(s.lanes.size ? ['lane' as const, 'from' as const, 'to' as const] : []), ...time];
}

/** A line for money a page has and its parts do not, when it is worth a line. */
function leftOver(parts: Part[], page: Figures, s: Sums, spending: boolean): Part[] {
  const got = parts.reduce((a, p) => a + p.main, 0);
  const rest = page.main - got;
  // The accounts round a month's gross and each of its seven sources by themselves, so a dollar or two a month is only that.
  if (Math.abs(rest) < 3.5 + 0.7 * s.cells.reduce((n, c) => n + (c.month ? 1 : 12), 0)) return [];
  const cost = page.cost !== undefined && parts.every((p) => p.cost !== undefined) ? page.cost - parts.reduce((a, p) => a + p.cost!, 0) : undefined;
  const earned = page.earned !== undefined && parts.every((p) => p.earned !== undefined) ? page.earned - parts.reduce((a, p) => a + p.earned!, 0) : undefined;
  const early = !s.booked;
  return [{
    key: 'rest', rest: true, label: early ? 'Before your books begin' : 'Not itemized', main: rest,
    ...(early ? { tip: 'The Office has a road’s freight lane by lane only for the months you have run it' } : {}),
    ...(earned !== undefined && cost !== undefined && !early ? traffic(earned, cost, spending) : {}),
  }];
}

function partsOf(game: RailGameState, network: Network, w: Where, split: SplitId, s: Sums): Part[] {
  const page = figuresAt(game, w, s);
  const spending = w.account === 'expenses';
  const place = (more: Where): Figures => figuresAt(game, { ...w, ...more }, s);
  switch (split) {
    case 'account': {
      const out = (key: 'expenses' | 'interest', label: string, tip: string): Part => ({ key, label, tip, main: -place({ account: key }).main, step: { k: key }, out: true });
      return [
        { key: 'gross', label: 'Gross earnings', tip: 'Everything the road took in, freight, passengers and local business', main: place({ account: 'gross' }).main, step: { k: 'gross' } },
        out('expenses', 'Working expenses', 'Running the trains and keeping up the line'),
        out('interest', 'Interest', 'On the road’s bonds and its floating debt'),
      ];
    }
    case 'goods': {
      const whole = !w.from && !w.to;
      const rows: Part[] = FREIGHTS.map((f) => ({ key: f, label: FREIGHT_LABEL[f], step: { k: 'freight' as const, id: f }, ...place({ freight: f }) }));
      if (whole) rows.push({ key: 'local', label: 'Local business', tip: 'Freight and passengers between the small places along the line', step: { k: 'local' }, ...place({ local: true }) });
      const parts = rows.filter((p) => p.main || p.earned || p.tons || p.riders);
      return [...parts, ...leftOver(parts, page, s, spending)];
    }
    case 'traffic': {
      const parts = partsOf(game, network, w, 'goods', s).filter((p) => !p.rest);
      const standing = figuresAt(game, { ...w, standing: true }, s);
      const settled = figuresAt(game, { ...w, settled: true }, s);
      if (standing.main) parts.push({ key: 'standing', label: 'Keeping up the line', tip: 'Track, bridges, buildings and new plant. It belongs to the whole road, so no lane is charged with it', step: { k: 'standing' }, main: standing.main });
      if (settled.main) parts.push({ key: 'settled', label: 'Settled with the works', tip: 'What supply contracts cost over or under the market, booked after the month closed', step: { k: 'settled' }, main: settled.main });
      return parts;
    }
    case 'lane': {
      const parts: Part[] = [];
      const small = w.freight === undefined;
      for (const [k] of s.lanes) {
        if (!inWhere(w, k)) continue;
        const l = laneOf(k);
        const label = small ? `${FREIGHT_LABEL[l.freight]}, ${l.from ? laneLabel(network, k) : 'smaller lanes'}` : laneLabel(network, k);
        parts.push({ key: k, label, ...(l.from ? {} : { rest: true, tip: 'Each of these brought in too little to be booked by itself' }), step: { k: 'lane', id: k }, ...figuresAt(game, { account: w.account, lane: k }, s) });
      }
      if (small) parts.push({ key: 'local', label: 'Local business', tip: 'Freight and passengers between the small places along the line', rest: true, step: { k: 'local' }, ...place({ local: true }) });
      return [...parts, ...leftOver(parts, page, s, spending)];
    }
    case 'from': case 'to': {
      const towns = new Map<string, Where>();
      const loose = new Set<Freight>();
      for (const k of s.lanes.keys()) {
        if (!inWhere(w, k)) continue;
        const l = laneOf(k);
        const town = split === 'from' ? l.from : l.to;
        if (town) towns.set(town, { [split]: town }); else loose.add(l.freight);
      }
      // Goods and both towns together are one lane, and are opened as one.
      const step = (town: string): Step => {
        const both = split === 'from' ? w.to : w.from;
        return w.freight && both ? { k: 'lane', id: split === 'from' ? `${town}>${both}>${w.freight}` : `${both}>${town}>${w.freight}` } : { k: split, id: town };
      };
      const parts: Part[] = [...towns].map(([town, more]) => ({ key: town, label: townName(network, town), step: step(town), ...place(more) }));
      if (loose.size) {
        const rows = [...loose].map((f) => figuresAt(game, { account: w.account, lane: restKey(f) }, s));
        const add = (f: (x: Figures) => number | undefined) => rows.reduce((a, x) => a + (f(x) ?? 0), 0);
        parts.push({ key: 'small', label: 'Smaller lanes together', tip: 'Each of these brought in too little to be booked by itself', rest: true, ...(loose.size === 1 ? { step: { k: 'lane' as const, id: restKey([...loose][0]!) } } : {}), ...traffic(add((x) => x.earned), s.costed ? add((x) => x.cost) : undefined, spending, add((x) => x.tons), add((x) => x.riders)) });
      }
      if (!w.freight && !w.from && !w.to) parts.push({ key: 'local', label: 'Local business', tip: 'Freight and passengers between the small places along the line', rest: true, step: { k: 'local' }, ...place({ local: true }) });
      return [...parts, ...leftOver(parts, page, s, spending)];
    }
    case 'stretch': {
      const parts: Part[] = [...s.local.r.keys()].map((k) => ({ key: k, label: stretchLabel(network, k), step: { k: 'stretch', id: k }, ...place({ stretch: k }) }));
      return [...parts, ...leftOver(parts, page, s, spending).map((p) => ({ ...p, label: 'Before it was kept by stretch' }))];
    }
    case 'dept': {
      const b = expensesOf(game, w.road!, s);
      const parts: Part[] = (b?.departments ?? []).map((d) => ({ key: d.id, label: departmentLabel(game, d.id), tip: d.blurb, step: { k: 'dept', id: d.id }, main: d.amount }));
      if (s.settled) parts.push({ key: 'settled', label: 'Settled with the works', tip: 'What supply contracts cost over or under the market, booked after the month closed', step: { k: 'settled' }, main: s.settled });
      return parts;
    }
    case 'cost': {
      const d = expensesOf(game, w.road!, s)?.departments.find((x) => x.id === w.dept);
      return (d?.lines ?? []).map((l) => ({ key: l.id, label: l.label, ...(l.blurb ? { tip: l.blurb } : {}), step: { k: 'cost', id: l.id }, main: l.amount }));
    }
    case 'craft': {
      const line = expensesOf(game, w.road!, s)?.departments.find((x) => x.id === w.dept)?.lines.find((l) => l.id === w.cost);
      return (line?.crafts ?? []).filter((k) => k.headcount > 0 || k.payroll >= 1).map((k) => ({ key: k.id, label: k.label, tip: `${k.headcount.toLocaleString('en-US')} on the rolls now`, main: k.payroll }));
    }
    default: return [];
  }
}

/** The page month by month, or year by year where the period is longer than one. */
function timeParts(game: RailGameState, w: Where, cells: Cell[], years: boolean): Part[] {
  const groups = new Map<string, Cell[]>();
  for (const c of cells) {
    const key = years ? String(c.year) : `${c.year}-${c.month ?? 0}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups].map(([key, list]) => {
    const c = list[0]!;
    const month = !years && c.month !== undefined;
    return {
      key, label: month ? monthLabel(at({ year: c.year, month: c.month! })) : String(c.year),
      period: month ? { unit: 'month', end: at({ year: c.year, month: c.month! }) } : { unit: 'one', year: c.year },
      ...figuresAt(game, w, sumsOf(list)),
    } as Part;
  });
}

// ---- The page ----

/** The roads a page draws on: yours, everybody else's, or those of theirs in one pair of hands. */
interface Shelf {
  /** The steps that lead to it. Your own roads have none. */
  pre: Step[];
  roads: string[];
  /** The path from there on. */
  rest: Step[];
}

/** What a road prints of itself. The rest of the steps are for its own books. */
const PRINTED: Step['k'][] = ['road', 'gross', 'freight', 'local', 'expenses', 'dept', 'cost', 'interest'];

function shelfOf(game: RailGameState, path: Step[]): Shelf {
  const road = path.find((s) => s.k === 'road');
  const rest = path.filter((s) => s.k !== 'rivals' && s.k !== 'run');
  const all = otherRoads(game);
  // A road stands with those of the man who has it now, whichever shelf it is looked for on.
  const theirsNow = !!road && all.includes(road.id);
  if ((path[0]?.k !== 'rivals' && !theirsNow) || (road && officeRoads(game).includes(road.id))) return { pre: [], roads: officeRoads(game), rest };
  const run = path.find((s) => s.k === 'run');
  const theirs = run ? all.filter((id) => runBy(game, id) === run.id) : [];
  const stop = rest.findIndex((s) => !PRINTED.includes(s.k));
  const printed = stop < 0 ? rest : rest.slice(0, stop);
  if (run && theirs.length && (!road || theirs.includes(road.id))) return { pre: [{ k: 'rivals' }, run], roads: theirs, rest: printed };
  return { pre: [{ k: 'rivals' }], roads: all, rest: road && !all.includes(road.id) ? [] : printed };
}

function stepLabel(game: RailGameState, network: Network, path: Step[], s: Step): string {
  switch (s.k) {
    case 'road': return network.railroads.get(s.id)?.short ?? s.id;
    case 'gross': return 'Gross earnings';
    case 'expenses': return 'Working expenses';
    case 'interest': return 'Interest';
    case 'freight': return FREIGHT_LABEL[s.id];
    case 'local': return 'Local business';
    case 'stretch': return stretchLabel(network, s.id);
    case 'from': return `From ${townName(network, s.id)}`;
    case 'to': return `To ${townName(network, s.id)}`;
    case 'lane': return path.some((x) => x.k === 'freight') ? laneLabel(network, s.id) : `${FREIGHT_LABEL[laneOf(s.id).freight]}, ${laneOf(s.id).from ? laneLabel(network, s.id) : 'smaller lanes'}`;
    case 'standing': return 'Keeping up the line';
    case 'settled': return 'Settled with the works';
    case 'dept': return departmentLabel(game, s.id);
    case 'cost': {
      const road = path.find((x) => x.k === 'road');
      const line = road && 'id' in road ? costBreakdown(game, road.id).departments.flatMap((d) => d.lines).find((l) => l.id === s.id) : undefined;
      return line?.label ?? s.id;
    }
    default: return '';
  }
}

/** The path as far as it still leads somewhere: a road you have lost is no longer on it. A single road is opened at once. */
export function openPath(game: RailGameState, path: Step[]): Step[] {
  const roads = officeRoads(game);
  const first = path[0];
  if (first?.k === 'road') return roads.includes(first.id) ? path : openPath(game, []);
  return roads.length === 1 ? [{ k: 'road', id: roads[0]! }] : [];
}

function measureOf(w: Where): string {
  if (!w.account) return 'Net earnings';
  if (w.account === 'interest') return 'Interest';
  if (w.account === 'expenses') return w.freight || w.local || w.lane !== undefined || w.from || w.to || w.stretch !== undefined ? 'Cost to haul' : 'Spent';
  return 'Earned';
}

/** The Office's page for a view. */
export function officePage(game: RailGameState, network: Network, asked: OfficeView): OfficePage {
  switch (asked.path[0]?.k) {
    case 'worth': break;
    case 'barons': return baronsPage(game, network, asked);
    case 'markets': case 'towns': return countryPage(game, network, asked) ?? roadPage(game, network, { ...asked, path: [{ k: 'rivals' }] });
    default: return roadPage(game, network, asked);
  }
  const roads = officeRoads(game);
  const i = asked.path.findIndex((s) => s.k === 'road');
  const road = asked.path[i];
  if (road?.k !== 'road') return fortunePage(game, network, roads, asked);
  const before = asked.path.slice(0, i);
  if (!roads.includes(road.id)) return fortunePage(game, network, roads, { ...asked, path: before });
  // A road's books, come to by way of your shares in it.
  const page = roadPage(game, network, { ...asked, path: asked.path.slice(i) });
  const further = (path: Step[]) => [...before, ...path];
  return {
    ...page, view: { ...page.view, path: further(page.view.path) },
    crumbs: [...fortuneCrumbs(game, network, before), ...page.crumbs.filter((c) => c.path.length).map((c) => ({ label: c.path.length === 1 ? 'Its books' : c.label, path: further(c.path) }))],
    doors: [],
  };
}

/** What a page of your roads is about, laid out for the map: its lanes by name, or the stretches of line of the local business. */
export function carriedAt(game: RailGameState, view: Pick<OfficeView, 'path' | 'period'>): Carried[] {
  // A road's books are the same come to by way of your shares in it.
  const i = view.path.findIndex((s) => s.k === 'road');
  const room = view.path[0]?.k;
  if ((room === 'worth' && i < 0) || room === 'barons' || room === 'markets' || room === 'towns' || room === 'plates') return [];
  const shelf = shelfOf(game, room === 'worth' ? view.path.slice(i) : view.path);
  if (shelf.pre.length) return [];
  const w = whereIs(openPath(game, shelf.rest));
  if (w.account === 'interest' || (w.account === 'expenses' && measureOf(w) !== 'Cost to haul')) return [];
  return (w.road ? [w.road] : shelf.roads).flatMap((road) => {
    const s = sumsOf(spanOf(game, road, view.period).cells);
    if (w.local) {
      const stretches = [...s.local.r].filter(([k, x]) => x > 0 && (w.stretch === undefined || k === w.stretch));
      return stretches.length ? [{ road, lanes: [], stretches, costed: false }] : [];
    }
    const lanes = [...s.lanes].filter(([k]) => inWhere(w, k));
    return lanes.some(([k]) => laneOf(k).from) ? [{ road, lanes, costed: s.costed }] : [];
  });
}

/** Whether a page has a map, and whether that is the picture it opens with: it does where traffic is all the page is about. */
function mapOf(game: RailGameState, view: OfficeView, w: Where): OfficePage['map'] {
  if (!carriedAt(game, view).length) return undefined;
  return w.local || w.freight || w.from || w.to || w.lane !== undefined ? 'first' : 'also';
}

/** A page of the roads on one shelf: all of them together, or a place in the accounts of one. */
function roadPage(game: RailGameState, network: Network, asked: OfficeView): OfficePage {
  const shelf = shelfOf(game, asked.path);
  const { roads, pre } = shelf;
  const own = !pre.length;
  const path = own ? openPath(game, shelf.rest) : shelf.rest;
  const w = whereIs(path);
  const { period } = asked;
  const mine = w.road ? [w.road] : roads;
  const cells = mine.map((id) => spanOf(game, id, period).cells);
  const sums = cells.map(sumsOf);
  const all = sums.length === 1 ? sums[0]! : sumsOf(cells.flat());
  const page = figuresAt(game, w, w.road ? all : { ...all, lanes: new Map() });

  // What it is set beside: these books at an earlier time, or over the same months another road's, or those in another pair of hands.
  const by = typeof asked.beside === 'object' ? asked.beside : undefined;
  const besideRoad = by && 'road' in by && w.road && by.road !== w.road && game.companies[by.road]?.results.length ? by.road : undefined;
  const run = pre.find((s) => s.k === 'run');
  const besideRun = by && 'run' in by && !w.road && by.run !== (own ? PLAYER : run?.id) ? by.run : undefined;
  const others = besideRoad ? [besideRoad] : besideRun ? (besideRun === PLAYER ? officeRoads(game) : otherRoads(game).filter((id) => runBy(game, id) === besideRun)) : undefined;
  // A page they do not suit goes back to the period before.
  const view: OfficeView = { ...asked, path: [...pre, ...path], ...(by && !others?.length ? { beside: 'before' as const } : {}) };
  const theirs = others?.length ? others.map((id) => spanOf(game, id, period)) : view.beside === 'before' || view.beside === 'lastYear' ? mine.map((id) => shifted(game, id, period, view.beside as 'before' | 'lastYear')) : [];
  const besideCells = theirs.length && theirs.every((o) => o?.cells.length) ? theirs.map((o) => o!.cells) : undefined;
  const there: Where = besideRoad ? { ...w, road: besideRoad } : w;
  const thereSums = besideCells?.map(sumsOf);
  const thereAll = thereSums && (thereSums.length === 1 ? thereSums[0]! : sumsOf(besideCells!.flat()));
  const laneLevel = w.from !== undefined || w.to !== undefined || w.lane !== undefined || w.stretch !== undefined;
  const spending = w.account === 'expenses';
  const known = (s: Sums) => (!laneLevel || s.booked) && (w.stretch === undefined || s.costed) && (!spending || measureOf(w) === 'Spent' || s.costed) && (!(w.freight || w.local) || s.sources) && (!w.dept || s.worked);
  const beside = thereAll && known(thereAll) ? figuresAt(game, there, thereAll).main : undefined;

  const splits = roads.length ? splitsOf(game, view) : [];
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0];
  const years = period.unit === 'all' && new Set(cells.flat().map((c) => c.year)).size > 1;
  let parts: Part[] = [];
  let then: Part[] | undefined;
  let extras: Extra[] | undefined;
  if (split === 'road' || split === 'run') {
    const rows = split === 'road' ? roadParts : runParts;
    parts = rows(game, network, mine, sums, own || !!run);
    // Other people's roads are other lines, so only their sum goes beside these.
    then = thereSums && !besideRun ? rows(game, network, mine, thereSums, true) : undefined;
    extras = [
      ...(split === 'run' ? [{ id: 'roads', label: 'Roads', tip: 'How many are in these hands now', as: 'count' as const, sums: true }] : []),
      { id: 'miles', label: 'Miles', tip: 'Miles of line in work now', as: 'count', sums: true }, { id: 'mile', label: 'A mile', tip: 'Net earnings for each mile of line', as: 'money', tone: 'down' },
    ];
  } else if (split === 'time') {
    parts = timeParts(game, w, cells.flat(), years);
    // Set beside an earlier time, the months go side by side in their order.
    const rows = besideCells && thereAll && known(thereAll) ? timeParts(game, there, besideCells.flat(), years) : undefined;
    if (rows && rows.length === parts.length) then = rows.map((p, i) => ({ ...p, key: parts[i]!.key }));
  } else if (split) {
    parts = partsOf(game, network, w, split, all);
    if (thereAll && known(thereAll) && (split !== 'lane' && split !== 'from' && split !== 'to' || thereAll.booked) && (split !== 'stretch' && split !== 'traffic' || thereAll.costed) && (split !== 'dept' && split !== 'cost' && split !== 'craft' || thereAll.worked)) then = partsOf(game, network, there, split, thereAll);
  }
  if (then) {
    const was = new Map(then.map((p) => [p.key, p]));
    parts = parts.map((p) => ({ ...p, beside: was.get(p.key)?.main ?? 0 }));
    const here = new Set(parts.map((p) => p.key));
    // What was there then and is not now.
    for (const p of then) if (!here.has(p.key) && Math.abs(p.main) >= 1) parts.push({ key: p.key, label: p.label, ...(p.tip ? { tip: p.tip } : {}), ...(p.step ? { step: p.step } : {}), ...(p.rest ? { rest: true } : {}), main: 0, beside: p.main });
  }

  // What another road paid to haul its traffic is not in its printed accounts.
  const isTraffic = (own && w.account === 'gross') || (spending && measureOf(w) === 'Cost to haul');
  const lanes = isTraffic && all.costed && !w.local && w.lane === undefined ? [...all.lanes].filter(([k]) => laneOf(k).from && inWhere(w, k)) : [];
  const lost = lanes.filter(([, l]) => l.c > l.r);
  const book = w.road ? bookOf(game, w.road) : undefined;
  const byMonth = trendOf(game, w, mine, period, cells);
  const [earlier, later] = [stepPeriod(game, mine, period, -1), stepPeriod(game, mine, period, 1)];
  const crumbs = crumbsOf(game, network, path, roads, pre);
  const map = mapOf(game, view, w);
  return {
    ...page, view, ...(w.road ? { road: w.road } : {}), ...(earlier ? { earlier } : {}), ...(later ? { later } : {}),
    facts: path.length === 1 && w.road ? roadFacts(game, network, view, all, besideRoad && thereAll ? { road: besideRoad, sums: thereAll } : undefined) : path.length ? [] : shelfFacts(network, mine, all),
    doors: doorsOf(game, network, view, path, run?.id), besides: besidesOf(game, network, w.road, own ? PLAYER : run?.id),
    title: crumbs.at(-1)!.label, crumbs, ...(extras ? { extras } : {}), ...(map ? { map } : {}),
    measure: measureOf(w), spending, traffic: isTraffic, period: periodLabel(game, mine, period), months: Math.max(0, ...cells.map((c) => c.length)),
    ...(besideRoad ? { besideLabel: network.railroads.get(besideRoad)?.short ?? besideRoad } : besideRun && besideCells ? { besideLabel: besideRun === PLAYER ? 'Yours' : runName(network, besideRun) } : besideCells ? { besideLabel: view.beside === 'lastYear' ? 'A year before' : period.unit === 'one' ? String(period.year - 1) : 'Before' } : {}),
    ...(beside !== undefined ? { beside } : {}),
    splits, ...(split ? { split } : {}), parts, trend: byMonth,
    ...(lanes.length ? { losing: { lanes: lost.length, of: lanes.length, lost: lost.reduce((a, [, l]) => a + l.c - l.r, 0) } } : {}),
    ...(isTraffic && !all.costed && book?.since ? { costsFrom: `${MONTH_NAMES[book.since[1] - 1]} ${book.since[0]}` } : {}),
    ...(w.dept || split === 'dept' ? { shared: 'The books hold two sums, the working of the trains and the upkeep of the line. The departments’ parts of them are shared out by the payroll and the usual weights of a road’s purchases.' } : {}),
  };
}

function crumbsOf(game: RailGameState, network: Network, path: Step[], roads: string[], pre: Step[]): OfficePage['crumbs'] {
  const word = isBritain(game.scenarioId) ? 'railways' : 'roads';
  const yours = { label: `Your ${word}`, path: [] as Step[] };
  const top = pre.length ? pre.map((s, i) => ({ label: s.k === 'run' ? runName(network, s.id) : `Other ${word}`, path: pre.slice(0, i + 1) })) : roads.length === 1 ? [] : [yours];
  const rest = path.map((s, i) => ({ label: stepLabel(game, network, path.slice(0, i), s), path: [...pre, ...path.slice(0, i + 1)] }));
  return top.length || rest.length ? [...top, ...rest] : [yours];
}

/** The page over every month kept, with the months of the period marked. */
function trendOf(game: RailGameState, w: Where, roads: string[], period: Period, cells: Cell[][]): TrendPoint[] {
  const months = roads.map((id) => monthCells(game, id));
  const all = [...new Set(months.flatMap((m) => [...m.keys()]))].sort((a, b) => a - b);
  const within = new Set(cells.flat().map((c) => (c.month === undefined ? -1 : at({ year: c.year, month: c.month }))));
  const laneLevel = w.from !== undefined || w.to !== undefined || w.lane !== undefined || w.stretch !== undefined || (w.account === 'expenses' && measureOf(w) === 'Cost to haul') || w.standing;
  return all.flatMap((i) => {
    const s = sumsOf(months.flatMap((m) => { const c = m.get(i); return c ? [c] : []; }));
    // Before the books were yours there is nothing to draw.
    if (laneLevel && (!s.booked || (w.stretch !== undefined || w.account === 'expenses') && !s.costed)) return [];
    return [{ month: i, label: monthLabel(i), value: figuresAt(game, w, s).main, within: period.unit === 'all' || within.has(i) }];
  });
}
