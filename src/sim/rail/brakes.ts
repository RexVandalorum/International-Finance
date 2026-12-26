import { calendarNow, fundsTrack } from './datedHistory';
import { PLAYER } from './control';
import { isInterest } from './era';
import { passed } from './federal';
import { interestOf } from './interest';
import { coin } from './money';
import { routeMiles } from './network';
import { buildPrice } from './prices';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The block, the lock and the brake. One train at a time on each length of
// line, signals that cannot be pulled off against the points, and a brake that
// goes on by itself when the train comes in two. The companies knew all three
// by 1870 and fitted them as they could afford to. After Armagh, in 1889,
// Parliament made every line have them, and let the companies borrow for it.

export interface BrakeWork { cost: number; spent: number; due: number; from: number; debentures?: boolean }
export interface BrakeBooks {
  /** How much of each company's line is fitted, 0 to 1, once it has been yours. */
  fitted: Record<string, number>;
  works?: Record<string, BrakeWork>;
  /** The month by which the law wants every line fitted. */
  law?: number;
  /** The month a company was last fined for being behind. */
  fined?: Record<string, number>;
}

export const BRAKES_FROM = 1870;
export const BRAKE_MONTHS = 24;
/** What fitting a mile costs, and how much more when every company in the country wants it at once. */
export const BRAKE_MILE = 2_400;
export const RUSH = 1.3;
/** The time the Board of Trade gives. */
export const LAW_MONTHS = 30;
export const FINE_MILE = 60;
const FINE_EVERY = 6;
/** How far a line fitted from end to end cuts collisions, and wrecks on bad track. */
const COLLISIONS = 0.7;
const WRECKS = 0.3;

/** How much of an ordinary company's line had them, by year. */
const HISTORY: readonly (readonly [number, number])[] = [[1860, 0], [1870, 0.08], [1880, 0.4], [1889, 0.75], [1892, 1]];
function usual(year: number): number {
  const i = HISTORY.findIndex(([y]) => y > year);
  if (i < 0) return 1;
  if (i === 0) return 0;
  const [[a, x], [b, y]] = [HISTORY[i - 1]!, HISTORY[i]!];
  return x + ((y - x) * (year - a)) / (b - a);
}

export const brakesOf = (state: Pick<RailGameState, 'interest'>): BrakeBooks | undefined => state.interest?.brakes;
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const milesOf = (state: RailGameState, id: string) => { const r = worldOf(state).network.railroads.get(id); return r ? routeMiles(r) : 0; };

/** How much of a company's line is fitted. */
export function fitted(state: RailGameState, road: string): number {
  if (!isInterest(state.scenarioId)) return 0;
  const history = usual(calendarNow(state) / 12);
  const own = brakesOf(state)?.fitted[road];
  return state.companies[road]?.controller === PLAYER ? own ?? history : Math.max(own ?? 0, history);
}

/** What it does to the odds of a wreck. */
export function brakeFactor(state: RailGameState, road: string, kind: 'collision' | 'wreck'): number {
  return 1 - (kind === 'collision' ? COLLISIONS : WRECKS) * fitted(state, road);
}

export const brakeLaw = (state: RailGameState): number | undefined => brakesOf(state)?.law;
export function brakeCost(state: RailGameState, road: string): number {
  return Math.round((milesOf(state, road) * BRAKE_MILE * (1 - fitted(state, road)) * buildPrice(state) * (brakeLaw(state) !== undefined ? RUSH : 1)) / 1000) * 1000;
}

export function brakeProblem(state: RailGameState, road: string, debentures = false): string | null {
  const c = state.companies[road];
  if (!isInterest(state.scenarioId) || state.finished || c?.controller !== PLAYER) return 'You do not run this company.';
  if (calendarNow(state) / 12 < BRAKES_FROM) return 'Nobody makes them yet.';
  if (brakesOf(state)?.works?.[road]) return 'The men are fitting it now.';
  if (!(brakeCost(state, road) > 0)) return 'Every mile has it.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  if (debentures && brakeLaw(state) === undefined) return 'Parliament has not said that a company may borrow for it.';
  return !debentures && c.treasury < Math.ceil(brakeCost(state, road) / BRAKE_MONTHS) * 3 ? 'There is not enough in the treasury to begin.' : null;
}

