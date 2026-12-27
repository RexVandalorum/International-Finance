import { growthParts, populationNow, type GrowthParts } from './growth';
import { railroadsAt, type Network } from './network';
import { at, LONG, monthLabel, monthsLabel, yearAt, type Extra, type Fact, type OfficePage, type OfficeView, type Part, type Period, type SplitId, type Step, type TrendPoint } from './officeBooks';
import { officeRoads } from './officeRoads';
import { GOOD_LABEL, GOODS, marketsNow, offMap, ordinaryPrice, type Good, type GoodsBook, type GoodsRow } from './regionMarkets';
import { usualDay } from './regionWages';
import type { RailGameState } from './railGame';
import type { WageParts } from './wageBook';
import { priceWhy } from './whyMarkets';
import { readSeries, townsOf } from './worldBook';
import type { City } from './types';

// The country in the Statistician's Office: what grain, coal, iron and a day's
// work fetch in each region, on the maps that have regional markets, and how
// many people live in each town. The markets keep two years month by month and
// the yearbook a year's average after that. The towns are counted each December.

type Ware = Good | 'wages';
const WARE_LABEL: Record<Ware, string> = { ...GOOD_LABEL, wages: 'Wages' };
/** There are regional markets to look at. */
export const hasMarkets = (game: RailGameState): boolean => !!marketsNow(game);

export function countryPage(game: RailGameState, network: Network, asked: OfficeView): OfficePage | undefined {
  return asked.path[0]?.k === 'towns' ? townsPage(game, network, asked) : marketsPage(game, network, asked);
}

const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
/** A page of the country is no road's and no debt. */
type Base = Pick<OfficePage, 'crumbs' | 'title' | 'spending' | 'traffic' | 'doors' | 'facts' | 'trend'>;
const baseOf = (crumbs: OfficePage['crumbs']): Base => ({ crumbs, title: crumbs.at(-1)!.label, spending: false, traffic: false, doors: [], facts: [], trend: [] });

// ---- The markets ----

/** One good's prices, or the wages against the usual, by region and by month. */
interface Prices {
  ware: Ware;
  regions: string[];
  /** The last month closed. */
  closed: number;
  first: number;
  months: (region: string, i: number) => number | undefined;
  /** A year whose months are not all kept any more. */
  year: (region: string, year: number) => number | undefined;
  years: number[];
  /** The months of a year, when the books hold them all. */
  kept: (year: number) => number[];
}

function pricesOf(game: RailGameState, ware: Ware): Prices | undefined {
  const markets = marketsNow(game);
  const book = ware === 'wages' ? game.wages : markets?.goods[ware];
  const date = ware === 'wages' ? game.wages : markets;
  if (!book || !date) return undefined;
  const closed = at(date);
  const long = Math.max(...Object.values(book.history).map((h) => h.length));
  const pages = (game.yearbook?.pages ?? []).filter((p) => p.prices?.[ware]);
  const first = closed - long + 1;
  const months = (region: string, i: number) => { const h = book.history[region] ?? []; return h[h.length - 1 - (closed - i)]; };
  const kept = (year: number) => {
    const list = Array.from({ length: 12 }, (_, k) => year * 12 + k).filter((i) => i >= first && i <= closed);
    return list.length === 12 || !pages.some((p) => p.year === year) ? list : [];
  };
  return {
    ware, regions: Object.keys(book.rows), closed, first, months, kept,
    year: (region, year) => {
      const list = kept(year).map((i) => months(region, i)).filter((x): x is number => x !== undefined);
      return list.length ? mean(list) : pages.find((p) => p.year === year)?.prices?.[ware]?.[region];
    },
    years: [...new Set([...pages.map((p) => p.year), ...Array.from({ length: long }, (_, k) => yearAt(first + k))])].sort((a, b) => a - b),
  };
}

