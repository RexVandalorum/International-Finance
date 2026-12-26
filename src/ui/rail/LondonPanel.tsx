import { useState } from 'react';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import type { Selection } from './selection';
import { formatDollars, formatDollarsCompact } from '../format';
import { PLAYER } from '../../sim/rail/control';
import { holdersAt, londonPlaces, termini, terminiAt, terminusCost, terminusGain, terminusProblem, TERMINUS_MONTHS, TERMINUS_STOPS, undergroundRoads } from '../../sim/rail/london';
import { railroadsAt, type Network } from '../../sim/rail/network';
import { MONTH_NAMES, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { londonPower } from '../../sim/rail/tubes';
import { LondonOffers } from './LastYearsPanel';
import { londonStop, londonTraffic } from '../../sim/rail/underground';
import type { City } from '../../sim/rail/types';

// London in The Railway Interest: whose terminus stands where and what it
// does for the company, who digs under the streets, and the page of each stop
// in the frame on the map.

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  onSelect: (s: Selection) => void;
}

const when = (at: number) => `${MONTH_NAMES[at % 12]} ${Math.floor(at / 12)}`;
const millions = (n: number) => `${n >= 10 ? Math.round(n) : n.toFixed(1)}M`;
const effect = (x: number) => { const p = Math.round((x - 1) * 100); return p === 0 ? '0%' : `${p > 0 ? '+' : '−'}${Math.abs(p)}%`; };
const tone = (x: number) => (x > 1.005 ? ' up' : x < 0.995 ? ' down' : '');

function RoadLink({ network, id, onSelect }: { network: Network; id: string; onSelect: Props['onSelect'] }) {
  return <button type="button" className="link" onClick={() => onSelect({ kind: 'railroad', id })}>{network.railroads.get(id)?.short ?? id}</button>;
}

/** The button that orders a terminus, with why not in its tip. */
function OrderButton({ game, act, road, stop }: { game: RailGameState; act: Props['act']; road: string; stop: string }) {
  const why = terminusProblem(game, road, stop);
  return (
    <button type="button" className="secondary small" disabled={!!why} data-tip={why ?? bullets('Paid each month from the road\'s treasury', `Opens in about ${TERMINUS_MONTHS / 12} years`)} onClick={() => act({ type: 'terminus', railroad: road, stop })}>
      Build
    </button>
  );
}

