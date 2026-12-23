import type { Flow } from '../../sim/rail/traffic';
import type { Freight } from '../../sim/rail/types';
import { trafficGrowth, tradeMix } from '../../sim/rail/growth';
import type { RailGameState } from '../../sim/rail/railGame';

/** The map's trade layers: what each city sends out (production) or takes in (demand). */
export type TradeSide = 'production' | 'demand';

/**
 * Each city's yearly freight, in thousands of tons, from the traffic flows: as an origin for
 * production and as a destination for demand. Passengers are left out. A city's growth and its
 * trade mix scale what it sends now against the opening of the game.
 */
export function cityTrade(flows: Flow[], side: TradeSide, game?: RailGameState, freight?: Freight): Record<string, number> {
  const growth = game ? trafficGrowth(game) : undefined;
  const mix = game ? tradeMix(game) : undefined;
  const out: Record<string, number> = {};
  for (const f of flows) {
    if (f.freight === 'passengers' || (freight && f.freight !== freight)) continue;
    const from = (growth?.[f.from] ?? 1) * (mix?.[f.from]?.[f.freight] ?? 1);
    const v = f.volume * from;
    const city = side === 'production' ? f.from : f.to;
    out[city] = (out[city] ?? 0) + v;
  }
  return out;
}
