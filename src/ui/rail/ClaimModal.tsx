import { attorneyOf } from '../../sim/rail/agents';
import { arbitrateShare, claimProblem, forgiveStanding, openClaims, suitFee, suitOdds, type Claim } from '../../sim/rail/claims';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Help, Icon } from './Icons';

const pc = (x: number) => `${Math.round(x * 100)} in 100`;

/** Someone owes you and did not pay: sue, arbitrate, or forgive. */
export function ClaimModal({ game, claim: c, act, onLater }: { game: RailGameState; claim: Claim; act: (a: RailAction) => void; onLater: () => void }) {
  const open = openClaims(game);
  const lawyer = attorneyOf(game);
  const sueWhy = claimProblem(game, c.id, 'sue');
  const fee = suitFee(game, c);
  const odds = suitOdds(game, c);
  const award = Math.round(c.amount * arbitrateShare(game, c));
  const standing = forgiveStanding(c);
  const decide = (choice: 'sue' | 'arbitrate' | 'forgive') => act({ type: 'decideClaim', id: c.id, choice });
  return (
    <div className="modal-back" role="presentation">
      <div className="modal claim" role="dialog" aria-modal="true" aria-labelledby="claim-title">
        <p className="label">A debt unpaid{open.length > 1 ? `, 1 of ${open.length}` : ''}</p>
        <h2 id="claim-title"><Icon name="law" /> {c.name[0]!.toUpperCase() + c.name.slice(1)} Owes You {formatDollars(c.amount)} <Help topic="claims" /></h2>
        <p className="small">Since {MONTH_NAMES[c.since.month - 1] ?? ''} {c.since.year}: {c.cause}. What will you do?</p>
        <div className="claim-choices">
          <div className="claim-choice">
            <h3>Sue</h3>
            <p className="small">
              {lawyer ? <>Your attorney files for the whole sum. The fees are <strong>{formatDollars(fee)}</strong>, and the court sits in three to six months.</> : <>You have no attorney on retainer. Hire one under Agents first.</>}
            </p>
            {c.kind !== 'government' && lawyer && (
              <ul className="plain small claim-odds">
                <li>Dismissed, {pc(odds.dismissed)}</li>
                <li>Part of it, 40 to 80 cents on the dollar, {pc(odds.partial)}</li>
                <li>The whole of it, with costs, {pc(odds.full)}</li>
                <li>Their property seized, worth more than the debt, {pc(odds.seize)}</li>
              </ul>
            )}
            <button className="primary" disabled={!!sueWhy} data-tip={sueWhy ?? undefined} onClick={() => decide('sue')}>Bring suit</button>
          </div>
          <div className="claim-choice">
            <h3>Arbitrate</h3>
            <p className="small">An arbitrator splits the difference and it is paid at once, for <strong>{formatDollars(award)}</strong>, {Math.round(arbitrateShare(game, c) * 100)} cents on the dollar.</p>
            <button className="secondary" onClick={() => decide('arbitrate')}>Settle for {formatDollars(award)}</button>
          </div>
          <div className="claim-choice">
            <h3>Forgive</h3>
            <p className="small">Write it off. Society thinks it handsome, for <strong>+{standing}</strong> standing, and the papers forget a little of what they know of you.{c.kind === 'government' ? ' The legislature will remember it kindly.' : ''}</p>
            <button className="secondary" onClick={() => decide('forgive')}>Forgive the debt</button>
          </div>
        </div>
        <div className="modal-actions">
          <button className="link small" onClick={onLater}>Decide later</button>
        </div>
      </div>
    </div>
  );
}
