import { assessmentProblem, owedOn } from '../../sim/rail/morgan';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { bullets } from './ActionTiles';
import { Help, IconButton } from './Icons';
import type { Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
}

const count = (n: number) => Math.round(n).toLocaleString('en-US');
const each = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 })}`;

/** Morgan's terms for one road: what he asks on each share, when his books close, and the button to pay. */
export function MorganTerms({ network, game, act, railroad }: Props & { railroad: string }) {
  const plan = game.morgan?.plans[railroad];
  const c = game.companies[railroad];
  if (!plan || !c) return null;
  const mine = game.holdings[railroad] ?? 0;
  const owed = owedOn(game, railroad)!;
  const short = network.railroads.get(railroad)?.short ?? railroad;
  const left = Math.max(1, plan.until - (game.year * 12 + game.month - 1) + 1);
  const why = assessmentProblem(game, railroad);
  return (
    <>
      <dl className="facts">
        <div><dt>Asked a Share</dt><dd data-tip={`It sells at ${each(c.price)} today`}>{each(plan.assess)}</dd></div>
        <div><dt>His Books Close</dt><dd>{left === 1 ? 'This month' : `In ${left} months`}</dd></div>
        <div><dt>Your Shares</dt><dd>{mine ? `${count(mine)}, ${count(Math.min(mine, plan.paid))} paid up` : 'None'}</dd></div>
      </dl>
      {mine > 0 && (
        <div className="pool-actions">
          <IconButton icon="buy" text={owed.shares > 0 ? `Pay ${formatDollars(owed.cost)}` : 'Paid up'} label={`Pay Morgan's assessment on your ${short} shares`} disabled={!!why}
            tip={why ?? bullets(`Saves ${count(owed.shares)} shares from being canceled`, 'The money goes into the road', 'The debt is cut and new stock goes to the bondholders, so your part of the road shrinks', 'Morgan\'s trustees vote the stock for five years, and pay no dividends')}
            onClick={() => act({ type: 'payAssessment', railroad })} />
        </div>
      )}
    </>
  );
}

/** Every road Morgan has terms out on, in the Politics drawer beside the holding companies. */
export function MorganPanel({ network, game, act, onSelect }: Props & { onSelect: (s: Selection) => void }) {
  const roads = Object.keys(game.morgan?.plans ?? {}).sort((a, b) => (game.holdings[b] ?? 0) - (game.holdings[a] ?? 0));
  if (!roads.length) return null;
  return (
    <section className="panel pools" aria-labelledby="morgan-title">
      <h2 id="morgan-title">Mr. Morgan's Terms<Help topic="morgan" /></h2>
      {roads.map((id) => (
        <div key={id} className="pool-card">
          <p className="small"><button className="link" onClick={() => onSelect({ kind: 'railroad', id })}><strong>{network.railroads.get(id)?.name ?? id}</strong></button></p>
          <MorganTerms network={network} game={game} act={act} railroad={id} />
        </div>
      ))}
    </section>
  );
}
