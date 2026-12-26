import { agentName, agentSpec, type AgentKind } from './agents';
import { instrument } from './exchange';
import { firmAt } from './firmMarket';
import { companyWorth, worksDebt, worksOf, worksValue, type WorksMonth } from './industry';
import type { Network } from './network';
import { at, LONG, monthLabel, monthsLabel, yearAt, type EntryId, type Fact, type OfficePage, type OfficeView, type Part, type Period, type SplitId, type Step, type TrendPoint, type VentureId } from './officeBooks';
import { averageCost, railNetWorth, type RailGameState } from './railGame';
import { lineDebt, linesOf, type LineMonth } from './shipping';
import { companyById, worksIn, yourPart } from './worksCompany';
import { dealsFrom, PART_LABEL, PART_ORDER, partChanges, worthSnap, type PartId, type Standing, type WorthItem } from './worthBook';
import { DIVIDENDS, type BuyerKey, type Sales, type WorthPage } from './yearbook';

// Your own money in the Statistician's Office: what you are worth, thing by
// thing, what moved it, where your cash came from and went, and the books of
// the works and the boats you own. It reads the worth book, the cash book and
// the yearbook, and like statistician.ts it works out nothing they do not hold.
//
// A net worth, a line of it or a thing you own is a balance: it stands at the
// end of the period, and is set beside where it stood at the start. Everything
// else runs over the period and is added up.

// ---- The books ----

/** One month of the cash book, or a whole year where only its page is left. */
interface CashCell { first: number; last: number; lines: Record<string, number>; from: Record<string, number> }

interface Books {
  game: RailGameState;
  network: Network;
  /** The roads you run, whose own books can be opened. */
  roads: string[];
  road: (id: string) => string;
  /** The close your history begins with, the last month closed, and today: the month in hand, or the last one closed when the game is over. */
  first: number;
  closed: number;
  today: number;
  /** Your net worth at every close. */
  totals: Map<number, number>;
  /** Your account thing by thing, at the closes the books still hold. */
  levels: Map<number, Standing>;
  cash: CashCell[];
  /** The first month the cash book covers. */
  cashFrom: number;
  /** Names the yearbook kept for firms that are gone. */
  names: Map<string, string>;
}

/** A year's page as a month's book: the first pages written had names and no keys, so a name still in the books finds its key again. */
function standing(page: WorthPage, keyOf: (part: PartId, name: string) => string | undefined): Standing {
  const items: Standing['items'] = {};
  for (const [id, rows] of Object.entries(page.items) as [PartId, NonNullable<WorthPage['items'][PartId]>][]) {
    const list = Array.isArray(rows) ? rows.map((r) => [keyOf(id, r[0]) ?? `name:${r[0]}`, r] as const) : Object.entries(rows);
    items[id] = Object.fromEntries(list.map(([k, [n, v, q, p]]) => [k, { n, v, ...(q !== undefined ? { q } : {}), ...(p !== undefined ? { p } : {}) }]));
  }
  return { parts: page.parts, items };
}

function booksOf(game: RailGameState, network: Network, roads: string[]): Books {
  const road = (id: string) => network.railroads.get(id)?.short ?? id;
  const levels = new Map<number, Standing>();
  // A month's book is written as the next month opens, except the last of a game, which is written where it stands.
  let was: number | undefined;
  let closed = at(game) - 1;
  for (const snap of game.worthBook ?? []) {
    const i = at(snap);
    closed = i === was ? i : i - 1;
    was = i;
    levels.set(closed, snap);
  }
  const today = Math.max(closed, at(game));
  const live = worthSnap(game, road);
  levels.set(today, live);
  const byName = new Map<string, string>();
  for (const l of levels.values()) for (const [id, list] of Object.entries(l.items)) for (const [k, x] of Object.entries(list ?? {})) byName.set(`${id}:${x.n}`, k);
  const keyOf = (part: PartId, name: string) => byName.get(`${part}:${name}`);
  const pages = game.yearbook?.pages ?? [];
  for (const p of pages) if (!levels.has(p.year * 12 + 11)) levels.set(p.year * 12 + 11, standing(p.worth, keyOf));
  const start = game.yearbook?.start;
  if (start && !levels.has(at(start) - 1)) levels.set(at(start) - 1, standing(start.worth, keyOf));

  const history = game.worthHistory;
  const totals = new Map(history.map((v, j) => [closed - (history.length - 1 - j), v]));
  totals.set(today, railNetWorth(game));
  const first = Math.min(...totals.keys());

  const months = game.cashBook ?? [];
  const cash: CashCell[] = [];
  const years = new Set([...pages.map((p) => p.year), ...months.map((m) => m.year)]);
  for (const year of [...years].sort((a, b) => a - b)) {
    const page = pages.find((p) => p.year === year);
    const kept = months.filter((m) => m.year === year);
    // The page speaks for a year whose first months have gone out of the cash book.
    if (page && kept.length < page.months) cash.push({ first: Math.max(year * 12, first + 1), last: year * 12 + 11, lines: page.cash, from: Object.fromEntries(Object.entries(page.income).map(([k, [, v]]) => [k, v])) });
    else for (const m of kept) cash.push({ first: at(m), last: at(m), lines: m.lines, from: m.from ?? {} });
  }
  const names = new Map<string, string>();
  for (const p of pages) {
    for (const [k, [n]] of Object.entries(p.income)) if (n) names.set(k, n);
    for (const [k, f] of Object.entries(p.firms)) names.set(k, f.n);
  }
  return { game, network, roads, road, first, closed, today, totals, levels, cash, cashFrom: cash[0]?.first ?? Infinity, names };
}

// ---- The period ----

/** From one close to another. The first is where a balance starts, and the months after it are the ones added up. */
interface Span { start: number; end: number }

function spanOf(b: Books, period: Period): Span | undefined {
  const from = (start: number, end: number): Span | undefined => (end > b.first ? { start: Math.max(b.first, start), end } : undefined);
  if (period.unit === 'all') return from(b.first, b.today);
  if (period.unit === 'one') return period.year * 12 > b.today ? undefined : from(period.year * 12 - 1, Math.min(period.year * 12 + 11, b.today));
  if (period.end === undefined) return from(b.closed - LONG[period.unit], b.today);
  return period.end > b.closed ? undefined : from(period.end - LONG[period.unit], period.end);
}

/** The same months a period or a year earlier, in full. The month in hand has no fellow. */
function shifted(b: Books, period: Period, span: Span, by: 'before' | 'lastYear'): Span | undefined {
  if (period.unit === 'all') return undefined;
  const back = period.unit === 'one' || by === 'lastYear' ? 12 : LONG[period.unit];
  const start = span.start - back;
  return start >= b.first && Math.min(span.end, b.closed) > span.start ? { start, end: Math.min(span.end, b.closed) - back } : undefined;
}

const cellsIn = <C extends { first: number; last: number }>(cells: C[], s: Span): C[] => cells.filter((c) => c.first > s.start && c.last <= s.end);
/** No year of the books lies half in the span and half out. */
const uncut = (cells: { first: number; last: number }[], s: Span): boolean => !cells.some((c) => c.last > s.start && c.first <= s.end && !(c.first > s.start && c.last <= s.end));
const cashKept = (b: Books, s: Span): boolean => s.start + 1 >= Math.min(b.cashFrom, b.today) && uncut(b.cash, s);

// ---- What gains and loses ----

interface Venture {
  id: VentureId;
  label: string;
  tip: string;
  parts: PartId[];
  /** Lines of the cash book that are what it brings in or costs to hold. */
  yields: string[];
  /** Lines where cash is only changed for the thing itself, or back. */
  trades: string[];
}

