import type { ReactNode } from 'react';
import { citiesServed, doubleTrackMiles, neighbours, railroadsAt, routeMiles, type Network } from '../../sim/rail/network';
import { formatDollars } from '../format';
import { baronColor, GAUGE_LABEL, type Selection } from './selection';

interface Props {
  network: Network;
  selection: Selection;
  onSelect: (s: Selection) => void;
}

/** The side panel for whatever is picked on the map. */
export function RailDetail({ network, selection, onSelect }: Props) {
  if (!selection) {
    return (
      <section className="panel rail-detail" aria-label="Details">
        <h2>The network in 1865</h2>
        <p className="quiet">Pick a city or a line on the map, or a railroad in the table, to see who runs it and what it is worth.</p>
        <Facts rows={[
          ['Railroads', String(network.scenario.railroads.length)],
          ['Miles of track', network.scenario.railroads.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital in stock', formatDollars(network.scenario.railroads.reduce((s, r) => s + r.stock, 0))],
          ['Capital in bonds', formatDollars(network.scenario.railroads.reduce((s, r) => s + r.bonds, 0))],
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
          ['Railroads', String(lines.length)],
        ]} />
        <h3>Railroads serving {city.name}</h3>
        <ul className="plain">
          {lines.map((r) => (
            <li key={r.id}><Swatch color={baronColor(network, r.baron)} />{link({ kind: 'railroad', id: r.id }, r.name)}</li>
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
      </section>
    );
  }

  if (selection.kind === 'baron') {
    const baron = network.scenario.barons.find((b) => b.id === selection.id)!;
    const lines = network.scenario.railroads.filter((r) => r.baron === baron.id);
    return (
      <section className="panel rail-detail" aria-label={`${baron.name} details`}>
        <p className="label">Born {baron.born}{baron.arrives ? ` · enters the game in ${baron.arrives}` : ''}</p>
        <h2><Swatch color={baron.color} />{baron.name}</h2>
        <p>{baron.blurb}</p>
        <Facts rows={[
          ['Railroads controlled', String(lines.length)],
          ['Miles controlled', lines.reduce((s, r) => s + routeMiles(r), 0).toLocaleString('en-US')],
          ['Capital controlled', formatDollars(lines.reduce((s, r) => s + r.stock + r.bonds, 0))],
        ]} />
        {lines.length > 0 && (
          <ul className="plain">
            {lines.map((r) => <li key={r.id}>{link({ kind: 'railroad', id: r.id }, r.name)}</li>)}
          </ul>
        )}
      </section>
    );
  }

  const rr = network.railroads.get(selection.id)!;
  const miles = routeMiles(rr);
  const baron = network.scenario.barons.find((b) => b.id === rr.baron);
  const served = citiesServed(rr);
  const connections = served
    .map((cityId) => ({ cityId, others: railroadsAt(network, cityId).filter((o) => o.id !== rr.id) }))
    .filter((c) => c.others.length);

  return (
    <section className="panel rail-detail" aria-label={`${rr.name} details`}>
      <p className="label">Chartered {rr.chartered}</p>
      <h2><Swatch color={baronColor(network, rr.baron)} />{rr.name}</h2>
      <p>{rr.blurb}</p>
      <Facts rows={[
        ['Controlled by', baron ? link({ kind: 'baron', id: baron.id }, baron.name) : 'An independent board'],
        ['In practice', rr.control],
        ['Route', served.map((id) => network.cities.get(id)!.name).join(', ')],
        ['Miles of road', miles.toLocaleString('en-US')],
        ['Double track', `${doubleTrackMiles(rr).toLocaleString('en-US')} miles`],
        ['Gauge', GAUGE_LABEL[rr.gauge]],
        ['Capital stock', formatDollars(rr.stock)],
        ['Bonded debt', formatDollars(rr.bonds)],
        ['Capital per mile', formatDollars((rr.stock + rr.bonds) / miles)],
      ]} />
      <h3>Track</h3>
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
