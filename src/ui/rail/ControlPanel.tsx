import {
  BOARD, canCanvass, canStand, canTakeControl, canvassCost, countVotes, MIN_STAKE_TO_STAND, PLAYER, publicShares, STAND_COST,
  type Maintenance,
} from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, RATE_RANGE, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { BuildDesk, FinanceDesk } from './FinanceDesk';
import { BackRoom } from './BackRoom';
import { DARK_ARTS } from '../../sim/rail/darkArts';
import { baronColor, PLAYER_COLOR } from './selection';

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

const MAINTENANCE_LABEL: Record<Maintenance, string> = {
  defer: 'Defer repairs: half the upkeep, the line wears out',
  normal: 'Ordinary upkeep',
  improve: 'Rebuild: 60% more upkeep, the line improves',
};

function holderName(network: Network, id: string): string {
  if (id === PLAYER) return 'You';
  if (id === BOARD) return 'The sitting board';
  return network.scenario.barons.find((b) => b.id === id)?.name ?? id;
}

function conditionWord(c: number): string {
  if (c >= 0.85) return 'First class';
  if (c >= 0.7) return 'Fair order';
  if (c >= 0.55) return 'Worn';
  if (c >= 0.4) return 'Run down';
  return 'Dangerous';
}

/** Who owns the line, how a vote would go, and what you can do about it. */
export function ControlPanel({ network, game, railroad, act }: Props) {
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
      <h3>Who owns it</h3>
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

      <h3>The annual meeting</h3>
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

      {c.receivership > 0 ? (
        <p className="small down receiver">In the hands of a receiver for {c.receivership} more month{c.receivership === 1 ? '' : 's'}. No dividends, no meetings, and no deals until the court reorganises the company.</p>
      ) : isMine ? (
        <>
          <PresidentDesk game={game} railroad={railroad} act={act} />
          <FinanceDesk network={network} game={game} railroad={railroad} act={act} />
          <BuildDesk network={network} game={game} railroad={railroad} act={act} />
          <BackRoom network={network} game={game} railroad={railroad} act={act} />
        </>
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

function PresidentDesk({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const rateSteps: number[] = [];
  for (let r = RATE_RANGE.min; r <= RATE_RANGE.max + 1e-9; r += 0.05) rateSteps.push(Math.round(r * 100) / 100);
  const nearest = rateSteps.reduce((a, b) => (Math.abs(b - c.rateIndex) < Math.abs(a - c.rateIndex) ? b : a));
  return (
    <div className="president">
      <h3>The president's desk</h3>
      <label className="desk-row">
        <span>Rates</span>
        <select value={nearest} onChange={(e) => act({ type: 'setRates', railroad, index: Number(e.target.value) })}>
          {rateSteps.map((r) => <option key={r} value={r}>{Math.round(r * 100)}% of the standard tariff</option>)}
        </select>
      </label>
      <p className="quiet small">Lower rates win traffic from competing routes; higher rates earn more on what you keep. Rates across the country drift down about 3% a year.</p>
      <label className="desk-row">
        <span>Maintenance</span>
        <select value={c.maintenance} onChange={(e) => act({ type: 'setMaintenance', railroad, policy: e.target.value as Maintenance })}>
          {(Object.keys(MAINTENANCE_LABEL) as Maintenance[]).map((m) => <option key={m} value={m}>{MAINTENANCE_LABEL[m]}</option>)}
        </select>
      </label>
      <p className="quiet small">Track and engines: {conditionWord(c.condition)} ({Math.round(c.condition * 100)} out of 100). Worn track costs more to run.</p>
      <label className="desk-row">
        <span>Dividend</span>
        <select value={c.payout} onChange={(e) => act({ type: 'setPayout', railroad, payout: Number(e.target.value) })}>
          {[0, 0.25, 0.5, 0.75, 1].map((p) => <option key={p} value={p}>{p === 0 ? 'Pass the dividend' : `Pay out ${p * 100}% of earnings`}</option>)}
        </select>
      </label>
      <p className="quiet small">Declared after June and December. A passed dividend lowers the share price and the public's loyalty at the next meeting.</p>
      <label className="desk-row">
        <span>Wages</span>
        <select value={c.wages ?? 'standard'} onChange={(e) => act({ type: 'setWages', railroad, wages: e.target.value as 'standard' | 'cut' })}>
          <option value="standard">The going rate</option>
          <option value="cut">Cut wages a tenth: 8% off running costs</option>
        </select>
      </label>
      {(c.strike ?? 0) > 0 ? (
        <div className="strike">
          <p className="small down"><strong>The men are on strike.</strong> Trains run at a third of normal until it ends.</p>
          <div className="pool-actions">
            <button className="secondary danger" disabled={game.cash < DARK_ARTS.breakStrike.cash} onClick={() => act({ type: 'breakStrike', railroad })}>Send in Pinkertons ({formatDollars(DARK_ARTS.breakStrike.cash)}, notoriety +{DARK_ARTS.breakStrike.notoriety})</button>
            <button className="secondary" onClick={() => act({ type: 'setWages', railroad, wages: 'standard' })}>Restore the wages</button>
          </div>
        </div>
      ) : (
        <p className="quiet small">Cut wages and the men may strike, more often in hard times.</p>
      )}
    </div>
  );
}