/** A region's average over a period, or all the regions' together, if the books hold any of it. */
function priceOver(p: Prices, region: string | undefined, period: Period): number | undefined {
  if (region === undefined) {
    const all = p.regions.map((r) => priceOver(p, r, period)).filter((x): x is number => x !== undefined);
    return all.length ? mean(all) : undefined;
  }
  if (period.unit === 'one') return p.year(region, period.year);
  if (period.unit === 'all') { const years = p.years.map((y) => p.year(region, y)).filter((x): x is number => x !== undefined); return years.length ? mean(years) : undefined; }
  const end = period.end ?? p.closed;
  const list = Array.from({ length: LONG[period.unit] }, (_, i) => p.months(region, end - i)).filter((x): x is number => x !== undefined);
  // The newest books are not yet as long as the period. An older time is had whole or not at all.
  return list.length && (list.length === LONG[period.unit] || period.end === undefined) ? mean(list) : undefined;
}

/** The same length of time before it, or a year before. */
function pricesBefore(p: Prices, period: Period, by: 'before' | 'lastYear'): Period | undefined {
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') return p.years.includes(period.year - 1) ? { unit: 'one', year: period.year - 1 } : undefined;
  const end = (period.end ?? p.closed) - (by === 'before' ? LONG[period.unit] : 12);
  return end - LONG[period.unit] + 1 >= p.first ? { unit: period.unit, end } : undefined;
}

function pricesStep(p: Prices, period: Period, by: -1 | 1): Period | undefined {
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') return p.years.includes(period.year + by) ? { unit: 'one', year: period.year + by } : undefined;
  const end = (period.end ?? p.closed) + by * LONG[period.unit];
  if (end > p.closed || end - LONG[period.unit] + 1 < p.first) return undefined;
  return end === p.closed ? { unit: period.unit } : { unit: period.unit, end };
}

function pricesPeriod(p: Prices, period: Period): string {
  if (period.unit === 'one') return String(period.year);
  if (period.unit === 'all') return p.years.length > 1 ? `${p.years[0]} to ${p.years.at(-1)}` : String(p.years[0]);
  const end = period.end ?? p.closed;
  return monthsLabel(Math.max(p.first, end - LONG[period.unit] + 1), end);
}

const within = (p: Prices, period: Period, i: number): boolean =>
  period.unit === 'all' || (period.unit === 'one' ? yearAt(i) === period.year : i <= (period.end ?? p.closed) && i > (period.end ?? p.closed) - LONG[period.unit]);
const pricesTrend = (p: Prices, region: string | undefined, period: Period): TrendPoint[] =>
  Array.from({ length: p.closed - p.first + 1 }, (_, k) => p.first + k).flatMap((i) => {
    const v = priceOver(p, region, { unit: 'month', end: i });
    return v === undefined ? [] : [{ month: i, label: monthLabel(i), value: v, within: within(p, period, i) }];
  });

const priceUnit = (ware: Ware) => (ware === 'wages' ? 'usual' as const : 'price' as const);
/** The ledger counts in thousands of tons. */
const tons = (k: number) => Math.round(k * 1000);

