import { agentRosterPortrait } from '../../sim/rail/npcPortraits';
import { NpcPortrait } from '../paint/NpcPortrait';
import { lobbyistPainting } from '../paint/politicianPaintings';
import { priced } from '../../sim/rail/prices';
import { coin } from '../../sim/rail/money';
import { useEffect, useState, type ReactNode } from 'react';
import { inNation } from '../../sim/rail/era';
import { Icon, type IconName } from './Icons';
import { PLAYER } from '../../sim/rail/control';
import { BILLS, type BillId } from '../../sim/rail/federal';
import { LegislaturesSection } from './LegislaturesPanel';
import { oddsBand, OddsMarks, tipOdds } from './OddsMarks';
import type { Selection } from './selection';
import { billBefore, billTitle, wantOf } from '../../sim/rail/stateBills';
import { FAVOURS, favourCost, grantProblem, iousIn } from '../../sim/rail/favours';
import { GAIN_ORDER, gainNow, GAINS } from '../../sim/rail/lobbying';
import {
  budgetAt, budgetMonthly, BUDGETS, bodies, hired, LOBBYIST_ORDER, LOBBYISTS, lobbyCost,
  LOBBY_SPEND_MAX, tierAt, projectCost, projectOdds, projectProblem, PROJECTS, type ProjectKind,
} from '../../sim/rail/lobbyist';
import type { Network } from '../../sim/rail/network';
import { CONGRESS } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

/** A picture for each errand. */
export const PROJECT_ICON: Record<ProjectKind, IconName> = {
  passCharter: 'charter', blockCharter: 'veto', buyJudges: 'law', stallGranger: 'shelve', repealGranger: 'halt', dropWarrant: 'unlock',
  aidBonds: 'bonds', aidAct: 'bank', rightOfWay: 'route', taxRelief: 'pay', smearRival: 'newspaper', buyVotes: 'bribe',
};

export const legislatureAnchor = (state: string) => `legis-${state.toLowerCase().replace(/\s+/g, '-')}`;

/** A special project as first chosen: a body, a project, and what it acts on. */
export interface ProjectForm {
  body: string;
  kind: ProjectKind;
  project?: string;
  bill?: BillId;
  side?: 1 | -1;
}

