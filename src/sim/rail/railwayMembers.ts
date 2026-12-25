import { isInterest } from './era';
import { DIRECTORS_SITTING } from './scenarios/britishParliament';
import type { RailGameState } from './railGame';

// The railway interest itself: the directors and chairmen of railway companies
// who sat in the House of Commons, on both sides of it. They voted together on
// little but railways, and on those they voted the same way. There were most
// of them about 1870, when one member in five sat on a railway board.

type Seated = Pick<RailGameState, 'scenarioId' | 'year' | 'month' | 'sandbox' | 'interest'>;

/** What the whole House leans toward the railways for each part of it that sits on their boards. */
export const BENCH_WEIGHT = 0.7;
/** What each man of yours adds to the odds of a bill of your own. */
export const MAN_ODDS = 0.05;
/** Past this many a House begins to notice. */
export const MEN_COUNT = 5;
export const HOUSE = 658;
/** About how many sat when the Mania was over. */
const USUAL_BENCH = 90;

/** Men you put into the House at the last election. */
export const yourMembers = (state: Seated): number => state.interest?.seats ?? 0;

/** Railway directors in the Commons now, yours among them. */
export function railwayMembers(state: Seated): number {
  const y = state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;
  const k = DIRECTORS_SITTING.findIndex(([at]) => at > y);
  const [a, b] = k < 0 ? [DIRECTORS_SITTING.at(-1)!, DIRECTORS_SITTING.at(-1)!] : [DIRECTORS_SITTING[Math.max(0, k - 1)]!, DIRECTORS_SITTING[k]!];
  const t = b[0] > a[0] ? Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))) : 0;
  return Math.round(a[1] + (b[1] - a[1]) * t) + yourMembers(state);
}

/** How the railway directors move a house's feeling for the railways, against the hundred or so who sat about 1850. */
export function benchTilt(state: Seated): number {
  return isInterest(state.scenarioId) ? ((railwayMembers(state) - USUAL_BENCH) / HOUSE) * BENCH_WEIGHT : 0;
}
