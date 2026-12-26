import { standings } from './ending';
import { populationNow } from './growth';
import type { Network } from './network';
import { worldOf, type RailGameState } from './railGame';

// What the papers print of the world outside, kept for the Statistician's
// Office: what each baron was worth as the months closed, and how many people
// each town had at the end of each year. The game itself needs only today's.
// Nothing here changes how it plays.

/** Months of the barons' fortunes kept one by one. Before them only each December stays. */
const MONTHS = 36;

/** Figures side by side with the days they were taken. Null where there was nothing to count. */
export interface Series { when: number[]; rows: Record<string, (number | null)[]> }

export interface WorldBook {
  /** Each baron's fortune in dollars, at the close of each month counted from the year nought. */
  barons: Series;
  /** Each town's people in hundreds, at the end of each year. The first count is of the day the books began. */
  towns: Series;
}

/** Write one more day into a series. A row that starts late or stops early has nulls there. */
function enter(s: Series, when: number, figures: [string, number][]): void {
  const n = s.when.length;
  s.when.push(when);
  for (const [id, x] of figures) (s.rows[id] ??= Array<null>(n).fill(null)).push(x);
  for (const row of Object.values(s.rows)) if (row.length <= n) row.push(null);
}

/** The places the country counts as towns: not the far ends off the edge of the map. */
export const townsOf = (network: Network) => [...network.cities.values()].filter((c) => !c.edge);

const countTowns = (state: RailGameState): [string, number][] => townsOf(worldOf(state).network).map((c) => [c.id, Math.round(populationNow(state, c) / 100)]);

/** Write the month just closed, counted from the year nought, and at a December the towns with it. Mutates the state. */
export function keepWorld(state: RailGameState, closed: number): void {
  const fresh = !state.worldBook;
  const book = (state.worldBook ??= { barons: { when: [], rows: {} }, towns: { when: [], rows: {} } });
  enter(book.barons, closed, standings(state).filter((s) => !s.player).map((s) => [s.id, s.worth]));
  // A month that is three years old gives way, unless it closed its year.
  const old = book.barons.when.findIndex((w) => w <= closed - MONTHS && w % 12 !== 11);
  if (old >= 0) {
    book.barons.when.splice(old, 1);
    for (const row of Object.values(book.barons.rows)) row.splice(old, 1);
  }
  if (fresh || closed % 12 === 11) enter(book.towns, closed, countTowns(state));
}

/** What a series says of one row on a day, if anything. */
export function readSeries(s: Series | undefined, id: string, when: number): number | undefined {
  const i = s?.when.indexOf(when) ?? -1;
  return i < 0 ? undefined : s!.rows[id]?.[i] ?? undefined;
}
