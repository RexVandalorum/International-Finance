import { useEffect, useState } from 'react';
import { BRIDGE_TYPES } from '../../sim/rail/bridgeTypes';
import { firstYearEstimate, type FirstYear, type RailGameState } from '../../sim/rail/railGame';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { CHARTER_MONTHS, type Survey } from '../../sim/rail/building';
import { TownStops } from './TownStops';


/** A year's traffic run in the background, after the route has stood still a moment, so clicking about the map stays quick. */
function useFirstYear(state: RailGameState, railroad: string, base?: RailGameState, skip = false): FirstYear | null | undefined {
  const [year, setYear] = useState<FirstYear | null | undefined>(undefined);
  useEffect(() => {
    setYear(undefined);
    if (skip) return;
    const t = setTimeout(() => {
      const after = firstYearEstimate(state, railroad);
      const before = base ? firstYearEstimate(base, railroad) : null;
      setYear(after && before ? less(after, before) : after);
    }, 200);
    return () => clearTimeout(t);
  }, [state, railroad, base, skip]);
  return year;
}

/** What the line adds: the road's year with it, less its year without. */
export function less(a: FirstYear, b: FirstYear): FirstYear {
  const revenue = { ...a.revenue };
  for (const k of Object.keys(revenue) as (keyof FirstYear['revenue'])[]) revenue[k] -= b.revenue[k] ?? 0;
  return { revenue, gross: a.gross - b.gross, expenses: a.expenses - b.expenses, interest: a.interest - b.interest, net: a.net - b.net };
}

/**
 * The first line of a new road as a sheet: each leg's miles, rivers and bid, the
 * charter fees, and what the line would earn in its first twelve months.
 */
