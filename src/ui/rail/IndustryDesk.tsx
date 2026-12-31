import { CorpOfficers } from './CorpOfficers';
import { useMemo, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { railroadsAt } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { MONTH_NAMES, worldOf, type RailNews } from '../../sim/rail/railGame';
import { hasRegionMarkets, regionOf } from '../../sim/rail/regionMarkets';
import { bullets } from './ActionTiles';
import { CARTELS } from '../../sim/rail/syndicate';
import { goodWord, priceTip } from './whyView';
import {
  estimateYear, goodsOf, expandCost, FORFEIT, SURPLUS_RESALE, type WorksEstimate, expandProblem, EXPAND_MONTHS, foundingCost, foundProblem, HOURS_RULES, kindsOnMap, monthIndex, moraleOf, moraleWord, OUTPUT_LEVELS, planContext, planWorks, SAFETY_RULES, SALE_DISCOUNT, saleProceeds, sellProblem,
  SHIPPING_RULES, siteProblemFor, SIZES, STORE_RULES, UNION_STANCES, WAGE_LEVELS, WORKS_SPECS, worksDebt, worksLabel, worksValue,
  type HoursRule, type OutputLevel, type SafetyRule, type ShippingRule, type SupplyRule, type UnionStance, type WageLevel, type Works, type WorksKind,
} from '../../sim/rail/industry';
import {
  amendQuote, breakCost, CALL_PREMIUM, CONTRACT_GOODS, CONTRACT_MIN_TONS, CONTRACT_YEARS, contractedTo, contractGood, contractQuote, contractRoom, contractsAtRisk, offerPrice, roadNeeds, retireProblem, worksBondOffer, worksBondRoom, WORKS_BOND_YEARS,
} from '../../sim/rail/worksFinance';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { COAL_YEAR } from '../../sim/rail/costs';
import { PLAYER } from '../../sim/rail/control';
import { isSouth } from '../../sim/rail/era';
import { firmBooksOf } from './officeDoor';
import { formatDollars, formatDollarsCompact } from '../format';
import { coin, cur } from '../../sim/rail/money';
import { FILLED, MARK_COLOR, MARK_GLYPH } from './cityMarks';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { CoinInput } from './CoinInput';
import { Tile } from './FinanceTab';
import { WorksPlant } from './WorksPlant';
import { SyndicateSection } from './VenturesPanel';
import { WorksFreight } from './FreightTerms';
import { improvementOf, improvementsFor } from '../../sim/rail/worksPlant';
import { companyOf, fundsFor, hasCompanies, worksIn } from '../../sim/rail/worksCompany';
import { officersOf } from '../../sim/rail/corpOfficers';
import { outsideDemand } from '../../sim/rail/companyShares';
import { CompanyMoney, CompanySummary, FirmShares, OwnerRows, PutUp, WorksPicker } from './CompanyPage';
import { WarnLine } from './WarnLine';

/** A works' mark, as the map draws its kind of place. */
export function WorksGlyph({ kind, size = 18 }: { kind: WorksKind; size?: number }) {
  const k = WORKS_SPECS[kind].mark;
  return (
    <svg className="works-glyph" width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true">
      <circle r="7.4" fill={MARK_COLOR[k]} />
      <path d={MARK_GLYPH[k]} transform="scale(0.9)" fill={FILLED.has(k) ? '#fff' : 'none'} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A charge a ton: in cents where it is under ten dollars, since short hauls cost pennies. */
const perTon = (n: number) => (Math.abs(n) < 10 ? `${coin(n, 2)}` : formatDollars(n));

/** The kinds of works this game can have now, with the best places for each and what they would earn. */
export function FoundWorks({ network, game, act, kind, setKind, city, setCity, onFounded }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void;
  kind: WorksKind | undefined; setKind: (k: WorksKind) => void; city: string; setCity: (c: string) => void; onFounded: () => void;
}) {
  const [name, setName] = useState('');
  const [owner, setOwner] = useState<number | undefined>(undefined);
  const [stake, setStake] = useState(1);
  const world = useMemo(() => worldOf(game), [game]);
  const kinds = kindsOnMap(game, world.network);
  const sites = useMemo(() => {
    if (!kind) return [];
    const ctx = planContext(game, world);
    return world.scenario.cities
      .filter((c) => !siteProblemFor(game, world.network, kind, c.id))
      .map((c) => ({ id: c.id, ...estimateYear(game, world, kind, c.id, ctx) }))
      .sort((a, b) => b.net - a.net);
  }, [kind, game, world]);
  const spec = kind ? WORKS_SPECS[kind] : null;
  const picked = kind && city ? sites.find((s) => s.id === city) : undefined;
  // What this month's prices would make of it, where the regions have their own.
  const today = useMemo(() => (picked && kind && hasRegionMarkets(game) ? estimateYear(game, world, kind, picked.id, undefined, true).net : undefined), [picked?.id, kind, game, world]);
  const goods = picked && kind && hasRegionMarkets(game) ? goodsOf(kind) : [];
  const region = picked && regionOf(game, picked.id, world.network);
  const shared = hasCompanies(game.scenarioId);
  const co = shared ? companyOf(game, { co: owner }) : undefined;
  const demand = shared && picked ? outsideDemand(game, picked.net / Math.max(1, picked.cost)) : 0;
  // What others will take changes from site to site, and the slider with it.
  const part = co ? 1 : Math.max(1 - demand, stake);
  const own = shared ? { ...(co ? { co: co.id } : {}), ...(!co && part < 1 ? { stake: part } : {}) } : {};
  const pickedProblem = kind && city ? foundProblem(game, network, kind, city, own) : null;
  const shown = sites.slice(0, 8);
  if (picked && !shown.includes(picked)) shown.push(picked);
  const cityName = (id: string) => network.cities.get(id)?.name ?? id;
  const roads = (id: string) => railroadsAt(network, id).length;
  return (
    <div className="company-desk found-works">
      <h3>An Industrial Works<Help topic="industry" />{isSouth(game.scenarioId) && <Help topic="newSouth" />}</h3>
      <div className="works-kinds" role="radiogroup" aria-label="Kind of works">
        {kinds.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className={`option-tile works-kind${kind === k ? ' active' : ''}`} data-tip={WORKS_SPECS[k].blurb}
            onClick={() => setKind(k)}>
            <WorksGlyph kind={k} size={20} />
            <span className="option-name">{worksLabel(k, game.year, game.scenarioId)}</span>
            <span className="option-cost" data-tip="At a well-placed town. The ground, the freight on the plant and the hands to build it move the price up or down from town to town.">{formatDollarsCompact(foundingCost(game, k))}</span>
          </button>
        ))}
      </div>
      {kind && spec && (
        <>
          <p className="small works-blurb">{spec.blurb}</p>
          <table className="kv report-sheet">
            <tbody>
              <tr><th scope="row">Makes</th><td>{Math.round(spec.output / 100) * 100 > 0 ? `${(Math.round(spec.output / 100) * 100).toLocaleString('en-US')}${spec.unit ? '' : ' tons of'} ${spec.product} a year` : spec.product}{spec.trade ? '' : `, by rail as ${FREIGHT_LABEL[spec.freight].toLowerCase()}`}</td></tr>
              {spec.inputs?.map((i) => <tr key={i.label}><th scope="row">Buys</th><td>{i.label.toLowerCase()}, {i.per} ton{i.per === 1 ? '' : 's'} for each ton made</td></tr>)}
              <tr><th scope="row">Takes</th><td>{spec.months} months to open</td></tr>
              {spec.luck && <tr><th scope="row">Luck</th><td>{spec.decline ? 'How rich it proves is a gamble, and it runs out in time.' : 'How rich the seam proves is a gamble.'}</td></tr>}
            </tbody>
          </table>
          <h4 className="label">The best places, as things stand</h4>
          {sites.length === 0 ? <p className="quiet small">There is nowhere on the map for one now.</p> : (
            <table className="accounts report-table works-sites">
              <thead><tr><th>Town</th><th className="num" data-tip="Railroads with track into the town">Roads</th><th className="num" data-tip="What it costs to found there, counting the ground, the plant brought in, and the hands">Cost</th><th className="num" data-tip="What a small works would clear in a year, at full time and the going wage">A year</th><th className="num" data-tip="A year's earnings against what it costs to found">Return</th></tr></thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id} className={s.id === city ? 'picked' : undefined} onClick={() => setCity(s.id)}>
                    <td><button type="button" className="link" onClick={() => setCity(s.id)}>{cityName(s.id)}</button></td>
                    <td className="num">{roads(s.id) || <span className="quiet" data-tip="No railroad reaches it yet">none</span>}</td>
                    <td className={`num${s.site.factor > 1.15 ? ' down' : s.site.factor < 0.95 ? ' up' : ''}`}>{formatDollarsCompact(s.cost)}</td>
                    <td className={`num${s.net < 0 ? ' down' : ''}`}>{formatDollarsCompact(s.net)}</td>
                    <td className={`num${s.net / s.cost >= 0.2 ? ' up' : s.net < 0 ? ' down' : ''}`}>{pct(s.net / s.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!city && <p className="quiet small" data-tip="A town no railroad reaches sells little. Build a line to it, and the works and the road feed each other.">Pick a town here or on the map.</p>}
          {city && (
            <>
              <h4 className="label">At {cityName(city)}</h4>
              {pickedProblem && !picked ? <p className="small down">{pickedProblem}</p> : (
                <>
                  {picked && <p className="small">A small one would cost <strong>{formatDollars(picked.cost)}</strong> here{Math.abs(picked.site.factor - 1) >= 0.03 ? ` (${picked.site.factor > 1 ? `${pct(picked.site.factor - 1)} more` : `${pct(1 - picked.site.factor)} less`} than at a well-placed town)` : ''} and clear about <strong className={picked.net < 0 ? 'down' : ''}>{formatDollars(Math.round(picked.net / 1000) * 1000)}</strong> a year{picked.cartel ? <> <span data-tip={bullets('Reckoned at the price and the quota it would have as a member', 'It joins from the Trade tab when it opens')}>in {CARTELS[picked.cartel].the}</span></> : ''}, {pct(picked.railShare)} of it shipped by rail.</p>}
                  {picked && today !== undefined && region && goods.length > 0 && (
                    <p className="small works-today" data-tip={bullets('The year above goes by the usual prices. This is what the prices of last month would bring if they held', ...goods.flatMap((g) => (priceTip(game, g, region) ?? '').split('\n').map((l) => l.replace(/^• /, '')).slice(0, 2).map((l, k) => (k ? l : `${goodWord(g)} at ${cityName(region)}. ${l}`))))}>
                      <span className="label">At today's prices</span> <strong className={today < 0 ? 'down' : ''}>{formatDollars(Math.round(today / 1000) * 1000)}</strong> a year
                    </p>
                  )}
                  {picked && <SiteReckoning e={picked} network={network} unit={spec?.unit} />}
                  {shared && picked && <OwnerRows game={game} cost={picked.cost} demand={demand} co={co?.id} setCo={setOwner} stake={part} setStake={setStake} />}
                  <div className="found-row">
                    <input aria-label="Name of the works" value={name} maxLength={48} placeholder={`${cityName(city)} ${worksLabel(kind, game.year, game.scenarioId)}`} onChange={(e) => setName(e.target.value)} />
                    <button className="secondary" disabled={!!pickedProblem} data-tip={pickedProblem ?? undefined} onClick={() => { act({ type: 'foundWorks', kind, city, ...(name.trim() ? { name } : {}), ...own }); setName(''); onFounded(); }}>
                      Found it, {formatDollars(Math.round((picked?.cost ?? foundingCost(game, kind)) * part))}
                    </button>
                  </div>
                  <WarnLine>{pickedProblem && <>{pickedProblem} {picked && <PutUp game={game} act={act} co={co} need={picked.cost} />}</>}</WarnLine>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/** The working behind a site's estimate: what the works costs to raise here and why, and what a year would bring. */
function SiteReckoning({ e, network, unit }: { e: WorksEstimate; network: Network; unit?: string }) {
  const town = (id: string) => network.cities.get(id)?.name ?? id;
  const ret = e.cost > 0 ? e.net / e.cost : 0;
  // Where every market pays alike the price is on the sales line already.
  const local = new Set(e.markets.map((m) => Math.round(m.price * 100))).size > 1;
  return (
    <details className="report-doings site-reckoning">
      <summary>How this is reckoned</summary>
      <h4 className="label">What it costs to found</h4>
      <table className="report-table site-cost">
        <thead><tr><th /><th className="num" data-tip="At a well-placed town">Usually</th><th className="num">Here</th><th className="num">Total</th></tr></thead>
        <tbody>
          {e.site.lines.map((l) => (
            <tr key={l.key}>
              <th scope="row">{l.label}<ul className="quiet small site-why">{l.why.map((w, i) => <li key={i}>{w}</li>)}</ul></th>
              <td className="num">{formatDollarsCompact(l.usual)}</td>
              <td className={`num${l.factor > 1.05 ? ' down' : l.factor < 0.95 ? ' up' : ''}`}>×{l.factor.toFixed(2)}</td>
              <td className="num">{formatDollarsCompact(l.amount)}</td>
            </tr>
          ))}
          {e.cost > e.site.total && <tr><th scope="row">Plant of the day<ul className="quiet small site-why"><li>What every works in the trade has by now</li></ul></th><td /><td /><td className="num">{formatDollarsCompact(e.cost - e.site.total)}</td></tr>}
          <tr className="total"><th scope="row">To found it here</th><td className="num">{formatDollarsCompact(e.site.usual)}</td><td className="num">×{e.site.factor.toFixed(2)}</td><td className="num">{formatDollars(e.cost)}</td></tr>
        </tbody>
      </table>
      <h4 className="label">A year's work, at full time and the going wage</h4>
      <table className="report-table site-year">
        <tbody>
          <tr><th scope="row">Sales<div className="quiet small">{e.tons.toLocaleString('en-US')} {unit ?? 'ton'}s at about {perTon(e.price)} a {unit ?? 'ton'}{unit ? '' : ' in the markets'}{e.local > 0 ? `, ${pct(e.tons ? e.local / e.tons : 0)} of it sold in the town and by wagon for less` : ''}</div></th><td className="num">{formatDollars(e.revenue)}</td></tr>
          <tr><th scope="row">Freight<div className="quiet small">{e.byRail > 0 ? `${pct(e.railShare)} goes by rail` : 'Nothing goes by rail'}{e.byWater > 0 ? `, ${pct(e.tons ? e.byWater / e.tons : 0)} by boat` : ''}{e.drive ? `, and the herds are driven ${e.drive.miles} miles to ${town(e.drive.to)}` : ''}{e.suppliers.length ? `. Its stuff comes in from ${e.suppliers.map((x) => `${town(x.city)} (${perTon(x.charge)} a ton)`).join(', ')}` : ''}</div></th><td className="num down">−{formatDollars(e.freight)}</td></tr>
          <tr><th scope="row">Stuff and supplies<div className="quiet small">{e.suppliers.length ? `${e.suppliers.map((x) => x.label).join(', ')} at the market price, and feed` : 'Feed'}, powder, barrels and the like bought locally</div></th><td className="num down">−{formatDollars(e.inputs)}</td></tr>
          <tr><th scope="row">Wages</th><td className="num down">−{formatDollars(e.wages)}</td></tr>
          <tr><th scope="row">Upkeep<div className="quiet small">Repairs and wear on the plant, a share of what it cost to raise here</div></th><td className="num down">−{formatDollars(e.upkeep)}</td></tr>
          <tr className="total"><th scope="row">Clears in a year<div className="quiet small">{pct(ret)} on its cost{e.net > 0 ? `, paying for itself in about ${Math.max(1, Math.round(e.cost / e.net))} year${Math.round(e.cost / e.net) === 1 ? '' : 's'}` : ''}</div></th><td className={`num${e.net < 0 ? ' down' : ''}`}>{formatDollars(e.net)}</td></tr>
        </tbody>
      </table>
      {e.markets.length > 0 && (
        <p className="quiet small">Sold by rail chiefly at {e.markets.slice(0, 4).map((m) => `${town(m.to)} (${pct(m.share)}${local ? `, ${perTon(m.price)} a ton` : ''}, ${perTon(m.charge)} a ton freight)`).join(', ')}.</p>
      )}
      {e.idle && <p className="small down">{e.idle}</p>}
    </details>
  );
}

export function Segmented<T extends string>({ label, value, options, set, tip }: { label: string; value: T; options: Record<T, { label: string; tip: string }>; set: (v: T) => void; tip?: string }) {
  return (
    <div className="desk-row works-lever">
      <span data-tip={tip}>{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {(Object.keys(options) as T[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} className={value === k ? 'active' : ''} data-tip={options[k].tip} onClick={() => set(k)}>{options[k].label}</button>
        ))}
      </div>
    </div>
  );
}

const SUPPLY_RULES: Record<SupplyRule, { label: string; tip: string }> = {
  cheapest: { label: 'Cheapest', tip: 'Buy wherever its stuff lands cheapest, price and freight together, from your own works when they are as cheap as the market, else in the market.' },
  prefer: { label: 'Ours within 10%', tip: 'Take its stuff from your own works unless it lands more than a tenth more costly than the cheapest market. Each works keeps its own books at the going price, but the money stays yours and the supply is sure.' },
  own: { label: 'Always ours', tip: 'Take all it needs from your own works that make it, whatever the freight, and buy in the market only what they cannot spare.' },
};
const STORE_KEYS = { no: STORE_RULES.no, yes: STORE_RULES.yes };

type WorksTab = 'overview' | 'shares' | 'plant' | 'trade' | 'labor' | 'finances' | 'officers' | 'contracts' | 'log';

/** One of your works, laid out as a railroad's report: an executive summary, then tabs for its trade, its hands, its money, its contracts and its log. */
export function IndustryWorksDesk({ network, game, act, works, open }: { network: Network; game: RailGameState; act: (a: RailAction) => void; works: Works; open: (id: number) => void }) {
  const [selling, setSelling] = useState(false);
  const [tab, setTab] = useState<WorksTab>('overview');
  const w = works;
  const spec = WORKS_SPECS[w.kind];
  const label = worksLabel(w.kind, game.year, game.scenarioId, w.plant);
  const world = useMemo(() => worldOf(game), [game]);
  const plan = useMemo(() => planWorks(planContext(game, world), w), [game, world, w]);
  const cityName = (id: string) => network.cities.get(id)?.name ?? id;
  const roadName = (id: string) => network.railroads.get(id)?.short ?? id;
  const worksName = (id: number) => game.industries?.find((x) => x.id === id)?.name ?? 'a works since sold';
  const lever = (l: { output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule; hours?: HoursRule; store?: boolean; safety?: SafetyRule; union?: UnionStance; supply?: SupplyRule }) => act({ type: 'worksLevers', id: w.id, ...l });
  const year = w.books.slice(-12);
  const sum = (k: 'tons' | 'revenue' | 'freight' | 'inputs' | 'wages' | 'upkeep' | 'net' | 'interest' | 'contracted' | 'captive' | 'forfeits' | 'office') => year.reduce((s, b) => s + (b[k] ?? 0), 0);
  const grow = expandCost(game, w, network);
  const growProblem = expandProblem(game, w.id, network);
  const value = worksValue(w);
  const debt = worksDebt(w);
  const co = companyOf(game, w);
  const siblings = co ? worksIn(game, co.id) : [];
  const alone = siblings.length < 2;
  const sale = saleProceeds(game, w);
  const saleProblem = sellProblem(game, w.id);
  const carriers = Object.entries(plan.carriers).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  const carried = carriers.reduce((s, [, v]) => s + v, 0);
  const mine = (id: string) => game.companies[id]?.controller === PLAYER;
  const ownShare = carried ? carriers.filter(([id]) => mine(id)).reduce((s, [, v]) => s + v, 0) / carried : 0;
  const integrable = (spec.inputs ?? []).some((i) => i.own?.length);
  const morale = moraleOf(w);
  const span = year.length === 1 ? 'Last month' : `Last ${year.length} months`;
  const net = sum('net');
  const annual = year.length ? (net * 12) / year.length : 0;
  const bonds = w.bonds ?? [];
  const live = (w.contracts ?? []).filter((c) => c.until > monthIndex(game.year, game.month));
  const seam = spec.luck ? `${w.yield >= 1.3 ? 'Rich' : w.yield >= 0.9 ? 'Fair' : w.yield >= 0.4 ? 'Poor' : 'Exhausted'} ${w.kind === 'oilwells' ? 'pool' : w.kind === 'mine' ? 'lode' : 'seam'}` : undefined;

  const tabs: { id: WorksTab; label: string; icon: IconName; tip: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'control', tip: 'How it stands' },
    ...(co ? [{ id: 'shares' as const, label: 'Shares', icon: 'stock' as IconName, tip: 'Who owns the company, and its shares to sell and buy' }] : []),
    ...(improvementsFor(w.kind, game.scenarioId).length ? [{ id: 'plant' as const, label: 'Plant', icon: 'works' as IconName, tip: 'Improvements to its plant, and what each would bring in' }] : []),
    { id: 'trade', label: 'Trade', icon: 'traffic', tip: 'How hard it works, where it sells and buys' },
    { id: 'labor', label: 'Hands', icon: 'labor', tip: 'The hands\' pay, hours, housing, safety and the lodge' },
    { id: 'finances', label: 'Finances', icon: 'pay', tip: 'The books and its bonds' },
    { id: 'officers', label: 'Officers', icon: 'hire', tip: 'President, manager, treasurer and counsel' },
    ...(CONTRACT_GOODS[w.kind] ? [{ id: 'contracts' as const, label: 'Contracts', icon: 'charter' as IconName, tip: 'Contracts to supply the railroads' }] : []),
    { id: 'log', label: 'Log', icon: 'ledger', tip: 'Everything that has happened at the works, newest first' },
  ];
  const active = tabs.some((t) => t.id === tab) ? tab : 'overview';

  return (
    <div className="company-desk works-desk">
      <div className="works-head">
        <WorksGlyph kind={w.kind} size={26} />
        <div>
          <h3>{co?.name ?? w.name}</h3>
          {co && !alone ? <p className="quiet small">{siblings.length} works · founded {co.founded[0]}</p> : <p className="quiet small">{SIZES[w.size]!.label} {label.toLowerCase()} · {cityName(w.city)} · founded {w.founded[0]}</p>}
        </div>
      </div>
      <nav className="detail-tabs" role="tablist" aria-label="Works report">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={active === t.id} aria-label={t.label} data-tip={t.tip} className={active === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />{active === t.id && <span>{t.label}</span>}
          </button>
        ))}
      </nav>
      {active !== 'overview' && active !== 'shares' && <WorksPicker works={siblings} id={w.id} open={open} />}
      {active === 'shares' && co ? null : w.building > 0 ? (
        <p className="small" data-tip="Set its levers now and it starts work on them.">Opens in {w.building} month{w.building === 1 ? '' : 's'}.</p>
      ) : plan.idle ? <p className={`small${w.strike ? ' down' : ''}`}>{plan.idle}</p> : null}

      {active === 'shares' && co && <FirmShares game={game} act={act} firm="company" f={co} />}

      {active === 'overview' && (
        <>
          {co && <CompanySummary game={game} co={co} id={w.id} open={open} cityName={cityName} />}
          {co && <h4 className="label">{alone ? 'The works' : `${w.name}, ${cityName(w.city)}`}</h4>}
          <dl className="fin-tiles exec-summary">
            <Tile label="Sales" value={formatDollarsCompact(sum('revenue'))} office={year.length > 0 && firmBooksOf('works', w.id, { k: 'entry', id: 'sales' })} tip={span} />
            <Tile label="Costs" value={formatDollarsCompact(sum('revenue') - net)} office={year.length > 0 && firmBooksOf('works', w.id)} tip={`Freight, stuff, wages, upkeep and interest. ${span}`} />
            {!(co && alone) && <Tile label="Net" value={formatDollarsCompact(net)} office={year.length > 0 && firmBooksOf('works', w.id)} tone={net < 0 ? 'down' : undefined} tip={`Cleared, ${co ? 'to the company' : 'to you'}. ${span}`} />}
            <Tile label="This month" value={formatDollarsCompact(plan.net)} tone={plan.net < 0 ? 'down' : undefined} tip="What it clears this month, as things stand" />
            <Tile label={spec.trade ? 'Handled' : 'Output'} value={spec.unit ? kilo(plan.tons) : `${kilo(plan.tons)} t`} sub={`${perTon(plan.price)} a ${spec.unit ?? 'ton'}`} tip={spec.unit ? `${spec.product[0]!.toUpperCase()}${spec.product.slice(1)} a month, and what each pays` : `Tons a month of ${spec.product}, and its price`} />
            <Tile label="Return" value={w.invested > 0 && year.length ? pct(annual / w.invested) : '—'} tone={annual < 0 ? 'down' : undefined} sub={`On ${formatDollarsCompact(w.invested)} put in`} tip="A year's earnings at the recent pace, against what has been put into it" />
            <Tile label="Value" value={formatDollarsCompact(value)} sub={co && alone ? undefined : sale >= 0 ? `Sells for ${formatDollarsCompact(sale)}` : 'Costs to be rid of'} />
            {!(co && alone) && <Tile label="Debt" value={formatDollarsCompact(debt)} sub={bonds.length ? `${bonds.length} bond issue${bonds.length === 1 ? '' : 's'}` : 'None'} />}
            {!co && <Tile label="Paid you" value={formatDollarsCompact(w.paid)} tip="Since it opened" />}
            <Tile label="Hands" value={w.strike ? 'On strike' : cap(moraleWord(morale))} tone={w.strike || morale < 0.45 ? 'down' : undefined} sub={`${Math.round(morale * 100)} of 100${w.lodge ? ', a lodge' : ''}`} tip={(w.accidents ?? 0) > 0 ? `${w.accidents} accident${w.accidents === 1 ? '' : 's'} since it opened` : undefined} />
            <Tile label="Plant" value={SIZES[w.size]!.label} sub={w.expanding ? `Enlarging, ${w.expanding} mo` : w.fitting ? `${improvementOf(w.kind, w.fitting.item, game.scenarioId)?.label ?? 'New plant'}, ${w.fitting.months} mo` : seam ?? `${live.length} contract${live.length === 1 ? '' : 's'}`} />
            <Tile label="Rail freight" value={carried > 0 ? formatDollarsCompact(carried) : '—'} sub={carried > 0 ? (ownShare > 0 ? `${pct(ownShare)} to your roads` : `Most to the ${roadName(carriers[0]![0])}`) : spec.trade ? undefined : 'Nothing by rail'} tip="Paid to the railroads a month" />
          </dl>
          <div className="works-actions">
            <IconButton icon="shovel" text={grow === null ? 'At its largest' : `Enlarge, ${formatDollarsCompact(grow)}`} disabled={!!growProblem}
              label={grow === null ? 'It is as large as it gets' : `Enlarge it to ${SIZES[w.size + 1]!.label.toLowerCase()}`}
              tip={growProblem ?? `Enlarge it to a ${SIZES[w.size + 1]!.label.toLowerCase()} works, ${(SIZES[w.size + 1]!.scale / SIZES[w.size]!.scale).toFixed(1)} times the output and the hands, for ${formatDollars(grow!)}. The new plant takes ${EXPAND_MONTHS} months, and it keeps working meanwhile.`}
              onClick={() => act({ type: 'expandWorks', id: w.id })} />
            {grow !== null && !w.expanding && !w.fitting && w.building <= 0 && <PutUp game={game} act={act} co={co} need={grow} />}
            {selling ? (
              <span className="works-sell">
                <button type="button" className="secondary" disabled={!!saleProblem} data-tip={saleProblem ?? undefined} onClick={() => { act({ type: 'sellWorks', id: w.id }); setSelling(false); }}>{sale >= 0 ? `Sell for ${formatDollars(sale)}` : `Pay ${formatDollars(-sale)} to be rid of it`}</button>
                <button type="button" className="link small" onClick={() => setSelling(false)}>Keep it</button>
              </span>
            ) : (
              <button type="button" className="link small" data-tip={`A buyer would pay about ${formatDollars(Math.round(value * SALE_DISCOUNT))} for its plant and a few years of what it earns${debt > 0 ? `, less the ${formatDollars(debt)} of bonds the buyer takes over` : ''}. ${co ? (alone ? 'The company goes with it, and each shareholder gets his part of the price and of what is in the treasury.' : 'The money goes to the treasury.') : `You have put ${formatDollars(w.invested)} into it.`}`} onClick={() => setSelling(true)}>{co && alone ? 'Sell the company' : 'Sell the works'}</button>
            )}
          </div>
        </>
      )}

      {active === 'plant' && <WorksPlant network={network} game={game} act={act} works={w} />}

      {active === 'trade' && (
        <>
          <Segmented label="Work" value={w.output} options={OUTPUT_LEVELS} set={(output) => lever({ output })} tip="How hard to run it" />
          {!spec.trade && <Segmented label="Shipping" value={w.shipping} options={SHIPPING_RULES} set={(shipping) => lever({ shipping })} tip="Which railroads carry its goods" />}
          {integrable && <Segmented label="Buys" value={w.supply ?? 'cheapest'} options={SUPPLY_RULES} set={(supply) => lever({ supply })} tip="Where it gets its stuff" />}
          <SyndicateSection game={game} act={act} works={w} />
          {(plan.held ?? 0) >= 1 && <p className="small down">{kilo(plan.held!)} t more than its quota this month.</p>}
          {plan.drive && <p className="small">Driven {plan.drive.miles} miles to {cityName(plan.drive.to)}.</p>}
          {!spec.trade && w.building <= 0 && (plan.markets.length > 0 || plan.suppliers.length > 0 || plan.captive.length > 0 || plan.contracts.length > 0) && (
            <table className="accounts report-table works-routes">
              <thead><tr><th>This month</th><th className="num">Share</th><th className="num" data-tip="What a ton fetches or costs there">Price</th><th className="num" data-tip="What the railroads charge a ton">Freight</th></tr></thead>
              <tbody>
                {plan.contracts.map((c) => <tr key={`k${c.id}`}><td>To the {roadName(c.railroad)}{mine(c.railroad) ? ' (yours)' : ''}, contract{c.short > 0.5 ? <span className="down"> {kilo(c.short)} t short</span> : null}</td><td className="num">{kilo(c.tons)} t</td><td className="num">{c.tons > 0 ? perTon(c.revenue / c.tons) : '—'}</td><td className="num">{c.charge > 0 ? perTon(c.charge) : '—'}</td></tr>)}
                {plan.captive.map((c) => <tr key={`c${c.works}${c.label}`}><td>To {worksName(c.works)} (yours)</td><td className="num">{kilo(c.tons)} t</td><td className="num">{c.tons > 0 ? perTon(c.revenue / c.tons) : '—'}</td><td className="num">—</td></tr>)}
                {plan.markets.map((m) => <tr key={m.to}><td>To {cityName(m.to)}</td><td className="num">{pct(m.share)}</td><td className="num">{perTon(m.price)}</td><td className="num">{perTon(m.charge)}</td></tr>)}
                {plan.byWater > 0 && <tr><td>By boat</td><td className="num">{kilo(plan.byWater)} t</td><td className="num">—</td><td className="num">—</td></tr>}
                {plan.suppliers.map((s) => (
                  <tr key={`${s.label}${s.works ?? s.city}`}>
                    <td>{s.label} from {s.works !== undefined ? `${worksName(s.works)} (yours)` : s.city === w.city ? 'the town' : cityName(s.city)}</td>
                    <td className="num">{s.works !== undefined && s.tons !== undefined ? `${kilo(s.tons)} t` : '—'}</td>
                    <td className="num">{s.price !== undefined ? perTon(s.price) : '—'}</td>
                    <td className="num">{s.city === w.city ? '—' : perTon(s.charge)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {carriers.length > 0 && (
            <p className="small" data-tip={ownShare > 0 ? `${pct(ownShare)} of it to your own roads` : undefined}>
              <span className="label">Pays the roads</span> {carriers.slice(0, 4).map(([id, v]) => `${roadName(id)}${mine(id) ? ' (yours)' : ''} ${formatDollarsCompact(v)}`).join(', ')} a month
            </p>
          )}
          <WorksFreight network={network} game={game} act={act} works={w} />
        </>
      )}

      {active === 'labor' && (
        <>
          <dl className="fin-tiles">
            <Tile label="Mood" value={w.strike ? 'On strike' : cap(moraleWord(morale))} tone={w.strike || morale < 0.45 ? 'down' : morale >= 0.7 ? 'up' : undefined} sub={`${Math.round(morale * 100)} of 100`} />
            <Tile label="Lodge" value={w.lodge ? 'Yes' : 'None'} tip="The hands form a lodge when their mood sinks low" />
            <Tile label="Accidents" value={String(w.accidents ?? 0)} tone={(w.accidents ?? 0) > 0 ? 'down' : undefined} tip="Since it opened" />
          </dl>
          <Segmented label="Wages" value={w.wages} options={WAGE_LEVELS} set={(wages) => lever({ wages })} tip="What to pay the hands" />
          <Segmented label="Hours" value={w.hours ?? 'usual'} options={HOURS_RULES} set={(hours) => lever({ hours })} tip="How long a day they work" />
          <Segmented label="Housing" value={w.store ? 'yes' : 'no'} options={STORE_KEYS} set={(v) => lever({ store: v === 'yes' })} tip="How they live and are paid" />
          <Segmented label="Safety" value={w.safety ?? 'ordinary'} options={SAFETY_RULES} set={(safety) => lever({ safety })} tip="What care is taken over their lives" />
          {w.lodge && <Segmented label="The lodge" value={w.union ?? 'tolerate'} options={UNION_STANCES} set={(union) => lever({ union })} tip="Your line on the hands' lodge" />}
        </>
      )}

      {active === 'finances' && (
        <>
          {co && <CompanyMoney game={game} act={act} co={co} />}
          {year.length > 0 ? (
            <>
              <h4 className="label">{co && !alone ? `${w.name}, ${span.toLowerCase()}` : span}</h4>
              <table className="kv report-sheet works-books">
                <tbody>
                  <tr><th scope="row">{spec.unit ? 'Guests' : spec.trade ? 'Tons handled' : 'Tons sold'}</th><td className="num">{sum('tons').toLocaleString('en-US')}</td></tr>
                  <tr><th scope="row">Sales</th><td className="num">{formatDollars(sum('revenue'))}</td></tr>
                  {sum('contracted') > 0 && <tr className="sub"><th scope="row">of which under contract</th><td className="num quiet">{formatDollars(sum('contracted'))}</td></tr>}
                  {sum('captive') > 0 && <tr className="sub"><th scope="row">of which to your works</th><td className="num quiet">{formatDollars(sum('captive'))}</td></tr>}
                  {!spec.trade && <tr><th scope="row">Freight</th><td className="num">−{formatDollars(sum('freight'))}</td></tr>}
                  {sum('inputs') > 0 && <tr><th scope="row">Stuff and supplies</th><td className="num">−{formatDollars(sum('inputs'))}</td></tr>}
                  <tr><th scope="row" data-tip="The hands and the general manager, less the foremen and clerks whose work your officers now do">Wages</th><td className="num">−{formatDollars(sum('wages'))}</td></tr>
                  <tr><th scope="row">Upkeep</th><td className="num">−{formatDollars(sum('upkeep'))}</td></tr>
                  {sum('forfeits') > 0 && <tr><th scope="row">Forfeits and accidents</th><td className="num">−{formatDollars(sum('forfeits'))}</td></tr>}
                  {sum('interest') > 0 && <tr><th scope="row">Interest on bonds</th><td className="num">−{formatDollars(sum('interest'))}</td></tr>}
                  {sum('office') > 0 && <tr><th scope="row" data-tip={co ? "This works' part of the president's, treasurer's and counsel's salaries, and what goes astray in an office with no one at its head" : "The president's, treasurer's and counsel's salaries, and what goes astray in an office with no one at its head"}>Offices</th><td className="num">−{formatDollars(sum('office'))}</td></tr>}
                  <tr className="total"><th scope="row">{co ? 'Cleared' : 'Cleared, to you'}</th><td className={`num${net < 0 ? ' down' : ''}`}>{formatDollars(net)}</td></tr>
                </tbody>
              </table>
            </>
          ) : <p className="quiet small">No books yet.</p>}
          <BondsDesk game={game} act={act} works={w} />
        </>
      )}

      {active === 'officers' && <CorpOfficers game={game} act={act} kind="works" id={w.id} officers={officersOf(game, 'works', w.id)} />}

      {active === 'contracts' && <ContractsDesk network={network} game={game} act={act} works={w} />}

      {active === 'log' && <WorksLog game={game} works={w} />}
    </div>
  );
}

/** Tons in thousands past ten thousand, to keep the columns narrow. */
const kilo = (n: number) => (n >= 10_000 ? `${Math.round(n / 1000)}k` : Math.round(n).toLocaleString('en-US'));

/** Everything in the news about one works, newest first: this month's, then the Gazette's back numbers. */
function WorksLog({ game, works: w }: { game: RailGameState; works: Works }) {
  const about = (n: RailNews) => n.text.includes(w.name);
  const months = [
    { year: game.year, month: game.month, items: game.news.filter(about) },
    ...game.archive.map((m) => ({ year: m.year, month: m.month, items: m.items.filter(about) })),
  ].filter((m) => m.items.length > 0);
  if (!months.length) return <p className="quiet small">Nothing in the papers about it yet.</p>;
  return (
    <div className="road-log">
      {months.map((m) => (
        <section key={`${m.year}-${m.month}`}>
          <h3 className="label">{MONTH_NAMES[m.month - 1]} {m.year}</h3>
          <ul className="plain">
            {[...m.items].sort((a, b) => (b.day ?? 0) - (a.day ?? 0)).map((e, k) => <li key={k} className={`small log-${e.kind}`}>{e.day ? <span className="quiet">{e.day}. </span> : null}{e.text}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

const yearsLeft = (until: number, now: number) => {
  const m = Math.max(0, until - now);
  return m >= 12 ? `${Math.round(m / 12)} yr${Math.round(m / 12) === 1 ? '' : 's'}` : `${m} mo`;
};

/** Contracts to supply the railroads, and a new one. */
function ContractsDesk({ network, game, act, works: w }: { network: Network; game: RailGameState; act: (a: RailAction) => void; works: Works }) {
  const good = contractGood(game, w.kind);
  const roads = useMemo(() => {
    const ids = Object.keys(game.companies).filter((id) => network.railroads.has(id) && (game.companies[id]!.results.length > 0));
    const yours = (id: string) => game.companies[id]!.controller === PLAYER;
    return ids.sort((a, b) => Number(yours(b)) - Number(yours(a)) || (network.railroads.get(a)!.short).localeCompare(network.railroads.get(b)!.short));
  }, [game.companies, network]);
  const onLine = roads.find((id) => network.railroads.get(id)!.segments.some((s) => s.from === w.city || s.to === w.city));
  const [road, setRoad] = useState<string>(() => roads.find((id) => game.companies[id]!.controller === PLAYER) ?? onLine ?? roads[0] ?? '');
  const now = monthIndex(game.year, game.month);
  /** A live contract with the chosen road: the form then amends it. */
  const existing = (w.contracts ?? []).find((c) => c.railroad === road && c.until > now);
  const room = useMemo(() => {
    const r = road && good && w.building <= 0 ? contractRoom(game, w, road) : null;
    // Amending sets the old terms aside: their tons are free to promise again.
    return r && existing ? { ...r, need: r.need + existing.tons, spare: r.spare + existing.tons } : r;
  }, [game, w, road, good, existing]);
  /** What to offer by default: what the road still needs, as far as the works can spare it with a tenth in hand, at the going price; or the terms it has. */
  const suggest = (r: typeof room): { tons: number; price: number } => {
    if (existing) return { tons: existing.tons, price: existing.price };
    const base = r ? Math.min(r.need >= CONTRACT_MIN_TONS ? r.need : r.spare, r.spare * 0.9) : 0;
    return {
      tons: base >= 1000 ? Math.floor(base / 500) * 500 : Math.max(CONTRACT_MIN_TONS, Math.floor(base / 100) * 100),
      price: r ? offerPrice(r.market) : 1,
    };
  };
  const [terms, setTerms] = useState<{ road: string; tons: number; price: number }>(() => ({ road, ...suggest(room) }));
  const current: { tons: number; price: number } = terms.road === road ? terms : suggest(room);
  const { tons, price } = current;
  const setTons = (x: number) => setTerms({ road, tons: x, price: current.price });
  const setPrice = (x: number) => setTerms({ road, tons: current.tons, price: x });
  const [years, setYears] = useState<number>(3);
  const [breaking, setBreaking] = useState<number | null>(null);
  const needs = useMemo(() => {
    const out = new Map<string, { uses: number; under: number }>();
    if (!good) return out;
    for (const c of w.contracts ?? []) if (!out.has(c.railroad)) out.set(c.railroad, { uses: roadNeeds(game, c.railroad, w.kind), under: contractedTo(game, c.railroad, good.good) });
    return out;
  }, [game, w, good]);
  if (!good) return <p className="small quiet" data-tip={`American engines burn wood until ${COAL_YEAR}. From then the roads buy coal for them, and a colliery can sell it by contract.`}>The engines here still burn wood, and no road buys coal for them yet.</p>;
  const live = (w.contracts ?? []).filter((c) => c.until > now);
  const quote = !road || w.building > 0 ? null : existing ? amendQuote(game, w.id, existing.id, { tons, price, years }) : contractQuote(game, w.id, { railroad: road, tons, price, years });
  const damages: number = quote && typeof quote === 'object' && 'damages' in quote ? (quote as { damages: number }).damages : 0;
  const roadName = (id: string) => network.railroads.get(id)?.short ?? id;
  const glutted = [...needs.entries()].filter(([id, n]) => live.some((c) => c.railroad === id) && n.under > n.uses * 1.05 + 50);
  return (
    <>
      <h4 className="label" data-tip={`It can sell the roads ${good.label} by contract, so many tons a year, at so much a ton, for a term of years, delivered on the road's line. Contract tons come out of its output first. For each ton it fails to deliver it pays the road what the road must pay over the contract price to buy it in the market, or ${Math.round(FORFEIT * 100)}% of the contract price, whichever is more. The road pays for every ton it signed for, and what it cannot use it sells to the dealers at ${Math.round(SURPLUS_RESALE * 100)}% of the going price, and books the loss. What it uses beyond its contracts it buys in the market.`}>Contracts with the railroads</h4>
      {contractsAtRisk(game, w) && <p className="small down">On its present levers it cannot make what it has promised the roads.</p>}
      {live.length > 0 && (
        <table className="accounts report-table">
          <thead><tr><th>Road</th><th className="num">Tons a year</th><th className="num">A ton</th><th className="num">Left</th><th /></tr></thead>
          <tbody>
            {live.map((c) => {
              const cost = breakCost(game, w.id, c.id) ?? 0;
              return (
                <tr key={c.id}>
                  <td>{roadName(c.railroad)}{game.companies[c.railroad]?.controller === PLAYER ? ' (yours)' : ''}</td>
                  <td className="num">{c.tons.toLocaleString('en-US')}</td>
                  <td className="num">{perTon(c.price)}</td>
                  <td className="num">{yearsLeft(c.until, now)}</td>
                  <td>
                    {breaking === c.id ? (
                      <span className="works-sell">
                        <button type="button" className="secondary" disabled={cost > fundsFor(game, w)} onClick={() => { act({ type: 'breakWorksContract', id: w.id, contract: c.id }); setBreaking(null); }}>Pay {formatDollarsCompact(cost)}</button>
                        <button type="button" className="link small" onClick={() => setBreaking(null)}>Keep</button>
                      </span>
                    ) : <><button type="button" className="link small" data-tip="Change its tons, price or term below." onClick={() => setRoad(c.railroad)}>Amend</button>{' '}<button type="button" className="link small" data-tip={`Breaking it costs ${formatDollars(cost)} in damages to the road, a quarter of what is still to be paid under it.`} onClick={() => setBreaking(c.id)}>Break</button></>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {glutted.map(([id, n]) => <p key={id} className="small down">The {roadName(id)} uses about {Math.round(n.uses).toLocaleString('en-US')} tons a year but has {Math.round(n.under).toLocaleString('en-US')} under contract, so it sells the rest to the dealers at a loss.</p>)}
      {w.building <= 0 && roads.length > 0 && (
        <>
          <div className="desk-row works-lever">
            <span data-tip={room ? `The ${roadName(road)} uses about ${Math.round(room.need).toLocaleString('en-US')} tons a year not already under contract. ${w.name} can spare ${Math.floor(room.spare).toLocaleString('en-US')} tons a year at full work. The going price on its line is ${perTon(room.market)}.` : undefined}>Road</span>
            <select value={road} onChange={(e) => setRoad(e.target.value)} aria-label="Railroad to supply">
              {roads.map((id) => <option key={id} value={id}>{roadName(id)}{game.companies[id]!.controller === PLAYER ? ' (yours)' : ''}</option>)}
            </select>
          </div>
          <div className="desk-row works-lever">
            <span>Tons a year</span>
            <span className="contract-terms">
              <input type="number" className="contract-num" min={CONTRACT_MIN_TONS} step={500} value={tons} onChange={(e) => setTons(Number(e.target.value))} aria-label="Tons a year" />
              {room && room.output > 0 ? <span className="small quiet">{Math.round((tons / room.output) * 100)}% of the {Math.round(room.output).toLocaleString('en-US')} tons it makes a year</span> : null}
            </span>
          </div>
          {room && room.output > 0 && (
            <div className="desk-row works-lever">
              <span />
              <span className="contract-terms contract-steps">
                <button type="button" className="secondary" disabled={tons <= CONTRACT_MIN_TONS} data-tip={`Five percent less of what it makes a year, or ${Math.round(room.output * 0.05).toLocaleString('en-US')} tons.`} onClick={() => setTons(Math.max(CONTRACT_MIN_TONS, Math.round(tons - room.output * 0.05)))}>−5%</button>
                <button type="button" className="secondary" disabled={tons >= Math.floor(room.spare)} data-tip={`Five percent more of what it makes a year, or ${Math.round(room.output * 0.05).toLocaleString('en-US')} tons.`} onClick={() => setTons(Math.min(Math.floor(room.spare), Math.round(tons + room.output * 0.05)))}>+5%</button>
                {([0.25, 0.5, 0.75, 1] as const).map((x) => {
                  const t = Math.min(Math.floor(room.spare), Math.round(room.output * x));
                  return <button key={x} type="button" className="secondary" disabled={t < CONTRACT_MIN_TONS} data-tip={x === 1 ? `All it can still promise, ${Math.floor(room.spare).toLocaleString('en-US')} tons a year.` : `${Math.round(x * 100)}% of the ${Math.round(room.output).toLocaleString('en-US')} tons it makes a year at full work${t < Math.round(room.output * x) ? ', as far as it has tons unpromised' : ''}.`} onClick={() => setTons(t)}>{x === 1 ? 'All production' : `${Math.round(x * 100)}%`}</button>;
                })}
              </span>
            </div>
          )}
          <div className="desk-row works-lever">
            <span>Price a ton</span>
            <span className="contract-terms">
              <span className="small quiet">{cur()}</span>
              <CoinInput className="contract-num" min={0.05} step={0.05} value={price} onSum={setPrice} aria-label="Price a ton" />
              {room && room.market > 0 ? <span className="small quiet">{Math.round((price / room.market) * 100)}% of the going price</span> : null}
            </span>
          </div>
          <div className="desk-row works-lever">
            <span />
            <span className="contract-terms contract-steps">
              <button type="button" className="secondary" disabled={price <= 0.05} data-tip="One percent cheaper a ton." onClick={() => setPrice(stepPrice(price, -0.01))}>−1%</button>
              <button type="button" className="secondary" data-tip="One percent more a ton." onClick={() => setPrice(stepPrice(price, 0.01))}>+1%</button>
              {room && room.market > 0 ? <button type="button" className="secondary" disabled={Math.abs(price - centsOf(room.market)) < 0.005} data-tip={`The going price on the ${roadName(road)}'s line is ${perTon(room.market)} a ton.`} onClick={() => setPrice(centsOf(room.market))}>Market price</button> : null}
            </span>
          </div>
          <div className="desk-row works-lever">
            <span>Term</span>
            <select value={years} onChange={(e) => setYears(Number(e.target.value))} aria-label="Term">
              {CONTRACT_YEARS.map((x) => <option key={x} value={x}>{x} year{x === 1 ? '' : 's'}</option>)}
            </select>
          </div>
          {typeof quote === 'string' ? <p className="small down">{quote}</p> : quote ? (
            <p className="small">
              {quote.tons.toLocaleString('en-US')} tons a year at {perTon(quote.price)} a ton for {years} year{years === 1 ? '' : 's'}, {Math.round((quote.price / quote.market) * 100)}% of the going price, for about {formatDollars(quote.tons * quote.price)} a year, {formatDollars(quote.tons * quote.price * years)} in all.
              {quote.shortfall > 0.5 ? <span className="down"> On its present levers it makes {Math.round(quote.shortfall).toLocaleString('en-US')} tons a year too few for this and what it has promised already. Run it harder, or pay for the tons it misses.</span> : null}
              {quote.surplus > 0.5 ? <span className="down"> The {roadName(road)} uses only {Math.round(quote.need).toLocaleString('en-US')} of these tons. The other {Math.round(quote.surplus).toLocaleString('en-US')} it must sell to the dealers, losing about {formatDollars(quote.surplusLoss)} a year.</span> : null}
              {damages > 0 ? <span className="down"> Cutting the tons costs {formatDollars(damages)} in damages to the road.</span> : null}
              {quote.notoriety > 0 ? <span className="down"> Charging your own road so much is self-dealing. It costs about {quote.notoriety} notoriety, and its shareholders will hold it against your board.</span> : null}
            </p>
          ) : null}
          <div className="works-actions">
            {existing ? (
              <button type="button" className="secondary" disabled={typeof quote !== 'object' || !quote || damages > fundsFor(game, w)} data-tip={`Replaces its ${existing.tons.toLocaleString('en-US')} tons at ${perTon(existing.price)} with these terms, running from this month. Cutting tons pays the road a quarter of what they would still have paid.`} onClick={() => act({ type: 'amendWorksContract', id: w.id, contract: existing.id, tons, price, years })}>Amend the contract</button>
            ) : (
              <button type="button" className="secondary" disabled={typeof quote !== 'object' || !quote} onClick={() => act({ type: 'worksContract', id: w.id, railroad: road, tons, price, years })}>Sign the contract</button>
            )}
          </div>
        </>
      )}
    </>
  );
}

/** A price to the cent. */
const centsOf = (x: number): number => Math.round(x * 100) / 100;

/** A contract price moved by a fraction of itself, to the cent, by at least a cent, and never under 5 cents. */
function stepPrice(price: number, by: number): number {
  const next = centsOf(price * (1 + by));
  const moved = next === centsOf(price) ? centsOf(price) + Math.sign(by) * 0.01 : next;
  return Math.max(0.05, centsOf(moved));
}

const BOND_STEPS = [10_000, 25_000, 50_000, 100_000, 250_000];

/** The works' bonds, and a new issue. */
function BondsDesk({ game, act, works: w }: { game: RailGameState; act: (a: RailAction) => void; works: Works }) {
  const room = worksBondRoom(w);
  const steps = BOND_STEPS.filter((x) => x <= room);
  const [amount, setAmount] = useState<number>(0);
  const [years, setYears] = useState<number>(10);
  const sum = amount && amount <= room ? amount : steps.at(-1) ?? 0;
  const offer = sum > 0 ? worksBondOffer(game, w, sum) : null;
  const now = monthIndex(game.year, game.month);
  const bonds = w.bonds ?? [];
  if (!bonds.length && !steps.length) return null;
  return (
    <>
      <h4 className="label" data-tip={`Sell bonds on the works through a banking house, as a railroad does. ${companyOf(game, w) ? 'The money goes to its treasury' : 'The money comes to you'}, and the coupons come out of the works every month, and the principal falls due at the end of the term. A buyer of the works takes its bonds over.`}>Bonds</h4>
      {bonds.length > 0 && (
        <table className="accounts report-table">
          <thead><tr><th className="num">Face</th><th className="num">Rate</th><th className="num">Due in</th><th /></tr></thead>
          <tbody>
            {bonds.map((b) => {
              const problem = retireProblem(game, w.id, b.id);
              return (
                <tr key={b.id}>
                  <td className="num">{formatDollars(b.amount)}</td>
                  <td className="num">{(b.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%</td>
                  <td className="num">{yearsLeft(b.due, now)}</td>
                  <td><button type="button" className="link small" disabled={!!problem} data-tip={problem ?? `Call them in now for ${formatDollars(Math.round(b.amount * (1 + CALL_PREMIUM)))}, with the premium.`} onClick={() => act({ type: 'retireWorksBonds', id: w.id, bond: b.id })}>Call in</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {steps.length > 0 && (
        <>
          <div className="desk-row works-lever">
            <span>Issue</span>
            <span className="contract-terms">
              <select value={sum} onChange={(e) => setAmount(Number(e.target.value))} aria-label="Bonds to sell">
                {[...new Set([...steps, room])].map((x) => <option key={x} value={x}>{formatDollars(x)}</option>)}
              </select>
              <select value={years} onChange={(e) => setYears(Number(e.target.value))} aria-label="Term">
                {WORKS_BOND_YEARS.map((x) => <option key={x} value={x}>{x} years</option>)}
              </select>
            </span>
          </div>
          {typeof offer === 'string' ? <p className="small down">{offer}</p> : offer ? (
            <p className="small">A house would take them at {(offer.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%{offer.security === 'plant' ? ', a first mortgage on the plant' : ', on its earnings'}: {formatDollars(offer.proceeds)} {companyOf(game, w) ? 'to the treasury' : 'to you'} after its commission, and {formatDollars((sum * offer.rate) / 12)} a month in coupons.</p>
          ) : null}
          <div className="works-actions">
            <button type="button" className="secondary" disabled={typeof offer !== 'object' || !offer} onClick={() => act({ type: 'worksBonds', id: w.id, amount: sum, years })}>Sell the bonds</button>
          </div>
        </>
      )}
    </>
  );
}
