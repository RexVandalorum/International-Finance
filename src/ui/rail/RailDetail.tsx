import { placeKindNow } from '../../sim/rail/promotion';
import { Help, Icon, IconButton } from './Icons';
import { facilitiesOf, WORKS } from '../../sim/rail/works';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { bridgesFor, type Upgrade } from '../../sim/rail/building';
import { delayAt, roadDelay, segmentDensity, segmentLoad, SINGLE_CAPACITY } from '../../sim/rail/operations';
import { cur } from '../../sim/rail/money';
import { growthMode, growthParts, populationNow, tradeMix, trafficGrowth, worksShare } from '../../sim/rail/growth';
import { TownGround, TownLots, TownWorks } from './TownEconomy';

/** A division's load as a short phrase, for the tables. */
export function loadWord(load: number): string {
  const pct = `${Math.round(load * 100)}%`;
  if (load >= 1) return `${pct}, trains ${Math.round(delayAt(load) * 100)}% late`;
  if (load >= 0.85) return `${pct}, nearly full`;
  return pct;
}
import { citiesServed, doubleTrackMiles, neighbours, railroadsAt, routeMiles, type Network } from '../../sim/rail/network';
import type { RevenueSource } from '../../sim/rail/operations';
import { earningsPerShare, floatingDebt, MONTH_NAMES, operatingRatio, PAR, plantOf, trailing, upgradeProblem, upgradeQuote, type CompanyState, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { roadLog } from '../../sim/rail/roadLog';
import { historyOf } from '../../sim/rail/history';
import { ControlPanel } from './ControlPanel';
import { PlantSection } from './Plant';
import { assignKey, DIGITS, keyOf, useHotkeys } from './hotkeys';
import { freeDigit } from './Dock';
import type { IconName } from './Icons';
import { baronActivity, poolOf, relativeRate } from '../../sim/rail/rivals';
import { comingFor, staysOut } from '../../sim/rail/consolidation';
import { FREIGHT_LABEL, VOLUME_SCALE } from '../../sim/rail/traffic';
import type { Freight, Segment } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { lineCondition, type LinePart } from '../../sim/rail/lineCondition';
import { MORALE_START } from '../../sim/rail/executives';
import { moraleWord } from './Officers';
import { baronColor, GAUGE_LABEL, type Selection } from './selection';
import { FinanceTab, Tile } from './FinanceTab';
import { LaborRelations } from './Labor';
import { BackRoom, hasBackRoom } from './BackRoom';
import { termsFactor, type ContractTerms } from '../../sim/rail/building';
import { termsAction } from './ContractTerms';
import { crossingState } from './Crossings';
import { crossingsOf } from '../../sim/rail/bridges';
import type { Drawer } from './alerts';
import type { BuildTab } from './ConstructionMenu';

interface Props {
  network: Network;
  game: RailGameState;
  selection: Selection;
  onSelect: (s: Selection) => void;
  act: (a: RailAction) => void;
}

const SOURCE_LABEL: Record<RevenueSource, string> = { ...FREIGHT_LABEL, local: 'Local traffic' };
const SOURCES: RevenueSource[] = ['passengers', 'grain', 'livestock', 'coal', 'merchandise', 'local'];

/** The side panel for whatever is picked on the map. */
export function RailDetail({ network, game, selection, onSelect, act }: Props) {
  const ctl = (id: string) => game.companies[id]?.controller;
  const [tab, setTab] = useState<RailTab>('overview');
  if (!selection) {
    return (
      <section className="panel rail-detail" aria-label="Details">
        <h2>The Network in 1865</h2>
        <p className="quiet">Pick a city or a line on the map, or a railroad in the table, to see who runs it and what it is worth.</p>
        <Facts rows={[
          ['Railroads', String(network.scenario.railroads.length)],
          ['Miles of Track', network.scenario.railroads.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital in Stock', formatDollars(network.scenario.railroads.reduce((s, r) => s + game.companies[r.id]!.shares * PAR, 0))],
          ['Capital in Bonds', formatDollars(network.scenario.railroads.reduce((s, r) => s + game.companies[r.id]!.bonds, 0))],
        ]} />
        <p className="quiet small">{network.scenario.sourceNote}</p>
      </section>
    );
  }

  const link = (s: Selection, text: string) => (
    <button className="link" onClick={() => onSelect(s)}>{text}</button>
  );

  if (selection.kind === 'city') {
    const city = network.cities.get(selection.id)!;
    const lines = railroadsAt(network, city.id);
    return (
      <section className="panel rail-detail" aria-label={`${city.name} details`}>
        <p className="label">{placeKindNow(game, city) === 'city' ? 'City' : 'Town'}, {city.state}</p>
        <h2>{city.name}</h2>
        {city.note && <p>{city.note}</p>}
        <Facts rows={[
          [`Population, ${network.scenario.census ?? (network.scenario.id === 'railway-mania-1844' ? 1841 : network.scenario.id === 'indiana-1840' ? 1840 : 1860)}`, city.population.toLocaleString('en-US')],
          ...(game.cityGrowth ? [['Population now, about', populationNow(game, city).toLocaleString('en-US')] as [string, string]] : []),
          ['Kind of place', placeKindNow(game, city) === 'city' ? 'A city with industry, banks and the merchandise trade' : worksShare(game, city) >= 0.15 ? 'A works town: its mills and pits keep it' : city.industry ? 'A town, with its own industry' : 'A town: some mills and shops, and the farm trade'],
          ['Port', city.port ? { sea: 'Seaport', lake: 'Lake port', river: 'River port' }[city.port] : 'None'],
          ['Railroads', lines.length ? String(lines.length) : 'No railroads serve this area'],
          ...(city.industry ? [['Industry', { oil: 'Oil wells', coal: 'Coal mines', iron: 'Iron works', lumber: 'Sawmills', salt: 'Salt works', stockyards: 'Stockyards and packing houses' }[city.industry]] as [string, string]] : []),
          ...(city.water ? [['Boats', { lakes: 'Lake steamers in the open season', canal: 'Canal boats in the open season', river: 'River boats', ohio: 'Ohio and Mississippi steamboats' }[city.water]] as [string, string]] : []),
        ]} />
        <CityGrowth game={game} city={city.id} />
        {city.ships && (
          <>
            <h3>{lines.length ? 'Sends by Rail Each Year' : 'Would Send by Rail Each Year'}</h3>
            <ul className="plain">
              {(Object.entries(city.ships) as [Freight, number][]).map(([f, v]) => (
                <li key={f}>{FREIGHT_LABEL[f]}<span className="quiet"> · about {Math.round(v * VOLUME_SCALE[f] * shipsNow(game, city.id, f)).toLocaleString('en-US')} thousand {f === 'passengers' ? 'passengers' : 'tons'}</span></li>
              ))}
            </ul>
            <p className="quiet small">Besides what its works ship. The figures grow with the town and its trade, and a town full of works sends more merchandise.</p>
          </>
        )}
        <TownWorks network={network} game={game} city={city.id} act={act} />
        <TownGround network={network} game={game} city={city.id} act={act} />
        <TownLots network={network} game={game} city={city.id} act={act} />
        {lines.length === 0 ? (
          <p className="quiet small">No railroad reaches {city.name} yet. Charter a line to it from the build panel of a railroad you run, or from a company of your own.</p>
        ) : (
          <>
        <h3>Railroads Serving {city.name}</h3>
        <ul className="plain">
          {lines.map((r) => (
            <li key={r.id}><Swatch color={baronColor(network, ctl(r.id))} />{link({ kind: 'railroad', id: r.id }, r.name)}</li>
          ))}
        </ul>
        <h3>Next Stations</h3>
        <ul className="plain">
          {neighbours(network, city.id).map((n) => (
            <li key={n.city}>
              {link({ kind: 'city', id: n.city }, network.cities.get(n.city)!.name)}
              <span className="quiet"> · {n.miles} miles by {n.railroads.map((id, i) => <span key={id}>{i > 0 && ' or '}{link({ kind: 'railroad', id }, network.railroads.get(id)!.short)}</span>)}</span>
            </li>
          ))}
        </ul>
          </>
        )}
      </section>
    );
  }

  if (selection.kind === 'baron') {
    const baron = network.scenario.barons.find((b) => b.id === selection.id)!;
    const lines = network.scenario.railroads.filter((r) => ctl(r.id) === baron.id);
    return (
      <section className="panel rail-detail" aria-label={`${baron.name} details`}>
        <p className="label">Born {baron.born}{baron.arrives ? ` · enters the game in ${baron.arrives}` : ''}</p>
        <h2><Swatch color={baron.color} />{baron.name}</h2>
        <p>{baron.blurb}</p>
        {baron.aims && <p className="small"><strong>Aims.</strong> {baron.aims.summary}</p>}
        {baronActivity(game, baron.id).length > 0 && (
          <>
            <h3>Now</h3>
            <ul className="plain">{baronActivity(game, baron.id).map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        <Facts rows={[
          ['Railroads Controlled', String(lines.length)],
          ['Miles Controlled', lines.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital Controlled', formatDollars(lines.reduce((s, r) => s + game.companies[r.id]!.shares * PAR + game.companies[r.id]!.bonds, 0))],
          ['Ready Money', formatDollars(game.baronCash[baron.id] ?? 0)],
        ]} />
        {lines.length > 0 && (
          <ul className="plain">
            {lines.map((r) => <li key={r.id}>{link({ kind: 'railroad', id: r.id }, r.name)}</li>)}
          </ul>
        )}
      </section>
    );
  }

  const rr = network.railroads.get(selection.id);
  if (!rr) return null;
  const company = game.companies[rr.id]!;
  const miles = routeMiles(rr);
  const controller = ctl(rr.id);
  const baron = network.scenario.barons.find((b) => b.id === controller);
  const served = citiesServed(rr);
  const connections = served
    .map((cityId) => ({ cityId, others: railroadsAt(network, cityId).filter((o) => o.id !== rr.id) }))
    .filter((c) => c.others.length);
  // Each road it meets once, with the cities where they meet.
  const meetAt = new Map<string, { road: (typeof connections)[number]['others'][number]; at: string[] }>();
  for (const { cityId, others } of connections) for (const o of others) {
    const m = meetAt.get(o.id) ?? { road: o, at: [] };
    m.at.push(cityId);
    meetAt.set(o.id, m);
  }
  const meets = [...meetAt.values()].sort((a, b) => b.at.length - a.at.length || a.road.short.localeCompare(b.road.short));

  const isMine = controller === 'player' && company.receivership === 0;
  const tabs: { id: RailTab; label: string; icon: IconName; tip: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'control', tip: 'Overview: who runs it and who owns it' },
    ...(isMine ? [{ id: 'management' as const, label: 'Management', icon: 'hire' as IconName, tip: 'Management: officers, budgets and the board' }] : []),
    ...(isMine ? [{ id: 'labor' as const, label: 'Labor', icon: 'labor' as IconName, tip: 'Labor relations: the men, their pay, hours, benefits and the brotherhoods' }] : []),
    { id: 'finances', label: 'Finances', icon: 'pay', tip: 'Finances: capital, bonds, the last twelve months' },
    { id: 'traffic', label: 'Traffic', icon: 'traffic', tip: 'Traffic: cargo, divisions and the lines it meets' },
    { id: 'property', label: 'Property', icon: 'works', tip: 'Property: engines, cars, stations and works' },
    ...(hasBackRoom(network, game, rr.id) ? [{ id: 'backroom' as const, label: 'Back room', icon: 'mask' as IconName, tip: 'The back room: watered stock, injunctions, bribes and worse' }] : []),
    { id: 'log', label: 'Log', icon: 'ledger', tip: 'Log: the company\'s history, and everything that has happened to the road, newest first' },
  ];
  const active = tabs.some((t) => t.id === tab) ? tab : 'overview';

  return (
    <section className="panel rail-detail" aria-label={`${rr.name} details`}>
      <p className="label">Chartered {rr.chartered}</p>
      <h2><Swatch color={baronColor(network, controller)} />{rr.name}</h2>
      <nav className="detail-tabs" role="tablist" aria-label="Railroad report">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} aria-label={t.label} data-tip={t.tip} className={active === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />{active === t.id && <span>{t.label}</span>}
          </button>
        ))}
      </nav>
      {active === 'overview' && (
        <>
          <JoiningNote game={game} railroad={rr.id} mine={isMine} act={act} />
          <ExecutiveSummary game={game} network={network} railroad={rr.id} />
          <p className="small route-line"><span className="label">Controlled by</span> {controller === 'player' ? 'You' : baron ? link({ kind: 'baron', id: baron.id }, baron.name) : 'An independent board'}<span className="quiet"> · {miles.toLocaleString('en-US')} miles of road, {doubleTrackMiles(rr).toLocaleString('en-US')} double track</span></p>
          <ControlPanel network={network} game={game} railroad={rr.id} act={act} part="ownership" onSelect={onSelect} />
        </>
      )}
      {active === 'management' && <ControlPanel network={network} game={game} railroad={rr.id} act={act} part="management" onSelect={onSelect} />}
      {active === 'backroom' && <BackRoom network={network} game={game} railroad={rr.id} act={act} />}
      {active === 'labor' && <LaborRelations game={game} railroad={rr.id} act={act} />}
      {active === 'finances' && <FinanceTab network={network} game={game} railroad={rr.id} mine={isMine} act={act} />}
      {active === 'traffic' && (
        <>
          <TrafficTiles game={game} network={network} railroad={rr.id} />
          <RatesLine game={game} railroad={rr.id} network={network} onSelect={onSelect} />
          <MoneyMix company={company} />
          <Divisions network={network} game={game} railroad={rr.id} mine={isMine} act={act} link={link} />
          <TopFlows company={company} network={network} onSelect={onSelect} />
          <p className="quiet small">Gauge: {GAUGE_LABEL[rr.gauge]}.</p>
          {meets.length > 0 && (
            <p className="small meets-line"><span className="label">Meets</span>{' '}
              {meets.map(({ road: o, at }) => (
                <span key={o.id} className="meet-chip" data-tip={`At ${at.map((c) => network.cities.get(c)!.name).join(', ')}${o.gauge !== rr.gauge ? '. A break of gauge: freight is shifted between cars' : ''}`}>
                  {link({ kind: 'railroad', id: o.id }, o.short)}{o.gauge !== rr.gauge && <span className="gauge-break" aria-label="break of gauge">≠</span>}
                </span>
              ))}
            </p>
          )}
        </>
      )}
      {active === 'log' && (
        <>
          <CompanyHistory network={network} railroad={rr.id} />
          <RoadLogList game={game} railroad={rr.id} />
        </>
      )}
      {active === 'property' && (
        <>
          <PropertyTiles game={game} network={network} railroad={rr.id} />
          <PlantSection game={game} railroad={rr.id} mine={isMine} />
          {isMine && <><LineUpgrades network={network} game={game} railroad={rr.id} act={act} /><p className="quiet small">New track, stations and other works are built from the Construction drawer.</p></>}
          <Infrastructure network={network} game={game} railroad={rr.id} onSelect={onSelect} />
        </>
      )}
    </section>
  );
}

/** The road's executive summary: earnings, the stock, its standing, its money, its men and its plant. */
function ExecutiveSummary({ game, network, railroad }: { game: RailGameState; network: Network; railroad: string }) {
  const c = game.companies[railroad]!;
  const late = roadDelay(game.density, network.railroads.get(railroad)!, plantOf(game, railroad).capacity);
  const t = trailing(c.results);
  const ratio = operatingRatio(c.results);
  const floating = floatingDebt(c);
  const debt = c.bonds + floating;
  const morale = c.morale ?? MORALE_START;
  const striking = (c.strike ?? 0) > 0;
  const line = lineCondition(game, railroad);
  const weakest = (Object.keys(line.parts) as LinePart[]).reduce((a, b) => (line.parts[b] < line.parts[a] ? b : a));
  return (
    <dl className="fin-tiles exec-summary">
      <Tile label="Revenue" value={formatDollarsCompact(t.gross)} sub="Last 12 months" />
      <Tile label="Expenses" value={formatDollarsCompact(t.expenses)} sub="Running and upkeep" />
      <Tile label="Net" value={formatDollarsCompact(t.net)} tone={t.net < 0 ? 'down' : undefined} sub="After interest" />
      <Tile label="Share price" value={`${cur()}${c.price.toFixed(2)}`} sub={`Par ${cur()}${PAR}`} />
      <Tile label="Earnings a share" value={`${cur()}${earningsPerShare(c).toFixed(2)}`} tone={earningsPerShare(c) < 0 ? 'down' : undefined} sub="Last 12 months" />
      <Tile label="Dividend" value={c.dividend > 0 ? `${cur()}${c.dividend.toFixed(2)}` : 'None'} sub={c.dividend > 0 && c.price > 0 ? `${formatPct(c.dividend / c.price)} yield` : 'Nothing paid'} />
      <Tile label="Market value" value={formatDollarsCompact(c.shares * c.price)} sub={`${c.shares.toLocaleString('en-US')} shares`} />
      <Tile label="Operating ratio" value={t.gross > 0 ? formatPct(ratio, 0) : '—'} tone={ratio > 1 ? 'down' : undefined} sub="Expenses to gross" />
      <Tile label="Rates" value={`${Math.round(relativeRate(game, railroad) * 100)}%`} sub="Of the standard tariff" />
      <Tile label={floating > 0 ? 'Floating debt' : 'Cash in hand'} value={formatDollarsCompact(floating > 0 ? floating : c.treasury)} tone={floating > 0 ? 'down' : undefined} sub={floating > 0 ? 'At 10% a year' : undefined} />
      <Tile label="Debt" value={formatDollarsCompact(debt)} sub={debt > 0 ? `${formatDollarsCompact(c.bonds)} in bonds${floating > 0 ? `, ${formatDollarsCompact(floating)} floating` : ''}` : 'None'} />
      <Tile label="Interest" value={formatDollarsCompact(t.interest)} sub={c.bonds > 0 ? `Bonds at ${formatPct(c.bondInterest / c.bonds, 1)}` : 'Last 12 months'} />
      <Tile label="Employee mood" value={striking ? 'On strike' : moraleWord(morale)} tone={striking || morale < 0.45 ? 'down' : undefined} sub={`${Math.round(morale * 100)} of 100`} />
      <Tile label="Line condition" value={`${Math.round(line.score * 100)} of 100`} tone={line.score < 0.6 ? 'down' : undefined} sub={line.parts[weakest] >= 0.99 ? 'Everything first class' : `Weakest: ${LINE_PART_LABEL[weakest]}, ${Math.round(line.parts[weakest] * 100)}`} />
      <Tile label="Late trains" value={late > 0 ? `${Math.round(late * 100)}%` : 'On time'} tone={late > 0 ? 'down' : undefined} sub={late > 0 ? 'On average, from crowding' : 'No division overcrowded'} />
    </dl>
  );
}

const LINE_PART_LABEL: Record<LinePart, string> = { track: 'track', engines: 'engines', cars: 'cars', shops: 'shops and stations', rails: 'rails' };

/** Traffic in thousands, to keep the column narrow. */
const kilo = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : Math.round(n).toLocaleString('en-US'));

type RailTab = 'overview' | 'management' | 'labor' | 'backroom' | 'finances' | 'traffic' | 'property' | 'log';

/** Second tracks and steel for the stretches the line has. */
export function LineUpgrades({ network, game, railroad, act, terms }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; terms?: ContractTerms }) {
  const rr = network.railroads.get(railroad)!;
  const city = (id: string) => network.cities.get(id)!.name;
  return (
    <>
      <h3>Improve the Line<Help topic="improve" /></h3>
      <p className="quiet small">With the {rr.short}'s engines and cars a single track fills up at about {Math.round((SINGLE_CAPACITY * plantOf(game, railroad).capacity) / 1000).toLocaleString('en-US')} thousand tons and passengers a month; heavier engines and bigger cars carry more on the same track. Past that, trains wait on the sidings: freight runs late and shippers go elsewhere, running costs climb, and missed meets bring head-on collisions. A second track triples what a division carries. Steel rails last three times as long as iron and cut upkeep by 40%. The work is paid from the treasury as it goes.</p>
      {rr.segments.length === 0 && <p className="quiet small">No track to improve yet.</p>}
      <ul className="plain upgrades">
        {rr.segments.map((s) => {
          return (
            <li key={`${s.from}-${s.to}`}>
              <div><strong>{city(s.from)} to {city(s.to)}</strong><span className="quiet"> · {s.miles} miles, {s.double ? 'double' : 'single'}, {s.rail === 'steel' ? 'steel' : 'iron'}, </span><span className={segmentLoad(game.density, railroad, s, plantOf(game, railroad).capacity) >= 1 ? 'down' : 'quiet'}>load {loadWord(segmentLoad(game.density, railroad, s, plantOf(game, railroad).capacity))}</span></div>
              <div className="pool-actions"><UpgradeButtons game={game} railroad={railroad} s={s} act={act} terms={terms} withCost /></div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The second-track and steel buttons for one division, each with its cost in the tooltip. */
function UpgradeButtons({ game, railroad, s, act, terms, withCost = false }: { game: RailGameState; railroad: string; s: Segment; act: (a: RailAction) => void; terms?: ContractTerms; withCost?: boolean }) {
  const factor = termsFactor(terms);
  const how = terms ? termsAction(terms) : {};
  const kinds: Upgrade[] = ['double', 'steel'];
  return (
    <span className="icon-row">
      {kinds.map((k) => {
        const done = (k === 'double' && s.double) || (k === 'steel' && s.rail === 'steel');
        if (done) return null;
        const problem = upgradeProblem(game, railroad, s.from, s.to, k);
        const going = !!problem && problem.includes('under way');
        const cost = formatDollars(Math.round((upgradeQuote(game, railroad, s.from, s.to, k) * factor) / 1000) * 1000);
        const what = k === 'double' ? 'Lay a second track' : 'Relay with steel rails';
        const why = k === 'double' ? 'triples what the division carries' : 'lasts three times as long and cuts upkeep';
        return (
          <IconButton key={k} icon={k === 'double' ? 'double' : 'steel'} className={going ? 'under-way' : ''} disabled={!!problem} label={`${what}, ${cost}`}
            tip={going ? `${what}: under way` : problem ?? `${what}: ${cost}, ${why}`} text={withCost ? `${k === 'double' ? 'Second track' : 'Steel'} ${cost}` : undefined}
            onClick={() => act({ type: 'upgrade', railroad, from: s.from, to: s.to, kind: k, ...how })} />
        );
      })}
    </span>
  );
}

const INDUSTRY_WORKS: Record<string, string> = { oil: 'oil wells', coal: 'coal mines', iron: 'iron works', lumber: 'sawmills', salt: 'salt works', stockyards: 'stockyards' };

/** Yards, shops, bridges and wharves along the line. */
function Infrastructure({ network, game, railroad, onSelect }: { network: Network; game: RailGameState; railroad: string; onSelect: (s: Selection) => void }) {
  const built = facilitiesOf(game, railroad);
  const rr = network.railroads.get(railroad)!;
  const served = citiesServed(rr);
  const degree = (id: string) => rr.segments.filter((s) => s.from === id || s.to === id).length;
  const items: { city: string; what: string }[] = [];
  for (const id of served) {
    const c = network.cities.get(id)!;
    const ends = degree(id) === 1;
    const junction = railroadsAt(network, id).length >= 3;
    if (ends || c.population >= 60_000) items.push({ city: id, what: c.population >= 60_000 ? 'Terminal, freight yard and engine shops' : 'Freight yard and engine house' });
    else if (junction) items.push({ city: id, what: 'Junction with interchange tracks' });
    if (c.port === 'lake') items.push({ city: id, what: 'Grain elevators and lake docks' });
    if (c.port === 'sea') items.push({ city: id, what: 'Piers and ferry slips' });
    if (c.port === 'river') items.push({ city: id, what: 'River wharves' });
    if (c.industry) items.push({ city: id, what: `Sidings to the ${INDUSTRY_WORKS[c.industry]}` });
  }
  const bridges = rr.segments.flatMap((s) => bridgesFor(network.cities.get(s.from)!, network.cities.get(s.to)!).map((b) => ({ s, b })));
  const crossings = crossingsOf(game, railroad, network);
  return (
    <>
      {built.length > 0 && (
        <>
          <h3>Works Built by the Company<Help topic="works" /></h3>
          <ul className="plain">
            {built.map((f) => (
              <li key={`${f.city}-${f.kind}`}><button className="link" onClick={() => onSelect({ kind: 'city', id: f.city })}>{network.cities.get(f.city)!.name}</button><span className="quiet"> · {WORKS[f.kind].label}</span></li>
            ))}
          </ul>
        </>
      )}
      <h3>Yards, Shops and Stations<Help topic="infrastructure" /></h3>
      {items.length === 0 ? <p className="quiet small">Nothing built yet.</p> : (
        <ul className="plain">
          {items.map((i, n) => (
            <li key={n}><button className="link" onClick={() => onSelect({ kind: 'city', id: i.city })}>{network.cities.get(i.city)!.name}</button><span className="quiet"> · {i.what}</span></li>
          ))}
        </ul>
      )}
      <h3>Bridges</h3>
      {bridges.length === 0 ? <p className="quiet small">The line crosses no major river.</p> : (
        <ul className="plain crossing-list">
          {bridges.map(({ s, b }) => {
            const x = crossings.find((k) => k.river === b.name && ((k.from === s.from && k.to === s.to) || (k.from === s.to && k.to === s.from)));
            return (
              <li key={`${s.from}-${s.to}-${b.name}`}>Over the {b.name}<span className="quiet">, between {network.cities.get(s.from)!.name} and {network.cities.get(s.to)!.name}</span>{x && <span className={x.out ? 'out' : 'quiet'}> · {crossingState(x)}</span>}</li>
            );
          })}
        </ul>
      )}
      <p className="quiet small">{doubleTrackMiles(rr).toLocaleString('en-US')} of {routeMiles(rr).toLocaleString('en-US')} miles are double track; {rr.segments.filter((s) => s.rail === 'steel').reduce((a, s) => a + s.miles, 0).toLocaleString('en-US')} miles are laid with steel.</p>
    </>
  );
}

/** The road's traffic in tiles: what it carried, what it earned, and how full its busiest division runs. */
function TrafficTiles({ game, network, railroad }: { game: RailGameState; network: Network; railroad: string }) {
  const c = game.companies[railroad]!;
  const rr = network.railroads.get(railroad)!;
  const year = c.results.slice(-12);
  const tonMiles = year.reduce((s, r) => s + r.tonMiles, 0);
  const paxMiles = year.reduce((s, r) => s + r.passengerMiles, 0);
  const gross = year.reduce((s, r) => s + r.gross, 0);
  const miles = routeMiles(rr);
  const loads = rr.segments.map((s) => ({ s, load: segmentLoad(game.density, railroad, s, plantOf(game, railroad).capacity) }));
  const busiest = loads.reduce<{ s: Segment; load: number } | null>((a, b) => (!a || b.load > a.load ? b : a), null);
  const late = roadDelay(game.density, rr, plantOf(game, rr.id).capacity);
  const city = (id: string) => network.cities.get(id)!.name;
  return (
    <>
      <h3>Traffic, 12 Months</h3>
      <dl className="fin-tiles">
        <Tile label="Freight" value={`${Math.round(tonMiles / 1e6).toLocaleString('en-US')}M`} sub="ton-miles" />
        <Tile label="Passengers" value={`${Math.round(paxMiles / 1e6).toLocaleString('en-US')}M`} sub="passenger-miles" />
        <Tile label="Gross a mile" value={miles > 0 ? formatDollarsCompact(gross / miles) : '—'} sub={`${formatDollarsCompact(gross)} in all`} />
        <Tile label="Divisions" value={String(rr.segments.length)} sub={`${miles.toLocaleString('en-US')} miles`} />
        <Tile label="Busiest" value={busiest ? `${Math.round(busiest.load * 100)}% full` : '—'} tone={busiest && busiest.load >= 1 ? 'down' : undefined} sub={busiest ? `${city(busiest.s.from)} – ${city(busiest.s.to)}` : 'No track'} />
        <Tile label="Trains late" value={late > 0 ? `${Math.round(late * 100)}%` : 'On time'} tone={late > 0 ? 'down' : undefined} sub={late > 0 ? 'on average, from crowding' : undefined} />
      </dl>
    </>
  );
}

/** The road's plant in tiles: its track, its rails, its works and its bridges. */
function PropertyTiles({ game, network, railroad }: { game: RailGameState; network: Network; railroad: string }) {
  const c = game.companies[railroad]!;
  const rr = network.railroads.get(railroad)!;
  const miles = routeMiles(rr);
  const steel = rr.segments.filter((s) => s.rail === 'steel').reduce((a, s) => a + s.miles, 0);
  const bridges = rr.segments.reduce((n, s) => n + bridgesFor(network.cities.get(s.from)!, network.cities.get(s.to)!).length, 0);
  const building = game.projects.filter((p) => p.railroad === railroad);
  return (
    <>
      <h3>The Property</h3>
      <dl className="fin-tiles">
        <Tile label="Miles of road" value={miles.toLocaleString('en-US')} sub={GAUGE_LABEL[rr.gauge]} />
        <Tile label="Double track" value={`${doubleTrackMiles(rr).toLocaleString('en-US')} mi`} sub={miles > 0 ? `${Math.round((doubleTrackMiles(rr) / miles) * 100)}% of the line` : undefined} />
        <Tile label="Steel rails" value={`${steel.toLocaleString('en-US')} mi`} sub={miles > 0 ? `${Math.round((steel / miles) * 100)}% of the line` : undefined} />
        <Tile label="Track and engines" value={`${Math.round(c.condition * 100)} of 100`} tone={c.condition < 0.55 ? 'down' : undefined} />
        <Tile label="Works built" value={String(facilitiesOf(game, railroad).length)} sub={`${bridges} major bridge${bridges === 1 ? '' : 's'}`} />
        <Tile label="Under way" value={building.length ? `${building.length} job${building.length === 1 ? '' : 's'}` : 'Nothing'} sub={building.length ? `${formatDollarsCompact(building.reduce((s, p) => s + p.cost - p.spent, 0))} to spend` : undefined} />
      </dl>
    </>
  );
}

/** Where the year's money came from, by kind of traffic. */
function MoneyMix({ company: c }: { company: CompanyState }) {
  const mix = SOURCES.map((k) => ({ k, v: c.results.slice(-12).reduce((s, r) => s + r.revenue[k], 0) }));
  const mixTotal = mix.reduce((s, m) => s + m.v, 0) || 1;
  return (
    <>
      <h3>Where the Money Comes From</h3>
      <ul className="plain mix">
        {mix.filter((m) => m.v > 0).map((m) => (
          <li key={m.k}>
            <span className="mix-label">{SOURCE_LABEL[m.k]}</span>
            <span className="mix-bar"><span style={{ width: `${(m.v / mixTotal) * 100}%` }} /></span>
            <span className="mix-value">{formatDollarsCompact(m.v)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The road's divisions as a sheet: one row a stretch of track, with what it carries and how full it runs. */
function Divisions({ network, game, railroad, mine, act, link }: {
  network: Network; game: RailGameState; railroad: string; mine: boolean; act: (a: RailAction) => void; link: (s: Selection, text: string) => ReactNode;
}) {
  const rr = network.railroads.get(railroad)!;
  const cap = plantOf(game, railroad).capacity;
  const late = roadDelay(game.density, rr, cap);
  const rows = rr.segments.map((s) => ({ s, traffic: segmentDensity(game.density, railroad, s), load: segmentLoad(game.density, railroad, s, cap) }));
  const miles = rows.reduce((a, r) => a + r.s.miles, 0);
  const busiest = rows.reduce((a, r) => Math.max(a, r.load), 0);
  const city = (id: string) => network.cities.get(id)!.name;
  return (
    <>
      <h3>Divisions<Help topic="divisions" /></h3>
      {late > 0 && <p className="down small">Crowding makes the road's trains {Math.round(late * 100)}% late on average, which costs it traffic and running expenses.</p>}
      {rows.length === 0 ? <p className="quiet small">No track laid yet.</p> : (
        <div className="table-scroll sheet-scroll">
          <table className="sheet divisions">
            <thead>
              <tr>
                <th scope="col">Division</th>
                <th scope="col" className="num" data-tip="Miles">Mi</th>
                <th scope="col" data-tip="Single or double track">Track</th>
                <th scope="col" data-tip="Iron or steel rails">Rails</th>
                <th scope="col" className="num" data-tip="Stations between the two ends">Stops</th>
                <th scope="col" className="num" data-tip="Tons and passengers carried last month">Traffic</th>
                <th scope="col" className="num" data-tip={`How full the track is. With this road's engines and cars a single track carries about ${kilo(SINGLE_CAPACITY * cap)} a month, a double track three times that`}>Full</th>
                {mine && <th scope="col"><span className="sr-only">Improve</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, traffic, load }) => (
                <tr key={`${s.from}-${s.to}`}>
                  <th scope="row" className="div-name">{s.junction ? <span data-tip={`A spur from the ${city(s.junction.on[0])} and ${city(s.junction.on[1])} line, ${Math.min(...s.junction.along)} miles out of ${city(s.from)}`}>Spur</span> : link({ kind: 'city', id: s.from }, city(s.from))} – {link({ kind: 'city', id: s.to }, city(s.to))}</th>
                  <td className="num">{s.miles}</td>
                  <td className={s.double ? '' : 'quiet'}>{s.double ? 'Double' : 'Single'}</td>
                  <td className={s.rail === 'steel' ? '' : 'quiet'}>{s.rail === 'steel' ? 'Steel' : 'Iron'}</td>
                  <td className="num" data-tip={[s.towns && !s.stops?.length ? 'By way of the towns' : '', s.hamlets ? `Sidings at ${s.hamlets} hamlets` : ''].filter(Boolean).join('; ') || undefined}>{s.stops?.length ?? 0}</td>
                  <td className="num">{kilo(traffic)}</td>
                  <td className={`num div-load${load >= 1 ? ' down' : ''}`} data-tip={loadWord(load)}>{Math.round(load * 100)}%</td>
                  {mine && <td className="div-improve"><UpgradeButtons game={game} railroad={railroad} s={s} act={act} /></td>}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{rows.length} division{rows.length === 1 ? '' : 's'}</th>
                <td className="num">{miles.toLocaleString('en-US')}</td>
                <td>{doubleTrackMiles(rr).toLocaleString('en-US')} dbl</td>
                <td>{rr.segments.filter((s) => s.rail === 'steel').reduce((a, s) => a + s.miles, 0).toLocaleString('en-US')} steel</td>
                <td className="num">{rows.reduce((a, r) => a + (r.s.stops?.length ?? 0), 0)}</td>
                <td className="num">{kilo(rows.reduce((a, r) => a + r.traffic, 0))}</td>
                <td className={`num${busiest >= 1 ? ' down' : ''}`} data-tip="The busiest division">{Math.round(busiest * 100)}%</td>
                {mine && <td />}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </>
  );
}

/** The largest flows over the road last month. */
function TopFlows({ company: c, network, onSelect }: { company: CompanyState; network: Network; onSelect: (s: Selection) => void }) {
  return c.topFlows.length > 0 ? (
    <>
      <h3>Biggest Traffic Last Month</h3>
      <ul className="plain">
        {c.topFlows.map((f) => (
          <li key={`${f.from}-${f.to}-${f.freight}`}>
            <button className="link" onClick={() => onSelect({ kind: 'city', id: f.from })}>{network.cities.get(f.from)!.name}</button> to{' '}
            <button className="link" onClick={() => onSelect({ kind: 'city', id: f.to })}>{network.cities.get(f.to)!.name}</button>
            <span className="quiet"> · {FREIGHT_LABEL[f.freight].toLowerCase()}, {Math.round(f.volume).toLocaleString('en-US')} {f.freight === 'passengers' ? 'passengers' : 'tons'}, {formatDollarsCompact(f.revenue)}</span>
          </li>
        ))}
      </ul>
    </>
  ) : <p className="quiet small">No through traffic yet.</p>;
}

/** The road's story before and beyond the game: who built it, when, and what came of it. */
function CompanyHistory({ network, railroad }: { network: Network; railroad: string }) {
  const rr = network.railroads.get(railroad)!;
  const h = historyOf(railroad, rr.name);
  return (
    <details className="company-history">
      <summary>Company History</summary>
      <p className="small">{rr.blurb}</p>
      {h ? (
        <>
          {h.founders && <p className="small"><span className="label">Founders</span> {h.founders}</p>}
          <ol className="plain history-dates small">
            {h.milestones.map(([year, text]) => <li key={`${year}-${text.slice(0, 12)}`}><time>{year}</time><span>{text}</span></li>)}
          </ol>
        </>
      ) : <p className="quiet small">Chartered {rr.chartered}. Its history is still being written, by you.</p>}
    </details>
  );
}

function RatesLine({ game, railroad, network, onSelect }: { game: RailGameState; railroad: string; network: Network; onSelect: (s: Selection) => void }) {
  const rel = relativeRate(game, railroad);
  const pool = poolOf(game, railroad);
  const others = pool?.members.filter((m) => m !== railroad) ?? [];
  return (
    <p className="small rates-line">
      Rates at <strong>{Math.round(rel * 100)}%</strong> of the standard tariff
      {pool ? <>, pooled with the {others.map((m, i) => <span key={m}>{i > 0 && ', '}<button className="link road-link" onClick={() => onSelect({ kind: 'railroad', id: m })}>{network.railroads.get(m)!.short}</button></span>)}</> : rel < 0.9 ? ', in a rate war' : ''}.
    </p>
  );
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A consolidation on the calendar that this road is down to join, and for a road you run, the choice to keep it out. */
function JoiningNote({ game, railroad, mine, act }: { game: RailGameState; railroad: string; mine: boolean; act: (a: RailAction) => void }) {
  const coming = comingFor(game, railroad);
  if (!coming) return null;
  const { consolidation: c, premium } = coming;
  const out = staysOut(game, c, railroad);
  const paid = premium > 0 ? `a premium of ${Math.round(premium * 100)}% on par, in ${c.premiumIn === 'bonds' ? 'its bonds' : 'new shares'}` : 'no premium';
  return (
    <p className="small">
      <strong>{out ? 'Staying out.' : 'Joining.'}</strong> Down to join the {c.name} in {MONTH[c.month - 1]} {c.year}: a share of it for every share at par, and {paid}.
      {mine && (
        <>
          {' '}
          <button className="link" disabled={game.finished} onClick={() => act({ type: 'stayOut', consolidation: c.id, railroad, out: !out })}>
            {out ? 'Bring it in' : 'Keep it out'}
          </button>
        </>
      )}
    </p>
  );
}

export function Swatch({ color }: { color: string }) {
  return <span className="swatch" style={{ background: color }} aria-hidden="true" />;
}

/** What a city sends of a freight now against its figures at the opening, by its own growth and trade. */
function shipsNow(game: RailGameState, city: string, f: Freight): number {
  return (trafficGrowth(game)?.[city] ?? 1) * (tradeMix(game)?.[city]?.[f] ?? 1);
}

/** Where a city's new people are coming from this year. */
function CityGrowth({ game, city }: { game: RailGameState; city: string }) {
  if (!game.cityGrowth) return null;
  const p = growthParts(game, city);
  const reach = p.access === undefined ? null : p.access >= 1 ? `Reach to markets ${Math.round((p.access - 1) * 100)}% better than when the railroad came` : `Reach to markets ${Math.round((1 - p.access) * 100)}% worse than when the railroad came`;
  const pct = (r: number) => `${r >= 0 ? '' : '\u2212'}${(Math.round(Math.abs(r) * 1000) / 10).toFixed(1)}%`;
  const gb = game.scenarioId === 'railway-mania-1844';
  const rows: [string, number][] = [
    ['Births over deaths', p.natural],
    [gb ? 'Irish and other newcomers' : 'Immigrants', p.immigrants],
    [p.settlers < 0 ? 'People moving away' : gb ? 'Country people coming to town' : 'Settlers from the East and the farms', p.settlers],
    [p.railroads >= 0 ? 'Drawn by its railroads and their reach to markets' : 'Lost for want of railroads, or by dear ones', p.railroads],
    [p.works >= 0 ? 'Hands coming to its works, with their families' : 'Hands leaving works that have closed', p.works],
    ['Fortune seekers after the strike', p.rush],
  ];
  return (
    <>
      <h3>Growth This Year<Help topic="cityGrowth" /></h3>
      <ul className="plain">
        {rows.filter(([, r]) => Math.abs(r) >= 0.0005).map(([what, r]) => (
          <li key={what}>{what}<span className="quiet"> · {pct(r)}</span></li>
        ))}
        <li><strong>In all</strong><span className="quiet"> · {pct(p.total)} a year{growthMode(game) === 'random' ? ', by its own fortunes' : ''}</span></li>
      </ul>
      {reach && <p className="quiet small">{reach}.</p>}
    </>
  );
}

/** A road window's own tools, in its title bar: go to the road in a drawer, or pin it to a number key. */
export function RoadTools({ network, game, railroad, goTo }: {
  network: Network; game: RailGameState; railroad: string; goTo: (drawer: Drawer, road: string, tab?: BuildTab) => void;
}) {
  const keys = useHotkeys();
  const rr = network.railroads.get(railroad);
  if (!rr) return null;
  const c = game.companies[railroad];
  const isMine = c?.controller === 'player' && c.receivership === 0;
  const pinned = keyOf(keys, { kind: 'railroad', id: railroad });
  const free = freeDigit(keys);
  return (
    <>
      <button type="button" aria-label={`${rr.short} shares`} data-tip={`Buy or sell ${rr.short} shares`} onClick={() => goTo('railroads', railroad)}><Icon name="stock" size={14} /></button>
      <button type="button" aria-label={`Build for the ${rr.short}`} aria-disabled={!isMine || undefined} data-tip={isMine ? `Build track, stations and works for the ${rr.short}` : 'Only a road you run can build'} onClick={() => isMine && goTo('construction', railroad, 'track')}><Icon name="shovel" size={14} /></button>
      <button type="button" aria-label={`Politics for the ${rr.short}`} data-tip={`Charters and lobbying in the states the ${rr.short} runs through`} onClick={() => goTo('politics', railroad)}><Icon name="lobby" size={14} /></button>
      <button type="button" className={`pin-main${pinned ? ' pinned' : ''}`} aria-label={pinned ? `Unpin from key ${pinned}` : 'Pin to a number key'} aria-disabled={(!pinned && !free) || undefined}
        data-tip={pinned ? `Pinned to key ${pinned}: click to unpin` : free ? `Pin to key ${free}, on the dock` : 'Every number key is taken: choose one from the arrow'}
        onClick={() => { if (pinned) assignKey(pinned, null); else if (free) assignKey(free, { kind: 'railroad', id: railroad }); }}>
        {pinned ? <span className="pin-digit">{pinned}</span> : <Icon name="pin" size={14} />}
      </button>
      <PinPicker network={network} railroad={railroad} pinned={pinned} />
    </>
  );
}

/** The arrow beside the pin: choose which number key the road goes on, if not the one it would be given. */
function PinPicker({ network, railroad, pinned }: { network: Network; railroad: string; pinned: string }) {
  const keys = useHotkeys();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', esc, true); };
  }, [open]);
  const rr = network.railroads.get(railroad)!;
  const holder = (d: string) => {
    const t = keys[d];
    if (!t) return '';
    if (t.kind === 'railroad') return network.railroads.get(t.id)?.short ?? t.id;
    return 'a share list view';
  };
  return (
    <span className="pin-pick" ref={box} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <button type="button" className="pin-arrow" aria-haspopup="menu" aria-expanded={open} aria-label="Choose a number key" data-tip="Choose which number key to pin it to" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 8 8" width="8" height="8" aria-hidden="true"><path d="M1 2.5 4 5.5 7 2.5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
      </button>
      {open && (
        <div className="pin-menu" role="menu" aria-label={`Pin the ${rr.short} to a key`}>
          <p className="pin-menu-head">Pin the {rr.short} to</p>
          {DIGITS.map((d) => {
            const here = d === pinned;
            const who = holder(d);
            return (
              <button key={d} type="button" role="menuitem" className={here ? 'on' : ''}
                onClick={() => { assignKey(d, here ? null : { kind: 'railroad', id: railroad }); setOpen(false); }}>
                <span className="pin-menu-key">{d}</span>
                <span className="pin-menu-who">{here ? 'Pinned here: unpin' : who ? `In place of ${who}` : 'Free'}</span>
              </button>
            );
          })}
        </div>
      )}
    </span>
  );
}

/** Everything the papers have said about the road, newest first, a month at a time. */
function RoadLogList({ game, railroad }: { game: RailGameState; railroad: string }) {
  const [all, setAll] = useState(false);
  const log = roadLog(game, railroad);
  if (!log.length) return <p className="quiet small">Nothing has happened to the road yet that the papers thought worth a line.</p>;
  const shown = all ? log : log.slice(0, 30);
  const months: { key: string; label: string; items: typeof log }[] = [];
  for (const e of shown) {
    const key = `${e.year}-${e.month}`;
    const last = months[months.length - 1];
    if (last?.key === key) last.items.push(e);
    else months.push({ key, label: `${MONTH_NAMES[e.month - 1]} ${e.year}`, items: [e] });
  }
  return (
    <div className="road-log">
      {months.map((m) => (
        <section key={m.key}>
          <h3 className="label">{m.label}</h3>
          <ul className="plain">
            {m.items.map((e, k) => <li key={k} className={`small log-${e.kind}`}>{e.day ? <span className="quiet">{e.day}. </span> : null}{e.text}</li>)}
          </ul>
        </section>
      ))}
      {log.length > shown.length && <button type="button" className="link small" onClick={() => setAll(true)}>Show all {log.length} entries</button>}
    </div>
  );
}
