import { loanRate } from '../../sim/rail/loans';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { bankerName, wageForecast, wageNote } from '../../sim/rail/wagesWatch';
import { formatDollars } from '../format';
import { Icon } from './Icons';
import { SaleLists } from './SaleLists';

/** Your banker writes: your cash will not meet your men's wages at the month's end. Sell something, sign a note, or let them go. */
export function WageWarningModal({ network, game, act, onLater }: { network: Network; game: RailGameState; act: (a: RailAction) => void; onLater: () => void }) {
  const f = wageForecast(game);
  const name = bankerName(game);
  const safe = f.gap <= 0;
  const note = wageNote(game, f.gap);
  return (
    <div className="modal-back" role="presentation">
      <div className="modal banker-notice wage-warning" role="dialog" aria-modal="true" aria-labelledby="wage-warning-title">
        <p className="label"><Icon name="bank" /> A letter from {name === 'Your banker' ? 'your banker' : name}</p>
        <h2 id="wage-warning-title" data-tip="Your men are paid at the month's end. A man who goes unpaid leaves your service, and his work goes with him.">
          {safe ? 'Your Men Will Be Paid' : 'Your Men Will Go Unpaid'}
        </h2>
        <ul className="plain wage-list small">
          {f.bills.map((b, i) => (
            <li key={i} className={b.unpaid ? 'down' : undefined}>
              <span>{b.name}</span>
              <span>{formatDollars(b.amount)}{b.unpaid ? <span className="wage-unpaid" data-tip="Your cash runs out before he is reached."> unpaid</span> : null}</span>
            </li>
          ))}
        </ul>
        <dl className="share-sum small">
          <div><dt>Wages due</dt><dd>{formatDollars(f.due)}</dd></div>
          <div><dt>Cash in hand</dt><dd>{formatDollars(Math.max(0, game.cash))}</dd></div>
          {!safe && <div><dt>To find</dt><dd><strong>{formatDollars(f.gap)}</strong></dd></div>}
        </dl>
        {!safe && (
          <>
            {note > 0 && (
              <div className="banker-loan">
                <button className="secondary" data-tip={`At ${(loanRate(game) * 100).toFixed(1)}% a year, against your shares and possessions.`} onClick={() => act({ type: 'takeLoan', amount: note })}>Sign a note for {formatDollars(note)}</button>
              </div>
            )}
            <SaleLists network={network} game={game} short={f.gap} act={act} />
          </>
        )}
        <div className="modal-actions">
          {safe ? <button className="primary" onClick={onLater}>Carry on</button> : <button className="link small" data-tip="Those he cannot pay leave your service at the month's end." onClick={onLater}>Let them go unpaid</button>}
        </div>
      </div>
    </div>
  );
}
