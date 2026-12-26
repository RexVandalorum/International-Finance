import { localNet } from '../../sim/rail/localAccrual';
import { Fragment, useState, type ReactNode } from 'react';
import { bondLedger } from '../../sim/rail/banks';
import { routeMiles, type Network } from '../../sim/rail/network';
import {
  earningsPerShare, floatingDebt, operatingRatio, PAR, receivershipLimit, trailing, type CompanyState, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { BondLedger } from './BondLedger';
import { BondSale, BuyIn, StockIssue } from './FinanceDesk';
import { treasuryShares } from '../../sim/rail/treasuryStock';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { isDirectorLoan } from '../../sim/rail/directorLoans';
import { LloydsDesk } from './FinanceHousesPanel';
import { notePrice, noteSaleProblem, noteSaleProceeds, noteSaleSizes } from '../../sim/rail/noteSale';
import { coin } from '../../sim/rail/money';
import { pledgedTo } from '../../sim/rail/pledges';
import { creditView } from './creditView';
import { earningsView } from './whyView';
import { openBooksOf, OfficeDoor, type DoorTo } from './officeDoor';
import { WorkingExpenses } from './WorkingExpenses';

// A road's finance tab: its money in a few tiles, and for a road you run,
// three icons at the top that open the desks for raising and repaying it.

type Desk = 'stock' | 'buyin' | 'bonds' | 'repay';

const DESKS: { id: Desk; icon: IconName; label: string; tip: string }[] = [
  { id: 'stock', icon: 'stock', label: 'Issue Shares', tip: 'Issue new shares, or sell those held in the treasury, to the public' },
  { id: 'buyin', icon: 'buyin', label: 'Buy In Shares', tip: 'Buy the road\'s shares back into its treasury' },
  { id: 'bonds', icon: 'bonds', label: 'Sell Bonds', tip: 'Borrow through a banking house' },
  { id: 'repay', icon: 'repay', label: 'Pay Off Bonds', tip: 'Call in bonds before they fall due' },
];

const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

export function Tile({ label, value, sub, tone, tip, wide = false, office }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'up' | 'down'; tip?: string; wide?: boolean; /** The page of the Statistician's Office where the figure is made up. */ office?: DoorTo | false | undefined }) {
  return (
    <div className={`fin-tile${wide ? ' fin-tile-wide fin-tile-row' : ''}`} data-tip={tip}>
      <dt>{label}</dt>
      <dd><strong className={tone ?? ''}><OfficeDoor to={office} tip={tip}>{value}</OfficeDoor></strong>{sub ? <span className="quiet">{sub}</span> : null}</dd>
    </div>
  );
}