const VENTURES: Venture[] = [
  { id: 'paper', label: 'Shares and bonds', tip: 'What the market did to the paper you hold, with its dividends and coupons, less the interest on what you borrowed to buy it', parts: ['shares', 'industrials', 'exchange', 'railShorts', 'bonds', 'marginLoan'],
    yields: [DIVIDENDS, 'Coupons on railroad bonds', 'Coupons and dividends on the Exchange', 'Dividends on shares in industry', 'Interest to your broker, and margin calls'],
    trades: ['Bought and sold on the Exchange', 'Orders filled by your broker', 'Short sales', 'Bought and sold railroad bonds', 'Railroad bonds from the banking houses', 'Paid down your broker\'s loan', 'Founding and issuing shares', 'Shares in industry', 'Bought control of a road', 'Holding company shares', 'Mergers and foreclosures', 'Calls on shares', 'Morgan\'s assessments'] },
  { id: 'works', label: 'Your works', tip: 'What your works and companies are worth to you against what you put in, with what they paid you', parts: ['works'], yields: [], trades: ['Your works'] },
  { id: 'shipping', label: 'Your shipping lines', tip: 'What your lines are worth to you against what you put in, with what they paid you', parts: ['shipping'], yields: [], trades: ['Your shipping lines'] },
  { id: 'abroad', label: 'Light railways and shares abroad', tip: 'Their worth against what you put in, with what they paid you', parts: ['light', 'abroad'], yields: [], trades: ['Light railways and shares abroad'] },
  { id: 'lots', label: 'Town lots', tip: 'The rise of your lots as the towns grow, with their rents and taxes', parts: ['lots'], yields: [], trades: ['Town lots'] },
  { id: 'pools', label: 'Pools and schemes', tip: 'What came out of them and what is still in, against what you put in', parts: ['pools'], yields: [], trades: ['Plungers\' pools', 'Schemes on the Street'] },
  { id: 'lent', label: 'Money lent', tip: 'Interest on what you lent, less what will not come back', parts: ['lent'], yields: [], trades: ['Money lent', 'Interest and repayments on money lent', 'Interest and repayments on directors\' loans'] },
  { id: 'broker', label: 'Your account with a broker', tip: 'What the account made or lost, with the man’s fees', parts: ['broker'], yields: [], trades: ['Your account with a broker', 'Orders with your broker'] },
  { id: 'shell', label: 'Your construction company', tip: 'What it paid you and what its paper is worth, against what you put in', parts: ['shell'], yields: [], trades: ['Your construction company', 'Lines you are building for other companies'] },
  { id: 'things', label: 'Houses, pictures and the rest', tip: 'What your things would fetch against what you gave for them', parts: ['possessions'], yields: [], trades: ['Bought Old Masters', 'Sold a painting', 'Moving house'] },
  { id: 'banker', label: 'Your banker', tip: 'The interest on what you owe', parts: ['personalLoan'], yields: [], trades: ['Borrowed', 'Repaid your banker', 'Interest to your banker', 'An advance on your shares'] },
  { id: 'backers', label: 'Your backers', tip: 'What their capital has cost you', parts: ['backers'], yields: [], trades: ['Bought out your backers', 'Your backers and your trust'] },
];
const VENTURE = new Map(VENTURES.map((v) => [v.id, v]));
const LINE_OF = new Map(VENTURES.flatMap((v) => [...v.yields, ...v.trades].map((l) => [l, v.id] as const)));
/** The venture a line of the cash book belongs to, if it is not a thing by itself. */
const ventureOf = (line: string): VentureId | undefined =>
  LINE_OF.get(line) ?? (/^(Bought shares in|Sold shares in|Paid the call on|The committee on) /.test(line) ? 'paper' : /^(Bought|Sold) /.test(line) && line !== 'Sold up to meet your debts' ? 'things' : undefined);

/** Who stands behind a line of the cash book: the payers among the income keys that belong to it. */
function payersOf(b: Books, line: string): ((key: string) => boolean) | undefined {
  const is = (...kinds: string[]) => (key: string) => kinds.some((k) => key === k || key.startsWith(`${k}:`));
  const yours = (key: string) => !!firmAt(b.game, key)?.yours;
  switch (line) {
    case DIVIDENDS: return is('road', 'owed');
    case 'Coupons on railroad bonds': return is('bond');
    case 'Coupons and dividends on the Exchange': return is('asset', 'assets');
    case 'Dividends on shares in industry': return (k) => is('company', 'line')(k) && !yours(k);
    case 'Your works': return (k) => k.startsWith('works:') || (k.startsWith('company:') && yours(k));
    case 'Your shipping lines': return (k) => k.startsWith('line:') && yours(k);
    case 'The household': return is('home');
    case 'Your press men and detectives': return is('agent');
    default: return undefined;
  }
}

/** Who paid you for holding a thing, by the income key. */
function payerOf(part: PartId, item: string): string | undefined {
  switch (part) {
    case 'shares': return item.startsWith('firm:') ? undefined : `road:${item}`;
    case 'industrials': return item.startsWith('short:') ? undefined : item;
    case 'exchange': return item.startsWith('short:') ? undefined : `asset:${item}`;
    case 'bonds': return `bond:${item}`;
    case 'works': return item.startsWith('co:') ? `company:${item.slice(3)}` : `works:${item}`;
    case 'shipping': return `line:${item}`;
    default: return undefined;
  }
}
/** The line of the cash book its payments are under. */
const LINE_FOR: Partial<Record<PartId, string>> = { shares: DIVIDENDS, industrials: 'Dividends on shares in industry', exchange: 'Coupons and dividends on the Exchange', bonds: 'Coupons on railroad bonds', works: 'Your works', shipping: 'Your shipping lines' };

function payerName(b: Books, key: string): string {
  const id = key.slice(key.indexOf(':') + 1);
  switch (key.split(':')[0]) {
    case 'road': return b.road(id);
    case 'bond': return `${b.road(id)} bonds`;
    case 'owed': return `${b.road(id)}, on shares sold short`;
    case 'asset': return instrument(id)?.short ?? id;
    case 'assets': return 'Your paper on the Exchange';
    case 'home': return id;
    case 'agent': {
      const [kind, who] = id.split(':') as [AgentKind, string];
      const spec = agentSpec(kind, who);
      return spec ? agentName(b.game, spec) : 'An agent';
    }
    default: return firmName(b, key);
  }
}

// ---- The books of a works, a company or a line ----

interface FirmCell { first: number; last: number; revenue: number; net: number; tons?: number; /** Paid out in all, to you and the others. */ paid?: number; lines?: Partial<Record<EntryId, number>> }
interface FirmBooks { key: string; cells: FirmCell[]; works: { id: number; name: string }[]; boats?: boolean }

const ENTRIES: Record<EntryId, { label: string; tip: string }> = {
  sales: { label: 'Sales', tip: 'Everything it took in for what it made' },
  costs: { label: 'Costs', tip: 'All it spent. The years before the last two are kept as one sum' },
  inputs: { label: 'Coal, ore and stock', tip: 'What it bought to work up' },
  carriage: { label: 'Freight', tip: 'Paid to the railroads and the boats' },
  wages: { label: 'Wages', tip: 'The hands and the foremen' },
  upkeep: { label: 'Upkeep', tip: 'Keeping the plant in order' },
  coupons: { label: 'Interest on bonds', tip: 'Coupons paid to the bondholders' },
  notes: { label: 'Interest on notes', tip: 'On what the company owes when its treasury is empty' },
  office: { label: 'The office', tip: 'Officers’ salaries, and what goes astray where a chair is empty' },
  forfeits: { label: 'Forfeits and accidents', tip: 'Contract tons not delivered, and compensation' },
  freight: { label: 'Freight', tip: 'What shippers paid' },
  fares: { label: 'Fares', tip: 'What passengers paid' },
  crew: { label: 'Crews', tip: 'Wages of the masters and the men' },
  fuel: { label: 'Coal and wood', tip: 'What the boats burn' },
  port: { label: 'Port dues', tip: 'Wharfage, pilots and tolls' },
  repairs: { label: 'Repairs', tip: 'Hulls and boilers' },
  insurance: { label: 'Insurance', tip: 'Paid to the underwriters' },
  agents: { label: 'Agents', tip: 'The men who sell its passages and fill its holds' },
  losses: { label: 'Boats lost and damages', tip: 'Less what the underwriters paid' },
};
const WORKS_COSTS: EntryId[] = ['inputs', 'carriage', 'wages', 'upkeep', 'coupons', 'office', 'forfeits', 'notes'];
const LINE_COSTS: EntryId[] = ['crew', 'fuel', 'port', 'repairs', 'insurance', 'agents', 'coupons', 'office', 'losses'];
const TAKINGS: EntryId[] = ['sales', 'freight', 'fares'];

