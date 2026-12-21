import { Fragment, useState, type ReactNode } from 'react';
import type { WorthLine } from '../../sim/rail/worthBook';
import { MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import { buildReport, reportNewsPeriods, REPORT_LABEL, REPORT_MONTHS, type ReportEvery, type RoadReport, type Sums } from '../../sim/rail/report';
import { formatDollars } from '../format';
import { eighths } from './Ticker';
import type { Selection } from './selection';
import { RoadText } from './RoadText';
import { worldOf } from '../../sim/rail/railGame';
import { SPEED_WORD } from './EventPopup';
import { PeriodGazette, type GazettePrefs } from './Gazette';
import { cur } from '../../sim/rail/money';
import { Holdings } from './Holdings';
import { CompanyAccounts } from './CompanyAccounts';

const KEY = 'international-finance:rail:report';
const EVERY: ReportEvery[] = ['monthly', 'quarterly', 'yearly'];

export function useReportEvery() {
  const [every, setState] = useState<ReportEvery>(() => {
    try {
      const v = localStorage.getItem(KEY) as ReportEvery | null;
      return v && EVERY.includes(v) ? v : 'quarterly';
    } catch {
      return 'quarterly';
    }
  });
  const set = (v: ReportEvery) => {
    setState(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {
      // Only a convenience.
    }
  };
  return [every, set] as const;
}

const POP_KEY = 'international-finance:rail:report-popup';

/** Whether a report coming in opens as a window over the map instead of in its drawer. */
export function useReportPopUp() {
  const [on, setState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(POP_KEY) === '1';
    } catch {
      return false;
    }
  });
  const set = (v: boolean) => {
    setState(v);
    try {
      localStorage.setItem(POP_KEY, v ? '1' : '0');
    } catch {
      // Only a convenience.
    }
  };
  return [on, set] as const;
}

const pct = (now: number, before: number) => (before ? `${now >= before ? '+' : '−'}${Math.abs(((now - before) / Math.abs(before)) * 100).toFixed(1)}%` : '');
const tone = (now: number, before: number) => (now > before ? 'up' : now < before ? 'down' : '');
const money = (n: number) => (n < 0 ? `−${formatDollars(-n)}` : formatDollars(n));

function Change({ now, before, good = 'up' }: { now: number; before: number | undefined; good?: 'up' | 'down' }) {
  if (before === undefined || !before) return <td className="num quiet">–</td>;
  const t = tone(now, before);
  return <td className={`num ${t === '' ? '' : (t === good ? 'up' : 'down')}`}>{pct(now, before)}</td>;
}

const signed = (n: number) => (Math.abs(n) < 0.5 ? '–' : `${n > 0 ? '+' : '−'}${formatDollars(Math.abs(n))}`);

/** One line of your own account, which opens on what changed it over the period. */
function WorthRow({ l, period, from, open, onToggle }: { l: WorthLine; period: string; from: { year: number; month: number }; open: boolean; onToggle: () => void }) {
  const d = l.now - l.before;
  const p = period.toLowerCase();
  return (
    <>
      <tr className="worth-line">
        <th scope="row">
          <button type="button" className="link disclosure" aria-expanded={open} onClick={onToggle} data-tip={`What changed this over the ${p}`}>
            <span aria-hidden="true">{open ? '▾' : '▸'}</span> {l.label}
          </button>
        </th>
        <td className={`num${l.now < 0 ? ' down' : ''}`}>{money(l.now)}</td>
        <td className={`num small ${d > 0.5 ? 'up' : d < -0.5 ? 'down' : 'quiet'}`}>{signed(d)}</td>
      </tr>
      {open && (l.changes === null
        ? <tr className="report-sub"><th scope="row" colSpan={3} className="quiet small">The books for this line were opened during the {p}. Next {p} it will be accounted for in full.</th></tr>
        : <>
          <tr className="report-sub"><th scope="row" className="quiet">At the start of {MONTH_NAMES[from.month - 1]} {from.year}</th><td className="num quiet">{money(l.before)}</td><td /></tr>
          {l.changes.length === 0 && <tr className="report-sub"><th scope="row" colSpan={3} className="quiet small">No change.</th></tr>}
          {l.changes.map((c, i) => (
            <tr key={i} className="report-sub">
              <th scope="row">{c.label}{c.detail && <span className="quiet small"> · {c.detail}</span>}</th>
              <td />
              <td className={`num ${c.amount > 0 ? 'up' : 'down'}`}>{signed(c.amount)}</td>
            </tr>
          ))}
        </>)}
    </>
  );
}

