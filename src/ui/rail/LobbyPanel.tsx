import { useState } from 'react';
import {
  charterSupport, LOBBY_TIERS, LOBBYIST_NAME, lobbyShares, lobbyTargets, ORDER_ODDS, orderCost, orderProblem, ORDERS, PRIORITY_LABEL,
  supportWord, type LobbyOrderKind, type LobbyPriority, type LobbyTarget, type LobbyTier,
} from '../../sim/rail/charters';
import { PLAYER } from '../../sim/rail/control';
import { darkArtProblem, DARK_ARTS } from '../../sim/rail/darkArts';
import type { Network } from '../../sim/rail/network';
import { CONGRESS, LEGISLATURES } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Swatch } from './RailDetail';
import { baronColor, type Selection } from './selection';

const STATES = Object.keys(LEGISLATURES).filter((s) => s !== CONGRESS);
const PRIORITIES: LobbyPriority[] = ['high', 'normal', 'low'];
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

/** Your lobbyist: a budget, the states he spends it in and how hard, and his errands. */
export function LobbyPanel({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const targets = lobbyTargets(game);
  const shares = lobbyShares(game);
  const tier = game.lobbyist;
  const setPlan = (plan: LobbyTarget[]) => act({ type: 'lobbyPlan', plan });
  const setPriority = (state: string, p: LobbyPriority | 'none') =>
    setPlan(p === 'none' ? targets.filter((t) => t.state !== state) : targets.map((t) => (t.state === state ? { ...t, priority: p } : t)));
  const unused = STATES.filter((s) => !targets.some((t) => t.state === s));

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
        {LOBBYIST_NAME} knows every committee room from Albany to Springfield. He spreads your money in the states you name, by the priority you give each:
        it warms the legislature, which helps your charters, keeps Granger laws away, and makes prosecutors there think twice. The more he spends, the likelier a clerk talks.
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

      <h3>Where he spends it</h3>
      {!game.lobbyPlan && <p className="quiet small">You have not named any states, so he works the states your pending charters need{targets.length ? '' : ', and there are none'}.</p>}
      {targets.length > 0 && (
        <ul className="plain lobby-targets">
          {targets.map((t) => {
            const share = shares.get(t.state) ?? 0;
            return (
              <li key={t.state}>
                <StateLink state={t.state} />
                <select aria-label={`Priority in ${t.state}`} value={t.priority} onChange={(e) => setPriority(t.state, e.target.value as LobbyPriority | 'none')}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                  <option value="none">Leave it</option>
                </select>
                <span className="quiet small">
                  {share === 0 ? 'not while there is a warrant out' : tier ? `${Math.round(share * 100)}% of the budget, ${formatDollars(Math.round(LOBBY_TIERS[tier].monthly * share))} a month` : `${Math.round(share * 100)}% of the budget`}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="pool-actions">
        {unused.length > 0 && (
          <select aria-label="Add a state" value="" onChange={(e) => e.target.value && setPlan([...targets, { state: e.target.value, priority: 'normal' }])}>
            <option value="">Add a state…</option>
            {unused.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        {game.lobbyPlan && <button className="link small" onClick={() => act({ type: 'lobbyPlan', plan: null })}>Just work my charters</button>}
      </div>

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
  const targets = lobbyTargets(game);
  const lobbyHard = (state: string) => act({ type: 'lobbyPlan', plan: [...targets.filter((t) => t.state !== state), { state, priority: 'high' }] });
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
                {(p.states ?? []).map((st) => (
                  mine
                    ? <button key={st} className="link small" onClick={() => lobbyHard(st)}>Lobby hard in {st}</button>
                    : <button key={st} className="link small" disabled={!!orderProblem(game, { kind: 'blockCharter', state: st, project: p.id })} title={orderProblem(game, { kind: 'blockCharter', state: st, project: p.id }) ?? undefined}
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