const worksLines = (m: WorksMonth): FirmCell['lines'] => ({ inputs: m.inputs, carriage: m.freight, wages: m.wages, upkeep: m.upkeep, coupons: m.interest ?? 0, office: m.office ?? 0, forfeits: m.forfeits ?? 0 });
const boatLines = (m: LineMonth): FirmCell['lines'] => ({ freight: m.freightRevenue, fares: m.passengerRevenue, crew: m.crew, fuel: m.fuel, port: m.portDues, repairs: m.repairs, insurance: m.insurance, agents: m.agents, coupons: m.interest, office: m.office ?? 0, losses: m.losses ?? 0 });

const firmName = (b: Books, key: string): string => {
  const works = key.startsWith('works:') ? worksOf(b.game).find((w) => `works:${w.id}` === key) : undefined;
  return works?.name ?? firmAt(b.game, key)?.f.name ?? b.names.get(key) ?? 'A firm since gone';
};

/** The accounts of a firm of yours: its months, and the years before them from the yearbook. */
function firmBooks(b: Books, key: string): FirmBooks {
  const { game } = b;
  const id = Number(key.split(':')[1]);
  const kind = key.split(':')[0];
  const months: FirmCell[] = [];
  const one = (m: { year: number; month: number }) => ({ first: at(m), last: at(m) });
  let works: FirmBooks['works'] = [];
  if (kind === 'works') {
    const w = worksOf(game).find((x) => x.id === id);
    for (const m of w?.books ?? []) months.push({ ...one(m), revenue: m.revenue, net: m.net, tons: m.tons, lines: worksLines(m) });
  } else if (kind === 'company') {
    const co = companyById(game, id);
    const mine = co ? worksIn(game, id) : [];
    works = mine.map((w) => ({ id: w.id, name: w.name }));
    const by = new Map<number, WorksMonth[]>();
    for (const w of mine) for (const m of w.books) by.set(at(m), [...(by.get(at(m)) ?? []), m]);
    for (const m of co?.books ?? []) {
      const rows = by.get(at(m)) ?? [];
      const lines: NonNullable<FirmCell['lines']> = { notes: m.interest ?? 0 };
      for (const r of rows) for (const [k, v] of Object.entries(worksLines(r)!) as [EntryId, number][]) lines[k] = (lines[k] ?? 0) + v;
      months.push({ ...one(m), revenue: m.revenue, net: m.net, tons: rows.reduce((s, r) => s + r.tons, 0), paid: (m.dividend ?? 0) + (m.others ?? 0), lines });
    }
  } else {
    for (const m of linesOf(game).find((l) => l.id === id)?.books ?? []) months.push({ ...one(m), revenue: m.revenue, net: m.net, tons: m.tons, paid: (m.dividend ?? 0) + (m.others ?? 0), lines: boatLines(m) });
  }
  const cells: FirmCell[] = [];
  const pages = new Map((game.yearbook?.pages ?? []).flatMap((p) => (p.firms[key] ? [[p.year, p.firms[key]] as const] : [])));
  for (const year of [...new Set([...pages.keys(), ...months.map((m) => yearAt(m.first))])].sort((x, y) => x - y)) {
    const kept = months.filter((m) => yearAt(m.first) === year);
    const page = pages.get(year);
    if (page && kept.length < page.months) cells.push({ first: Math.max(year * 12, b.first + 1), last: year * 12 + 11, revenue: page.revenue, net: page.net, ...(page.tons ? { tons: page.tons } : {}) });
    else cells.push(...kept);
  }
  return { key, cells, works, ...(kind === 'line' ? { boats: true } : {}) };
}

const entryOf = (c: FirmCell, id: EntryId): number => (id === 'sales' ? c.revenue : id === 'costs' ? c.revenue - c.net : c.lines?.[id] ?? 0);

/** Who took the goods of these works in one calendar year. */
function salesIn(b: Books, works: number[], year: number): Sales | undefined {
  const book = b.game.yearbook;
  const of = book?.sales?.year === year ? book.sales.works : book?.pages.find((p) => p.year === year)?.sales;
  const out: Sales = {};
  for (const id of works) {
    for (const [who, [tons, dollars]] of Object.entries(of?.[id] ?? {})) {
      const row = (out[who] ??= [0, 0]);
      row[0] += tons;
      row[1] += dollars;
    }
  }
  return Object.keys(out).length ? out : undefined;
}
const buyerName = (b: Books, key: BuyerKey): string =>
  key === 'boats' ? 'Sold from the wharf' : key.startsWith('road:') ? `${b.road(key.slice(5))}, under contract` : key.startsWith('works:') ? `${firmName(b, key)}, a works of yours` : b.network.cities.get(key)?.name ?? key;

// ---- Where you are ----

interface Where { part?: PartId; item?: string; flow?: string; payer?: string; gain?: VentureId; firm?: string; entry?: EntryId; last: Step['k'] }

function whereIs(path: Step[]): Where {
  const w: Where = { last: path.at(-1)!.k };
  for (const s of path) {
    switch (s.k) {
      case 'part': w.part = s.id; break;
      case 'item': w.item = s.id; break;
      case 'flow': w.flow = s.id; break;
      case 'payer': w.payer = s.id; break;
      case 'gain': w.gain = s.id; break;
      case 'firm': w.firm = s.id; break;
      case 'entry': w.entry = s.id; break;
      default: break;
    }
  }
  return w;
}

const OWED: PartId[] = ['marginLoan', 'personalLoan', 'backers'];
const isBalance = (w: Where): boolean => w.last === 'worth' || w.last === 'part' || w.last === 'item';
const itemAt = (l: Standing | undefined, part: PartId, key: string): WorthItem | undefined => l?.items[part]?.[key];
/** The firm whose books belong to a thing you own. */
const firmOf = (part: PartId | undefined, item: string): string | undefined => (part === 'works' ? (item.startsWith('co:') ? `company:${item.slice(3)}` : `works:${item}`) : part === 'shipping' ? `line:${item}` : undefined);

/** A balance at a close. */
function levelAt(b: Books, w: Where, i: number): number | undefined {
  if (w.last === 'worth') return b.totals.get(i);
  const l = b.levels.get(i);
  if (!l) return undefined;
  return w.last === 'part' ? l.parts[w.part!] ?? 0 : itemAt(l, w.part!, w.item!)?.v ?? 0;
}

const linesIn = (b: Books, s: Span): Record<string, number> => added(cellsIn(b.cash, s).map((c) => c.lines));
const fromIn = (b: Books, s: Span): Record<string, number> => added(cellsIn(b.cash, s).map((c) => c.from));
function added(rows: Record<string, number>[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) for (const [k, v] of Object.entries(r)) out[k] = (out[k] ?? 0) + v;
  return out;
}

const partSum = (l: Standing, parts: PartId[]): number => parts.reduce((s, p) => s + (l.parts[p] ?? 0), 0);

/** What one venture made or lost for you between two closes: the change in what you hold of it, and the cash it took and gave. */
function gainIn(b: Books, v: Venture, s: Span): number | undefined {
  const [l0, l1] = [b.levels.get(s.start), b.levels.get(s.end)];
  if (!l0 || !l1 || !cashKept(b, s)) return undefined;
  const cash = Object.entries(linesIn(b, s)).reduce((a, [k, x]) => (ventureOf(k) === v.id ? a + x : a), 0);
  return partSum(l1, v.parts) - partSum(l0, v.parts) + cash;
}

/** What a place on the path comes to over a span, or at its end, in the sign of the books. */
function reading(b: Books, w: Where, s: Span): number | undefined {
  switch (w.last) {
    case 'worth': case 'part': case 'item': return levelAt(b, w, s.end);
    case 'flow': return cashKept(b, s) ? linesIn(b, s)[w.flow!] ?? 0 : undefined;
    case 'payer': return cashKept(b, s) ? fromIn(b, s)[w.payer!] ?? 0 : undefined;
    case 'gain': return gainIn(b, VENTURE.get(w.gain!)!, s);
    case 'firm': case 'entry': {
      const { cells } = firmBooks(b, w.firm!);
      if (!uncut(cells, s)) return undefined;
      const kept = cellsIn(cells, s);
      // A firm younger than the period has books from the day it opened.
      return kept.length ? kept.reduce((a, c) => a + (w.last === 'firm' ? c.net : entryOf(c, w.entry!)), 0) : undefined;
    }
    default: return undefined;
  }
}

