import { CAR_FERRY_YEAR, crossingFrom, isFerryKind } from '../../sim/rail/lakeFerries';
import { populationNow } from '../../sim/rail/growth';
import { FoldHead, useFold } from './Controls';
import { useState } from 'react';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { citiesServed, routeMiles, type Network } from '../../sim/rail/network';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { isSouth } from '../../sim/rail/era';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { facilitiesOf, membersOf, siteProblem, stakeIn, stationOrderAt, stationSharePrice, stationShareProblem, unionStationAt, WORK_KINDS, WORKS, workCost, worksGain, workProblem } from '../../sim/rail/works';
import { formatDollars, formatDollarsCompact } from '../format';
import { SHELL_MARKUPS, type ContractTerms } from '../../sim/rail/building';
import { shellActive } from '../../sim/rail/shell';
import { ContractorPicker, PayMixPicker, rawMix } from './ContractTerms';
import { BuildDesk } from './FinanceDesk';
import { Swatch } from './RailDetail';
import { GaugeOrder, GaugeTiles, RoadUnderWay, UpgradesDesk, WorksReport } from './ConstructionDesks';
import type { Gauge } from '../../sim/rail/types';
import { baronColor, type Selection } from './selection';
import { CrossingsDesk } from './Crossings';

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
  /** Building a spur from the road's own track: only the town at its end is picked. */
  spur?: boolean;
}

export const NO_PICK: BuildPick = { road: '', tab: 'track', from: '', to: '', city: '' };

const TABS: { id: BuildTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'track', label: 'Build track', icon: 'shovel', tip: 'Build track for a new line between two cities' },
  { id: 'upgrades', label: 'Line upgrades', icon: 'double', tip: 'Line upgrades, from second track and steel rail to village stops' },
  { id: 'works', label: 'Infrastructure', icon: 'works', tip: 'Infrastructure, such as stations, yards, shops and bridges' },
  { id: 'gauge', label: 'Gauge', icon: 'gauge', tip: 'Change a line to the standard gauge' },
];

/** The road the drawer works on: the one picked if you still run it, or else your first. */
export function buildRoad(game: RailGameState, pick: BuildPick): string {
  const mine = controlledBy(game, PLAYER).filter((id) => game.companies[id]!.receivership === 0);
  return mine.includes(pick.road) ? pick.road : mine[0] ?? '';
}

/** Whether the road has track of its own for a spur to leave. A road with only a charter has none. */
export function canSpur(network: Network, road: string): boolean {
  return (network.railroads.get(road)?.segments.length ?? 0) > 0;
}

/**
 * The pick as the drawer should use it. Spur mode left on from another road is dropped for a road
 * with no line yet, so its first track is an ordinary new line.
 */
export function trackPick(network: Network, game: RailGameState, pick: BuildPick): BuildPick {
  const road = buildRoad(game, pick);
  return pick.spur && !canSpur(network, road) ? { ...pick, road, spur: false, from: '', to: '', via: [] } : pick;
}

/** Whether a click on a city should pick it for the drawer instead of opening it. */
export function picksCities(pick: BuildPick, road: string): boolean {
  return !!road && (pick.tab === 'track' || pick.tab === 'works');
}

/**
 * A click on a city while picking: the first sets the start and the second the end. Each one after
 * carries the line on to it, through the city that was the end. Clicking the end again takes it off.
 */
