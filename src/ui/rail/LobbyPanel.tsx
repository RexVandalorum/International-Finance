import { useState } from 'react';
import {
  charterSupport, LOBBY_TIERS, LOBBYIST_NAME, ORDER_ODDS, orderCost, orderProblem, ORDERS, supportWord, type LobbyOrderKind, type LobbyTier,
} from '../../sim/rail/charters';
import {
  FOCUS, focusStates, GAIN_ORDER, gainApplies, gainNow, GAINS, influence, lobbyFocus, lobbySpend, steadyInfluence, type LobbyFocus,
} from '../../sim/rail/lobbying';
import { PLAYER } from '../../sim/rail/control';
import { darkArtProblem, DARK_ARTS } from '../../sim/rail/darkArts';
import type { Network } from '../../sim/rail/network';
import { CONGRESS, LEGISLATURES } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Swatch } from './RailDetail';
import { baronColor, type Selection } from './selection';

const STATES = Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS);
const FOCUSES = Object.keys(FOCUS) as LobbyFocus[];
const KINDS: LobbyOrderKind[] = ['blockCharter', 'buyJudges', 'stallGranger'];

export const legislatureAnchor = (state: string) => `legis-${state.toLowerCase().replace(/\s+/g, '-')}`;

/** Scroll the drawer to a state's legislature, and flash it. */
export function showLegislature(state: string): void {
  const el = document.getElementById(legislatureAnchor(state));
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

function StateLink({ state }: { state: string }) {
  return <button className="link" onClick={() => showLegislature(state)}>{state}</button>;
}

/** How many friends he has in a state, in words. */
function friendsWord(i: number): string {
  if (i < 0.05) return 'No friends yet';
  if (i < 0.3) return 'A few friends';
  if (i < 0.7) return 'Friends on the committees';
  if (i < 1.2) return 'A good many friends';
  if (i < 2) return 'The state house listens';
  return 'He all but runs the state house';
}

/** Your lobbyist: a budget, where he concentrates, and what he brings off in each state on his own. */
export function LobbyPanel({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const tier = game.lobbyist;
  const focus = lobbyFocus(game);
  const worked = focusStates(game);
  // Every state he works now, or still has friends or results in.
  const shown = STATES.filter((s) => worked.includes(s) || influence(game, s) > 0.02 || GAIN_ORDER.some((k) => GAINS[k].needs > 0 && gainNow(game, s, k)));

  const [kind, setKind] = useState<LobbyOrderKind>('blockCharter');
  const firstRival = game.projects.find((p) => p.stage === 'charter' && (p.owner ?? PLAYER) !== PLAYER && p.states?.length);
  const [where, setWhere] = useState(firstRival?.states?.[0] ?? STATES[0]!);
  const rivalCharters = game.projects.filter((p) => p.stage === 'charter' && (p.owner ?? PLAYER) !== PLAYER && (p.states ?? []).includes(where));
  const [project, setProject] = useState('');
  const pickedProject = rivalCharters.some((p) => p.id === project) ? project : rivalCharters[0]?.id ?? '';
  const order = { kind, state: where, ...(kind === 'blockCharter' && pickedProject ? { project: pickedProject } : {}) };
  const problem = orderProblem(game, order);
  const name = (id: string) => network.cities.get(id)?.name ?? id;

  return (
    <section className="panel lobbyist">
      <h2>Your lobbyist</h2>
      <p className="quiet small">
        {LOBBYIST_NAME} knows every committee room from Albany to Springfield. He works on his own: tell him where to concentrate, and he spreads your money across
        those states by the size of each legislature. The more he spends in a state, the more friends he makes there, and friends get things done.
      </p>
      <div className="tier-buttons" role="radiogroup" aria-label="Lobbyist budget">
        <button role="radio" aria-checked={!tier} className={!tier ? 'active' : ''} onClick={() => act({ type: 'hireLobbyist', tier: null })}>None</button>
        {(Object.keys(LOBBY_TIERS) as LobbyTier[]).map((t) => (
          <button key={t} role="radio" aria-checked={tier === t} className={tier === t ? 'active' : ''} onClick={() => act({ type: 'hireLobbyist', tier: t })}>
            {LOBBY_TIERS[t].label}<span className="small">{formatDollars(LOBBY_TIERS[t].monthly)} a month</span>
          </button>
        ))}
      </div>
      {tier && <p className="small">{LOBBY_TIERS[tier].risk ? `About ${Math.round(LOBBY_TIERS[tier].risk * 100)} months in 100 someone is caught.` : 'Dinners and cigars: nothing anyone could object to.'}</p>}

      <h3>Where he concentrates</h3>
      <div className="focus-buttons" role="radiogroup" aria-label="Lobbyist focus">
        {FOCUSES.map((f) => (
          <button key={f} role="radio" aria-checked={focus === f} className={focus === f ? 'active' : ''} onClick={() => act({ type: 'lobbyFocus', focus: f })}>
            <strong>{FOCUS[f].label}</strong>
            <span className="small">{FOCUS[f].blurb}</span>
          </button>
        ))}
      </div>
      <p className="quiet small">
        {worked.length ? `${worked.length === 1 ? 'One state' : `${worked.length} states`}: ${worked.join(', ')}.` : 'No states fit that order just now.'}
        {worked.length > 3 ? ' Spread this thin, he makes friends slowly everywhere.' : ''}
      </p>

      <h3>What he is doing, state by state</h3>
      {shown.length === 0 && <p className="quiet small">{tier ? 'Nothing yet.' : 'Hire him to start.'}</p>}
      <ul className="plain lobby-states">
        {shown.map((st) => {
          const inf = influence(game, st);
          const spend = lobbySpend(game, st);
          const done = GAIN_ORDER.map((k) => ({ k, now: gainNow(game, st, k) })).filter((x) => x.now);
          const next = GAIN_ORDER.find((k) => GAINS[k].needs > inf && gainApplies(game, st, k) && !gainNow(game, st, k));
          const steady = steadyInfluence(game, st);
          return (
            <li key={st} className="lobby-state">
              <div className="project-head">
                <StateLink state={st} />
                <span className="quiet small">{spend ? `${formatDollars(spend)} a month` : 'not working it now'}</span>
              </div>
              <div className="influence" title={`Influence ${inf.toFixed(2)}`}>
                <div className="progress" role="meter" aria-label={`Friends in ${st}`} aria-valuemin={0} aria-valuemax={2} aria-valuenow={Math.round(inf * 100) / 100}>
                  <span style={{ width: `${Math.min(100, (inf / 2) * 100)}%` }} />
                  {GAIN_ORDER.filter((k) => GAINS[k].needs > 0 && GAINS[k].needs <= 2).map((k) => <i key={k} style={{ left: `${(GAINS[k].needs / 2) * 100}%` }} />)}
                </div>
                <span className="small">{friendsWord(inf)}</span>
              </div>
              {done.length > 0 ? (
                <ul className="plain gains">
                  {done.map(({ k, now }) => <li key={k} className="small" title={GAINS[k].effect}><strong>{GAINS[k].label}.</strong> <span className="quiet">{now}</span></li>)}
                </ul>
              ) : <p className="quiet small">Nothing to show yet.</p>}
              {next && (
                <p className="quiet small">
                  Next, with more friends: <span title={GAINS[next].effect}>{GAINS[next].label.toLowerCase()}</span>.
                  {spend > 0 && steady < GAINS[next].needs ? ' At this spending he will never have enough there.' : ''}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <details className="small gain-key">
        <summary>Everything he can bring off</summary>
        <ul className="plain">
          {GAIN_ORDER.map((k) => <li key={k}><strong>{GAINS[k].label}</strong>{GAINS[k].needs ? ` (needs ${friendsWord(GAINS[k].needs).toLowerCase()})` : ''}: {GAINS[k].effect}</li>)}
        </ul>
      </details>

      <h3>Special instructions</h3>
      <p className="quiet small">Paid for now, done next month, and riskier than dinners. A better-paid lobbyist has better friends: {tier ? `${Math.round(ORDER_ODDS[tier] * 100)} in 100 come off at his present budget` : 'hire him first'}.</p>
      <div className="lobby-order">
        <select aria-label="Instruction" value={kind} onChange={(e) => setKind(e.target.value as LobbyOrderKind)}>
          {KINDS.map((k) => <option key={k} value={k}>{ORDERS[k].label}</option>)}
        </select>
        <select aria-label="State" value={where} onChange={(e) => setWhere(e.target.value)}>
          {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {kind === 'blockCharter' && (
          rivalCharters.length ? (
            <select aria-label="Charter" value={pickedProject} onChange={(e) => setProject(e.target.value)}>
              {rivalCharters.map((p) => <option key={p.id} value={p.id}>{network.railroads.get(p.railroad)?.short}: {name(p.from)} to {name(p.to)}</option>)}
            </select>
          ) : <span className="quiet small">No rival charter is before {where}.</span>
        )}
        <button className="secondary" disabled={!!problem} title={problem ?? undefined} onClick={() => act({ type: 'lobbyOrder', ...order })}>
          Do it ({formatDollars(orderCost(order))})
        </button>
        {problem && <span className="quiet small">{problem}</span>}
      </div>
      <p className="quiet small">
        {kind === 'blockCharter' && 'He buys enough members to turn the vote against the charter.'}
        {kind === 'buyJudges' && 'For two years no warrant can be sworn out against you there, and your shareholders lose their suits.'}
        {kind === 'stallGranger' && 'The Granger bill stays in committee for a year, however the farmers feel.'}
        {` If it comes out, notoriety +${ORDERS[kind].notoriety} and maybe a warrant.`}
      </p>
      {(game.lobbyOrders?.length ?? 0) > 0 && (
        <ul className="plain small">
          {game.lobbyOrders!.map((o, i) => <li key={i}>Under way: {ORDERS[o.kind].label.toLowerCase()} in {o.state}.</li>)}
        </ul>
      )}
      {Object.keys(game.judges ?? {}).length > 0 && (
        <p className="small">Your judges: {Object.entries(game.judges!).map(([s, m]) => `${s} for ${m} more months`).join('; ')}.</p>
      )}
    </section>
  );
}

/** Every charter before a legislature, yours and your rivals', with ways to help or hinder it. */
export function ChartersPanel({ network, game, act, onSelect }: { network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void }) {
  const pending = game.projects.filter((p) => p.stage === 'charter');
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const worked = focusStates(game);
  return (
    <section className="panel charters" aria-labelledby="charters-title">
      <h2 id="charters-title">Charters up for a vote</h2>
      {pending.length === 0 && <p className="quiet small">No charter is before any legislature.</p>}
      <ul className="plain">
        {pending.map((p) => {
          const rr = network.railroads.get(p.railroad);
          const mine = (p.owner ?? PLAYER) === PLAYER;
          const baron = network.scenario.barons.find((b) => b.id === p.owner);
          const s = charterSupport(game, p);
          return (
            <li key={p.id} className="charter-item">
              <div className="project-head">
                <span>
                  <Swatch color={baronColor(network, p.owner ?? 'player')} />
                  <button className="link" onClick={() => onSelect({ kind: 'railroad', id: p.railroad })}>{rr?.short ?? p.railroad}</button>
                  {' '}{name(p.from)} to {name(p.to)}
                </span>
                <span className="quiet small">{mine ? 'yours' : baron?.name ?? 'a rival'}</span>
              </div>
              <p className="small">
                Before {(p.states ?? []).map((st, i) => <span key={st}>{i ? ', ' : ''}<StateLink state={st} /></span>)}.
                {' '}Vote in {p.monthsLeft} month{p.monthsLeft === 1 ? '' : 's'}: <span className={(mine ? s < 0 : s >= 0) ? 'down' : ''}>{supportWord(s)}</span>.
                {p.blocked?.length ? ` Your lobbyist has bought votes against it in ${p.blocked.join(', ')}.` : ''}
              </p>
              <div className="pool-actions">
                {mine && (p.states ?? []).some((st) => !worked.includes(st)) && (
                  <button className="link small" onClick={() => act({ type: 'lobbyFocus', focus: 'considered' })}>Have your lobbyist work the charter states</button>
                )}
                {mine && game.lobbyist && (p.states ?? []).every((st) => worked.includes(st)) && <span className="quiet small">{LOBBYIST_NAME} is working the votes.</span>}
                {!mine && (p.states ?? []).map((st) => (
                    <button key={st} className="link small" disabled={!!orderProblem(game, { kind: 'blockCharter', state: st, project: p.id })} title={orderProblem(game, { kind: 'blockCharter', state: st, project: p.id }) ?? undefined}
                        onClick={() => act({ type: 'lobbyOrder', kind: 'blockCharter', state: st, project: p.id })}>
                        Lobby against it in {st} ({formatDollars(orderCost({ kind: 'blockCharter', state: st }))})
                      </button>
                ))}
                {!mine && (
                  <button className="link small danger" disabled={!!darkArtProblem(game, { type: 'bribe', project: p.id })} onClick={() => act({ type: 'bribe', project: p.id })}>
                    Bribe them to vote it down ({formatDollars(DARK_ARTS.bribeBlock.cash)}, notoriety +{DARK_ARTS.bribeBlock.notoriety})
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