/** The books can say what a place came to over a span, even if that is nothing. */
function known(b: Books, w: Where, s: Span): boolean {
  return w.last === 'firm' || w.last === 'entry' ? uncut(firmBooks(b, w.firm!).cells, s) : reading(b, w, s) !== undefined;
}

/** A debt, or cash that went out, is printed the other way up on its own page. */
const signOf = (w: Where, raw: number): 1 | -1 => ((w.last === 'part' && OWED.includes(w.part!)) || ((w.last === 'flow' || w.last === 'payer') && raw < 0) ? -1 : 1);
const isCost = (w: Where, sign: number): boolean => sign < 0 || (w.last === 'entry' && !TAKINGS.includes(w.entry!));

/** The path as far as it leads anywhere in these books. */
function openPath(b: Books, path: Step[]): Step[] {
  const out: Step[] = [{ k: 'worth' }];
  const all = [...b.levels.values()];
  let part: PartId | undefined;
  for (const s of path.slice(1)) {
    const ok = s.k === 'part' ? s.id === 'cash' || all.some((l) => l.parts[s.id])
      : s.k === 'item' ? !!part && all.some((l) => itemAt(l, part!, s.id))
      : s.k === 'flow' ? b.cash.some((c) => s.id in c.lines)
      : s.k === 'payer' ? b.cash.some((c) => s.id in c.from)
      : s.k === 'gain' ? VENTURE.has(s.id)
      : s.k === 'firm' ? firmBooks(b, s.id).cells.length > 0
      : s.k === 'entry';
    if (!ok) break;
    if (s.k === 'part') part = s.id;
    out.push(s);
  }
  return out;
}

const itemName = (b: Books, part: PartId, key: string): string => {
  for (const l of [...b.levels].sort((x, y) => y[0] - x[0])) { const x = itemAt(l[1], part, key); if (x) return x.n; }
  return key;
};

function stepName(b: Books, path: Step[], i: number): string {
  const s = path[i]!;
  switch (s.k) {
    case 'worth': return 'Net worth';
    case 'part': return PART_LABEL[s.id];
    case 'item': { const p = path.slice(0, i).findLast((x) => x.k === 'part'); return p?.k === 'part' ? itemName(b, p.id, s.id) : s.id; }
    case 'flow': return s.id;
    case 'payer': return payerName(b, s.id);
    case 'gain': return VENTURE.get(s.id)!.label;
    case 'firm': return firmName(b, s.id);
    case 'entry': return ENTRIES[s.id].label;
    default: return '';
  }
}

export type Crumbs = OfficePage['crumbs'];
const crumbsOf = (b: Books, path: Step[]): Crumbs => path.map((s, i) => {
  const before = path[i - 1];
  const part = path.slice(0, i).findLast((x) => x.k === 'part');
  const own = s.k === 'firm' && before?.k === 'item' && part?.k === 'part' && firmOf(part.id, before.id) === s.id;
  return { label: own ? 'Its books' : stepName(b, path, i), path: path.slice(0, i + 1) };
});
/** The way to a road's own books from your net worth. */
export const fortuneCrumbs = (game: RailGameState, network: Network, path: Step[]): Crumbs => crumbsOf(booksOf(game, network, []), path);

// ---- The parts ----

const tiny = (x: number) => Math.abs(x) < 0.5;
/** Rounding: whole dollars in each of these months. */
const spare = (months: number) => 1 + 0.5 * months;

const HOLDERS: Partial<Record<PartId, string>> = { shares: 'Railroad', industrials: 'Firm', exchange: 'Paper', railShorts: 'Railroad', bonds: 'Railroad', lent: 'Borrower', broker: 'Holding', shell: 'Holding', works: 'Company', shipping: 'Line', light: 'Railway', abroad: 'Railway', lots: 'Town', pools: 'Pool', possessions: 'Thing' };

/** A start and what moved it: the first line of every page of changes. */
const startRow = (from: number, value: number): Part => ({ key: 'start', label: `At the start of ${monthLabel(from + 1)}`, main: value, start: true });

/** The span the books can tell a story of: from the first day within the period that they hold thing by thing. */
function told(b: Books, s: Span): Span | undefined {
  const start = Math.min(...[...b.levels.keys()].filter((i) => i >= s.start && i < s.end));
  return Number.isFinite(start) && b.levels.has(s.end) ? { start, end: s.end } : undefined;
}

/** Your ledger still has every trade made in the span. */
const ledgerWhole = (b: Books, s: Span): boolean => { const l = b.game.ledger ?? []; return l.length < 300 || at(l[0]!) <= s.start; };
const dealsIn = (b: Books, s: Span) => dealsFrom(b.game, s.start + 2, s.end + 1);

/** A line of the cash book as a part, on a page printed in this sign. */
const flowPart = (label: string, raw: number, sign: 1 | -1 = 1): Part => ({ key: `flow:${label}`, label, main: raw * sign, step: { k: 'flow', id: label }, ...((raw < 0 ? -1 : 1) !== sign ? { out: true } : {}) });

function movedParts(b: Books, w: Where, span: Span, sign: 1 | -1): Part[] {
  if (w.last === 'gain') return gainParts(b, VENTURE.get(w.gain!)!, span);
  const s = told(b, span);
  if (!s) return [];
  const [l0, l1] = [b.levels.get(s.start)!, b.levels.get(s.end)!];
  const v0 = levelAt(b, w, s.start)!;
  const v1 = levelAt(b, w, s.end)!;
  const rows: Part[] = [];
  if (w.last === 'worth' || w.part === 'cash') {
    const lines = linesIn(b, s);
    if (w.last === 'worth') {
      for (const v of VENTURES) {
        const gain = partSum(l1, v.parts) - partSum(l0, v.parts) + Object.entries(lines).reduce((a, [k, x]) => (ventureOf(k) === v.id ? a + x : a), 0);
        if (!tiny(gain)) rows.push({ key: `gain:${v.id}`, label: v.label, tip: v.tip, main: gain, ...(gainIn(b, v, span) !== undefined && s.start === span.start ? { step: { k: 'gain', id: v.id } } : {}) });
      }
    }
    for (const [k, x] of Object.entries(lines)) if (!tiny(x) && (w.last !== 'worth' || !ventureOf(k))) rows.push(s.start === span.start ? flowPart(k, x) : { ...flowPart(k, x), step: undefined! });
  } else {
    // Every trade on the ledger, and what the market or the assessor did besides.
    const deals = ledgerWhole(b, s) ? dealsIn(b, s) : [];
    if (w.last === 'item' && firmOf(w.part, w.item!)) rows.push(...firmChanges(b, w, s));
    else {
      // On a thing's own page its name need not be said again.
      const said = w.item ? itemName(b, w.part!, w.item) : '';
      const label = (l: string) => (said ? l.replace(`${said}, `, '').replace(` ${said}`, '').replace(/^./, (x) => x.toUpperCase()) : l);
      partChanges(w.part!, l0, l1, deals, w.item).forEach((c, i) => rows.push({
        key: `${c.key ?? ''}:${i}`, label: label(c.label), ...(c.detail ? { note: c.detail } : {}), main: c.amount * sign,
        ...(c.key && w.last === 'part' ? { view: { path: [{ k: 'worth' }, { k: 'part', id: w.part! }, { k: 'item', id: c.key }], split: 'moved' as const } } : {}),
      }));
    }
  }
  const rest = (v1 - v0) * sign - rows.reduce((a, r) => a + r.main, 0);
  if (Math.abs(rest) >= 1) rows.push({ key: 'rest', label: 'Not itemized', rest: true, main: rest });
  return [startRow(s.start, v0 * sign), ...rows.map((r) => { if (r.step === undefined) delete r.step; return r; })];
}

