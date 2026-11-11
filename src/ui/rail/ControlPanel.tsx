import { Help, IconButton } from './Icons';
import { BoardRoom } from './BoardRoom';
import {
  BOARD, canCanvass, canStand, canTakeControl, canvassCost, countVotes, MIN_STAKE_TO_STAND, PLAYER, publicShares, STAND_COST,
  type Maintenance,
} from '../../sim/rail/control';
import type { Network } from '../../sim/rail/network';
import { MONTH_NAMES, RATE_RANGE, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';
import { FinanceDesk } from './FinanceDesk';
import { BackRoom } from './BackRoom';
import { DARK_ARTS } from '../../sim/rail/darkArts';
import {
  attention, candidates, learnedSkill, leverHolder, MAX_POSTS, POST_DUTY, POST_LABEL, POSTS, postsHeld, SAFETY, SELF_FULL, SELF_SALARY, SEVERANCE, STOCK, takePostProblem, temperText,
  type Lever, type Post, type RollingStock, type Safety,
} from '../../sim/rail/executives';
import { baronColor, PLAYER_COLOR, type Selection } from './selection';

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
export type ControlPart = 'ownership' | 'management' | 'finance';

export function ControlPanel({ network, game, railroad, act, part = 'ownership', onSelect }: Props & { part?: ControlPart; onSelect?: (s: Selection) => void }) {
  const c0 = game.companies[railroad]!;
  if (part !== 'ownership') {
    if (c0.controller !== PLAYER || c0.receivership > 0) return null;
    if (part === 'management') return (
      <div className="control">
        <PresidentDesk game={game} railroad={railroad} act={act} />
        <Executives game={game} railroad={railroad} act={act} />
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

/** Who sets this lever: you, or the executive who holds it, with a way to take it back or hand it back. */
function Holder({ game, railroad, lever, act }: { game: RailGameState; railroad: string; lever: Lever; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const holder = leverHolder(c, lever);
  if (holder) {
    const pct = (x: number, of: string) => (Math.abs(x) < 0.005 ? `at ${of}` : `${Math.round(Math.abs(x) * 100)}% ${x > 0 ? 'over' : 'under'} ${of}`);
    const level = lever === 'wages' ? `He pays ${pct(c.wageLevel ?? 0, 'the going rate')}.`
      : lever === 'maintenance' ? `He spends ${pct(c.upkeepLevel ?? 0, 'what holds the road as it is')}.`
      : lever === 'safety' ? `He spends ${pct(c.safetyLevel ?? 0, 'the usual')} on it.` : '';
    return <p className="holder small">Set by {holder.name}. {level} Change it to overrule them.</p>;
  }
  if ((c.overrides ?? []).includes(lever)) {
    return (
      <p className="holder small">
        You have overruled your executive here.{' '}
        <button className="link small" onClick={() => act({ type: 'handBack', railroad, lever })}>Hand it back</button>
      </p>
    );
  }
  return null;
}

/** Hire and fire the men who run the line. */
function Executives({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  return (
    <div className="executives">
      <h3>Officers<Help topic="officers" /></h3>
      <p className="quiet small">A vacant post's levers are yours to set, but no one brings any skill to it. Hire an officer and he runs the levers by his own lights and adds what he is good at; overrule him too often and he resigns. Or take the post yourself: you draw the salary, keep the levers, and get better at the job with every month in it.</p>
      <ul className="plain">
        {POSTS.map((post) => <PostRow key={post} game={game} railroad={railroad} post={post} act={act} />)}
      </ul>
      {c.execs && Object.keys(c.execs).length > 0 && (
        <p className="quiet small">Salaries: {formatDollars(Object.values(c.execs).reduce((s, e) => s + e.salary, 0))} a year, paid by the company.</p>
      )}
      <SelfNote game={game} />
    </div>
  );
}

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function SelfNote({ game }: { game: RailGameState }) {
  const held = postsHeld(game).length;
  if (held === 0) return null;
  const a = attention(held);
  return (
    <p className="small">
      You hold {held} post{held === 1 ? '' : 's'} across your roads{held >= MAX_POSTS ? ', as many as you can' : ''}.
      {a < 1 ? <span className="down"> Your attention is spread thin: you bring {Math.round(a * 100)}% of your skill to each.</span> : held === SELF_FULL ? ' One more and your attention starts to spread thin.' : ''}
    </p>
  );
}

function PostRow({ game, railroad, post, act }: { game: RailGameState; railroad: string; post: Post; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const e = c.execs?.[post];
  if (e?.self) {
    const learned = learnedSkill(game, post);
    return (
      <li className="post">
        <div className="project-head">
          <span><strong>{POST_LABEL[post]}:</strong> you</span>
          <button className="link small" onClick={() => act({ type: 'fire', railroad, post })}>Step down</button>
        </div>
        <p className="quiet small">{cap(skillWord(e.skill))}{skillWord(e.skill) !== skillWord(learned) ? ` (${skillWord(learned)} with your full attention)` : ''}, drawing {formatDollars(e.salary)} a year. {(game.experience?.[post] ?? 0)} months in the job.</p>
      </li>
    );
  }
  if (e) {
    return (
      <li className="post">
        <div className="project-head">
          <span><strong>{POST_LABEL[post]}:</strong> {e.name}</span>
          <IconButton icon="fire" className="quiet-btn" label={`Dismiss ${e.name}`} tip={`Dismiss him, paying ${formatDollars(e.salary * SEVERANCE)} severance`} onClick={() => act({ type: 'fire', railroad, post })} />
        </div>
        <p className="quiet small">{cap(skillWord(e.skill))}, {formatDollars(e.salary)} a year. {temperText(post, e.temper)} {e.patience <= 1 ? <span className="down">Close to resigning.</span> : null}</p>
      </li>
    );
  }
  return (
    <li className="post">
      <details>
        <summary><strong>{POST_LABEL[post]}:</strong> <span className="quiet">vacant</span></summary>
        <p className="quiet small">{POST_DUTY[post]}</p>
        <div className="pool-actions">
          <button className="link small" disabled={!!takePostProblem(game, railroad, post)} title={takePostProblem(game, railroad, post) ?? undefined} onClick={() => act({ type: 'takePost', railroad, post })}>Take it yourself</button>
          <span className="quiet small">{formatDollars(SELF_SALARY[post])} a year; you would start {skillWord(learnedSkill(game, post) * attention(postsHeld(game).length + 1))}</span>
        </div>
        <ul className="plain candidates">
          {candidates(game, railroad, post).map((k, i) => (
            <li key={i}>
              <span className="small">{k.name}, {skillWord(k.skill)}, {formatDollars(k.salary)} a year. <span className="quiet">{temperText(post, k.temper)}</span></span>
              <IconButton icon="hire" label={`Hire ${k.name}`} tip={`Hire him at ${formatDollars(k.salary)} a year`} onClick={() => act({ type: 'hire', railroad, post, candidate: i })} />
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

function PresidentDesk({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const rateSteps: number[] = [];
  for (let r = RATE_RANGE.min; r <= RATE_RANGE.max + 1e-9; r += 0.05) rateSteps.push(Math.round(r * 100) / 100);
  const nearest = rateSteps.reduce((a, b) => (Math.abs(b - c.rateIndex) < Math.abs(a - c.rateIndex) ? b : a));
  return (
    <div className="president">
      <h3>Running the Line<Help topic="running" /></h3>
      <label className="desk-row">
        <span>Rates</span>
        <select value={nearest} onChange={(e) => act({ type: 'setRates', railroad, index: Number(e.target.value) })}>
          {rateSteps.map((r) => <option key={r} value={r}>{Math.round(r * 100)}% of the standard tariff</option>)}
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="rates" act={act} />
      <p className="quiet small">Lower rates win traffic from competing routes; higher rates earn more on what you keep. Rates across the country drift down about 3% a year, and costs a little more slowly, so margins narrow.</p>
      <label className="desk-row">
        <span>Maintenance</span>
        <select value={c.maintenance} onChange={(e) => act({ type: 'setMaintenance', railroad, policy: e.target.value as Maintenance })}>
          {(Object.keys(MAINTENANCE_LABEL) as Maintenance[]).map((m) => <option key={m} value={m}>{MAINTENANCE_LABEL[m]}</option>)}
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="maintenance" act={act} />
      <p className="quiet small">Track and engines: {conditionWord(c.condition)} ({Math.round(c.condition * 100)} out of 100). Worn track costs more to run. A chief engineer spends from 20% under to 20% over what holds the road as it is.</p>
      <label className="desk-row">
        <span>Dividend</span>
        <select value={c.payout} onChange={(e) => act({ type: 'setPayout', railroad, payout: Number(e.target.value) })}>
          {[0, 0.25, 0.5, 0.75, 1].map((p) => <option key={p} value={p}>{p === 0 ? 'Pass the dividend' : `Pay out ${p * 100}% of earnings`}</option>)}
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="payout" act={act} />
      <p className="quiet small">Declared after June and December. A passed dividend lowers the share price and the public's loyalty at the next meeting.</p>
      <label className="desk-row">
        <span>Wages</span>
        <select value={c.wages ?? 'standard'} onChange={(e) => act({ type: 'setWages', railroad, wages: e.target.value as 'standard' | 'cut' })}>
          <option value="standard">The going rate</option>
          <option value="cut">Cut wages a tenth: 8% off running costs</option>
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="wages" act={act} />
      {(c.strike ?? 0) > 0 ? (
        <div className="strike">
          <p className="small down"><strong>The men are on strike.</strong> Trains run at a third of normal until it ends.</p>
          <div className="pool-actions">
            <button className="secondary danger" disabled={game.cash < DARK_ARTS.breakStrike.cash} onClick={() => act({ type: 'breakStrike', railroad })}>Send in Pinkertons ({formatDollars(DARK_ARTS.breakStrike.cash)}, notoriety +{DARK_ARTS.breakStrike.notoriety})</button>
            <button className="secondary" onClick={() => act({ type: 'setWages', railroad, wages: 'standard' })}>Restore the wages</button>
          </div>
        </div>
      ) : (
        <p className="quiet small">Cut wages and the men may strike, more often in hard times. A general superintendent sets them anywhere from 20% under the going rate to 20% over.</p>
      )}
      <label className="desk-row">
        <span>Rolling stock</span>
        <select value={c.stock ?? 'normal'} onChange={(e) => act({ type: 'setStock', railroad, stock: e.target.value as RollingStock })}>
          {(Object.keys(STOCK) as RollingStock[]).map((k) => <option key={k} value={k}>{STOCK[k].label}</option>)}
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="stock" act={act} />
      <p className="quiet small">Short of cars, shippers go elsewhere (7% less revenue, 5% lower costs). Plenty of cars wins 5% more for 7% more in running costs.</p>
      <label className="desk-row">
        <span>Safety</span>
        <select value={c.safety ?? 'standard'} onChange={(e) => act({ type: 'setSafety', railroad, safety: e.target.value as Safety })}>
          {(Object.keys(SAFETY) as Safety[]).map((k) => <option key={k} value={k}>{SAFETY[k].label}</option>)}
        </select>
      </label>
      <Holder game={game} railroad={railroad} lever="safety" act={act} />
      <p className="quiet small">Wrecks come on worn track. Air brakes and signals cut them by more than half for 10% more upkeep; hand brakes make them more likely. A chief engineer who skimps on safety brings more wrecks, and the men may walk out over the injured.</p>
    </div>
  );
}
