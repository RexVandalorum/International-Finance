import { CorpOfficers } from './CorpOfficers';
import { useMemo, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { monthIndex } from '../../sim/rail/industry';
import {
  ageOf, callable, CARE, classesFor, creditLimit, CREW_PAY, defaultLineName, estimateLineYear, FOREIGN_PORTS, ferryTrips, fleetValue, foundLineProblem, homePorts, isAbroad,
  KIND_SPECS, lanesOf, LINE_BOND_YEARS, LINE_KINDS, lineBondRate, lineBondRoom, lineDebt, lineSalePrice, lineValue, orderProblem, PACES, PAYOUTS, planLine, RATE_LEVELS,
  sellLineProblem, VESSEL_RESALE, VESSELS, vesselCost, vesselValue, type LineKind, type LineLevers, type LineShape, type ShippingLine, type VesselClass,
} from '../../sim/rail/shipping';
import { firmBooksOf, OfficeDoor } from './officeDoor';
import { formatDollars, formatDollarsCompact } from '../format';
import { Tile } from './FinanceTab';
import { Segmented } from './IndustryDesk';
import { Help, Icon, type IconName } from './Icons';
import { CoinInput } from './CoinInput';
import { hasCompanies, yourPart } from '../../sim/rail/worksCompany';
import { outsideDemand } from '../../sim/rail/companyShares';
import { ExtraDividend, FirmShares, OwnerRows, PayInRow } from './CompanyPage';
import { WarnLine } from './WarnLine';

const KIND_COLOR: Record<LineKind, string> = { river: '#7a5230', lake: '#2f6f8f', ocean: '#1f3f6b', ferry: '#6b6b2f' };
const pct = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => Math.round(x).toLocaleString('en-US');

/** A line's mark: a boat in a disc of its waters' colour. */
export function LineGlyph({ kind, size = 18 }: { kind: LineKind; size?: number }) {
  return (
    <svg className="works-glyph" width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true">
      <circle r="7.4" fill={KIND_COLOR[kind]} />
      <g transform="translate(-5.2 -5.6) scale(0.65)" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.5 10.5h13l-2 3.5h-9z" /><path d="M8 10.5V2l4.5 7H8" />
      </g>
    </svg>
  );
}

/** A port's name cut to its first place, for tight tables. */
const shortPort = (network: Network, id: string) => portName(network, id).split(/,| and /)[0]!;
const portName = (network: Network, id: string) => (isAbroad(id) ? FOREIGN_PORTS.find((f) => f.id === id)?.name ?? id : network.cities.get(id)?.name ?? id);

/** The boat a new line of this kind would start with: the best earner on the home port's best calls. */
function bestStart(game: RailGameState, network: Network, kind: LineKind, home: string, calls?: string[]) {
  const picks = calls ?? bestCalls(game, network, kind, home);
  let best: { cls: VesselClass; net: number; cost: number; calls: string[] } | null = null;
  for (const cls of classesFor(kind, game.year)) {
    const shape = draftLine(game, kind, home, picks, cls);
    const e = estimateLineYear(game, network, shape);
    const cost = vesselCost(game, cls);
    if (!best || e.net / cost > best.net / best.cost) best = { cls, net: e.net, cost, calls: picks };
  }
  return best;
}

function draftLine(game: RailGameState, kind: LineKind, home: string, calls: string[], cls: VesselClass, boats = 1): LineShape {
  const now = monthIndex(game.year, game.month);
  return {
    kind, home, calls, rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, treasury: 0,
    fleet: Array.from({ length: boats }, (_, i) => ({ id: i + 1, cls, name: '', built: now, cost: vesselCost(game, cls) })),
  };
}

/** The ports a line from home would do best to call at: those it trades most with. */
function bestCalls(game: RailGameState, network: Network, kind: LineKind, home: string): string[] {
  if (kind === 'ferry') return [];
  const all = callable(game, network, kind, home);
  const lanes = lanesOf(game, network, kind, home, all);
  return lanes
    .filter((l) => l.from === home || l.to === home)
    .map((l) => ({ id: l.from === home ? l.to : l.from, v: (l.tons + l.passengers * 4) * Math.sqrt(Math.max(30, l.miles)) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, Math.min(3, KIND_SPECS[kind].maxCalls))
    .map((x) => x.id);
}

/** The form to found a shipping line: its waters, its home port, its calls, its first boat and its capital. */
export function FoundLine({ network, game, act, kind, setKind, home, setHome, onFounded }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void;
  kind: LineKind | undefined; setKind: (k: LineKind) => void; home: string; setHome: (c: string) => void; onFounded: () => void;
}) {
  const [name, setName] = useState('');
  const [calls, setCalls] = useState<string[] | null>(null);
  const [cls, setCls] = useState<VesselClass | null>(null);
  const [capital, setCapital] = useState<number | null>(null);
  const [stake, setStake] = useState(1);
  const kinds = LINE_KINDS.filter((k) => homePorts(game, network, k).length > 0);
  const homes = useMemo(() => {
    if (!kind) return [];
    return homePorts(game, network, kind)
      .map((c) => ({ id: c.id, ...bestStart(game, network, kind, c.id)! }))
      .filter((h) => h.cls)
      .sort((a, b) => b.net / b.cost - a.net / a.cost);
  }, [kind, game, network]);
  const picked = homes.find((h) => h.id === home);
  const shown = homes.slice(0, 8);
  if (picked && !shown.includes(picked)) shown.push(picked);
  const myCalls = calls ?? picked?.calls ?? [];
  const myCls = cls && kind && VESSELS[cls].kind === kind ? cls : picked?.cls ?? (kind ? classesFor(kind, game.year)[0] : undefined);
  const est = useMemo(() => (kind && home && myCls ? estimateLineYear(game, network, draftLine(game, kind, home, myCalls, myCls)) : null), [kind, home, myCls, myCalls, game, network]);
  const boatCost = myCls ? vesselCost(game, myCls) : 0;
  const myCapital = capital ?? Math.round((boatCost * 1.25) / 1000) * 1000;
  const shared = hasCompanies(game.scenarioId);
  const demand = shared && est ? outsideDemand(game, est.net / Math.max(1, boatCost)) : 0;
  const part = Math.max(1 - demand, stake);
  const problem = kind && home && myCls ? foundLineProblem(game, network, kind, home, myCalls, myCls, myCapital, part) : null;
  const pickHome = (id: string) => { setHome(id); setCalls(null); setCls(null); setCapital(null); };
  const reachable = kind && home ? callable(game, network, kind, home) : [];
  const toggle = (id: string) => setCalls(myCalls.includes(id) ? myCalls.filter((c) => c !== id) : [...myCalls, id]);
  const homeName = home ? portName(network, home) : '';
  return (
    <div className="company-desk found-works found-line">
      <h3>A Shipping Line<Help topic="shipping" /></h3>
      <div className="works-kinds" role="radiogroup" aria-label="Kind of line">
        {kinds.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className={`option-tile works-kind${kind === k ? ' active' : ''}`} data-tip={KIND_SPECS[k].blurb}
            onClick={() => { setKind(k); setCalls(null); setCls(null); setCapital(null); }}>
            <LineGlyph kind={k} size={20} />
            <span className="option-name">{KIND_SPECS[k].label}</span>
            <span className="option-cost" data-tip="The cheapest boat for these waters">{formatDollarsCompact(Math.min(...classesFor(k, game.year).map((c) => vesselCost(game, c))))}</span>
          </button>
        ))}
      </div>
      {kind && (
        <>
          <h4 className="label">The best home ports, as things stand</h4>
          {homes.length === 0 ? <p className="quiet small">Nowhere on the map for one now.</p> : (
            <table className="accounts report-table works-sites">
              <thead><tr><th>Port</th><th data-tip="The ports it would trade with most, and the boat that would earn best">Best run</th><th className="num" data-tip="What one boat would clear in a year">A year</th><th className="num" data-tip="A year's earnings against the boat's cost">Return</th></tr></thead>
              <tbody>
                {shown.map((h) => (
                  <tr key={h.id} className={h.id === home ? 'picked' : undefined} onClick={() => pickHome(h.id)}>
                    <td><button type="button" className="link" onClick={() => pickHome(h.id)}>{portName(network, h.id)}</button></td>
                    <td className="small quiet line-run" data-tip={`${VESSELS[h.cls].label}${kind === 'ferry' ? '' : `, to ${h.calls.map((c) => portName(network, c)).join(', ')}`}`}>{kind === 'ferry' ? VESSELS[h.cls].label : h.calls.map((c) => shortPort(network, c)).join(', ')}</td>
                    <td className={`num${h.net < 0 ? ' down' : ''}`}>{formatDollarsCompact(h.net)}</td>
                    <td className={`num${h.net / h.cost >= 0.2 ? ' up' : h.net < 0 ? ' down' : ''}`}>{pct(h.net / h.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!home && <p className="quiet small">Pick a port here or on the map.</p>}
          {home && !picked && <p className="small down">{homeName} is no port for {KIND_SPECS[kind].label.toLowerCase()}.</p>}
          {home && picked && myCls && (
            <>
              <h4 className="label">From {homeName}</h4>
              {kind !== 'ferry' && (
                <div className="line-calls" role="group" aria-label="Ports of call">
                  {reachable.map((id) => (
                    <button key={id} type="button" aria-pressed={myCalls.includes(id)} className={`chip${myCalls.includes(id) ? ' active' : ''}`} onClick={() => toggle(id)}
                      data-tip={`${portName(network, id)}${isAbroad(id) ? ', off the map' : ''}`}>{portName(network, id)}</button>
                  ))}
                </div>
              )}
              <div className="works-kinds line-classes" role="radiogroup" aria-label="First boat">
                {classesFor(kind, game.year).map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={myCls === c} className={`option-tile works-kind${myCls === c ? ' active' : ''}`} data-tip={VESSELS[c].tip} onClick={() => { setCls(c); setCapital(null); }}>
                    <span className="option-name">{VESSELS[c].label}</span>
                    <span className="option-cost">{formatDollarsCompact(vesselCost(game, c))}</span>
                  </button>
                ))}
              </div>
              {est && (
                <p className="small" data-tip={`Freight ${formatDollars(est.freightRevenue)}, passengers ${formatDollars(est.passengerRevenue)}, expenses ${formatDollars(est.revenue - est.net)}. ${pct(est.load)} of what it could carry in the open season.`}>
                  One boat clears about <strong className={est.net < 0 ? 'down' : ''}>{formatDollars(Math.round(est.net / 1000) * 1000)}</strong> a year, <strong>{pct(est.net / Math.max(1, boatCost))}</strong> on its cost.
                </p>
              )}
              <div className="desk-row">
                <span data-tip={`Paid in from your cash${shared ? ', and by anyone who takes shares with you' : ''}. The line buys its first boat from it and keeps the rest as its working treasury.`}>Capital</span>
                <CoinInput min={boatCost} step={5000} value={myCapital} aria-label="Capital to pay in" onSum={(n) => setCapital(Math.max(0, Math.round(n || 0)))} />
              </div>
              {shared && <OwnerRows game={game} cost={myCapital} demand={demand} stake={part} setStake={setStake} />}
              <div className="found-row">
                <input aria-label="Name of the line" value={name} maxLength={48} placeholder={defaultLineName(kind, homeName)} onChange={(e) => setName(e.target.value)} />
                <button className="secondary" disabled={!!problem} data-tip={problem ?? undefined}
                  onClick={() => { act({ type: 'foundLine', kind, home, calls: myCalls, cls: myCls, capital: myCapital, ...(name.trim() ? { name } : {}), ...(part < 1 ? { stake: part } : {}) }); setName(''); onFounded(); }}>
                  Found it, {formatDollars(Math.round(myCapital * part))}
                </button>
              </div>
              <WarnLine>{problem}</WarnLine>
            </>
          )}
        </>
      )}
    </div>
  );
}

type LineTab = 'overview' | 'shares' | 'fleet' | 'routes' | 'finances' | 'officers' | 'log';
const TABS: { id: LineTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'control', tip: 'Its earnings and how it is run' },
  { id: 'fleet', label: 'Fleet', icon: 'boat', tip: 'Its boats, and boats on order' },
  { id: 'routes', label: 'Routes', icon: 'route', tip: 'The ports it calls at and the trade between them' },
  { id: 'finances', label: 'Finances', icon: 'pay', tip: 'Capital, treasury, bonds and the last twelve months' },
  { id: 'officers', label: 'Officers', icon: 'hire', tip: 'President, marine superintendent, treasurer and counsel' },
  { id: 'log', label: 'Log', icon: 'ledger', tip: 'What has happened to the line, newest first' },
];
const SHARES_TAB: (typeof TABS)[number] = { id: 'shares', label: 'Shares', icon: 'stock', tip: 'Who owns the line, and its shares to sell and buy' };
const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const RUNNING = {
  officers: { label: 'Officers', tip: 'Twice a year the president moves the ports toward the best profit, and the treasurer buys another boat when the boats run full and the treasury or fleet bonds allow, or sells the oldest when they run light. An empty office makes none of these calls.' },
  you: { label: 'You', tip: 'You set the ports and the fleet yourself, and the officers leave them be.' },
};
const INSURE = { yes: { label: 'Insured', tip: 'Pay the underwriters a premium on the fleet\'s value, and they pay most of a lost boat\'s worth.' }, no: { label: 'Own risk', tip: 'Save the premiums and carry the risk yourself, since a lost boat is money gone.' } };

/** One of your shipping lines, laid out like a railroad's report: overview, fleet, routes, finances and log. */
export function LineDesk({ network, game, act, line: l }: { network: Network; game: RailGameState; act: (a: RailAction) => void; line: ShippingLine }) {
  const [tab, setTab] = useState<LineTab>('overview');
  const tabs = l.shares ? [TABS[0]!, SHARES_TAB, ...TABS.slice(1)] : TABS;
  const now = monthIndex(game.year, game.month);
  const plan = useMemo(() => planLine(game, network, l), [game, network, l]);
  const year = l.books.slice(-12);
  const sum = (k: 'revenue' | 'net' | 'crew' | 'fuel' | 'portDues' | 'repairs' | 'insurance' | 'agents' | 'interest' | 'losses' | 'office' | 'dividend' | 'others' | 'tons' | 'passengers' | 'freightRevenue' | 'passengerRevenue') => year.reduce((s, b) => s + (b[k] ?? 0), 0);
  const lever = (lv: LineLevers) => act({ type: 'lineLevers', id: l.id, ...lv });
  const afloat = l.fleet.filter((v) => !v.building);
  const onOrder = l.fleet.filter((v) => v.building);
  const debt = lineDebt(l);
  const homeName = portName(network, l.home);
  const floating = l.treasury < 0 ? -l.treasury : 0;
  const limit = creditLimit(l, now);
  const loadAvg = year.filter((b) => b.revenue > 0).reduce((s, b, _, a) => s + b.load / a.length, 0);
  return (
    <div className="company-desk works-desk line-desk">
      <div className="works-head">
        <LineGlyph kind={l.kind} size={26} />
        <div>
          <h3>{l.name}</h3>
          <p className="quiet small">{KIND_SPECS[l.kind].label} from {homeName} · founded {l.founded[0]}</p>
        </div>
      </div>
      <nav className="detail-tabs" role="tablist" aria-label="Line report">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} data-tip={t.tip} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />{tab === t.id && <span>{t.label}</span>}
          </button>
        ))}
      </nav>

      {tab === 'overview' && (
        <>
          <dl className="fin-tiles">
            <Tile label="Fleet" value={`${afloat.length} boat${afloat.length === 1 ? '' : 's'}`} sub={onOrder.length ? `${onOrder.length} on order` : formatDollarsCompact(fleetValue(l, now))} tip="Boats in service, and what they are worth after wear" />
            <Tile label="Net, 12 mo" value={formatDollarsCompact(sum('net'))} office={year.length > 0 && firmBooksOf('line', l.id)} tone={sum('net') < 0 ? 'down' : undefined} sub={year.length < 12 ? `${year.length} mo of books` : undefined} />
            <Tile label={floating ? 'Floating debt' : 'Treasury'} value={formatDollarsCompact(floating || l.treasury)} tone={floating ? 'down' : undefined} tip={floating ? `Costs 10% a year. Past ${formatDollars(limit)} the creditors seize the fleet.` : 'The line\'s own cash, for boats, coupons and dividends'} />
            <Tile label="Load" value={pct(loadAvg || plan.load)} tip="Share of what the fleet could carry that it filled, in the months it ran. Low means too many boats or too few ports, and full means room for another boat." />
            <Tile label="Paid you" value={formatDollarsCompact(l.paid)} sub={l.capital > 0 ? `on ${formatDollarsCompact(l.capital)} paid in` : undefined} />
            <Tile label={yourPart(l) < 1 ? 'Your part' : 'Worth'} value={formatDollarsCompact((lineValue(l, now) - debt) * yourPart(l))} sub={yourPart(l) < 1 ? `${pct(yourPart(l))} of ${formatDollarsCompact(lineValue(l, now) - debt)}` : undefined} tip="What a buyer would give, less its bonds, counting treasury, boats and a few years of earnings" />
          </dl>
          {plan.season === 0 && <p className="small quiet">Laid up for the winter.</p>}
          {floating > limit * 0.6 && <p className="small down">Floating debt near the limit.</p>}
          <Segmented label="Rates" value={l.rates} options={RATE_LEVELS} set={(rates) => lever({ rates })} tip="What it charges against the other lines" />
          <Segmented label="Pace" value={l.pace} options={PACES} set={(pace) => lever({ pace })} tip="How hard the boats are driven" />
          <Segmented label="Crews" value={l.pay} options={CREW_PAY} set={(pay) => lever({ pay })} tip="What the masters and crews are paid" />
          <Segmented label="Care" value={l.care} options={CARE} set={(care) => lever({ care })} tip="Boilers, hulls and lifeboats" />
          <Segmented label="Hulls" value={l.insured ? 'yes' : 'no'} options={INSURE} set={(v) => lever({ insured: v === 'yes' })} tip="Insure the fleet or carry the risk" />
          <Segmented label="Dividend" value={l.payout} options={PAYOUTS} set={(payout) => lever({ payout })} tip={`What to pay ${yourPart(l) < 1 ? 'its shareholders' : 'you'} each half year, in June and December`} />
          <Segmented label="Running" value={l.keepHand ? 'you' : 'officers'} options={RUNNING} set={(v) => lever({ keepHand: v === 'you' })} tip="Who sets the ports and the fleet" />
        </>
      )}

      {tab === 'shares' && l.shares && <FirmShares game={game} act={act} firm="line" f={l} />}
      {tab === 'fleet' && <FleetTab game={game} act={act} line={l} now={now} />}
      {tab === 'routes' && <RoutesTab network={network} game={game} act={act} line={l} plan={plan} />}

      {tab === 'finances' && (
        <>
          <h4 className="label">Capital<Help topic="shipping" /></h4>
          <dl className="fin-tiles">
            <Tile label="Paid in" value={formatDollarsCompact(l.capital)} />
            <Tile label={floating ? 'Floating debt' : 'Treasury'} value={formatDollarsCompact(floating || l.treasury)} tone={floating ? 'down' : undefined} />
            <Tile label="Fleet bonds" value={formatDollarsCompact(debt)} sub={debt > 0 ? `${formatDollarsCompact((l.bonds ?? []).reduce((s, b) => s + b.amount * b.rate, 0))} a year` : 'None'} />
          </dl>
          {l.shares ? <><PayInRow game={game} act={act} firm="line" f={l} /><ExtraDividend game={game} act={act} firm="line" f={l} /></> : <PayIn game={game} act={act} line={l} />}
          <LineBonds game={game} act={act} line={l} />
          <h4 className="label">Last 12 months</h4>
          {year.length === 0 ? <p className="quiet small">No books yet.</p> : (
            <table className="kv report-sheet line-books">
              <tbody>
                <tr><th scope="row" data-tip={`${n(sum('tons'))} tons`}>Freight</th><td className="num"><OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'freight' })}>{formatDollars(sum('freightRevenue'))}</OfficeDoor></td></tr>
                <tr><th scope="row" data-tip={`${n(sum('passengers'))} passengers`}>Passengers</th><td className="num"><OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'fares' })}>{formatDollars(sum('passengerRevenue'))}</OfficeDoor></td></tr>
                <tr><th scope="row" data-tip="Masters, mates, engineers, firemen, deckhands and stewards, less the shore clerks whose work your officers now do">Crews</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'crew' })}>{formatDollars(sum('crew'))}</OfficeDoor></td></tr>
                <tr><th scope="row">Coal</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'fuel' })}>{formatDollars(sum('fuel'))}</OfficeDoor></td></tr>
                <tr><th scope="row" data-tip="Wharfage, pilotage and harbor dues">Port dues</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'port' })}>{formatDollars(sum('portDues'))}</OfficeDoor></td></tr>
                <tr><th scope="row" data-tip="More for older boats">Repairs</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'repairs' })}>{formatDollars(sum('repairs'))}</OfficeDoor></td></tr>
                {sum('insurance') > 0 && <tr><th scope="row">Insurance</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'insurance' })}>{formatDollars(sum('insurance'))}</OfficeDoor></td></tr>}
                <tr><th scope="row" data-tip="Freight agents and ticket brokers">Agents</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'agents' })}>{formatDollars(sum('agents'))}</OfficeDoor></td></tr>
                {sum('interest') > 0 && <tr><th scope="row">Interest</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'coupons' })}>{formatDollars(sum('interest'))}</OfficeDoor></td></tr>}
                {sum('office') > 0 && <tr><th scope="row" data-tip="The treasurer's and counsel's salaries, and what goes astray in an office with no one at its head">Offices</th><td className="num">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'office' })}>{formatDollars(sum('office'))}</OfficeDoor></td></tr>}
                {sum('losses') > 0 && <tr><th scope="row" data-tip="Boats lost, less what the underwriters paid, and damages to the families">Losses</th><td className="num down">−<OfficeDoor to={firmBooksOf('line', l.id, { k: 'entry', id: 'losses' })}>{formatDollars(sum('losses'))}</OfficeDoor></td></tr>}
                <tr className="total"><th scope="row">Net</th><td className={`num${sum('net') < 0 ? ' down' : ''}`}><OfficeDoor to={firmBooksOf('line', l.id)}>{formatDollars(sum('net'))}</OfficeDoor></td></tr>
                {sum('others') > 0 && <tr><th scope="row">Paid to other shareholders</th><td className="num">{formatDollars(sum('others'))}</td></tr>}
                {sum('dividend') > 0 && <tr><th scope="row">Paid to you</th><td className="num">{formatDollars(sum('dividend'))}</td></tr>}
              </tbody>
            </table>
          )}
          <SellLine game={game} act={act} line={l} now={now} />
        </>
      )}

      {tab === 'officers' && <CorpOfficers game={game} act={act} kind="line" id={l.id} officers={l.officers} />}

      {tab === 'log' && (
        <ul className="plain small line-log">
          {[...(l.log ?? [])].reverse().map((e, i) => <li key={i}><span className="quiet">{MONTHS[e.month - 1]} {e.year}</span> {e.text}</li>)}
        </ul>
      )}
    </div>
  );
}

