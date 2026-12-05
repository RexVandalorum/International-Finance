import { agentName, agentProblem, agentSalary, agentsCost, ATTORNEY_ORDER, ATTORNEYS, DETECTIVE_ORDER, DETECTIVES, PRESS_MEN, PRESS_ORDER, WIRE_ORDER, WIRES, type AgentKind, type AgentSpec } from '../../sim/rail/agents';
import { tipsFor } from '../../sim/rail/newsEdge';
import { isMania } from '../../sim/rail/era';
import { GUARDS_MONTHLY, shotChance } from '../../sim/rail/legal';
import { lobbyCost } from '../../sim/rail/lobbyist';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { counselFactor } from '../../sim/rail/executives';
import { BrokerPanel } from './BrokerPanel';
import { Icon, type IconName } from './Icons';
import { LobbyistHire } from './LobbyPanel';
import { LoanDesk } from './PersonalPanel';

// Everyone you keep on retainer, in one drawer: the lobbyist, the newspaper
// man, the private detective, the bodyguards and the broker. The lobbyist and
// the broker can still be hired where they always were.

function AgentChoice({ game, act, kind, ids, specs, title, icon, effect }: {
  game: RailGameState; act: (a: RailAction) => void; kind: AgentKind;
  ids: string[]; specs: Record<string, AgentSpec>; title: string; icon: IconName;
  effect: (id: string) => string;
}) {
  const on = game.agents?.[kind];
  return (
    <section className={`panel agent-card agent-${kind}`}>
      <h2><Icon name={icon} /> {title}</h2>
      <ul className="plain agent-list" role="radiogroup" aria-label={title}>
        {ids.map((id) => {
          const a = specs[id]!;
          const hired = on === id;
          const problem = hired ? null : agentProblem(game, kind, id);
          const locked = !!a.needs && !!problem && /trait/.test(problem);
          return (
            <li key={id} className={`agent-row${hired ? ' active' : ''}${locked ? ' locked' : ''}`}>
              <button type="button" role="radio" aria-checked={hired} className="agent-pick" disabled={!hired && !!problem} data-tip={problem ?? a.blurb}
                onClick={() => act({ type: 'hireAgent', kind, id: hired ? null : id })}>
                {locked ? <Icon name="lock" size={14} /> : <span className={`agent-dot${hired ? ' on' : ''}`} aria-hidden="true" />}
                <span className="agent-name">{agentName(game, a)}</span>
                <span className="num">{formatDollars(agentSalary(game, a))}<span className="quiet small"> a month</span></span>
              </button>
              <p className="quiet small">{locked ? problem : effect(id)}</p>
            </li>
          );
        })}
      </ul>
      {on && <p className="small"><button type="button" className="link small" onClick={() => act({ type: 'hireAgent', kind, id: null })}>Let him go</button></p>}
    </section>
  );
}

const pct = (x: number) => `${Math.round(Math.abs(1 - x) * 100)}%`;

