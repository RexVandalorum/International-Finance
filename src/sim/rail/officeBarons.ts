import { baronShortEquity } from './baronPurse';
import { PLAYER } from './control';
import { standings, type Standing } from './ending';
import { shareFirms } from './worksCompany';
import { sharePar } from './firmMarket';
import { coin } from './money';
import type { Network } from './network';
import { at, LONG, monthLabel, yearAt, type Extra, type OfficePage, type OfficeView, type Part, type Period, type SplitId, type StakeId, type Step, type TrendPoint } from './officeBooks';
import { otherRoads, printedResults, runBy } from './officeRoads';
import type { RailGameState } from './railGame';
import { readSeries } from './worldBook';
import { worthSnap, type PartId } from './worthBook';
import { bondQuote } from './wrecking';

// The barons in the Statistician's Office: what each is worth, as the papers
// reckon it, with you among them. What a fortune is in is known only as it
// stands today. What it came to is kept month by month in the world book.

const STAKES: { id: StakeId; label: string; tip: string }[] = [
  { id: 'cash', label: 'Ready money', tip: 'What they could spend tomorrow' },
  { id: 'shares', label: 'Railroad shares', tip: 'At the market’s price today' },
  { id: 'bonds', label: 'Railroad bonds', tip: 'At the market’s price today' },
  { id: 'firms', label: 'Industry and ships', tip: 'Their part of companies in works and in boats' },
  { id: 'owed', label: 'What he owes', tip: 'To his broker, on his shares' },
];

/** Your own account under the same heads as theirs. */
const YOURS: Partial<Record<PartId, StakeId>> = { cash: 'cash', shares: 'shares', bonds: 'bonds', industrials: 'firms', works: 'firms', shipping: 'firms' };
const YOU_OWE: PartId[] = ['marginLoan', 'personalLoan', 'backers'];

interface Men {
  game: RailGameState;
  all: Map<string, Standing>;
  /** The first day the papers' reckonings are kept for, the last month closed, and today. */
  first: number;
  closed: number;
  today: number;
}

function menOf(game: RailGameState): Men {
  const when = game.worldBook?.barons.when ?? [];
  const closed = when.at(-1) ?? (game.finished ? at(game) : at(game) - 1);
  const today = Math.max(closed, at(game));
  return { game, all: new Map(standings(game).map((s) => [s.id, s])), first: when[0] ?? today, closed, today };
}

/** What one of them was worth on a day, or all of them together. */
function worthOn(m: Men, id: string | undefined, day: number): number | undefined {
  if (id === undefined) {
    if (day !== m.today && !m.game.worldBook?.barons.when.includes(day)) return undefined;
    return [...m.all.keys()].reduce((s, x) => s + (worthOn(m, x, day) ?? 0), 0);
  }
  if (day === m.today) return m.all.get(id)?.worth;
  if (id === PLAYER) return m.game.worthHistory[m.game.worthHistory.length - 1 - (m.closed - day)];
  return readSeries(m.game.worldBook?.barons, id, day);
}

// ---- What a fortune is in ----

/** The things a baron owns of one kind. */
function thingsOf(m: Men, network: Network, id: string, kind: StakeId): Part[] {
  const { game } = m;
  const short = (road: string) => network.railroads.get(road)?.short ?? road;
  const books = (road: string) => (game.companies[road]?.results.length ? { view: { path: [{ k: 'rivals' }, { k: 'road', id: road }] as Step[] } } : {});
  switch (kind) {
    case 'cash': return [{ key: 'cash', label: 'Ready money', main: (game.baronCash[id] ?? 0) + baronShortEquity(game, id) }];
    case 'owed': return game.baronPurse?.[id]?.loan ? [{ key: 'loan', label: 'Loan from his broker', main: -game.baronPurse[id].loan }] : [];
    case 'shares': return Object.entries(game.companies).filter(([, c]) => (c.stakes?.[id] ?? 0) > 0)
      .map(([road, c]) => ({ key: `road:${road}`, label: short(road), main: c.stakes[id]! * c.price, count: c.stakes[id]!, price: c.price, ...(runBy(game, road) === id ? { note: 'runs it' } : {}), ...books(road) }));
    case 'bonds': return Object.entries(game.baronBonds?.[id] ?? {}).filter(([, h]) => h.face > 0)
      .map(([road, h]) => { const q = bondQuote(game, road); return { key: `bond:${road}`, label: `${short(road)} bonds`, main: h.face * q, note: `${coin(Math.round(h.face))} face at ${Math.round(q * 1000) / 10}`, ...books(road) }; });
    case 'firms': return shareFirms(game).filter((f) => f.baron === id && (f.block ?? 0) > 0)
      .map((f) => { const p = sharePar(game, f); return { key: `firm:${f.id}:${f.name}`, label: f.name, main: f.block! * p, count: f.block!, price: p }; });
  }
}
const sum = (parts: Part[]): number => parts.reduce((s, p) => s + p.main, 0);