function Books({ r, period }: { r: RoadReport; period: string }) {
  const rows: [string, keyof Sums, 'up' | 'down'][] = [['Gross earnings', 'gross', 'up'], ['Working expenses', 'expenses', 'down'], ['Interest', 'interest', 'down'], ['Net earnings', 'net', 'up']];
  return (
    <table className="report-table">
      <thead><tr><th scope="col">Earnings</th><th scope="col" className="num">{period}</th><th scope="col" className="num">The {period.toLowerCase()} before</th><th scope="col" className="num">Change</th></tr></thead>
      <tbody>
        {rows.map(([label, k, good]) => (
          <tr key={k} className={k === 'net' ? 'total' : ''}>
            <th scope="row">{label}</th>
            <td className={`num${r.now[k] < 0 ? ' down' : ''}`}>{money(r.now[k])}</td>
            <td className="num">{r.before ? money(r.before[k]) : '–'}</td>
            <Change now={r.now[k]} before={r.before?.[k]} good={good} />
          </tr>
        ))}
        <tr>
          <th scope="row">Expenses to gross</th>
          <td className="num">{r.now.gross > 0 ? `${Math.round((r.now.expenses / r.now.gross) * 100)}%` : '–'}</td>
          <td className="num">{r.before && r.before.gross > 0 ? `${Math.round((r.before.expenses / r.before.gross) * 100)}%` : '–'}</td>
          <td />
        </tr>
      </tbody>
    </table>
  );
}

