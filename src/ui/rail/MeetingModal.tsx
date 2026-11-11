import { useState } from 'react';
import { BOARD_SEATS, delegatePlan, MOTIONS, motionDone, seatsFor, yourSeats } from '../../sim/rail/board';
import { PLAYER } from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { earningsPerShare, MONTH_NAMES, operatingRatio, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { BoardRoom } from './BoardRoom';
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
  const t = trailing(c.results);
  const before = c.results.length >= 24 ? trailing(c.results.slice(0, -12)) : null;
  const delegated = motionDone(game, railroad, 'delegated');
  const mine = c.controller === PLAYER;
  const stake = Math.round(((game.holdings[railroad] ?? 0) / c.shares) * 100);
  const steps = plan.map((s) => (s === 'slate' ? `stand for the seats, which a vote today puts at ${seatsFor(game, railroad)} of ${BOARD_SEATS}` : MOTIONS[s].label.toLowerCase()));
  const open = (s: Selection) => {
    onSelect(s);
    onDone();
  };
  return (
    <div className="modal-back" role="presentation">
      <div className="modal meeting" role="dialog" aria-modal="true" aria-labelledby="meeting-title">
        <p className="label">Annual meeting, {MONTH_NAMES[game.month - 1]} {game.year}</p>
        <h2 id="meeting-title">{rr.name}</h2>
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
          <div className="meeting-ledgers">
            <table className="kv">
              <caption>Last 12 months{before ? ', and the 12 before' : ''}</caption>
              <tbody>
                <tr><th scope="row">Gross earnings</th><td className="num">{formatDollars(t.gross)}</td>{before && <td className="num quiet">{formatDollars(before.gross)}</td>}</tr>
                <tr><th scope="row">Working expenses</th><td className="num">{formatDollars(t.expenses)}</td>{before && <td className="num quiet">{formatDollars(before.expenses)}</td>}</tr>
                <tr><th scope="row">Interest</th><td className="num">{formatDollars(t.interest)}</td>{before && <td className="num quiet">{formatDollars(before.interest)}</td>}</tr>
                <tr><th scope="row">Net earnings</th><td className={`num${t.net < 0 ? ' down' : ''}`}><strong>{formatDollars(t.net)}</strong></td>{before && <td className="num quiet">{formatDollars(before.net)}</td>}</tr>
                <tr><th scope="row">Operating ratio</th><td className="num">{formatPct(operatingRatio(c.results), 0)}</td>{before && <td />}</tr>
                <tr><th scope="row">Earned a share</th><td className="num">${earningsPerShare(c).toFixed(2)}</td>{before && <td />}</tr>
              </tbody>
            </table>
            <table className="kv">
              <caption>As it stands</caption>
              <tbody>
                <tr><th scope="row">{c.treasury < 0 ? 'Floating debt' : 'Cash in the treasury'}</th><td className={`num${c.treasury < 0 ? ' down' : ''}`}>{formatDollars(Math.abs(c.treasury))}</td></tr>
                <tr><th scope="row">Bonded debt</th><td className="num">{formatDollars(c.bonds)}</td></tr>
                <tr><th scope="row">Bond interest a year</th><td className="num">{formatDollars(c.bondInterest)}</td></tr>
                <tr><th scope="row">Shares</th><td className="num">{c.shares.toLocaleString('en-US')} at ${c.price.toFixed(2)}</td></tr>
                <tr><th scope="row">Dividend</th><td className="num">{c.dividend > 0 ? `$${c.dividend.toFixed(2)} a share, ${formatPct(c.dividend / Math.max(1, c.price), 1)}` : 'None'}</td></tr>
                <tr><th scope="row">Track and engines</th><td className="num">{Math.round(c.condition * 100)} out of 100</td></tr>
              </tbody>
            </table>
          </div>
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
