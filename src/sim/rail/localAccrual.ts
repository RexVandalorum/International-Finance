import { daysIn } from './calendar';
import type { LocalOperatingRate, MonthResult } from './operations';
import { localMonthlyRates, type RailGameState } from './railGame';

/** Unrounded local operating totals. Only completed days enter the ledger.
 * payable is the net of intervals when this road was not leased; leases
 * remain on their original monthly transfer schedule. Posted is whole cash. */
export interface LocalAccrual extends LocalOperatingRate {
  payable: number;
  posted: number;
}
export interface OperatingAccrual {
  year: number;
  month: number;
  days: number;
  roads: Record<string, LocalAccrual>;
}

export const isOperatingPilot = (state: Pick<RailGameState, 'scenarioId' | 'sandbox'>) =>
  state.scenarioId === 'trunk-lines-1865' && !state.sandbox;
const zero = (): LocalAccrual => ({ revenue: 0, runningCost: 0, wear: 0, payable: 0, posted: 0 });
export const localNet = (row: LocalOperatingRate) => row.revenue - row.runningCost - row.wear;
export const postedLocal = (state: Pick<RailGameState, 'operatingAccrual'>, id: string) =>
  state.operatingAccrual?.roads[id]?.posted ?? 0;

/** Non-posting shadow accumulator. All calculations use the same rate kernel
 * as legacy settlement. Tests exercise this against frozen monthly inputs.
 * No cash, history, traffic, RNG or input object is mutated here. */
export function accumulateLocalDay(state: RailGameState, rates: Record<string, LocalOperatingRate>): OperatingAccrual {
  const old = state.operatingAccrual;
  const day = state.clock.day;
  const length = daysIn(state.year, state.month);
  if (day < 1 || day > length || (old ? old.year !== state.year || old.month !== state.month || old.days !== day - 1 : day !== 1))
    throw new Error('Daily operating ledger date does not match the elapsed interval.');
  const roads: Record<string, LocalAccrual> = {};
  for (const [id, company] of Object.entries(state.companies)) {
    const previous = old?.roads[id] ?? zero();
    const rate = rates[id];
    if (!rate) throw new Error('Missing local operating rate for ' + id);
    const revenue = previous.revenue + rate.revenue / length;
    const runningCost = previous.runningCost + rate.runningCost / length;
    const wear = previous.wear + rate.wear / length;
    const payable = previous.payable + (company.lease ? 0 : localNet(rate) / length);
    const posted = company.lease ? previous.posted : Math.round(payable);
    if (![revenue, runningCost, wear, payable, posted].every(Number.isFinite) || !Number.isSafeInteger(posted))
      throw new Error('Non-finite or excessive daily operating total for ' + id);
    roads[id] = { revenue, runningCost, wear, payable, posted };
  }
  return { year: state.year, month: state.month, days: day, roads };
}

/** Close precisely one elapsed day on an immutable snapshot. On legacy
 * midmonth imports, no earlier days can be reconstructed: settle that month
 * normally and begin at day one of the next. No extra RNG or routing pass. */
export function accrueOperatingDay(state: RailGameState): RailGameState {
  if (!isOperatingPilot(state) || state.finished || state.clock.phase !== 'open' ||
      state.clock.legacyMonth || state.clock.events === 'legacy' || state.clock.operations === 'legacy') return state;
  if (state.clock.operations === 'daily' && !state.operatingAccrual) throw new Error('Missing daily operating ledger.');
  if (!state.operatingAccrual && state.clock.day !== 1) return state;
  const ledger = accumulateLocalDay(state, localMonthlyRates(state));
  const companies = { ...state.companies };
  for (const [id, row] of Object.entries(ledger.roads)) {
    // Cumulative rounding carries fractions forward rather than rounding
    // each daily rate independently. Only the delta reaches cash today.
    const delta = row.posted - postedLocal(state, id);
    if (!delta) continue;
    const company = companies[id]!;
    const treasury = company.treasury + delta;
    if (!Number.isFinite(treasury)) throw new Error('Invalid daily treasury for ' + id);
    companies[id] = { ...company, treasury };
  }
  return { ...state, companies, operatingAccrual: ledger, clock: { ...state.clock, operations: 'daily' } };
}

/** The buyer receives the target's treasury in absorb(); transfer the earned
 * local totals and posted basis along with it, before the target disappears.
 * Spun-off roads instead start earning on their new track prospectively. */
export function mergeLocalAccrual(state: RailGameState, buyer: string, target: string): void {
  const ledger = state.operatingAccrual;
  const from = ledger?.roads[target];
  if (!ledger || !from) return;
  const to = ledger.roads[buyer] ?? zero();
  ledger.roads[buyer] = {
    revenue: to.revenue + from.revenue,
    runningCost: to.runningCost + from.runningCost,
    wear: to.wear + from.wear,
    payable: to.payable + from.payable,
    posted: to.posted + from.posted,
  };
  delete ledger.roads[target];
}

/** Replace only the local slice in a full, unrounded monthly result. The
 * legacy nonlocal results, actual flows, fixed upkeep, renewals and interest
 * remain exactly as the route solver produced them. */
export function reconcileLocalResult(result: MonthResult, legacy: LocalOperatingRate, accrued: LocalAccrual | undefined): MonthResult {
  const row = accrued ?? zero();
  const gross = result.gross - result.revenue.local + row.revenue;
  const runningCost = result.runningCost - legacy.runningCost + row.runningCost;
  const upkeep = result.upkeep - legacy.wear + row.wear;
  const expenses = runningCost + upkeep;
  return {
    ...result, revenue: { ...result.revenue, local: row.revenue }, gross,
    runningCost, upkeep, expenses, net: gross - expenses - result.interest,
  };
}
