import { RAID_ANSWERS, raidCost, raidOpen, raidProblem, SPREAD_SAVES, type RaidAnswer } from '../../sim/rail/airRaids';
import { coin } from '../../sim/rail/money';
import { MONTH_NAMES, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { controlOf, dividendLid, fareWorth, FROZEN_RATE, frozenWorth, inControl, noSteel, riders } from '../../sim/rail/warControls';
import {
  BY_ORDER, joinRatio, LETTER_ANSWERS, letterOdds, letterOf, letterProblem, PROMISE_LESS, takingEach, TAKING_ANSWERS, takingOdds, takingOf, takingProblem, type LetterAnswer, type TakingAnswer,
} from '../../sim/rail/warOrders';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Tile } from './FinanceTab';
import { Help } from './Icons';

// Japan from 1937. The three letters a president has to answer, in the window
// that brings them and again on the Politics drawer until they are answered,
// and what the state has in hand of his.

/** `about` says what the question is, where there is no letter above it to do so. */
interface Props { game: RailGameState; act: (a: RailAction) => void; about?: boolean }
const name = (game: RailGameState, id: string) => worldOf(game).network.railroads.get(id)?.short ?? id;
/** A question is answered for you when the month it runs to is over. */
const monthOf = (until: number) => MONTH_NAMES[until % 12];
const odds = (p: number) => `About ${formatPct(p, 0)} that it works`;

/** The ministry would like two roads to be one. */
export function LetterAnswers({ game, act, about }: Props) {
  const l = letterOf(game);
  if (!l || game.finished) return null;
  const said: Record<LetterAnswer, { label: string; tip: () => string }> = {
    join: { label: 'Go in with them', tip: () => bullets(`Each share of yours becomes ${joinRatio(game).toFixed(2)} of theirs`, 'You keep the shares and lose the chair', 'The Diet warms to you') },
    lead: { label: 'Take them in instead', tip: () => bullets('Their shares become yours, at the market', 'New shares are given out, so your part of the road is smaller', odds(letterOdds(game, 'lead'))) },
    hold: { label: 'Say no', tip: () => bullets(odds(letterOdds(game, 'hold')), l.final ? `If not, it is done by order, at ${formatPct(BY_ORDER, 0)} of what your shares are worth` : 'If not, you are asked again in a year, and the road gets no rails', 'The Diet cools to you') },
  };
  return (
    <div className="defect">
      {about && <p className="small">The ministry would like the {name(game, l.road)} to go into the {name(game, l.with)}. Answer by the end of {monthOf(l.until)}.</p>}
      <div className="defect-bids" role="group" aria-label="What to answer the ministry">
        {LETTER_ANSWERS.map((a) => {
          const why = letterProblem(game, a);
          return <button key={a} type="button" className={about ? 'secondary' : 'bevel'} disabled={!!why} data-tip={why ?? said[a].tip()} onClick={() => act({ type: 'warLetter', answer: a })}>{said[a].label}</button>;
        })}
        <Help topic="warOrders" />
      </div>
    </div>
  );
}

/** The state wants a road for the war. */
export function TakingAnswers({ game, act, about }: Props) {
  const t = takingOf(game);
  if (!t || game.finished) return null;
  const each = coin(takingEach(game, t.road), 2);
  const said: Record<TakingAnswer, { label: string; tip: () => string }> = {
    sign: { label: 'Sign', tip: () => bullets(`${each} a share, in war bonds that may not be sold`, 'The Diet warms to you') },
    promise: { label: 'Ask for it in writing', tip: () => bullets('The same price, and a letter that says you will have it back', odds(takingOdds(game, 'promise')), `If not, the price is ${formatPct(PROMISE_LESS, 0)} less`) },
    rails: { label: 'Offer them the rails', tip: () => bullets('Keep the road, without its sidings and its spare wire', 'Its condition falls a long way', odds(takingOdds(game, 'rails')), 'If not, they take the road as well') },
  };
  return (
    <div className="defect">
      {about && <p className="small">The state wants the {name(game, t.road)} for the war. Answer by the end of {monthOf(t.until)}.</p>}
      <div className="defect-bids" role="group" aria-label="What to say to the officer">
        {TAKING_ANSWERS.map((a) => {
          const why = takingProblem(game, a);
          return <button key={a} type="button" className={about ? 'secondary' : 'bevel'} disabled={!!why} data-tip={why ?? said[a].tip()} onClick={() => act({ type: 'warTaking', answer: a })}>{said[a].label}</button>;
        })}
        <Help topic="warOrders" />
      </div>
    </div>
  );
}

const RAID: Record<RaidAnswer, { label: string; tip: () => string }> = {
  spread: { label: 'Spread the cars', tip: () => bullets(`Your roads lose about ${formatPct(SPREAD_SAVES, 0)} less in each raid`, 'Paid from their treasuries') },
  people: { label: 'Look after the people', tip: () => bullets('Shelters, and somewhere for the families', 'Out of your own pocket', 'Your men and the towns remember it') },
  run: { label: 'Keep the trains running', tip: () => bullets('Costs nothing now', 'The Diet and the army are pleased') },
};

/** The summer of 1944. */
export function RaidAnswers({ game, act, about }: Props) {
  if (!raidOpen(game)) return null;
  return (
    <div className="defect">
      {about && <p className="small">There is money and labor for one thing before the raids.</p>}
      <div className="defect-bids" role="group" aria-label="What to do before the raids">
        {RAID_ANSWERS.map((a) => {
          const why = raidProblem(game, a);
          const cost = raidCost(game, a);
          return <button key={a} type="button" className={about ? 'secondary' : 'bevel'} disabled={!!why} data-tip={why ?? RAID[a].tip()} onClick={() => act({ type: 'raidAnswer', answer: a })}>{RAID[a].label}{cost > 0 ? `, ${formatDollars(cost)}` : ''}</button>;
        })}
        <Help topic="airRaids" />
      </div>
    </div>
  );
}

/** What the war has in hand, on the Politics drawer. */
export function ControlPanel({ game, act }: Props) {
  if (!inControl(game)) return null;
  const lid = dividendLid(game);
  const fares = fareWorth(game);
  const frozen = frozenWorth(game);
  const b = controlOf(game);
  const steel = noSteel(game);
  return (
    <>
      <h3>The War Economy<Help topic="warControls" /></h3>
      <dl className="fin-tiles">
        <Tile label="Riders" value={formatPct(riders(game), 0)} sub="of an ordinary year" tip="People on the trains, now that the buses have no gasoline" />
        <Tile label="A fare is worth" value={formatPct(fares, 0)} tone={fares < 0.9 ? 'down' : undefined} tip="Against what it would be if fares had been let rise with other prices" />
        {lid !== null && <Tile label="Dividends" value={`${formatPct(lid, 0)} at most`} tip="A year, on the par of the shares. The rest stays in the road" />}
        <Tile label="Steel" value={steel ? 'None' : 'To be had'} tone={steel ? 'down' : undefined} tip={steel ? 'No new line can be begun, and nothing beside one' : 'The navy has first call on it'} />
        {frozen > 0 && <Tile label="Frozen bonds" value={formatDollarsCompact(frozen)} sub={`at ${formatPct(FROZEN_RATE, 1)}`} tip="Owed to you by the state. They may not be sold" />}
      </dl>
      {b?.letter && <LetterAnswers game={game} act={act} about />}
      {b?.taking && <TakingAnswers game={game} act={act} about />}
      {b?.raid !== undefined && <RaidAnswers game={game} act={act} about />}
    </>
  );
}
