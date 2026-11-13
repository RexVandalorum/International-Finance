import { Help } from './Icons';
import { BoardRoom } from './BoardRoom';
import { Officers } from './Officers';
import {
  BOARD, canCanvass, canStand, canTakeControl, canvassCost, countVotes, MIN_STAKE_TO_STAND, PLAYER, publicShares, STAND_COST,
} from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { FinanceDesk } from './FinanceDesk';
import { BackRoom } from './BackRoom';
import { baronColor, PLAYER_COLOR, type Selection } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

function holderName(network: Network, id: string): string {
  if (id === PLAYER) return 'You';
  if (id === BOARD) return 'The sitting board';
  return network.scenario.barons.find((b) => b.id === id)?.name ?? id;
}

/** Who owns the line, how a vote would go, and what you can do about it. */
export type ControlPart = 'ownership' | 'management' | 'finance';

export function ControlPanel({ network, game, railroad, act, part = 'ownership', onSelect }: Props & { part?: ControlPart; onSelect?: (s: Selection) => void }) {
  const c0 = game.companies[railroad]!;
  if (part !== 'ownership') {
    if (c0.controller !== PLAYER || c0.receivership > 0) return null;
    if (part === 'management') return (
      <div className="control">
        <Officers network={network} game={game} railroad={railroad} act={act} />
        <BackRoom network={network} game={game} railroad={railroad} act={act} />
      </div>
    );
    return <div className="control"><FinanceDesk network={network} game={game} railroad={railroad} act={act} /></div>;
  }
  const c = game.companies[railroad]!;
  const mine = game.holdings[railroad] ?? 0;
  const pub = publicShares(game, railroad);
  const votes = countVotes(game, railroad);
  const isMine = c.controller === PLAYER;
  const rows: [string, number, string][] = [
    ...Object.entries(c.stakes).map(([id, n]) => [holderName(network, id), n, id === PLAYER ? PLAYER_COLOR : baronColor(network, id)] as [string, number, string]),
    ...(mine ? [['You', mine, PLAYER_COLOR] as [string, number, string]] : []),
    ['The public', pub, 'var(--rule)'],
  ];
  const total = votes.management + votes.challenger || 1;
  const managementName = isMine ? 'You' : holderName(network, c.controller);
  const challengerName = isMine ? 'The old interest' : 'You';
  const meetingIn = ((c.meetingMonth - game.month + 12) % 12);

  return (
    <div className="control">
      <h3>Who Owns It<Help topic="ownership" /></h3>
      <div className="stake-bar" role="img" aria-label="Shareholdings">
        {rows.filter(([, n]) => n > 0).map(([name, n, color]) => (
          <span key={name} style={{ width: `${(n / c.shares) * 100}%`, background: color }} title={`${name}: ${formatPct(n / c.shares)}`} />
        ))}
      </div>
      <ul className="plain stake-list">
        {rows.filter(([, n]) => n > 0).map(([name, n, color]) => (
          <li key={name}><span className="swatch" style={{ background: color }} />{name}<span className="quiet"> · {n.toLocaleString('en-US')} shares, {formatPct(n / c.shares)}</span></li>
        ))}
      </ul>

      <h3>The Annual Meeting<Help topic="annualMeeting" /></h3>
      <p className="small">
        {MONTH_NAMES[c.meetingMonth - 1]}{meetingIn === 0 ? ', at the end of this month' : `, in ${meetingIn} month${meetingIn === 1 ? '' : 's'}`}.
        {' '}About {formatPct(votes.loyalty, 0)} of the public's votes would go to the management.
      </p>
      <div className="vote-bar" role="img" aria-label={`Votes if the meeting were held today: ${managementName} ${Math.round(votes.management)}, ${challengerName} ${Math.round(votes.challenger)}`}>
        <span className="vote-mgmt" style={{ width: `${(votes.management / total) * 100}%`, background: isMine ? PLAYER_COLOR : baronColor(network, c.controller) }} />
        <span className="vote-chal" style={{ width: `${(votes.challenger / total) * 100}%`, background: isMine ? 'var(--ink-soft)' : PLAYER_COLOR }} />
        <span className="vote-mid" />
      </div>
      <p className="small vote-legend">
        <span>{managementName}: {Math.round(votes.management).toLocaleString('en-US')}</span>
        <span>{challengerName}{!isMine && !c.challenge ? ' (no slate yet)' : ''}: {Math.round(votes.challenger).toLocaleString('en-US')}</span>
      </p>

      <BoardRoom network={network} game={game} railroad={railroad} act={act} onSelect={onSelect} />

      {c.receivership > 0 ? (
        <p className="small down receiver">In the hands of a receiver for {c.receivership} more month{c.receivership === 1 ? '' : 's'}. No dividends, no meetings, and no deals until the court reorganises the company.</p>
      ) : isMine ? (
        <p className="quiet small">You hold the chair. Run the line from the Management tab, raise money under Finances, and build from the Construction drawer.</p>
      ) : (
        <div className="control-actions">
          {canTakeControl(game, railroad) && (
            <button className="secondary danger" onClick={() => act({ type: 'takeControl', railroad })}>Call a special meeting and take the chair</button>
          )}
          {c.challenge ? (
            <p className="small">Your slate of directors stands at the {MONTH_NAMES[c.meetingMonth - 1]} meeting.{c.canvassed ? ' Your agents have canvassed the shareholders.' : ''}</p>
          ) : (
            <>
              <button className="secondary" disabled={!canStand(game, railroad)} onClick={() => act({ type: 'stand', railroad })}>
                Put up a slate of directors ({formatDollars(STAND_COST)})
              </button>
              {mine < c.shares * MIN_STAKE_TO_STAND && <p className="quiet small">You need {formatPct(MIN_STAKE_TO_STAND, 0)} of the stock, {Math.ceil(c.shares * MIN_STAKE_TO_STAND).toLocaleString('en-US')} shares, to stand.</p>}
            </>
          )}
          {c.challenge && !c.canvassed && (
            <button className="secondary" disabled={!canCanvass(game, railroad)} onClick={() => act({ type: 'canvass', railroad })}>
              Canvass the shareholders for proxies ({formatDollars(canvassCost(game, railroad))})
            </button>
          )}
          {c.defending && <p className="small down">{holderName(network, c.controller)} is buying shares to keep control.</p>}
          <BackRoom network={network} game={game} railroad={railroad} act={act} />
        </div>
      )}
    </div>
  );
}