function marketsPage(game: RailGameState, network: Network, asked: OfficeView): OfficePage | undefined {
  const [, a, b, c] = asked.path;
  const wares = ([...GOODS, 'wages'] as Ware[]).flatMap((w) => { const p = pricesOf(game, w); return p ? [p] : []; });
  if (!wares.length) return undefined;
  const p = a?.k === 'good' ? wares.find((w) => w.ware === a.id) : undefined;
  const region = p && b?.k === 'region' && p.regions.includes(b.id) ? b.id : undefined;
  const store = p && p.ware !== 'wages' && (b?.k === 'store' || (region !== undefined && c?.k === 'store'));
  const path: Step[] = [{ k: 'markets' }, ...(p ? [{ k: 'good' as const, id: p.ware }] : []), ...(region !== undefined ? [{ k: 'region' as const, id: region }] : []), ...(store ? [{ k: 'store' as const }] : [])];
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const names = path.map((s) => (s.k === 'good' ? WARE_LABEL[s.id] : s.k === 'region' ? name(s.id) : s.k === 'store' ? 'In store' : 'Markets'));
  const crumbs = names.map((label, i) => ({ label, path: path.slice(0, i + 1) }));
  const ware = p && WARE_LABEL[p.ware];
  const base = { ...baseOf(crumbs), title: !p ? 'Markets' : `${ware}${store ? ' in store' : ''}${region !== undefined ? ` at ${name(region)}` : ''}` };
  const beside = typeof asked.beside === 'object' && !('region' in asked.beside && region !== undefined && asked.beside.region !== region && p!.regions.includes(asked.beside.region)) ? 'before' as const : asked.beside;
  if (!p) return waresPage(game, wares, { ...asked, path, beside }, base);
  if (store) return storePage(game, marketsNow(game)!.goods[p.ware as Good], p, region, name, { ...asked, path }, base);

  const period = priceOver(p, region, asked.period) !== undefined ? asked.period : { unit: 'year' as const };
  const view: OfficeView = { ...asked, path, period, beside };
  const other = typeof beside === 'object' && 'region' in beside ? beside.region : undefined;
  const then = beside === 'before' || beside === 'lastYear' ? pricesBefore(p, period, beside) : undefined;
  const was = other !== undefined ? priceOver(p, other, period) : then && priceOver(p, region, then);
  const live = period.unit !== 'all' && period.unit !== 'one' && period.end === undefined;
  const years = period.unit === 'all' && p.years.length > 1;
  const list: { key: string; label: string; period: Period }[] = years
    ? p.years.map((y) => ({ key: String(y), label: y === yearAt(p.closed) && p.closed % 12 !== 11 ? `${y} so far` : String(y), period: { unit: 'one', year: y } }))
    : (period.unit === 'one' ? p.kept(period.year) : Array.from({ length: p.closed - p.first + 1 }, (_, k) => p.first + k).filter((i) => within(p, period, i))).map((i) => ({ key: String(i), label: monthLabel(i), period: { unit: 'month', end: i } }));
  const why = p.ware === 'wages' && region !== undefined && live;
  const splits: SplitId[] = [...(region === undefined ? ['region' as const] : why ? ['moved' as const] : []), ...(list.length > 1 ? ['time' as const] : [])];
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0];
  const main = priceOver(p, region, period)!;

  let parts: Part[] = [];
  if (split === 'region') {
    parts = p.regions.map((r) => {
      const old = then && priceOver(p, r, then);
      return { key: r, label: name(r), step: { k: 'region', id: r }, main: priceOver(p, r, period) ?? main, ...(old !== undefined ? { beside: old } : {}), ...(live ? { more: regionFigures(game, p.ware, r) } : {}) };
    });
  } else if (split === 'moved') parts = wageParts(game, region!);
  else if (split === 'time') {
    parts = list.map((x) => {
      const v = other !== undefined ? priceOver(p, other, x.period) : undefined;
      return { ...x, main: priceOver(p, region, x.period) ?? 0, ...(v !== undefined ? { beside: v } : {}) };
    });
  }
  const [earlier, later] = [pricesStep(p, period, -1), pricesStep(p, period, 1)];
  const wages = p.ware === 'wages';
  return {
    ...base, main, view, unit: priceUnit(p.ware), average: true,
    measure: wages ? 'A day’s work against the usual' : 'Price a ton', period: pricesPeriod(p, period), months: list.length,
    ...(earlier ? { earlier } : {}), ...(later ? { later } : {}),
    ...(was !== undefined ? { beside: was, besideLabel: other !== undefined ? name(other) : beside === 'lastYear' ? 'A year before' : period.unit === 'one' ? String(period.year - 1) : 'Before' } : {}),
    splits, ...(split ? { split } : {}), splitNames: { moved: 'What moves it' }, ...(split === 'moved' ? { partMeasure: 'Of the usual', partWhen: monthLabel(p.closed), apart: true } : {}), parts,
    ...(split === 'region' && live ? { extras: wages ? WAGE_COLUMNS : GOOD_COLUMNS } : {}),
    trend: pricesTrend(p, region, period), facts: live ? (wages ? wageFacts(game, region) : priceFacts(game, p, region, name, view)) : [],
    besides: region === undefined ? [] : p.regions.filter((r) => r !== region).map((r) => ({ group: 'Another market', label: name(r), to: { region: r } })),
  };
}

