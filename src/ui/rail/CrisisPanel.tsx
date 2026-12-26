import { BANK_ANSWERS, bankCost, bankOpen, bankProblem, IN_BANK, PAID_BACK, SHUTS, type BankAnswer } from '../../sim/rail/bankPanic';
import { busesRun, busLineCost, busLines, busLoss, busProblem, busThreat, FED, highways, KEPT } from '../../sim/rail/buses';
import { PLAYER } from '../../sim/rail/control';
import {
  HOUSE_COST, HOUSE_RATE, HOUSE_SAVES, houseOf, houseProblem, houseRoom, houseShares, ISSUE_AT, REDEEM_AT, SOLD_MOST, soldPart, TRANCHE, trancheBrings, trancheCosts, HOUSE_FROM,
} from '../../sim/rail/familyHouse';
import { calendarNow } from '../../sim/rail/datedHistory';
import { isJapan } from '../../sim/rail/era';
import { AT_ONCE, QUAKE_ANSWERS, quakeCost, quakeOpen, quakeProblem, type QuakeAnswer } from '../../sim/rail/kantoQuake';
import { priced } from '../../sim/rail/prices';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Tile } from './FinanceTab';
import { Help } from './Icons';

// Japan from the earthquake to the depression. What you say in the window that
// brings the news of September 1923 and March 1927, a road's buses on its
// Property tab, and the family house on the Politics drawer.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const QUAKE: Record<QuakeAnswer, { label: string; tip: () => string }> = {
  carry: { label: 'Carry them free', tip: () => bullets('A month without tickets, from your roads\' treasuries', 'The men, the towns and the Diet remember it', 'Notoriety down') },
  gift: { label: 'Give for rice', tip: () => bullets('Out of your own pocket', 'Your standing rises most', 'The Diet warms to you') },
  lines: { label: 'All hands to the line', tip: () => bullets(`About ${formatPct(AT_ONCE, 0)} of each line is mended at once`, 'The gangs then work as fast as they can, at the higher price') },
};

/** September 1923. */
export function QuakeAnswers({ game, act }: Props) {
  if (!quakeOpen(game)) return null;
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label="What your trains are for this month">
        {QUAKE_ANSWERS.map((a) => {
          const why = quakeProblem(game, a);
          const cost = quakeCost(game, a);
          return <button key={a} type="button" className="bevel" disabled={!!why} data-tip={why ?? QUAKE[a].tip()} onClick={() => act({ type: 'quakeAnswer', answer: a })}>{QUAKE[a].label}{cost > 0 ? `, ${formatDollars(cost)}` : ''}</button>;
        })}
      </div>
    </div>
  );
}

const BANK: Record<BankAnswer, { label: string; tip: () => string }> = {
  move: { label: 'Move it to the Mitsui', tip: () => bullets('Yours and your roads\' money is safe', 'Costs a little of each, and a little notoriety') },
  stay: { label: 'Leave it', tip: () => bullets('Costs nothing', `About ${formatPct(SHUTS, 0)} that your bank shuts, with ${formatPct(IN_BANK, 0)} of your cash and your roads' in it`, `A shut bank might pay ${formatPct(PAID_BACK, 0)} by the end of the year`) },
  stand: { label: 'Pay in at the counter', tip: () => bullets('The same odds, with more of your money in it', 'If it holds, your standing and the Diet warm to you, and you have it back with interest') },
};

/** March 1927. */
export function BankAnswers({ game, act }: Props) {
  if (!bankOpen(game)) return null;
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label="What to do with your account">
        {BANK_ANSWERS.map((a) => {
          const why = bankProblem(game, a);
          const cost = bankCost(game, a);
          return <button key={a} type="button" className="bevel" disabled={!!why} data-tip={why ?? BANK[a].tip()} onClick={() => act({ type: 'bankAnswer', answer: a })}>{BANK[a].label}{cost > 0 ? `, ${formatDollars(cost)}` : ''}</button>;
        })}
        <Help topic="bankPanic" />
      </div>
    </div>
  );
}

