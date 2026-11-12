import type { Network } from '../../sim/rail/network';

export type Selection = { kind: 'city' | 'railroad' | 'baron' | 'state'; id: string } | null;

/** Who controls each line now, keyed by railroad. */
export type Controllers = Record<string, string>;

/** Lines with no baron behind them are drawn in sepia. */
export const INDEPENDENT_COLOR = '#6b5843';
/** Your lines are drawn in vermilion. */
export const PLAYER_COLOR = '#e0420b';

export function baronColor(network: Network, baronId?: string): string {
  if (baronId === 'player') return PLAYER_COLOR;
  if (!baronId || baronId === 'board') return INDEPENDENT_COLOR;
  return network.scenario.barons.find((b) => b.id === baronId)?.color ?? INDEPENDENT_COLOR;
}

export const GAUGE_LABEL: Record<string, string> = {
  standard: 'Standard, 4 ft 8½ in',
  broad: 'Broad, 6 ft',
  provincial: 'Canadian, 5 ft 6 in',
};
