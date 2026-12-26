import { useState } from 'react';
import { PLAYER } from '../../sim/rail/control';
import {
  BIG_CITY, electricOf, fareGain, HOUSES_MONTHS, HOUSES_SELL, isElectric, operaCost, operaProblem, SITE_KINDS, siteCost, siteProblem, SITES, sitesOf, siteYear, STORE_CITY, SUBWAY_CITY, wiredPart, wiresCome, wiresCost, wiresProblem, WIRES_SAVE,
} from '../../sim/rail/electricRoads';
import { calendarNow } from '../../sim/rail/datedHistory';
import { citiesServed, routeMiles, type Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { RICE_ANSWERS, RICE_STRIKE, GUARDED_STRIKE, riceCost, riceOpen, riceProblem, type RiceAnswer } from '../../sim/rail/riceRiots';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Tile } from './FinanceTab';
import { Help } from './Icons';

// An electric road's wires and what stands along them, on its Property tab,
// and the answer to the rice riots.

interface Props { game: RailGameState; act: (a: RailAction) => void }

const people = (n: number) => `${Math.round(n / 1000)},000`;

/** Wires for a road, and the power houses, estates, parks and stores beside it. */
export function ElectricSection({ network, game, act, railroad }: Props & { network: Network; railroad: string }) {
  const [town, setTown] = useState('');
  const c = game.companies[railroad];
  const rr = network.railroads.get(railroad);
  if (!c || !rr || !wiresCome(game) || c.crown) return null;
  const mine = c.controller === PLAYER;
  const e = electricOf(game, railroad);
  if (!e && !mine) return null;
  const miles = routeMiles(rr);
  const gain = fareGain(game, network, railroad);
  if (!isElectric(game, railroad)) {
    const why = wiresProblem(game, railroad);
    return (
      <>
        <h3>Electric Cars<Help topic="electricRoads" /></h3>
        <div className="control-actions">
          <button type="button" className="secondary" disabled={!!why} onClick={() => act({ type: 'electrify', railroad })}
            data-tip={why ?? bullets(`${formatPct(gain, 0)} more in fares on the line`, `${formatPct(WIRES_SAVE, 0)} off running costs`, 'A little less freight', 'Paid from the treasury as the wires go up')}>
            String wires, {formatDollarsCompact(wiresCost(game, network, railroad))}
          </button>
        </div>
      </>
    );
  }
  const sites = sitesOf(game, railroad);
  const towns = citiesServed(rr).map((id) => network.cities.get(id)!).filter((x) => x && !x.edge);
  const kinds = SITE_KINDS.filter((k) => calendarNow(game) >= SITES[k].from);
  const at = towns.find((x) => x.id === town)?.id ?? towns.find((x) => kinds.some((k) => !siteProblem(game, railroad, k, x.id)))?.id ?? towns[0]?.id ?? '';
  const last = sites.reduce((n, s) => n + s.last, 0);
  const resort = sites.find((s) => s.kind === 'resort' && s.building <= 0);
  const noOpera = resort && !resort.opera ? operaProblem(game, railroad) : null;
  return (
    <>
      <h3>Electric Cars<Help topic="electricRoads" /></h3>
      <dl className="fin-tiles">
        <Tile label="Wires" value={e!.wired >= miles ? 'All the way' : `${Math.round(e!.wired)} of ${Math.round(miles)} mi`} tone={e!.short ? 'down' : undefined} sub={e!.wired < miles ? `${formatDollarsCompact(wiresCost(game, network, railroad))} to go` : undefined} tip={e!.short ? 'The treasury has no money for copper' : 'Paid from the treasury as they go up'} />
        <Tile label="Fares" value={`+${formatPct(gain * wiredPart(game, network, railroad), 0)}`} tip="On local business, against steam. A great city and a short line do best" />
        <Tile label="Along the line" value={formatDollarsCompact(last * 12)} sub="a year" tip="At last month's rate, booked with the road's local business" />
      </dl>
      {mine && !game.finished && kinds.length > 0 && at && (
        <div className="control-actions line-sites">
          <label className="small">Build at <select value={at} onChange={(ev) => setTown(ev.target.value)}>{towns.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          {kinds.map((k) => {
            const why = siteProblem(game, railroad, k, at);
            const cost = siteCost(game, k, at);
            const y = siteYear({ kind: k, cost });
            return (
              <button key={k} type="button" className="secondary" disabled={!!why} onClick={() => act({ type: 'lineSite', railroad, kind: k, city: at })}
                data-tip={why ? `${SITES[k].blurb}\n${why}` : bullets(SITES[k].blurb, k === 'houses' ? `Sold for about ${formatDollarsCompact(cost * HOUSES_SELL)} over ${HOUSES_MONTHS / 12} years, then ${formatDollarsCompact(y.fares)} a year in fares` : `About ${formatDollarsCompact(y.earns + y.fares)} a year once it is known`, `Opens in ${SITES[k].months} months`,
                  k === 'store' ? `Wants a city of ${people(STORE_CITY)}` : k === 'subway' ? `Wants a city of ${people(SUBWAY_CITY)}` : k !== 'power' && `Wants a city of ${people(BIG_CITY)} on the line`)}>
                {SITES[k].label}{!why || why.startsWith('Takes') ? `, ${formatDollarsCompact(cost)}` : ''}
              </button>
            );
          })}
          {resort && !resort.opera && (
            <button type="button" className="secondary" disabled={!!noOpera} data-tip={noOpera ?? bullets('A theater in the bath house, and a company of girls to sing in it', 'More visitors, and your name in a better class of newspaper')} onClick={() => act({ type: 'opera', railroad })}>Girls' opera, {formatDollarsCompact(operaCost(game))}</button>
          )}
        </div>
      )}
      {sites.length > 0 && (
        <table className="accounts report-table">
          <thead><tr><th>Along the line</th><th>Town</th><th className="num">Cost</th><th className="num" data-tip="At last month's rate">A year</th></tr></thead>
          <tbody>
            {sites.map((s) => (
              <tr key={s.id}>
                <td data-tip={SITES[s.kind].blurb}>{SITES[s.kind].label}{s.opera ? ' and opera' : ''}</td>
                <td>{network.cities.get(s.city)?.name ?? s.city}</td>
                <td className="num">{formatDollarsCompact(s.cost)}</td>
                <td className="num">{s.building > 0 ? `Opens in ${s.building} mo` : <span data-tip={s.left ? `Installments for ${s.left} months more` : undefined}>{formatDollarsCompact(s.last * 12)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

const RICE: Record<RiceAnswer, { label: string; tip: () => string }> = {
  rice: { label: 'Rice for the men', tip: () => bullets('Half a year of it at last year\'s price, from your roads\' treasuries', 'Nobody walks out', 'The men think better of the road') },
  gift: { label: 'Give for the towns', tip: () => bullets('Out of your own pocket', 'Your standing and the Diet warm to you', `${formatPct(RICE_STRIKE, 0)} the men of a road walk out all the same`) },
  guard: { label: 'Ask for soldiers', tip: () => bullets('Costs nothing', 'Notoriety up, and the men think worse of the road', `${formatPct(GUARDED_STRIKE, 0)} the men of a road walk out`) },
};

/** August 1918, in the window that brings the news. */
export function RiceAnswers({ game, act }: Props) {
  if (!riceOpen(game)) return null;
  return (
    <div className="defect">
      <div className="defect-bids" role="group" aria-label="Answer the streets">
        {RICE_ANSWERS.map((a) => {
          const why = riceProblem(game, a);
          const cost = riceCost(game, a);
          return <button key={a} type="button" className="bevel" disabled={!!why} data-tip={why ?? RICE[a].tip()} onClick={() => act({ type: 'riceRiot', answer: a })}>{RICE[a].label}{cost > 0 ? `, ${formatDollars(cost)}` : ''}</button>;
        })}
      </div>
    </div>
  );
}
