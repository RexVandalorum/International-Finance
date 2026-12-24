import { useState } from 'react';
import { Help } from './Icons';
import { bankById, bondLedger, bondLife, RETIRE_PREMIUM, retireProblem } from '../../sim/rail/banks';
import { creditFollowsEarnings } from '../../sim/rail/credit';
import { refundOffer, type CompanyState, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { BondTiles, Terms } from './BondTiles';

/** How much of an issue to call in at once. */
const SHARES = [0.1, 0.2, 0.3, 0.5, 0.75, 1];
const yearsWord = (m: number) => m < 12 ? `${m} month${m === 1 ? '' : 's'}` : `${(m / 12).toFixed(m % 12 ? 1 : 0)} years`;

/** Every issue of a road's bonds as a tile: who holds it, the rate, when it falls due, and how much to call in. */
export function BondLedger({ game, railroad, company: c, year, month, mine, act }: { game: RailGameState; railroad: string; company: CompanyState; year: number; month: number; mine: boolean; act: (a: RailAction) => void }) {
  const lines = bondLedger(c);
  const [share, setShare] = useState<Record<number, number>>({});
  if (lines.length === 0) return <><h3>Pay Off Bonds</h3><p className="quiet small">The road owes no bonds.</p></>;
  return (
    <>
      <h3 data-tip={bullets(
        `Calling bonds in early costs ${Math.round(RETIRE_PREMIUM * 100)}% over par, from the treasury`,
        'When an issue falls due, its house offers to refund it at the day\'s rate',
        'If the house won\'t, the road pays the principal in cash',
      )}>Pay Off Bonds<Help topic="bonds" /></h3>
      <BondTiles label="Bonds the road owes" tiles={lines.map((l) => {
        const bank = l.index >= 0 ? bankById(c.issues![l.index]!.bank) : undefined;
        const part = share[l.index] ?? 1;
        const amount = Math.round(l.amount * part);
        const cost = Math.round(amount * (1 + RETIRE_PREMIUM));
        const problem = retireProblem(c, l.index, amount);
        const life = bondLife(l, year, month);
        // Whether the house would put new bonds in place of these on the road's credit today.
        const refund = bank && creditFollowsEarnings(game) ? refundOffer(game, railroad, c.issues![l.index]!, l.amount) : undefined;
        return {
          id: String(l.index),
          name: l.underwriter,
          amount: l.amount,
          rate: l.rate,
          due: l.due,
          tip: bank ? `Sold by ${bank.name} to its buyers in ${bank.city}` : l.index < 0 ? 'Old mortgage bondholders, and contractors paid in bonds' : undefined,
          foot: mine ? (
            <>
              <select aria-label={`Share of ${l.underwriter} bonds to call in`} value={part} onChange={(e) => setShare({ ...share, [l.index]: Number(e.target.value) })}>
                {SHARES.map((f) => <option key={f} value={f}>{f === 1 ? 'All of It' : `${Math.round(f * 100)}%`}</option>)}
              </select>
              <button type="button" className="secondary small" disabled={!!problem}
                data-tip={problem ?? `Call in ${formatDollars(amount)} for ${formatDollars(cost)} from the treasury`}
                onClick={() => !problem && act({ type: 'retireBonds', railroad, issue: l.index, amount })}>
                Pay {formatDollars(cost)}
              </button>
            </>
          ) : undefined,
          more: (
            <Terms rows={[
              ['Interest a year', formatDollars(life.interestYear)],
              ['Sinking fund', l.sinking > 0 ? `${formatDollars(life.sinkingYear)} this year (${formatPct(l.sinking, 1)})` : 'None'],
              life.months !== null && ['Left to run', yearsWord(life.months)],
              life.interestToDue !== null && ['Interest to maturity', formatDollars(life.interestToDue)],
              life.paidToDue !== null && ['Paid if held to maturity', <strong key="t">{formatDollars(life.paidToDue)}</strong>],
              refund !== undefined && ['Refunded today at', refund ? formatPct(refund.rate, 1) : <span key="r" className="down" data-tip="On its present credit the road would have to pay these in cash when they fall due">Refused</span>],
              ['Call in all now', `${formatDollars(Math.round(l.amount * (1 + RETIRE_PREMIUM)))} (${Math.round(RETIRE_PREMIUM * 100)}% over par)`],
              ['Holders', bank ? `${bank.name}'s buyers, ${bank.city}` : l.index < 0 ? 'Old mortgages and contractors' : l.underwriter],
            ]} />
          ),
        };
      })} />
    </>
  );
}
