import { useSyncExternalStore } from 'react';
import { isBritain, isInterest, isJapan, isSouth, onEra, isGermany, stageOf } from '../../sim/rail/era';
import { worldMap } from '../../sim/rail/worldMaps';
import type { Network } from '../../sim/rail/network';

export type Selection = { kind: 'city' | 'railroad' | 'baron' | 'state'; id: string } | null;

/** Who controls each line now, keyed by railroad. */
export type Controllers = Record<string, string>;

/** Lines with no baron behind them are drawn in sepia. */
export const INDEPENDENT_COLOR = '#6b5843';
/** Your lines are drawn in vermilion. */
export const PLAYER_COLOR = '#e0420b';

const COLORS_KEY = 'international-finance:rail:baron-colors';
let chosen: Record<string, string> = (() => {
  try {
    return JSON.parse(localStorage.getItem(COLORS_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
})();
const listeners = new Set<() => void>();

/** Colours the player picked in place of a baron's own, kept on this computer. */
export function setBaronColor(baronId: string, color: string | null) {
  const next = { ...chosen };
  if (color) next[baronId] = color;
  else delete next[baronId];
  chosen = next;
  try {
    localStorage.setItem(COLORS_KEY, JSON.stringify(next));
  } catch {
    // Only a convenience.
  }
  listeners.forEach((f) => f());
}

/** Redraw when a colour changes: returns the current picks, a new object after each change. */
export function useBaronColors(): Record<string, string> {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => chosen, () => chosen);
}

/** Your own colour: vermilion unless you picked another. */
export function playerColor(): string {
  return chosen.player ?? PLAYER_COLOR;
}

export function baronColor(network: Network, baronId?: string): string {
  if (baronId === 'player') return playerColor();
  if (!baronId || baronId === 'board') return INDEPENDENT_COLOR;
  return chosen[baronId] ?? network.scenario.barons.find((b) => b.id === baronId)?.color ?? INDEPENDENT_COLOR;
}

export const GAUGE_LABEL: Record<string, string> = {
  standard: 'Standard, 4 ft 8½ in',
  broad: 'Broad, 6 ft',
  provincial: 'Canadian, 5 ft 6 in',
  mixed: 'Mixed, three rails',
};
// The South's broad gauge was five feet, and Brunel's seven.
onEra((id) => {
  const own = worldMap(id)?.gauge;
  GAUGE_LABEL.standard = own?.standardLabel ?? (isInterest(id) ? 'Narrow, 4 ft 8½ in' : 'Standard, 4 ft 8½ in');
  GAUGE_LABEL.broad = isJapan(id) && stageOf() >= 2 ? 'Wide, 4 ft 8½ in' : own ? own.broadLabel : isSouth(id) ? 'Southern, 5 ft' : isBritain(id) ? 'Broad, 7 ft' : isGermany(id) ? 'Baden, 5 ft 3 in' : 'Broad, 6 ft';
  GAUGE_LABEL.provincial = isJapan(id) ? 'Light, 2 ft 9 in' : 'Canadian, 5 ft 6 in';
});
