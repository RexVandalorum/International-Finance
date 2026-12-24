import { coin } from '../../sim/rail/money';
import type { RailGameState } from '../../sim/rail/railGame';
import { GOOD_LABEL, type Good } from '../../sim/rail/regionMarkets';
import { earningsWhy, type EarningsWhy } from '../../sim/rail/whyEarnings';
import { ODD_PRICE, priceWhy } from '../../sim/rail/whyMarkets';
import { MONTH_NAMES } from '../../sim/rail/railGame';
import { formatDollarsCompact } from '../format';
import { bullets } from './ActionTiles';

// The reasons behind a price and behind a road's earnings, as tooltips.

/** A good's name at the head of a sentence. */
export const goodWord = (good: Good): string => `${GOOD_LABEL[good][0]}${GOOD_LABEL[good].slice(1).toLowerCase()}`;

/** Why a region's price of a good stands where it does, one line to each reason. */
export function priceTip(game: RailGameState, good: Good, region: string): string | undefined {
  const w = priceWhy(game, good, region);
  if (!w) return undefined;
  const off = Math.round((w.against - 1) * 100);
  const month = MONTH_NAMES[((game.regionMarkets?.month ?? (game.month === 1 ? 12 : game.month - 1)) - 1)];
  if (Math.abs(w.against - 1) < ODD_PRICE) return `About the usual for ${month}, ${coin(w.usual, 2)}`;
  return bullets(`${Math.abs(off)}% ${off > 0 ? 'over' : 'under'} the usual for ${month}, ${coin(w.usual, 2)}`, ...w.causes.map((c) => c.text));
}

const signed = (x: number) => `${x < 0 ? '−' : '+'}${formatDollarsCompact(Math.abs(x))}`;

/** A road's last three months against the same three a year ago, with what moved them, or null when it can't be told. */
export function earningsView(game: RailGameState, id: string): { change: string; tone?: 'up' | 'down'; tip: string; why: EarningsWhy } | null {
  const why = earningsWhy(game, id);
  if (!why) return null;
  return {
    why,
    change: signed(why.change),
    ...(Math.abs(why.change) >= 500 ? { tone: why.change > 0 ? 'up' as const : 'down' as const } : {}),
    tip: bullets(
      `Net earnings of ${formatDollarsCompact(why.now)} in the last three months, against ${formatDollarsCompact(why.before)} a year ago`,
      ...why.parts.map((p) => `${p.label} ${signed(p.change)}${p.why ? `. ${p.why}` : ''}`),
    ),
  };
}
