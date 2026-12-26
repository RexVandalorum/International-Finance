import { compareDates, dateAt } from './chronology';
import { periodIndex, samePeriod } from './monthClose';
import { loansOutIncome } from './lending';
import { illicitSince } from './illicit';
import { PLAYER } from './control';
import { firmAt, firmDividends, firmEntries, listedFirms } from './firmMarket';
import { callRate, holdingsValue } from './margin';
import { ADVANCE_RATE } from './financeHouses';
import { loanRate } from './loans';
import { assetIncome, defaulted, exchangeOf, exchangeWorth, instrument, KIND_LABEL } from './exchange';
import { SHORT_FEE } from './street';
import { railShortFee } from './railShort';
import { coin } from './money';
import { routeMiles } from './network';
import { householdLines, possessionsValue, upkeep } from './personal';
import { agentName, agentSalary, DETECTIVES, PRESS_MEN } from './agents';
import { GUARDS_MONTHLY } from './legal';
import { hired, lobbyCost } from './lobbyist';
import { averageCost, railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';
import { WORKS } from './works';
import { poolStakes } from './speculators';
import { worthLines, type WorthLine } from './worthBook';
import { bondQuote, bondsIncome } from './wrecking';

// The report laid on your desk at the end of a month, a quarter or a year:
// what you are worth and how you have lived, and for each road you run its
// earnings, its building and its shares over the period.

export type ReportEvery = 'monthly' | 'quarterly' | 'yearly';

export const REPORT_MONTHS: Record<ReportEvery, number> = { monthly: 1, quarterly: 3, yearly: 12 };
export const REPORT_LABEL: Record<ReportEvery, string> = { monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly' };

/** Whether a report falls due as this month opens. */
export function reportDue(state: RailGameState, every: ReportEvery): boolean {
  if (state.finished || state.worthHistory.length < 2) return false;
  if (every === 'monthly') return true;
  if (every === 'quarterly') return state.month % 3 === 1;
  return state.month === 1;
}

export interface Sums {
  gross: number;
  expenses: number;
  interest: number;
  net: number;
}

export interface RoadReport {
  id: string;
  name: string;
  short: string;
  miles: number;
  now: Sums;
  /** The same number of months before, when the books go back that far. */
  before: Sums | null;
  treasury: number;
  bonds: number;
  bondInterest: number;
  dividend: number;
  condition: number;
  strike: boolean;
  building: { what: string; spent: number; cost: number; stalled: boolean; waiting: boolean }[];
  /** Everything the road did or had done to it in the period, by kind. */
  actions: { id: string; label: string; items: { year: number; month: number; day?: number; text: string }[] }[];
  price: number;
  priceBefore: number;
  high: number;
  low: number;
  yours: number;
  shares: number;
  /** What your shares bring you a year at the present dividend. */
  income: number;
}

export interface Report {
  months: number;
  /** The period covered, first and last month. */
  from: { year: number; month: number };
  to: { year: number; month: number };
  cash: number;
  shares: number;
  possessions: number;
  marginLoan: number;
  personalLoan: number;
  /** Capital in your hands that belongs to your backers. */
  backers: number;
  worth: number;
  worthBefore: number;
  /** Each line of your own account, at the start and the end of the period, with what changed it. */
  worthLines: WorthLine[];
  household: number;
  /** What schemes put in your pocket over the period, by scheme. Already in your cash. */
  illicit: { label: string; amount: number }[];
  /** Closing monthly rates, not reconstructed historical bills. */
  spending: { label: string; monthly: number; household: boolean }[];
  dividends: number;
  diary: { year: number; month: number; day?: number; text: string }[];
  /** The period's biggest news from the Gazette, about you and about the country, newest first. */
  headlines: { year: number; month: number; day?: number; text: string; kind: string; big: boolean }[];
  /** What you hold on the Exchange, at the quoted prices. */
  exchange: number;
  /** Your own buying and selling over the period, oldest first. */
  dealings: { year: number; month: number; side: 'buy' | 'sell'; name: string; qty: string; amount: number; margin: boolean; railroad?: string; pool?: boolean; short?: boolean }[];
  /** What you have in the plungers' pools, at what you put in. */
  pools: number;
  /** Everything you hold, one line each, for the detailed accounts. */
  positions: { name: string; qty: string; value: number; income: number; cost?: number; railroad?: string; asset?: string; kind: string; units: number; price: number; priceBefore: number; short?: boolean }[];
  /** A year's income and charges at present rates. */
  yearly: { label: string; amount: number }[];
  roads: RoadReport[];
  /** Roads you hold shares in but do not run. */
  others: { id: string; short: string; yours: number; shares: number; price: number; priceBefore: number }[];
}

/** How a road's doings are sorted in the report. */
export const REPORT_GROUPS: { id: string; label: string; kinds: RailNews['kind'][] }[] = [
  { id: 'building', label: 'Construction', kinds: ['building'] },
  { id: 'money', label: 'Shares, bonds and dividends', kinds: ['finance', 'dividend'] },
  { id: 'board', label: 'The boardroom', kinds: ['control'] },
  { id: 'rivals', label: 'Rates, pools and rivals', kinds: ['rivals', 'pool', 'market'] },
  { id: 'trouble', label: 'Wrecks, strikes and scandal', kinds: ['event', 'scandal'] },
  { id: 'politics', label: 'Charters and politics', kinds: ['politics'] },
];

function sums(rows: { gross: number; expenses: number; interest: number; net: number }[]): Sums {
  return rows.reduce((s, r) => ({ gross: s.gross + r.gross, expenses: s.expenses + r.expenses, interest: s.interest + r.interest, net: s.net + r.net }), { gross: 0, expenses: 0, interest: 0, net: 0 });
}

/** The report on the months just ended. */
/** An occurrence-based view for the report, not a second news archive.
 * The live Gazette remains grouped by arrival. A close notice delivered on
 * the first belongs in the just-ended report, once it has actually arrived. */
export function reportNewsPeriods(state: RailGameState, months: number, includeCurrent = false): RailGameState['archive'] {
  const periods = state.archive.slice(0, months).map(m => ({ year: m.year, month: m.month, items: [] as RailNews[] }));
  if (includeCurrent && !periods.some(p=>samePeriod(p,state))) periods.unshift({year:state.year,month:state.month,items:[]});
  const byPeriod = new Map(periods.map(p => [periodIndex(p), p]));
  const ids = new Set<string>();
  for (const m of [...state.archive].reverse().concat([{ year: state.year, month: state.month, items: state.news }])) {
    for (const n of m.items) {
      if (n.arrival && compareDates(n.arrival, dateAt(state)) > 0) continue;
      if (!n.arrival && samePeriod(m, state) && !state.finished && (n.day ?? 1) > state.clock.day) continue;
      const at = n.occurred ?? m;
      const p = byPeriod.get(periodIndex(at));
      if (!p || (n.id && ids.has(n.id))) continue;
      if (n.id) ids.add(n.id);
      p.items.push(n);
    }
  }
  for (const p of periods) p.items.sort((a, b) => newsDay(a) - newsDay(b));
  return periods;
}
const newsDay = (n: RailNews) => n.occurred?.day ?? n.day ?? 1;

export function buildReport(state: RailGameState, months: number): Report {
  const snapshots = state.monthClose?.reports;
  if (snapshots && (months === 1 || months === 3 || months === 12)) return snapshots[months];
  return computeReport(state, months);
}

/** Called once after the whole close (including the opening postlude and
 * dated notices) commits. No live position or cash references are kept. */
export function freezeReports(state: RailGameState): void {
  if (!state.monthClose) return;
  state.monthClose.reports = structuredClone({ '1': computeReport(state, 1, true), '3': computeReport(state, 3, true), '12': computeReport(state, 12, true) });
}
/** Live portfolio and closed reports use the same valuation rules. */
export function currentPositions(state:RailGameState, n:number):Report['positions'] {
  const {network}=worldOf(state);
  const x=exchangeOf(state);
  const held: Report['positions'] = [
    ...Object.entries(state.holdings).filter(([, k]) => k > 0).map(([id, k]) => {
      const c = state.companies[id]!;
      const avg = averageCost(state, id);
      const priceBefore = c.priceHistory.at(-1 - n) ?? c.priceHistory[0] ?? c.price;
      return {
        name: network.railroads.get(id)?.short ?? id, qty: `${k.toLocaleString('en-US')} shares`, value: k * c.price, income: k * c.dividend, railroad: id,
        kind: 'Railroad shares', units: k, price: c.price, priceBefore, ...(avg !== undefined ? { cost: avg * k } : {}),
      };
    }),
    ...Object.entries(x.held).filter(([, lots]) => lots > 0).map(([id, lots]) => {
      const i = instrument(id)!;
      const price = x.prices[id] ?? 0;
      const h = x.history[id] ?? [];
      const priceBefore = h.at(-1 - n) ?? h[0] ?? price;
      return {
        name: i.short, qty: `${lots.toLocaleString('en-US')} ${lots === 1 ? 'lot' : 'lots'}`, value: lots * i.lot * price, income: lots * i.lot * (i.income ?? 0), cost: x.cost[id] ?? 0,
        asset: id, kind: KIND_LABEL[i.kind], units: lots, price, priceBefore,
      };
    }),
    ...Object.entries(state.bondsHeld ?? {}).filter(([, h]) => h.face > 0).map(([id, h]) => {
      const c = state.companies[id];
      const price = bondQuote(state, id) * 100;
      const income = c && c.receivership === 0 && c.bonds > 0 ? h.face * (c.bondInterest / c.bonds) : 0;
      return {
        name: `${network.railroads.get(id)?.short ?? id} bonds`, qty: `${coin(h.face)} face`, value: (h.face * price) / 100, income, cost: h.cost, railroad: id,
        kind: 'Railroad bonds', units: h.face, price, priceBefore: price,
      };
    }),
    // Shorts: worth minus what buying them back would cost, against what the sale brought; their income is owed, not paid.
    ...Object.entries(state.railShorts ?? {}).filter(([id, p]) => p.shares > 0 && state.companies[id]).map(([id, p]) => {
      const c = state.companies[id]!;
      const priceBefore = c.priceHistory.at(-1 - n) ?? c.priceHistory[0] ?? c.price;
      return {
        name: network.railroads.get(id)?.short ?? id, qty: `${p.shares.toLocaleString('en-US')} shares`, value: -p.shares * c.price, income: -p.shares * (c.dividend ?? 0), cost: -p.proceeds, railroad: id,
        kind: 'Railroad shares', units: p.shares, price: c.price, priceBefore, short: true,
      };
    }),
    ...Object.entries(x.short ?? {}).filter(([id, p]) => p.lots > 0 && instrument(id)).map(([id, p]) => {
      const i = instrument(id)!;
      const price = x.prices[id] ?? i.base;
      const h = x.history[id] ?? [];
      const priceBefore = h.at(-1 - n) ?? h[0] ?? price;
      return {
        name: i.short, qty: `${p.lots.toLocaleString('en-US')} ${p.lots === 1 ? 'lot' : 'lots'}`, value: -p.lots * i.lot * price, income: i.income && !defaulted(state, i) ? -p.lots * i.lot * i.income : 0, cost: -p.proceeds,
        asset: id, kind: KIND_LABEL[i.kind], units: p.lots, price, priceBefore, short: true,
      };
    }),
    // Shares in listed industrial firms, yours and other men's, and shorts in them.
    ...listedFirms(state).flatMap(({ key, f }) => {
      const q = f.quote!;
      const priceBefore = q.history.at(-1 - n) ?? q.history[0] ?? q.price;
      const each = firmDividends(f) / Math.max(1, f.shares!);
      const base = { name: f.name, kind: 'Industrial shares', price: q.price, priceBefore };
      const p = state.firmShorts?.[key];
      return [
        ...((f.mine ?? 0) > 0 ? [{ ...base, qty: `${f.mine!.toLocaleString('en-US')} shares`, value: f.mine! * q.price, income: f.mine! * each, units: f.mine!, ...(f.cost !== undefined ? { cost: f.cost } : {}) }] : []),
        ...(p ? [{ ...base, qty: `${p.shares.toLocaleString('en-US')} shares`, value: -p.shares * q.price, income: -p.shares * each, cost: -p.proceeds, units: p.shares, short: true }] : []),
      ];
    }),
  ];
  const positions = held.sort((a, b) => Number(!!a.short) - Number(!!b.short) || Math.abs(b.value) - Math.abs(a.value));
  return positions;
}

function computeReport(state: RailGameState, months: number, frozen = false): Report {
  const { network } = worldOf(state);
  const n = Math.max(1, Math.min(months, state.archive.length || 1));
  const past = reportNewsPeriods(state, n);
  const first = past.at(-1) ?? { year: state.year, month: state.month };
  const last = past[0] ?? { year: state.year, month: state.month };
  const start = periodIndex(first), end = periodIndex(last);
  const inPeriod = (d: { year: number; month: number }) => periodIndex(d) >= start && periodIndex(d) <= end;
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const roads: RoadReport[] = [];
  const others: Report['others'] = [];
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id);
    if (!rr) continue;
    const yours = state.holdings[id] ?? 0;
    const priceBefore = c.priceHistory.at(-1 - n) ?? c.priceHistory[0] ?? c.price;
    if (c.controller !== PLAYER) {
      if (yours > 0) others.push({ id, short: rr.short, yours, shares: c.shares, price: c.price, priceBefore });
      continue;
    }
    const span = c.priceHistory.slice(-1 - n);
    const building: RoadReport['building'] = [
      ...state.projects.filter((p) => p.railroad === id).map((p) => ({
        what: `${p.upgrade === 'double' ? 'Second track' : p.upgrade === 'steel' ? 'Steel rails' : p.upgrade === 'stop' ? `Depot at ${p.stop}` : 'New line'}, ${name(p.from)} to ${name(p.to)}, ${p.miles} miles`,
        spent: p.spent, cost: p.cost, stalled: !!p.stalled, waiting: p.stage === 'charter',
      })),
      ...(state.works ?? []).filter((w) => w.railroad === id).map((w) => ({ what: `${WORKS[w.kind].label} at ${name(w.city)}`, spent: w.spent, cost: w.cost, stalled: !!w.stalled, waiting: false })),
    ];
    const about = (x: RailNews) => x.railroad === id || x.text.includes(rr.name) || x.text.includes(`the ${rr.short}`) || x.text.includes(`The ${rr.short}`) || x.text.includes(`our ${rr.short}`);
    const actions: RoadReport['actions'] = REPORT_GROUPS.map((g) => ({
      id: g.id, label: g.label,
      items: [...past].reverse().flatMap((m) => m.items.filter((x) => g.kinds.includes(x.kind) && about(x)).map((x) => ({ year: m.year, month: m.month, day: newsDay(x), text: x.text }))),
    })).filter((g) => g.items.length > 0);
    roads.push({
      id, name: rr.name, short: rr.short, miles: routeMiles(rr),
      now: sums(c.results.filter(inPeriod)),
      before: c.results.filter(r => periodIndex(r) >= start - n && periodIndex(r) < start).length >= n ? sums(c.results.filter(r => periodIndex(r) >= start - n && periodIndex(r) < start)) : null,
      treasury: c.treasury, bonds: c.bonds, bondInterest: c.bondInterest, dividend: c.dividend, condition: c.condition, strike: (c.strike ?? 0) > 0,
      building, actions,
      price: c.price, priceBefore, high: Math.max(c.price, ...span), low: Math.min(c.price, ...span),
      yours, shares: c.shares, income: yours * c.dividend,
    });
  }
  const dealings: Report['dealings'] = (state.ledger ?? [])
    .filter(d => periodIndex(d) >= start && (!frozen || periodIndex(d) <= end))
    .map((d) => {
      if (d.pool) return { year: d.year, month: d.month, side: d.side, amount: d.amount, margin: false, name: d.pool, qty: '', pool: true };
      const i = d.exchange ? instrument(d.id) : undefined;
      const rr = d.exchange || d.firm ? undefined : network.railroads.get(d.id);
      return {
        year: d.year, month: d.month, side: d.side, amount: d.amount, margin: !!d.margin, ...(d.short ? { short: true } : {}),
        name: d.firm ?? i?.short ?? rr?.short ?? d.id,
        qty: i ? `${d.qty.toLocaleString('en-US')} ${d.qty === 1 ? 'lot' : 'lots'}` : `${d.qty.toLocaleString('en-US')} shares`,
        ...(rr ? { railroad: rr.id } : {}),
      };
    });
  const x = exchangeOf(state);
  const positions=currentPositions(state,n);
  const shareDividends = Object.entries(state.holdings).reduce((s, [id, k]) => s + k * (state.companies[id]?.dividend ?? 0), 0);
  // What your shorts cost: the loan of the paper, and the income it pays, which you owe its lender.
  let shortFees = 0;
  let shortOwed = 0;
  for (const [id, p] of Object.entries(x.short ?? {})) {
    const i = instrument(id);
    if (!i) continue;
    shortFees += p.lots * i.lot * (x.prices[id] ?? i.base) * SHORT_FEE;
    if (i.income && !defaulted(state, i)) shortOwed += p.lots * i.lot * i.income;
  }
  for (const [id, p] of Object.entries(state.railShorts ?? {})) {
    const c = state.companies[id];
    if (!c) continue;
    shortFees += p.shares * c.price * railShortFee(state, id);
    shortOwed += p.shares * (c.dividend ?? 0);
  }
  for (const [key, p] of Object.entries(state.firmShorts ?? {})) {
    const f = firmAt(state, key)?.f;
    if (!f?.quote) continue;
    shortFees += p.shares * f.quote.price * SHORT_FEE;
    shortOwed += (p.shares * firmDividends(f)) / Math.max(1, f.shares!);
  }
  const firmIncome = firmEntries(state).filter((e) => !e.yours).reduce((s, { f }) => s + ((f.mine ?? 0) * firmDividends(f)) / Math.max(1, f.shares!), 0);
  const yearly: Report['yearly'] = [
    { label: 'Dividends on railroad shares', amount: shareDividends },
    { label: 'Coupons and dividends on the Exchange', amount: assetIncome(state) },
    ...(firmIncome > 0 ? [{ label: 'Dividends on shares in industry', amount: firmIncome }] : []),
    ...(bondsIncome(state) > 0 ? [{ label: 'Coupons on railroad bonds', amount: bondsIncome(state) }] : []),
    ...(loansOutIncome(state) > 0 ? [{ label: 'Interest on money you have lent', amount: loansOutIncome(state) }] : []),
    ...(upkeep(state) > 0 ? [{ label: `The household, ${coin(upkeep(state))} a month`, amount: -upkeep(state) * 12 }] : []),
    ...(shortFees > 0 ? [{ label: 'The loan of what you have sold short', amount: -shortFees }] : []),
    ...(shortOwed > 0 ? [{ label: 'Dividends and coupons owed on your shorts', amount: -shortOwed }] : []),
    ...((state.marginLoan ?? 0) > 0 ? [{ label: 'Interest to your broker', amount: -(state.marginLoan ?? 0) * callRate(state) }] : []),
    ...((state.personalLoan ?? 0) > 0 ? [{ label: 'Interest to your banker', amount: -(state.personalLoan ?? 0) * loanRate(state) }] : []),
    ...(state.interest?.advance ? [{ label: 'Interest to the finance company', amount: -state.interest.advance * ADVANCE_RATE }] : []),
  ];
  const diary = past.flatMap((m) => m.items.filter((x) => x.kind === 'personal').map((x) => ({ year: m.year, month: m.month, day: newsDay(x), text: x.text })));
  // The Gazette in brief: the big events first, then the country's news and the barons' doings.
  const rank = (n: RailNews) => (n.pop ? 0 : n.kind === 'event' ? 1 : n.kind === 'politics' || n.kind === 'scandal' ? 2 : n.kind === 'rivals' || n.kind === 'control' ? 3 : ['building', 'finance', 'pool', 'dividend', 'market'].includes(n.kind) ? 4 : 9);
  const headlines = past
    .flatMap((m) => m.items.map((n) => ({ year: m.year, month: m.month, ...(n.day || n.occurred ? { day: newsDay(n) } : {}), text: n.text, kind: n.kind, big: !!n.pop, r: rank(n) })))
    .filter((h) => h.r < 9)
    .sort((x, y) => x.r - y.r || y.year - x.year || y.month - x.month || (y.day ?? 0) - (x.day ?? 0))
    .slice(0, 10)
    .sort((x, y) => y.year - x.year || y.month - x.month || (y.day ?? 0) - (x.day ?? 0))
    .map(({ r: _r, ...h }) => h);
  return {
    headlines,
    months: n, from: { year: first.year, month: first.month }, to: { year: last.year, month: last.month },
    cash: state.cash, shares: holdingsValue(state), possessions: possessionsValue(state), marginLoan: state.marginLoan ?? 0, personalLoan: state.personalLoan ?? 0, backers: state.backers?.capital ?? 0,
    worthLines: worthLines(state, n, (id) => network.railroads.get(id)?.short ?? id, frozen ? last : undefined),
    worth: railNetWorth(state), worthBefore: state.worthHistory.at(-1 - n) ?? state.worthHistory[0] ?? railNetWorth(state),
    household: (state.cashBook ?? []).filter(inPeriod).reduce((sum, m) => sum + (m.lines['The household'] ?? 0), 0),
    illicit: illicitSince(state, first, frozen ? last : undefined).map(({ label, amount }) => ({ label, amount })),
    spending: [
      ...householdLines(state).map((l) => ({ ...l, household: true })),
      ...(hired(state) ? [{ label: `Your lobbyist, ${hired(state)!.name}`, monthly: lobbyCost(state), household: false }] : []),
      ...(state.agents?.press ? [{ label: agentName(state, PRESS_MEN[state.agents.press]), monthly: agentSalary(state, PRESS_MEN[state.agents.press]), household: false }] : []),
      ...(state.agents?.detective ? [{ label: agentName(state, DETECTIVES[state.agents.detective]), monthly: agentSalary(state, DETECTIVES[state.agents.detective]), household: false }] : []),
      ...(state.legal?.guards ? [{ label: 'Bodyguards', monthly: GUARDS_MONTHLY, household: false }] : []),
      ...((state.personalLoan ?? 0) > 0 ? [{ label: 'Interest to your banker', monthly: ((state.personalLoan ?? 0) * loanRate(state)) / 12, household: false }] : []),
    ],
    dividends: Object.entries(state.holdings).reduce((s, [id, k]) => s + k * (state.companies[id]?.dividend ?? 0), 0),
    exchange: exchangeWorth(state), pools: poolStakes(state), dealings, positions, yearly,
    diary: diary.sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month) || (a.day ?? 0) - (b.day ?? 0)), roads, others,
  };
}