const GOOD_COLUMNS: Extra[] = [
  { id: 'usual', label: 'On usual', tip: 'Last month’s price against what the good usually fetches there in that month of the year', as: 'usual' },
  { id: 'stock', label: 'In store', tip: 'Tons in store at the end of last month', as: 'tons', sums: true },
  { id: 'made', label: 'Made', tip: 'Tons that came from its farms, mines or furnaces last month', as: 'tons', sums: true },
  { id: 'used', label: 'Used', tip: 'Tons used there last month', as: 'tons', sums: true },
  { id: 'net', label: 'Net in', tip: 'Tons brought in last month from other regions, less tons sent to them', as: 'tons', tone: 'sign' },
];
const WAGE_COLUMNS: Extra[] = [
  { id: 'day', label: 'A day', tip: 'What a laborer earned in a day last month', as: 'price' },
  { id: 'came', label: 'Newcomers', tip: 'People who came of late for the pay, less those it kept away, as a part of all who live there', as: 'share', tone: 'down' },
];

function regionFigures(game: RailGameState, ware: Ware, region: string): Record<string, number> {
  if (ware === 'wages') { const row = game.wages?.rows[region]; return row ? { day: row.level * usualDay(game), came: row.came } : {}; }
  const row = marketsNow(game)!.goods[ware].rows[region]!;
  const why = priceWhy(game, ware, region);
  return { ...(why ? { usual: why.against } : {}), stock: tons(row.stock), made: tons(row.made), used: tons(row.used), net: tons(row.inward - row.outward) };
}

/** Last month's average price of a good against what it usually is in that month of the year. */
function againstUsual(game: RailGameState, good: Good, regions: string[]): number | undefined {
  const all = regions.map((r) => priceWhy(game, good, r)).filter((w) => w !== undefined);
  return all.length ? mean(all.map((w) => w.price)) / mean(all.map((w) => w.usual)) : undefined;
}

/** The markets' first page: every good and the wages, each with a small picture of its prices. */
function waresPage(game: RailGameState, wares: Prices[], view: OfficeView, base: Base): OfficePage {
  const lead = wares[0]!;
  const period = view.period.unit === 'one' || priceOver(lead, undefined, view.period) === undefined ? { unit: 'year' as const } : view.period;
  const day = usualDay(game);
  const by = view.beside === 'before' || view.beside === 'lastYear' ? view.beside : undefined;
  const live = period.unit !== 'all' && period.end === undefined;
  const parts = wares.map((p): Part => {
    // A day's pay is told in money at today's usual, so that it stands beside the prices.
    const by1 = p.ware === 'wages' ? day : 1;
    const then = by && pricesBefore(p, period, by);
    const was = then && priceOver(p, undefined, then);
    const rows = p.ware === 'wages' ? [] : Object.values(marketsNow(game)!.goods[p.ware].rows);
    const all = (f: (r: GoodsRow) => number) => tons(rows.reduce((s, r) => s + f(r), 0));
    const usual = p.ware === 'wages' ? priceOver(p, undefined, { unit: 'month' }) : againstUsual(game, p.ware, p.regions);
    return {
      key: p.ware, label: WARE_LABEL[p.ware], note: p.ware === 'wages' ? 'a day' : 'a ton', step: { k: 'good', id: p.ware },
      main: (priceOver(p, undefined, period) ?? 0) * by1, ...(was !== undefined ? { beside: was * by1 } : {}), trend: pricesTrend(p, undefined, period).map((t) => ({ ...t, value: t.value * by1 })),
      ...(live ? { more: { ...(usual !== undefined ? { usual } : {}), ...(rows.length ? { stock: all((r) => r.stock), made: all((r) => r.made), used: all((r) => r.used) } : {}) } } : {}),
    };
  });
  const [earlier, later] = [pricesStep(lead, period, -1), pricesStep(lead, period, 1)];
  return {
    ...base, main: 0, bare: true, apart: true, unit: 'price', view: { ...view, period }, measure: 'Price', period: pricesPeriod(lead, period), months: 1,
    ...(earlier ? { earlier } : {}), ...(later ? { later } : {}), ...(parts.some((x) => x.beside !== undefined) ? { besideLabel: by === 'lastYear' ? 'A year before' : 'Before' } : {}),
    splits: ['good'], split: 'good', parts,
    ...(live ? { extras: [{ id: 'usual', label: 'On usual', tip: 'Last month’s price against what it usually is in that month of the year', as: 'usual' as const }, ...GOOD_COLUMNS.filter((c) => c.id === 'stock' || c.id === 'made' || c.id === 'used')] } : {}),
  };
}

