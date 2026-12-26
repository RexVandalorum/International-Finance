import { priced } from '../../sim/rail/prices';
import { Help } from './Icons';
import { MorganTerms } from './MorganPanel';
import { awaitsMorgan } from '../../sim/rail/morgan';
import { BoardRoom } from './BoardRoom';
import { CrownStake, TreasuryAid } from './CrownPanel';
import { InterestStake } from './InterestPanel';
import { SaleSection } from './SalePanel';
import { PurchaseSection } from './JapanDiet';
import { HouseBankSection } from './VenturesPanel';
import { BOARD_SEATS, seatTable } from '../../sim/rail/board';
import { Officers } from './Officers';
import type { Lever, Post } from '../../sim/rail/executives';
import {
  BOARD, CROWN, canCanvass, canStand, canTakeControl, canvassCost, countVotes, founderGraceUntil, inTrust, loyaltyReasons, MIN_STAKE_TO_STAND, PLAYER, publicShares, STAND_COST,
} from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { baronColor, playerColor, type Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

function holderName(network: Network, id: string): string {
  if (id === PLAYER) return 'You';
  if (id === BOARD) return 'The sitting board';
  if (id === CROWN) return 'The Crown of Prussia';
  return network.scenario.barons.find((b) => b.id === id)?.name ?? id;
}

/** Who owns the line, how a vote would go, and what you can do about it. */
export type ControlPart = 'ownership' | 'management';

export function ControlPanel({ network, game, railroad, act, part = 'ownership', ask, onSelect }: Props & { part?: ControlPart; ask?: { post: Post; lever: Lever; at: number } | undefined; onSelect?: (s: Selection) => void }) {
  const c0 = game.companies[railroad]!;
  if (part !== 'ownership') {
    if (c0.controller !== PLAYER || c0.receivership > 0) return null;
    return (
      <div className="control">
        <Officers network={network} game={game} railroad={railroad} act={act} ask={ask} />
      </div>
    );
  }
  const c = game.companies[railroad]!;
  const mine = game.holdings[railroad] ?? 0;
  const pub = publicShares(game, railroad);
  const votes = countVotes(game, railroad);
  const cooling = loyaltyReasons(game, railroad);
  const graceUntil = founderGraceUntil(game, railroad);
  const graceNote = graceUntil === null ? '' : ` You chartered it, so the shareholders leave you the chair while it builds and through its first year of trains, until ${MONTH_NAMES[graceUntil % 12]} ${Math.floor(graceUntil / 12)} at the latest.`;
  const isMine = c.controller === PLAYER;
  // Who sits on the board now: the directors' own shares are the sitting board's, whoever's men they are.
  const seated = new Map(seatTable(game, railroad).map((t) => [t.who, t.seats]));
  // The old insiders' men sit while the board is theirs, or as the minority against you; a baron in the chair seats his own.
  const boardSeats = c.controller === BOARD || c.controller === PLAYER ? seated.get(BOARD) ?? 0 : 0;
  const seatsOf = (id: string) => (id === BOARD ? boardSeats : seated.get(id) ?? 0);
  const label = (id: string) => (id === BOARD ? (boardSeats === 0 ? 'The old directors, off the board' : c.controller === BOARD ? 'The management' : 'The old interest') : holderName(network, id));
  type Row = { id: string; name: string; n: number; color: string; seats: number };
  const holders: Row[] = [
    ...Object.entries(c.stakes).filter(([id]) => id !== PLAYER).map(([id, n]) => ({ id, name: label(id), n, color: baronColor(network, id), seats: seatsOf(id) })),
    ...(mine ? [{ id: PLAYER, name: 'You', n: mine, color: playerColor(), seats: seatsOf(PLAYER) }] : []),
  ].filter((r) => r.n > 0);
  const onBoardRows = holders.filter((r) => r.seats > 0).sort((a, b) => b.seats - a.seats);
  const offBoardRows = holders.filter((r) => r.seats === 0);
  const rows: Row[] = [...onBoardRows, ...offBoardRows, ...(pub > 0 ? [{ id: 'public', name: 'The public', n: pub, color: 'var(--rule)', seats: 0 }] : [])];
  const boardShares = onBoardRows.reduce((t, r) => t + r.n, 0);
  const total = votes.management + votes.challenger || 1;
  const managementName = isMine ? 'You' : holderName(network, c.controller);
  const challengerName = isMine ? 'The old interest' : 'You';
  const meetingIn = ((c.meetingMonth - game.month + 12) % 12);

  return (
    <div className="control">
      <h3>Who Owns It<Help topic="ownership" /></h3>
      {boardShares > 0 && (
        <div className="board-bracket" style={{ width: `${Math.max(12, (boardShares / c.shares) * 100)}%` }} data-tip="The shares held by the men who sit on the board now">
          The sitting board · {formatPct(boardShares / c.shares, 0)}
        </div>
      )}
      <div className="stake-bar" role="img" aria-label={`Shareholdings. The sitting board's directors hold ${formatPct(boardShares / c.shares, 0)}.`}>
        {rows.map((r) => (
          <span key={r.id} className={r.seats > 0 ? 'seated' : undefined} style={{ width: `${(r.n / c.shares) * 100}%`, background: r.color }} title={`${r.name}, ${formatPct(r.n / c.shares)}${r.seats ? `, ${r.seats} seat${r.seats === 1 ? '' : 's'}` : ''}`} />
        ))}
      </div>
      <ul className="plain stake-list">
        {rows.map((r) => (
          <li key={r.id}><span className="swatch" style={{ background: r.color }} />{r.name}<span className="quiet"> · {r.n.toLocaleString('en-US')} shares, {formatPct(r.n / c.shares)}{r.seats > 0 ? ` · ${r.seats} of ${BOARD_SEATS} seats` : ''}</span></li>
        ))}
      </ul>

      <h3>The Annual Meeting<Help topic="annualMeeting" /></h3>
      <p className="small" data-tip={meetingIn === 0 ? 'At the end of this month' : `In ${meetingIn} month${meetingIn === 1 ? '' : 's'}`}>The Board sits in {MONTH_NAMES[c.meetingMonth - 1]}</p>
      <div className="vote-bar" role="img" data-tip={`Votes if the meeting were held today. About ${formatPct(votes.loyalty, 0)} of the public's votes would go to the management.${cooling.length ? ` Fewer because ${cooling.join(', ')}.` : ''}${graceNote}`} aria-label={`Votes if the meeting were held today, ${managementName} ${Math.round(votes.management)}, ${challengerName} ${Math.round(votes.challenger)}. About ${formatPct(votes.loyalty, 0)} of the public's votes would go to the management.`}>
        <span className="vote-mgmt" style={{ width: `${(votes.management / total) * 100}%`, background: isMine ? playerColor() : baronColor(network, c.controller) }} />
        <span className="vote-chal" style={{ width: `${(votes.challenger / total) * 100}%`, background: isMine ? 'var(--ink-soft)' : playerColor() }} />
        <span className="vote-mid" />
      </div>
      <p className="small vote-legend">
        <span>{managementName}: {Math.round(votes.management).toLocaleString('en-US')}</span>
        <span>{challengerName}{!isMine && !c.challenge ? ' (no slate yet)' : ''}: {Math.round(votes.challenger).toLocaleString('en-US')}</span>
      </p>

      <BoardRoom network={network} game={game} railroad={railroad} act={act} onSelect={onSelect} />

      <SaleSection game={game} railroad={railroad} act={act} />
      <PurchaseSection game={game} railroad={railroad} act={act} />
      <HouseBankSection game={game} railroad={railroad} act={act} />
      <CrownStake game={game} railroad={railroad} act={act} />
      <TreasuryAid game={game} railroad={railroad} act={act} />
      <InterestStake game={game} railroad={railroad} act={act} />
      {inTrust(game, c) && !c.managed && <p className="small" data-tip="His trustees hold every vote. No slate can stand and no one can take the chair.">In a voting trust until {MONTH_NAMES[c.trust! % 12]} {Math.floor(c.trust! / 12)}.</p>}
      {game.morgan?.plans[railroad] ? (
        <>
          <h3>Mr. Morgan's Terms<Help topic="morgan" /></h3>
          <MorganTerms network={network} game={game} act={act} railroad={railroad} />
        </>
      ) : awaitsMorgan(game, railroad) ? (
        <p className="small down receiver">In the hands of a receiver. Its creditors are waiting for a plan from Drexel, Morgan and Company. No dividends, no meetings and no deals until then.</p>
      ) : c.receivership > 0 ? (
        <p className="small down receiver">In the hands of a receiver for {c.receivership} more month{c.receivership === 1 ? '' : 's'}. No dividends, no meetings and no deals, and any work under way stands where it stopped. Then the court reorganizes the company under an independent board, which takes up the work again, or winds it up if it cannot pay its way.</p>
      ) : isMine ? null : (
        <div className="control-actions">
          {canTakeControl(game, railroad) && (
            <button className="secondary danger" onClick={() => act({ type: 'takeControl', railroad })}>Call a special meeting and take the chair</button>
          )}
          {c.challenge ? (
            <p className="small">Your slate of directors stands at the {MONTH_NAMES[c.meetingMonth - 1]} meeting.{c.canvassed ? ' Your agents have canvassed the shareholders.' : ''}</p>
          ) : (
            <>
              <button className="secondary" disabled={!canStand(game, railroad)} data-tip={canStand(game, railroad) ? `Your men stand at the ${MONTH_NAMES[c.meetingMonth - 1]} meeting` : mine < c.shares * MIN_STAKE_TO_STAND ? `You need ${formatPct(MIN_STAKE_TO_STAND, 0)} of the stock` : 'You do not have the cash'} onClick={() => act({ type: 'stand', railroad })}>
                Put up a slate of directors ({formatDollars(priced(game, STAND_COST))})
              </button>
              {mine < c.shares * MIN_STAKE_TO_STAND && <p className="quiet small">You need {formatPct(MIN_STAKE_TO_STAND, 0)} of the stock, {Math.ceil(c.shares * MIN_STAKE_TO_STAND).toLocaleString('en-US')} shares, to stand.</p>}
            </>
          )}
          {c.challenge && !c.canvassed && (
            <button className="secondary" disabled={!canCanvass(game, railroad)} data-tip={canCanvass(game, railroad) ? 'More of the public votes for your men, for seats and for the chair' : game.cash < canvassCost(game, railroad) ? 'You do not have the cash' : 'The proxies are spent once the shareholders have voted'} onClick={() => act({ type: 'canvass', railroad })}>
              Canvass the shareholders for proxies ({formatDollars(canvassCost(game, railroad))})
            </button>
          )}
          {c.defending && <p className="small down">{holderName(network, c.controller)} is buying shares to keep control.</p>}
        </div>
      )}
    </div>
  );
}
