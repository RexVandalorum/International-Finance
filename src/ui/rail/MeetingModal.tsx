import { useState } from 'react';
import { adjourned, BOARD_SEATS, callsYou, delegatePlan, MOTIONS, motionDone, seatsAfterVote, seatsFor, voted, votedUnopposed, yourSeats } from '../../sim/rail/board';
import { PLAYER } from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { BoardRoom } from './BoardRoom';
import { RoadBooks } from './MergerMix';
import { RoadText } from './RoadText';
import { bullets } from './ActionTiles';
import type { Selection } from './selection';

/** The annual meeting of a road you run or sit on: decide each matter yourself, or leave it all to your men. */
export function MeetingModal({ network, game, railroad, act, onDone, onSelect, waiting }: {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
  onDone: () => void;
  onSelect: (s: Selection) => void;
  /** Other meetings still to come this month. */
  waiting: number;
}) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  // The minutes are whatever this road's board has done since you came into the room.
  const [from] = useState(game.news.length);
  const minutes = game.news.slice(from).filter((x) => x.railroad === railroad);
  const plan = delegatePlan(game, railroad);
  const delegated = motionDone(game, railroad, 'delegated');
  // Set aside to look at the map or the road's window, and brought back.
  const [small, setSmall] = useState(false);
  const mine = c.controller === PLAYER;
  const stake = Math.round(((game.holdings[railroad] ?? 0) / c.shares) * 100);
  const steps = plan.map((s) => (s === 'slate' ? `put up a slate, which a vote today seats at ${seatsFor(game, railroad)} of ${BOARD_SEATS}` : s === 'vote' ? 'call the vote' : MOTIONS[s].label.toLowerCase()));
  // Looking at a road sets the meeting aside rather than ending it.
  const open = (s: Selection) => {
    onSelect(s);
    setSmall(true);
  };
  const seats = yourSeats(game, railroad);
  const after = seatsAfterVote(game, railroad);
  const isVoted = voted(game, railroad);
  const minutesList = minutes.length > 0 && (
    <div className="minutes">
      <h3>Minutes</h3>
      <ul className="small">
        {minutes.map((x, i) => <li key={i}><RoadText text={x.text} network={network} onSelect={open} /></li>)}
      </ul>
    </div>
  );
  if (adjourned(game, railroad)) {
    return (
      <div className="modal-back" role="presentation">
        <div className="modal meeting" role="dialog" aria-modal="true" aria-labelledby="meeting-title">
          <p className="label">Annual meeting, {MONTH_NAMES[game.month - 1]} {game.year}</p>
          <h2 id="meeting-title">{rr.name}</h2>
          <p className="small" data-tip={seats > 0 ? 'Until next year\'s meeting' : undefined}><strong>The meeting is adjourned.</strong> {seats > 0 ? `Your men hold ${seats} of the ${BOARD_SEATS} seats.` : 'Your men hold no seat on the board.'}</p>
          {minutesList}
          <div className="modal-actions">
            <button className="primary" autoFocus onClick={onDone}>{waiting > 0 ? `Close, ${waiting} more to come` : 'Close'}</button>
          </div>
        </div>
      </div>
    );
  }
  if (small) {
    return (
      <aside className="meeting-min" aria-label="Annual meeting, set aside">
        <span>Annual meeting of the <strong>{rr.short}</strong></span>
        <button type="button" className="secondary small" onClick={() => setSmall(false)}>Return to the meeting</button>
      </aside>
    );
  }
  return (
    <div className="modal-back" role="presentation">
      <div className="modal meeting" role="dialog" aria-modal="true" aria-labelledby="meeting-title">
        <button type="button" className="close minimize" aria-label="Minimize the meeting" data-tip="Minimize, and the board waits while you look about" onClick={() => setSmall(true)}>–</button>
        <p className="label">Annual meeting, {MONTH_NAMES[game.month - 1]} {game.year}</p>
        <h2 id="meeting-title">{rr.name}</h2>
        <p className="small meeting-status">
          <span className="info-chip" tabIndex={0} data-tip={bullets(
            mine ? 'You are in the chair' : `You are heard as the holder of ${stake}% of the stock`,
            votedUnopposed(game, railroad) && 'The vote went through unopposed, as no baron could stand against you and the shareholders are content',
            !isVoted && (after < seats ? `A vote today would leave your men only ${after} seats` : `A vote today would give your men ${after} seats`),
            !isVoted && after < seats && !mine && !c.challenge && 'Put up your own slate to stand for more of them',
            'Lay what you wish before the board, or leave the whole meeting to your men',
          )}>{mine ? 'In the chair' : `${stake}% of the stock`}</span>
          {votedUnopposed(game, railroad) && <strong className="vote-auto">Returned unopposed</strong>}
          {!isVoted && after < seats && <strong className="down">A vote would leave you {after} seats</strong>}
          <button className="link road-link" onClick={() => open({ kind: 'railroad', id: railroad })}>Open the road's window</button>
        </p>
        {minutesList}
        <details className="meeting-books">
          <summary>The road's finances</summary>
          <RoadBooks c={c} />
        </details>
        <BoardRoom network={network} game={game} railroad={railroad} act={act} onSelect={open} meeting />
        <div className="modal-actions">
          {!delegated && <button className="primary" data-tip={bullets(steps.length ? `They would ${steps.join(', then ')}` : 'They would find nothing that needs a vote', 'They never repudiate a debt or offer for another road without you')} onClick={() => act({ type: 'boardDelegate', railroad })}>Leave it to my men</button>}
          <button className={delegated ? 'primary' : 'secondary'} data-tip={isVoted ? bullets('Close the meeting for the year', 'Minimize it instead to look about first') : bullets('The vote is held as the meeting stands', 'The seats are filled and the board rises until next year', 'Minimize it instead to look about first')} onClick={() => act({ type: 'adjournMeeting', railroad })}>{isVoted ? 'Adjourn' : 'Hold the vote and adjourn'}</button>
          <label className="check small"><input type="checkbox" checked={callsYou(game, railroad)} onChange={(e) => act({ type: 'meetingCall', railroad, call: e.target.checked })} /> Call me to the {rr.short}'s meetings</label>
        </div>
      </div>
    </div>
  );
}
