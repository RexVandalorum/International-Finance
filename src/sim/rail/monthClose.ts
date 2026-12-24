import { daysIn } from './calendar';
import type { MonthResult } from './operations';
import type { RailGameState } from './railGame';
import type { Report } from './report';

export type Period = { year: number; month: number };
export const periodIndex = (p: Period) => p.year * 12 + p.month;
export const samePeriod = (a: Period, b: Period) => a.year === b.year && a.month === b.month;

export interface RoadClose {
  /** Operating stage only; later contractual adjustments are separate. */
  operatingNet: number;
  localPosted: number;
  settlement: number;
  /** Net daily construction cash, including aid received, not gross spend. */
  constructionCash: number;
  /** Final published result when the company survives the close. */
  result: MonthResult;
}
export interface MonthClose extends Period {
  days: number;
  cash: {
    opening: number | null;
    closing: number;
    lines: Record<string, number>;
    /** Never hide a missing historical posting in an invented transaction. */
    unitemized: number | null;
  };
  roads: Record<string, RoadClose>;
  /** One immutable closing view per report cadence, not a growing snapshot history. */
  reports: Record<'1' | '3' | '12', Report> | null;
}
export function closeCash(state: RailGameState, next: RailGameState): MonthClose['cash'] {
  const prior = state.monthClose;
  const openingSnap = state.worthBook?.at(-1);
  const opening = prior && periodIndex(prior) + 1 === periodIndex(state) ? prior.cash.closing
    : openingSnap && samePeriod(openingSnap, state) ? openingSnap.parts.cash ?? 0 : null;
  const lines: Record<string, number> = {};
  for (const m of next.cashBook ?? []) {
    if (!samePeriod(m, state)) continue;
    for (const [label, n] of Object.entries(m.lines)) lines[label] = (lines[label] ?? 0) + n;
  }
  const movement = Object.values(lines).reduce((sum, n) => sum + n, 0);
  return { opening, closing: next.cash, lines, unitemized: opening === null ? null : next.cash - opening - movement };
}
export function captureOperatingClose(next: RailGameState, period: Period, before: Record<string, number>, posted: Record<string, number>, construction: Record<string, number>): Record<string, RoadClose> {
  const roads: Record<string, RoadClose> = {};
  for (const [id, c] of Object.entries(next.companies)) {
    const result = c.results.at(-1);
    if (!result || !samePeriod(result, period)) continue;
    const localPosted = posted[id] ?? 0;
    const settlement = result.net - localPosted;
    const cashChange = c.treasury - before[id]!;
    if (!Number.isFinite(cashChange) || Math.abs(cashChange - settlement) > 0.005)
      throw new Error(`Operating cash did not reconcile for ${id}: treasury ${before[id]} to ${c.treasury}, net ${result.net}, posted ${localPosted}, interest ${result.interest}, gross ${result.gross}, expenses ${result.expenses}, bonds ${c.bonds}, bond interest ${c.bondInterest}`);
    roads[id] = { operatingNet: result.net, localPosted, settlement, constructionCash: construction[id] ?? 0, result: structuredClone(result) };
  }
  return roads;
}
export function publishClose(state: RailGameState, next: RailGameState, roads: Record<string, RoadClose>): void {
  if (![next.cash, ...Object.values(next.companies).flatMap(c => [c.treasury, c.price, c.bonds, c.bondInterest]), ...Object.values(next.baronCash)].every(Number.isFinite)) throw new Error('Non-finite financial balance at monthly close.');
  for (const [id, row] of Object.entries(roads)) {
    const final = next.companies[id]?.results.at(-1);
    if (final && samePeriod(final, state)) row.result = structuredClone(final);
  }
  next.monthClose = { year: state.year, month: state.month, days: daysIn(state.year, state.month),
    cash: closeCash(state, next), roads, reports: null };
}
