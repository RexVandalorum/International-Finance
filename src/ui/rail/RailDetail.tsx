import type { ReactNode } from 'react';
import { citiesServed, doubleTrackMiles, neighbours, railroadsAt, routeMiles, type Network } from '../../sim/rail/network';
import type { RevenueSource } from '../../sim/rail/operations';
import { earningsPerShare, MONTH_NAMES, PAR, operatingRatio, trailing, type CompanyState, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { ControlPanel } from './ControlPanel';
import { baronActivity, poolOf, relativeRate } from '../../sim/rail/rivals';
import { FREIGHT_LABEL, VOLUME_SCALE } from '../../sim/rail/traffic';
import type { Freight } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { baronColor, GAUGE_LABEL, type Selection } from './selection';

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
  if (!selection) {
    return (
      <section className="panel rail-detail" aria-label="Details">
        <h2>The network in 1865</h2>
        <p className="quiet">Pick a city or a line on the map, or a railroad in the table, to see who runs it and what it is worth.</p>
        <Facts rows={[
          ['Railroads', String(network.scenario.railroads.length)],
          ['Miles of track', network.scenario.railroads.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital in stock', formatDollars(network.scenario.railroads.reduce((s, r) => s + game.companies[r.id]!.shares * PAR, 0))],
          ['Capital in bonds', formatDollars(network.scenario.railroads.reduce((s, r) => s + game.companies[r.id]!.bonds, 0))],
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
        <p className="label">{city.state}</p>
        <h2>{city.name}</h2>
        {city.note && <p>{city.note}</p>}
        <Facts rows={[
          ['Population, 1860', city.population.toLocaleString('en-US')],
          ['Port', city.port ? { sea: 'Seaport', lake: 'Lake port', river: 'River port' }[city.port] : 'None'],
          ['Railroads', lines.length ? String(lines.length) : 'None yet: a place to build to'],
          ...(city.industry ? [['Industry', { oil: 'Oil wells', coal: 'Coal mines', iron: 'Iron works', lumber: 'Sawmills', salt: 'Salt works', stockyards: 'Stockyards and packing houses' }[city.industry]] as [string, string]] : []),
          ...(city.water ? [['Boats', { lakes: 'Lake steamers in the open season', canal: 'Canal boats in the open season', river: 'River boats', ohio: 'Ohio and Mississippi steamboats' }[city.water]] as [string, string]] : []),
        ]} />
        {city.ships && (
          <>
            <h3>{lines.length ? 'Sends by rail each year' : 'Would send by rail each year'}</h3>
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
        <h3>Railroads serving {city.name}</h3>
        <ul className="plain">
          {lines.map((r) => (
            <li key={r.id}><Swatch color={baronColor(network, ctl(r.id))} />{link({ kind: 'railroad', id: r.id }, r.name)}</li>
          ))}
        </ul>
        <h3>Next stations</h3>
        <ul className="plain">
          {neighbours(network, city.id).map((n) => (
            <li key={n.city}>
              {link({ kind: 'city', id: n.city }, network.cities.get(n.city)!.name)}
              <span className="quiet"> · {n.miles} miles by {n.railroads.map((id) => network.railroads.get(id)!.short).join(' or ')}</span>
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
          ['Railroads controlled', String(lines.length)],
          ['Miles controlled', lines.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital controlled', formatDollars(lines.reduce((s, r) => s + game.companies[r.id]!.shares * PAR + game.companies[r.id]!.bonds, 0))],
          ['Ready money', formatDollars(game.baronCash[baron.id] ?? 0)],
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

  return (
    <section className="panel rail-detail" aria-label={`${rr.name} details`}>
      <p className="label">Chartered {rr.chartered}</p>
      <h2><Swatch color={baronColor(network, controller)} />{rr.name}</h2>
      <p>{rr.blurb}</p>
      <ControlPanel network={network} game={game} railroad={rr.id} act={act} />
      <RatesLine game={game} railroad={rr.id} network={network} />
      <Operations company={game.companies[rr.id]!} network={network} onSelect={onSelect} />
      <h3>The company</h3>
      <Facts rows={[
        ['Controlled by', controller === 'player' ? 'You' : baron ? link({ kind: 'baron', id: baron.id }, baron.name) : 'An independent board'],
        ['In 1865', rr.control],
        ['Route', served.map((id) => network.cities.get(id)!.name).join(', ')],
        ['Miles of road', miles.toLocaleString('en-US')],
        ['Double track', `${doubleTrackMiles(rr).toLocaleString('en-US')} miles`],
        ['Gauge', GAUGE_LABEL[rr.gauge]],
        ['Capital stock', formatDollars(company.shares * PAR)],
        ['Bonded debt', formatDollars(company.bonds)],
        [company.treasury < 0 ? 'Floating debt' : 'Cash in the treasury', <span className={company.treasury < 0 ? 'down' : ''}>{formatDollars(Math.abs(company.treasury))}</span>],
        ['Capital per mile', miles > 0 ? formatDollars((company.shares * PAR + company.bonds) / miles) : 'No track yet'],
      ]} />
      <h3>Track</h3>
      {rr.segments.length === 0 && <p className="quiet small">None laid yet.</p>}
      <ul className="plain">
        {rr.segments.map((s) => (
          <li key={`${s.from}-${s.to}`}>
            {link({ kind: 'city', id: s.from }, network.cities.get(s.from)!.name)} to {link({ kind: 'city', id: s.to }, network.cities.get(s.to)!.name)}
            <span className="quiet"> · {s.miles} miles{s.double ? ', double track' : ''}</span>
          </li>
        ))}
      </ul>
      {connections.length > 0 && (
        <>
          <h3>Meets other lines at</h3>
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
    </section>
  );
}

function Operations({ company: c, network, onSelect }: { company: CompanyState; network: Network; onSelect: (s: Selection) => void }) {
  const t = trailing(c.results);
  const mix = SOURCES.map((k) => ({ k, v: c.results.slice(-12).reduce((s, r) => s + r.revenue[k], 0) }));
  const mixTotal = mix.reduce((s, m) => s + m.v, 0) || 1;
  const last = c.results.at(-1);
  return (
    <>
      <h3>Last 12 months</h3>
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
      <h3>Where the money comes from</h3>
      <ul className="plain mix">
        {mix.filter((m) => m.v > 0).map((m) => (
          <li key={m.k}>
            <span className="mix-label">{SOURCE_LABEL[m.k]}</span>
            <span className="mix-bar"><span style={{ width: `${(m.v / mixTotal) * 100}%` }} /></span>
            <span className="mix-value">{formatDollarsCompact(m.v)}</span>
          </li>
        ))}
      </ul>
      <h3>Gross earnings by month</h3>
      <Sparkline values={c.results.map((r) => r.gross)} width={300} height={48} label="Gross earnings by month" />
      {last && <p className="quiet small">{MONTH_NAMES[last.month - 1]} {last.year}: {formatDollars(last.gross)} gross, {formatDollars(last.net)} net.</p>}
      {c.topFlows.length > 0 && (
        <>
          <h3>Biggest traffic last month</h3>
          <ul className="plain">
            {c.topFlows.slice(0, 5).map((f) => (
              <li key={`${f.from}-${f.to}-${f.freight}`}>
                <button className="link" onClick={() => onSelect({ kind: 'city', id: f.from })}>{network.cities.get(f.from)!.name}</button> to{' '}
                <button className="link" onClick={() => onSelect({ kind: 'city', id: f.to })}>{network.cities.get(f.to)!.name}</button>
                <span className="quiet"> · {FREIGHT_LABEL[f.freight].toLowerCase()}, {Math.round(f.volume).toLocaleString('en-US')} {f.freight === 'passengers' ? 'passengers' : 'tons'}, {formatDollarsCompact(f.revenue)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>Half-yearly accounts</h3>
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

function RatesLine({ game, railroad, network }: { game: RailGameState; railroad: string; network: Network }) {
  const rel = relativeRate(game, railroad);
  const pool = poolOf(game, railroad);
  const others = pool?.members.filter((m) => m !== railroad).map((m) => network.railroads.get(m)!.short);
  return (
    <p className="small rates-line">
      Rates at <strong>{Math.round(rel * 100)}%</strong> of the standard tariff
      {pool ? `, pooled with the ${others!.join(', ')}` : rel < 0.9 ? ', in a rate war' : ''}.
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