function Road({ r, period, onOpen, link }: { r: RoadReport; period: string; onOpen: () => void; link: (text: string) => ReactNode }) {
  const move = r.price - r.priceBefore;
  const multiYear = new Set(r.actions.flatMap((g) => g.items.map((x) => x.year))).size > 1;
  return (
    <section className="report-road">
      <h3><button className="link road-link" data-tip="Open this railroad's window" onClick={onOpen}>{r.name}</button> <span className="quiet small">{r.miles.toLocaleString('en-US')} miles{r.strike ? ' · the men are on strike' : ''}</span></h3>
      <div className="report-cols">
        <div>
          <h4>Finances</h4>
          <Books r={r} period={period} />
          <dl className="facts">
            <div><dt>{r.treasury < 0 ? 'Floating debt' : 'Cash in the treasury'}</dt><dd className={r.treasury < 0 ? 'down' : ''}>{formatDollars(Math.abs(r.treasury))}</dd></div>
            <div><dt>Bonded debt</dt><dd>{formatDollars(r.bonds)}, costing {formatDollars(r.bondInterest)} a year</dd></div>
            <div><dt>Track and engines</dt><dd>{Math.round(r.condition * 100)} out of 100</dd></div>
          </dl>
        </div>
        <div>
          <h4>Construction</h4>
          {r.building.length === 0 && !r.actions.some((g) => g.id === 'building') && <p className="quiet small">Nothing building, and nothing opened.</p>}
          {r.building.length > 0 && (
            <ul className="plain report-works">
              {r.building.map((b, i) => (
                <li key={i}>
                  <span>{b.what}</span>
                  <span className={`quiet small${b.stalled ? ' down' : ''}`}>
                    {b.waiting ? 'Waiting on its charter' : `${formatDollars(b.spent)} of ${formatDollars(b.cost)} spent${b.stalled ? ', and stopped for want of money' : ''}`}
                  </span>
                  {!b.waiting && <div className="progress" role="img" aria-label={`${Math.round((b.spent / Math.max(1, b.cost)) * 100)}% of budget paid`}><span style={{ width: `${Math.min(100, (b.spent / Math.max(1, b.cost)) * 100)}%` }} /></div>}
                </li>
              ))}
            </ul>
          )}
          <h4>The Shares</h4>
          <dl className="facts">
            <div><dt>Price</dt><dd>{eighths(r.price)} <span className={move > 0 ? 'up' : move < 0 ? 'down' : 'quiet'}>{Math.abs(move) < 0.0625 ? 'unchanged' : `${move > 0 ? 'up' : 'down'} ${eighths(Math.abs(move))} (${pct(r.price, r.priceBefore)})`}</span></dd></div>
            <div><dt>Range</dt><dd>{eighths(r.low)} to {eighths(r.high)}</dd></div>
            <div><dt>Dividend</dt><dd>{r.dividend > 0 ? `${cur()}${r.dividend.toFixed(2)} a share a year, ${((r.dividend / Math.max(1, r.price)) * 100).toFixed(1)}% on the price` : 'None'}</dd></div>
            <div><dt>Your holding</dt><dd>{r.yours.toLocaleString('en-US')} shares, {Math.round((r.yours / r.shares) * 100)}%, worth {formatDollars(r.yours * r.price)}{r.income > 0 ? `, bringing ${formatDollars(r.income)} a year` : ''}</dd></div>
          </dl>
        </div>
      </div>
      {r.actions.length === 0 ? <p className="quiet small">Nothing to record this {period.toLowerCase()}.</p> : (() => {
        const all = r.actions.flatMap((g) => g.items.map((x) => ({ ...x, label: g.label })))
          .sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month) || (a.day ?? 0) - (b.day ?? 0));
        return (
          <div className="report-doings">
            <ul className="report-done small">
              {all.map((x, i) => <li key={i}><time>{x.day ? `${x.day} ` : ''}{MONTH_NAMES[x.month - 1]!.slice(0, 3)}{multiYear ? ` ${x.year}` : ''}</time><span><span className="quiet">{x.label}.</span> {link(x.text)}</span></li>)}
            </ul>
          </div>
        );
      })()}
    </section>
  );
}