/** What stands in London: the page of the city itself carries it. */
export function LondonDesk({ network, game, act, onSelect }: Props) {
  const places = londonPlaces(game, network).sort((a, b) => b.place - a.place);
  const all = termini(game);
  const under = undergroundRoads(game);
  const mine = places.filter((p) => game.companies[p.road]?.controller === PLAYER).map((p) => p.road);
  const [picked, setPicked] = useState('');
  const road = mine.includes(picked) ? picked : mine[0];
  const work = game.interest?.london?.works?.find((w) => w.road === road);
  if (!places.length) return null;
  return (
    <div className="city-sheet london-desk">
      <h3>Termini<Help topic="termini" /></h3>
      <table className="accounts report-table">
        <thead><tr><th>Railroad</th><th>Terminus</th><th className="num" data-tip="What its place in the town does to its passenger receipts, against the other companies">Effect</th></tr></thead>
        <tbody>
          {places.map((p) => {
            const own = all.filter((t) => t.road === p.road);
            return (
              <tr key={p.road}>
                <td><RoadLink network={network} id={p.road} onSelect={onSelect} /></td>
                <td>{own.length ? own.map((t, i) => <span key={t.name}>{i > 0 && ', '}<button type="button" className="link" data-tip={`Opened ${when(t.since)}`} onClick={() => onSelect({ kind: 'city', id: t.stop })}>{t.name}</button></span>) : <span className="quiet" data-tip="It has the use of another company's platform, and no more">None of its own</span>}</td>
                <td className={`num${tone(p.passengers)}`}>{effect(p.passengers)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {under.length > 0 && (
        <>
          <h3>Under the Streets<Help topic="underground" /></h3>
          <table className="accounts report-table">
            <thead><tr><th>Railroad</th><th className="num">Miles</th><th className="num" data-tip="Journeys a year on its lines">Riders</th><th className="num" data-tip="Taken in a year, before working costs">Fares</th></tr></thead>
            <tbody>
              {under.map((u) => <tr key={u.road}><td><RoadLink network={network} id={u.road} onSelect={onSelect} /></td><td className="num">{u.miles}</td><td className="num">{millions(u.riders)}</td><td className="num">{formatDollarsCompact(u.fares)}</td></tr>)}
            </tbody>
          </table>
        </>
      )}
      <LondonOffers game={game} act={act} />
      {road && (
        <>
          <h3>Build a Terminus</h3>
          {mine.length > 1 && (
            <select aria-label="For which railroad" value={road} onChange={(e) => setPicked(e.target.value)}>
              {mine.map((id) => <option key={id} value={id}>{network.railroads.get(id)?.short ?? id}</option>)}
            </select>
          )}
          {work ? <p className="small">Building at {londonStop(work.stop)!.name}, {Math.round((work.spent / work.cost) * 100)}% done, to open in {when(work.due)}.</p> : (
            <table className="accounts report-table">
              <thead><tr><th>At</th><th className="num">Cost</th><th className="num" data-tip="What it would add to the road's receipts in a year, by its last twelve months">Adds a year</th><th /></tr></thead>
              <tbody>
                {TERMINUS_STOPS.filter((s) => holdersAt(game, s).length < londonStop(s)!.sites! && !holdersAt(game, s).includes(road)).map((s) => ({ s, gain: terminusGain(game, road, s) })).sort((a, b) => b.gain - a.gain).map(({ s, gain }) => (
                  <tr key={s}>
                    <td><button type="button" className="link" onClick={() => onSelect({ kind: 'city', id: s })}>{londonStop(s)!.name}</button></td>
                    <td className="num">{formatDollarsCompact(terminusCost(game, s, road))}</td>
                    <td className="num">{gain >= 500 ? formatDollarsCompact(gain) : '—'}</td>
                    <td className="num"><OrderButton game={game} act={act} road={road} stop={s} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  );
}

/** A stop in London: what stands there, who rides from it, and what you could build. */
export function LondonStopPage({ network, game, act, city, onSelect }: Props & { city: City }) {
  const stop = londonStop(city.id)!;
  const here = termini(game).filter((t) => t.stop === city.id);
  const works = (game.interest?.london?.works ?? []).filter((w) => w.stop === city.id);
  const riders = londonTraffic(network, game.year, terminiAt(game), londonPower(game)).stops[city.id] ?? 0;
  const lines = (network.edges.get(city.id) ?? []).filter((e) => !e.over);
  const mine = railroadsAt(network, 'london').filter((r) => game.companies[r.id]?.controller === PLAYER);
  const room = Math.max(0, (stop.sites ?? 0) - holdersAt(game, city.id).length);
  return (
    <section className="panel rail-detail" aria-label={`${city.name} details`}>
      <p className="label"><button type="button" className="link" onClick={() => onSelect({ kind: 'city', id: 'london' })}>London</button></p>
      <h2>{city.name}</h2>
      <p>{stop.note}</p>
      <h3>Termini<Help topic="termini" /></h3>
      {here.length + works.length === 0 && <p className="quiet small">{stop.sites ? 'None.' : 'No ground for one.'}</p>}
      <ul className="plain">
        {here.map((t) => <li key={t.road}>{t.name}<span className="quiet"> · <RoadLink network={network} id={t.road} onSelect={onSelect} />, {when(t.since)}</span></li>)}
        {works.map((w) => <li key={w.road}><RoadLink network={network} id={w.road} onSelect={onSelect} /><span className="quiet"> · building, {Math.round((w.spent / w.cost) * 100)}% done</span></li>)}
      </ul>
      {room > 0 && mine.filter((r) => !holdersAt(game, city.id).includes(r.id)).map((r) => (
        <p key={r.id} className="small">For the {r.short}, {formatDollars(terminusCost(game, city.id, r.id))} <OrderButton game={game} act={act} road={r.id} stop={city.id} /></p>
      ))}
      <h3>Under the Streets<Help topic="underground" /></h3>
      {lines.length === 0 ? <p className="quiet small" data-tip="Any road that comes into London can build from here to another stop, and so can a company of your own. Click the stops on the map from the road's build panel.">No line yet.</p> : (
        <>
          <p className="small">{millions(riders)} passengers a year.</p>
          <ul className="plain">
            {lines.map((e) => <li key={`${e.railroad.id}|${e.to}`}><button type="button" className="link" onClick={() => onSelect({ kind: 'city', id: e.to })}>{network.cities.get(e.to)?.name}</button><span className="quiet"> · {e.miles} {e.miles === 1 ? 'mile' : 'miles'} by the <RoadLink network={network} id={e.railroad.id} onSelect={onSelect} /></span></li>)}
          </ul>
        </>
      )}
    </section>
  );
}
