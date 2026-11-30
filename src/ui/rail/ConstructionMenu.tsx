import { FoldHead, useFold } from './Controls';
import { useState } from 'react';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { citiesServed, routeMiles, type Network } from '../../sim/rail/network';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { facilitiesOf, siteProblem, WORK_KINDS, WORKS, workCost, worksGain, workProblem } from '../../sim/rail/works';
import { worksBudgetNote } from './WorksAsk';
import { formatDollars, formatDollarsCompact } from '../format';
import { payMix, SHELL_MARKUPS, type ContractTerms } from '../../sim/rail/building';
import { shellActive } from '../../sim/rail/shell';
import { ContractorPicker, PayMixPicker } from './ContractTerms';
import { BuildDesk } from './FinanceDesk';
import { FoundCompany, ShellDesk } from './ShellPanel';
import { LineUpgrades, Swatch } from './RailDetail';
import { baronColor, type Selection } from './selection';
import { GaugeDesk } from './CorporateDesk';
import { CrossingsDesk } from './Crossings';
import { BRIDGE_TYPES } from '../../sim/rail/bridges';

export type BuildTab = 'track' | 'upgrades' | 'works' | 'gauge';

/** What the construction drawer is working on: the road, the tab, and the cities picked on the map. */
export interface BuildPick {
  road: string;
  tab: BuildTab;
  from: string;
  to: string;
  /** Cities the line passes through between the two ends, in order. */
  via?: string[];
  city: string;
  /** A company other than a railroad open in the drawer, or the form to found one. */
  company?: 'shell' | 'new';
}

export const NO_PICK: BuildPick = { road: '', tab: 'track', from: '', to: '', city: '' };

const TABS: { id: BuildTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'track', label: 'Build track', icon: 'build', tip: 'Build track: a new line between two cities' },
  { id: 'upgrades', label: 'Line upgrades', icon: 'double', tip: 'Line upgrades: second track and steel rail' },
  { id: 'works', label: 'Infrastructure', icon: 'works', tip: 'Infrastructure: stations, yards, shops and bridges' },
  { id: 'gauge', label: 'Gauge', icon: 'gauge', tip: 'Gauge: change a line to the standard gauge' },
];

/** The road the drawer works on: the one picked if you still run it, or else your first. */
export function buildRoad(game: RailGameState, pick: BuildPick): string {
  const mine = controlledBy(game, PLAYER).filter((id) => game.companies[id]!.receivership === 0);
  return mine.includes(pick.road) ? pick.road : mine[0] ?? '';
}

/** Whether a click on a city should pick it for the drawer instead of opening it. */
export function picksCities(pick: BuildPick, road: string): boolean {
  return !!road && !pick.company && (pick.tab === 'track' || pick.tab === 'works');
}

/**
 * A click on a city while picking: the first sets the start and the second the end. Each one after
 * carries the line on to it, through the city that was the end. Clicking the end again takes it off.
 */
export function pickCity(pick: BuildPick, city: string): BuildPick {
  if (pick.tab === 'works') return { ...pick, city };
  const via = pick.via ?? [];
  if (!pick.from) return { ...pick, from: city, to: '', via: [] };
  if (!pick.to) return city === pick.from ? { ...pick, from: '', via: [] } : { ...pick, to: city };
  if (city === pick.to) return { ...pick, to: via.at(-1) ?? '', via: via.slice(0, -1) };
  if (city === pick.from || via.includes(city)) return pick;
  return { ...pick, via: [...via, pick.to], to: city };
}

/** The cities of the line being picked, in order. */
export function pickStops(pick: BuildPick): string[] {
  return [pick.from, ...(pick.via ?? []), pick.to].filter(Boolean);
}

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
  pick: BuildPick;
  setPick: (p: BuildPick) => void;
}

