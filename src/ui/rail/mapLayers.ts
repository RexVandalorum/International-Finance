import type { Flow } from '../../sim/rail/traffic';
import type { Freight } from '../../sim/rail/types';
import { trafficGrowth, tradeMix } from '../../sim/rail/growth';
import type { RailGameState } from '../../sim/rail/railGame';
import { marketsNow } from '../../sim/rail/regionMarkets';
import { usualDay } from '../../sim/rail/regionWages';
import { coin } from '../../sim/rail/money';
import type { RegionPick } from './goodPick';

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

/** A price tag at a trade center: what a ton fetches there, and where that stands among the regions, -1 the cheapest to 1 the most costly. */
export interface PriceTag { label: string; tone: number; tip: string }

/** Each region's price of a good, or a laborer's day there, for the map's price layer. */
export function regionPrices(game: RailGameState, good: RegionPick, name: (city: string) => string): Record<string, PriceTag> {
  const rows: Record<string, { price: number }> = good === 'wages'
    ? Object.fromEntries(Object.entries(game.wages?.rows ?? {}).map(([id, r]) => [id, { price: usualDay(game) * r.level }]))
    : marketsNow(game)?.goods[good].rows ?? {};
  const prices = Object.values(rows).map((r) => r.price);
  if (!prices.length) return {};
  // Prices spread by shares, not dollars, so the tone runs on their logarithms.
  const lo = Math.log(Math.min(...prices));
  const span = Math.log(Math.max(...prices)) - lo;
  return Object.fromEntries(Object.entries(rows).map(([id, r]) => {
    const label = coin(r.price, 2);
    return [id, { label, tone: span > 0 ? Math.round((((Math.log(r.price) - lo) / span) * 2 - 1) * 100) / 100 : 0, tip: `${name(id)}, ${label} a ${good === 'wages' ? 'day for a laborer' : 'ton'}` }];
  }));
}
