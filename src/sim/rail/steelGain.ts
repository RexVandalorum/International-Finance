import { operateMonth } from './operations';
import { grainTrade } from './cycle';
import { FREIGHTS } from './traffic';
import type { Freight } from './types';
import { capacityFactor, engineRange, RAIL_HEADROOM, RAIL_RATING } from './technology';
import { monthBudgets, monthInput, plantOf, worldOf, type RailGameState } from './railGame';

// Steel rails do more than cut upkeep. Engines heavier than iron will bear are
// run light and slow (see effectiveEngines): fewer tons to a train, more coal
// to the ton, shorter runs between engine changes, and shippers who notice.
// Rails are rated mile-weighted over the whole road, so every mile of steel
// lets the heavy engines work a little nearer their full weight, until the
// rails bear all they weigh. This works out what that is worth a year by
// running the month twice through the same operations the game uses: once
// with the road's plant as it is, and once with just enough steel that the
// engines run unhindered.

/** A year's gain from heavier, faster trains for each mile relaid with steel, as a function of the miles. */
export function steelTrainGain(state: RailGameState, railroad: string): (miles: number) => number {
  const none = () => 0;
  const world = worldOf(state);
  const rr = world.network.railroads.get(railroad);
  const c = state.companies[railroad];
  if (!rr || !c) return none;
  const plants = Object.fromEntries(Object.keys(state.companies).map((id) => [id, plantOf(state, id, world)]));
  const now = plants[railroad]!;
  // The rails the engines need to run at full weight, as near as steel can bring them.
  const need = Math.min(RAIL_RATING.steel, now.tech.engines - RAIL_HEADROOM);
  const room = need - now.rails;
  const total = rr.segments.reduce((s, seg) => s + seg.miles, 0);
  if (room <= 1e-6 || total <= 0) return none;

  const budgets = monthBudgets(state, world);
  const calm = Object.fromEntries(FREIGHTS.map((f) => [f, f === 'grain' ? grainTrade(state) : 1])) as Record<Freight, number>;
  const base = operateMonth(monthInput(state, world, plants, budgets, calm)).results[railroad];
  const heavy = { ...now, rails: need, capacity: capacityFactor(now.tech, need), range: engineRange(now.tech, need) };
  const full = operateMonth(monthInput(state, world, { ...plants, [railroad]: heavy }, budgets, calm)).results[railroad];
  if (!base || !full || base.gross <= 0) return none;

  // A year at the road's own pace, from the change this month; this month alone would carry its season.
  const year = c.results.slice(-12);
  const gross = year.length ? (year.reduce((s, r) => s + r.gross, 0) * 12) / year.length : base.gross * 12;
  const running = year.length ? (year.reduce((s, r) => s + r.runningCost, 0) * 12) / year.length : base.runningCost * 12;
  const gain = gross * (full.gross / base.gross - 1) - (base.runningCost > 0 ? running * (full.runningCost / base.runningCost - 1) : 0);
  if (gain <= 0) return none;
  // Each mile of steel moves the road's rails this far; the gain runs out once the engines are unhindered.
  const perMile = (RAIL_RATING.steel - RAIL_RATING.iron) / total;
  return (miles) => gain * Math.min(1, (miles * perMile) / room);
}
