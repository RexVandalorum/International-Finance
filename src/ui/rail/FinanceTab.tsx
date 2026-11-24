import { useState, type ReactNode } from 'react';
import { bondLedger } from '../../sim/rail/banks';
import { routeMiles, type Network } from '../../sim/rail/network';
import {
  earningsPerShare, floatingDebt, MONTH_NAMES, operatingRatio, PAR, receivershipLimit, trailing, type CompanyState, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { BondLedger } from './BondLedger';
import { BondSale, BuyIn, StockIssue } from './FinanceDesk';
import { treasuryShares } from '../../sim/rail/treasuryStock';
import { Help, Icon, type IconName } from './Icons';
import { cur } from '../../sim/rail/money';
import { pledgedTo } from '../../sim/rail/pledges';
import { WorkingExpenses } from './WorkingExpenses';

// A road's finance tab: its money in a few tiles, and for a road you run,
// three icons at the top that open the desks for raising and repaying it.

type Desk = 'stock' | 'buyin' | 'bonds' | 'repay';

const DESKS: { id: Desk; icon: IconName; label: string; tip: string }[] = [
  { id: 'stock', icon: 'stock', label: 'Issue shares', tip: 'Issue new shares, or sell those held in the treasury, to the public' },
  { id: 'buyin', icon: 'buyin', label: 'Buy in shares', tip: 'Buy the road\'s shares back into its treasury' },
  { id: 'bonds', icon: 'bonds', label: 'Sell bonds', tip: 'Borrow through a banking house' },
  { id: 'repay', icon: 'repay', label: 'Pay off bonds', tip: 'Call in bonds before they fall due' },
];

const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

export function Tile({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'up' | 'down' }) {
  return (
    <div className="fin-tile">
      <dt>{label}</dt>
      <dd><strong className={tone ?? ''}>{value}</strong>{sub ? <span className="quiet">{sub}</span> : null}</dd>
    </div>
  );
}

export function FinanceTab({ network, game, railroad, mine, act }: {
  network: Network; game: RailGameState; railroad: string; mine: boolean; act: (a: RailAction) => void;
}) {
  const c = game.companies[railroad]!;
  const [desk, setDesk] = useState<Desk | null>(null);
  const miles = routeMiles(network.railroads.get(railroad)!);
  const floating = floatingDebt(c);
  const pledged = pledgedTo(game, railroad);
  const towns = (game.pledges ?? []).filter((p) => p.railroad === railroad).length;
  const limit = receivershipLimit(c);
  const ledger = bondLedger(c);
  const t = trailing(c.results);
  const open = mine ? desk : null;
  const noBonds = ledger.length === 0;

  return (
    <div className="fin-tab">
      {mine && (
        <div className="fin-tools" role="toolbar" aria-label="Raise or repay money">
          {DESKS.map((d) => {
            const off = d.id === 'repay' && noBonds;
            return (
              <button key={d.id} type="button" className={`icon-button fin-tool${open === d.id ? ' on' : ''}`} aria-pressed={open === d.id} aria-disabled={off || undefined}
                data-tip={off ? 'The road owes no bonds' : d.tip} onClick={() => !off && setDesk(open === d.id ? null : d.id)}>
                <Icon name={d.icon} size={18} /><span>{d.label}</span>
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <div className="fin-desk">
          <button type="button" className="fin-desk-close" aria-label="Close" data-tip="Close" onClick={() => setDesk(null)}>×</button>
          {open === 'stock' && <StockIssue game={game} railroad={railroad} act={act} />}
          {open === 'buyin' && <BuyIn game={game} railroad={railroad} act={act} />}
          {open === 'bonds' && <BondSale game={game} railroad={railroad} act={act} />}
          {open === 'repay' && <BondLedger railroad={railroad} company={c} mine act={act} />}
        </div>
      )}

      <h3>Capital<Help topic="capital" /></h3>
      <dl className="fin-tiles">
        <Tile label={floating > 0 ? 'Floating debt' : 'Cash in hand'} value={formatDollarsCompact(floating > 0 ? floating : c.treasury)} tone={floating > 0 ? 'down' : undefined} />
        <Tile label="Bonded debt" value={formatDollarsCompact(c.bonds)} sub={c.bonds > 0 ? `${formatDollarsCompact(c.bondInterest)} a year, ${formatPct(c.bondInterest / c.bonds, 1)}` : 'None'} />
        <Tile label="Capital stock" value={formatDollarsCompact(c.shares * PAR)} sub={`${c.shares.toLocaleString('en-US')} shares${treasuryShares(c) > 0 ? `, ${treasuryShares(c).toLocaleString('en-US')} more in the treasury` : ''}`} />
        <Tile label="Market value" value={formatDollarsCompact(c.shares * c.price)} sub={`${cur()}${c.price.toFixed(2)} a share`} />
        <Tile label="Capital a mile" value={miles > 0 ? formatDollarsCompact((c.shares * PAR + c.bonds) / miles) : '—'} sub={miles > 0 ? `${miles.toLocaleString('en-US')} miles` : 'No track yet'} />
        <Tile label="Spent on track" value={formatDollarsCompact(c.invested)} />
        {pledged > 0 && <Tile label="Town bonds to come" value={formatDollarsCompact(pledged)} sub={`${towns} town${towns === 1 ? '' : 's'} paying in, if they pay`} />}
      </dl>
      {floating > 0 && (
        <p className={`small ${floating > limit * 0.6 ? 'down' : 'quiet'}`}>Floating debt costs 10% a year. Past {formatDollars(limit)} the creditors go to court and a receiver takes the line.</p>
      )}

      <h3>Last 12 Months</h3>
      <dl className="fin-tiles">
        <Tile label="Gross" value={formatDollarsCompact(t.gross)} />
        <Tile label="Expenses" value={formatDollarsCompact(t.expenses)} sub={`${formatPct(operatingRatio(c.results))} of gross`} />
        <Tile label="Interest" value={formatDollarsCompact(t.interest)} />
        <Tile label="Net" value={formatDollarsCompact(t.net)} tone={t.net < 0 ? 'down' : undefined} />
        <Tile label="Net a share" value={`${cur()}${earningsPerShare(c).toFixed(2)}`} />
        <Tile label="Dividend" value={c.dividend > 0 ? `${cur()}${c.dividend.toFixed(2)}` : 'None'} sub={c.dividend > 0 ? `${formatPct(c.dividend / c.price)} yield` : undefined} />
      </dl>
      <Earnings company={c} />
      <WorkingExpenses game={game} railroad={railroad} miles={miles} />

      {!noBonds && open !== 'repay' && (
        <>
          <h3>Bonds<Help topic="bonds" /></h3>
          <table className="rail-table fin-bonds">
            <thead><tr><th>Holders</th><th className="num">Amount</th><th className="num">Rate</th><th className="num">Due</th></tr></thead>
            <tbody>
              {ledger.map((l) => (
                <tr key={l.index}>
                  <td>{l.underwriter}{l.sinking > 0 ? <span className="quiet small"> · sinking fund</span> : null}</td>
                  <td className="num">{formatDollarsCompact(l.amount)}</td>
                  <td className="num">{formatPct(l.rate, 1)}</td>
                  <td className="num">{l.due ? `${MONTHS[l.due.month - 1]} ${l.due.year}` : 'Various'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

/** The monthly line, and the half-yearly accounts folded away beneath it. */
function Earnings({ company: c }: { company: CompanyState }) {
  const last = c.results.at(-1);
  return (
    <>
      <div className="fin-spark">
        <Sparkline values={c.results.map((r) => r.gross)} width={300} height={40} label="Gross earnings by month" />
        {last && <p className="quiet small">{MONTH_NAMES[last.month - 1]} {last.year}: {formatDollars(last.gross)} gross, {formatDollars(last.net)} net.</p>}
      </div>
      {c.accounts.length > 0 && (
        <details className="fin-more">
          <summary>Half-yearly accounts</summary>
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
                    <td className="num">{cur()}{a.earningsPerShare.toFixed(2)}</td>
                    <td className="num">{cur()}{a.dividend.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </>
  );
}