/** Buses beside a road, other people's and its own. */
export function BusSection({ network, game, act, railroad }: Props & { network: Network; railroad: string }) {
  const c = game.companies[railroad];
  const all = highways(network, railroad);
  if (!c || c.crown || !all || !busesRun(game)) return null;
  const mine = c.controller === PLAYER;
  const own = busLines(game, railroad);
  const threat = busThreat(game, network, railroad);
  const { lost } = busLoss(game, network, railroad);
  const why = busProblem(game, railroad);
  if (!mine && !own) return null;
  return (
    <>
      <h3>Buses<Help topic="buses" /></h3>
      <dl className="fin-tiles">
        <Tile label="Lost to buses" value={formatPct(lost, 1)} tone={lost > 0.05 ? 'down' : undefined} tip={`Of the road's local business. With no buses of its own it would lose ${formatPct(threat, 1)}`} />
        <Tile label="Your buses" value={`${own} of ${all}`} sub="highways" tip="One set of buses to a highway beside the line" />
      </dl>
      {mine && !game.finished && (
        <div className="control-actions">
          <button type="button" className="secondary" disabled={!!why} onClick={() => act({ type: 'busLine', railroad })}
            data-tip={why ?? bullets(`A full set keeps ${formatPct(KEPT, 0)} of what the others would take`, `And brings ${formatPct(FED, 0)} more local business to the stations`, 'Paid from the treasury')}>
            Put on buses, {formatDollarsCompact(busLineCost(game, network, railroad))}
          </button>
        </div>
      )}
    </>
  );
}

/** A holding company of your own. */
export function HousePanel({ game, act }: Props) {
  if (!isJapan(game.scenarioId) || calendarNow(game) < HOUSE_FROM) return null;
  const h = houseOf(game);
  const go = (move: Extract<RailAction, { type: 'familyHouse' }>['move'], label: string, tip: string) => {
    const why = houseProblem(game, move);
    return <button type="button" className="secondary" disabled={!!why} data-tip={why ?? tip} onClick={() => act({ type: 'familyHouse', move })}>{label}</button>;
  };
  if (!h) {
    return (
      <>
        <h3>Your Family House<Help topic="familyHouse" /></h3>
        <div className="control-actions">
          {go('found', `Found a house, ${formatDollarsCompact(priced(game, HOUSE_COST))}`, bullets('Puts your railroad shares under one company, which you own', `Roads you run save ${formatPct(HOUSE_SAVES, 0)} by buying together`, `Up to ${formatPct(SOLD_MOST, 0)} of it can be sold to strangers who have no vote in your roads`, 'The bank lends on it'))}
        </div>
      </>
    );
  }
  const room = houseRoom(game);
  return (
    <>
      <h3>Your Family House<Help topic="familyHouse" /></h3>
      <dl className="fin-tiles">
        <Tile label="Shares in it" value={formatDollarsCompact(houseShares(game))} tip="Every railroad share you hold, at the market" />
        <Tile label="Strangers have" value={formatDollarsCompact(h.claim)} sub={formatPct(soldPart(game), 0)} tip="It rises and falls with the shares, and takes its part of the dividends" />
        <Tile label="Owes the bank" value={formatDollarsCompact(h.debt)} sub={`at ${formatPct(HOUSE_RATE, 1)}`} tip="The bank asks for money back when the shares fall" />
      </dl>
      {!game.finished && (
        <div className="control-actions">
          {go('sell', `Sell ${formatPct(TRANCHE, 0)}, ${formatDollarsCompact(trancheBrings(game))}`, bullets(`The public gives ${formatPct(ISSUE_AT, 0)} of what is under it`, 'You keep every vote', 'They have their part of the dividends from now on'))}
          {go('redeem', `Buy ${formatPct(TRANCHE, 0)} back${h.claim > 0 ? `, ${formatDollarsCompact(trancheCosts(game))}` : ''}`, `They want ${formatPct(REDEEM_AT, 0)} of what it is worth`)}
          {go('borrow', `Borrow${room > 0 ? ` ${formatDollarsCompact(room)}` : ''}`, 'All that the bank will lend on your part')}
          {go('repay', 'Pay the bank', 'As much of it as you have the cash for')}
        </div>
      )}
    </>
  );
}
