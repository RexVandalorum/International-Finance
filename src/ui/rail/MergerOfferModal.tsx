import { offerTerms, type MergerOffer } from '../../sim/rail/baronMergers';
import { whyJoin } from '../../sim/rail/rivalMind';
import { mixWords } from '../../sim/rail/merger';
import { coin } from '../../sim/rail/money';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Icon } from './Icons';

/** A baron offers to buy a road you run: take it, or refuse. */
export function MergerOfferModal({ game, offer, act, onLater }: { game: RailGameState; offer: MergerOffer; act: (a: RailAction) => void; onLater: () => void }) {
  const { network, scenario } = worldOf(game);
  const man = scenario.barons.find((b) => b.id === offer.baron);
  const baron = man?.name ?? 'A baron';
  const buyer = network.railroads.get(offer.buyer);
  const target = network.railroads.get(offer.target);
  const t = offerTerms(game, offer);
  if (!buyer || !target || !t) return null;
  const c = game.companies[offer.target]!;
  const mine = game.holdings[offer.target] ?? 0;
  const why = man ? whyJoin(game, man, offer.buyer, offer.target, false) : '';
  const shares = Math.round(mine * t.ratio);
  const answer = (accept: boolean) => act({ type: 'answerMergerOffer', id: offer.id, accept });
  return (
    <div className="modal-back" role="presentation">
      <div className="modal merger-offer" role="dialog" aria-modal="true" aria-labelledby="merger-offer-title">
        <p className="label">An offer for your road</p>
        <h2 id="merger-offer-title"><Icon name="join" /> {baron} Wants the {target.short}</h2>
        <p className="small">
          He would fold the {target.name} into his {buyer.name}, paying {coin(t.perShare, 2)} a share, {Math.round(offer.premium * 100)}% over today&rsquo;s {coin(c.price, 2)}: {formatDollars(t.price)} for the whole road, {mixWords(t, buyer.short)}.{why && ` ${why}`}
        </p>
        <dl className="share-sum small">
          <div><dt>Your shares</dt><dd>{mine.toLocaleString('en-US')} of {c.shares.toLocaleString('en-US')}</dd></div>
          <div><dt>You would receive</dt><dd><strong>{t.toYou > 0 ? formatDollars(t.toYou) : `${shares.toLocaleString('en-US')} ${buyer.short} shares`}</strong>{t.toYou > 0 && shares > 0 ? ` and ${shares.toLocaleString('en-US')} ${buyer.short} shares` : ''}</dd></div>
          <div><dt>Worth at market</dt><dd>{formatDollars(mine * t.perShare)}, against {formatDollars(mine * c.price)} today</dd></div>
        </dl>
        <p className="quiet small">The {target.short}&rsquo;s track, treasury and debts go to the {buyer.short}, and you no longer run it. He wants an answer this month, and left unanswered, the offer lapses.</p>
        <div className="modal-actions">
          <button className="primary" onClick={() => answer(true)}>Sell the {target.short}</button>
          <button className="secondary" onClick={() => answer(false)}>Refuse</button>
          <button className="link small" onClick={onLater}>Think it over</button>
        </div>
      </div>
    </div>
  );
}
