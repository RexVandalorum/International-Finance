import { coalStrikes, floodsNow } from './marketShocks';
import type { RevenueSource } from './operations';
import type { CompanyState } from './railGame';
import { worldOf, type RailGameState } from './railGame';
import { harvestsNow, hasRegionMarkets, regionOf } from './regionMarkets';
import type { MonthResult } from './operations';
import { FREIGHT_LABEL } from './traffic';
import { isGermany } from './era';
import { openShare } from './winter';

// Why a railroad's net earnings are up or down on a year ago: which freight
// brought more or less, what its men, its track and its bonds cost it, and
// behind each the crop, the strike, the ice or the new line that did it. It is
// read from the road's own books and the record of the seasons. Nothing here
// is kept or changes the game.

/** Months set against the same months a year before. */
const SPAN = 3;
/** The least a line must move net, as a share of the gross of a year ago, to be told of, and the most lines told. */
const TELLS = 0.01;
const MOST = 4;

export interface EarningsPart {
  key: RevenueSource | 'running' | 'upkeep' | 'interest';
  label: string;
  /** What it did to net earnings: above nought helped. */
  change: number;
  /** What was behind it, as a sentence without its period, when there is something to tell. */
  why?: string;
}

export interface EarningsWhy {
  now: number;
  before: number;
  change: number;
  /** Gross of the same months a year ago. */
  gross: number;
  /** What moved it, the most first. */
  parts: EarningsPart[];
}

interface Reason { pull: number; text: string }

const sum = (rows: MonthResult[], f: (r: MonthResult) => number) => rows.reduce((a, r) => a + f(r), 0);

/** The reasons that bear on one kind of traffic of a road, those above nought for more of it. */
function trafficReasons(state: RailGameState, id: string, source: RevenueSource, months: MonthResult[]): Reason[] {
  const { network } = worldOf(state);
  const c = state.companies[id]!;
  const rr = network.railroads.get(id)!;
  const towns = new Set(rr.segments.flatMap((s) => [s.from, s.to]));
  const out: Reason[] = [];
  /** How something stood over these months, less how it stood over the same months a year ago. */
  const turn = (f: (at: RailGameState) => number) => months.reduce((a, m) => a + f({ ...state, year: m.year, month: m.month }) - f({ ...state, year: m.year - 1, month: m.month }), 0) / months.length;
  const add = (pull: number, more: string, less: string) => { if (Math.abs(pull) >= 0.02) out.push({ pull, text: pull > 0 ? more : less }); };
  const bulk = source === 'grain' || source === 'coal' || source === 'iron';
  if (source === 'grain') {
    const regions = new Set([...towns].map((t) => regionOf(state, t, network)));
    const crop = (at: RailGameState) => {
      const rows = Object.entries(harvestsNow(at));
      const near = rows.filter(([r]) => regions.has(r));
      const mean = (list: typeof rows) => { const all = list.reduce((a, [, h]) => a + h.share, 0); return all > 0 ? list.reduce((a, [, h]) => a + h.share * h.crop, 0) / all : 1; };
      return 0.5 * mean(near) + 0.5 * mean(rows);
    };
    add(turn(crop), 'The crop was better than the year before', 'The crop was poorer than the year before');
  }
  if (source === 'grain' || source === 'merchandise') add(-0.5 * turn((at) => openShare(at)), isGermany(state.scenarioId) ? 'Ice held the rivers for longer' : 'The lakes and canals were shut for longer', 'The boats ran for longer');
  if (source === 'coal') {
    const out = (at: RailGameState) => coalStrikes(at).reduce((a, s) => a + (s.field.towns.some((t) => towns.has(t)) ? 0.5 : 0.1), 0);
    add(-turn(out), 'The miners were out a year ago', 'The miners have been out');
  }
  if (bulk) {
    add(-0.3 * turn((at) => floodsNow(at).filter((r) => r.towns.some((t) => towns.has(t))).length), 'Floods stopped the line a year ago', 'Floods stopped the line');
    const [wanted, , turned] = c.bulk?.[source] ?? [0, 0, 0];
    if (wanted > 0 && turned / wanted > 0.05) out.push({ pull: -turned / wanted, text: `It turned away ${Math.round((turned / wanted) * 100)}% of what it was offered last month` });
  }
  if (source !== 'local' && c.warMonths) out.push({ pull: -0.2, text: 'A rate war has cut its charges' });
  if (c.strike) out.push({ pull: -0.3, text: 'Its men are out' });
  const last = months.at(-1)!;
  const start = last.year + (last.month - 1) / 12 - 1.25;
  const fresh = state.built.filter((b) => b.railroad === id && (b.opened ?? 0) > start);
  if (fresh.length) {
    const longest = fresh.reduce((a, b) => (b.miles > a.miles ? b : a));
    out.push({ pull: fresh.reduce((a, b) => a + b.miles, 0) / Math.max(1, rr.segments.reduce((a, s) => a + s.miles, 0)), text: `Its new line to ${network.cities.get(longest.to)?.name ?? longest.to} is open` });
  }
  // How the same traffic did on every other road, which is how the country's trade went.
  let now = 0;
  let was = 0;
  for (const [other, o] of Object.entries(state.companies)) if (other !== id) {
    const then = yearAgo(o);
    if (!then) continue;
    now += sum(then.now, (r) => r.revenue[source] ?? 0);
    was += sum(then.before, (r) => r.revenue[source] ?? 0);
  }
  if (was > 0) add(0.5 * (now / was - 1), `Every road is earning more on ${source === 'local' ? 'local traffic' : FREIGHT_LABEL[source].toLowerCase()}`, `Every road is earning less on ${source === 'local' ? 'local traffic' : FREIGHT_LABEL[source].toLowerCase()}`);
  return out;
}