export function CharterSheet({ legs, stops, cityName, charters, charterFee, game, base, railroad, bondInterest, direct = false, known }: {
  legs: Survey[];
  stops: string[];
  cityName: (id: string) => string;
  /** States whose legislatures must charter the line. */
  charters: string[];
  charterFee: number;
  /** The game with the line chartered, for the dry run of its traffic. */
  game: RailGameState;
  /** For a road already running: the game without the line, so the sheet shows what the line adds. */
  base?: RailGameState;
  railroad: string;
  /** A year's interest on the bonds to be sold, if any. */
  bondInterest: number;
  /** The route is set to run straight past the villages. */
  direct?: boolean;
  /** The year already run for the route tiles, so it is not run twice. */
  known?: { year: FirstYear | null | undefined };
}) {
  const own = useFirstYear(game, railroad, base, !!known);
  const year = known ? known.year : own;
  const sum = (f: (l: Survey) => number) => legs.reduce((t, l) => t + f(l), 0);
  const bid = sum((l) => l.cost);
  const total = bid + charterFee;
  const months = Math.max(...legs.map((l) => l.months));
  const bridgeCost = (l: Survey) => (l.parts?.bridges ?? []).reduce((t, b) => t + b.cost, 0);
  // Each village's bend and depot, as its own row below prices it; the rest of the bid is the track.
  const stopCost = (l: Survey) => l.towns.stops.reduce((t, x) => t + (x.cost ?? x.site), 0);
  const terminalCost = (l: Survey) => l.parts?.terminal ?? 0;
  const trackCost = (l: Survey) => Math.max(0, l.cost - bridgeCost(l) - stopCost(l) - terminalCost(l));
  const terminalAt = legs.find((l) => l.parts?.terminal)?.terminal?.city;
  const crossingTip = (l: Survey) => l.bridges.map((r) => {
    const c = l.crossings?.find((x) => x.river === r);
    const b = l.parts?.bridges.find((x) => x.name === r);
    return `${r}, ${c ? `${BRIDGE_TYPES[c.type].label.toLowerCase()}, ${c.months} months, ` : ''}${formatDollars(b?.cost ?? 0)}`;
  }).join('. ');

  const operating = year ? year.gross - year.expenses : 0;
  const net = operating - bondInterest;
  const revenueRows = year ? (Object.entries(year.revenue) as [keyof FirstYear['revenue'], number][]).filter(([, v]) => Math.abs(v) >= 500) : [];
  const [detail, setDetail] = useState(false);
  const towns = legs.some((l) => l.towns.stops.length > 0 || l.towns.hamlets > 0);

  return (
    <div className="charter-sheet">
      <div className="sheet-scroll">
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">Leg</th>
              <th scope="col" className="num">Miles</th>
              <th scope="col" className="num" data-tip="Grading, ties and rails, with the contractor's terms">Track</th>
              <th scope="col" className="num" data-tip="Bridges over the rivers on the way. Hover a figure for the river and how it is crossed">Bridges</th>
              <th scope="col" className="num" data-tip="The village stops, with the bend out of the straight line, and the depots and right of way">Stops</th>
              <th scope="col" className="num">Bid</th>
              <th scope="col" className="num">Months</th>
            </tr>
          </thead>
          <tbody>
            {legs.map((l, k) => (
              <tr key={k}>
                <td className="leg">{cityName(stops[k]!)} – {cityName(stops[k + 1]!)}{l.hilly ? <span className="quiet" data-tip="Hill country cuts, fills and grades"> ⛰</span> : null}</td>
                <td className="num">{l.miles}</td>
                <td className="num">{formatDollarsCompact(trackCost(l))}</td>
                <td className="num" data-tip={l.bridges.length ? crossingTip(l) : undefined}>{bridgeCost(l) ? formatDollarsCompact(bridgeCost(l)) : '—'}</td>
                <td className="num">{stopCost(l) ? formatDollarsCompact(stopCost(l)) : '—'}</td>
                <td className="num">{formatDollarsCompact(l.cost)}</td>
                <td className="num">{l.months}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {terminalAt && (
              <tr>
                <td colSpan={5} className="leg" data-tip="Lots, a depot and the river bridge for the road's own way in, part of the bid above">Terminal at {cityName(terminalAt)}</td>
                <td className="num">{formatDollarsCompact(sum(terminalCost))}</td>
                <td className="num" />
              </tr>
            )}
            {charterFee > 0 && (
              <tr>
                <td colSpan={5} className="leg" data-tip={`The legislature votes ${CHARTER_MONTHS} months after you apply`}>Charter from {charters.join(', ')}</td>
                <td className="num">{formatDollarsCompact(charterFee)}</td>
                <td className="num">{CHARTER_MONTHS}</td>
              </tr>
            )}
            <tr>
              <th scope="row">Total</th>
              <td className="num">{sum((l) => l.miles)}</td>
              <td className="num">{formatDollarsCompact(sum(trackCost))}</td>
              <td className="num">{sum(bridgeCost) ? formatDollarsCompact(sum(bridgeCost)) : '—'}</td>
              <td className="num">{sum(stopCost) ? formatDollarsCompact(sum(stopCost)) : '—'}</td>
              <td className="num" data-tip={formatDollars(total)}>{formatDollarsCompact(total)}</td>
              <td className="num">{months}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {towns && legs.map((l, k) => (l.towns.stops.length > 0 || l.towns.hamlets > 0) && (
        <div key={k}>
          {legs.length > 1 && <p className="small route-leg"><strong>{cityName(stops[k]!)} – {cityName(stops[k + 1]!)}</strong></p>}
          <TownStops survey={l.towns} />
        </div>
      ))}
      {!towns && <p className="quiet small">{direct ? 'No village stops. Pick the Villages route to stop at the villages on the way.' : 'No villages lie near enough to the route to stop at.'}</p>}

      <div className="sheet-scroll">
        <table className="sheet earnings">
          <thead>
            <tr>
              <th scope="col" data-tip={`A dry run of the traffic model as if the line opened today, in an average season.${base ? ' What the road earns with the line, less what it earns without. Traffic the line takes from your other lines is counted against it.' : ''} Rivals, rates and the times may change before it does.`}>{base ? 'Added by the line, first 12 months' : 'First 12 months, estimated'}</th>
              <th scope="col" className="num">A year</th>
            </tr>
          </thead>
          {year === undefined ? (
            <tbody><tr><td colSpan={2} className="quiet">Running the figures…</td></tr></tbody>
          ) : year === null ? (
            <tbody><tr><td colSpan={2} className="quiet">No estimate for this line.</td></tr></tbody>
          ) : (
            <>
              {detail && (
                <tbody>
                  {revenueRows.map(([k, v]) => (
                    <tr key={k}><td>{k === 'local' ? 'Local business' : FREIGHT_LABEL[k]}</td><td className="num">{formatDollars(v)}</td></tr>
                  ))}
                  <tr className="sub-total"><th scope="row">Gross earnings</th><td className="num">{formatDollars(year.gross)}</td></tr>
                  <tr><td>Working expenses{year.gross > 0 ? <span className="quiet small"> · operating ratio {formatPct(year.expenses / year.gross, 0)}</span> : null}</td><td className="num">−{formatDollars(year.expenses)}</td></tr>
                  {bondInterest > 0 && <tr><td>Bond interest</td><td className="num">−{formatDollars(bondInterest)}</td></tr>}
                </tbody>
              )}
              <tfoot>
                <tr>
                  <th scope="row">
                    <button type="button" className="sheet-fold" aria-expanded={detail} onClick={() => setDetail(!detail)} data-tip={detail ? 'Hide the revenue and expenses' : 'Show the revenue by traffic, the expenses and the bond interest'}>{detail ? '▾' : '▸'} Net earnings</button>
                    {total > 0 ? <span className="quiet small"> · {formatPct(net / total, 1)} on the cost</span> : null}
                  </th>
                  <td className={`num${net < 0 ? ' down' : ''}`}>{formatDollars(net)}</td>
                </tr>
              </tfoot>
            </>
          )}
        </table>
      </div>
    </div>
  );
}