function priceFacts(game: RailGameState, p: Prices, region: string | undefined, name: (id: string) => string, view: OfficeView): Fact[] {
  const good = p.ware as Good;
  const rows = marketsNow(game)!.goods[good].rows;
  const inStore = (list: GoodsRow[]) => tons(list.reduce((s, r) => s + r.stock, 0));
  const to = (path: Step[]): OfficeView => ({ path, period: view.period, beside: view.beside === 'none' ? 'none' : 'before' });
  if (region === undefined) {
    const ranked = p.regions.map((r) => ({ r, v: priceOver(p, r, view.period) ?? 0 })).sort((x, y) => y.v - x.v);
    const end = (label: string, x: { r: string; v: number }): Fact => ({ label, value: x.v, as: 'cents', sub: name(x.r), to: to([...view.path, { k: 'region', id: x.r }]) });
    const usual = againstUsual(game, good, p.regions);
    return [
      ...(usual !== undefined ? [{ label: 'Last month', value: priceOver(p, undefined, { unit: 'month' })!, as: 'cents' as const, sub: `${Math.round(usual * 100)}% of its usual`, tip: 'Against what it usually is in that month of the year' }] : []),
      end('Dearest', ranked[0]!), end('Cheapest', ranked.at(-1)!),
      { label: 'The makers count on', value: ordinaryPrice(game, good), as: 'cents', tip: 'What the mines, the furnaces and the farms reckon on in ordinary times, before the freight' },
      { label: 'In store', value: inStore(Object.values(rows)), as: 'count', sub: 'tons over the whole map', to: to([...view.path, { k: 'store' }]) },
    ];
  }
  const row = rows[region]!;
  const why = priceWhy(game, good, region);
  return [
    ...(why ? [{ label: 'Last month', value: why.price, as: 'cents' as const, sub: `${Math.round(why.against * 100)}% of its usual`, tip: why.causes.length ? `${why.causes.map((c) => c.text).join('. ')}` : 'About what it fetches at this time of the year' }] : []),
    { label: 'In store', value: tons(row.stock), as: 'count', sub: 'tons', tip: 'Click for what the month brought and what it took', to: to([...view.path, { k: 'store' }]) },
    ...((row.held ?? 0) > 0 ? [{ label: 'Waiting for cars', value: tons(row.held!), as: 'count' as const, sub: 'tons', tone: 'down' as const, tip: 'Sold to other regions and still in store, because the railroads could not move it' }] : []),
    ...(row.short > 0 ? [{ label: 'Not to be had', value: tons(row.short), as: 'count' as const, sub: 'tons', tone: 'down' as const, tip: 'Wanted at the price, and not to be had' }] : []),
  ];
}

const MADE: Record<Good, string> = { grain: 'Came in from the farms', coal: 'Raised at the mines', iron: 'Made at the furnaces' };

