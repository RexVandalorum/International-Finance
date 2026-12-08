import { PLAYER } from '../../sim/rail/control';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import {
  bidCash, bidProblem, BOND_LOT, BOND_STEPS, bondBuyCost, bondQuote, bondsAvailable, bondsHeld, bondTradeProblem, COMMITTEE_SHARE, interestCover,
  MILK_LEVELS, MILK_WEAR, milkExposure, milkProblem, milkRate, milkScale, passCouponProblem, rivalBidders, yourBondShare,
} from '../../sim/rail/wrecking';
import { formatDollars } from '../format';

interface Props {
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** Bids a click puts in, against the upset price. */
const BID_STEPS = [1, 1.25, 1.5, 2];

/** Whether the bondholders' game has anything to show on this road. */
export function hasWrecking(game: RailGameState, railroad: string): boolean {
  const c = game.companies[railroad];
  if (!c) return false;
  return c.bonds > 0 || !!bondsHeld(game, railroad) || !!c.sale;
}

/** The receivership game: the road's bonds, milking it, passing the coupon, and the sale at the courthouse door. */
export function Wrecking({ game, railroad, act }: Props) {
  const c = game.companies[railroad]!;
  if (!hasWrecking(game, railroad)) return null;
  const mine = c.controller === PLAYER && c.receivership === 0;
  const held = bondsHeld(game, railroad);
  const share = yourBondShare(game, railroad);
  const quote = bondQuote(game, railroad);
  const cover = interestCover(c);
  const sale = c.sale;
  const rivals = sale ? rivalBidders(game, railroad) : [];
  const steps = BOND_STEPS.filter((f) => f <= Math.max(BOND_LOT, bondsAvailable(game, railroad)));
  const rate = milkRate(c);
  const pass = passCouponProblem(game, railroad);

  return (
    <div className="wrecking">
      <h4>The bondholders' game</h4>
      <p className="quiet small">
        Buy the bonds cheap, starve the road until it cannot pay, and buy it back at the foreclosure sale with the old stock wiped out.
        A quarter of the bonds makes you chairman of the bondholders' committee.
      </p>
      <table className="accounts">
        <tbody>
          <tr><th scope="row">Bonds out</th><td className="num">{formatDollars(c.bonds)}</td></tr>
          <tr><th scope="row">On the Street at</th><td className="num">{Math.round(quote * 100)} for 100</td></tr>
          <tr><th scope="row">Interest covered</th><td className={`num${cover < 1 ? ' down' : ''}`}>{Number.isFinite(cover) ? `${cover.toFixed(1)} times` : 'No interest due'}</td></tr>
          <tr><th scope="row">Yours</th><td className="num">{held ? `${formatDollars(held.face)} (${pct(share)}), cost ${formatDollars(held.cost)}` : share > 0 ? `${pct(share)} in director's loans` : 'None'}</td></tr>
        </tbody>
      </table>
      <div className="wreck-row">
        {steps.map((face) => {
          const problem = bondTradeProblem(game, railroad, face, 'buy');
          return <button key={face} className="secondary" disabled={!!problem} data-tip={problem ?? `About ${formatDollars(bondBuyCost(game, railroad, face))}`} onClick={() => act({ type: 'tradeBonds', railroad, face, side: 'buy' })}>Buy {formatDollars(face)}</button>;
        })}
        {held && <button className="secondary" onClick={() => act({ type: 'tradeBonds', railroad, face: Math.floor(held.face / BOND_LOT) * BOND_LOT, side: 'sell' })} disabled={held.face < BOND_LOT}>Sell all</button>}
      </div>

      {mine && (
        <div className="art milk desk-row">
          <span data-tip={`A supply company of yours takes the road's contracts for coal, ties and rails at padded prices, and that share of the receipts comes to you each month. The shops are starved and the road slides toward default. The heavier the padding, the faster the wear, the notoriety and the odds a clerk takes the invoices to the papers.${c.milking ? ` ${formatDollars(c.milked ?? 0)} taken so far.` : ''}`}>Milk the road</span>
          <div className="segmented" role="radiogroup" aria-label="Share of the receipts to skim">
            {MILK_LEVELS.map((r) => {
              const on = !!c.milking && rate === r;
              const problem = on ? null : milkProblem(game, railroad, true, r);
              return (
                <button key={r} role="radio" aria-checked={on} type="button" className={on ? 'active' : ''} disabled={!!problem}
                  data-tip={problem ?? `${pct(r)} of the receipts a month. Wear ${(MILK_WEAR * milkScale(r) * 100).toFixed(1)}% of the plant, notoriety +${milkScale(r).toFixed(1)} and about a ${(milkExposure(r) * 100).toFixed(1)}% chance of exposure each month.`}
                  onClick={() => act({ type: 'milkRoad', railroad, on: true, rate: r })}>{pct(r)}</button>
              );
            })}
            <button role="radio" aria-checked={!c.milking} type="button" className={!c.milking ? 'active' : ''} data-tip="No skimming" onClick={() => act({ type: 'milkRoad', railroad, on: false })}>Off</button>
          </div>
        </div>
      )}
      {mine && (
        <div className="art">
          <button className="secondary danger" disabled={!!pass} data-tip={pass ?? undefined} onClick={() => act({ type: 'passCoupon', railroad })}>Pass the coupon and call in a receiver</button>
          <p className="quiet small">
            The road defaults and the court orders it sold. You lose the chair until the sale. A judge of your own names your man receiver; otherwise the receiver reads the books. Notoriety +12.{pass ? ` ${pass}` : ''}
          </p>
        </div>
      )}
      {!sale && c.receivership > 0 && share < COMMITTEE_SHARE && (
        <p className="quiet small">The road is with a receiver. Hold {pct(COMMITTEE_SHARE)} of its bonds and your committee can ask the court to sell it.</p>
      )}

      {sale && c.receivership > 0 && (
        <div className="sale">
          <h4>Foreclosure sale in {c.receivership} {c.receivership === 1 ? 'month' : 'months'}</h4>
          <p className="small">
            Upset price {formatDollars(sale.upset)}.{sale.friendly ? ' The receiver is your man.' : ''}{' '}
            {sale.bid ? `Your sealed bid: ${formatDollars(sale.bid)}, needing ${formatDollars(bidCash(game, railroad, sale.bid))} in cash.` : 'You have no bid in.'}{' '}
            {rivals.length ? `Barons who may bid: ${rivals.map((r) => r.name).join(', ')}.` : 'No baron is likely to bid.'}
          </p>
          <p className="quiet small">The old stock, yours too, is wiped out at the sale. Your bonds count toward your bid at their share of the price.</p>
          <div className="wreck-row">
            {BID_STEPS.map((k) => {
              const amount = Math.ceil((sale.upset * k) / BOND_LOT) * BOND_LOT;
              const problem = bidProblem(game, railroad, amount);
              return <button key={k} className="secondary" disabled={!!problem || sale.bid === amount} data-tip={problem ?? `${formatDollars(bidCash(game, railroad, amount))} in cash`} onClick={() => act({ type: 'foreclosureBid', railroad, amount })}>Bid {formatDollars(amount)}</button>;
            })}
            {sale.bid && <button className="secondary" onClick={() => act({ type: 'foreclosureBid', railroad, amount: 0 })}>Withdraw</button>}
          </div>
        </div>
      )}
    </div>
  );
}
