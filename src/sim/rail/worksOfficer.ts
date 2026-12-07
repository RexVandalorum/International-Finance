import { PLAYER } from './control';
import { cashMonths, executive, hash, MORALE_START, postFor, UNREST, type Executive } from './executives';
import { citiesServed } from './network';
import { trailing, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';
import { orderWork, WORK_KINDS, WORKS, workCost, worksGain, workProblem, type WorkKind } from './works';
import { cur } from './money';
import type { ContractTerms } from './building';

// Works along the line, left to the chief engineer. You give him a budget for
// the year, a share of the road's gross; he finds the works that will pay and
// lets the contracts himself as long as the money holds and the till can bear
// it. A work he wants that is more than his budget comes to you to fund or put
// off. With no budget at all he asks before every one.

/** What the officer may spend on works in a year, as a share of the road's gross, at each setting. */
export const WORKS_BUDGET_SHARE = [0, 0.03, 0.06, 0.12] as const;
export const WORKS_BUDGET_LABEL: Record<number, string> = {
  0: 'Ask me before each one',
  1: 'A modest sum: 3% of gross',
  2: 'A liberal sum: 6% of gross',
  3: 'Build all that pays: 12% of gross',
};
/** The setting when none has been chosen. */
export const WORKS_BUDGET_DEFAULT = 1;
/** Where each temper sets the works budget. */
const WORKS_TEMPER: Record<string, number> = { skimper: 1, sound: 2, perfectionist: 3 };
/** Months before an officer asks again for money for works, and before a work put off is asked for again. */
export const ASK_GAP = 3;
export const DEFER_MONTHS = 12;
/** Months of results the road needs before anyone can judge what a work would bring. */
const MIN_RESULTS = 6;
/** The till must hold this many months of outgoings before he lets a contract on his own say, and he never commits more than this share of it. */
const CASH_TO_BUILD = 3;
const CASH_SHARE = 0.5;

/** A work an officer wants and you must fund or put off. */
export interface WorkAsk {
  railroad: string;
  city: string;
  kind: WorkKind;
  /** The price when he asked. */
  cost: number;
  /** What he reckons it brings in or saves, a year. */
  gain: number;
  /** His budget left for the year when he asked. */
  room: number;
  /** Who asks: an officer's name, or the road's engineers when the post is vacant. */
  by: string;
  /** Asked by the road's engineers together, with no chief engineer hired. */
  many?: boolean;
  /** The month he asked in, as year × 12 + month, so the request reaches your desk on the day of its news. */
  made?: number;
}

const turnOf = (state: RailGameState) => state.year * 12 + state.month;
const askKey = (railroad: string, city: string, kind: WorkKind) => `${railroad}:${city}:${kind}`;

export function worksBudgetLevel(c: CompanyState): number {
  return c.worksBudget ?? WORKS_BUDGET_DEFAULT;
}

/** The officer who builds works on this road, when one is hired. */
export function worksOfficer(c: CompanyState): Executive | null {
  const e = executive(c, postFor('works'));
  return e && !e.self ? e : null;
}

/** Who writes about works: the officer by name, or the road's engineers. */
export function worksBy(state: RailGameState, railroad: string): string {
  const c = state.companies[railroad]!;
  const e = worksOfficer(c);
  const rr = worldOf(state).network.railroads.get(railroad);
  return e ? `${e.name}, chief engineer of the ${rr?.short ?? railroad}` : `The engineers of the ${rr?.short ?? railroad}`;
}

/** The year's works budget in money, and what is left of it. */
export function worksBudget(state: RailGameState, railroad: string): { budget: number; spent: number; room: number } {
  const c = state.companies[railroad]!;
  const budget = Math.round((trailing(c.results, 12).gross * WORKS_BUDGET_SHARE[worksBudgetLevel(c)]!) / 1000) * 1000;
  const now = turnOf(state);
  const spent = (c.worksOrdered ?? []).filter((o) => now - o.turn < 12).reduce((s, o) => s + o.cost, 0);
  return { budget, spent, room: Math.max(0, budget - spent) };
}

/** Where a hired officer sets the works budget: his temper, and nothing at all with a bare till. */
export function officerWorksBudget(c: CompanyState, e: Executive): number {
  if (cashMonths(c) < 1) return 0;
  return WORKS_TEMPER[e.temper] ?? WORKS_BUDGET_DEFAULT;
}

interface Pick {
  city: string;
  kind: WorkKind;
  gain: number;
  cost: number;
}

/**
 * The works worth building on a road, best first: each pays back within its usual term.
 * Company housing is worth it while the men are restless, for the strikes it heads off.
 * A middling officer misjudges what a work will bring, so his list is out of order.
 */
export function worksWanted(state: RailGameState, railroad: string, skill: number): Pick[] {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const c = state.companies[railroad];
  if (!rr || !c) return [];
  const now = turnOf(state);
  const deferred = state.worksDeferred ?? {};
  const restless = (c.morale ?? MORALE_START) < UNREST + 0.1;
  const out: (Pick & { score: number })[] = [];
  for (const city of citiesServed(rr)) {
    for (const kind of WORK_KINDS) {
      if (workProblem(state, railroad, city, kind)) continue;
      if (now - (deferred[askKey(railroad, city, kind)] ?? -Infinity) < DEFER_MONTHS) continue;
      const gain = worksGain(state, railroad, city, kind);
      const cost = workCost(state, railroad, city, kind);
      const pays = gain * WORKS[kind].payback >= cost * 0.95;
      if (!pays && !(kind === 'housing' && restless)) continue;
      const guess = 1 + (hash(`${state.seed}|${railroad}|${city}|${kind}|${state.year}`) - 0.5) * 2 * (1 - skill);
      out.push({ city, kind, gain, cost, score: (pays ? gain : cost / WORKS[kind].payback) * guess });
    }
  }
  return out.sort((a, b) => b.score - a.score).map(({ score: _, ...p }) => p);
}

/** A month of works on your roads: the officer lets what his budget covers and asks for the rest. Mutates the state. */
export function worksOfficerMonth(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  const now = turnOf(state);
  // Requests lapse when the road is no longer yours to run, or the work can no longer go in.
  state.worksAsks = (state.worksAsks ?? []).filter((a) => {
    const c = state.companies[a.railroad];
    return c && c.controller === PLAYER && c.receivership === 0 && !workProblem(state, a.railroad, a.city, a.kind);
  });
  // The engineers go over the line once a quarter.
  if (state.month % 3 !== 1) return;
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0) continue;
    if (c.results.length < MIN_RESULTS) continue;
    const rr = network.railroads.get(id);
    if (!rr || !rr.segments.length) continue;
    // One request at a time from each road, and one of his own works under way.
    if (state.worksAsks.some((a) => a.railroad === id)) continue;
    if ((state.works ?? []).some((w) => w.railroad === id && w.auto)) continue;
    const e = worksOfficer(c);
    const wanted = worksWanted(state, id, e?.skill ?? 0.5);
    if (!wanted.length) continue;
    const { room } = worksBudget(state, id);
    const months = cashMonths(c);
    const fits = months >= CASH_TO_BUILD ? wanted.find((p) => p.cost <= room && p.cost <= c.treasury * CASH_SHARE) : undefined;
    if (fits) {
      orderWork(state, id, fits.city, fits.kind, news);
      state.works!.at(-1)!.auto = true;
      (c.worksOrdered ??= []).push({ turn: now, cost: state.works!.at(-1)!.cost });
      c.worksOrdered = c.worksOrdered.filter((o) => now - o.turn < 12);
      continue;
    }
    // Nothing fits the budget: he asks for the best of them, now and then, while the till has something in it.
    if (months < 1) continue;
    const seen = (state.advised ??= {});
    const key = `${id}:worksAsk`;
    if (now - (seen[key] ?? -Infinity) < ASK_GAP) continue;
    const best = wanted[0]!;
    seen[key] = now;
    const by = worksBy(state, id);
    state.worksAsks.push({ railroad: id, city: best.city, kind: best.kind, cost: best.cost, gain: Math.round(best.gain), room, by, ...(e ? {} : { many: true }), made: state.year * 12 + state.month });
    const where = network.cities.get(best.city)?.name ?? best.city;
    const [ask, their, they] = e ? ['asks', 'his', 'He reckons'] : ['ask', 'their', 'They reckon'];
    const over = room > 0 ? `more than the ${money(room)} left in ${their} budget for works` : worksBudgetLevel(c) === 0 ? `since you have ${e ? 'him' : 'them'} ask before every work` : `and ${their} budget for works is spent for the year`;
    news.push({ kind: 'advice', tab: 'construction', railroad: id, text: `${by} ${ask} for ${money(best.cost)} for ${WORKS[best.kind].label.toLowerCase()} at ${where}, ${over}. ${they} it would bring in or save about ${money(best.gain)} a year.` });
  }
}

