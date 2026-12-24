import { buildPrice } from './prices';
import { countryIndex, hasRegionMarkets } from './regionMarkets';
import { RAIL_SHARE } from './building';
import { lineWage } from './regionWages';
import type { RailGameState } from './railGame';

// The price of rails, on maps with regional markets. A rail is pig iron and
// coal and the mill's work, so it follows the iron market, and coal a little.
// It tells in what a mile of new track costs, in relaying a line, and in the
// rails a road renews each year. The gangs who lay it are paid the going wage
// of the country they work in. Elsewhere rails cost what they always have.

/** How much of a rise in the price of iron, and of coal, comes through in rails. */
const FROM_IRON = 0.65;
const FROM_COAL = 0.1;
/** The least and the most rails can cost against the usual. */
const RANGE: [number, number] = [0.7, 1.6];
/** The rails' part of what each job costs: a new line, a second track and a relay in steel. */
const PART = { line: RAIL_SHARE, double: 0.4, steel: 0.8 } as const;
/** And the gangs' part. */
const GANGS = { line: 0.45, double: 0.4, steel: 0.15 } as const;
/** The rails' part of a year's upkeep of the track (costs.ts). */
const RENEWALS = 0.22;

/** What rails cost now against the usual: 1 where there are no regional markets. */
export function railIndex(state: RailGameState): number {
  if (!hasRegionMarkets(state) || !state.regionMarkets) return 1;
  const k = 1 + FROM_IRON * (countryIndex(state, 'iron') - 1) + FROM_COAL * (countryIndex(state, 'coal') - 1);
  return Math.round(Math.min(RANGE[1], Math.max(RANGE[0], k)) * 1000) / 1000;
}

/** What building costs against the map's opening year, by the price level, the price of rails and the going wage in the towns at the ends of the line. */
export const trackPrice = (state: RailGameState, job: keyof typeof PART = 'line', towns: string[] = []): number => buildPrice(state) * (1 + PART[job] * (railIndex(state) - 1) + GANGS[job] * (lineWage(state, towns) - 1));

/** What a road's track costs to keep up against the usual, for the rails it renews. */
export const renewalPrice = (state: RailGameState): number => 1 + RENEWALS * (railIndex(state) - 1);