function FleetTab({ game, act, line: l, now }: { game: RailGameState; act: (a: RailAction) => void; line: ShippingLine; now: number }) {
  return (
    <>
      {l.fleet.length === 0 ? <p className="quiet small">No boats.</p> : (
        <table className="accounts report-table line-fleet">
          <thead><tr><th>Boat</th><th>Class</th><th className="num">Age</th><th className="num" data-tip="Written down over its life">Worth</th><th /></tr></thead>
          <tbody>
            {l.fleet.map((v) => {
              const s = VESSELS[v.cls];
              const age = ageOf(v, now);
              const old = !v.building && age > s.life;
              return (
                <tr key={v.id}>
                  <td>{v.name}</td>
                  <td className="small" data-tip={s.tip}>{s.label}</td>
                  <td className={`num${old ? ' down' : ''}`} data-tip={old ? 'Past its working life, costly to keep and apt to be lost' : `Lasts about ${s.life} years`}>{v.building ? `${v.building} mo` : `${Math.floor(age)} yr`}</td>
                  <td className="num">{formatDollarsCompact(vesselValue(v, now))}</td>
                  <td>{!v.building && <button type="button" className="link small" data-tip={`Sell for ${formatDollars(Math.round(vesselValue(v, now) * VESSEL_RESALE))} into the treasury`} onClick={() => act({ type: 'sellVessel', id: l.id, vessel: v.id })}>Sell</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <h4 className="label">Order a boat</h4>
      <div className="works-kinds line-classes" role="group" aria-label="Order a boat">
        {classesFor(l.kind, game.year).map((c) => {
          const why = orderProblem(game, l.id, c);
          return (
            <button key={c} type="button" className="option-tile works-kind" aria-disabled={!!why || undefined} data-tip={why ? `${VESSELS[c].tip} ${why}` : `${VESSELS[c].tip} ${VESSELS[c].months} months on the stocks.`}
              onClick={() => !why && act({ type: 'orderVessel', id: l.id, cls: c })}>
              <span className="option-name">{VESSELS[c].label}</span>
              <span className={`option-cost${why ? ' down' : ''}`}>{formatDollarsCompact(vesselCost(game, c))}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function RoutesTab({ network, game, act, line: l, plan }: { network: Network; game: RailGameState; act: (a: RailAction) => void; line: ShippingLine; plan: ReturnType<typeof planLine> }) {
  const [add, setAdd] = useState('');
  if (l.kind === 'ferry') {
    const f = ferryTrips(game, network, l.home);
    return (
      <dl className="fin-tiles">
        <Tile label="Crossings a year" value={formatDollarsCompact(f.trips).replace(/^\D/, '')} tip="All the ferry trips made in the city, by every line" />
        <Tile label="Ours this month" value={n(plan.passengers)} />
        {f.twin && <Tile label="Across the water" value={portName(network, f.twin)} />}
        {f.bridged && <Tile label="Bridged" value="Yes" tone="down" tip="A railroad bridge here takes some of the crossings" />}
      </dl>
    );
  }
  const reach = callable(game, network, l.kind, l.home).filter((c) => !l.calls.includes(c));
  const lanes = plan.lanes;
  return (
    <>
      <table className="accounts report-table line-routes">
        <thead><tr><th>Between</th><th className="num">Miles</th><th className="num" data-tip="The year's trade by water between the two, tons and passengers">Trade</th><th className="num" data-tip="What the line carries this month">Ours</th></tr></thead>
        <tbody>
          {lanes.map((ln) => (
            <tr key={`${ln.from}-${ln.to}`}>
              <td>{portName(network, ln.from)} – {portName(network, ln.to)}{ln.rail && <span className="quiet" data-tip="A railroad runs between them and takes most travelers and much freight"> ⇌</span>}</td>
              <td className="num">{n(ln.miles)}</td>
              <td className="num">{formatDollarsCompact(ln.tons).replace(/^\D/, '')} t · {formatDollarsCompact(ln.passengers).replace(/^\D/, '')}</td>
              <td className="num">{n(ln.ourTons)} t · {n(ln.ourPassengers)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="line-calls" role="group" aria-label="Ports of call">
        {l.calls.map((c) => (
          <button key={c} type="button" className="chip active" data-tip={l.calls.length > 1 ? `Stop calling at ${portName(network, c)}` : 'It must call somewhere'} aria-disabled={l.calls.length <= 1 || undefined}
            onClick={() => l.calls.length > 1 && act({ type: 'lineCalls', id: l.id, calls: l.calls.filter((x) => x !== c) })}>{portName(network, c)} ×</button>
        ))}
      </div>
      {reach.length > 0 && l.calls.length < KIND_SPECS[l.kind].maxCalls && (
        <div className="found-row">
          <select aria-label="Add a port of call" value={add} onChange={(e) => setAdd(e.target.value)}>
            <option value="">Add a port…</option>
            {reach.map((c) => <option key={c} value={c}>{portName(network, c)}</option>)}
          </select>
          <button className="secondary" disabled={!add} onClick={() => { act({ type: 'lineCalls', id: l.id, calls: [...l.calls, add] }); setAdd(''); }}>Call there</button>
        </div>
      )}
    </>
  );
}

function PayIn({ game, act, line: l }: { game: RailGameState; act: (a: RailAction) => void; line: ShippingLine }) {
  const [amount, setAmount] = useState(25_000);
  const ok = amount > 0 && amount <= game.cash;
  return (
    <div className="found-row">
      <CoinInput min={1000} step={5000} value={amount} aria-label="Capital to pay in" onSum={(n) => setAmount(Math.max(0, Math.round(n || 0)))} />
      <button className="secondary" disabled={!ok} data-tip={ok ? 'Pay more of your cash into the line\'s treasury' : 'You have not the cash'} onClick={() => act({ type: 'linePayIn', id: l.id, amount })}>Pay in</button>
    </div>
  );
}

function LineBonds({ game, act, line: l }: { game: RailGameState; act: (a: RailAction) => void; line: ShippingLine }) {
  const room = lineBondRoom(game, l);
  const [amount, setAmount] = useState(0);
  const [years, setYears] = useState<number>(LINE_BOND_YEARS[0]);
  const take = Math.min(room, amount || room);
  return (
    <>
      <h4 className="label" data-tip="Mortgage bonds on the fleet, up to half its worth. The money goes to the line's treasury, and the coupons come out of its earnings.">Fleet bonds</h4>
      {(l.bonds ?? []).length > 0 && (
        <table className="accounts report-table">
          <thead><tr><th className="num">Amount</th><th className="num">Rate</th><th className="num">Due</th><th /></tr></thead>
          <tbody>
            {l.bonds!.map((b) => {
              const due = b.due;
              const ok = l.treasury >= b.amount * 1.02;
              return (
                <tr key={b.id}>
                  <td className="num">{formatDollarsCompact(b.amount)}</td>
                  <td className="num">{(b.rate * 100).toFixed(1)}%</td>
                  <td className="num">{MONTHS[due % 12]} {Math.floor(due / 12)}</td>
                  <td><button type="button" className="link small" aria-disabled={!ok || undefined} data-tip={ok ? `Call in at 2% over par, ${formatDollars(b.amount * 1.02)} from the treasury` : 'The treasury has not the money'} onClick={() => ok && act({ type: 'retireLineBonds', id: l.id, bond: b.id })}>Call in</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {room >= 1000 ? (
        <div className="found-row">
          <CoinInput min={1000} max={room} step={5000} value={take} aria-label="Bonds to sell" onSum={(n) => setAmount(Math.max(0, Math.round(n || 0)))} />
          <select aria-label="Term" value={years} onChange={(e) => setYears(Number(e.target.value))}>
            {LINE_BOND_YEARS.map((y) => <option key={y} value={y}>{y} years</option>)}
          </select>
          <button className="secondary" data-tip={`At ${(lineBondRate(game, l) * 100).toFixed(1)}%. Up to ${formatDollars(room)} more on the fleet.`} onClick={() => { act({ type: 'lineBonds', id: l.id, amount: take, years }); setAmount(0); }}>Sell bonds</button>
        </div>
      ) : <p className="quiet small" data-tip="Bonds go up to half the fleet's worth">No room for more bonds on the fleet.</p>}
    </>
  );
}

function SellLine({ game, act, line: l, now }: { game: RailGameState; act: (a: RailAction) => void; line: ShippingLine; now: number }) {
  const [sure, setSure] = useState(false);
  const why = sellLineProblem(game, l.id);
  const got = lineSalePrice(l, now);
  return (
    <div className="found-row">
      {!sure ? (
        <button className="secondary" disabled={!!why} data-tip={why ?? `A buyer gives ${formatDollars(got)}, taking over its bonds${yourPart(l) < 1 && got > 0 ? `, ${formatDollars(got * yourPart(l))} of it to you` : ''}`} onClick={() => setSure(true)}>Sell the line</button>
      ) : (
        <>
          <button className="danger" onClick={() => act({ type: 'sellLine', id: l.id })}>Sell for {formatDollars(got)}</button>
          <button className="link" onClick={() => setSure(false)}>Keep it</button>
        </>
      )}
    </div>
  );
}