export function pickCity(pick: BuildPick, city: string): BuildPick {
  if (pick.tab === 'works') return { ...pick, city };
  if (pick.spur) return { ...pick, from: '', via: [], to: city === pick.to ? '' : city };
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

export function ConstructionDrawer({ network, game, act, onSelect, pick: pick0, setPick }: Props) {
  const pick = trackPick(network, game, pick0);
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
  const [rivalsShut, setRivalsShut] = useFold('construction-rivals', true);
  const [gauge, setGauge] = useState<Gauge | ''>('');
  const jobsOf = (id: string) => ownLines.filter((p) => p.railroad === id).length + ownWorks.filter((w) => w.railroad === id).length + ownGauges.filter((r) => r.railroad === id).length + ownBridges.filter((b) => b.railroad === id).length;
  const openRoad = (id: string) => setPick({ ...pick, road: id, ...(id === road ? {} : { from: '', to: '', via: [], city: '' }) });
  return (
    <>
      <section className="panel construction">
        <div className="panel-head">
          <h2>Construction<Help topic="construction" /></h2>
        </div>
        {mine.length > 0 && <ul className="plain company-cards" role="radiogroup" aria-label="Your railroads">
          {mine.map((id) => {
            const rr = network.railroads.get(id)!;
            const c = game.companies[id]!;
            const n = jobsOf(id);
            const on = id === road;
            return (
              <li key={id} role="none">
                <div role="radio" tabIndex={0} aria-checked={on} className={`company-card${on ? ' active' : ''}`} onClick={() => openRoad(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRoad(id); } }}
                  data-tip={`${rr.name}, ${routeMiles(rr)} miles, ${formatDollars(Math.max(0, c.treasury))} in the treasury${n ? `, ${n} job${n === 1 ? '' : 's'} under way` : ''}`}>
                  <button type="button" className="link company-name" data-tip={`Open the ${rr.name}'s window`} onClick={(e) => { e.stopPropagation(); openRoad(id); onSelect({ kind: 'railroad', id }); }}>{rr.short}</button>
                  <span className="company-meta">{routeMiles(rr)} mi · {formatDollarsCompact(Math.max(0, c.treasury))}{n > 0 && <span className="company-jobs"> · {n} building</span>}</span>
                </div>
              </li>
            );
          })}
        </ul>}
        {mine.length === 0 ? (
            <p className="quiet small">You run no railroad yet. Buy control of one from the Railroads drawer, or charter your own there. Your works and construction company are in the Industry drawer.</p>
          ) : (
            <>
              <RoadUnderWay network={network} game={game} railroad={road} act={act} />
              <nav className="detail-tabs" role="tablist" aria-label="Build options">
                {TABS.map((t) => (
                  <span key={t.id} role="presentation" className={`tab-wrap${pick.tab === t.id && (t.id === 'track' || (t.id === 'gauge' && isSouth(game.scenarioId))) ? ' has-help' : ''}`}>
                    <button role="tab" aria-selected={pick.tab === t.id} aria-label={t.label} data-tip={t.tip} className={pick.tab === t.id ? 'active' : ''} onClick={() => setPick({ ...pick, road, tab: t.id })}>
                      <Icon name={t.icon} />{pick.tab === t.id && <span>{t.label}</span>}
                    </button>
                    {t.id === 'track' && pick.tab === 'track' && <Help topic="newTrack" />}
                    {t.id === 'gauge' && pick.tab === 'gauge' && isSouth(game.scenarioId) && <Help topic="gaugeDay" />}
                  </span>
                ))}
              </nav>
              {pick.tab === 'track' && (
                <BuildDesk network={network} game={game} railroad={road} act={act} from={pick.from} to={pick.to} via={pick.via ?? []} clear={() => setPick({ ...pick, road, from: '', to: '', via: [] })}
                  spur={!!pick.spur && canSpur(network, road)} setSpur={(on) => setPick({ ...pick, road, spur: on, from: '', to: '', via: [] })} />
              )}
              {pick.tab === 'upgrades' && <UpgradesDesk network={network} game={game} railroad={road} act={act} terms={terms} />}
              {pick.tab === 'gauge' && <GaugeTiles network={network} game={game} railroad={road} terms={terms} gauge={gauge} setGauge={setGauge} />}
              {(pick.tab === 'upgrades' || pick.tab === 'gauge') && (
                <fieldset className="contract terms">
                  <legend>The contract</legend>
                  <ContractorPicker game={game} terms={terms} setTerms={setTerms} />
                  <PayMixPicker key={road} mix={rawMix(terms)} setMix={(mix) => setTerms({ ...terms, mix })} total={0} game={game} railroad={road} />
                </fieldset>
              )}
              {pick.tab === 'gauge' && <GaugeOrder network={network} game={game} railroad={road} act={act} terms={terms} gauge={gauge} />}
              {pick.tab === 'works' && <WorksReport network={network} game={game} railroad={road} act={act} markup={shellMarkup} />}
              {pick.tab === 'works' && (
                <fieldset className="contract terms">
                  <legend>The builders</legend>
                  <ContractorPicker game={game} terms={terms.contractor === 'shell' ? terms : { contractor: 'local' }} setTerms={setTerms} localOnly />
                </fieldset>
              )}
              {pick.tab === 'works' && <WorksDesk network={network} game={game} railroad={road} act={act} markup={shellMarkup} city={pick.city} setCity={(c) => setPick({ ...pick, road, city: c })} />}
            </>
          )}
      </section>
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
                    <td>{p.upgrade === 'double' ? 'Second track, ' : p.upgrade === 'steel' ? 'Steel, ' : p.upgrade === 'stop' ? `Depot at ${p.stop}, ` : ''}{city(p.from)} to {city(p.to)}</td>
                    <td className="num">{p.miles}</td>
                    <td className={`progress-col small${p.stalled ? ' down' : ' quiet'}`}>{p.stage === 'charter' ? `vote in ${p.monthsLeft} mo` : p.held ? 'chartered, not building' : p.stalled ? 'stopped, no money' : `${Math.round(p.cost > 0 ? (p.spent / p.cost) * 100 : 0)}% built`}</td>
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
  if (served.length === 0) return <p className="quiet small">Lay some track first, as works go in the cities the road reaches.</p>;
  return (
    <div className="works">
      {asks.length > 0 && <h3>Waiting on Your Answer</h3>}
      {asks.length > 0 && (
        <ul className="plain works-asks">
          {asks.map((a) => (
            <li key={`${a.city}:${a.kind}`}>
              <div><strong>{WORKS[a.kind].label} at {name(a.city)}</strong> <span className="quiet small">asked for, {formatDollars(a.cost)}{a.gain > 0 ? `, worth about ${formatDollars(Math.round(a.gain / 1000) * 1000)} a year` : ''}</span></div>
              <div className="pool-actions">
                <IconButton icon="shovel" label={`Fund the ${WORKS[a.kind].label.toLowerCase()}`} text="Fund it" onClick={() => act({ type: 'fundWork', railroad, city: a.city, kind: a.kind })} />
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
          {WORK_KINDS.filter((k) => !siteProblem(network.cities.get(here)!, k, populationNow(game, network.cities.get(here)!))).map((k) => {
            const problem = workProblem(game, railroad, here, k);
            const doneAt = built.find((f) => f.city === here && f.kind === k);
            const done = !!doneAt;
            const going = under.find((w) => w.city === here && w.kind === k) ?? (game.works ?? []).find((w) => w.city === here && w.kind === k && w.partners?.includes(railroad));
            const gain = worksGain(game, railroad, here, k);
            const others = (ids: string[]) => ids.filter((r) => r !== railroad).map((r) => `the ${network.railroads.get(r)?.short ?? r}`).join(' and ');
            const sharedWith = doneAt?.members ? others(membersOf(doneAt)) : going?.partners?.length || (going && going.railroad !== railroad) ? others([going.railroad, ...(going.partners ?? [])]) : '';
            // A union station another road built or is building, that this road can share.
            const hall = k === 'station' && !done && !going ? unionStationAt(game, here) : undefined;
            const order = k === 'station' && !done && !going && !hall ? stationOrderAt(game, here) : undefined;
            const shareProblem = hall || order ? stationShareProblem(game, railroad, here) : null;
            const price = hall || order ? stationSharePrice(game, here) : 0;
            const builder = hall ?? order;
            const owners = hall ? others(membersOf(hall)) : order ? others([order.railroad, ...(order.partners ?? [])]) : '';
            return (
              <li key={k}>
                <div><strong>{WORKS[k].label}</strong>{done && <span className="quiet small"> · built{doneAt?.members ? `, a ${Math.round(stakeIn(doneAt, railroad) * 100)}% share` : ''}</span>}{going && <span className="quiet small"> · under way</span>}{sharedWith && <span className="quiet small"> · shared with {sharedWith}</span>}</div>
                <p className="quiet small">{WORKS[k].blurb}</p>
                {builder && (
                  <div className="pool-actions">
                    <IconButton icon="shovel" disabled={!!shareProblem} label={hall ? 'Buy a share of the union station' : 'Join the building of the union station'} text={hall ? `Buy In, ${formatDollars(price)}` : `Join, ${formatDollars(price)}`}
                      tip={shareProblem ?? (hall
                        ? `Pay ${formatDollars(price)} to ${owners} for an equal share. Your road then uses the station and pays its part of the upkeep`
                        : `Pay ${formatDollars(price)} for your part of the work done so far, then an equal part of every bill until it opens`)}
                      onClick={() => act({ type: 'shareStation', railroad, city: here })} />
                    <span className="quiet small">{shareProblem ?? `${hall ? 'built' : 'being built'} by ${owners}${gain > 0 ? `, worth about ${formatDollars(Math.round(gain / 1000) * 1000)} a year` : ''}`}</span>
                  </div>
                )}
                {!done && !going && !builder && (
                  <div className="pool-actions">
                    <IconButton icon="shovel" disabled={!!problem} label={`Build the ${WORKS[k].label.toLowerCase()}`} text={formatDollars(Math.round(workCost(game, railroad, here, k) * factor))}
                      tip={problem ?? `Build it for ${formatDollars(Math.round(workCost(game, railroad, here, k) * factor))}, ${WORKS[k].months} months, paid from the treasury`}
                      onClick={() => act({ type: 'orderWork', railroad, city: here, kind: k, ...(markup ? { markup } : {}) })} />
                    <span className="quiet small">{problem ?? (isFerryKind(k) ? ferryNote(game, here, k, name) : gain > 0 ? `worth about ${formatDollars(Math.round(gain / 1000) * 1000)} a year${WORKS[k].saving ? ' in savings' : ''}` : 'little business yet to judge by')}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {built.length > 0 && (
        <p className="quiet small">Already built are {built.map((f) => `${WORKS[f.kind].label.toLowerCase()} at ${name(f.city)}`).join(', ')}.</p>
      )}
      <CrossingsDesk network={network} game={game} railroad={railroad} act={act} />
    </div>
  );
}

/** Where a road's boats would run from this port, and when a car ferry is ahead of its day. */
function ferryNote(game: RailGameState, city: string, kind: 'ferry' | 'carferry', name: (id: string) => string): string {
  const x = crossingFrom(game.scenarioId, city);
  if (!x) return '';
  const early = kind === 'carferry' && game.year < CAR_FERRY_YEAR ? `, years ahead of the first car ferry of ${CAR_FERRY_YEAR}` : '';
  return `to ${name(x.to)}, ${x.miles} miles over ${x.water}${early}`;
}