export function FinanceTab({ network, game, railroad, mine, act }: {
  network: Network; game: RailGameState; railroad: string; mine: boolean; act: (a: RailAction) => void;
}) {
  const c = game.companies[railroad]!;
  const [desk, setDesk] = useState<Desk | null>(null);
  const [selling, setSelling] = useState<number | null>(null);
  const miles = routeMiles(network.railroads.get(railroad)!);
  const floating = floatingDebt(c);
  const pledged = pledgedTo(game, railroad);
  const towns = (game.pledges ?? []).filter((p) => p.railroad === railroad).length;
  const limit = receivershipLimit(c);
  const ledger = bondLedger(c);
  const t = trailing(c.results);
  const open = mine ? desk : null;
  const credit = creditView(game, railroad);
  const year = earningsView(game, railroad);
  const noBonds = ledger.length === 0;
  const local = game.operatingAccrual?.roads[railroad];
  const close = game.monthClose?.roads[railroad];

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
          {open === 'repay' && <BondLedger game={game} railroad={railroad} company={c} year={game.year} month={game.month} mine act={act} />}
        </div>
      )}

      <h3>Capital<Help topic="capital" /></h3>
      <dl className="fin-tiles">
        <Tile label={floating > 0 ? 'Floating Debt' : 'Cash in Hand'} value={formatDollarsCompact(floating > 0 ? floating : c.treasury)} tone={floating > 0 ? 'down' : undefined} />
        <Tile label="Bonded Debt" value={formatDollarsCompact(c.bonds)} sub={c.bonds > 0 ? `${formatDollarsCompact(c.bondInterest)} a year, ${formatPct(c.bondInterest / c.bonds, 1)}` : 'None'} />
        {credit && <Tile label="Credit" value={credit.word} tone={credit.weak ? 'down' : undefined} sub={c.receivership > 0 ? 'With a receiver' : `Borrows at about ${credit.rate}`} tip={credit.tip} />}
        <Tile label="Capital Stock" value={formatDollarsCompact(c.shares * PAR)} sub={`${c.shares.toLocaleString('en-US')} shares${treasuryShares(c) > 0 ? `, ${treasuryShares(c).toLocaleString('en-US')} more in the treasury` : ''}`} />
        <Tile label="Market Value" value={formatDollarsCompact(c.shares * c.price)} sub={`${coin(c.price, 2)} a share`} />
        <Tile label="Capital a Mile" value={miles > 0 ? formatDollarsCompact((c.shares * PAR + c.bonds) / miles) : '—'} sub={miles > 0 ? `${miles.toLocaleString('en-US')} miles` : 'No track yet'} />
        <Tile label="Spent on Track" value={formatDollarsCompact(c.invested)} />
        {pledged > 0 && <Tile label="Town Bonds to Come" value={formatDollarsCompact(pledged)} sub={`${towns} town${towns === 1 ? '' : 's'} paying in, if they pay`} />}
      </dl>
      {floating > 0 && (
        <p className={`small ${floating > limit * 0.6 ? 'down' : 'quiet'}`}>Floating debt costs 10% a year. Past {formatDollars(limit)} the creditors go to court and a receiver takes the line.</p>
      )}

      {local && (
        <>
          <h3>Local Traffic This Month</h3>
          <p className="quiet small">Through {game.operatingAccrual!.days} completed {game.operatingAccrual!.days === 1 ? 'day' : 'days'}. Through traffic, fixed upkeep, interest and leases still settle monthly.</p>
          <dl className="fin-tiles">
            <Tile label="Local receipts" value={formatDollars(Math.round(local.revenue))} />
            <Tile label="Local working costs" value={formatDollars(Math.round(local.runningCost + local.wear))} sub="Including track wear" />
            <Tile label="Local contribution" value={formatDollars(Math.round(localNet(local)))} tone={localNet(local) < 0 ? 'down' : 'up'} />
            <Tile label="Paid into the treasury" value={formatDollars(local.posted)} sub={c.lease ? 'Leased earnings settle monthly' : 'Already included in cash in hand'} />
          </dl>
        </>
      )}
      {close && game.monthClose && (
        <>
          <h3>Accounts for {MONTHS[game.monthClose.month - 1]} {game.monthClose.year}</h3>
          <dl className="fin-tiles">
            <Tile label="Operating net" value={formatDollars(close.operatingNet)} />
            <Tile label="Paid in by the day" value={formatDollars(close.localPosted)} sub="Local operating cash" />
            <Tile label="Paid in at month's end" value={formatDollars(close.settlement)} sub="Remaining operating cash" />
            <Tile label="Final reported net" value={formatDollars(close.result.net)} sub="After monthly adjustments" />
            <Tile label="Daily construction cash" value={formatDollars(close.constructionCash)} sub="Less aid received, and not counted in earnings" />
          </dl>
        </>
      )}
      <h3>Last 12 Completed Months</h3>
      <dl className="fin-tiles">
        <Tile label="Gross" value={formatDollarsCompact(t.gross)} office={openBooksOf(game, railroad, { k: 'gross' })} />
        <Tile label="Expenses" value={formatDollarsCompact(t.expenses)} office={openBooksOf(game, railroad, { k: 'expenses' })} sub={`${formatPct(operatingRatio(c.results))} of gross`} />
        <Tile label="Interest" value={formatDollarsCompact(t.interest)} office={openBooksOf(game, railroad, { k: 'interest' })} />
        <Tile label="Net" value={formatDollarsCompact(t.net)} office={openBooksOf(game, railroad)} tone={t.net < 0 ? 'down' : undefined} />
        {year && <Tile label="On a Year Ago" value={year.change} tone={year.tone} sub="Last 3 months" tip={year.tip} />}
        <Tile label="Net a Share" value={`${coin(earningsPerShare(c), 2)}`} />
        <Tile label="Dividend" value={c.dividend > 0 ? `${coin(c.dividend, 2)}` : 'None'} sub={c.dividend > 0 ? `${formatPct(c.dividend / c.price)} yield` : undefined} />
        <HalfYears company={c} />
      </dl>
      <WorkingExpenses game={game} railroad={railroad} miles={miles} mine={mine} />

      {!noBonds && open !== 'repay' && (
        <>
          <h3>Bonds<Help topic="bonds" /></h3>
          <table className="rail-table fin-bonds">
            <thead><tr><th>Holders</th><th className="num">Amount</th><th className="num">Rate</th><th className="num">Due</th></tr></thead>
            <tbody>
              {ledger.map((l) => {
                const issue = l.index >= 0 ? c.issues?.[l.index] : undefined;
                const yours = !!issue && isDirectorLoan(issue);
                const isOpen = yours && selling === l.index;
                return (
                  <Fragment key={l.index}>
                    <tr className={isOpen ? 'open' : undefined}>
                      <td>
                        {l.underwriter}{l.sinking > 0 ? <span className="quiet small"> · sinking fund</span> : null}
                        {yours && (
                          <IconButton icon="sell" className="sell" label={`Sell your note of ${formatDollars(l.amount)}`}
                            tip={noteSaleProblem(game, railroad, l.index, l.amount) ?? `Sell your note to the Street, about ${formatDollars(noteSaleProceeds(game, railroad, l.index, l.amount))} for all of it`}
                            onClick={() => setSelling(isOpen ? null : l.index)} />
                        )}
                      </td>
                      <td className="num">{formatDollarsCompact(l.amount)}</td>
                      <td className="num">{formatPct(l.rate, 1)}</td>
                      <td className="num">{l.due ? `${MONTHS[l.due.month - 1]} ${l.due.year}` : 'Various'}</td>
                    </tr>
                    {isOpen && (
                      <tr className="desk"><td colSpan={4}>
                        <NoteSale game={game} railroad={railroad} index={l.index} amount={l.amount} act={(a) => { act(a); setSelling(null); }} />
                      </td></tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      <LloydsDesk game={game} act={act} railroad={railroad} />
    </div>
  );
}

/** Selling your director's note to the Street, by the parcel or whole. */
function NoteSale({ game, railroad, index, amount, act }: { game: RailGameState; railroad: string; index: number; amount: number; act: (a: RailAction) => void }) {
  const price = notePrice(game, railroad, index, amount);
  return (
    <div className="note-sale">
      <p className="small" data-tip="The Street pays what the road's bonds fetch, more for a note that pays a better rate than they do and less for a poorer one, and the broker takes his commission. The road then owes the buyers on the same terms.">
        The Street would take all of it at <strong>{Math.round(price * 100)}</strong>.
      </p>
      <div className="chips">
        {noteSaleSizes(amount).map((face) => {
          const why = noteSaleProblem(game, railroad, index, face);
          return (
            <button key={face} type="button" className="chip" disabled={!!why}
              data-tip={why ?? `About ${formatDollars(noteSaleProceeds(game, railroad, index, face))} after the commission`}
              onClick={() => !why && act({ type: 'sellDirectorNote', railroad, index, face })}>
              {face === amount ? `All ${formatDollars(face)}` : formatDollars(face)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The half-yearly accounts, folded away in a box across the foot of the last twelve months. */
function HalfYears({ company: c }: { company: CompanyState }) {
  return (
    <div className="fin-tile fin-tile-wide">
      <dt className="sr-only">Half-yearly accounts</dt>
      <dd>
        {c.accounts.length === 0 ? <span className="quiet">No half-yearly accounts struck yet.</span> : (
          <details className="fin-more">
            <summary>Half-Yearly Accounts</summary>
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
                      <td className="num">{coin(a.earningsPerShare, 2)}</td>
                      <td className="num">{coin(a.dividend, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </dd>
    </div>
  );
}