/** What was in store as the month began, what it brought and took, and what is left. */
function storePage(game: RailGameState, book: GoodsBook, p: Prices, region: string | undefined, name: (id: string) => string, asked: OfficeView, base: Base): OfficePage {
  const rows = region === undefined ? Object.values(book.rows) : [book.rows[region]!];
  const off = offMap(game, p.ware as Good, region);
  const all = (f: (r: GoodsRow) => number) => rows.reduce((s, r) => s + f(r), 0) * 1000;
  const splits: SplitId[] = region === undefined ? ['moved', 'region'] : ['moved'];
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0]!;
  const line = (key: string, label: string, main: number, tip?: string): Part => ({ key, label, main, ...(tip ? { tip } : {}) });
  const ways = region === undefined ? [] : [
    ...book.trades.filter((t) => t[1] === region).map((t) => line(`from:${t[0]}`, `Brought from ${name(t[0])}`, t[2] * 1000)),
    ...book.trades.filter((t) => t[0] === region).map((t) => line(`to:${t[1]}`, `Sent to ${name(t[1])}`, -t[2] * 1000)),
  ];
  const parts: Part[] = split === 'region'
    ? Object.entries(book.rows).map(([r, x]) => ({ key: r, label: name(r), main: x.stock * 1000, view: { path: [{ k: 'markets' }, { k: 'good', id: p.ware }, { k: 'region', id: r }, { k: 'store' }] as Step[], split: 'moved' as const } }))
    : [
      { ...line('start', 'In store when the month began', all((r) => r.opening)), start: true },
      ...[line('made', MADE[p.ware as Good], all((r) => r.made)), ...ways, line('landed', off.from, all((r) => r.landed), off.fromTip), line('used', region === undefined ? 'Used' : 'Used here', -all((r) => r.used)),
        line('exported', 'Shipped off the map', -all((r) => r.exported), off.toTip)].filter((x) => Math.abs(x.main) >= 0.5),
    ];
  const main = all((r) => r.stock);
  if (split === 'moved') {
    const rest = main - parts.reduce((s, x) => s + x.main, 0);
    // The ledger rounds each of its lines by itself.
    if (Math.abs(rest) > 5 * (parts.length + rows.length)) parts.push({ key: 'rest', label: 'Lost and unaccounted for', main: rest, rest: true });
  }
  return {
    ...base, main, unit: 'tons', view: { ...asked, split }, measure: 'In store', asOf: `at the close of ${monthLabel(p.closed)}`, period: monthLabel(p.closed), months: 1,
    splits, split, splitNames: { moved: 'What the month did' }, ...(split === 'moved' ? { partMeasure: 'Tons', partWhen: monthLabel(p.closed) } : {}), parts, periods: [], times: [], besides: [],
  };
}

const WAGE_PARTS: Record<keyof WageParts, [up: string, down: string, tip: string]> = {
  works: ['Hands wanted at the works', 'Hands wanted at the works', 'Works founded here, until the hands have come'],
  building: ['Gangs on new railroads and works', 'Little building', 'Against what is built in an ordinary year'],
  mines: ['Coal and iron selling well', 'Coal and iron selling poorly', 'Miners’ and furnace men’s pay slides with the price'],
  times: ['Good times', 'Hard times', 'All over the country alike'],
  settled: ['Fewer newcomers to share the work', 'Newcomers who came for the pay', 'Good pay draws people, and they want work themselves'],
};

/** What moves a region's wage from the usual, as of last month. They are where it is heading, so what it has yet to feel is a line too. */
function wageParts(game: RailGameState, region: string): Part[] {
  const row = game.wages!.rows[region]!;
  const parts = (Object.keys(WAGE_PARTS) as (keyof WageParts)[]).filter((k) => Math.abs(row[k]) >= 0.0005).map((k): Part => ({ key: k, label: WAGE_PARTS[k][row[k] > 0 ? 0 : 1], tip: WAGE_PARTS[k][2], main: row[k] }));
  const rest = row.level - 1 - parts.reduce((s, x) => s + x.main, 0);
  return [
    { key: 'start', label: 'The country’s usual', main: 1, start: true }, ...parts,
    ...(Math.abs(rest) >= 0.0005 ? [{ key: 'rest', label: 'Not felt yet', tip: 'A wage climbs over most of a year and falls more slowly', main: rest, rest: true }] : []),
  ];
}

function wageFacts(game: RailGameState, region: string | undefined): Fact[] {
  const day = usualDay(game);
  const row = region === undefined ? undefined : game.wages?.rows[region];
  return [
    ...(row ? [{ label: 'A day last month', value: row.level * day, as: 'cents' as const, sub: `${Math.round(row.level * 100)}% of the usual` }] : []),
    { label: 'The usual day', value: day, as: 'cents', tip: 'What a laborer earns over the country in ordinary times' },
    ...(row && Math.abs(row.came) >= 0.0005 ? [{ label: 'Newcomers', value: row.came, as: 'share' as const, ...(row.came < 0 ? { tone: 'down' as const } : {}), sub: 'of its people', tip: 'Who came of late for the pay, less those it kept away' }] : []),
  ];
}

// ---- The towns ----

