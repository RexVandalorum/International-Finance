import { PLAYER } from './control';
import { holdingsValue } from './margin';
import { routeMiles } from './network';
import { possessionsValue, upkeep } from './personal';
import { railNetWorth, worldOf, type RailGameState, type RailNews } from './railGame';
import { WORKS } from './works';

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
  household: number;
  dividends: number;
  diary: { year: number; month: number; day?: number; text: string }[];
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
export function buildReport(state: RailGameState, months: number): Report {
  const { network } = worldOf(state);
  const n = Math.max(1, Math.min(months, state.archive.length || 1));
  const past = state.archive.slice(0, n);
  const first = past.at(-1) ?? { year: state.year, month: state.month };
  const last = past[0] ?? { year: state.year, month: state.month };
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
        what: `${p.upgrade === 'double' ? 'Second track' : p.upgrade === 'steel' ? 'Steel rails' : 'New line'}, ${name(p.from)} to ${name(p.to)}, ${p.miles} miles`,
        spent: p.spent, cost: p.cost, stalled: !!p.stalled, waiting: p.stage === 'charter',
      })),
      ...(state.works ?? []).filter((w) => w.railroad === id).map((w) => ({ what: `${WORKS[w.kind].label} at ${name(w.city)}`, spent: w.spent, cost: w.cost, stalled: !!w.stalled, waiting: false })),
    ];
    const about = (x: RailNews) => x.railroad === id || x.text.includes(rr.name) || x.text.includes(`the ${rr.short}`) || x.text.includes(`The ${rr.short}`) || x.text.includes(`our ${rr.short}`);
    const actions: RoadReport['actions'] = REPORT_GROUPS.map((g) => ({
      id: g.id, label: g.label,
      items: [...past].reverse().flatMap((m) => m.items.filter((x) => g.kinds.includes(x.kind) && about(x)).map((x) => ({ year: m.year, month: m.month, day: x.day, text: x.text }))),
    })).filter((g) => g.items.length > 0);
    roads.push({
      id, name: rr.name, short: rr.short, miles: routeMiles(rr),
      now: sums(c.results.slice(-n)),
      before: c.results.length >= 2 * n ? sums(c.results.slice(-2 * n, -n)) : null,
      treasury: c.treasury, bonds: c.bonds, bondInterest: c.bondInterest, dividend: c.dividend, condition: c.condition, strike: (c.strike ?? 0) > 0,
      building, actions,
      price: c.price, priceBefore, high: Math.max(c.price, ...span), low: Math.min(c.price, ...span),
      yours, shares: c.shares, income: yours * c.dividend,
    });
  }
  const diary = past.flatMap((m) => m.items.filter((x) => x.kind === 'personal').map((x) => ({ year: m.year, month: m.month, day: x.day, text: x.text })));
  return {
    months: n, from: { year: first.year, month: first.month }, to: { year: last.year, month: last.month },
    cash: state.cash, shares: holdingsValue(state), possessions: possessionsValue(state), marginLoan: state.marginLoan ?? 0, personalLoan: state.personalLoan ?? 0, backers: state.backers?.capital ?? 0,
    worth: railNetWorth(state), worthBefore: state.worthHistory.at(-1 - n) ?? state.worthHistory[0] ?? railNetWorth(state),
    household: upkeep(state) * n,
    dividends: Object.entries(state.holdings).reduce((s, [id, k]) => s + k * (state.companies[id]?.dividend ?? 0), 0),
    diary: diary.sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month) || (a.day ?? 0) - (b.day ?? 0)), roads, others,
  };
}
