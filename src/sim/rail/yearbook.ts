import type { RailGameState } from './railGame';
import type { CashMonth, PartId, WorthSnap } from './worthBook';

// The statistician's yearbook. The game keeps most of its books for a year or
// two and then drops them, and what is dropped cannot be had again. At each
// year's end this writes one page that is kept for good: your net worth item by
// item, what moved your cash, who paid you, what your works and lines took in
// and who bought their goods, and the year's average prices and wages in each
// region. Nothing here changes how the game plays.

/** Months of the cash book kept in full: as many as a railroad's own results. */
const CASH_MONTHS = 36;

/** The cash book's line for what railroad shares pay. */
export const DIVIDENDS = 'Dividends on railroad shares';

/** The cash book's page for a month, opened if it is not there yet. Mutates the state. */
export function cashMonth(state: Pick<RailGameState, 'cashBook'>, when: { year: number; month: number }): CashMonth {
  const book = (state.cashBook ??= []);
  let m = book.at(-1);
  if (!m || m.year !== when.year || m.month !== when.month) {
    m = { year: when.year, month: when.month, lines: {} };
    book.push(m);
    if (book.length > CASH_MONTHS) book.splice(0, book.length - CASH_MONTHS);
  }
  return m;
}

/**
 * Who paid you, or whom you paid: a dividend or a coupon from "road:erie",
 * "bond:erie", "company:2", "line:1" or "asset:us-520", the dividend you owe on
 * shares sold short ("owed:erie"), what a works of your own cleared
 * ("works:3"), an agent's wages ("agent:press:hack") or a bill of the household
 * by its name ("home:A yacht"). Older books have all your paper on the Exchange
 * together as "assets".
 */
export type IncomeKey = string;

/** Note who paid you, or whom you paid, beside the cash book's own line for it. Mutates the state. */
export function noteIncome(state: Pick<RailGameState, 'cashBook' | 'year' | 'month'>, key: IncomeKey, amount: number): void {
  if (Math.abs(amount) < 0.005) return;
  const from = (cashMonth(state, state).from ??= {});
  from[key] = cents((from[key] ?? 0) + amount);
}

/** What railroad shares have paid you in a month so far. */
export const roadsPaid = (state: Pick<RailGameState, 'cashBook'>, when: { year: number; month: number }): number =>
  Object.entries(state.cashBook?.at(-1)?.year === when.year && state.cashBook.at(-1)!.month === when.month ? state.cashBook.at(-1)!.from ?? {} : {}).reduce((s, [k, a]) => (k.startsWith('road:') ? s + a : s), 0);

/** Who bought a works' goods: a town by its id, "road:erie" under contract, "works:3" for one of your own, or "boats". */
export type BuyerKey = string;
/** Tons and dollars by buyer. */
export type Sales = Record<BuyerKey, [tons: number, dollars: number]>;

/** Add a month's sales of one of your works to the year's. Mutates the state. */
export function noteSales(state: Pick<RailGameState, 'yearbook' | 'year'>, works: number, sales: Sales): void {
  const book = (state.yearbook ??= { pages: [] });
  if (book.sales?.year !== state.year) book.sales = { year: state.year, works: {} };
  const to = (book.sales.works[works] ??= {});
  for (const [k, [tons, dollars]] of Object.entries(sales)) {
    if (Math.abs(dollars) < 0.5 && tons < 0.5) continue;
    const row = (to[k] ??= [0, 0]);
    row[0] += Math.round(tons);
    row[1] += Math.round(dollars);
  }
}

/** A year of a works, a company or a shipping line of yours. */
export interface FirmYear {
  /** Its name, for a firm that is gone by the time you look. */
  n: string;
  /** Months it has figures for. */
  months: number;
  revenue: number;
  net: number;
  /** Paid out to you. */
  paid: number;
  tons?: number;
}

/** One thing you owned: its name, its worth, and for paper the count and the price. */
export type WorthRow = [name: string, value: number, count?: number, price?: number];
/** Your own account on one day, line by line and thing by thing, by the worth book's keys. The first pages written had no keys. */
export interface WorthPage {
  parts: Partial<Record<PartId, number>>;
  items: Partial<Record<PartId, Record<string, WorthRow> | WorthRow[]>>;
}

/** One year, as it closed. */
export interface YearPage {
  year: number;
  /** Months of the year the cash book covers. */
  months: number;
  /** What moved your cash, by the cash book's own lines. */
  cash: Record<string, number>;
  /** Who paid you dividends and coupons. */
  income: Record<IncomeKey, [name: string, dollars: number]>;
  worth: WorthPage;
  /** Your works ("works:1"), companies ("company:2") and lines ("line:3"). */
  firms: Record<string, FirmYear>;
  sales?: Record<string, Sales>;
  /** The year's average price of each good, and of a day's work against the usual, by region. */
  prices?: Record<string, Record<string, number>>;
}

export interface Yearbook {
  pages: YearPage[];
  /** Your account on the day the books begin: the first of the month named. */
  start?: { year: number; month: number; worth: WorthPage };
  /** The year in hand, for who bought your works' goods. */
  sales?: { year: number; works: Record<string, Sales> };
}

