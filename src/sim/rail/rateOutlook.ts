import { operateMonth, type OperateInput } from './operations';
import { harvestTrade, monthBudgets, monthInput, plantOf, worldOf, type RailGameState } from './railGame';
import { settled, standingAfter, type Shippers } from './shipperRules';
import { chargeOf, shippersOf, shipperTerms } from './shippers';
import { FREIGHTS } from './traffic';
import type { Freight } from './types';

// What a road would clear at other rates. Its months are run again with
// nothing else changed, once with its shippers part of the way to the new
// rates, as they are over a first year, and once with them settled to them.

/** The months the trial is run over, one of spring and one of fall. */
const TRIALS = [4, 10];
/** How many months on shippers stand, taking a first year all together. */
const FIRST_YEAR = 5;

export interface RateOutlook {
  /** What the new rates add to the first year. */
  first: number;
  /** What they add to a year once trade has settled. */
  settled: number;
}

/** What a road would clear at another share of its lawful tariff, against holding to what it charges now. Its own traffic is all it needs, only the freight that could go by the road by any route. */
export function rateOutlook(state: RailGameState, road: string): (rate: number) => RateOutlook {
  const world = worldOf(state);
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const budgets = monthBudgets(state, world);
  const calm = Object.fromEntries(FREIGHTS.map((f) => [f, f === 'grain' ? harvestTrade(state) : 1])) as Record<Freight, number>;
  const months: OperateInput[] = TRIALS.map((month) => {
    const input = monthInput({ ...state, month }, world, plants, budgets, calm, true);
    return { ...input, flows: input.flows.filter((f) => f.routes.some((r) => r.legs.some((l) => l.railroad === road))) };
  });
  const run = (rate: number, standing: Shippers) => {
    const shippers = shipperTerms(state, { [road]: { ...standing, charge: chargeOf(state, road, rate) } });
    return months.reduce((s, input) => {
      const r = operateMonth({ ...input, rates: { ...input.rates, [road]: rate }, shippers }).results[road]!;
      return { gross: s.gross + r.gross, running: s.running + r.expenses };
    }, { gross: 0, running: 0 });
  };
  const c = state.companies[road]!;
  const was = shippersOf(state, road);
  const today = run(c.rateIndex, was);
  const year = c.results.slice(-12);
  const gross = year.reduce((s, r) => s + r.gross, 0);
  const cost = year.reduce((s, r) => s + r.expenses, 0);
  // The change is taken on the year the road has had, so its seasons and its luck are in it.
  const clears = (rate: number, standing: Shippers) => {
    if (today.gross <= 0 || today.running <= 0) return 0;
    const then = run(rate, standing);
    return (gross * then.gross) / today.gross - (cost * then.running) / today.running;
  };
  const views = (rate: number) => {
    const charge = chargeOf(state, road, rate);
    return { first: clears(rate, standingAfter(was, charge, FIRST_YEAR)), settled: clears(rate, settled(charge)) };
  };
  const holding = views(c.rateIndex);
  return (rate) => {
    const v = views(rate);
    return { first: v.first - holding.first, settled: v.settled - holding.settled };
  };
}