function kindsOf(m: Men, network: Network, id: string): Part[] {
  if (id !== PLAYER) return STAKES.map((s) => ({ key: s.id, label: s.label, tip: s.tip, step: { k: 'stake' as const, id: s.id }, main: sum(thingsOf(m, network, id, s.id)) })).filter((p) => p.main);
  const heads = new Map<string, number>();
  for (const [part, v] of Object.entries(worthSnap(m.game).parts) as [PartId, number][]) {
    const head = YOU_OWE.includes(part) ? 'owed' : YOURS[part] ?? 'else';
    heads.set(head, (heads.get(head) ?? 0) + v);
  }
  return [...STAKES.filter((s) => s.id !== 'owed'), { id: 'else', label: 'Everything else you own', tip: 'Paper on the Exchange, houses, lots and the rest' }, { id: 'owed', label: 'What you owe', tip: 'To your broker, your banker and your backers' }]
    .filter((s) => heads.get(s.id)).map((s) => ({ key: s.id, label: s.label, tip: s.tip, main: heads.get(s.id)! }));
}

// ---- The period ----

interface Days { start: number; end: number }

/** The day a period ends on, and the one it began from, as far as the reckonings go. */
function daysOf(m: Men, period: Period): Days | undefined {
  const { first, closed, today } = m;
  const from = (start: number, end: number): Days | undefined => (end === today || (end <= closed && worthOn(m, undefined, end) !== undefined) ? { start: Math.max(first, start), end } : undefined);
  if (period.unit === 'all') return from(first, today);
  if (period.unit === 'one') return from(period.year * 12 - 1, Math.min(period.year * 12 + 11, today));
  return period.end === undefined ? from(closed - LONG[period.unit], today) : from(period.end - LONG[period.unit], period.end);
}

/** The days a page is told by: the end of each year, or each month in the period and today. */
function daysIn(m: Men, period: Period, d: Days): { day: number; label: string; period?: Period }[] {
  const kept = [...(m.game.worldBook?.barons.when ?? []), ...(m.today > m.closed ? [m.today] : [])];
  if (period.unit === 'all') {
    const last = new Map<number, number>();
    for (const day of kept) last.set(yearAt(day), day);
    return [...last].map(([year, day]) => ({ day, label: day === m.today && day % 12 !== 11 ? `${year} so far` : String(year), period: { unit: 'one', year } }));
  }
  return kept.filter((day) => day > d.start && day <= d.end).map((day) => ({ day, label: day > m.closed ? 'Today' : monthLabel(day), ...(day > m.closed ? {} : { period: { unit: 'month' as const, end: day } }) }));
}

function stepped(m: Men, period: Period, by: -1 | 1): Period | undefined {
  const good = (p: Period) => (daysOf(m, p) ? p : undefined);
  if (period.unit === 'all') return undefined;
  if (period.unit === 'one') return period.year + by > yearAt(m.today) ? undefined : good({ unit: 'one', year: period.year + by });
  const n = LONG[period.unit];
  if (by > 0) return period.end === undefined ? undefined : good(period.end + n >= m.closed ? { unit: period.unit } : { unit: period.unit, end: period.end + n });
  return good({ unit: period.unit, end: (period.end ?? m.closed) - n });
}

// ---- The page ----

