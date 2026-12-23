import { formatDollars } from '../format';
import { Help } from './Icons';
import { bullets } from './ActionTiles';
import { ANSWER_MONTHS, COURT_ODDS, COURT_TIMES, inquiryProblem, settleSum, STAND_NOTORIETY } from '../../sim/rail/boom';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';

/** The commission of 1873 and your contracts: settle, or stand on them. Shown in the popup and over the governments until it is answered. */
export function LaskerInquiry({ game, act, panel }: { game: RailGameState; act: (a: RailAction) => void; /** In a drawer, under a name of its own, not in the popup. */ panel?: boolean }) {
  const q = game.germany?.inquiry;
  if (!q) return null;
  if (q.stood) return <p className="defect-result bad" data-tip="You stood on your contracts. The court sits in the summer.">The state's attorney has your contracts.</p>;
  const sum = settleSum(q);
  const why = inquiryProblem(game, 'settle');
  const button = panel ? 'secondary' : 'bevel';
  return (
    <div className={panel ? 'lasker-panel' : 'defect'}>
      {panel && <h4>The Commission of Inquiry <Help topic="founders" /></h4>}
      <div className={panel ? 'control-actions' : 'defect-bids'} role="group" aria-label="Answer the commission">
        <button className={button} disabled={!!why} data-tip={why ?? bullets('Paid into the road\'s own treasury', 'Your name stays out of the report')} onClick={() => act({ type: 'lasker', answer: 'settle' })}>
          Pay back {formatDollars(sum)}
        </button>
        <button className={button} data-tip={bullets(`${STAND_NOTORIETY} points of notoriety, and a cold wind from Berlin`, 'The road\'s shares fall at once', `${Math.round(COURT_ODDS * 100)}% chance a court takes ${formatDollars(sum * COURT_TIMES)} from you`)} onClick={() => act({ type: 'lasker', answer: 'stand' })}>
          Stand on the contract
        </button>
      </div>
      <p className="quiet small">It waits {ANSWER_MONTHS} months.</p>
    </div>
  );
}