/** What moved your part of a firm: what it earned and paid out, and what the plant and the market made of the rest. */
function firmChanges(b: Books, w: Where, s: Span): Part[] {
  const key = firmOf(w.part, w.item!)!;
  const change = levelAt(b, w, s.end)! - levelAt(b, w, s.start)!;
  const books = firmBooks(b, key);
  const cells = cellsIn(books.cells, s);
  const f = firmAt(b.game, key)?.f;
  // Where the shares are dealt in on the Exchange, the market sets their worth and the books do not.
  if (!f || f.quote || !cells.length || cells.some((c) => !c.lines)) return tiny(change) ? [] : [{ key: 'worth', label: f?.quote ? 'At the market' : 'Valued on its plant and earnings', main: change }];
  const part = yourPart(f);
  const [net, paid] = [cells.reduce((a, c) => a + c.net, 0) * part, cells.reduce((a, c) => a + (c.paid ?? 0), 0) * part];
  const rows: Part[] = [
    { key: 'net', label: 'Earned', tip: 'Your part of its net earnings', main: net },
    { key: 'paid', label: 'Paid out to you', tip: 'What it earned that left its treasury for your pocket', main: -paid },
    { key: 'worth', label: 'Paid in, or valued again', tip: 'New capital, and what its plant and its earnings count for', main: change - net + paid },
  ];
  return rows.filter((r) => !tiny(r.main));
}

function gainParts(b: Books, v: Venture, s: Span): Part[] {
  const all = gainIn(b, v, s)!;
  const lines = linesIn(b, s);
  const rows: Part[] = v.yields.filter((l) => !tiny(lines[l] ?? 0)).map((l) => flowPart(l, lines[l]!));
  // A works or a line pays you under the same line of the cash book as the capital you put in, so who paid you tells them apart.
  if (v.id === 'works' || v.id === 'shipping') {
    const of = payersOf(b, v.trades[0]!)!;
    const paid = Object.entries(fromIn(b, s)).reduce((a, [k, x]) => (of(k) ? a + x : a), 0);
    if (!tiny(paid)) rows.push({ key: 'paid', label: 'Paid to you', tip: 'Profits and dividends', main: paid });
  }
  const value = all - rows.reduce((a, r) => a + r.main, 0);
  if (!tiny(value)) rows.unshift({ key: 'value', label: value > 0 ? 'Rise in value' : 'Fall in value', tip: 'What you hold now and what you took out, less what you held at the start and what you put in', main: value });
  return rows;
}

/** What each paper made for you: its price, your trades in it and what it paid. */
function holdingParts(b: Books, s: Span): Part[] {
  const v = VENTURE.get('paper')!;
  const [l0, l1] = [b.levels.get(s.start)!, b.levels.get(s.end)!];
  const from = fromIn(b, s);
  const lines = linesIn(b, s);
  const deals = dealsIn(b, s).filter((d) => !d.pool && !d.short);
  const rows: Part[] = [];
  for (const part of ['shares', 'industrials', 'exchange'] as const) {
    const traded = deals.filter((d) => (part === 'exchange' ? !!d.exchange : part === 'industrials' ? !!d.firm : !d.exchange && !d.firm));
    const keys = new Set([...Object.keys(l0.items[part] ?? {}), ...Object.keys(l1.items[part] ?? {}), ...traded.map((d) => d.id)]);
    for (const key of keys) {
      if (key.startsWith('short:')) continue;
      const paid = from[payerOf(part, key) ?? ''] ?? 0;
      const gain = (itemAt(l1, part, key)?.v ?? 0) - (itemAt(l0, part, key)?.v ?? 0) + traded.filter((d) => d.id === key).reduce((a, d) => a + (d.side === 'buy' ? -d.amount : d.amount), 0) + paid;
      if (tiny(gain)) continue;
      const held = itemAt(l1, part, key) ?? itemAt(l0, part, key);
      const name = held?.n ?? traded.find((d) => d.id === key)?.firm ?? (part === 'exchange' ? instrument(key)?.short : part === 'shares' ? b.road(key) : undefined) ?? key;
      rows.push({ key: `${part}:${key}`, label: name, main: gain, ...(tiny(paid) ? {} : { paid }), ...(held ? { view: { path: [{ k: 'worth' }, { k: 'part', id: part }, { k: 'item', id: key }], split: 'moved' as const } } : {}) });
    }
  }
  const sum = (names: string[]) => names.reduce((a, n) => a + (lines[n] ?? 0), 0);
  const shorts = (l: Standing) => (l.parts.railShorts ?? 0) + (['exchange', 'industrials'] as const).reduce((a, p) => a + Object.entries(l.items[p] ?? {}).reduce((x, [k, i]) => (k.startsWith('short:') ? x + i.v : x), 0), 0);
  const group = (key: string, label: string, main: number, tip?: string) => { if (!tiny(main)) rows.push({ key, label, ...(tip ? { tip } : {}), main }); };
  group('bonds', 'Railroad bonds', (l1.parts.bonds ?? 0) - (l0.parts.bonds ?? 0) + sum(['Coupons on railroad bonds', 'Bought and sold railroad bonds', 'Railroad bonds from the banking houses']));
  group('shorts', 'Short sales', shorts(l1) - shorts(l0) + sum(['Short sales']));
  const rest = gainIn(b, v, s)! - rows.reduce((a, r) => a + r.main, 0);
  if (!tiny(rest)) rows.push({ key: 'rest', rest: true, label: 'Your broker’s interest and other charges', tip: 'Interest on what you borrowed against your shares, calls and assessments, and shares that came or went without a trade', main: rest });
  return rows;
}

function itemParts(b: Books, w: Where, s: Span, sign: 1 | -1): Part[] {
  const part = w.part!;
  const from = cashKept(b, s) ? fromIn(b, s) : {};
  return Object.entries(b.levels.get(s.end)?.items[part] ?? {}).map(([key, x]) => {
    const paid = from[payerOf(part, key) ?? ''];
    const paper = part === 'shares' || part === 'industrials' || part === 'exchange' || part === 'railShorts' || (part === 'broker' && x.q !== undefined);
    return {
      key, label: x.n, step: { k: 'item', id: key }, main: x.v * sign,
      ...(paper && x.q !== undefined ? { count: x.q, ...(x.p !== undefined ? { price: x.p } : {}) } : {}),
      ...((part === 'bonds' || part === 'abroad') && x.q ? { note: `${usd(x.q)} face at ${Math.round((x.p ?? 0) * 1000) / 10}` } : {}),
      ...(paid ? { paid } : {}),
    } as Part;
  });
}
const usd = (x: number) => `$${Math.round(x).toLocaleString('en-US')}`;

function payerParts(b: Books, w: Where, s: Span, raw: number, sign: 1 | -1): Part[] {
  const of = payersOf(b, w.flow!);
  if (!of) return [];
  const rows: Part[] = Object.entries(fromIn(b, s)).filter(([k, x]) => of(k) && !tiny(x)).map(([k, x]) => ({ key: k, label: payerName(b, k), step: { k: 'payer', id: k }, main: x * sign, ...((x < 0 ? -1 : 1) !== sign ? { out: true } : {}) }));
  const rest = raw * sign - rows.reduce((a, r) => a + r.main, 0);
  const capital = w.flow === 'Your works' || w.flow === 'Your shipping lines';
  if (Math.abs(rest) >= 1) rows.push({ key: 'rest', rest: true, label: capital ? 'Paid in, bought and sold' : 'Not itemized', main: rest });
  return rows;
}

/** Every month of a firm in the span is kept with all it spent on, and not only what it came to. */
const inDetail = (b: Books, firm: string, s: Span): boolean => cellsIn(firmBooks(b, firm).cells, s).every((c) => c.lines);

/** A firm's accounts, down to its net: what it took in, less each thing it spent on. */
function accountParts(f: FirmBooks, cells: FirmCell[], net: number): Part[] {
  const detailed = cells.every((c) => c.lines);
  const sum = (id: EntryId) => cells.reduce((a, c) => a + entryOf(c, id), 0);
  const row = (id: EntryId, out: boolean): Part => ({ key: id, label: ENTRIES[id].label, tip: ENTRIES[id].tip, step: { k: 'entry', id }, main: out ? -sum(id) : sum(id), ...(out ? { out: true } : {}) });
  const takings: EntryId[] = f.boats && detailed ? ['freight', 'fares'] : ['sales'];
  const rows = [...takings.map((id) => row(id, false)), ...(detailed ? (f.boats ? LINE_COSTS : WORKS_COSTS) : ['costs' as const]).map((id) => row(id, true))].filter((p) => !tiny(p.main) || p.key === 'sales');
  const rest = net - rows.reduce((a, r) => a + r.main, 0);
  // Each line is rounded by itself, and a company may have sold a works whose costs went with it.
  if (Math.abs(rest) >= spare(cells.reduce((n, c) => n + c.last - c.first + 1, 0) * rows.length)) rows.push({ key: 'rest', rest: true, label: 'Works since sold or closed', main: rest });
  return rows;
}