const COLUMNS: Extra[] = [
  { id: 'roads', label: 'Roads', tip: 'Railroads in their hands today', as: 'count', sums: true },
  { id: 'miles', label: 'Miles', tip: 'Miles of line in their hands today', as: 'count', sums: true },
];

/** All the barons, one of them, or one kind of thing he owns. */
export function baronsPage(game: RailGameState, network: Network, asked: OfficeView): OfficePage {
  const m = menOf(game);
  const named = asked.path[1]?.k === 'baron' && asked.path[1].id !== PLAYER && m.all.has(asked.path[1].id) ? asked.path[1] : undefined;
  const id = named?.id;
  const kind = named && asked.path[2]?.k === 'stake' && thingsOf(m, network, named.id, asked.path[2].id).length ? asked.path[2] : undefined;
  const path: Step[] = [{ k: 'barons' }, ...(named ? [named] : []), ...(kind ? [kind] : [])];
  const nameOf = (who: string) => (who === PLAYER ? 'You' : m.all.get(who)?.name ?? who);
  const crumbs = [
    { label: 'The barons', path: path.slice(0, 1) }, ...(named ? [{ label: nameOf(named.id), path: path.slice(0, 2) }] : []),
    ...(kind ? [{ label: STAKES.find((s) => s.id === kind.id)!.label, path }] : []),
  ];
  const common = { crumbs, title: crumbs.at(-1)!.label, measure: named ? 'Worth' : 'Worth together', spending: false, traffic: false, counts: 'Shares' };
  if (named && kind) {
    const parts = thingsOf(m, network, named.id, kind.id);
    return {
      ...common, main: sum(parts), view: { ...asked, path, split: 'item' }, period: monthLabel(m.today), asOf: 'today', months: 1,
      splits: ['item'], split: 'item', splitName: kind.id === 'shares' || kind.id === 'bonds' ? 'Railroad' : kind.id === 'firms' ? 'Company' : 'Cash', parts, trend: [], facts: [], doors: [], periods: [], times: [], besides: [],
    };
  }

  const period = daysOf(m, asked.period) ? asked.period : asked.period.unit === 'one' || asked.period.unit === 'all' ? { unit: 'year' as const } : { unit: asked.period.unit };
  const days = daysOf(m, period)!;
  const live = days.end === m.today;
  const main = worthOn(m, id, days.end) ?? 0;
  const by = typeof asked.beside === 'object' ? ('baron' in asked.beside && id !== undefined && asked.beside.baron !== id && m.all.has(asked.beside.baron) ? asked.beside : 'before' as const) : asked.beside;
  const view: OfficeView = { ...asked, path, period, beside: by };
  // A fortune is set beside where it stood as the period began, or the same day a year before, or somebody else's.
  const then = typeof by === 'object' || by === 'none' || period.unit === 'all' ? undefined : by === 'before' ? days.start : Math.min(days.end, m.closed) - 12;
  const beside = typeof by === 'object' ? worthOn(m, by.baron, days.end) : then === undefined || then >= days.end ? undefined : worthOn(m, id, then);

  const told = daysIn(m, period, days);
  const splits: SplitId[] = [...(id === undefined ? ['baron' as const] : live ? ['kind' as const] : []), ...(told.length > 1 ? ['time' as const] : [])];
  const split = asked.split && splits.includes(asked.split) ? asked.split : splits[0];
  let parts: Part[] = [];
  if (split === 'baron') {
    parts = [...m.all.values()].flatMap((s) => {
      const worth = worthOn(m, s.id, days.end);
      const was = then === undefined || beside === undefined ? undefined : worthOn(m, s.id, then) ?? 0;
      if (worth === undefined) return [];
      return [{ key: s.id, label: nameOf(s.id), main: worth, ...(was !== undefined ? { beside: was } : {}), ...(s.gone ? { note: 'has left the game' } : {}), ...(live ? { more: { roads: s.roads, miles: s.miles } } : {}), ...(s.player ? { view: { path: [{ k: 'worth' }] as Step[] } } : { step: { k: 'baron' as const, id: s.id } }) }];
    });
  } else if (split === 'kind') {
    parts = kindsOf(m, network, id!);
    if (typeof by === 'object' && beside !== undefined) {
      const theirs = kindsOf(m, network, by.baron);
      const was = new Map(theirs.map((p) => [p.key, p.main]));
      const here = new Set(parts.map((p) => p.key));
      parts = [...parts.map((p) => ({ ...p, beside: was.get(p.key) ?? 0 })), ...theirs.filter((p) => !here.has(p.key)).map((p) => ({ key: p.key, label: p.label, ...(p.tip ? { tip: p.tip } : {}), main: 0, beside: p.main }))];
    }
  } else if (split === 'time') {
    parts = told.map((d) => {
      const other = typeof by === 'object' ? worthOn(m, by.baron, d.day) : undefined;
      return { key: String(d.day), label: d.label, main: worthOn(m, id, d.day) ?? 0, ...(d.period ? { period: d.period } : {}), ...(other !== undefined ? { beside: other } : {}) };
    });
  }

  const roads = id === undefined ? [] : otherRoads(game).filter((r) => runBy(game, r) === id);
  const s = id === undefined ? undefined : m.all.get(id);
  const net = roads.reduce((a, r) => a + printedResults(game, r).slice(-12).reduce((b, x) => b + x.net, 0), 0);
  const [earlier, later] = [stepped(m, period, -1), stepped(m, period, 1)];
  return {
    ...common, main, view, period: period.unit === 'one' ? (days.end > m.closed ? `${period.year} so far` : String(period.year)) : live ? (days.start >= days.end ? 'Today' : `${monthLabel(days.start + 1)} to today`) : `${monthLabel(days.start + 1)} to ${monthLabel(days.end)}`,
    months: Math.max(1, days.end - days.start), asOf: live ? 'today' : `at the close of ${monthLabel(days.end)}`,
    ...(earlier ? { earlier } : {}), ...(later ? { later } : {}),
    ...(beside !== undefined ? { beside, besideLabel: typeof by === 'object' ? nameOf(by.baron) : by === 'lastYear' ? 'A year before' : 'At the start' } : {}),
    ...(beside !== undefined && by === 'before' ? { since: `since the start of ${monthLabel(days.start + 1)}` } : {}),
    splits, splitNames: { kind: 'What they own' }, ...(split === 'baron' ? { partMeasure: 'Worth' } : {}), ...(split ? { split } : {}), ...(split === 'time' ? { apart: true } : {}), parts,
    ...(split === 'baron' && live ? { extras: COLUMNS } : {}), trend: trendOf(m, id, days),
    facts: id === undefined || !live ? [] : [
      ...(roads.length ? [{ label: 'Railroads', value: s!.roads, as: 'count' as const, sub: `${s!.miles.toLocaleString('en-US')} miles` }, { label: 'Those roads net', value: net, as: 'money' as const, ...(net < 0 ? { tone: 'down' as const } : {}), sub: 'in the last twelve months', tip: 'By the accounts they print', to: { path: [{ k: 'rivals' as const }, { k: 'run' as const, id }], period: { unit: 'year' as const }, beside: 'before' as const } }] : []),
      { label: 'Ready money', value: (game.baronCash[id] ?? 0) + baronShortEquity(game, id), as: 'money' },
    ],
    doors: [], besides: id === undefined ? [] : [...m.all.keys()].filter((x) => x !== id).map((x) => ({ group: 'The barons', label: nameOf(x), to: { baron: x } })).sort((a, b) => Number(b.to.baron === PLAYER) - Number(a.to.baron === PLAYER) || a.label.localeCompare(b.label)),
  };
}

/** The months in a row up to today, for the line under the figure. */
function trendOf(m: Men, id: string | undefined, d: Days): TrendPoint[] {
  const kept = m.game.worldBook?.barons.when ?? [];
  let i = kept.length - 1;
  while (i > 0 && kept[i - 1] === kept[i]! - 1) i--;
  const days = [...kept.slice(Math.max(0, i)), ...(m.today > m.closed ? [m.today] : [])];
  return days.flatMap((day) => {
    const v = worthOn(m, id, day);
    return v === undefined ? [] : [{ month: day, label: day > m.closed ? 'Today' : monthLabel(day), value: v, within: day > d.start && day <= d.end, ...(day > m.closed ? { shut: true } : {}) }];
  });
}