export function ConstructionDrawer({ network, game, act, onSelect, pick, setPick }: Props) {
  const mine = controlledBy(game, PLAYER).filter((id) => game.companies[id]!.receivership === 0);
  const road = buildRoad(game, pick);
  const city = (id: string) => network.cities.get(id)!.name;
  const [terms0, setTerms] = useState<ContractTerms>({ contractor: 'local' });
  const terms: ContractTerms = terms0.contractor === 'shell' && !shellActive(game) ? { ...terms0, contractor: 'local', markup: undefined } : terms0;
  // Works go to local men or your own company, always for cash.
  const shellMarkup = terms.contractor === 'shell' ? terms.markup ?? '5' : '';
  const yours = (id: string) => game.companies[id]?.controller === PLAYER;
  const others = game.projects.filter((p) => (p.owner ?? PLAYER) !== PLAYER);
  const ownLines = game.projects.filter((p) => (p.owner ?? PLAYER) === PLAYER);
  const ownWorks = (game.works ?? []).filter((w) => yours(w.railroad));
  const ownGauges = (game.regauges ?? []).filter((r) => yours(r.railroad));
  const ownBridges = (game.bridgeWorks ?? []).filter((b) => !b.owner && yours(b.railroad));
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const pct = (spent: number, cost: number) => Math.round((spent / Math.max(1, cost)) * 100);
  const bar = (spent: number, cost: number) => (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct(spent, cost)}><span style={{ width: `${pct(spent, cost)}%` }} /></div>
  );
  const [rivalsShut, setRivalsShut] = useFold('construction-rivals', true);
  const [underShut, setUnderShut] = useFold('construction-under-way', false);
  const jobs = ownLines.length + ownWorks.length + ownGauges.length + ownBridges.length;
  const jobsOf = (id: string) => ownLines.filter((p) => p.railroad === id).length + ownWorks.filter((w) => w.railroad === id).length + ownGauges.filter((r) => r.railroad === id).length + ownBridges.filter((b) => b.railroad === id).length;
  const shell = game.shell;
  // The construction company can only be open while there is one; a railroad, while you run one.
  const company = pick.company === 'shell' && !shell ? 'new' : pick.company;
  const showRoad = !company && !!road;
  const openRoad = (id: string) => setPick({ ...pick, company: undefined, road: id, ...(id === road ? {} : { from: '', to: '', via: [], city: '' }) });
  const openCompany = (c: 'shell' | 'new') => setPick({ ...pick, company: c });
  return (
    <>
      <section className="panel construction">
        <div className="panel-head">
          <h2>Construction<Help topic="construction" /></h2>
          {showRoad && <button className="link small road-link" data-tip="Open this railroad's window" onClick={() => onSelect({ kind: 'railroad', id: road })}>Open the road</button>}
        </div>
        <ul className="plain company-cards" role="radiogroup" aria-label="Your companies">
          {mine.map((id) => {
            const rr = network.railroads.get(id)!;
            const c = game.companies[id]!;
            const n = jobsOf(id);
            const on = showRoad && id === road;
            return (
              <li key={id}>
                <button type="button" role="radio" aria-checked={on} className={`company-card${on ? ' active' : ''}`} onClick={() => openRoad(id)}
                  data-tip={`${rr.name}: ${routeMiles(rr)} miles, ${formatDollars(Math.max(0, c.treasury))} in the treasury${n ? `, ${n} job${n === 1 ? '' : 's'} under way` : ''}`}>
                  <span className="company-name">{rr.short}</span>
                  <span className="company-meta">{routeMiles(rr)} mi · {formatDollarsCompact(Math.max(0, c.treasury))}{n > 0 && <span className="company-jobs"> · {n} building</span>}</span>
                </button>
              </li>
            );
          })}
          {shell && (
            <li>
              <button type="button" role="radio" aria-checked={company === 'shell'} className={`company-card${company === 'shell' ? ' active' : ''}${shell.exposed ? ' down' : ''}`} onClick={() => openCompany('shell')}>
                <span className="company-name"><Icon name="build" size={13} />{shell.name}</span>
                <span className={`company-meta${!shell.exposed && shell.exposure >= 4 ? ' down' : ''}`}>{shell.exposed ? 'Exposed' : `Construction · paid you ${formatDollarsCompact(shell.paid ?? shell.profits)}`}</span>
              </button>
            </li>
          )}
          {!game.finished && (
            <li>
              <button type="button" role="radio" aria-checked={company === 'new'} className={`company-card found-card${company === 'new' ? ' active' : ''}`} onClick={() => openCompany('new')}>
                <span className="company-name">+ Found a company</span>
                <span className="company-meta">Construction and industry</span>
              </button>
            </li>
          )}
        </ul>
        {company === 'shell' ? <ShellDesk game={game} act={act} />
          : company === 'new' ? <FoundCompany game={game} act={act} onFounded={() => openCompany('shell')} />
          : mine.length === 0 ? (
            <p className="quiet small">You run no railroad yet. Buy control of one from the Railroads drawer, or charter your own there.</p>
          ) : (
            <>
              <nav className="detail-tabs" role="tablist" aria-label="Build options">
                {TABS.map((t) => (
                  <button key={t.id} role="tab" aria-selected={pick.tab === t.id} aria-label={t.label} data-tip={t.tip} className={pick.tab === t.id ? 'active' : ''} onClick={() => setPick({ ...pick, road, tab: t.id })}>
                    <Icon name={t.icon} />{pick.tab === t.id && <span>{t.label}</span>}
                  </button>
                ))}
              </nav>
              {pick.tab === 'track' && (
                <BuildDesk network={network} game={game} railroad={road} act={act} from={pick.from} to={pick.to} via={pick.via ?? []} clear={() => setPick({ ...pick, road, from: '', to: '', via: [] })} />
              )}
              {(pick.tab === 'upgrades' || pick.tab === 'gauge') && (
                <fieldset className="contract terms">
                  <legend>The contract</legend>
                  <ContractorPicker game={game} terms={terms} setTerms={setTerms} />
                  <PayMixPicker key={road} mix={payMix(terms)} setMix={(mix) => setTerms({ ...terms, mix })} total={0} game={game} railroad={road} />
                </fieldset>
              )}
              {pick.tab === 'works' && (
                <fieldset className="contract terms">
                  <legend>The builders</legend>
                  <ContractorPicker game={game} terms={terms.contractor === 'shell' ? terms : { contractor: 'local' }} setTerms={setTerms} localOnly />
                </fieldset>
              )}
              {pick.tab === 'upgrades' && <LineUpgrades network={network} game={game} railroad={road} act={act} terms={terms} />}
              {pick.tab === 'works' && <WorksDesk network={network} game={game} railroad={road} act={act} markup={shellMarkup} city={pick.city} setCity={(c) => setPick({ ...pick, road, city: c })} />}
              {pick.tab === 'gauge' && <GaugeDesk network={network} game={game} railroad={road} act={act} terms={terms} />}
            </>
          )}
      </section>
      {jobs > 0 && (
        <section className="panel own-works">
          <FoldHead shut={underShut} setShut={setUnderShut} title="Your Work Under Way" sum={`${jobs} job${jobs === 1 ? '' : 's'}`} />
          {underShut ? null : (
            <table className="accounts project-table">
              <thead><tr><th>Road</th><th>Work</th><th className="num">Cost</th><th className="progress-col">Progress</th></tr></thead>
              <tbody>
                {ownLines.map((p) => (
                  <tr key={p.id}>
                    <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id: p.railroad })}>{short(p.railroad)}</button></td>
                    <td>{p.upgrade === 'double' ? 'Second track' : p.upgrade === 'steel' ? 'Steel rail' : 'New line'}, {city(p.from)} to {city(p.to)}<span className="quiet">, {p.miles} mi</span></td>
                    <td className="num">{formatDollarsCompact(p.cost)}</td>
                    <td className={`progress-col${p.stalled ? ' down' : ''}`}>
                      {p.stage === 'charter' ? <span className="small quiet">vote in {p.monthsLeft} mo{p.held ? ', then held' : ''}</span> : p.held ? <button className="secondary small" onClick={() => act({ type: 'startProject', project: p.id })}>Begin construction</button> : p.stalled ? <span className="small">stopped: no money</span> : <>{bar(p.spent, p.cost)}<span className="small quiet">{pct(p.spent, p.cost)}%</span></>}
                    </td>
                  </tr>
                ))}
                {ownWorks.map((w) => (
                  <tr key={w.id}>
                    <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id: w.railroad })}>{short(w.railroad)}</button></td>
                    <td>{WORKS[w.kind].label} at {city(w.city)}</td>
                    <td className="num">{formatDollarsCompact(w.cost)}</td>
                    <td className="progress-col">{bar(w.spent, w.cost)}<span className="small quiet">{pct(w.spent, w.cost)}%</span></td>
                  </tr>
                ))}
                {ownBridges.map((b) => (
                  <tr key={b.id}>
                    <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id: b.railroad })}>{short(b.railroad)}</button></td>
                    <td>{b.repair ? `Repairing the ${b.river} crossing` : `${BRIDGE_TYPES[b.type].label} over the ${b.river}`}, {city(b.from)} to {city(b.to)}</td>
                    <td className="num">{formatDollarsCompact(b.cost)}</td>
                    <td className={`progress-col${b.stalled ? ' down' : ''}`}>{b.stalled ? <span className="small">stopped: no money</span> : <>{bar(b.spent, b.cost)}<span className="small quiet">{pct(b.spent, b.cost)}%</span></>}</td>
                  </tr>
                ))}
                {ownGauges.map((r) => (
                  <tr key={r.id}>
                    <td><button className="link" onClick={() => onSelect({ kind: 'railroad', id: r.railroad })}>{short(r.railroad)}</button></td>
                    <td>Changing the gauge</td>
                    <td className="num">{formatDollarsCompact(r.cost)}</td>
                    <td className="progress-col">{bar(r.spent, r.cost)}<span className="small quiet">{pct(r.spent, r.cost)}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      <section className="panel">
        <FoldHead shut={rivalsShut} setShut={setRivalsShut} title="Rivals' Lines Under Way" help={<Help topic="construction_rivals" />} sum={others.length ? `${others.length} under way` : 'None'} />
        {rivalsShut ? null : others.length === 0 ? <p className="quiet small">No rival is building yet.</p> : (
          <table className="accounts project-table">
            <thead><tr><th>Road</th><th>Line</th><th className="num">Miles</th><th className="progress-col">State</th></tr></thead>
            <tbody>
              {others.map((p) => {
                const rr = network.railroads.get(p.railroad)!;
                return (
                  <tr key={p.id}>
                    <td><Swatch color={baronColor(network, p.owner ?? PLAYER)} /><button className="link" onClick={() => onSelect({ kind: 'railroad', id: p.railroad })}>{rr.short}</button></td>
                    <td>{p.upgrade === 'double' ? 'Second track, ' : p.upgrade === 'steel' ? 'Steel, ' : ''}{city(p.from)} to {city(p.to)}</td>
                    <td className="num">{p.miles}</td>
                    <td className={`progress-col small${p.stalled ? ' down' : ' quiet'}`}>{p.stage === 'charter' ? `vote in ${p.monthsLeft} mo` : p.held ? 'chartered, not building' : p.stalled ? 'stopped, no money' : `${Math.round((p.spent / p.cost) * 100)}% built`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

/** Stations, yards, elevators and the rest, city by city along the road. */
function WorksDesk({ network, game, railroad, act, markup, city, setCity }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; markup: string; city: string; setCity: (c: string) => void }) {
  const factor = markup ? SHELL_MARKUPS[markup]! : 1;
  const rr = network.railroads.get(railroad)!;
  const served = citiesServed(rr).sort((a, b) => network.cities.get(b)!.population - network.cities.get(a)!.population);
  const here = served.includes(city) ? city : '';
  const under = (game.works ?? []).filter((w) => w.railroad === railroad);
  const asks = (game.worksAsks ?? []).filter((a) => a.railroad === railroad);
  const built = facilitiesOf(game, railroad);
  const name = (id: string) => network.cities.get(id)!.name;
  if (served.length === 0) return <p className="quiet small">Lay some track first: works go in the cities the road reaches.</p>;
  return (
    <div className="works">
      <h3>The Engineers' Budget</h3>
      <p className="quiet small">{worksBudgetNote(game, railroad)} Set the budget under the chief engineer on the road's Management tab.</p>
      {asks.length > 0 && (
        <ul className="plain works-asks">
          {asks.map((a) => (
            <li key={`${a.city}:${a.kind}`}>
              <div><strong>{WORKS[a.kind].label} at {name(a.city)}</strong> <span className="quiet small">asked for, {formatDollars(a.cost)}{a.gain > 0 ? `, worth about ${formatDollars(Math.round(a.gain / 1000) * 1000)} a year` : ''}</span></div>
              <div className="pool-actions">
                <IconButton icon="build" label={`Fund the ${WORKS[a.kind].label.toLowerCase()}`} text="Fund it" onClick={() => act({ type: 'fundWork', railroad, city: a.city, kind: a.kind })} />
                <button className="link small" onClick={() => act({ type: 'deferWork', railroad, city: a.city, kind: a.kind })}>Put it off a year</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <h3>Build It Yourself</h3>
      <p className="quiet small">Pick a city, here or on the map.</p>
      <div className="city-chips" role="group" aria-label="Cities on the road">
        {served.map((id) => (
          <button key={id} className={`chip${id === here ? ' active' : ''}`} aria-pressed={id === here} onClick={() => setCity(id)}>
            {name(id)}{built.some((f) => f.city === id) ? ' ·' : ''}
          </button>
        ))}
      </div>
      {here && (
        <ul className="plain work-list">
          {WORK_KINDS.filter((k) => !siteProblem(network.cities.get(here)!, k)).map((k) => {
            const problem = workProblem(game, railroad, here, k);
            const done = built.some((f) => f.city === here && f.kind === k);
            const going = under.find((w) => w.city === here && w.kind === k);
            const gain = worksGain(game, railroad, here, k);
            return (
              <li key={k}>
                <div><strong>{WORKS[k].label}</strong>{done && <span className="quiet small"> · built</span>}{going && <span className="quiet small"> · under way</span>}</div>
                <p className="quiet small">{WORKS[k].blurb}</p>
                {!done && !going && (
                  <div className="pool-actions">
                    <IconButton icon="build" disabled={!!problem} label={`Build the ${WORKS[k].label.toLowerCase()}`} text={formatDollars(Math.round(workCost(game, railroad, here, k) * factor))}
                      tip={problem ?? `Build it: ${formatDollars(Math.round(workCost(game, railroad, here, k) * factor))}, ${WORKS[k].months} months, paid from the treasury`}
                      onClick={() => act({ type: 'orderWork', railroad, city: here, kind: k, ...(markup ? { markup } : {}) })} />
                    <span className="quiet small">{problem ?? (gain > 0 ? `worth about ${formatDollars(Math.round(gain / 1000) * 1000)} a year${WORKS[k].saving ? ' in savings' : ''}` : 'little business yet to judge by')}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {under.length > 0 && (
        <>
          <h3>Under Way</h3>
          <ul className="plain projects">
            {under.map((w) => (
              <li key={w.id}>
                <div className="project-head">
                  <span>{WORKS[w.kind].label} at {name(w.city)}{w.auto && <span className="quiet small"> · the engineers' order</span>}</span>
                  <IconButton icon="halt" className="halt-btn" text="Halt work" label="Halt work" tip="Halt work; what is spent is lost" onClick={() => act({ type: 'cancelWork', id: w.id })} />
                </div>
                <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((w.spent / w.cost) * 100)}>
                  <span style={{ width: `${(w.spent / w.cost) * 100}%` }} />
                </div>
                <p className={`small ${w.stalled ? 'down' : 'quiet'}`}>{w.stalled ? 'Stopped: the builders want paying. ' : ''}{formatDollars(w.spent)} of {formatDollars(w.cost)}.</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {built.length > 0 && (
        <p className="quiet small">Built: {built.map((f) => `${WORKS[f.kind].label.toLowerCase()} at ${name(f.city)}`).join('; ')}.</p>
      )}
      <CrossingsDesk network={network} game={game} railroad={railroad} act={act} />
    </div>
  );
}