/** Members' letters asking favours, and who owes you. */
export function Favours({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const asks = game.favours?.asks ?? [];
  const owed = [...new Set((game.favours?.ious ?? []).map((i) => i.body))];
  if (!asks.length && !owed.length) return <p className="quiet small">No member has asked, and none owes you.</p>;
  return (
    <div className="favours">
      <ul className="plain">
        {asks.map((a) => {
          const spec = FAVOURS[a.kind];
          const cost = favourCost(game, a.body, a.kind);
          const why = grantProblem(game, a.id);
          return (
            <li key={a.id} className="favour">
              <span className="body">{a.body}</span>
              <span className="what" data-tip={`${a.member}. ${spec.blurb} Answer within ${a.months} mo.`}><strong>{spec.label}</strong> <span className="quiet small">{a.member}</span></span>
              <span className="favour-actions">
                <button className="bill-move" disabled={!!why} data-tip={why ?? `${cost ? formatDollars(cost) : 'Free'}${spec.road ? ' from your road' : ''}${spec.notoriety ? `, notoriety +${spec.notoriety}` : ''}${spec.exposure ? ', and it may come out' : ''}`} onClick={() => act({ type: 'favour', id: a.id, grant: true })}>Grant</button>
                <button className="bill-move" data-tip="The house cools a little" onClick={() => act({ type: 'favour', id: a.id, grant: false })}>Refuse</button>
              </span>
            </li>
          );
        })}
      </ul>
      {owed.length > 0 && <p className="small owed" data-tip="Members who owe you a favor, forgotten after three years, and half go home at each election">Owed by {owed.map((b) => `${b} ${iousIn(game, b)}`).join(', ')}</p>}
    </div>
  );
}

/** Your lobbyist: who, his budget, where he works, and the errands you pay him for. */
/** Hire, change or let go your lobbyist: one line once he is hired, the table of men otherwise. */
export function LobbyistHire({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const l = hired(game);
  // Once a man is hired, show only him until you ask to see the others.
  const [choosing, setChoosing] = useState(false);
  return (
    <>
      {!l && <p className="quiet small">Hire a man to work {inNation(game.scenarioId, 'the capitols', 'Westminster', 'the ministries', 'the prefectures')} for you.</p>}
      {l && !choosing ? (
        <p className="lobby-hired small"><NpcPortrait portrait={agentRosterPortrait(game,'lobby',l.id)} illustration={lobbyistPainting(l.id,l.name)} size={34} /> <strong>{l.name}</strong>, {formatDollars(lobbyCost(game))} a month <span className="quiet">({formatDollars(priced(game, l.salary))} salary, {formatDollars(budgetMonthly(game))} to spend)</span>
          {' '}· <button className="link small" onClick={() => setChoosing(true)}>Change</button> · <button className="link small" onClick={() => act({ type: 'hireLobbyist', id: null })}>Let him go</button></p>
      ) : (
        <table className="accounts lobbyist-table" role="radiogroup" aria-label="Hire a lobbyist">
          <thead><tr>
            <th>Lobbyist</th><th className="num">A month</th>
            <th data-tip={`How far his money goes in the ${inNation(game.scenarioId, 'state houses', 'committees', 'governments', 'prefectures')}`}>{inNation(game.scenarioId, 'States', 'Cttees', 'States', 'Pref.')}</th>
            <th data-tip={`How far his money goes in ${CONGRESS}`}>{inNation(game.scenarioId, 'Cong.', 'Parl.', game.germany?.stage ? 'Reich' : 'Union', game.japan?.diet ? 'Diet' : 'Cab.')}</th>
            <th data-tip="Odds on special projects">Fixer</th>
            <th data-tip="How seldom he is caught">Discr.</th>
          </tr></thead>
          <tbody>
            {LOBBYIST_ORDER.map((id) => {
              const x = LOBBYISTS[id];
              const on = game.lobbyHire === id;
              const tip = `${x.name}, ${x.title}. ${x.blurb} ${x.agents} agents${x.network.length ? `, strongest in ${x.network.join(', ')}` : ''}.`;
              return (
                <tr key={id} className={on ? 'active' : ''}>
                  <td><button role="radio" aria-checked={on} className="link lobby-pick" data-tip={tip} onClick={() => { if (!on) act({ type: 'hireLobbyist', id }); setChoosing(false); }}><NpcPortrait portrait={agentRosterPortrait(game,'lobby',id)} illustration={lobbyistPainting(id,x.name)} size={28} />{x.name}</button></td>
                  <td className="num">{formatDollars(priced(game, x.salary))}</td>
                  <td className="dots">{stars(x.reach)}</td>
                  <td className="dots">{stars(x.congress)}</td>
                  <td className="dots">{stars(x.fixer)}</td>
                  <td className="dots">{stars(1.8 - x.exposure + 0.2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {l && choosing && <p className="small"><button className="link small" onClick={() => setChoosing(false)}>Keep {l.name}</button></p>}
    </>
  );
}

/** How much the lobbyist has to spend each month, set from the Agents drawer. */
export function LobbySpending({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const l = hired(game);
  const saved = budgetMonthly(game);
  const [amount, setAmount] = useState(saved);
  useEffect(() => setAmount(saved), [saved]);
  if (!l) return null;
  const spec = budgetAt(amount, game.priceDrift ?? 1);
  const talk = Math.round(spec.risk * l.exposure * 100);
  const tip = talk > 0 ? `${BUDGETS[tierAt(amount, game.priceDrift ?? 1)].label}. About ${talk} months in 100 someone talks. Paid on top of his salary, while special projects are paid separately.`
    : `${BUDGETS[tierAt(amount, game.priceDrift ?? 1)].label}. Dinners and cigars, nothing anyone could object to. Paid on top of his salary.`;
  const commit = () => { if (amount !== saved) act({ type: 'lobbySpend', amount }); };
  return (
    <div className="lobby-spending" data-tip={tip}>
      <h3>Monthly Spending <span className={`lobby-spend-amt${talk > 0 ? ' down' : ''}`}>{amount ? `${formatDollars(amount)}/mo` : coin(0)} · {BUDGETS[tierAt(amount, game.priceDrift ?? 1)].label}</span></h3>
      <input type="range" min={0} max={priced(game, LOBBY_SPEND_MAX)} step={250} value={amount} aria-label="Lobbyist's monthly spending"
        aria-valuetext={`${formatDollars(amount)} a month, ${BUDGETS[tierAt(amount, game.priceDrift ?? 1)].label}`}
        onChange={(e) => setAmount(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
    </div>
  );
}

/**
 * One special project, set up and paid for where it was chosen: on the map's
 * state menu, a bill's tile, or a state's page. The state and the errand are
 * fixed; a charter or a bill and the side are picked here.
 */
export function ProjectOrder({ network, game, act, start, onDone }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; start: ProjectForm; onDone?: () => void;
}) {
  const [form, setForm] = useState<ProjectForm>(start);
  const body = form.body;
  const kind = form.kind;
  const spec = PROJECTS[kind];
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const charters = game.projects.filter((p) => p.stage === 'charter' && (p.states ?? []).includes(body) && (spec.needs === 'ownCharter' ? (p.owner ?? PLAYER) === PLAYER : (p.owner ?? PLAYER) !== PLAYER));
  const project = spec.needs === 'ownCharter' || spec.needs === 'rivalCharter' ? (charters.some((p) => p.id === form.project) ? form.project : charters[0]?.id) : undefined;
  const federal = body === CONGRESS;
  const bills = federal ? game.federal?.bills ?? [] : [];
  const stateBill = federal ? undefined : billBefore(game, body);
  const bill = spec.needs === 'bill' && federal ? (bills.some((b) => b.id === form.bill) ? form.bill : bills[0]?.id) : undefined;
  const side = form.side ?? (bill ? (BILLS[bill].good ? 1 : -1) : stateBill ? wantOf(stateBill) : 1);
  const order = { kind, state: body, ...(project ? { project } : {}), ...(bill ? { bill, side } : {}), ...(spec.needs === 'bill' && stateBill ? { side } : {}) };
  const problem = projectProblem(game, order);
  const set = (f: Partial<ProjectForm>) => setForm({ ...form, ...f });
  const underWay = (game.lobbyOrders ?? []).filter((o) => o.state === body && o.kind === kind);
  return (
    <div className="project-order">
      {(spec.needs === 'ownCharter' || spec.needs === 'rivalCharter') && (
        charters.length ? (
          <select aria-label="Charter" value={project} onChange={(e) => set({ project: e.target.value })}>
            {charters.map((p) => <option key={p.id} value={p.id}>{network.railroads.get(p.railroad)?.short}: {name(p.from)} to {name(p.to)}</option>)}
          </select>
        ) : <p className="quiet small">No {spec.needs === 'ownCharter' ? 'charter of yours' : 'rival charter'} is before {body}.</p>
      )}
      {spec.needs === 'bill' && (
        bills.length || stateBill ? (
          <div className="lobby-order">
            {stateBill ? <strong className="small">{billTitle(stateBill)}</strong> : (
              <select aria-label="Bill" value={bill} onChange={(e) => set({ bill: e.target.value as BillId, side: undefined })}>
                {bills.map((b) => <option key={b.id} value={b.id}>{BILLS[b.id].title}</option>)}
              </select>
            )}
            <div className="segmented" role="radiogroup" aria-label="Which way">
              <button role="radio" aria-checked={side === 1} className={side === 1 ? 'active' : ''} onClick={() => set({ side: 1 })}>For it</button>
              <button role="radio" aria-checked={side === -1} className={side === -1 ? 'active' : ''} onClick={() => set({ side: -1 })}>Against it</button>
            </div>
          </div>
        ) : <p className="quiet small">No railroad bill is before {body}.</p>
      )}
      <div className="lobby-order">
        <button className="primary small" disabled={!!problem}
          data-tip={problem ?? `${tipOdds(projectOdds(game, order))} ${oddsBand(projectOdds(game, order)).word}, done next month. If it is revealed, notoriety +${spec.notoriety} and maybe a warrant.`}
          onClick={() => { act({ type: 'lobbyOrder', ...order }); onDone?.(); }}>
          <Icon name={PROJECT_ICON[kind]} size={14} /> {spec.label} ({formatDollars(projectCost(game, order))})
        </button>
        {problem ? <span className="quiet small">{problem}</span> : <OddsMarks odds={projectOdds(game, order)} />}
      </div>
      {underWay.length > 0 && <p className="quiet small">Under way, {underWay.length}.</p>}
    </div>
  );
}

/**
 * Special projects as a list of rows, each with its price and odds; click one
 * and its order opens under it. `start` fills in a charter or a bill.
 */
export function ProjectList({ network, game, act, body, kinds, start }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; body: string; kinds: ProjectKind[]; start?: Partial<ProjectForm>;
}) {
  const [picked, setPicked] = useState<ProjectKind | null>(null);
  return (
    <ul className="plain legis-menu-projects">
      {kinds.map((k) => {
        const order = { kind: k, state: body, ...(start?.project ? { project: start.project } : {}), ...(start?.bill ? { bill: start.bill, side: start.side ?? 1 } : {}) };
        const why = projectProblem(game, order);
        const odds = !why ? projectOdds(game, order) : null;
        return (
          <li key={k}>
            <button className={`${why ? 'unavailable' : ''}${picked === k ? ' active' : ''}`} aria-expanded={picked === k} data-tip={`${PROJECTS[k].blurb}${why ? ` ${why}` : ''}`} onClick={() => setPicked(picked === k ? null : k)}>
              <Icon name={PROJECT_ICON[k]} size={15} />
              <span className="name">{PROJECTS[k].label}</span>
              <span className="num">{formatDollars(projectCost(game, order))}</span>
              <span className="quiet small odds">{odds !== null ? <OddsMarks odds={odds} /> : null}</span>
            </button>
            {picked === k && <ProjectOrder key={`${body}:${k}`} network={network} game={game} act={act} start={{ ...start, body, kind: k }} onDone={() => setPicked(null)} />}
          </li>
        );
      })}
    </ul>
  );
}

/** The legislatures map and what his friends have done: the lobbyist's work, under the agents. */
export function LobbyPanel({ network, game, act, onSelect }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
}) {
  return (
    <section className="panel lobbyist">
      <LegislaturesSection network={network} game={game} act={act} onSelect={onSelect} />
      <Results game={game} />
    </section>
  );
}

function stars(x: number): string {
  const n = Math.max(1, Math.min(5, Math.round((x - 0.3) * 3)));
  return '●'.repeat(n) + '○'.repeat(5 - n);
}

/** What his friends have brought off, a line a state. */
function Results({ game }: { game: RailGameState }) {
  const rows = bodies().filter((b) => b !== CONGRESS).map((b) => ({ b, done: GAIN_ORDER.filter((k) => GAINS[k].needs > 0).map((k) => ({ k, now: gainNow(game, b, k) })).filter((x) => x.now) })).filter((r) => r.done.length);
  if (!rows.length) return null;
  return (
    <div className="lobby-results">
      <h4>What His Friends Have Done</h4>
      <ul className="plain small">
        {rows.map((r) => (
          <li key={r.b}><strong>{r.b}</strong> {r.done.map((d) => <span key={d.k} title={GAINS[d.k].effect}>{GAINS[d.k].label.toLowerCase()} ({d.now})</span>).reduce<ReactNode[]>((a, x, i) => (i ? [...a, ', ', x] : [x]), [])}</li>
        ))}
      </ul>
    </div>
  );
}