const money = (n: number) => `${cur()}${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`;

/** Fund a work an officer asked for, on the terms you choose: local men for cash when none are given. Mutates the state; the caller checks it was asked for and can still go in. */
export function fundAsk(state: RailGameState, railroad: string, city: string, kind: WorkKind, news: RailNews[], terms?: ContractTerms): void {
  state.worksAsks = (state.worksAsks ?? []).filter((a) => !(a.railroad === railroad && a.city === city && a.kind === kind));
  orderWork(state, railroad, city, kind, news, terms && (terms.contractor !== 'local' || terms.mix) ? terms : undefined);
}

/** Put a work off for a year. Mutates the state. */
export function deferAsk(state: RailGameState, railroad: string, city: string, kind: WorkKind): void {
  state.worksAsks = (state.worksAsks ?? []).filter((a) => !(a.railroad === railroad && a.city === city && a.kind === kind));
  (state.worksDeferred ??= {})[askKey(railroad, city, kind)] = turnOf(state);
  // Drop what has lapsed, so the record stays small.
  const now = turnOf(state);
  for (const [k, t] of Object.entries(state.worksDeferred)) if (now - t >= DEFER_MONTHS) delete state.worksDeferred[k];
}

/** Whether a work is one an officer has asked you for. */
export function askFor(state: RailGameState, railroad: string, city: string, kind: WorkKind): WorkAsk | undefined {
  return (state.worksAsks ?? []).find((a) => a.railroad === railroad && a.city === city && a.kind === kind);
}
