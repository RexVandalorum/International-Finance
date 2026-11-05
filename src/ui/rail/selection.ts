import type { Network } from '../../sim/rail/network';

export type Selection = { kind: 'city' | 'railroad' | 'baron'; id: string } | null;

/** Lines with no baron behind them are drawn in sepia. */
export const INDEPENDENT_COLOR = '#7b6a55';

export function baronColor(network: Network, baronId?: string): string {
  if (!baronId) return INDEPENDENT_COLOR;
  return network.scenario.barons.find((b) => b.id === baronId)?.color ?? INDEPENDENT_COLOR;
}

export const GAUGE_LABEL: Record<string, string> = {
  standard: 'Standard, 4 ft 8½ in',
  broad: 'Broad, 6 ft',
  provincial: 'Canadian, 5 ft 6 in',
};
