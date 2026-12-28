import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import type { WorthChange, WorthLine } from '../../sim/rail/worthBook';
import { at, type OfficeView, type SplitId, type Step } from '../../sim/rail/officeBooks';
import { MONTH_NAMES, type RailGameState } from '../../sim/rail/railGame';
import { buildReport, REPORT_MONTHS, type ReportEvery, type RoadReport, type Sums } from '../../sim/rail/report';
import { formatDollars } from '../format';
import { coin, eighths } from '../../sim/rail/money';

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
      // On unless the player has turned it off.
      return localStorage.getItem(POP_KEY) !== '0';
    } catch {
      return true;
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

const SIZE_KEY = 'international-finance:rail:report-size';
type Size = { width: number; height: number };

function savedSize(): Size | null {
  try {
    const v = JSON.parse(localStorage.getItem(SIZE_KEY) ?? 'null') as Partial<Size> | null;
    return v && Number.isFinite(v.width) && Number.isFinite(v.height) && v.width! >= 360 && v.height! >= 280 ? { width: v.width!, height: v.height! } : null;
  } catch {
    return null;
  }
}

/** The report's pop-up window: one size for every tab, which the player can drag from the corner and which is kept for the next report. */
export function ReportWindow({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size] = useState(savedSize);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let first = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ro = new ResizeObserver(() => {
      // The first call is the window opening at its size, not the player dragging it.
      if (first) { first = false; return; }
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          localStorage.setItem(SIZE_KEY, JSON.stringify({ width: Math.round(el.offsetWidth), height: Math.round(el.offsetHeight) }));
        } catch {
          // Only a convenience.
        }
      }, 200);
    });
    ro.observe(el);
    return () => { ro.disconnect(); clearTimeout(timer); };
  }, []);
  return (
    <div ref={box} className="modal report report-window" style={size ? { width: size.width, height: size.height } : undefined}>
      {children}
    </div>
  );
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

const UNIT = { monthly: 'month', quarterly: 'quarter', yearly: 'year' } as const;
/** The Office's page for a figure of a report: the same months, closed where the report was. */
export function reportView(game: RailGameState, every: ReportEvery, path: Step[], split?: SplitId): OfficeView {
  const last = game.archive[0];
  return { path, ...(split ? { split } : {}), period: { unit: UNIT[every], ...(game.monthClose?.reports && last ? { end: at(last) } : {}) }, beside: 'before' };
}
/** A figure of the report that opens the Office where it is made up. */
function Door({ to, children }: { to: (() => void) | undefined; children: ReactNode }) {
  return to ? <button type="button" className="link report-door" data-tip="Open it in the Statistician’s Office" onClick={to}>{children}</button> : <>{children}</>;
}

/** One line of your own account, which opens on what changed it over the period. */
function WorthRow({ l, period, from, open, onToggle, onOffice }: { l: WorthLine; period: string; from: { year: number; month: number }; open: boolean; onToggle: () => void; onOffice?: (path: Step[]) => void }) {
  const part: Step[] = [{ k: 'worth' }, { k: 'part', id: l.id }];
  const further = (c: WorthChange): Step | undefined => (l.id === 'cash' ? (c.label === 'Not itemized' ? undefined : { k: 'flow', id: c.label }) : c.key ? { k: 'item', id: c.key } : undefined);
  const d = l.now - l.before;
  const p = period.toLowerCase();
  return (
    <>
      <tr className="worth-line">
        <th scope="row">
          <button type="button" className="link disclosure" aria-expanded={open} onClick={onToggle} data-tip={l.tip ? `${l.tip} Open it to see what changed this ${p}.` : `What changed this over the ${p}`}>
            <span aria-hidden="true">{open ? '▾' : '▸'}</span> {l.label}
          </button>
        </th>
        <td className={`num${l.now < 0 ? ' down' : ''}`}><Door to={onOffice && (() => onOffice(part))}>{money(l.now)}</Door></td>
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
              <td className={`num ${c.amount > 0 ? 'up' : 'down'}`}><Door to={onOffice && further(c) && (() => onOffice([...part, further(c)!]))}>{signed(c.amount)}</Door></td>
            </tr>
          ))}
        </>)}
    </>
  );
}

