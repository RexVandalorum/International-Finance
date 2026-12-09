import { cur } from '../../sim/rail/money';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isMania } from '../../sim/rail/era';
import { Help, Icon, type IconName } from './Icons';
import { PLAYER } from '../../sim/rail/control';
import { BILLS, federalProblem, type BillId } from '../../sim/rail/federal';
import { BillCard, StateBillCard } from './LegislaturesPanel';
import { billBefore, billTitle, wantOf } from '../../sim/rail/stateBills';
import { FAVOURS, favourCost, grantProblem, iousIn } from '../../sim/rail/favours';
import { GAIN_ORDER, gainNow, GAINS, influence } from '../../sim/rail/lobbying';
import {
  budgetAt, budgetMonthly, BUDGETS, bodies, debates, hired, isTarget, LOBBYIST_ORDER, LOBBYISTS, lobbyCost, lobbyistName, lobbySpend, PRESET_ORDER,
  LOBBY_SPEND_MAX, tierAt, PRESETS, presetBodies, PROJECT_GROUP_ORDER, PROJECT_GROUPS, projectCost, projectOdds, projectProblem, PROJECTS, projectsFor, type Debate, type ProjectKind,
} from '../../sim/rail/lobbyist';
import type { Network } from '../../sim/rail/network';
import { CONGRESS } from '../../sim/rail/politics';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';

/** A picture for each errand. */
const PROJECT_ICON: Record<ProjectKind, IconName> = {
  passCharter: 'charter', blockCharter: 'veto', buyJudges: 'law', stallGranger: 'shelve', repealGranger: 'halt', dropWarrant: 'unlock',
  aidBonds: 'bonds', aidAct: 'bank', rightOfWay: 'route', taxRelief: 'pay', smearRival: 'newspaper', buyVotes: 'bribe',
};

export const legislatureAnchor = (state: string) => `legis-${state.toLowerCase().replace(/\s+/g, '-')}`;

