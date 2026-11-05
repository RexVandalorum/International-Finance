import { useMemo, useState } from 'react';
import { buildNetwork, citiesServed, findRoute, routeMiles } from '../../sim/rail/network';
import { trunkLines1865 } from '../../sim/rail/scenarios/trunkLines1865';
import type { Railroad } from '../../sim/rail/types';
import { formatDate, formatDollars, formatDollarsCompact } from '../format';
import { RailDetail, Swatch } from './RailDetail';
import { RailMap } from './RailMap';
import { baronColor, GAUGE_LABEL, INDEPENDENT_COLOR, type Selection } from './selection';

const network = buildNetwork(trunkLines1865);

/** The railroad empire desk. Step 1: the network as it stood in January 1865. */
export function RailApp() {
  const scenario = network.scenario;
  const [selection, setSelection] = useState<Selection>(null);
  const [routeFrom, setRouteFrom] = useState('');
  const [routeTo, setRouteTo] = useState('');
  const route = useMemo(() => (routeFrom && routeTo ? findRoute(network, routeFrom, routeTo) : null), [routeFrom, routeTo]);
  const totalMiles = scenario.railroads.reduce((s, r) => s + routeMiles(r), 0);

  return (
    <div className="desk">
      <header className="topbar">
        <div className="brand">
          <h1>The Railroad Gazette</h1>
          <p className="kicker">{scenario.region} · {scenario.name}</p>
        </div>
        <p className="dateline">{formatDate(scenario.startYear, 1)}</p>
        <dl className="stats">
          <div><dt>Cash</dt><dd>{formatDollars(scenario.startingCash)}</dd></div>
          <div><dt>Miles you control</dt><dd>0</dd></div>
          <div><dt>Railroads on the map</dt><dd>{scenario.railroads.length}</dd></div>
          <div><dt>Miles of track</dt><dd>{totalMiles.toLocaleString('en-US')}</dd></div>
        </dl>
      </header>

      <main className="layout">
        <div className="main-col">
          <section className="panel map-panel" aria-labelledby="map-title">
            <div className="panel-head">
              <h2 id="map-title">The trunk lines, January 1865</h2>
              <MapKey />
            </div>
            <RailMap network={network} selection={selection} route={route} onSelect={setSelection} />
          </section>
          <RailroadTable selection={selection} onSelect={setSelection} />
        </div>

        <aside className="side-col">
          <RailDetail network={network} selection={selection} onSelect={setSelection} />
          <section className="panel route-finder" aria-labelledby="route-title">
            <h2 id="route-title">Ship a carload</h2>
            <p className="quiet small">The cheapest way through, counting each change of company and each break of gauge.</p>
            <div className="route-pickers">
              <label>From <CitySelect value={routeFrom} onChange={setRouteFrom} /></label>
              <label>To <CitySelect value={routeTo} onChange={setRouteTo} /></label>
            </div>
            {route && route.legs.length > 0 && (
              <>
                <ol className="legs">
                  {route.legs.map((leg, i) => {
                    const rr = network.railroads.get(leg.railroad)!;
                    return (
                      <li key={i}>
                        <Swatch color={baronColor(network, rr.baron)} />
                        <button className="link" onClick={() => setSelection({ kind: 'railroad', id: rr.id })}>{rr.short}</button>
                        <span className="quiet"> {network.cities.get(leg.from)!.name} to {network.cities.get(leg.to)!.name}, {leg.miles} miles</span>
                        {route.gaugeBreaks.includes(leg.from) && <span className="badge">reload for gauge</span>}
                      </li>
                    );
                  })}
                </ol>
                <p><strong>{route.miles.toLocaleString('en-US')} miles</strong> on {route.legs.length} {route.legs.length === 1 ? 'railroad' : 'railroads'}
                  {route.gaugeBreaks.length > 0 && `, with ${route.gaugeBreaks.length} break${route.gaugeBreaks.length > 1 ? 's' : ''} of gauge`}.</p>
              </>
            )}
            {routeFrom && routeTo && !route && <p className="quiet">No track joins those cities yet.</p>}
            {(routeFrom || routeTo) && (
              <button className="secondary" onClick={() => { setRouteFrom(''); setRouteTo(''); }}>Clear route</button>
            )}
          </section>
          <section className="panel" aria-labelledby="barons-title">
            <h2 id="barons-title">The barons</h2>
            <ul className="plain barons">
              {scenario.barons.map((b) => {
                const lines = scenario.railroads.filter((r) => r.baron === b.id);
                return (
                  <li key={b.id}>
                    <Swatch color={b.color} />
                    <button className="link" onClick={() => setSelection({ kind: 'baron', id: b.id })}>{b.name}</button>
                    <span className="quiet"> · {b.arrives ? `arrives ${b.arrives}` : `${lines.reduce((s, r) => s + routeMiles(r), 0)} miles`}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </main>
    </div>
  );
}

function CitySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const sorted = [...network.scenario.cities].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Choose a city</option>
      {sorted.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

function MapKey() {
  return (
    <ul className="map-key" aria-label="Map key">
      {network.scenario.barons.filter((b) => !b.arrives).map((b) => (
        <li key={b.id}><Swatch color={b.color} />{b.name.split(' ').slice(-1)[0]}</li>
      ))}
      <li><Swatch color={INDEPENDENT_COLOR} />Independent</li>
      <li><span className="key-broad" aria-hidden="true" />Non-standard gauge</li>
    </ul>
  );
}

function RailroadTable({ selection, onSelect }: { selection: Selection; onSelect: (s: Selection) => void }) {
  const groups: { title: string; color: string; lines: Railroad[] }[] = [];
  for (const b of network.scenario.barons) {
    const lines = network.scenario.railroads.filter((r) => r.baron === b.id);
    if (lines.length) groups.push({ title: b.name, color: b.color, lines });
  }
  groups.push({ title: 'Independent boards', color: INDEPENDENT_COLOR, lines: network.scenario.railroads.filter((r) => !r.baron) });

  return (
    <section className="panel" aria-labelledby="roads-title">
      <div className="panel-head">
        <h2 id="roads-title">The railroads</h2>
        <span className="quiet">Grouped by who controls them. Capital is approximate.</span>
      </div>
      <div className="table-scroll">
        <table className="market-table rail-table">
          <thead>
            <tr>
              <th>Railroad</th>
              <th>Route</th>
              <th className="num">Miles</th>
              <th>Gauge</th>
              <th className="num">Stock</th>
              <th className="num">Bonds</th>
              <th className="num">Capital per mile</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <GroupRows key={g.title} group={g} selection={selection} onSelect={onSelect} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function GroupRows({ group, selection, onSelect }: { group: { title: string; color: string; lines: Railroad[] }; selection: Selection; onSelect: (s: Selection) => void }) {
  return (
    <>
      <tr className="group-row"><th colSpan={7}><Swatch color={group.color} />{group.title}</th></tr>
      {group.lines.map((r) => {
        const miles = routeMiles(r);
        const served = citiesServed(r).map((id) => network.cities.get(id)!.name);
        const selected = selection?.kind === 'railroad' && selection.id === r.id;
        return (
          <tr key={r.id} className={selected ? 'selected' : ''}>
            <td>
              <button className="link inst-name" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{r.name}</button>
              <span className="inst-meta">Chartered {r.chartered}</span>
            </td>
            <td className="country route-cell">{served.join(', ')}</td>
            <td className="num">{miles}</td>
            <td className="country">{GAUGE_LABEL[r.gauge]!.split(',')[0]}</td>
            <td className="num">{formatDollarsCompact(r.stock)}</td>
            <td className="num">{formatDollarsCompact(r.bonds)}</td>
            <td className="num">{formatDollarsCompact((r.stock + r.bonds) / miles)}</td>
          </tr>
        );
      })}
    </>
  );
}