function worksParts(b: Books, f: FirmBooks, w: Where, s: Span, main: number, cost: boolean): Part[] {
  const rows: Part[] = f.works.flatMap((x) => {
    const key = `works:${x.id}`;
    const v = reading(b, { ...w, firm: key }, s);
    const tons = cellsIn(firmBooks(b, key).cells, s).reduce((a, c) => a + (c.tons ?? 0), 0);
    return v === undefined ? [] : [{ key, label: x.name, main: v, ...(w.last === 'firm' ? { step: { k: 'firm' as const, id: key } } : { view: { path: [{ k: 'firm', id: key }, { k: 'entry', id: w.entry! }] as Step[] } }), ...(tons && !cost ? { count: tons } : {}) }];
  });
  const rest = main - rows.reduce((a, r) => a + r.main, 0);
  if (rows.length && Math.abs(rest) >= spare(s.end - s.start)) rows.push({ key: 'rest', rest: true, label: w.last === 'firm' ? 'The company’s own interest, and works since sold' : 'Works since sold or closed', main: rest });
  return rows;
}

function buyerParts(b: Books, sales: Sales, main: number): Part[] {
  const rows: Part[] = Object.entries(sales).filter(([, [, d]]) => !tiny(d)).map(([k, [tons, dollars]]) => ({ key: k, label: buyerName(b, k), main: dollars, count: tons }));
  const rest = main - rows.reduce((a, r) => a + r.main, 0);
  if (Math.abs(rest) >= Math.max(12, rows.length * 12)) rows.push({ key: 'rest', rest: true, label: 'Not itemized', main: rest });
  return rows;
}

/** The months or years of a page, each with the span it covers. */
function pieces(b: Books, period: Period, s: Span): { key: string; label: string; span: Span; period?: Period }[] {
  if (period.unit === 'all' && yearAt(s.start + 1) !== yearAt(s.end)) {
    return Array.from({ length: yearAt(s.end) - yearAt(s.start + 1) + 1 }, (_, n) => {
      const year = yearAt(s.start + 1) + n;
      return { key: String(year), label: year === yearAt(b.today) && b.today > b.closed ? `${year} so far` : String(year), span: { start: Math.max(s.start, year * 12 - 1), end: Math.min(s.end, year * 12 + 11) }, period: { unit: 'one' as const, year } };
    });
  }
  return Array.from({ length: s.end - s.start }, (_, n) => {
    const i = s.start + 1 + n;
    const open = i <= b.closed;
    return { key: String(i), label: open ? monthLabel(i) : 'Today', span: { start: i - 1, end: i }, ...(open ? { period: { unit: 'month' as const, end: i } } : {}) };
  });
}

function timeParts(b: Books, w: Where, period: Period, s: Span, sign: 1 | -1, beside: 'before' | 'lastYear' | undefined): Part[] {
  const balance = isBalance(w);
  const list = pieces(b, period, s);
  // Months that are to add up are shown together or not at all.
  if (!balance && !list.every((p) => known(b, w, p.span))) return [];
  return list.flatMap((p) => {
    const raw = reading(b, w, p.span);
    // The month in hand has a balance, and a line of its own only when something has happened in it.
    if (raw === undefined || (!balance && !p.period && tiny(raw))) return [];
    const back = beside && !balance && p.period ? shifted(b, period, { start: s.start, end: s.end }, beside) : undefined;
    // A balance is told from where it stood as its month or its year began.
    const was = balance ? (beside === 'before' ? levelAt(b, w, p.span.start) : undefined) : back ? reading(b, w, { start: p.span.start - (s.start - back.start), end: p.span.end - (s.start - back.start) }) : undefined;
    return [{ key: p.key, label: p.period || balance ? p.label : 'This month so far', main: raw * sign, ...(p.period ? { period: p.period } : {}), ...(was !== undefined ? { beside: was * sign } : {}), ...(signOf(w, raw) !== sign ? { out: true } : {}) }];
  });
}

function partsOf(b: Books, w: Where, split: SplitId, period: Period, s: Span, raw: number, sign: 1 | -1, beside?: 'before' | 'lastYear'): Part[] {
  switch (split) {
    case 'kind': {
      const l = b.levels.get(s.end)!;
      return PART_ORDER.filter((id) => !tiny(l.parts[id] ?? 0)).map((id) => ({ key: id, label: PART_LABEL[id], step: { k: 'part', id }, main: l.parts[id]!, ...(OWED.includes(id) ? { out: true } : {}) }));
    }
    case 'item': return itemParts(b, w, s, sign);
    case 'moved': return movedParts(b, w, s, sign);
    case 'holding': return holdingParts(b, s);
    case 'payer': return payerParts(b, w, s, raw, sign);
    case 'account': { const f = firmBooks(b, w.firm!); return accountParts(f, cellsIn(f.cells, s), raw); }
    case 'works': return worksParts(b, firmBooks(b, w.firm!), w, s, raw, isCost(w, sign));
    case 'buyer': {
      const sales = period.unit === 'one' ? salesIn(b, worksUnder(b, w.firm!), period.year) : undefined;
      return sales ? buyerParts(b, sales, raw) : [];
    }
    case 'time': return timeParts(b, w, period, s, sign, beside);
    default: return [];
  }
}
const worksUnder = (b: Books, firm: string): number[] => (firm.startsWith('works:') ? [Number(firm.slice(6))] : firm.startsWith('company:') ? firmBooks(b, firm).works.map((x) => x.id) : []);

/** The ways a page can be split over this period, the usual one first. */
function splitsOf(b: Books, w: Where, period: Period, s: Span, raw: number, sign: 1 | -1): SplitId[] {
  const some = (split: SplitId, least = 1) => { const rows = partsOf(b, w, split, period, s, raw, sign); return rows.length >= least && rows.some((r) => !r.rest); };
  const out: SplitId[] = [];
  const add = (split: SplitId, ok: boolean) => { if (ok) out.push(split); };
  switch (w.last) {
    case 'worth': add('kind', b.levels.has(s.end)); add('moved', !!told(b, s)); break;
    case 'part': add('item', some('item')); add('moved', some('moved', 2)); break;
    case 'item': add('moved', some('moved', 2)); break;
    case 'flow': add('payer', some('payer')); break;
    case 'gain': add('moved', some('moved', 2)); add('holding', w.gain === 'paper' && ledgerWhole(b, s) && some('holding', 2)); break;
    case 'firm': add('account', true); add('works', some('works', 2)); break;
    case 'entry': add('buyer', w.entry === 'sales' && some('buyer')); add('works', some('works', 2)); break;
    default: break;
  }
  add('time', some('time', 2));
  return out;
}

// ---- The page ----

/** The page over every month the books hold one by one. */
function trendOf(b: Books, w: Where, s: Span, sign: 1 | -1): TrendPoint[] {
  let months: number[];
  if (w.last === 'worth') months = [...b.totals.keys()];
  else if (isBalance(w)) months = run([...b.levels.keys()]);
  else if (w.last === 'gain') months = run([...b.levels.keys()]).slice(1);
  else if (w.last === 'firm' || w.last === 'entry') months = run(firmBooks(b, w.firm!).cells.filter((c) => c.first === c.last).map((c) => c.first));
  else {
    const first = b.cash.find((c) => c.first === c.last)?.first ?? b.closed + 1;
    months = Array.from({ length: Math.max(0, b.closed - first + 1) }, (_, i) => first + i);
  }
  return months.sort((x, y) => x - y).flatMap((i) => {
    const v = reading(b, w, { start: i - 1, end: i });
    const today = i > b.closed;
    return v === undefined || (today && !isBalance(w)) ? [] : [{ month: i, label: today ? 'Today' : i === b.first ? 'The start' : monthLabel(i), value: v * sign, within: i > s.start && i <= s.end, ...(today || i === b.first ? { shut: true } : {}) }];
  });
}
/** The last months in a row without a gap. */
function run(months: number[]): number[] {
  const sorted = [...months].sort((x, y) => x - y);
  let k = sorted.length - 1;
  while (k > 0 && sorted[k - 1] === sorted[k]! - 1) k--;
  return sorted.slice(Math.max(0, k));
}

