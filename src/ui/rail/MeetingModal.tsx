import { useState } from 'react';
import { BOARD_SEATS, delegatePlan, MOTIONS, motionDone, seatsFor, votedUnopposed, yourSeats } from '../../sim/rail/board';
import { PLAYER } from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { BoardRoom } from './BoardRoom';
import { RoadBooks } from './MergerMix';
import { useMeetingCalls } from './meetingCalls';
import { RoadText } from './RoadText';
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
  const [calls, setCalls] = useMeetingCalls();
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
  if (small) {
    return (
      <aside className="meeting-min" aria-label="Annual meeting, set aside">
        <span>Annual meeting: <strong>{rr.short}</strong></span>
        <button type="button" className="secondary small" onClick={() => setSmall(false)}>Return to the meeting</button>
      </aside>
    );
  }
  return (
    <div className="modal-back" role="presentation">
      <div className="modal meeting" role="dialog" aria-modal="true" aria-labelledby="meeting-title">
        <button type="button" className="close minimize" aria-label="Minimize the meeting" data-tip="Minimize: the board waits while you look about" onClick={() => setSmall(true)}>–</button>
        <p className="label">Annual meeting, {MONTH_NAMES[game.month - 1]} {game.year}</p>
        <h2 id="meeting-title">{rr.name}</h2>
        {votedUnopposed(game, railroad) && <p className="small vote-auto"><strong>The vote went through unopposed.</strong> No baron holds stock enough to stand against you and the shareholders are content, so your men were returned without a contest. The board turns straight to business.</p>}
        <p className="small">
          {mine ? 'You are in the chair.' : `You are heard as the holder of ${stake}% of the stock.`} Your men hold {yourSeats(game, railroad)} of the {BOARD_SEATS} seats.
          {' '}Lay what you wish before the board, or leave the whole meeting to your men. <button className="link road-link" onClick={() => open({ kind: 'railroad', id: railroad })}>Open the road's window</button>
        </p>
        {minutes.length > 0 && (
          <div className="minutes">
            <h3>Minutes</h3>
            <ul className="small">
              {minutes.map((x, i) => <li key={i}><RoadText text={x.text} network={network} onSelect={open} /></li>)}
            </ul>
          </div>
        )}
        <details className="meeting-books">
          <summary>The road's finances</summary>
          <RoadBooks c={c} />
        </details>
        <BoardRoom network={network} game={game} railroad={railroad} act={act} onSelect={open} meeting />
        {!delegated && (
          <p className="small delegate-plan">
            <strong>Left to your men:</strong>{' '}
            {steps.length ? `they would ${steps.join(', then ')}.` : 'they would find nothing that needs a vote.'}
            {' '}They never repudiate a debt or offer for another road without you.
          </p>
        )}
        <div className="modal-actions">
          {!delegated && <button className="primary" onClick={() => act({ type: 'boardDelegate', railroad })}>Leave it to my men</button>}
          <button className={delegated ? 'primary' : 'secondary'} onClick={onDone}>{waiting > 0 ? `Adjourn, ${waiting} more to come` : 'Adjourn'}</button>
          <label className="check small"><input type="checkbox" checked={calls} onChange={(e) => setCalls(e.target.checked)} /> Call me to annual meetings</label>
        </div>
        <p className="quiet small">The board sits all month. Anything left undone can still be moved from the road's window before the month ends.</p>
      </div>
    </div>
  );
}