/** Scroll the drawer to a state's legislature, and flash it. */
export function showLegislature(state: string): void {
  const el = document.getElementById(legislatureAnchor(state));
  if (!el) return;
  const fold = el.closest('details');
  if (fold) fold.open = true;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

/** What the special-projects form is set to: a body, a project, and what it acts on. */
export interface ProjectForm {
  body: string;
  kind: ProjectKind;
  project?: string;
  bill?: BillId;
  side?: 1 | -1;
  /** Bumped to scroll the form into view. */
  focus?: number;
}

export const NO_FORM: ProjectForm = { body: '', kind: 'buyJudges' };

/**
 * The charters and laws before the legislatures and Congress. A charter or a
 * rate bill opens its special project; a bill opens its card, with your moves
 * on it and a link to have the lobbyist buy votes.
 */
export function DebatesPanel({ game, act, onOpen }: { game: RailGameState; act: (a: RailAction) => void; onOpen: (f: ProjectForm) => void }) {
  const list = debates(game);
  const [open, setOpen] = useState<string | null>(null);
  const project = (d: Debate) => onOpen({ body: d.body, kind: d.project, ...(d.projectId ? { project: d.projectId } : {}), ...(d.bill ? { bill: d.bill } : {}), ...(d.side ? { side: d.side } : {}), focus: Date.now() });
  const buy = (d: Debate) => (
    <button className="bill-move" data-tip="Have your lobbyist buy members on it (special project)" onClick={() => project(d)}><Icon name="lobby" size={14} /> Buy votes</button>
  );
  return (
    <section className="panel debates" aria-labelledby="debates-title">
      <h2 id="debates-title">{isMania(game.scenarioId) ? 'Before Parliament' : 'Before the Legislatures'}<Help topic="debates" /></h2>
      {list.length === 0 && <p className="quiet small">Nothing that matters to you is up for debate.</p>}
      <ul className="plain">
        {list.map((d, i) => {
          const id = `${d.body}:${d.kind}:${d.bill ?? d.projectId ?? ''}`;
          const isOpen = d.kind === 'bill' && !d.waiting && open === id;
          return (
            <li key={i}>
              <button className={`debate${d.waiting ? ' waiting' : ''}`} aria-expanded={d.kind === 'bill' && !d.waiting ? isOpen : undefined} disabled={d.waiting} onClick={() => (d.kind === 'bill' ? setOpen(isOpen ? null : id) : project(d))}>
                <span className="body">{d.body}</span>
                <span className="what"><strong>{d.title}</strong> <span className="quiet small">{d.detail}</span></span>
                <span className={`tag ${d.kind}${d.mine ? ' mine' : ''}`}>{d.kind === 'charter' ? (d.mine ? 'your charter' : 'rival charter') : d.kind === 'granger' ? 'rate law' : d.waiting ? 'waiting' : 'bill'}</span>
              </button>
              {isOpen && (
                <ul className="plain bills federal debate-bill">
                  {d.body === CONGRESS && d.bill ? (() => {
                    const b = game.federal?.bills.find((x) => x.id === d.bill);
                    const spec = BILLS[d.bill];
                    return b ? <BillCard game={game} body={CONGRESS} title={spec.title} blurb={spec.blurb} ifPassed={spec.ifPassed} lobby={spec.lobby} track={b} want={spec.good ? 1 : -1}
                      problem={(m) => federalProblem(game, b.id, m)} onMove={(m, side) => act({ type: 'federal', bill: b.id, move: m, side })} extra={buy(d)} /> : null;
                  })() : <StateBillCard game={game} act={act} body={d.body} extra={buy(d)} />}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <Favours game={game} act={act} />
    </section>
  );
}

/** Members' letters asking favours, and who owes you. */
function Favours({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const asks = game.favours?.asks ?? [];
  const owed = [...new Set((game.favours?.ious ?? []).map((i) => i.body))];
  if (!asks.length && !owed.length) return null;
  return (
    <div className="favours">
      <h3 data-tip="Grant a favour and the member owes you: call it in on a bill with Call in. Refusing cools the house a little.">Favours</h3>
      <ul className="plain">
        {asks.map((a) => {
          const spec = FAVOURS[a.kind];
          const cost = favourCost(a.body, a.kind);
          const why = grantProblem(game, a.id);
          return (
            <li key={a.id} className="favour">
              <span className="body">{a.body}</span>
              <span className="what" data-tip={`${a.member}: ${spec.blurb} Answer within ${a.months} mo.`}><strong>{spec.label}</strong> <span className="quiet small">{a.member}</span></span>
              <span className="favour-actions">
                <button className="bill-move" disabled={!!why} data-tip={why ?? `${cost ? formatDollars(cost) : 'Free'}${spec.road ? ' from your road' : ''}${spec.notoriety ? `, notoriety +${spec.notoriety}` : ''}${spec.exposure ? '; it may come out' : ''}`} onClick={() => act({ type: 'favour', id: a.id, grant: true })}>Grant</button>
                <button className="bill-move" data-tip="The house cools a little" onClick={() => act({ type: 'favour', id: a.id, grant: false })}>Refuse</button>
              </span>
            </li>
          );
        })}
      </ul>
      {owed.length > 0 && <p className="small owed" data-tip="Members who owe you a favour; forgotten after three years, and half go home at each election">Owed: {owed.map((b) => `${b} ${iousIn(game, b)}`).join(', ')}</p>}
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
      {!l && <p className="quiet small">Hire a man to work {isMania(game.scenarioId) ? 'Westminster' : 'the capitols'} for you.</p>}
      {l && !choosing ? (
        <p className="lobby-hired small"><strong>{l.name}</strong>, {formatDollars(lobbyCost(game))} a month <span className="quiet">({formatDollars(l.salary)} salary, {formatDollars(budgetMonthly(game))} to spend)</span>
          {' '}· <button className="link small" onClick={() => setChoosing(true)}>Change</button> · <button className="link small" onClick={() => act({ type: 'hireLobbyist', id: null })}>Let him go</button></p>
      ) : (
        <table className="accounts lobbyist-table" role="radiogroup" aria-label="Hire a lobbyist">
          <thead><tr>
            <th>Lobbyist</th><th className="num">A month</th>
            <th data-tip="How far his money goes in the state houses">{isMania(game.scenarioId) ? 'Cttees' : 'States'}</th>
            <th data-tip={`How far his money goes in ${CONGRESS}`}>{isMania(game.scenarioId) ? 'Parl.' : 'Cong.'}</th>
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
                  <td><button role="radio" aria-checked={on} className="link lobby-pick" data-tip={tip} onClick={() => { if (!on) act({ type: 'hireLobbyist', id }); setChoosing(false); }}>{x.name}</button></td>
                  <td className="num">{formatDollars(x.salary)}</td>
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
  const spec = budgetAt(amount);
  const talk = Math.round(spec.risk * l.exposure * 100);
  const tip = talk > 0 ? `${BUDGETS[tierAt(amount)].label}. About ${talk} months in 100 someone talks. Paid on top of his salary; special projects are paid separately.`
    : `${BUDGETS[tierAt(amount)].label}. Dinners and cigars: nothing anyone could object to. Paid on top of his salary.`;
  const commit = () => { if (amount !== saved) act({ type: 'lobbySpend', amount }); };
  return (
    <div className="lobby-spending" data-tip={tip}>
      <h3>Monthly Spending <span className={`lobby-spend-amt${talk > 0 ? ' down' : ''}`}>{amount ? `${formatDollars(amount)}/mo` : `${cur()}0`} · {BUDGETS[tierAt(amount)].label}</span></h3>
      <input type="range" min={0} max={LOBBY_SPEND_MAX} step={250} value={amount} aria-label="Lobbyist's monthly spending"
        aria-valuetext={`${formatDollars(amount)} a month, ${BUDGETS[tierAt(amount)].label}`}
        onChange={(e) => setAmount(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit} />
    </div>
  );
}

export function LobbyPanel({ network, game, act, form, setForm, onPickMap, picking }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void;
  form: ProjectForm; setForm: (f: ProjectForm) => void; onPickMap: () => void; picking: boolean;
}) {
  const l = hired(game);
  const presets = game.lobbyPresets ?? [];
  const who = lobbyistName(game);
  const name = (id: string) => network.cities.get(id)?.name ?? id;

  const projectsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (form.focus) projectsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [form.focus]);

  const body = form.body || bodies()[0]!;
  const kinds = projectsFor(body);
  const kind = kinds.includes(form.kind) ? form.kind : kinds[0]!;
  const spec = PROJECTS[kind];
  const charters = game.projects.filter((p) => p.stage === 'charter' && (p.states ?? []).includes(body) && (spec.needs === 'ownCharter' ? (p.owner ?? PLAYER) === PLAYER : (p.owner ?? PLAYER) !== PLAYER));
  const project = spec.needs === 'ownCharter' || spec.needs === 'rivalCharter' ? (charters.some((p) => p.id === form.project) ? form.project : charters[0]?.id) : undefined;
  const federal = body === CONGRESS;
  const bills = federal ? game.federal?.bills ?? [] : [];
  const stateBill = federal ? undefined : billBefore(game, body);
  const bill = spec.needs === 'bill' && federal ? (bills.some((b) => b.id === form.bill) ? form.bill : bills[0]?.id) : undefined;
  const side = form.side ?? (bill ? (BILLS[bill].good ? 1 : -1) : stateBill ? wantOf(stateBill) : 1);
  const order = { kind, state: body, ...(project ? { project } : {}), ...(bill ? { bill, side } : {}), ...(spec.needs === 'bill' && stateBill ? { side } : {}) };
  const problem = projectProblem(game, order);
  const set = (f: Partial<ProjectForm>) => setForm({ ...form, body, kind, ...f, focus: undefined });

  return (
    <section className="panel lobbyist">
      <h2>Lobbying<Help topic="lobbyist" /></h2>
      <h3 data-tip={`${who} will focus his actions on ${isMania(game.scenarioId) ? 'these committees and on Parliament' : 'these state and national governments'}`}>Where He Works</h3>
      <div className="tier-buttons presets" role="group" aria-label="Broad selections">
        {PRESET_ORDER.map((p) => {
          const on = presets.includes(p);
          return (
            <button key={p} aria-pressed={on} className={on ? 'active' : ''} title={`${PRESETS[p].blurb}: ${presetBodies(game, p).join(', ') || 'none just now'}`} onClick={() => act({ type: 'lobbyPreset', preset: p, on: !on })}>
              {PRESETS[p].label}
            </button>
          );
        })}
      </div>
      <div className="body-checks">
        {bodies().map((b) => {
          const on = isTarget(game, b);
          const spend = lobbySpend(game, b);
          const inf = influence(game, b);
          return (
            <label key={b} className={`check${on ? ' on' : ''}`} title={on && spend ? `${formatDollars(spend)} a month` : undefined}>
              <input type="checkbox" checked={on} onChange={(e) => act({ type: 'lobbyTarget', body: b, on: e.target.checked })} />
              <span>{b}</span>
              {inf > 0.02 && <span className="friends" aria-label={`Friends: ${Math.round(inf * 50)}%`}><span style={{ width: `${Math.min(100, inf * 50)}%` }} /></span>}
            </label>
          );
        })}
      </div>
      <Results game={game} />

      <div ref={projectsRef} className="special-projects">
        <h3 data-tip={`Paid for now and done next month, on top of his budget. ${l ? `${l.name}'s odds depend on his skill, his budget and his friends there.` : 'Hire a lobbyist first.'}`}>Special Projects</h3>
        <div className="lobby-order">
          <select aria-label="Where" value={body} onChange={(e) => set({ body: e.target.value, project: undefined })}>
            {bodies().map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <button className={`secondary small${picking ? ' active' : ''}`} onClick={onPickMap}>{picking ? 'Click a city on the map…' : 'Pick on the map'}</button>
        </div>
        <div className="project-groups" role="radiogroup" aria-label="Project">
          {PROJECT_GROUP_ORDER.map((g) => {
            const inGroup = kinds.filter((k) => PROJECTS[k].group === g);
            if (!inGroup.length) return null;
            return (
              <div key={g} className="project-group">
                <h4 className="label">{PROJECT_GROUPS[g]}</h4>
                <div className="project-kinds">
                  {inGroup.map((k) => {
                    const p = projectProblem(game, { kind: k, state: body, ...(k === kind ? order : {}) });
                    const tip = `${PROJECTS[k].label}: ${formatDollars(projectCost({ kind: k, state: body }))}, notoriety +${PROJECTS[k].notoriety}. ${PROJECTS[k].blurb}${p ? ` ${p}` : ''}`;
                    return (
                      <button key={k} role="radio" aria-checked={k === kind} data-tip={tip} className={`${k === kind ? 'active' : ''}${p && k !== kind ? ' unavailable' : ''}`} onClick={() => set({ kind: k, project: undefined })}>
                        <Icon name={PROJECT_ICON[k]} size={18} /><span>{PROJECTS[k].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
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
          <button className="primary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'lobbyOrder', ...order })}>
            Do it ({formatDollars(projectCost(order))})
          </button>
          <span className="quiet small">{problem ?? `${Math.round(projectOdds(game, order) * 100)} in 100 it comes off. If it is revealed, notoriety +${spec.notoriety} and maybe a warrant.`}</span>
        </div>
        {(game.lobbyOrders?.length ?? 0) > 0 && (
          <ul className="plain small under-way">
            {game.lobbyOrders!.map((o, i) => <li key={i}>Under way: {PROJECTS[o.kind]?.label.toLowerCase()} in {o.state}{o.bill ? ` (${BILLS[o.bill].title.toLowerCase()})` : ''}.</li>)}
          </ul>
        )}
      </div>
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
          <li key={r.b}><strong>{r.b}:</strong> {r.done.map((d) => <span key={d.k} title={GAINS[d.k].effect}>{GAINS[d.k].label.toLowerCase()} ({d.now})</span>).reduce<ReactNode[]>((a, x, i) => (i ? [...a, '; ', x] : [x]), [])}</li>
        ))}
      </ul>
    </div>
  );
}
