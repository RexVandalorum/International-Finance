import { isBritain } from '../../sim/rail/era';
import { loanRate } from '../../sim/rail/loans';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { overdraftLoan } from '../../sim/rail/shortfall';
import { formatDollars } from '../format';
import { Icon } from './Icons';
import { SaleLists } from './SaleLists';

/**
 * Your cash is overdrawn and you own something that would fetch money: your banker writes,
 * and nothing else is done until you are square. It cannot be closed; it goes when the cash does.
 */
export function BankerNotice({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const short = Math.max(0, -game.cash);
  const loan = overdraftLoan(game);
  const name = isBritain(game.scenarioId) ? 'Coutts and Company' : 'Your banker';
  return (
    <div className="modal-back" role="presentation">
      <div className="modal banker-notice" role="alertdialog" aria-modal="true" aria-labelledby="banker-title">
        <p className="label"><Icon name="bank" /> A letter from {name.toLowerCase().startsWith('your') ? 'your banker' : name}</p>
        <h2 id="banker-title">Your Account Is Overdrawn</h2>
        <p className="small">
          You are <strong className="down">{formatDollars(short)}</strong> short. {name === 'Your banker' ? 'He' : 'They'} will honor no more of your drafts until the account is square. Sell something, or sign a note.
          {' '}Nothing else can be done until then.
        </p>
        {loan > 0 && (
          <div className="banker-loan">
            <button className="primary" onClick={() => act({ type: 'takeLoan', amount: loan })}>Sign a note for {formatDollars(loan)}</button>
            <span className="quiet small">at {(loanRate(game) * 100).toFixed(1)}% a year, against your shares and possessions</span>
          </div>
        )}
        {loan === 0 && <p className="small quiet">{name === 'Your banker' ? 'He' : 'They'} will lend nothing more on what you own. Something must be sold.</p>}
        <SaleLists network={network} game={game} short={short} act={act} />
        <p className="quiet small">If you have nothing left to sell and {name === 'Your banker' ? 'he' : 'they'} will not lend, you are a bankrupt and the game ends.</p>
      </div>
    </div>
  );
}