const whole = (x: number) => Math.round(x);
const cents = (x: number) => Math.round(x * 100) / 100;

/** The part of a monthly book that falls in a year, added up. */
function firmYear(n: string, year: number, books: { year: number; revenue: number; net: number; dividend?: number; tons?: number }[], paid?: (b: { net: number; dividend?: number }) => number): FirmYear | undefined {
  const rows = books.filter((b) => b.year === year);
  if (!rows.length) return undefined;
  const sum = (f: (b: (typeof rows)[number]) => number) => whole(rows.reduce((s, b) => s + f(b), 0));
  const tons = sum((b) => b.tons ?? 0);
  return { n, months: rows.length, revenue: sum((b) => b.revenue), net: sum((b) => b.net), paid: sum(paid ?? ((b) => b.dividend ?? 0)), ...(tons ? { tons } : {}) };
}

/** Write the page for a year just closed, from the books as they stand. Mutates the state. */
export function keepYearPage(state: RailGameState, year: number, roadName: (id: string) => string): void {
  const book = (state.yearbook ??= { pages: [] });
  if (book.pages.some((p) => p.year === year)) return;
  // The first page written still finds the day the worth book began.
  const first = state.worthBook?.[0];
  if (!book.pages.length && !book.start && first && first.year <= year) book.start = { year: first.year, month: first.month, worth: pageOf(first) };
  const months = (state.cashBook ?? []).filter((m) => m.year === year);
  const cash: Record<string, number> = {};
  const paid: Record<IncomeKey, number> = {};
  for (const m of months) {
    for (const [k, v] of Object.entries(m.lines)) cash[k] = (cash[k] ?? 0) + v;
    for (const [k, v] of Object.entries(m.from ?? {})) paid[k] = (paid[k] ?? 0) + v;
  }
  const firmNames = new Map<string, string>([
    ...[...(state.industryCos ?? []), ...(state.otherCos ?? [])].map((c) => [`company:${c.id}`, c.name] as const),
    ...[...(state.shippingLines ?? []), ...(state.otherLines ?? [])].map((l) => [`line:${l.id}`, l.name] as const),
    ...(state.industries ?? []).map((w) => [`works:${w.id}`, w.name] as const),
  ]);
  const nameOf = (key: IncomeKey) => (/^(road|bond|owed):/.test(key) ? roadName(key.slice(5)) : firmNames.get(key) ?? '');
  const snap = state.worthBook?.at(-1);
  const firms: Record<string, FirmYear> = {};
  const put = (key: string, row: FirmYear | undefined) => { if (row) firms[key] = row; };
  // A works that belongs to no company pays you whatever it clears.
  for (const w of state.industries ?? []) put(`works:${w.id}`, firmYear(w.name, year, w.books, w.co === undefined ? (b) => b.net : undefined));
  for (const c of state.industryCos ?? []) put(`company:${c.id}`, firmYear(c.name, year, c.books));
  for (const l of state.shippingLines ?? []) put(`line:${l.id}`, firmYear(l.name, year, l.books));
  const sales = book.sales?.year === year ? book.sales.works : undefined;
  const prices = yearPrices(state);
  book.pages.push({
    year, months: months.length,
    cash: rounded(cash),
    income: Object.fromEntries(Object.entries(paid).filter(([, v]) => whole(v) !== 0).map(([k, v]) => [k, [nameOf(k), whole(v)]])),
    worth: snap ? pageOf(snap) : { parts: {}, items: {} },
    firms,
    ...(sales && Object.keys(sales).length ? { sales } : {}),
    ...(prices ? { prices } : {}),
  });
  delete book.sales;
}

const rounded = (lines: Record<string, number>) => Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, whole(v)] as const).filter(([, v]) => v !== 0));

function pageOf(snap: WorthSnap): WorthPage {
  const items: WorthPage['items'] = {};
  for (const [id, list] of Object.entries(snap.items) as [PartId, WorthSnap['items'][PartId]][]) {
    items[id] = Object.fromEntries(Object.entries(list ?? {}).map(([key, x]) => [key, x.q === undefined ? [x.n, whole(x.v)] : [x.n, whole(x.v), x.q, cents(x.p ?? 0)]]));
  }
  return { parts: rounded(snap.parts as Record<string, number>), items };
}

/** The last twelve months' average in each region of each good, and of wages. */
function yearPrices(state: RailGameState): Record<string, Record<string, number>> | undefined {
  const mean = (history: Record<string, number[]>) => Object.fromEntries(Object.entries(history).filter(([, h]) => h.length).map(([id, h]) => {
    const last = h.slice(-12);
    return [id, cents(last.reduce((s, x) => s + x, 0) / last.length)];
  }));
  const out: Record<string, Record<string, number>> = {};
  for (const [good, b] of Object.entries(state.regionMarkets?.goods ?? {})) out[good] = mean(b.history);
  if (state.wages) out.wages = mean(state.wages.history);
  return Object.keys(out).length ? out : undefined;
}