const COUNTS: NonNullable<OfficePage['periods']> = [
  { unit: 'year', label: 'Today', tip: 'As many as live there now' }, { unit: 'all', label: 'Every year', tip: 'By the counts taken each December' },
];
const CAUSES: { id: keyof GrowthParts; label: string; tip: string }[] = [
  { id: 'natural', label: 'Births over deaths', tip: 'Much the same everywhere' },
  { id: 'immigrants', label: 'From abroad', tip: 'Its part of the year’s arrivals' },
  { id: 'settlers', label: 'From elsewhere in the country', tip: 'Settlers moving on, and country people coming to town' },
  { id: 'railroads', label: 'Drawn by the railroads', tip: 'More for better access to markets than it had when the game opened, and fewer for worse' },
  { id: 'pay', label: 'Drawn by the pay', tip: 'More where a day’s work pays over the usual, and fewer where it pays less' },
  { id: 'works', label: 'Hands for its works', tip: 'With their families, or leaving works that closed' },
  { id: 'rush', label: 'After the strike', tip: 'Fortune seekers after a find of coal, oil or ore' },
];

function townsPage(game: RailGameState, network: Network, asked: OfficeView): OfficePage {
  const [, a, b] = asked.path;
  const all = townsOf(network);
  const book = game.worldBook?.towns;
  const today = Math.max(at(game), book?.when.at(-1) ?? 0);
  const state = a?.k === 'state' && all.some((c) => c.state === a.id) ? a.id : undefined;
  const town = [a, b].find((s) => s?.k === 'town');
  const city = town?.k === 'town' ? all.find((c) => c.id === town.id && (state === undefined || c.state === state)) : undefined;
  const path: Step[] = [{ k: 'towns' }, ...(state !== undefined ? [{ k: 'state' as const, id: state }] : []), ...(city ? [{ k: 'town' as const, id: city.id }] : [])];
  const crumbs = path.map((s, i) => ({ label: s.k === 'state' ? s.id : s.k === 'town' ? city!.name : 'Towns', path: path.slice(0, i + 1) }));
  const list = city ? [city] : state === undefined ? all : all.filter((c) => c.state === state);

  /** The counts taken, a year each, and today's after them. */
  const counts = (book?.when ?? []).filter((w) => w < today);
  const people = (c: City, day: number): number | undefined => { if (day === today) return populationNow(game, c); const x = readSeries(book, c.id, day); return x === undefined ? undefined : x * 100; };
  const total = (cs: City[], day: number) => cs.reduce((s, c) => s + (people(c, day) ?? 0), 0);
  const years = new Map<number, number>();
  for (const day of counts) years.set(yearAt(day), day);
  const day = asked.period.unit === 'one' && yearAt(today) !== asked.period.year ? years.get(asked.period.year) ?? today : today;
  const period: Period = day !== today ? { unit: 'one', year: yearAt(day) } : asked.period.unit === 'all' ? { unit: 'all' } : { unit: 'year' };
  const before = counts.filter((w) => w < day).at(-1);
  const then = asked.beside === 'none' || period.unit === 'all' ? undefined : before;
  const view: OfficeView = { path, period, beside: asked.beside === 'none' ? 'none' : 'before', ...(asked.split ? { split: asked.split } : {}) };

  const told = [...[...years].filter(([y]) => y !== yearAt(today)).map(([year, w]) => ({ key: String(year), label: String(year), day: w, period: { unit: 'one' as const, year } })), { key: 'today', label: 'Today', day: today, period: undefined }];
  const states = new Set(list.map((c) => c.state)).size;
  const live = day === today;
  const splits: SplitId[] = [...(!city && state === undefined && states > 1 ? ['state' as const] : []), ...(city ? (live ? ['moved' as const] : []) : ['town' as const]), ...(told.length > 1 && live ? ['time' as const] : [])];
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0];
  const growth = city && live ? growthParts(game, city.id) : undefined;
  const main = total(list, day);
  const was = then === undefined ? undefined : total(list, then);
  const row = (cs: City[]) => (then === undefined ? {} : { beside: total(cs, then) });
  let parts: Part[] = [];
  if (split === 'state') {
    const by = new Map<string, City[]>();
    for (const c of list) by.set(c.state, [...(by.get(c.state) ?? []), c]);
    parts = [...by].map(([id, cs]) => ({ key: id, label: id, step: { k: 'state', id }, main: total(cs, day), ...row(cs), more: { towns: cs.length } }));
  } else if (split === 'town') {
    parts = list.map((c) => ({ key: c.id, label: c.name, step: { k: 'town', id: c.id }, main: people(c, day) ?? 0, ...row([c]), ...(live ? { more: { growing: growthParts(game, c.id).total, roads: railroadsAt(network, c.id).length } } : {}) }));
  } else if (split === 'moved') {
    parts = CAUSES.map((x) => ({ key: x.id, label: x.label, tip: x.tip, main: (growth![x.id] ?? 0) * main })).filter((x) => Math.abs(x.main) >= 0.5);
  } else if (split === 'time') {
    parts = told.map((t, i) => ({ key: t.key, label: t.label, main: total(list, t.day), ...(i ? { beside: total(list, told[i - 1]!.day) } : {}), ...(t.period ? { period: t.period } : {}) }));
  }
  const step = (by: -1 | 1): Period | undefined => {
    if (period.unit === 'all') return undefined;
    const i = told.findIndex((t) => t.day === day) + by;
    const t = told[i];
    return t && (t.period ?? { unit: 'year' });
  };
  const [earlier, later] = [step(-1), step(1)];
  return {
    ...baseOf(crumbs), main, unit: 'count', view, measure: 'People', asOf: live ? 'today' : `at the close of ${yearAt(day)}`, period: live ? 'Today' : String(yearAt(day)), months: 1,
    ...(earlier ? { earlier } : {}), ...(later ? { later } : {}),
    ...(was !== undefined ? { beside: was, since: `since ${monthLabel(then!)}` } : {}), ...(split === 'time' ? { besideLabel: 'The year before' } : then !== undefined ? { besideLabel: monthLabel(then) } : {}),
    splits, ...(split ? { split } : {}), parts,
    splitNames: { moved: 'What it grows by', time: 'Year' }, ...(split === 'moved' ? { partMeasure: 'People a year', partWhen: 'As things stand today', apart: true } : split === 'time' ? { apart: true } : {}),
    ...(split === 'state' ? { extras: [{ id: 'towns', label: 'Towns', tip: 'Towns on the map', as: 'count' as const, sums: true }] } : split === 'town' && live ? { extras: TOWN_COLUMNS } : {}),
    trend: told.map((t) => ({ month: t.day, label: t.label, value: total(list, t.day), within: t.day === day || period.unit === 'all', ...(t.period ? {} : { shut: true }) })), yearly: true,
    periods: COUNTS, times: ['before'], besides: [],
    ...(city && growth ? { facts: townFacts(network, city, growth, main), doors: trafficOf(game, network, city) } : {}),
  };
}

