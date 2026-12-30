import { baronShortEquity } from './baronPurse';
import { baronWorth } from './ending';
import { at } from './officeBooks';
import type { RailGameState, RailNews } from './railGame';
import type { Baron } from './types';
import { readSeries } from './worldBook';
import { baronBondsWorth } from './wrecking';
import { baronFirmsWorth } from './firmMarket';

// A rival's record as the papers kept it: his last moves, read back out of the
// Gazette, and his books under the same heads as yours. Nothing is stored for
// it, so old saves show their barons' past moves too.

export interface Move {
  year: number;
  month: number;
  text: string;
}

/** Whether a news item reports a move of this baron's. */
function about(n: RailNews, b: Baron): boolean {
  if (n.tip) return false;
  if (n.barons) return n.barons.includes(b.id);
  return n.text.includes(b.name);
}

/** His last moves the papers reported, newest first. */
export function movesOf(state: RailGameState, b: Baron, limit = 8): Move[] {
  const out: Move[] = [];
  // This month's news, then the archive, which keeps the newest month first.
  for (const a of [{ year: state.year, month: state.month, items: state.news }, ...state.archive]) {
    if (out.length >= limit) break;
    for (const n of [...a.items].reverse()) {
      if (out.length >= limit) break;
      if (about(n, b) && !out.some((m) => m.text === n.text)) out.push({ year: a.year, month: a.month, text: n.text });
    }
  }
  return out;
}

export interface RivalBooks {
  cash: number;
  shares: number;
  bonds: number;
  firms: number;
  /** What he owes his broker. */
  owed: number;
  worth: number;
  /** What his fortune came to a year ago, where the world book kept it. */
  yearAgo?: number;
}

/** A rival's fortune under the same heads as yours. */
export function rivalBooks(state: RailGameState, b: Baron): RivalBooks {
  // Money his broker holds against a short sale counts as his, and nobody is told that is what it is.
  const cash = (state.baronCash[b.id] ?? 0) + baronShortEquity(state, b.id);
  const owed = state.baronPurse?.[b.id]?.loan ?? 0;
  const bonds = baronBondsWorth(state, b.id);
  const firms = baronFirmsWorth(state, b.id);
  const worth = baronWorth(state, b.id);
  const yearAgo = readSeries(state.worldBook?.barons, b.id, at(state) - 12) ?? readSeries(state.worldBook?.barons, b.id, at(state) - 13);
  return { cash, bonds, firms, shares: worth + owed - cash - bonds - firms, owed, worth, ...(yearAgo !== undefined ? { yearAgo } : {}) };
}
