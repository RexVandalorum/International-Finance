import { creditReport, tightWord, type CreditReport } from '../../sim/rail/credit';
import type { RailGameState } from '../../sim/rail/railGame';
import { formatPct } from '../format';
import { bullets } from './ActionTiles';

const side = (x: number): string => {
  const r = Math.round(x * 1000) / 10;
  return r === 0 ? 'no change to the rate' : `${r > 0 ? 'adds' : 'takes off'} ${Math.abs(r).toFixed(1)}%`;
};

/** Why the road's credit stands where it does, one line to each thing a lender looks at. */
export function creditTip(r: CreditReport): string {
  return bullets(
    Number.isFinite(r.cover) ? `Earnings cover the interest ${r.cover.toFixed(1)} times. Lenders want ${r.coverWanted.toFixed(1)} with the new bonds counted` : 'No interest to pay yet',
    r.trend === undefined ? 'Too young to show a trend in its earnings' : `Earnings ${r.trend >= 0 ? 'up' : 'down'} ${formatPct(Math.abs(r.trend))} on the year, ${side(r.parts.trend)}`,
    `Debt is ${formatPct(r.lien)} of what the road is worth, ${side(r.parts.pledge)}`,
    r.parts.floating >= 0.0005 && `Floating debt ${side(r.parts.floating)}`,
    `Lenders are ${tightWord(r.tight).toLowerCase()}, ${side(r.parts.money)}`,
  );
}

/** The road's credit in a word and a rate, or null on maps where credit does not follow earnings. */
export function creditView(game: RailGameState, id: string): { word: string; rate: string; tip: string; weak: boolean } | null {
  const r = creditReport(game, id);
  return r && { word: r.word, rate: formatPct(r.rate, 1), tip: creditTip(r), weak: r.word === 'Thin' || r.word === 'Poor' };
}