function stepped(b: Books, w: Where, period: Period, by: -1 | 1): Period | undefined {
  const good = (p: Period) => { const s = spanOf(b, p); return s && reading(b, w, s) !== undefined ? p : undefined; };
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') return good({ unit: 'one', year: period.year + by });
  const n = LONG[period.unit];
  if (by > 0) return period.end === undefined ? undefined : good(period.end + n >= b.closed ? { unit: period.unit } : { unit: period.unit, end: period.end + n });
  return good({ unit: period.unit, end: (period.end ?? b.closed) - n });
}

function periodName(b: Books, w: Where, period: Period, s: Span): string {
  const firm = w.last === 'firm' || w.last === 'entry';
  const open = s.end > b.closed;
  if (period.unit === 'one') return open ? `${period.year} so far` : String(period.year);
  if (firm) {
    const cells = cellsIn(firmBooks(b, w.firm!).cells, s);
    return cells.length ? monthsLabel(cells[0]!.first, cells.at(-1)!.last) : monthsLabel(s.start + 1, Math.min(s.end, b.closed));
  }
  return open ? `${monthLabel(Math.min(s.start + 1, b.today))} to today` : monthsLabel(s.start + 1, s.end);
}

const measureOf = (w: Where, sign: number): string => {
  switch (w.last) {
    case 'worth': return 'Net worth';
    case 'part': return w.part === 'cash' ? 'Cash' : sign < 0 ? 'Owed' : 'Worth';
    case 'item': return 'Worth';
    case 'gain': return 'Gain';
    case 'firm': return 'Net earnings';
    case 'entry': return TAKINGS.includes(w.entry!) ? 'Taken in' : 'Spent';
    default: return sign < 0 ? 'Went out' : 'Came in';
  }
};

/** The splits whose lines are the same from one period to the next, so that each can be set beside itself. */
const COMPARED: SplitId[] = ['kind', 'item', 'payer', 'account', 'works'];

/** The page of your own money for a view whose path starts at your net worth. */
export function fortunePage(game: RailGameState, network: Network, roads: string[], asked: OfficeView): OfficePage {
  const b = booksOf(game, network, roads);
  const path = openPath(b, asked.path);
  const w = whereIs(path);
  // A period the books do not hold for this page gives way to the same length of time up to today, and that to all there is.
  const tried: Period[] = [asked.period, ...(asked.period.unit === 'one' || asked.period.unit === 'all' ? [] : [{ unit: asked.period.unit }]), { unit: 'year' }, { unit: 'all' }];
  const period = tried.find((p) => { const s = spanOf(b, p); return s && reading(b, w, s) !== undefined; }) ?? { unit: 'all' };
  const span = spanOf(b, period) ?? { start: b.first, end: b.today };
  const raw = reading(b, w, span) ?? 0;
  const sign = signOf(w, raw);
  const beside = typeof asked.beside === 'object' ? 'before' : asked.beside;
  const by = beside === 'none' ? undefined : beside;
  const view: OfficeView = { ...asked, path, period, beside };
  const balance = isBalance(w);
  const spending = isCost(w, sign);

  // A balance is set beside the day the period began, or the same day a year before.
  const then: Span | undefined = !by || period.unit === 'all' ? undefined
    : !balance ? shifted(b, period, span, by)
    : by === 'before' ? { start: span.start - 1, end: span.start } : { start: 0, end: Math.min(span.end, b.closed) - 12 };
  const was = then && reading(b, w, then);

  const splits = splitsOf(b, w, period, span, raw, sign);
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0];
  let parts = split ? partsOf(b, w, split, period, span, raw, sign, by) : [];
  if (then && was !== undefined && split && COMPARED.includes(split) && (!balance || b.levels.has(then.end)) && (split !== 'account' || inDetail(b, w.firm!, then) === inDetail(b, w.firm!, span))) {
    const old = partsOf(b, w, split, period.unit === 'one' ? { unit: 'one', year: period.year - 1 } : period, then, was, sign);
    const by = new Map(old.map((p) => [p.key, p]));
    // Older books have some lines as one sum, with nothing under it to set beside.
    if (old.length || tiny(was)) parts = parts.map((p) => ({ ...p, beside: by.get(p.key)?.main ?? 0 }));
    const here = new Set(parts.map((p) => p.key));
    for (const p of old) if (!here.has(p.key) && Math.abs(p.main) >= 1) parts.push({ key: p.key, label: p.label, ...(p.tip ? { tip: p.tip } : {}), ...(p.step ? { step: p.step } : {}), ...(p.rest ? { rest: true } : {}), ...(p.out ? { out: true } : {}), main: 0, beside: p.main });
  }
  // A firm's part in one head of its company's accounts is the same head in its own.
  parts = parts.map((p) => (p.view && p.view.path[0]?.k === 'firm' ? { ...p, view: { ...p.view, path: [...path.slice(0, -1), ...p.view.path] } } : p));

  const crumbs = crumbsOf(b, path);
  const explicit = period.unit === 'one' ? span.end <= b.closed : period.unit !== 'all' && period.end !== undefined;
  const earlier = stepped(b, w, period, -1);
  const later = stepped(b, w, period, 1);
  const splitName = split === 'item' || split === 'holding' ? (split === 'holding' ? 'Holding' : HOLDERS[w.part!]) : split === 'payer' ? (w.flow === 'The household' ? 'Bill' : w.flow === 'Your press men and detectives' ? 'Agent' : 'Who paid') : undefined;
  return {
    main: raw * sign, view, crumbs, title: stepName(b, path, path.length - 1), measure: measureOf(w, sign), spending, traffic: false,
    period: periodName(b, w, period, span), months: span.end - span.start,
    ...(balance ? { asOf: explicit ? `at the close of ${monthLabel(span.end)}` : 'today' } : {}),
    ...(earlier ? { earlier } : {}), ...(later ? { later } : {}),
    ...(was === undefined && balance && split === 'time' && by === 'before' ? { besideLabel: 'At the start' } : {}),
    ...(was !== undefined ? { beside: was * sign, besideLabel: by === 'lastYear' ? 'A year before' : balance ? 'At the start' : period.unit === 'one' ? String(period.year - 1) : 'Before' } : {}),
    ...(was !== undefined && balance && by === 'before' ? { since: `since the start of ${monthLabel(span.start + 1)}` } : {}),
    splits, ...(split ? { split } : {}), ...(splitName ? { splitName } : {}), parts,
    ...(split === 'time' && balance ? { apart: true } : {}),
    ...(split === 'buyer' || split === 'works' ? { counts: 'Tons' } : w.part === 'exchange' || w.part === 'broker' ? { counts: 'Lots' } : { counts: 'Shares' }),
    trend: trendOf(b, w, span, sign),
    facts: factsOf(b, w, view, span, raw), doors: doorsOf(b, w, view, span),
  };
}

// ---- Beside the figure ----

