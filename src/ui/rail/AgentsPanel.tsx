import { agentRosterPortrait } from '../../sim/rail/npcPortraits';
import type { PaintedPortrait } from '../../sim/rail/portraitDesign';
import { NpcPortrait } from '../paint/NpcPortrait';
import { lobbyistPainting } from '../paint/politicianPaintings';
import { priced } from '../../sim/rail/prices';
import { useState, type ReactNode } from 'react';
import { BankerLetters } from './BankerLetters';
import { agentName, agentProblem, agentSalary, agentSpec, agentsCost, ATTORNEY_ORDER, ATTORNEYS, DETECTIVE_ORDER, DETECTIVES, MANAGER_ORDER, MANAGERS, PRESS_MEN, PRESS_ORDER, WIRE_ORDER, WIRES, type AgentKind, type AgentSpec } from '../../sim/rail/agents';
import { jobCost, jobOf, jobProblem, JOBS, jobsFor, type JobId, type Post } from '../../sim/rail/agentJobs';
import { tipsFor } from '../../sim/rail/newsEdge';
import { GUARD_TIER_IDS, GUARD_TIERS, guardName, guardsMonthly, guardTier, shotChance } from '../../sim/rail/legal';
import { hired as lobbyistHired, lobbyCost, PROJECTS } from '../../sim/rail/lobbyist';
import { BILLS } from '../../sim/rail/federal';
import { BOOM_MONTHS, STORIES, STORY_IDS, storyCost, storyProblem, type Story } from '../../sim/rail/press';
import { worldOf, type NewsFrom, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { baronActive } from '../../sim/rail/rivals';
import { formatDollars } from '../format';
import { counselFactor } from '../../sim/rail/executives';
import { BrokerDesk } from './BrokerPanel';
import { BROKERS } from '../../sim/rail/broker';
import { AdvanceDesk } from './FinanceHousesPanel';
import { GuaranteeDesk } from './RegulationPanel';
import { loanLimit, loanRate, personalLoan } from '../../sim/rail/loans';
import { Help, Icon, type IconName } from './Icons';
import { LobbyistHire, LobbySpending } from './LobbyPanel';
import { LoanDesk } from './PersonalPanel';
import { AgentWordBox } from './AgentWord';
import type { HelpTopic } from './help';
import { mattersOf } from '../../sim/rail/manager';
import { ManagerMatters } from './ManagerMatters';
import type { DeskTarget } from './deskModel';

// Everyone you keep on retainer, as a row of tiles: the lobbyist, the
// newspaper man, the private detective, the attorney, the news edge, the
// manager and the bodyguards, the broker and the banker. The row stays at the top; click a
// tile and that post opens underneath it, to choose the man and give him a
// job on top of his standing work.

export type TileId = Post | 'lobby' | 'broker' | 'banker';

/** The men you could hire for a post, as a radio list. */
function AgentChoice({ game, act, kind, ids, specs, title, effect }: {
  game: RailGameState; act: (a: RailAction) => void; kind: AgentKind;
  ids: string[]; specs: Record<string, AgentSpec>; title: string;
  effect: (id: string) => string;
}) {
  const on = game.agents?.[kind];
  return (
    <ul className="plain agent-list" role="radiogroup" aria-label={title}>
      {ids.map((id) => {
        const a = specs[id]!;
        const hired = on === id;
        const problem = hired ? null : agentProblem(game, kind, id);
        const locked = !!a.needs && !!problem && /trait/.test(problem);
        return (
          <li key={id} className={`agent-row${hired ? ' active' : ''}${locked ? ' locked' : ''}`}>
            <button type="button" role="radio" aria-checked={hired} className="agent-pick" disabled={!hired && !!problem}
              data-tip={`${a.blurb} ${locked ? problem : effect(id)}${hired ? ' Click again to let him go.' : problem && !locked ? ` ${problem}` : ''}`}
              onClick={() => act({ type: 'hireAgent', kind, id: hired ? null : id })}>
              {locked ? <Icon name="lock" size={14} /> : <span className={`agent-dot${hired ? ' on' : ''}`} aria-hidden="true" />}
              <span className="agent-name npc-agent-name"><NpcPortrait portrait={agentRosterPortrait(game,kind,id)} size={34} representative />{agentName(game, a)}</span>
              <span className="num">{formatDollars(agentSalary(game, a))}<span className="quiet small">/mo</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One post's tile in the row along the top. Clicking it shows the post underneath the row. */
function Tile({ id, open, setOpen, icon, title, who, cost, busy, flag, word, portrait, illustration }: {
  id: TileId; open: TileId | null; setOpen: (t: TileId | null) => void; icon: IconName; title: string;
  who: string | null; cost: number; busy?: { label: string; months: number } | null; flag?: string | null; word?: NewsFrom | null; portrait?: PaintedPortrait; illustration?: string;
}) {
  const isOpen = open === id;
  return (
    <section className={`agent-tile agent-${id}${isOpen ? ' open' : ''}${who ? ' filled' : ''}`}>
      <button type="button" className="agent-tile-head" aria-expanded={isOpen} aria-controls="agent-detail" onClick={() => setOpen(isOpen ? null : id)}
        data-tip={isOpen ? undefined : who ? `${title}, ${who}${cost ? `, ${formatDollars(cost)} a month` : ''}` : `${title} post vacant. Click to hire.`}>
        {portrait || illustration ? <NpcPortrait portrait={portrait} illustration={illustration} size={30} representative={!illustration} /> : <Icon name={icon} size={16} />}
        <span className="agent-tile-title">{title}</span>
        <span className="agent-tile-who small">{who ?? <span className="quiet">Vacant</span>}</span>
        <span className="agent-tile-foot small">
          {cost > 0 && <span className="num">{formatDollars(cost)}/mo</span>}
          {busy && <span className="agent-busy" data-tip={`${busy.label}, ${busy.months} month${busy.months === 1 ? '' : 's'} left`}>{busy.months}mo</span>}
          {flag && <span className="agent-flag" data-tip={flag}>!</span>}
        </span>
      </button>
      {word && <AgentWordBox from={word} />}
    </section>
  );
}

/** The jobs a post can be given, with a rival to name where one is wanted. */
function Jobs({ game, act, post }: { game: RailGameState; act: (a: RailAction) => void; post: Post }) {
  const barons = worldOf(game).scenario.barons.filter((b) => b.id !== game.playingAs && !b.firm && baronActive(game, b));
  const [baron, setBaron] = useState('');
  const theBaron = barons.some((b) => b.id === baron) ? baron : barons[0]?.id ?? '';
  const on = jobOf(game, post);
  const ids = jobsFor(post);
  if (!ids.length) return null;
  return (
    <div className="agent-jobs">
      <h3 data-tip="Paid for now, on top of his wages. One job at a time.">Jobs</h3>
      <ul className="plain">
        {ids.map((j: JobId) => {
          const spec = JOBS[j];
          const target = spec.target === 'baron' ? theBaron : undefined;
          const why = jobProblem(game, j, target);
          if (on?.job === j) return (
            <li key={j} className="agent-job running">
              <span className="agent-job-label" data-tip={spec.blurb} tabIndex={0}><Icon name={spec.icon} size={14} /> {spec.label}</span>
              {on.target ? <span className="small">{worldOf(game).scenario.barons.find((b) => b.id === on.target)?.name}</span> : <span />}
              <span className="agent-busy">{on.months} mo left</span>
            </li>
          );
          return (
            <li key={j} className="agent-job">
              <span className="agent-job-label" data-tip={spec.blurb} tabIndex={0}><Icon name={spec.icon} size={14} /> {spec.label}</span>
              {spec.target === 'baron' && barons.length > 0 && (
                <select aria-label="Which rival" value={theBaron} onChange={(e) => setBaron(e.target.value)}>
                  {barons.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              )}
              <button type="button" className="secondary small" disabled={!!why} data-tip={why ?? `${spec.blurb}${spec.months ? ` ${spec.months} months.` : ''}`}
                onClick={() => act({ type: 'agentJob', job: j, ...(target ? { target } : {}) })}>
                {formatDollars(jobCost(game, j))}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The newspaper man's jobs are the stories he writes for money. */
function Stories({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const { network, scenario } = worldOf(game);
  const barons = scenario.barons.filter((b) => b.id !== game.playingAs && !b.firm && baronActive(game, b));
  const roads = [...network.railroads.values()].filter((r) => game.companies[r.id] && game.companies[r.id]!.receivership === 0).sort((a, b) => a.short.localeCompare(b.short));
  const [pick, setPick] = useState<Partial<Record<Story, string>>>({});
  const targetOf = (s: Story) => {
    const t = STORIES[s].target;
    const list = t === 'baron' ? barons.map((b) => b.id) : t === 'road' ? roads.map((r) => r.id) : [];
    return t === 'none' ? undefined : list.includes(pick[s] ?? '') ? pick[s] : list[0];
  };
  const ran = game.press?.last?.year === game.year && game.press?.last?.month === game.month;
  const runningList = [
    ...(game.press?.booms ?? []).map((b) => `Boom on the ${network.railroads.get(b.railroad)?.short ?? b.railroad}, ${b.months} of ${BOOM_MONTHS} months left`),
    ...Object.entries(game.press?.smears ?? {}).map(([id, m]) => `Campaign against ${scenario.barons.find((b) => b.id === id)?.name ?? id}, ${m} month${m === 1 ? '' : 's'} left`),
  ];
  const running = runningList.length;
  return (
    <div className="agent-jobs">
      <h3 data-tip="One story a month, paid for when he runs it.">Stories<Help topic="press" /></h3>
      {(ran || running > 0) && <p className="quiet small">{ran ? 'This month\'s story is run.' : ''}{ran && running ? ' ' : ''}{running ? <span tabIndex={0} data-tip={runningList.join('. ') + '.'}>{running} running.</span> : ''}</p>}
      <ul className="plain">
        {STORY_IDS.map((s) => {
          const def = STORIES[s];
          const target = targetOf(s);
          const why = storyProblem(game, s, target);
          return (
            <li key={s} className="agent-job">
              <span className="agent-job-label" data-tip={def.blurb} tabIndex={0}><Icon name="newspaper" size={14} /> {def.label}</span>
              {def.target !== 'none' && (
                <select aria-label={def.target === 'baron' ? 'Which rival' : 'Which road'} value={target ?? ''} onChange={(e) => setPick({ ...pick, [s]: e.target.value })}>
                  {def.target === 'baron'
                    ? barons.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)
                    : roads.map((r) => <option key={r.id} value={r.id}>{r.short}</option>)}
                </select>
              )}
              <button type="button" className="secondary small" disabled={!!why} data-tip={why ?? def.blurb}
                onClick={() => act({ type: 'story', story: s, ...(target ? { target } : {}) })}>
                {formatDollars(storyCost(game, s))}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const pct = (x: number) => `${Math.round(Math.abs(1 - x) * 100)}%`;

/**
 * The row of agent tiles. `posts` shows only those posts (the Politics drawer
 * shows the lobbyist, newspaper man, attorney and bodyguards); `title` names the row.
 */
export function AgentsPanel({ game, act, onPolitics, onClaims, onTarget, posts, title = 'Your Agents' }: {
  game: RailGameState; act: (a: RailAction) => void; onPolitics?: () => void; onClaims?: () => void; onTarget?: (t: DeskTarget) => void; posts?: TileId[]; title?: string;
}) {
  const [open, setOpen] = useState<TileId | null>(null);
  const tier = guardTier(game);
  const lobby = lobbyistHired(game);
  const total = agentsCost(game) + (game.lobbyHire ? lobbyCost(game) : 0) + guardsMonthly(game);
  const risk = shotChance(game);
  const tips = game.agents?.wire ? tipsFor(game) : [];
  const busy = (post: Post) => {
    const j = jobOf(game, post);
    return j ? { label: JOBS[j.job].label, months: j.months } : null;
  };
  const man = (kind: AgentKind) => {
    const id = game.agents?.[kind];
    const a = id ? agentSpec(kind, id) : undefined;
    return a ? { who: agentName(game, a), cost: agentSalary(game, a), portrait: id ? agentRosterPortrait(game,kind,id) : undefined } : { who: null, cost: 0 };
  };
  const matters = mattersOf(game).length;
  const suits = (game.claims ?? []).filter((c) => c.suit).length;
  const waiting = (game.claims ?? []).length - suits;
  const lobbyOrders = game.lobbyOrders?.length ?? 0;
  const account = game.broker;
  const loan = personalLoan(game);
  const tiles: { tile: Omit<Parameters<typeof Tile>[0], 'open' | 'setOpen'>; heading?: string; body: () => ReactNode }[] = [
    {
      tile: { id: 'lobby', icon: 'lobby', title: 'Lobbyist', who: lobby?.name ?? null, cost: lobby ? lobbyCost(game) : 0, portrait: lobby ? agentRosterPortrait(game,'lobby',lobby.id) : undefined, illustration: lobby ? lobbyistPainting(lobby.id,lobby.name) : undefined,
        busy: lobbyOrders ? { label: `${lobbyOrders} special project${lobbyOrders === 1 ? '' : 's'} under way`, months: 1 } : null },
      body: () => (
        <>
          <LobbyistHire game={game} act={act} />
          <LobbySpending game={game} act={act} />
          {lobbyOrders > 0 && (
            <ul className="plain small under-way">
              {game.lobbyOrders!.map((o, i) => <li key={i}>Under way, {PROJECTS[o.kind]?.label.toLowerCase()} in {o.state}{o.bill ? ` (${BILLS[o.bill].title.toLowerCase()})` : ''}.</li>)}
            </ul>
          )}
          {onPolitics && (
            <div className="agent-jobs">
              <button type="button" className="secondary small" onClick={onPolitics} data-tip="Special projects are ordered from a state on the Politics map"><Icon name="lobby" size={14} /> Politics map</button>
            </div>
          )}
        </>
      ),
    },
    {
      tile: { id: 'press', icon: 'newspaper', title: 'Press', ...man('press') }, heading: 'Newspaper Man',
      body: () => (
        <>
          <AgentChoice game={game} act={act} kind="press" ids={PRESS_ORDER} specs={PRESS_MEN} title="Newspaper Man"
            effect={(id) => {
              const p = PRESS_MEN[id as keyof typeof PRESS_MEN];
              const traced = p.exposure === 1 ? 'traced at the usual odds' : `traced ${pct(p.exposure)} ${p.exposure > 1 ? 'more' : 'less'} often`;
              return `Runs your stories, ${traced}${p.cost < 1 ? `, at ${pct(p.cost)} off the price` : ''}.`;
            }} />
          {game.agents?.press && <Stories game={game} act={act} />}
        </>
      ),
    },
    {
      tile: { id: 'detective', icon: 'mask', title: 'Detective', ...man('detective'), busy: busy('detective') },
      body: () => (
        <>
          <AgentChoice game={game} act={act} kind="detective" ids={DETECTIVE_ORDER} specs={DETECTIVES} title="Private Detective"
            effect={(id) => {
              const d = DETECTIVES[id as keyof typeof DETECTIVES];
              return `On standing work, your schemes are revealed ${pct(d.legal)} less often, and you win suits ${Math.round(d.suits * 100)} in 100 more often.`;
            }} />
          <Jobs game={game} act={act} post="detective" />
        </>
      ),
    },
    {
      tile: { id: 'attorney', icon: 'law', title: 'Attorney', ...man('attorney'), busy: busy('attorney'),
        flag: waiting ? `${waiting} unpaid debt${waiting === 1 ? '' : 's'} to decide` : suits ? `${suits} suit${suits === 1 ? '' : 's'} before the courts` : null },
      body: () => (
        <>
          <AgentChoice game={game} act={act} kind="attorney" ids={ATTORNEY_ORDER} specs={ATTORNEYS} title="Personal Attorney"
            effect={(id) => {
              const a = ATTORNEYS[id as keyof typeof ATTORNEYS];
              return `On standing work, he sues those who default on you or swindle you, pressing at ${Math.round(a.power * 100)} in 100, and wins suits against you ${Math.round(a.defence * 100)} in 100 more often. A road's counsel beside him adds to both.`;
            }} />
          <SuitsPending game={game} onClaims={onClaims} />
          <Jobs game={game} act={act} post="attorney" />
        </>
      ),
    },
    {
      tile: { id: 'wire', icon: 'bell', title: 'News Edge', ...man('wire'), busy: busy('wire'),
        flag: tips.length ? `${tips.length} word${tips.length === 1 ? '' : 's'} this month` : null },
      body: () => (
        <>
          <AgentChoice game={game} act={act} kind="wire" ids={WIRE_ORDER} specs={WIRES} title="News Edge"
            effect={(id) => {
              const w = WIRES[id as keyof typeof WIRES];
              const hears = [w.events && 'great events and Exchange shocks', w.street && 'the barons\' raids and corners', w.panics && 'a panic'].filter(Boolean).join(', ');
              return `On standing work, as each month opens he tells you what it will bring, ${hears}.${w.caught ? ` He may be caught, about ${Math.round(w.caught * 1200)} in 100 a year.` : ''}`;
            }} />
          {game.agents?.wire && (
            <div className="agent-tips">
              <h3>This Month's Word</h3>
              {tips.length ? <ul className="small">{tips.map((t, k) => <li key={k}>{t}</li>)}</ul> : <p className="quiet small">Nothing out of the ordinary.</p>}
            </div>
          )}
          <Jobs game={game} act={act} post="wire" />
        </>
      ),
    },
    {
      tile: { id: 'manager', icon: 'ledger', title: 'Manager', ...man('manager'),
        flag: matters ? `${matters} matter${matters === 1 ? '' : 's'} on your Desk` : null },
      heading: 'Business Manager',
      body: () => (
        <>
          <AgentChoice game={game} act={act} kind="manager" ids={MANAGER_ORDER} specs={MANAGERS} title="Business Manager"
            effect={(id) => {
              const m = MANAGERS[id as keyof typeof MANAGERS];
              return `Each month he goes through the Statistician’s Office and puts up to ${m.fresh === 2 ? 'two' : 'three'} new matters on your Desk, ${m.sees.includes('outside') ? 'from your own books and from everyone else’s' : m.sees.includes('chances') ? 'worries and chances' : 'worries only'}. He does nothing about them himself.`;
            }} />
          {game.agents?.manager && onTarget && (
            <div className="agent-tips agent-matters">
              <h3>On Your Desk</h3>
              <ManagerMatters game={game} act={act} onTarget={onTarget} />
            </div>
          )}
        </>
      ),
    },
    {
      heading: 'Bodyguards',
      tile: { id: 'guards', icon: 'shield', title: 'Guards', who: tier ? guardName(game.scenarioId, tier) : null, cost: guardsMonthly(game),
        busy: busy('guards'), flag: risk > 0.004 ? `About ${(risk * 1200).toFixed(0)} in 100 a year an enemy shoots you.` : null },
      body: () => (
        <>
          <ul className="plain agent-list" role="radiogroup" aria-label="Bodyguards">
            {GUARD_TIER_IDS.map((id) => {
              const g = GUARD_TIERS[id];
              const hired = tier === id;
              return (
                <li key={id} className={`agent-row${hired ? ' active' : ''}`}>
                  <button type="button" role="radio" aria-checked={hired} className="agent-pick"
                    data-tip={`They cut the chance an enemy shoots you by ${id === 'agency' ? 'half' : id === 'pinkerton' ? 'two thirds' : 'a third'}.${id === 'pinkerton' ? ' The best there are.' : ''} ${risk === 0 ? 'Nobody hates you enough to try just now.' : ''}${hired ? ' Click again to let them go.' : ''}`}
                    onClick={() => act(hired ? { type: 'hireGuards', on: false } : { type: 'hireGuards', on: true, tier: id })}>
                    <span className={`agent-dot${hired ? ' on' : ''}`} aria-hidden="true" />
                    <span className="agent-name">{guardName(game.scenarioId, id)}</span>
                    <span className="num">{formatDollars(priced(game, g.monthly))}<span className="quiet small">/mo</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
          {risk > 0.004 && <p className="small down">About {(risk * 1200).toFixed(0)} in 100 a year an enemy shoots you.</p>}
          <Jobs game={game} act={act} post="guards" />
        </>
      ),
    },
    {
      tile: { id: 'broker', icon: 'chart', title: 'Broker', who: account ? BROKERS[account.house].name : null, cost: 0, word: account ? 'broker' : null,
        flag: account?.frozen ? `${BROKERS[account.house].name} has failed` : null },
      body: () => <BrokerDesk game={game} act={act} />,
    },
    {
      tile: { id: 'banker', icon: 'bank', title: 'Banker', who: loan > 0 ? `Owed ${formatDollars(loan)}` : 'No debt', cost: loan > 0 ? (loan * loanRate(game)) / 12 : 0,
        flag: loan > loanLimit(game) ? 'You owe him more than he will lend on what you own.' : null, word: null },
      body: () => <><LoanDesk game={game} act={act} bare /><AdvanceDesk game={game} act={act} /><GuaranteeDesk game={game} act={act} /><BankerLetters /></>,
    },
  ];
  const row = posts ? posts.map((p) => tiles.find((t) => t.tile.id === p)!).filter(Boolean) : tiles;
  const rowTotal = posts ? row.reduce((sum, t) => sum + t.tile.cost, 0) : total;
  const shown = row.find((t) => t.tile.id === open);
  const helpOf: Partial<Record<TileId, HelpTopic>> = { broker: 'broker', banker: 'loans', manager: 'manager' };
  return (
    <>
      <section className={`panel agents-sum${posts ? ' agents-row' : ''}`}>
        <h2 data-tip={rowTotal ? 'Paid from your own pocket. A man who goes unpaid leaves.' : 'Click a post to hire a man and give him jobs.'}>{title}{rowTotal > 0 && <span className="num agents-total"> {formatDollars(rowTotal)}/mo</span>}</h2>
        <div className="agent-tiles">
          {row.map(({ tile }) => <Tile key={tile.id} {...tile} word={tile.word === undefined ? (tile.who ? tile.id as NewsFrom : null) : tile.word} open={open} setOpen={setOpen} />)}
        </div>
      </section>
      {shown && (
        <section className={`panel agent-detail agent-${shown.tile.id}`} id="agent-detail">
          <h2>
            <Icon name={shown.tile.icon} size={18} /> {shown.heading ?? shown.tile.title}
            {helpOf[shown.tile.id] && <Help topic={helpOf[shown.tile.id]!} />}
          </h2>
          <div className="agent-tile-body">{shown.body()}</div>
        </section>
      )}
    </>
  );
}

/** Suits your attorney has before the courts. */
function SuitsPending({ game, onClaims }: { game: RailGameState; onClaims?: () => void }) {
  const suits = (game.claims ?? []).filter((c) => c.suit);
  const open = (game.claims ?? []).length - suits.length;
  const counsel = 1 - counselFactor(game);
  if (!suits.length && !open) return null;
  return (
    <div className="agent-suits">
      <h3 data-tip={game.agents?.attorney && counsel > 0.001 ? "Your roads' counsel is working with him." : undefined}>Before the Courts</h3>
      {suits.length > 0 && (
        <ul className="plain small">
          {suits.map((c) => (
            <li key={c.id}><strong>{c.name[0]!.toUpperCase() + c.name.slice(1)}</strong>, {formatDollars(c.amount)}: verdict in {c.suit!.months} mo.</li>
          ))}
        </ul>
      )}
      {open > 0 && (
        <div className="claims-waiting">
          <span className="small">{open} unpaid debt{open === 1 ? '' : 's'} wait{open === 1 ? 's' : ''} on your word.</span>
          {onClaims && <button type="button" className="primary small" onClick={onClaims}>Decide Now</button>}
        </div>
      )}
    </div>
  );
}