/** Fit a road from end to end, out of the treasury or, once the law allows it, with debentures. The caller checks brakeProblem. Mutates the state. */
export function fitBrakes(state: RailGameState, road: string, debentures: boolean, news: RailNews[]): void {
  const g = (interestOf(state).brakes ??= { fitted: {} });
  g.fitted[road] ??= fitted(state, road);
  const cost = brakeCost(state, road);
  g.works = { ...g.works, [road]: { cost, spent: 0, due: calendarNow(state) + BRAKE_MONTHS, from: g.fitted[road]!, ...(debentures ? { debentures: true } : {}) } };
  news.push({ kind: 'building', railroad: road, text: `The ${shortOf(state, road)} will work every train by the block, lock its signals to its points, and put a brake on every carriage that goes on by itself if the train comes in two. It will take two years and cost ${coin(cost)}.` });
}

/** A month of fitting, and of the law. Mutates the state. */
export function brakesMonth(state: RailGameState, news: RailNews[]): void {
  const year = calendarNow(state) / 12;
  if (year < BRAKES_FROM) return;
  const g = (interestOf(state).brakes ??= { fitted: {} });
  const now = calendarNow(state);
  // From the day a company is yours, it has what you give it.
  for (const [id, c] of Object.entries(state.companies)) if (c.controller === PLAYER) g.fitted[id] ??= usual(year);
  for (const id of Object.keys(g.fitted)) if (!state.companies[id]) delete g.fitted[id];
  for (const [id, w] of Object.entries(g.works ?? {})) {
    const c = state.companies[id];
    if (!c) { delete g.works![id]; continue; }
    if (c.receivership > 0) { w.due += 1; continue; }
    const bill = Math.min(w.cost - w.spent, Math.ceil((w.cost - w.spent) / Math.max(1, w.due - now)));
    if (w.debentures && c.treasury < bill * 2) fundsTrack(state, id, bill);
    if (c.treasury < bill) { w.due += 1; continue; }
    c.treasury -= bill;
    c.invested += bill;
    w.spent += bill;
    g.fitted[id] = w.from + (1 - w.from) * (w.spent / w.cost);
    if (w.spent < w.cost) continue;
    g.fitted[id] = 1;
    delete g.works![id];
    if (c.controller === PLAYER) news.push({ kind: 'building', railroad: id, text: `The ${shortOf(state, id)} is fitted from end to end. The drivers say that the brake is a slight on them, and the passengers have not noticed anything, which is the object.` });
  }
  if (g.works && !Object.keys(g.works).length) delete g.works;
  if (!passed(state, 'safety')) { delete g.law; return; }
  if (g.law === undefined) {
    g.law = now + LAW_MONTHS;
    for (const [id, c] of Object.entries(state.companies)) {
      const cost = brakeCost(state, id);
      if (!(cost > 0) || c.receivership > 0) continue;
      if (c.controller === PLAYER) {
        if (!g.works?.[id]) news.push({ pop: 'brakes', kind: 'politics', railroad: id, text: `The Regulation of Railways Act gives the companies two years and a half. Every line must be worked by the block, with its points and signals locked, and every passenger train must have a brake that stops it when it breaks in two. Your ${shortOf(state, id)} has ${Math.round(fitted(state, id) * 100)}% of its line fitted. The Act lets a company borrow for the rest.` });
        continue;
      }
      // Other boards pay, and borrow when they have not got it.
      if (c.treasury < cost * 1.5) fundsTrack(state, id, cost);
      c.treasury -= cost;
      c.invested += cost;
      g.fitted[id] = 1;
    }
  }
  if (now < g.law) return;
  for (const [id, c] of Object.entries(state.companies)) {
    const short = 1 - fitted(state, id);
    if (c.controller !== PLAYER || short < 0.02 || now - (g.fined?.[id] ?? -Infinity) < FINE_EVERY) continue;
    const fine = Math.round((milesOf(state, id) * short * FINE_MILE) / 100) * 100;
    if (!fine) continue;
    c.treasury -= fine;
    state.notoriety = Math.min(100, state.notoriety + 1);
    g.fined = { ...g.fined, [id]: now };
    news.push({ kind: 'scandal', railroad: id, text: `The Board of Trade's inspector finds ${Math.round(milesOf(state, id) * short)} miles of the ${shortOf(state, id)} without the block or the brake, and the time is up. The company is fined ${coin(fine)}, and he will be back in six months.` });
  }
}
