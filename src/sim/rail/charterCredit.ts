import { CONSTRUCTION_BOND_SHARE } from './building';
import { PLAYER } from './control';
import { bondRoom, parOf, trailing, type RailGameState } from './railGame';
import { shellActive } from './shell';
import { hasTrait } from './traits';

/**
 * A promoter's credit with the bond houses when a new road is chartered.
 *
 * A road on paper has no earnings to lend on, but the houses would still take
 * its first mortgage on the promoter's name. Anyone gets half the share
 * capital. A man with roads already paying, standing in society and a
 * banker's friendship gets up to five times it. The line's construction bonds
 * count inside the same limit. A promoter building with his own construction
 * company pays himself in the bonds, so no house sets the limit at all.
 */

/** What any promoter can borrow at charter, as a multiple of the share capital. */
export const CHARTER_CREDIT_MIN = 0.5;
/** The most an established name can borrow at charter, as a multiple of the share capital. */
export const CHARTER_CREDIT_MAX = 5;
/** Added for each road of yours that has run a year at a profit, up to three. */
const PER_SEASONED_ROAD = 1;
const MAX_SEASONED_ROADS = 3;
/** Added at full social standing. */
const STANDING_CREDIT = 1;
/** Added for a friend of the bankers. */
const BANKER_CREDIT = 0.5;
/** Taken off at full notoriety. */
const NOTORIETY_DEBIT = 2;

/** Roads you run that have a year's working behind them, at a profit and out of a receiver's hands. */
export function seasonedRoads(state: RailGameState): number {
  return Object.values(state.companies).filter((c) => {
    if (c.controller !== PLAYER || c.receivership > 0 || c.results.length < 12) return false;
    const t = trailing(c.results);
    return t.gross - t.expenses > 0;
  }).length;
}

/** The parts of your credit, for the tooltip, and the multiple of share capital they come to. */
export function charterCredit(state: RailGameState): { multiple: number; roads: number; standing: number; banker: number; notoriety: number } {
  const roads = Math.min(MAX_SEASONED_ROADS, seasonedRoads(state)) * PER_SEASONED_ROAD;
  const standing = (Math.max(0, Math.min(100, state.personal?.standing ?? 0)) / 100) * STANDING_CREDIT;
  const banker = hasTrait(state, 'banker') ? BANKER_CREDIT : 0;
  const notoriety = (Math.max(0, Math.min(100, state.notoriety)) / 100) * NOTORIETY_DEBIT;
  const raw = CHARTER_CREDIT_MIN + roads + standing + banker - notoriety;
  const multiple = Math.round(Math.max(CHARTER_CREDIT_MIN, Math.min(CHARTER_CREDIT_MAX, raw)) * 100) / 100;
  return { multiple, roads, standing, banker, notoriety };
}

/** True while a road of yours is still in the month it was chartered. */
export function inCharterMonth(state: RailGameState, railroad: string): boolean {
  const c = state.companies[railroad];
  return !!c && !!c.founded && c.controller === PLAYER && c.charteredAt === state.year * 12 + state.month - 1;
}

/** The road's first line is let to your own construction company. */
export function ownBuilder(state: RailGameState, railroad: string): boolean {
  return shellActive(state) && state.projects.some((p) => p.railroad === railroad && p.spec?.contractor === 'shell');
}

/**
 * The most bonded debt a road of yours may carry on its charter credit, or
 * null once the charter month is out. Infinity when your own construction
 * company is building it.
 */
export function charterBondLimit(state: RailGameState, railroad: string): number | null {
  if (!inCharterMonth(state, railroad)) return null;
  if (ownBuilder(state, railroad)) return Infinity;
  const c = state.companies[railroad]!;
  const capital = c.shares * parOf(c);
  const building = state.projects.filter((p) => p.railroad === railroad).reduce((s, p) => s + Math.max(0, p.cost - p.spent), 0);
  return Math.min(CHARTER_CREDIT_MAX * capital, charterCredit(state).multiple * capital + CONSTRUCTION_BOND_SHARE * building);
}

/** Bonds the road may still sell: its charter's room, or its charter credit in the month it is chartered. */
export function roadBondRoom(state: RailGameState, railroad: string): number {
  const c = state.companies[railroad];
  if (!c) return 0;
  const limit = charterBondLimit(state, railroad);
  return limit === null ? bondRoom(c) : Math.max(bondRoom(c), limit - c.bonds);
}