export function AgentsPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const mania = isMania(game.scenarioId);
  const guards = !!game.legal?.guards;
  const total = agentsCost(game) + (game.lobbyHire ? lobbyCost(game) : 0) + (guards ? GUARDS_MONTHLY : 0);
  const risk = shotChance(game);
  return (
    <>
      <section className="panel agents-sum">
        <h2>Your Agents</h2>
        <p className="small" data-tip={total ? 'Paid from your own pocket. A man who goes unpaid leaves.' : undefined}>{total ? <>They cost you <strong>{formatDollars(total)}</strong> a month.</> : 'Nobody is in your pay.'}</p>
      </section>
      <section className="panel agent-card agent-lobby">
        <h2 data-tip="His spending and where he works are set under Politics"><Icon name="lobby" /> Lobbyist</h2>
        <LobbyistHire game={game} act={act} />
      </section>
      <AgentChoice game={game} act={act} kind="press" ids={PRESS_ORDER} specs={PRESS_MEN} title="Newspaper Man" icon="newspaper"
        effect={(id) => {
          const p = PRESS_MEN[id as keyof typeof PRESS_MEN];
          const traced = p.exposure === 1 ? 'traced at the usual odds' : `traced ${pct(p.exposure)} ${p.exposure > 1 ? 'more' : 'less'} often`;
          return `Runs your stories, ${traced}${p.cost < 1 ? `, at ${pct(p.cost)} off the price` : ''}.`;
        }} />
      <AgentChoice game={game} act={act} kind="detective" ids={DETECTIVE_ORDER} specs={DETECTIVES} title="Private Detective" icon="mask"
        effect={(id) => {
          const d = DETECTIVES[id as keyof typeof DETECTIVES];
          return `Your schemes are revealed ${pct(d.legal)} less often, and you win suits ${Math.round(d.suits * 100)} in 100 more often.`;
        }} />
      <AgentChoice game={game} act={act} kind="attorney" ids={ATTORNEY_ORDER} specs={ATTORNEYS} title="Personal Attorney" icon="law"
        effect={(id) => {
          const a = ATTORNEYS[id as keyof typeof ATTORNEYS];
          return `Sues those who default on you or swindle you, pressing at ${Math.round(a.power * 100)} in 100, and wins suits against you ${Math.round(a.defence * 100)} in 100 more often. A road's counsel beside him adds to both.`;
        }} />
      <SuitsPending game={game} />
      <AgentChoice game={game} act={act} kind="wire" ids={WIRE_ORDER} specs={WIRES} title="News Edge" icon="bell"
        effect={(id) => {
          const w = WIRES[id as keyof typeof WIRES];
          const hears = [w.events && 'great events and Exchange shocks', w.street && 'the barons\' raids and corners', w.panics && 'a panic'].filter(Boolean).join(', ');
          return `As each month opens he tells you what it will bring: ${hears}.${w.caught ? ` He may be caught, about ${Math.round(w.caught * 1200)} in 100 a year.` : ''}`;
        }} />
      {game.agents?.wire && <section className="panel agent-tips">
        <h2><Icon name="bell" /> This Month's Word</h2>
        {tipsFor(game).length ? <ul className="small">{tipsFor(game).map((t, k) => <li key={k}>{t}</li>)}</ul> : <p className="quiet small">Nothing out of the ordinary is coming this month, as far as he can see.</p>}
      </section>}
      <section className="panel agent-card agent-guards">
        <h2><Icon name="shield" /> Bodyguards</h2>
        <label className="check small" data-tip={`They cut the chance an enemy shoots you by two thirds. ${risk === 0 ? 'Nobody hates you enough to try just now.' : `Just now it is about ${(risk * 1200).toFixed(0)} in 100 a year.`}`}>
          <input type="checkbox" checked={guards} onChange={(e) => act({ type: 'hireGuards', on: e.target.checked })} />
          {mania ? 'Two retired constables at your side' : 'Pinkerton men at your side'} ({formatDollars(GUARDS_MONTHLY)} a month)
        </label>
        {risk > 0.004 && <p className="small down">About {(risk * 1200).toFixed(0)} in 100 a year an enemy shoots you.</p>}
      </section>
      <BrokerPanel game={game} act={act} />
      <LoanDesk game={game} act={act} />
    </>
  );
}

/** Suits your attorney has before the courts. */
function SuitsPending({ game }: { game: RailGameState }) {
  const suits = (game.claims ?? []).filter((c) => c.suit);
  const open = (game.claims ?? []).length - suits.length;
  const counsel = 1 - counselFactor(game);
  if (!suits.length && !open && !game.agents?.attorney) return null;
  return (
    <section className="panel agent-card agent-suits">
      <h2><Icon name="law" /> Before the Courts</h2>
      {suits.length ? (
        <ul className="plain small">
          {suits.map((c) => (
            <li key={c.id}><strong>{c.name[0]!.toUpperCase() + c.name.slice(1)}</strong>, for {formatDollars(c.amount)}: the verdict in {c.suit!.months} month{c.suit!.months === 1 ? '' : 's'}.</li>
          ))}
        </ul>
      ) : <p className="quiet small">No suit of yours is being heard.</p>}
      {open > 0 && <p className="small">{open} claim{open === 1 ? '' : 's'} still wait{open === 1 ? 's' : ''} on your word.</p>}
      {game.agents?.attorney && counsel > 0.001 && <p className="quiet small">Your roads' counsel is working with him.</p>}
    </section>
  );
}