function Books({ r, period, onOffice }: { r: RoadReport; period: string; onOffice?: (path: Step[]) => void }) {
  const rows: [string, keyof Sums, 'up' | 'down'][] = [['Gross earnings', 'gross', 'up'], ['Working expenses', 'expenses', 'down'], ['Interest', 'interest', 'down'], ['Net earnings', 'net', 'up']];
  return (
    <table className="report-table">
      <thead><tr><th scope="col">Earnings</th><th scope="col" className="num">{period}</th><th scope="col" className="num">The {period.toLowerCase()} before</th><th scope="col" className="num">Change</th></tr></thead>
      <tbody>
        {rows.map(([label, k, good]) => (
          <tr key={k} className={k === 'net' ? 'total' : ''}>
            <th scope="row">{label}</th>
            <td className={`num${r.now[k] < 0 ? ' down' : ''}`}><Door to={onOffice && (() => onOffice(k === 'net' ? [] : [{ k } as Step]))}>{money(r.now[k])}</Door></td>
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

export function Road({ r, period, onOpen, link, onOffice }: { r: RoadReport; period: string; onOpen: () => void; link: (text: string) => ReactNode; onOffice?: (path: Step[]) => void }) {
  const move = r.price - r.priceBefore;
  const multiYear = new Set(r.actions.flatMap((g) => g.items.map((x) => x.year))).size > 1;
  return (
    <section className="report-road">
      <h3><button className="link road-link" data-tip="Open this railroad's window" onClick={onOpen}>{r.name}</button> <span className="quiet small">{r.miles.toLocaleString('en-US')} miles{r.strike ? ' · the men are on strike' : ''}</span></h3>
      <div className="report-cols">
        <div>
          <h4>Finances</h4>
          <Books r={r} period={period} {...(onOffice ? { onOffice } : {})} />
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
            <div><dt>Dividend</dt><dd>{r.dividend > 0 ? `${coin(r.dividend, 2)} a share a year, ${((r.dividend / Math.max(1, r.price)) * 100).toFixed(1)}% on the price` : 'None'}</dd></div>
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

export function PersonalAccounts({game,every,onOffice}:{game:RailGameState;every:ReportEvery;onOffice:(view:OfficeView)=>void}) {
  const office = (path: Step[], split?: SplitId) => onOffice(reportView(game, every, path, split));
  const r = buildReport(game, REPORT_MONTHS[every]);
  const period = every === 'monthly' ? 'Month' : every === 'quarterly' ? 'Quarter' : 'Year';
  const gain = r.worth - r.worthBefore;
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [illicitOpen, setIllicitOpen] = useState(false);
  const [openLines, setOpenLines] = useState<Record<string, boolean>>({});
  const household = (
    <>
      <tr className="report-household">
        <th scope="row">
          <button type="button" className="link disclosure" aria-expanded={householdOpen} onClick={() => setHouseholdOpen(!householdOpen)}>
            <span aria-hidden="true">{householdOpen ? '▾' : '▸'}</span> Household and financing (net cash), this {period.toLowerCase()}
          </button>
        </th>
        <td className="num quiet"><Door to={r.household ? () => office([{ k: 'worth' }, { k: 'part', id: 'cash' }, { k: 'flow', id: 'The household' }]) : undefined}>{signed(r.household)}</Door></td><td />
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
<section className="report-you">
          <div>
            <h3>Your Own Account</h3>
            {every === 'monthly' && game.monthClose && (
              <dl className="facts" aria-label="Monthly cash reconciliation">
                <div><dt>Opening cash</dt><dd>{game.monthClose.cash.opening === null ? 'Not recorded' : formatDollars(game.monthClose.cash.opening)}</dd></div>
                <div><dt>Booked cash movements</dt><dd>{signed(Object.values(game.monthClose.cash.lines).reduce((sum, amount) => sum + amount, 0))}</dd></div>
                {game.monthClose.cash.unitemized !== null && Math.abs(game.monthClose.cash.unitemized) >= 0.005 &&
                  <div><dt>Not itemized</dt><dd>{signed(game.monthClose.cash.unitemized)}</dd></div>}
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
                    <WorthRow l={l} period={period} from={r.from} open={!!openLines[l.id]} onToggle={() => setOpenLines({ ...openLines, [l.id]: !openLines[l.id] })} onOffice={(path) => office(path)} />
                  </Fragment>;
                })}
                {!r.worthLines.some((x) => x.id === 'marginLoan' || x.id === 'personalLoan' || x.id === 'backers') && <>{illicit}{household}</>}
                <tr className="total"><th scope="row">Net worth</th><td className="num"><Door to={() => office([{ k: 'worth' }])}>{money(r.worth)}</Door></td><td className={`num ${gain > 0 ? 'up' : gain < 0 ? 'down' : 'quiet'}`}><Door to={() => office([{ k: 'worth' }], 'moved')}>{signed(gain)}</Door></td></tr>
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
          );
}