/** The report, in its drawer under the Gazette. One just come in stops the clock, and offers to start it again. */
export function ReportPanel({ game, every, setEvery, onSelect, resumeSpeed = 0, morePending = false, onResume, gazettePrefs, setGazettePrefs, popUp, setPopUp, onClose }: { game: RailGameState; every: ReportEvery; setEvery: (e: ReportEvery) => void; onSelect: (s: Selection) => void; resumeSpeed?: number; morePending?: boolean; onResume?: () => void; gazettePrefs: GazettePrefs; setGazettePrefs: (p: GazettePrefs) => void; popUp?: boolean; setPopUp?: (v: boolean) => void; /** Given when the report is a pop-up window: put it away, the clock still stopped. */ onClose?: () => void }) {
  const r = buildReport(game, REPORT_MONTHS[every]);
  const period = every === 'monthly' ? 'Month' : every === 'quarterly' ? 'Quarter' : 'Year';
  const span = r.from.year === r.to.year && r.from.month === r.to.month
    ? `${MONTH_NAMES[r.to.month - 1]} ${r.to.year}`
    : `${MONTH_NAMES[r.from.month - 1]}${r.from.year === r.to.year ? '' : ` ${r.from.year}`} to ${MONTH_NAMES[r.to.month - 1]} ${r.to.year}`;
  const gain = r.worth - r.worthBefore;
  const { network } = worldOf(game);
  const link = (text: string) => <RoadText text={text} network={network} onSelect={onSelect} />;
  const tabs = [
    { id: 'you', label: 'You' },
    { id: 'dealings', label: 'Your dealings' },
    { id: 'news', label: 'The news' },
    { id: 'roads', label: 'Your roads' },
    ...r.roads.map((road) => ({ id: `road:${road.id}`, label: road.short ?? road.name })),
  ];
  const [tab0, setTab] = useState('you');
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [illicitOpen, setIllicitOpen] = useState(false);
  const tab = tabs.some((t) => t.id === tab0) ? tab0 : 'you';
  const [openLines, setOpenLines] = useState<Record<string, boolean>>({});
  const household = (
    <>
      <tr className="report-household">
        <th scope="row">
          <button type="button" className="link disclosure" aria-expanded={householdOpen} onClick={() => setHouseholdOpen(!householdOpen)}>
            <span aria-hidden="true">{householdOpen ? '▾' : '▸'}</span> Household and financing (net cash), this {period.toLowerCase()}
          </button>
        </th>
        <td className="num quiet">{signed(r.household)}</td><td />
      </tr>
      {householdOpen && (r.spending.length === 0
        ? <tr className="report-sub"><th scope="row" colSpan={3} className="quiet small">No spending rates recorded.</th></tr>
        : <>
          {r.spending.map((l) => (
            <tr key={l.label} className="report-sub"><th scope="row">{l.label}{l.household ? '' : <span className="quiet small"> · not household</span>}<span className="quiet small"> · closing monthly rate</span></th><td className="num quiet">{formatDollars(l.monthly)}</td><td /></tr>
          ))}
          {r.spending.some((l) => !l.household) && <tr className="report-sub"><th scope="row">Total monthly rate at close</th><td className="num quiet">{formatDollars(r.spending.reduce((s, l) => s + l.monthly, 0))}</td><td /></tr>}
        </>)}
    </>
  );
  const illicitTotal = r.illicit.reduce((s, l) => s + l.amount, 0);
  const illicit = illicitTotal > 0 && (
    <>
      <tr className="report-illicit">
        <th scope="row" data-tip="What your schemes put in your pocket. Already counted in your cash.">
          <button type="button" className="link disclosure" aria-expanded={illicitOpen} onClick={() => setIllicitOpen(!illicitOpen)}>
            <span aria-hidden="true">{illicitOpen ? '▾' : '▸'}</span> Illicit income, this {period.toLowerCase()}
          </button>
        </th>
        <td className="num quiet">{formatDollars(illicitTotal)}</td><td />
      </tr>
      {illicitOpen && r.illicit.map((l) => (
        <tr key={l.label} className="report-sub"><th scope="row">{l.label}</th><td className="num quiet">{formatDollars(l.amount)}</td><td /></tr>
      ))}
    </>
  );
  return (
    <section className={onClose ? 'report-window' : 'report report-drawer'} aria-label={`${REPORT_LABEL[every]} report`}>
        <header className="report-head">
          <div>
            <p className="label">{REPORT_LABEL[every]} report</p>
            <h2>{span}</h2>
            <p className="quiet small">{game.monthClose?.reports ? 'Completed accounts — balances fixed at close' : game.archive.length ? 'Older accounts — historic results, live balances until the next close' : 'No completed month yet — live account'}</p>
          </div>
          <div className="report-head-tools">
            {setPopUp && (
              <label className="check small report-popup-box" data-tip="Automatically pause and open a report window at the selected reporting interval. Untick to open the Reports tab of the Baron’s Desk instead.">
                <input type="checkbox" checked={!!popUp} onChange={(e) => setPopUp(e.target.checked)} />
                Pop up automatically
              </label>
            )}
            <div className="segmented" role="group" aria-label="How often the report comes">
              {EVERY.map((e) => <button key={e} className={every === e ? 'active' : ''} aria-pressed={every === e} onClick={() => setEvery(e)}>{REPORT_LABEL[e]}</button>)}
            </div>
          </div>
        </header>

        <nav className="detail-tabs report-tabs" role="tablist" aria-label="Parts of the report">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </nav>

        {tab === 'you' && <>
        <section className="report-you">
          <div>
            <h3>Your Own Account</h3>
            {every === 'monthly' && game.monthClose && (
              <dl className="facts" aria-label="Monthly cash reconciliation">
                <div><dt>Opening cash</dt><dd>{game.monthClose.cash.opening === null ? 'Not recorded' : formatDollars(game.monthClose.cash.opening)}</dd></div>
                <div><dt>Booked cash movements</dt><dd>{signed(Object.values(game.monthClose.cash.lines).reduce((sum, amount) => sum + amount, 0))}</dd></div>
                {game.monthClose.cash.unitemized !== null && Math.abs(game.monthClose.cash.unitemized) >= 0.005 &&
                  <div><dt>Unitemized difference</dt><dd>{signed(game.monthClose.cash.unitemized)}</dd></div>}
                <div><dt>Closing cash</dt><dd>{formatDollars(game.monthClose.cash.closing)}</dd></div>
              </dl>
            )}
            <table className="report-table worth-lines">
              <thead><tr><th scope="col"><span className="sr-only">Line</span></th><th scope="col" className="num">{game.monthClose?.reports ? "At close" : "Now"}</th><th scope="col" className="num">This {period.toLowerCase()}</th></tr></thead>
              <tbody>
                {r.worthLines.map((l) => {
                  const debt = l.id === 'marginLoan' || l.id === 'personalLoan' || l.id === 'backers';
                  const first = debt && r.worthLines.find((x) => x.id === 'marginLoan' || x.id === 'personalLoan' || x.id === 'backers') === l;
                  return <Fragment key={l.id}>
                    {first && <>{illicit}{household}</>}
                    <WorthRow l={l} period={period} from={r.from} open={!!openLines[l.id]} onToggle={() => setOpenLines({ ...openLines, [l.id]: !openLines[l.id] })} />
                  </Fragment>;
                })}
                {!r.worthLines.some((x) => x.id === 'marginLoan' || x.id === 'personalLoan' || x.id === 'backers') && <>{illicit}{household}</>}
                <tr className="total"><th scope="row">Net worth</th><td className="num">{money(r.worth)}</td><td className={`num ${gain > 0 ? 'up' : gain < 0 ? 'down' : 'quiet'}`}>{signed(gain)}</td></tr>
                <tr><th scope="row">Change over the {period.toLowerCase()}</th><td colSpan={2} className={`num ${gain >= 0 ? 'up' : 'down'}`}>{gain >= 0 ? '+' : '−'}{formatDollars(Math.abs(gain))} {r.worthBefore ? `(${pct(r.worth, r.worthBefore)})` : ''}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
              <h3>A Year at the Shown Rates</h3>
              <table className="report-table">
                <tbody>
                  {r.yearly.map((y) => <tr key={y.label}><th scope="row">{y.label}</th><td className={`num${y.amount < 0 ? ' down' : ''}`}>{money(y.amount)}</td></tr>)}
                  <tr className="total"><th scope="row">Left over</th><td className="num">{money(r.yearly.reduce((s, y) => s + y.amount, 0))}</td></tr>
                </tbody>
              </table>
              <p className="quiet small">Income your money earns and what your life costs, before anything you make or lose on prices.</p>
          </div>
        </section>
        <section className="report-you">
          <div className="report-wide">
              <p className="quiet small">Holdings at quoted prices; the net worth account excludes your own immediate price impact.</p>
              <Holdings positions={r.positions} onRoad={(id) => onSelect({ kind: 'railroad', id })} />
          </div>
        </section>
        </>}

        {tab === 'dealings' && <section className="report-you">
          <div>
            <h3>Your Dealings</h3>
            {r.dealings.length === 0 ? <p className="quiet small">You neither bought nor sold on the market this {period.toLowerCase()}.</p> : (
              <>
                <p className="small">
                  Bought {formatDollars(r.dealings.filter((d) => d.side === 'buy').reduce((s, d) => s + d.amount, 0))}, sold {formatDollars(r.dealings.filter((d) => d.side === 'sell').reduce((s, d) => s + d.amount, 0))}, in {r.dealings.length} {r.dealings.length === 1 ? 'trade' : 'trades'}.
                </p>
                <table className="report-table dealings">
                  <tbody>
                    {r.dealings.map((d, i) => (
                      <tr key={i}>
                        <td className="quiet">{MONTH_NAMES[d.month - 1]!.slice(0, 3)}</td>
                        <td className={d.side === 'buy' ? 'up' : 'down'}>{d.pool ? (d.side === 'buy' ? 'Put in' : 'Paid out') : d.short ? (d.side === 'buy' ? 'Covered' : 'Shorted') : d.side === 'buy' ? 'Bought' : 'Sold'}</td>
                        <th scope="row">{d.railroad ? <button className="link" onClick={() => onSelect({ kind: 'railroad', id: d.railroad! })}>{d.name}</button> : d.name}</th>
                        <td className="num">{d.qty}{d.margin ? ', margin' : ''}</td>
                        <td className="num">{formatDollars(d.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
          <div>
            <h3>Private Life</h3>
            {r.diary.length === 0 ? <p className="quiet small">Nothing worth writing down. You were at the office.</p> : (
              <ul className="report-diary">
                {r.diary.map((d, i) => <li key={i}><time>{d.day ? `${d.day} ` : ''}{MONTH_NAMES[d.month - 1]!.slice(0, 3)}</time>{link(d.text)}</li>)}
              </ul>
            )}
          </div>
        </section>}

        {tab === 'news' && <PeriodGazette game={game} network={network} months={reportNewsPeriods(game, r.months)} prefs={gazettePrefs} setPrefs={setGazettePrefs} onSelect={onSelect} />}

        {tab === 'roads' && <section aria-label="Company comparison" className="report-company-comparison">
          <h3>Your roads · {period.toLowerCase()} accounts</h3>
          <p className="quiet small">{game.monthClose?.reports ? 'Completed period results and balances fixed at close.' : 'Historic results; balances may be live until the next close.'} Select a company for its full report.</p>
          <CompanyAccounts mode="period" rows={r.roads.map(road=>{
            const works=road.building.filter(b=>!b.waiting),budget=works.reduce((sum,b)=>sum+Math.max(0,b.cost),0),spent=works.reduce((sum,b)=>sum+Math.max(0,b.spent),0);
            return ({
            id:road.id,name:road.name,ownership:road.shares>0?road.yours/road.shares:undefined,
            treasury:road.treasury,net:road.now.net,gross:road.now.gross,expenses:road.now.expenses,interest:road.now.interest,
            ratio:road.now.gross>0?road.now.expenses/road.now.gross:undefined,bonds:road.bonds,price:road.price,
            dividend:road.dividend,condition:road.condition,miles:road.miles,status:road.strike?'Strike':'No strike recorded',
            priorNet:road.before?.net,priceChange:road.priceBefore>0?road.price/road.priceBefore-1:undefined,
            constructionCount:works.length,constructionRemaining:budget>0?Math.max(0,budget-spent):undefined,constructionProgress:budget>0?Math.min(1,spent/budget):undefined,
          });})} onRoad={id=>setTab(`road:${id}`)}/>
        </section>}
        {r.roads.filter((road) => tab === `road:${road.id}`).map((road) => (
          <Road key={road.id} r={road} period={period} link={link} onOpen={() => onSelect({ kind: 'railroad', id: road.id })} />
        ))}

        {(onClose || (resumeSpeed > 0 && onResume)) && (
          <div className="report-actions">
            {onClose && <button className={resumeSpeed > 0 && onResume ? 'secondary' : 'primary'} autoFocus={!(resumeSpeed > 0 && onResume)} onClick={onClose}>Carry on, paused</button>}
            {resumeSpeed > 0 && onResume && <button className="primary" autoFocus onClick={onResume} data-tip={`The clock stopped for the report. The next comes ${every === 'monthly' ? 'next month' : every === 'quarterly' ? 'next quarter' : 'in January'}.`}>{morePending ? 'Review next notice' : `Carry on at ${SPEED_WORD[resumeSpeed] ?? 'speed'}`}</button>}
          </div>
        )}
    </section>
  );
}
