import { monthAhead, receiverForecast, receiverRemedies, treasurerName, SAFE_SHARE, type Remedy, type ReceiverWarning } from '../../sim/rail/receiverWatch';
import { MONTH_NAMES, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Icon } from './Icons';

const LABEL: Record<Remedy['kind'], (r: Remedy) => string> = {
  dividend: () => 'Pass the dividend',
  bonds: (r) => `Sell ${formatDollars(r.amount)} of bonds`,
  stock: (r) => `Issue stock for ${formatDollars(r.amount)}`,
  lend: (r) => `Lend ${formatDollars(r.amount)} yourself`,
};

const TIP: Record<Remedy['kind'], (r: Remedy) => string> = {
  dividend: (r) => `Keeps ${formatDollars(r.amount)} in the till this half-year. The shares will take it badly.`,
  bonds: () => 'At the going rate for the road\'s credit. New bonds also raise what the creditors will stand.',
  stock: () => 'New shares sold to the public below the market. Your holding is watered down.',
  lend: () => 'From your own cash, at what the road\'s bonds cost it, over five years. Set other terms under the road\'s Finances.',
};

/** The treasurer writes: bonds of a road you run fall due, or it will go to a receiver within his sight unless money is found. */
export function ReceiverWarningModal({ game, warning, act, onBuild, onLater }: { game: RailGameState; warning: ReceiverWarning; act: (a: RailAction) => void; onBuild: () => void; onLater: () => void }) {
  const f = receiverForecast(game, warning);
  const rr = worldOf(game).network.railroads.get(warning.railroad);
  if (!f || !rr) return null;
  const c = game.companies[warning.railroad]!;
  const remedies = receiverRemedies(game, warning);
  const best = remedies.find((r) => r.covers);
  const safe = f.gap <= 0;
  const building = game.projects.some((p) => p.railroad === warning.railroad);
  const dues = warning.dues ?? [];
  const when = f.months === 1 ? 'at month end' : `by end of ${monthAhead(game, f.months)}`;
  const title = !safe ? `The ${rr.short} Faces a Receiver` : warning.danger || !dues.length ? `The ${rr.short} Will Meet Its Debts` : `${rr.short} Bonds Fall Due`;
  return (
    <div className="modal-back" role="presentation">
      <div className="modal receiver-warning" role="dialog" aria-modal="true" aria-labelledby="receiver-warning-title">
        <p className="label">{treasurerName(c)}, the {rr.short}</p>
        <h2 id="receiver-warning-title" data-tip="When the floating debt passes what the creditors will stand, they go to court at the month's end. A receiver takes the road from you, the dividend stops and the shares collapse.">
          <Icon name="ledger" /> {title}
        </h2>
        {dues.length > 0 && (
          <dl className="share-sum small">
            {dues.map((d) => (
              <div key={`${d.holder}:${d.year}:${d.month}`} data-tip={d.refunded ? `${d.holder} will refund them in new bonds on today's terms.` : `${d.holder} will not refund them as things stand. The road pays the principal from the treasury.`}>
                <dt>Due {MONTH_NAMES[d.month - 1]} {d.year}, {d.refunded ? 'refunded' : 'paid in cash'}</dt><dd className={d.refunded ? undefined : 'down'}>{formatDollars(d.amount)}</dd>
              </div>
            ))}
          </dl>
        )}
        <dl className="share-sum small">
          <div data-tip="The treasury now, with the cash flow on the treasurer's reckoning (the worse of last month and the last three), less any dividend and bonds he expects the road to pay. A good treasurer looks three or four months ahead, a poor one only to this month's end.">
            <dt>Debt {when}</dt><dd className={f.debt > f.limit ? 'down' : undefined}>{formatDollars(f.debt)}</dd>
          </div>
          <div data-tip={`The floating debt the creditors will stand, a share of the road's bonds and capital. The treasurer wants it under ${Math.round(SAFE_SHARE * 100)}% of this.`}>
            <dt>Creditors stand</dt><dd>{formatDollars(f.limit)}</dd>
          </div>
          {!safe && <div><dt>To find</dt><dd><strong>{formatDollars(f.gap)}</strong></dd></div>}
        </dl>
        {!safe && (
          <div className="receiver-remedies">
            {remedies.map((r) => (
              <button key={r.kind} className={r === best ? 'primary' : 'secondary'} data-tip={`${TIP[r.kind](r)}${r.covers ? '' : ' Not enough on its own.'}`} onClick={() => act(r.action)}>
                {LABEL[r.kind](r)}
              </button>
            ))}
            {building && <button className="secondary" data-tip="Halt or put off lines and works in the Construction drawer." onClick={onBuild}>Stop building</button>}
          </div>
        )}
        <div className="modal-actions">
          {safe ? <button className="primary" onClick={onLater}>Carry on</button> : <button className="link small" data-tip="The road goes to a receiver at the month's end if nothing changes." onClick={onLater}>Let it go</button>}
        </div>
      </div>
    </div>
  );
}
