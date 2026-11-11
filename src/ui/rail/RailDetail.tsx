import { placeKind } from '../../sim/rail/towns';
import { Help, IconButton } from './Icons';
import { facilitiesOf, WORKS } from '../../sim/rail/works';
import { useState, type ReactNode } from 'react';
import { bridgesFor, type Upgrade } from '../../sim/rail/building';
import { delayAt, densityKey, roadDelay, segmentLoad } from '../../sim/rail/operations';

/** A division's load as a short phrase, for the tables. */
function loadWord(load: number): string {
  const pct = `${Math.round(load * 100)}%`;
  if (load >= 1) return `${pct}, trains ${Math.round(delayAt(load) * 100)}% late`;
  if (load >= 0.85) return `${pct}, nearly full`;
  return pct;
}
import { citiesServed, doubleTrackMiles, neighbours, railroadsAt, routeMiles, type Network } from '../../sim/rail/network';
import type { RevenueSource } from '../../sim/rail/operations';
import { earningsPerShare, MONTH_NAMES, PAR, operatingRatio, trailing, upgradeProblem, upgradeQuote, type CompanyState, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { ControlPanel } from './ControlPanel';
import { KeyPicker } from './KeyPicker';
import { baronActivity, poolOf, relativeRate } from '../../sim/rail/rivals';
import { FREIGHT_LABEL, VOLUME_SCALE } from '../../sim/rail/traffic';
import type { Freight, Segment } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { baronColor, GAUGE_LABEL, type Selection } from './selection';
import { MergerDesk } from './CorporateDesk';
import { BondLedger } from './BondLedger';
import { SHELL_MARKUPS } from '../../sim/rail/building';
import type { Drawer } from './alerts';
import type { BuildTab } from './ConstructionMenu';

interface Props {
  network: Network;
  game: RailGameState;
  selection: Selection;
  onSelect: (s: Selection) => void;
  act: (a: RailAction) => void;
  /** Open one of the drawers on the left at this road. */
  goTo?: (drawer: Drawer, road: string, tab?: BuildTab) => void;
}

const SOURCE_LABEL: Record<RevenueSource, string> = { ...FREIGHT_LABEL, local: 'Local traffic' };
const SOURCES: RevenueSource[] = ['passengers', 'grain', 'livestock', 'coal', 'merchandise', 'local'];

/** The side panel for whatever is picked on the map. */
export function RailDetail({ network, game, selection, onSelect, act, goTo }: Props) {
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
        <p className="label">{placeKind(city) === 'city' ? 'City' : 'Town'}, {city.state}</p>
        <h2>{city.name}</h2>
        {city.note && <p>{city.note}</p>}
        <Facts rows={[
          ['Population, 1860', city.population.toLocaleString('en-US')],
          ['Kind of place', placeKind(city) === 'city' ? 'A city with industry, banks and the merchandise trade' : city.industry ? 'A town, with its own industry' : 'A town: some mills and shops, and the farm trade'],
          ['Port', city.port ? { sea: 'Seaport', lake: 'Lake port', river: 'River port' }[city.port] : 'None'],
          ['Railroads', lines.length ? String(lines.length) : 'No railroads serve this area'],
          ...(city.industry ? [['Industry', { oil: 'Oil wells', coal: 'Coal mines', iron: 'Iron works', lumber: 'Sawmills', salt: 'Salt works', stockyards: 'Stockyards and packing houses' }[city.industry]] as [string, string]] : []),
          ...(city.water ? [['Boats', { lakes: 'Lake steamers in the open season', canal: 'Canal boats in the open season', river: 'River boats', ohio: 'Ohio and Mississippi steamboats' }[city.water]] as [string, string]] : []),
        ]} />
        {city.ships && (
          <>
            <h3>{lines.length ? 'Sends by Rail Each Year' : 'Would Send by Rail Each Year'}</h3>
            <ul className="plain">
              {(Object.entries(city.ships) as [Freight, number][]).map(([f, v]) => (
                <li key={f}>{FREIGHT_LABEL[f]}<span className="quiet"> · about {Math.round(v * VOLUME_SCALE[f]).toLocaleString('en-US')} thousand {f === 'passengers' ? 'passengers' : 'tons'}</span></li>
              ))}
            </ul>
          </>
        )}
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

  const isMine = controller === 'player' && company.receivership === 0;
  const tabs: { id: RailTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    ...(isMine ? [{ id: 'management' as const, label: 'Management' }] : []),
    { id: 'finances', label: 'Finances' },
    { id: 'cargo', label: 'Cargo' },
    { id: 'divisions', label: 'Divisions' },
    ...(isMine ? [{ id: 'upgrades' as const, label: 'Upgrades' }] : []),
    ...(isMine ? [{ id: 'merge' as const, label: 'Buy a road' }] : []),
    { id: 'infrastructure', label: 'Infrastructure' },
  ];
  const active = tabs.some((t) => t.id === tab) ? tab : 'overview';
  const t12 = trailing(company.results);

  return (
    <section className="panel rail-detail" aria-label={`${rr.name} details`}>
      <p className="label">Chartered {rr.chartered}</p>
      <h2><Swatch color={baronColor(network, controller)} />{rr.name}</h2>
      <nav className="detail-tabs" role="tablist" aria-label="Railroad report">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={active === t.id} className={active === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>
      {goTo && (
        <nav className="road-links" aria-label={`Go to the ${rr.short} elsewhere`}>
          <KeyPicker target={{ kind: 'railroad', id: rr.id }} />
          <button className="mini" onClick={() => goTo('railroads', rr.id)}>Buy or sell shares</button>
          {isMine && <button className="mini" onClick={() => goTo('construction', rr.id, 'track')}>Construction</button>}
        </nav>
      )}
      {active === 'overview' && (
        <>
          <p>{rr.blurb}</p>
          <Facts rows={[
            ['Controlled by', controller === 'player' ? 'You' : baron ? link({ kind: 'baron', id: baron.id }, baron.name) : 'An Independent Board'],
            ['Route', served.map((id) => network.cities.get(id)!.name).join(', ') || 'No track yet'],
            ['Miles of Road', `${miles.toLocaleString('en-US')}, ${doubleTrackMiles(rr).toLocaleString('en-US')} double`],
            [company.treasury < 0 ? 'Floating debt' : 'Cash in the treasury', <span className={company.treasury < 0 ? 'down' : ''}>{formatDollars(Math.abs(company.treasury))}</span>],
            ['Earnings, 12 months', `${formatDollars(t12.gross)} gross, ${formatDollars(t12.net)} net`],
            ['Share Price', `$${company.price.toFixed(2)}, ${company.dividend > 0 ? `paying $${company.dividend.toFixed(2)}` : 'No Dividend'}`],
            ['Track and Engines', `${Math.round(company.condition * 100)} out of 100`],
          ]} />
          <RatesLine game={game} railroad={rr.id} network={network} onSelect={onSelect} />
          <ControlPanel network={network} game={game} railroad={rr.id} act={act} part="ownership" onSelect={onSelect} />
        </>
      )}
      {active === 'management' && <ControlPanel network={network} game={game} railroad={rr.id} act={act} part="management" onSelect={onSelect} />}
      {active === 'finances' && (
        <>
          <h3>Capital<Help topic="capital" /></h3>
          <Facts rows={[
            ['Capital Stock', formatDollars(company.shares * PAR)],
            ['Bonded Debt', formatDollars(company.bonds)],
            ['Bond Interest', `${formatDollars(company.bondInterest)} per year`],
            [company.treasury < 0 ? 'Floating debt' : 'Cash in the treasury', <span className={company.treasury < 0 ? 'down' : ''}>{formatDollars(Math.abs(company.treasury))}</span>],
            ['Capital per mile', miles > 0 ? formatDollars((company.shares * PAR + company.bonds) / miles) : 'No track yet'],
            ['Spent on new track', formatDollars(company.invested)],
          ]} />
          <Finances company={company} />
          <BondLedger railroad={rr.id} company={company} mine={isMine} act={act} />
          <ControlPanel network={network} game={game} railroad={rr.id} act={act} part="finance" />
        </>
      )}
      {active === 'cargo' && <Cargo company={company} network={network} onSelect={onSelect} />}
      {active === 'divisions' && (
        <>
          <h3>Divisions<Help topic="divisions" /></h3>
          {roadDelay(game.density, rr) > 0 && <p className="down small">Crowding makes the road's trains {Math.round(roadDelay(game.density, rr) * 100)}% late on average, which costs it traffic and running expenses.</p>}
          {rr.segments.length === 0 && <p className="quiet small">No track laid yet.</p>}
          <table className="accounts divisions">
            <thead><tr><th>Division</th><th className="num" data-tip="Miles">Mi</th><th data-tip="Single or double track, iron or steel rails, and the stops between">Track</th><th className="num" data-tip="Tons and passengers carried last month">Traffic</th><th className="num" data-tip="How full the track is. A single track carries about 150,000 a month, a double track three times that">Full</th>{isMine && <th><span className="sr-only">Improve</span></th>}</tr></thead>
            <tbody>
              {rr.segments.map((s) => (
                <tr key={`${s.from}-${s.to}`}>
                  <td className="div-name">{link({ kind: 'city', id: s.from }, network.cities.get(s.from)!.name)} – {link({ kind: 'city', id: s.to }, network.cities.get(s.to)!.name)}</td>
                  <td className="num">{s.miles}</td>
                  <td className="div-track" data-tip={`${s.double ? 'Double' : 'Single'} track, ${s.rail === 'steel' ? 'steel' : 'iron'} rails${s.stops?.length ? `, ${s.stops.length} stop${s.stops.length === 1 ? '' : 's'} between` : s.towns ? ', by way of the towns' : ''}`}>{s.double ? 'Dbl' : 'Sgl'} · {s.rail === 'steel' ? 'steel' : 'iron'}{s.stops?.length ? ` · ${s.stops.length}` : ''}</td>
                  <td className="num">{kilo(game.density[densityKey(rr.id, s.from, s.to)] ?? 0)}</td>
                  <td className={`num div-load${segmentLoad(game.density, rr.id, s) >= 1 ? ' down' : ''}`}><span className="load-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, segmentLoad(game.density, rr.id, s) * 100)}%` }} /></span>{Math.round(segmentLoad(game.density, rr.id, s) * 100)}%</td>
                  {isMine && <td className="div-improve"><UpgradeButtons game={game} railroad={rr.id} s={s} act={act} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="quiet small">Gauge: {GAUGE_LABEL[rr.gauge]}.</p>
          {connections.length > 0 && (
            <>
              <h3>Meets Other Lines At</h3>
              <ul className="plain">
                {connections.map(({ cityId, others }) => (
                  <li key={cityId}>
                    <strong>{network.cities.get(cityId)!.name}:</strong>{' '}
                    {others.map((o, i) => (
                      <span key={o.id}>
                        {i > 0 && ', '}
                        {link({ kind: 'railroad', id: o.id }, o.short)}
                        {o.gauge !== rr.gauge && <span className="badge">break of gauge</span>}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      {active === 'upgrades' && <><LineUpgrades network={network} game={game} railroad={rr.id} act={act} /><p className="quiet small">New track, stations and other works are built from the Construction drawer.</p></>}
      {active === 'merge' && <MergerDesk network={network} game={game} railroad={rr.id} act={act} />}
      {active === 'infrastructure' && <Infrastructure network={network} game={game} railroad={rr.id} onSelect={onSelect} />}
    </section>
  );
}

/** Traffic in thousands, to keep the column narrow. */
const kilo = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : Math.round(n).toLocaleString('en-US'));

type RailTab = 'overview' | 'management' | 'finances' | 'cargo' | 'divisions' | 'upgrades' | 'merge' | 'infrastructure';

/** Second tracks and steel for the stretches the line has. */
export function LineUpgrades({ network, game, railroad, act, markup = '' }: { network: Network; game: RailGameState; railroad: string; act: (a: RailAction) => void; markup?: string }) {
  const factor = markup ? SHELL_MARKUPS[markup]! : 1;
  const rr = network.railroads.get(railroad)!;
  const city = (id: string) => network.cities.get(id)!.name;
  return (
    <>
      <h3>Improve the Line<Help topic="improve" /></h3>
      <p className="quiet small">A single track fills up at about 150,000 tons and passengers a month. Past that, trains wait on the sidings: freight runs late and shippers go elsewhere, running costs climb, and missed meets bring head-on collisions. A second track triples what a division carries. Steel rails last three times as long as iron and cut upkeep by 40%. The work is paid from the treasury as it goes.</p>
      {rr.segments.length === 0 && <p className="quiet small">No track to improve yet.</p>}
      <ul className="plain upgrades">
        {rr.segments.map((s) => {
          return (
            <li key={`${s.from}-${s.to}`}>
              <div><strong>{city(s.from)} to {city(s.to)}</strong><span className="quiet"> · {s.miles} miles, {s.double ? 'double' : 'single'}, {s.rail === 'steel' ? 'steel' : 'iron'}, </span><span className={segmentLoad(game.density, railroad, s) >= 1 ? 'down' : 'quiet'}>load {loadWord(segmentLoad(game.density, railroad, s))}</span></div>
              <div className="pool-actions"><UpgradeButtons game={game} railroad={railroad} s={s} act={act} markup={markup} factor={factor} withCost /></div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** The second-track and steel buttons for one division, each with its cost in the tooltip. */
function UpgradeButtons({ game, railroad, s, act, markup = '', factor = 1, withCost = false }: { game: RailGameState; railroad: string; s: Segment; act: (a: RailAction) => void; markup?: string; factor?: number; withCost?: boolean }) {
  const kinds: Upgrade[] = ['double', 'steel'];
  return (
    <span className="icon-row">
      {kinds.map((k) => {
        const done = (k === 'double' && s.double) || (k === 'steel' && s.rail === 'steel');
        if (done) return null;
        const problem = upgradeProblem(game, railroad, s.from, s.to, k);
        const going = !!problem && problem.includes('under way');
        const cost = formatDollars(Math.round(upgradeQuote(game, railroad, s.from, s.to, k) * factor));
        const what = k === 'double' ? 'Lay a second track' : 'Relay with steel rails';
        const why = k === 'double' ? 'triples what the division carries' : 'lasts three times as long and cuts upkeep';
        return (
          <IconButton key={k} icon={k === 'double' ? 'double' : 'steel'} className={going ? 'under-way' : ''} disabled={!!problem} label={`${what}, ${cost}`}
            tip={going ? `${what}: under way` : problem ?? `${what}: ${cost}, ${why}`} text={withCost ? `${k === 'double' ? 'Second track' : 'Steel'} ${cost}` : undefined}
            onClick={() => act({ type: 'upgrade', railroad, from: s.from, to: s.to, kind: k, ...(markup ? { markup } : {}) })} />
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
        <ul className="plain">
          {bridges.map(({ s, b }) => (
            <li key={`${s.from}-${s.to}-${b.name}`}>Over the {b.name}<span className="quiet">, between {network.cities.get(s.from)!.name} and {network.cities.get(s.to)!.name}</span></li>
          ))}
        </ul>
      )}
      <p className="quiet small">{doubleTrackMiles(rr).toLocaleString('en-US')} of {routeMiles(rr).toLocaleString('en-US')} miles are double track; {rr.segments.filter((s) => s.rail === 'steel').reduce((a, s) => a + s.miles, 0).toLocaleString('en-US')} miles are laid with steel.</p>
    </>
  );
}

function Finances({ company: c }: { company: CompanyState }) {
  const t = trailing(c.results);
  const last = c.results.at(-1);
  return (
    <>
      <h3>Last 12 Months</h3>
      <Facts rows={[
        ['Gross earnings', formatDollars(t.gross)],
        ['Working expenses', formatDollars(t.expenses)],
        ['Operating ratio', formatPct(operatingRatio(c.results))],
        ['Bond interest', formatDollars(t.interest)],
        ['Net earnings', <span className={t.net < 0 ? 'down' : ''}>{formatDollars(t.net)}</span>],
        ['Net a share', `$${earningsPerShare(c).toFixed(2)}`],
        ['Dividend', c.dividend > 0 ? `$${c.dividend.toFixed(2)} a year, ${formatPct(c.dividend / c.price)} at $${c.price.toFixed(2)}` : 'None'],
        ['Market value', formatDollars(c.shares * c.price)],
      ]} />
      <h3>Gross Earnings by Month</h3>
      <Sparkline values={c.results.map((r) => r.gross)} width={300} height={48} label="Gross earnings by month" />
      {last && <p className="quiet small">{MONTH_NAMES[last.month - 1]} {last.year}: {formatDollars(last.gross)} gross, {formatDollars(last.net)} net.</p>}
      <h3>Half-Yearly Accounts</h3>
      <div className="table-scroll">
        <table className="accounts">
          <thead>
            <tr><th>Half</th><th className="num">Gross</th><th className="num">Net</th><th className="num">A share</th><th className="num">Dividend</th></tr>
          </thead>
          <tbody>
            {[...c.accounts].reverse().slice(0, 8).map((a) => (
              <tr key={`${a.year}-${a.half}`}>
                <td>{a.half === 1 ? 'Jan–Jun' : 'Jul–Dec'} {a.year}</td>
                <td className="num">{formatDollarsCompact(a.gross)}</td>
                <td className={`num ${a.net < 0 ? 'down' : ''}`}>{formatDollarsCompact(a.net)}</td>
                <td className="num">${a.earningsPerShare.toFixed(2)}</td>
                <td className="num">${a.dividend.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Cargo({ company: c, network, onSelect }: { company: CompanyState; network: Network; onSelect: (s: Selection) => void }) {
  const mix = SOURCES.map((k) => ({ k, v: c.results.slice(-12).reduce((s, r) => s + r.revenue[k], 0) }));
  const mixTotal = mix.reduce((s, m) => s + m.v, 0) || 1;
  const year = c.results.slice(-12);
  const tonMiles = year.reduce((s, r) => s + r.tonMiles, 0);
  const paxMiles = year.reduce((s, r) => s + r.passengerMiles, 0);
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
      <Facts rows={[
        ['Through freight, 12 months', `${Math.round(tonMiles / 1e6).toLocaleString('en-US')} million ton-miles`],
        ['Passengers, 12 months', `${Math.round(paxMiles / 1e6).toLocaleString('en-US')} million passenger-miles`],
      ]} />
      {c.topFlows.length > 0 ? (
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
      ) : <p className="quiet small">No through traffic yet.</p>}
    </>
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

export function Swatch({ color }: { color: string }) {
  return <span className="swatch" style={{ background: color }} aria-hidden="true" />;
}