function factsOf(b: Books, w: Where, view: OfficeView, s: Span, raw: number): Fact[] {
  const { game } = b;
  const to = (path: Step[], more: Partial<OfficeView> = {}): OfficeView => ({ path, period: view.period, beside: view.beside, ...more });
  const l = b.levels.get(s.end);
  const live = s.end === b.today;
  const facts: Fact[] = [];
  const kept = cashKept(b, s);
  const paidBy = (part: PartId, item: string) => {
    const key = payerOf(part, item);
    const paid = key && kept ? fromIn(b, s)[key] ?? 0 : 0;
    if (!tiny(paid)) facts.push({ label: 'Paid you', value: paid, as: 'money', tip: 'Over the period', to: to([{ k: 'worth' }, { k: 'part', id: 'cash' }, { k: 'flow', id: LINE_FOR[part]! }, { k: 'payer', id: key! }]) });
  };
  if (w.last === 'worth' && l) {
    const owed = -partSum(l, OWED);
    facts.push({ label: 'What you own', value: raw + owed, as: 'money', tip: 'Before what you owe' });
    if (owed > 0.5) facts.push({ label: 'What you owe', value: owed, as: 'money', tone: 'down', tip: 'To your banker, your broker and your backers' });
    facts.push({ label: 'Ready money', value: l.parts.cash ?? 0, as: 'money', to: to([...view.path, { k: 'part', id: 'cash' }]) });
  }
  if (w.last === 'part' && w.part === 'cash' && kept) {
    const lines = Object.values(linesIn(b, s));
    facts.push({ label: 'Came in', value: lines.reduce((a, x) => a + Math.max(0, x), 0), as: 'money', tip: 'Every line of the cash book that brought money in, over the period' });
    facts.push({ label: 'Went out', value: -lines.reduce((a, x) => a + Math.min(0, x), 0), as: 'money', tip: 'Every line that took it out' });
  }
  if (w.last === 'part' && LINE_FOR[w.part!] && kept && w.part !== 'works' && w.part !== 'shipping') {
    const line = LINE_FOR[w.part!]!;
    const paid = linesIn(b, s)[line] ?? 0;
    const owed = w.part === 'shares' && Object.entries(fromIn(b, s)).some(([k, x]) => k.startsWith('owed:') && !tiny(x));
    if (!tiny(paid)) facts.push({ label: 'Paid you', value: paid, as: 'money', tip: owed ? 'Over the period, less the dividends you owed on shares sold short' : 'Over the period', to: to([{ k: 'worth' }, { k: 'part', id: 'cash' }, { k: 'flow', id: line }]) });
  }
  if (w.last === 'item') {
    const part = w.part!;
    const x = itemAt(l, part, w.item!);
    if (part === 'shares' || part === 'industrials' || part === 'exchange' || part === 'railShorts') {
      const of = part === 'shares' || part === 'railShorts' ? game.companies[w.item!]?.shares : firmAt(game, w.item!)?.f.shares;
      if (x?.q !== undefined) facts.push({ label: part === 'railShorts' ? 'Sold short' : 'Held', value: x.q, as: 'count', sub: of && live ? `${Math.round((x.q / of) * 1000) / 10}% of all` : part === 'exchange' ? 'lots' : 'shares' });
      if (x?.p !== undefined) facts.push({ label: 'Price', value: x.p, as: 'price' });
      const cost = part === 'shares' && live ? averageCost(game, w.item!) : undefined;
      if (cost !== undefined) facts.push({ label: 'You paid', value: cost, as: 'price', tip: 'The average price of the shares you hold', ...(x?.p !== undefined ? { tone: x.p >= cost ? 'up' as const : 'down' as const } : {}) });
    }
    if (part === 'bonds' && x?.q) facts.push({ label: 'Face', value: x.q, as: 'money' }, { label: 'Quote', value: Math.round((x.p ?? 0) * 1000) / 10, as: 'count', sub: 'to the hundred' });
    paidBy(part, w.item!);
    const firm = firmOf(part, w.item!);
    if (firm && live) facts.push(...firmFacts(b, firm));
  }
  if (w.last === 'gain' && w.gain) {
    const l0 = b.levels.get(s.start);
    const held = l0 ? VENTURE.get(w.gain)!.parts.reduce((a, p) => a + Math.max(0, l0.parts[p] ?? 0), 0) : 0;
    if (held > 1) facts.push({ label: 'On what you held', value: raw / held, as: 'share', tone: raw < 0 ? 'down' : 'up', tip: 'The gain against what you held at the start of the period' });
  }
  if (w.last === 'firm') {
    const f = firmBooks(b, w.firm!);
    const cells = cellsIn(f.cells, s);
    const [taken, tons] = [cells.reduce((a, c) => a + c.revenue, 0), cells.reduce((a, c) => a + (c.tons ?? 0), 0)];
    facts.push({ label: f.boats ? 'Taken in' : 'Sales', value: taken, as: 'money' });
    if (taken > 0) facts.push({ label: 'Kept of each dollar', value: raw / taken, as: 'share', ...(raw < 0 ? { tone: 'down' as const } : {}), tip: 'Net earnings against what it took in' });
    if (tons) facts.push({ label: f.boats ? 'Carried' : 'Sold', value: tons, as: 'count', sub: 'tons' });
    if (live) facts.push(...firmFacts(b, w.firm!));
  }
  return facts;
}

/** Where a firm of yours stands today. */
function firmFacts(b: Books, key: string): Fact[] {
  const { game } = b;
  const id = Number(key.split(':')[1]);
  const facts: Fact[] = [];
  if (key.startsWith('works:')) {
    const w = worksOf(game).find((x) => x.id === id);
    if (w) facts.push({ label: 'The works', value: worksValue(w), as: 'money', tip: 'What it would fetch before its debts' }, ...(worksDebt(w) ? [{ label: 'Owes', value: worksDebt(w), as: 'money' as const, tip: 'Its bonds' }] : []));
    return facts;
  }
  const co = key.startsWith('company:') ? companyById(game, id) : undefined;
  const line = key.startsWith('line:') ? linesOf(game).find((l) => l.id === id) : undefined;
  const f = co ?? line;
  if (!f) return facts;
  facts.push({ label: 'Your part', value: yourPart(f), as: 'share' });
  if (co) facts.push({ label: 'The company', value: companyWorth(game, co), as: 'money', tip: 'Its treasury and its works, less its bonds' });
  facts.push({ label: 'Its treasury', value: f.treasury, as: 'money', ...(f.treasury < 0 ? { tone: 'down' as const } : {}) });
  const debt = co ? worksIn(game, co.id).reduce((s, w) => s + worksDebt(w), 0) : lineDebt(line!);
  if (debt) facts.push({ label: 'Owes', value: debt, as: 'money', tip: 'Its bonds' });
  if (line) facts.push({ label: 'Boats', value: line.fleet.length, as: 'count' });
  return facts;
}

function doorsOf(b: Books, w: Where, view: OfficeView, s: Span): OfficePage['doors'] {
  const to = (path: Step[], more: Partial<OfficeView> = {}): OfficeView => ({ path, period: view.period, beside: view.beside, ...more });
  const doors: OfficePage['doors'] = [];
  if (w.last === 'item') {
    const firm = firmOf(w.part, w.item!);
    if (firm && firmBooks(b, firm).cells.length) doors.push({ label: 'Open its books', tip: 'What it took in and what it spent', to: to([...view.path, { k: 'firm', id: firm }]) });
    if ((w.part === 'shares' || w.part === 'bonds') && b.roads.includes(w.item!)) doors.push({ label: 'Open its books', tip: 'The road’s own accounts, down to a lane of freight', to: to([...view.path, { k: 'road', id: w.item! }]) });
  }
  if (w.last === 'payer') {
    const [kind, id] = [w.payer!.split(':')[0]!, w.payer!.slice(w.payer!.indexOf(':') + 1)];
    const yours = firmAt(b.game, w.payer!)?.yours;
    const thing: [PartId, string] | undefined = kind === 'road' ? ['shares', id] : kind === 'bond' ? ['bonds', id] : kind === 'asset' ? ['exchange', id] : kind === 'company' ? (yours ? ['works', `co:${id}`] : ['industrials', w.payer!]) : kind === 'line' ? (yours ? ['shipping', id] : ['industrials', w.payer!]) : kind === 'works' ? ['works', id] : undefined;
    if (thing && itemAt(b.levels.get(b.today), thing[0], thing[1])) doors.push({ label: 'What you hold of it', to: to([{ k: 'worth' }, { k: 'part', id: thing[0] }, { k: 'item', id: thing[1] }]) });
  }
  if (w.last === 'entry' && w.entry === 'sales' && view.period.unit !== 'one') {
    // Buyers are kept by the calendar year, so the page opens on the last year the period touches.
    const works = worksUnder(b, w.firm!);
    const year = [yearAt(Math.min(s.end, b.closed)), yearAt(Math.min(s.end, b.closed)) - 1].find((y) => salesIn(b, works, y));
    if (year !== undefined) doors.push({ label: `Who bought it in ${year}`, to: to(view.path, { period: { unit: 'one', year }, split: 'buyer' }) });
  }
  return doors;
}