/** A road's last months, and the same ones a year before, when its books go back that far. */
function yearAgo(c: CompanyState): { now: MonthResult[]; before: MonthResult[] } | null {
  if (c.results.length < 12 + SPAN) return null;
  return { now: c.results.slice(-SPAN), before: c.results.slice(-12 - SPAN, -12) };
}

/** What moved a road's net earnings on a year ago, or nothing on a map without regional markets or for a road too young to say. */
export function earningsWhy(state: RailGameState, id: string): EarningsWhy | null {
  const c = state.companies[id];
  if (!c || !hasRegionMarkets(state) || !worldOf(state).network.railroads.has(id)) return null;
  const books = yearAgo(c);
  if (!books) return null;
  const { now, before } = books;
  const gross = sum(before, (r) => r.gross);
  const turn = (f: (r: MonthResult) => number) => sum(now, f) - sum(before, f);
  const parts: EarningsPart[] = [];
  const sources = new Set([...now, ...before].flatMap((r) => Object.keys(r.revenue) as RevenueSource[]));
  for (const s of sources) parts.push({ key: s, label: s === 'local' ? 'Local traffic' : FREIGHT_LABEL[s], change: turn((r) => r.revenue[s] ?? 0) });
  parts.push({ key: 'running', label: 'Running costs', change: -turn((r) => r.runningCost) });
  parts.push({ key: 'upkeep', label: 'Upkeep', change: -turn((r) => r.upkeep) });
  parts.push({ key: 'interest', label: 'Interest', change: -turn((r) => r.interest) });
  const told = parts.filter((p) => Math.abs(p.change) >= TELLS * Math.max(1, gross)).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, MOST);
  for (const p of told) {
    if (p.key === 'interest') p.why = p.change < 0 ? 'It owes more, or pays more for it' : 'It owes less, or pays less for it';
    else if (p.key === 'running' || p.key === 'upkeep') p.why = costReason(state, id, p.key, p.change, turn((r) => r.tonMiles + r.passengerMiles) / Math.max(1, sum(before, (r) => r.tonMiles + r.passengerMiles)));
    else {
      const best = trafficReasons(state, id, p.key, now).filter((r) => Math.sign(r.pull) === Math.sign(p.change)).sort((a, b) => Math.abs(b.pull) - Math.abs(a.pull))[0];
      if (best) p.why = best.text;
    }
  }
  return { now: sum(now, (r) => r.net), before: sum(before, (r) => r.net), change: turn((r) => r.net), gross, parts: told };
}

/** Why a road's working expenses moved: the traffic, or what it pays its men. */
function costReason(state: RailGameState, id: string, key: 'running' | 'upkeep', change: number, traffic: number): string | undefined {
  const { network } = worldOf(state);
  let was = 0;
  let is = 0;
  let miles = 0;
  if (state.wages) for (const s of network.railroads.get(id)!.segments) for (const end of [s.from, s.to]) {
    const h = state.wages.history[regionOf(state, end, network) ?? ''];
    if (!h || h.length < 13) continue;
    was += s.miles * h[h.length - 13]!;
    is += s.miles * h[h.length - 1]!;
    miles += s.miles;
  }
  // Wages are over half of the running costs, and less of the upkeep.
  const pay = miles > 0 ? (key === 'running' ? 0.58 : 0.4) * (is / was - 1) : 0;
  const load = (key === 'running' ? 0.7 : 0.3) * traffic;
  const best = Math.abs(pay) > Math.abs(load) && Math.sign(pay) === -Math.sign(change) ? 'pay' : Math.sign(load) === -Math.sign(change) ? 'load' : Math.sign(pay) === -Math.sign(change) ? 'pay' : undefined;
  if (best === 'pay' && Math.abs(pay) >= 0.005) return `The going wage along the line is ${pay > 0 ? 'up' : 'down'}`;
  if (best === 'load' && Math.abs(load) >= 0.01) return traffic > 0 ? 'More traffic to move' : 'Less traffic to move';
  return undefined;
}
