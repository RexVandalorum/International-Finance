import { PLAYER } from '../../sim/rail/control';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import {
  bidCash, bidProblem, BOND_LOT, BOND_STEPS, bondBuyCost, bondQuote, bondsAvailable, bondsHeld, bondTradeProblem, COMMITTEE_SHARE, interestCover,
  MILK_LEVELS, MILK_WEAR, milkExposure, milkProblem, milkRate, milkScale, passCouponProblem, rivalBidders, yourBondShare,
} from '../../sim/rail/wrecking';
import { formatDollars } from '../format';
import { bullets, type ActionTile } from './ActionTiles';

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

/** The receivership game as back-room tiles: the road's bonds, milking it, passing the coupon, and the sale at the courthouse door. */
export function wreckingTiles({ game, railroad, act }: Props): ActionTile[] {
  const c = game.companies[railroad]!;
  if (!hasWrecking(game, railroad)) return [];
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
  const tiles: ActionTile[] = [{
    id: 'bonds', icon: 'bonds', title: "Bondholders' game", done: !!held,
    sub: held ? `${pct(share)} of the bonds` : `${Math.round(quote * 100)} for 100`,
    tip: bullets(
      'Buy the bonds cheap, starve the road until it cannot pay',
      'Buy it back at the foreclosure sale with the old stock wiped out',
      `${pct(COMMITTEE_SHARE)} of the bonds makes you chairman of the bondholders' committee`,
      !sale && c.receivership > 0 && share < COMMITTEE_SHARE && `The road is with a receiver. Hold ${pct(COMMITTEE_SHARE)} and your committee can ask the court to sell it`,
    ),
    body: (
      <>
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
      </>
    ),
  }];
  if (mine) {
    tiles.push({
      id: 'milk', icon: 'flame', title: 'Milk the road', done: !!c.milking, sub: c.milking ? `${pct(rate)} skimmed` : 'Off',
      tip: bullets(
        "A supply company of yours takes the road's contracts at padded prices",
        'That share of the receipts comes to you each month',
        'The shops are starved and the road slides toward default',
        'Heavier padding, with faster wear, more notoriety, likelier exposure',
        c.milking && `${formatDollars(c.milked ?? 0)} taken so far`,
      ),
      body: (
        <div className="segmented" role="radiogroup" aria-label="Share of the receipts to skim">
          {MILK_LEVELS.map((r) => {
            const on = !!c.milking && rate === r;
            const problem = on ? null : milkProblem(game, railroad, true, r);
            return (
              <button key={r} role="radio" aria-checked={on} type="button" className={on ? 'active' : ''} disabled={!!problem}
                data-tip={problem ?? bullets(`${pct(r)} of the receipts a month`, `Wear ${(MILK_WEAR * milkScale(r) * 100).toFixed(1)}% of the plant`, `Notoriety +${milkScale(r).toFixed(1)}`, `About a ${(milkExposure(r) * 100).toFixed(1)}% chance of exposure each month`)}
                onClick={() => act({ type: 'milkRoad', railroad, on: true, rate: r })}>{pct(r)}</button>
            );
          })}
          <button role="radio" aria-checked={!c.milking} type="button" className={!c.milking ? 'active' : ''} data-tip="No skimming" onClick={() => act({ type: 'milkRoad', railroad, on: false })}>Off</button>
        </div>
      ),
    });
    tiles.push({
      id: 'coupon', icon: 'halt', title: 'Pass the coupon', off: !!pass, sub: pass ? <span className="quiet">Not now</span> : 'Notoriety +12',
      tip: bullets('The road defaults and the court orders it sold', 'You lose the chair until the sale', 'A judge of your own names your man receiver, otherwise the receiver reads the books', 'Notoriety +12', pass),
      body: <button className="secondary danger" disabled={!!pass} data-tip={pass ?? undefined} onClick={() => act({ type: 'passCoupon', railroad })}>Pass the coupon and call in a receiver</button>,
    });
  }
  if (sale && c.receivership > 0) {
    tiles.push({
      id: 'sale', icon: 'law', title: 'Foreclosure sale', done: !!sale.bid, sub: `In ${c.receivership} month${c.receivership === 1 ? '' : 's'}`,
      tip: bullets(
        `Upset price ${formatDollars(sale.upset)}`,
        sale.friendly && 'The receiver is your man',
        rivals.length ? `Barons who may bid are ${rivals.map((r) => r.name).join(', ')}` : 'No baron is likely to bid',
        'The old stock, yours too, is wiped out at the sale',
        'Your bonds count toward your bid at their share of the price',
      ),
      body: <SaleBids game={game} act={act} railroad={railroad} />,
    });
  }
  return tiles;
}

/** Your sealed bid and the bids a click puts in, in the sale tile and in the pop-up that says the sale is ordered. */
export function SaleBids({ game, act, railroad }: { game: RailGameState; act: (a: RailAction) => void; railroad: string }) {
  const c = game.companies[railroad];
  const sale = c?.sale;
  if (!c || !sale || c.receivership <= 0) return null;
  return (
    <>
      <p className="small">{sale.bid ? `Your sealed bid is ${formatDollars(sale.bid)}, needing ${formatDollars(bidCash(game, railroad, sale.bid))} in cash.` : 'You have no bid in.'}</p>
      <div className="wreck-row" role="group" aria-label="Sealed bids">
        {BID_STEPS.map((k) => {
          const amount = Math.ceil((sale.upset * k) / BOND_LOT) * BOND_LOT;
          const problem = bidProblem(game, railroad, amount);
          return <button key={k} className="secondary" disabled={!!problem || sale.bid === amount} data-tip={problem ?? `${formatDollars(bidCash(game, railroad, amount))} in cash`} onClick={() => act({ type: 'foreclosureBid', railroad, amount })}>Bid {formatDollars(amount)}</button>;
        })}
        {sale.bid && <button className="secondary" onClick={() => act({ type: 'foreclosureBid', railroad, amount: 0 })}>Withdraw</button>}
      </div>
    </>
  );
}