const TOWN_COLUMNS: Extra[] = [
  { id: 'growing', label: 'Growing', tip: 'What it is gaining or losing in a year, as things stand', as: 'share', tone: 'down' },
  { id: 'roads', label: 'Railroads', tip: 'Railroads with a line there', as: 'count' },
];

function townFacts(network: Network, city: City, growth: GrowthParts, people: number): Fact[] {
  const roads = railroadsAt(network, city.id);
  return [
    { label: 'Growing', value: growth.total, as: 'share', sub: `${Math.round(growth.total * people).toLocaleString('en-US').replace('-', '−')} people a year`, ...(growth.total < 0 ? { tone: 'down' as const } : {}), tip: 'As things stand today' },
    { label: 'Railroads', value: roads.length, as: 'count', ...(roads.length ? { tip: roads.map((r) => r.short).join(', ') } : {}) },
    ...(growth.access !== undefined ? [{ label: 'Access to markets', value: growth.access, as: 'share' as const, tip: 'Against what it had when the game opened, or when the railroad first came', ...(growth.access < 0.995 ? { tone: 'down' as const } : {}) }] : []),
  ];
}

/** Your own roads' traffic from the town, where they have any. */
function trafficOf(game: RailGameState, network: Network, city: City): OfficePage['doors'] {
  return officeRoads(game).filter((road) => Object.keys(game.carriage?.[road]?.lanes ?? {}).some((k) => k.startsWith(`${city.id}>`))).slice(0, 3)
    .map((road) => ({ label: `What it sends by the ${network.railroads.get(road)?.short ?? road}`, tip: 'Freight and passengers from here in your own books', to: { path: [{ k: 'road', id: road }, { k: 'gross' }, { k: 'from', id: city.id }], period: { unit: 'year' }, beside: 'before' } }));
}
