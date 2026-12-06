import { useEffect, useState } from 'react';
import { BRIDGE_TYPES } from '../../sim/rail/bridgeTypes';
import { CHARTER_MONTHS, type Survey } from '../../sim/rail/building';
import { firstYearEstimate, type FirstYear, type RailGameState } from '../../sim/rail/railGame';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';

const short = (river: string) => river.replace(/ River$/, '');

/** A year's traffic run in the background, after the route has stood still a moment, so clicking about the map stays quick. */
function useFirstYear(state: RailGameState, railroad: string, ready: boolean): FirstYear | null | undefined {
  const [year, setYear] = useState<FirstYear | null | undefined>(undefined);
  useEffect(() => {
    setYear(undefined);
    if (!ready) return;
    const t = setTimeout(() => setYear(firstYearEstimate(state, railroad)), 200);
    return () => clearTimeout(t);
  }, [state, railroad, ready]);
  return year;
}

/**
 * The first line of a new road as a sheet: each leg's miles, rivers and bid, the
 * charter fees, and what the line would earn in its first twelve months.
 */
export function CharterSheet({ legs, stops, cityName, charters, charterFee, game, railroad, bondInterest }: {
  legs: Survey[];
  stops: string[];
  cityName: (id: string) => string;
  /** States whose legislatures must charter the line. */
  charters: string[];
  charterFee: number;
  /** The game with the line chartered, for the dry run of its traffic. */
  game: RailGameState;
  railroad: string;
  /** A year's interest on the bonds to be sold, if any. */
  bondInterest: number;
}) {
  const year = useFirstYear(game, railroad, legs.length > 0);
  const sum = (f: (l: Survey) => number) => legs.reduce((t, l) => t + f(l), 0);
  const bid = sum((l) => l.cost);
  const total = bid + charterFee;
  const months = Math.max(...legs.map((l) => l.months));
  const bridgeCost = (l: Survey) => (l.parts?.bridges ?? []).reduce((t, b) => t + b.cost, 0);
  const crossingTip = (l: Survey) => l.bridges.map((r) => {
    const c = l.crossings?.find((x) => x.river === r);
    const b = l.parts?.bridges.find((x) => x.name === r);
    return `${r}: ${c ? `${BRIDGE_TYPES[c.type].label.toLowerCase()}, ${c.months} months, ` : ''}${formatDollars(b?.cost ?? 0)}`;
  }).join('. ');

  const operating = year ? year.gross - year.expenses : 0;
  const net = operating - bondInterest;
  const revenueRows = year ? (Object.entries(year.revenue) as [keyof FirstYear['revenue'], number][]).filter(([, v]) => v >= 500) : [];

  return (
    <div className="charter-sheet">
      <div className="sheet-scroll">
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">Leg</th>
              <th scope="col" className="num">Miles</th>
              <th scope="col">Rivers</th>
              <th scope="col" className="num" data-tip="Grading, ties and rails, with the contractor's terms">Track</th>
              <th scope="col" className="num">Bridges</th>
              <th scope="col" className="num" data-tip="Depots and right of way at the towns the line stops at">Depots</th>
              <th scope="col" className="num">Bid</th>
              <th scope="col" className="num">Months</th>
            </tr>
          </thead>
          <tbody>
            {legs.map((l, k) => (
              <tr key={k}>
                <td>{cityName(stops[k]!)} – {cityName(stops[k + 1]!)}{l.hilly ? <span className="quiet" data-tip="Hill country: cuts, fills and grades"> ⛰</span> : null}</td>
                <td className="num">{l.miles}</td>
                <td data-tip={l.bridges.length ? crossingTip(l) : undefined}>{l.bridges.length ? l.bridges.map(short).join(', ') : '—'}</td>
                <td className="num">{formatDollarsCompact(l.parts?.track ?? 0)}</td>
                <td className="num">{bridgeCost(l) ? formatDollarsCompact(bridgeCost(l)) : '—'}</td>
                <td className="num">{l.parts?.stops ? formatDollarsCompact(l.parts.stops) : '—'}</td>
                <td className="num">{formatDollarsCompact(l.cost)}</td>
                <td className="num">{l.months}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {charterFee > 0 && (
              <tr>
                <td colSpan={6} data-tip={`The legislature votes ${CHARTER_MONTHS} months after you apply`}>Charter: {charters.join(', ')}</td>
                <td className="num">{formatDollarsCompact(charterFee)}</td>
                <td className="num">{CHARTER_MONTHS}</td>
              </tr>
            )}
            <tr>
              <th scope="row">Total</th>
              <td className="num">{sum((l) => l.miles)}</td>
              <td>{sum((l) => l.bridges.length) || '—'}</td>
              <td className="num">{formatDollarsCompact(sum((l) => l.parts?.track ?? 0))}</td>
              <td className="num">{sum(bridgeCost) ? formatDollarsCompact(sum(bridgeCost)) : '—'}</td>
              <td className="num">{sum((l) => l.parts?.stops ?? 0) ? formatDollarsCompact(sum((l) => l.parts?.stops ?? 0)) : '—'}</td>
              <td className="num">{formatDollars(total)}</td>
              <td className="num">{months}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="sheet-scroll">
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col" data-tip="A dry run of the traffic model as if the line opened today, in an average season. Rivals, rates and the times may change before it does.">First 12 months, estimated</th>
              <th scope="col" className="num">A year</th>
            </tr>
          </thead>
          {year === undefined ? (
            <tbody><tr><td colSpan={2} className="quiet">Running the figures…</td></tr></tbody>
          ) : year === null ? (
            <tbody><tr><td colSpan={2} className="quiet">No estimate for this line.</td></tr></tbody>
          ) : (
            <>
              <tbody>
                {revenueRows.map(([k, v]) => (
                  <tr key={k}><td>{k === 'local' ? 'Local business' : FREIGHT_LABEL[k]}</td><td className="num">{formatDollars(v)}</td></tr>
                ))}
                <tr className="sub-total"><th scope="row">Gross earnings</th><td className="num">{formatDollars(year.gross)}</td></tr>
                <tr><td>Working expenses</td><td className="num">−{formatDollars(year.expenses)}</td></tr>
                {bondInterest > 0 && <tr><td>Bond interest</td><td className="num">−{formatDollars(bondInterest)}</td></tr>}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Net earnings <span className="quiet small">{year.gross > 0 ? `· operating ratio ${formatPct(year.expenses / year.gross, 0)}` : ''}{total > 0 ? ` · ${formatPct(net / total, 1)} on the cost` : ''}</span></th>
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
