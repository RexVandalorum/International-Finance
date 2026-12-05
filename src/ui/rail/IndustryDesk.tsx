import { useMemo, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { railroadsAt } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { worldOf } from '../../sim/rail/railGame';
import {
  estimateYear, expandCost, FORFEIT, SURPLUS_RESALE, type WorksEstimate, expandProblem, EXPAND_MONTHS, foundingCost, foundProblem, HOURS_RULES, kindsOnMap, monthIndex, moraleOf, moraleWord, OUTPUT_LEVELS, planContext, planWorks, SAFETY_RULES, SALE_DISCOUNT, salePrice, sellProblem,
  SHIPPING_RULES, siteProblemFor, SIZES, STORE_RULES, UNION_STANCES, WAGE_LEVELS, WORKS_SPECS, worksDebt, worksLabel, worksValue,
  type HoursRule, type OutputLevel, type SafetyRule, type ShippingRule, type SupplyRule, type UnionStance, type WageLevel, type Works, type WorksKind,
} from '../../sim/rail/industry';
import {
  breakCost, CALL_PREMIUM, CONTRACT_MIN_TONS, CONTRACT_YEARS, contractedTo, contractGood, contractQuote, contractRoom, contractsAtRisk, roadNeeds, retireProblem, worksBondOffer, worksBondRoom, WORKS_BOND_YEARS,
} from '../../sim/rail/worksFinance';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { PLAYER } from '../../sim/rail/control';
import { formatDollars, formatDollarsCompact } from '../format';
import { cur } from '../../sim/rail/money';
import { FILLED, MARK_COLOR, MARK_GLYPH } from './cityMarks';
import { Help, IconButton } from './Icons';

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

const pct = (x: number) => `${Math.round(x * 100)}%`;
/** A charge a ton: in cents where it is under ten dollars, since short hauls cost pennies. */
const perTon = (n: number) => (Math.abs(n) < 10 ? `${cur()}${n.toFixed(2)}` : formatDollars(n));

/** The kinds of works this game can have now, with the best places for each and what they would earn. */
export function FoundWorks({ network, game, act, kind, setKind, city, setCity, onFounded }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void;
  kind: WorksKind | undefined; setKind: (k: WorksKind) => void; city: string; setCity: (c: string) => void; onFounded: () => void;
}) {
  const [name, setName] = useState('');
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
  const pickedProblem = kind && city ? foundProblem(game, network, kind, city) : null;
  const shown = sites.slice(0, 8);
  if (picked && !shown.includes(picked)) shown.push(picked);
  const cityName = (id: string) => network.cities.get(id)?.name ?? id;
  const roads = (id: string) => railroadsAt(network, id).length;
  return (
    <div className="company-desk found-works">
      <h3>An Industrial Works<Help topic="industry" /></h3>
      <p className="quiet small">A mine, a mill, a ranch or a wharf of your own, paid for from your pocket. It ships its goods by rail and pays the roads their charges, so it fills the cars of whichever railroads carry it, yours if you send it that way. What it clears each month comes to you.</p>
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
              <tr><th scope="row">Makes</th><td>{Math.round(spec.output / 100) * 100 > 0 ? `${(Math.round(spec.output / 100) * 100).toLocaleString('en-US')} tons of ${spec.product} a year` : spec.product}{spec.trade ? '' : `, by rail as ${FREIGHT_LABEL[spec.freight].toLowerCase()}`}</td></tr>
              {spec.inputs?.map((i) => <tr key={i.label}><th scope="row">Buys</th><td>{i.label.toLowerCase()}, {i.per} ton{i.per === 1 ? '' : 's'} for each ton made</td></tr>)}
              <tr><th scope="row">Takes</th><td>{spec.months} months to open</td></tr>
              {spec.luck && <tr><th scope="row">Luck</th><td>{spec.decline ? 'How rich it proves is a gamble, and it runs out in time.' : 'How rich the seam proves is a gamble.'}</td></tr>}
            </tbody>
          </table>
          <h4 className="label">The best places, as things stand</h4>
          {sites.length === 0 ? <p className="quiet small">There is nowhere on the map for one now.</p> : (
            <table className="accounts report-table works-sites">
              <thead><tr><th>Town</th><th className="num" data-tip="Railroads with track into the town">Roads</th><th className="num" data-tip="What it costs to found there: the ground, the plant brought in, and the hands">Cost</th><th className="num" data-tip="What a small works would clear in a year, at full time and the going wage">A year</th><th className="num" data-tip="A year's earnings against what it costs to found">Return</th></tr></thead>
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
          <p className="quiet small">Pick a town here or on the map. A town no railroad reaches sells little: build a line to it, and the works and the road feed each other.</p>
          {city && (
            <>
              <h4 className="label">At {cityName(city)}</h4>
              {pickedProblem && !picked ? <p className="small down">{pickedProblem}</p> : (
                <>
                  {picked && <p className="small">A small one would cost <strong>{formatDollars(picked.cost)}</strong> here{Math.abs(picked.site.factor - 1) >= 0.03 ? ` (${picked.site.factor > 1 ? `${pct(picked.site.factor - 1)} more` : `${pct(1 - picked.site.factor)} less`} than at a well-placed town)` : ''} and clear about <strong className={picked.net < 0 ? 'down' : ''}>{formatDollars(Math.round(picked.net / 1000) * 1000)}</strong> a year, {pct(picked.railShare)} of it shipped by rail.</p>}
                  {picked && <SiteReckoning e={picked} network={network} />}
                  <div className="found-row">
                    <input aria-label="Name of the works" value={name} maxLength={48} placeholder={`${cityName(city)} ${worksLabel(kind, game.year, game.scenarioId)}`} onChange={(e) => setName(e.target.value)} />
                    <button className="secondary" disabled={!!pickedProblem} data-tip={pickedProblem ?? undefined} onClick={() => { act({ type: 'foundWorks', kind, city, ...(name.trim() ? { name } : {}) }); setName(''); onFounded(); }}>
                      Found it, {formatDollars(picked?.cost ?? foundingCost(game, kind))}
                    </button>
                  </div>
                  {pickedProblem && <p className="small down">{pickedProblem}</p>}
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
function SiteReckoning({ e, network }: { e: WorksEstimate; network: Network }) {
  const town = (id: string) => network.cities.get(id)?.name ?? id;
  const ret = e.cost > 0 ? e.net / e.cost : 0;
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
          <tr className="total"><th scope="row">To found it here</th><td className="num">{formatDollarsCompact(e.site.usual)}</td><td className="num">×{e.site.factor.toFixed(2)}</td><td className="num">{formatDollars(e.cost)}</td></tr>
        </tbody>
      </table>
      <h4 className="label">A year's work, at full time and the going wage</h4>
      <table className="report-table site-year">
        <tbody>
          <tr><th scope="row">Sales<div className="quiet small">{e.tons.toLocaleString('en-US')} tons at about {perTon(e.price)} a ton in the markets{e.local > 0 ? `, ${pct(e.tons ? e.local / e.tons : 0)} of it sold in the town and by wagon for less` : ''}</div></th><td className="num">{formatDollars(e.revenue)}</td></tr>
          <tr><th scope="row">Freight<div className="quiet small">{e.byRail > 0 ? `${pct(e.railShare)} goes by rail` : 'Nothing goes by rail'}{e.byWater > 0 ? `, ${pct(e.tons ? e.byWater / e.tons : 0)} by boat` : ''}{e.drive ? `; the herds are driven ${e.drive.miles} miles to ${town(e.drive.to)}` : ''}{e.suppliers.length ? `; its stuff comes in from ${e.suppliers.map((x) => `${town(x.city)} (${perTon(x.charge)} a ton)`).join(', ')}` : ''}</div></th><td className="num down">−{formatDollars(e.freight)}</td></tr>
          <tr><th scope="row">Stuff and supplies<div className="quiet small">{e.suppliers.length ? `${e.suppliers.map((x) => x.label).join(', ')} at the market price, and feed` : 'Feed'}, powder, barrels and the like bought locally</div></th><td className="num down">−{formatDollars(e.inputs)}</td></tr>
          <tr><th scope="row">Wages</th><td className="num down">−{formatDollars(e.wages)}</td></tr>
          <tr><th scope="row">Upkeep<div className="quiet small">Repairs and wear on the plant, a share of what it cost to raise here</div></th><td className="num down">−{formatDollars(e.upkeep)}</td></tr>
          <tr className="total"><th scope="row">Clears in a year<div className="quiet small">{pct(ret)} on its cost{e.net > 0 ? `; it pays for itself in about ${Math.max(1, Math.round(e.cost / e.net))} year${Math.round(e.cost / e.net) === 1 ? '' : 's'}` : ''}</div></th><td className={`num${e.net < 0 ? ' down' : ''}`}>{formatDollars(e.net)}</td></tr>
        </tbody>
      </table>
      {e.markets.length > 0 && (
        <p className="quiet small">Sold by rail chiefly at {e.markets.slice(0, 4).map((m) => `${town(m.to)} (${pct(m.share)}, ${perTon(m.charge)} a ton freight)`).join(', ')}.</p>
      )}
      {e.idle && <p className="small down">{e.idle}</p>}
    </details>
  );
}

function Segmented<T extends string>({ label, value, options, set, tip }: { label: string; value: T; options: Record<T, { label: string; tip: string }>; set: (v: T) => void; tip?: string }) {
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
  cheapest: { label: 'Cheapest', tip: 'Buy wherever its stuff lands cheapest, price and freight together: from your own works when they are as cheap as the market, else in the market.' },
  prefer: { label: 'Ours within 10%', tip: 'Take its stuff from your own works unless it lands more than a tenth dearer than the cheapest market. Each works keeps its own books at the going price, but the money stays yours and the supply is sure.' },
  own: { label: 'Always ours', tip: 'Take all it needs from your own works that make it, whatever the freight, and buy in the market only what they cannot spare.' },
};
const STORE_KEYS = { no: STORE_RULES.no, yes: STORE_RULES.yes };

/** One of your works: its state, its levers, its hands, its supply network, its contracts, bonds and books. */
export function IndustryWorksDesk({ network, game, act, works }: { network: Network; game: RailGameState; act: (a: RailAction) => void; works: Works }) {
  const [selling, setSelling] = useState(false);
  const w = works;
  const spec = WORKS_SPECS[w.kind];
  const label = worksLabel(w.kind, game.year, game.scenarioId);
  const world = useMemo(() => worldOf(game), [game]);
  const plan = useMemo(() => planWorks(planContext(game, world), w), [game, world, w]);
  const cityName = (id: string) => network.cities.get(id)?.name ?? id;
  const roadName = (id: string) => network.railroads.get(id)?.short ?? id;
  const worksName = (id: number) => game.industries?.find((x) => x.id === id)?.name ?? 'a works since sold';
  const lever = (l: { output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule; hours?: HoursRule; store?: boolean; safety?: SafetyRule; union?: UnionStance; supply?: SupplyRule }) => act({ type: 'worksLevers', id: w.id, ...l });
  const year = w.books.slice(-12);
  const sum = (k: 'tons' | 'revenue' | 'freight' | 'inputs' | 'wages' | 'upkeep' | 'net' | 'interest' | 'contracted' | 'captive' | 'forfeits') => year.reduce((s, b) => s + (b[k] ?? 0), 0);
  const grow = expandCost(game, w, network);
  const growProblem = expandProblem(game, w.id, network);
  const value = worksValue(w);
  const debt = worksDebt(w);
  const sale = salePrice(w);
  const saleProblem = sellProblem(game, w.id);
  const carriers = Object.entries(plan.carriers).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  const carried = carriers.reduce((s, [, v]) => s + v, 0);
  const mine = (id: string) => game.companies[id]?.controller === PLAYER;
  const ownShare = carried ? carriers.filter(([id]) => mine(id)).reduce((s, [, v]) => s + v, 0) / carried : 0;
  const integrable = (spec.inputs ?? []).some((i) => i.own?.length);
  const morale = moraleOf(w);
  return (
    <div className="company-desk works-desk">
      <div className="works-head">
        <WorksGlyph kind={w.kind} size={26} />
        <div>
          <h3>{w.name}</h3>
          <p className="quiet small">{SIZES[w.size]!.label} {label.toLowerCase()} at {cityName(w.city)}{w.expanding ? `, enlarging (${w.expanding} mo)` : ''}{spec.luck ? `, ${w.yield >= 1.3 ? 'a rich' : w.yield >= 0.9 ? 'a fair' : w.yield >= 0.4 ? 'a poor' : 'an exhausted'} ${w.kind === 'oilwells' ? 'pool' : w.kind === 'mine' ? 'lode' : 'seam'}` : ''}</p>
        </div>
      </div>
      {w.building > 0 ? (
        <p className="small">Building: opens in {w.building} month{w.building === 1 ? '' : 's'}. Set its levers now and it starts work on them.</p>
      ) : plan.idle ? <p className={`small${w.strike ? ' down' : ''}`}>{plan.idle}</p> : null}

      <Segmented label="Work" value={w.output} options={OUTPUT_LEVELS} set={(output) => lever({ output })} tip="How hard to run it" />
      {!spec.trade && <Segmented label="Shipping" value={w.shipping} options={SHIPPING_RULES} set={(shipping) => lever({ shipping })} tip="Which railroads carry its goods" />}
      {integrable && <Segmented label="Buys" value={w.supply ?? 'cheapest'} options={SUPPLY_RULES} set={(supply) => lever({ supply })} tip="Where it gets its stuff" />}

      <h4 className="label">The hands<Help topic="industry" /></h4>
      <p className="small">
        The hands are <strong className={morale < 0.4 ? 'down' : morale >= 0.7 ? 'up' : ''}>{moraleWord(morale)}</strong>
        {w.lodge ? ', and they have a lodge' : ''}.
        {(w.accidents ?? 0) > 0 ? ` ${w.accidents} accident${w.accidents === 1 ? '' : 's'} since it opened.` : ''}
      </p>
      <Segmented label="Wages" value={w.wages} options={WAGE_LEVELS} set={(wages) => lever({ wages })} tip="What to pay the hands" />
      <Segmented label="Hours" value={w.hours ?? 'usual'} options={HOURS_RULES} set={(hours) => lever({ hours })} tip="How long a day they work" />
      <Segmented label="Housing" value={w.store ? 'yes' : 'no'} options={STORE_KEYS} set={(v) => lever({ store: v === 'yes' })} tip="How they live and are paid" />
      <Segmented label="Safety" value={w.safety ?? 'ordinary'} options={SAFETY_RULES} set={(safety) => lever({ safety })} tip="What care is taken over their lives" />
      {w.lodge && <Segmented label="The lodge" value={w.union ?? 'tolerate'} options={UNION_STANCES} set={(union) => lever({ union })} tip="Your line on the hands' lodge" />}

      <h4 className="label">This month, as things stand</h4>
      <table className="kv report-sheet">
        <tbody>
          <tr><th scope="row">Price of {spec.product}</th><td className="num">{perTon(plan.price)}{spec.trade ? ' a ton handled' : ' a ton'}</td></tr>
          {!spec.trade && <tr><th scope="row">Made and sold</th><td className="num">{Math.round(plan.tons).toLocaleString('en-US')} tons</td></tr>}
          {plan.interest > 0 && <tr><th scope="row">Coupons on its bonds</th><td className="num">−{formatDollars(plan.interest)}</td></tr>}
          <tr><th scope="row">Clears</th><td className={`num${plan.net < 0 ? ' down' : ''}`}>{formatDollars(plan.net)}</td></tr>
          {plan.drive && <tr><th scope="row">Driven to</th><td>{cityName(plan.drive.to)}, {plan.drive.miles} miles to the railhead</td></tr>}
        </tbody>
      </table>

      {!spec.trade && w.building <= 0 && (plan.markets.length > 0 || plan.suppliers.length > 0 || plan.captive.length > 0 || plan.contracts.length > 0) && (
        <>
          <h4 className="label">Its supply network</h4>
          <ul className="plain works-routes small">
            {plan.contracts.map((c) => <li key={`k${c.id}`}>To the {roadName(c.railroad)}{mine(c.railroad) ? ' (yours)' : ''}, under contract <span className="quiet">{Math.round(c.tons).toLocaleString('en-US')} tons this month{c.short > 0.5 ? `, ${Math.round(c.short).toLocaleString('en-US')} short` : ''}{c.charge > 0 ? `, ${perTon(c.charge)} a ton to reach its line` : ', on its line'}</span></li>)}
            {plan.captive.map((c) => <li key={`c${c.works}${c.label}`}>To {worksName(c.works)} (yours) <span className="quiet">{Math.round(c.tons).toLocaleString('en-US')} tons this month at the going price</span></li>)}
            {plan.markets.map((m) => <li key={m.to}>{cityName(m.to)} <span className="quiet">{pct(m.share)} of the rail trade, {perTon(m.charge)} a ton</span></li>)}
            {plan.byWater > 0 && <li>By boat <span className="quiet">{Math.round(plan.byWater).toLocaleString('en-US')} tons this month</span></li>}
            {plan.suppliers.map((s) => (
              <li key={`${s.label}${s.works ?? s.city}`}>
                {s.label} from {s.works !== undefined ? `${worksName(s.works)} (yours)` : s.city === w.city ? 'the town itself' : cityName(s.city)}{' '}
                <span className="quiet">{s.works !== undefined && s.tons !== undefined ? `${Math.round(s.tons).toLocaleString('en-US')} tons, ` : ''}{s.city === w.city ? 'no freight' : `${perTon(s.charge)} a ton freight`}</span>
              </li>
            ))}
          </ul>
          {carriers.length > 0 && (
            <p className="small">
              It pays the railroads about {formatDollars(carried)} a month: {carriers.slice(0, 4).map(([id, v]) => `${roadName(id)}${mine(id) ? ' (yours)' : ''} ${formatDollarsCompact(v)}`).join(', ')}.{ownShare > 0 ? ` ${pct(ownShare)} of it to your own roads.` : ''}
            </p>
          )}
        </>
      )}

      <ContractsDesk network={network} game={game} act={act} works={w} />
      <BondsDesk game={game} act={act} works={w} />

      {year.length > 0 && (
        <>
          <h4 className="label">The books, last {year.length === 1 ? 'month' : `${year.length} months`}</h4>
          <table className="kv report-sheet works-books">
            <tbody>
              <tr><th scope="row">{spec.trade ? 'Tons handled' : 'Tons sold'}</th><td className="num">{sum('tons').toLocaleString('en-US')}</td></tr>
              <tr><th scope="row">Sales</th><td className="num">{formatDollars(sum('revenue'))}</td></tr>
              {sum('contracted') > 0 && <tr className="sub"><th scope="row">of which to railroads under contract</th><td className="num quiet">{formatDollars(sum('contracted'))}</td></tr>}
              {sum('captive') > 0 && <tr className="sub"><th scope="row">of which to your own works</th><td className="num quiet">{formatDollars(sum('captive'))}</td></tr>}
              {!spec.trade && <tr><th scope="row">Freight</th><td className="num">−{formatDollars(sum('freight'))}</td></tr>}
              {sum('inputs') > 0 && <tr><th scope="row">Stuff and supplies</th><td className="num">−{formatDollars(sum('inputs'))}</td></tr>}
              <tr><th scope="row">Wages</th><td className="num">−{formatDollars(sum('wages'))}</td></tr>
              <tr><th scope="row">Upkeep</th><td className="num">−{formatDollars(sum('upkeep'))}</td></tr>
              {sum('forfeits') > 0 && <tr><th scope="row">Forfeits and accidents</th><td className="num">−{formatDollars(sum('forfeits'))}</td></tr>}
              {sum('interest') > 0 && <tr><th scope="row">Interest on bonds</th><td className="num">−{formatDollars(sum('interest'))}</td></tr>}
              <tr className="total"><th scope="row">Cleared, to you</th><td className={`num${sum('net') < 0 ? ' down' : ''}`}>{formatDollars(sum('net'))}</td></tr>
            </tbody>
          </table>
        </>
      )}

      <div className="works-actions">
        <IconButton icon="shovel" text={grow === null ? 'At its largest' : `Enlarge, ${formatDollarsCompact(grow)}`} disabled={!!growProblem}
          label={grow === null ? 'It is as large as it gets' : `Enlarge it to ${SIZES[w.size + 1]!.label.toLowerCase()}`}
          tip={growProblem ?? `Enlarge it to a ${SIZES[w.size + 1]!.label.toLowerCase()} works, ${(SIZES[w.size + 1]!.scale / SIZES[w.size]!.scale).toFixed(1)} times the output and the hands, for ${formatDollars(grow!)}. The new plant takes ${EXPAND_MONTHS} months; it keeps working meanwhile.`}
          onClick={() => act({ type: 'expandWorks', id: w.id })} />
        {selling ? (
          <span className="works-sell">
            <button type="button" className="secondary" disabled={!!saleProblem} data-tip={saleProblem ?? undefined} onClick={() => { act({ type: 'sellWorks', id: w.id }); setSelling(false); }}>{sale >= 0 ? `Sell for ${formatDollars(sale)}` : `Pay ${formatDollars(-sale)} to be rid of it`}</button>
            <button type="button" className="link small" onClick={() => setSelling(false)}>Keep it</button>
          </span>
        ) : (
          <button type="button" className="link small" data-tip={`A buyer would pay about ${formatDollars(Math.round(value * SALE_DISCOUNT))} for its plant and a few years of what it earns${debt > 0 ? `, less the ${formatDollars(debt)} of bonds the buyer takes over` : ''}. You have put ${formatDollars(w.invested)} into it.`} onClick={() => setSelling(true)}>Sell the works</button>
        )}
      </div>
      <p className="quiet small">It has paid you {formatDollars(w.paid)} since it opened.</p>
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
  const room = useMemo(() => (road && good && w.building <= 0 ? contractRoom(game, w, road) : null), [game, w, road, good]);
  /** What to offer by default: what the road still needs, as far as the works can spare it with a tenth in hand, at the going price. */
  const suggest = (r: typeof room): { tons: number; price: number } => {
    const base = r ? Math.min(r.need >= CONTRACT_MIN_TONS ? r.need : r.spare, r.spare * 0.9) : 0;
    return {
      tons: base >= 1000 ? Math.floor(base / 500) * 500 : Math.max(CONTRACT_MIN_TONS, Math.floor(base / 100) * 100),
      price: r ? Math.round(r.market * 20) / 20 : 1,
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
  if (!good) return null;
  const now = monthIndex(game.year, game.month);
  const live = (w.contracts ?? []).filter((c) => c.until > now);
  const quote = road && w.building <= 0 ? contractQuote(game, w.id, { railroad: road, tons, price, years }) : null;
  const roadName = (id: string) => network.railroads.get(id)?.short ?? id;
  const glutted = [...needs.entries()].filter(([id, n]) => live.some((c) => c.railroad === id) && n.under > n.uses * 1.05 + 50);
  return (
    <>
      <h4 className="label">Contracts with the railroads</h4>
      <p className="quiet small">It can sell the roads {good.label} by contract: so many tons a year, at so much a ton, for a term of years, delivered on the road's line. Contract tons come out of its output first. For each ton it fails to deliver it pays the road what the road must pay over the contract price to buy it in the market, or {Math.round(FORFEIT * 100)}% of the contract price, whichever is more. The road pays for every ton it signed for: what it cannot use it sells to the dealers at {Math.round(SURPLUS_RESALE * 100)}% of the going price, and books the loss. What it uses beyond its contracts it buys in the market.</p>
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
                        <button type="button" className="secondary" disabled={cost > game.cash} onClick={() => { act({ type: 'breakWorksContract', id: w.id, contract: c.id }); setBreaking(null); }}>Pay {formatDollarsCompact(cost)}</button>
                        <button type="button" className="link small" onClick={() => setBreaking(null)}>Keep</button>
                      </span>
                    ) : <button type="button" className="link small" data-tip={`Breaking it costs ${formatDollars(cost)} in damages to the road: a quarter of what is still to be paid under it.`} onClick={() => setBreaking(c.id)}>Break</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {glutted.map(([id, n]) => <p key={id} className="small down">The {roadName(id)} uses about {Math.round(n.uses).toLocaleString('en-US')} tons a year but has {Math.round(n.under).toLocaleString('en-US')} under contract: it sells the rest to the dealers at a loss.</p>)}
      {w.building <= 0 && roads.length > 0 && (
        <>
          <div className="desk-row works-lever">
            <span>Road</span>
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
                <button type="button" className="secondary" disabled={tons <= CONTRACT_MIN_TONS} data-tip={`Five per cent less of what it makes a year: ${Math.round(room.output * 0.05).toLocaleString('en-US')} tons.`} onClick={() => setTons(Math.max(CONTRACT_MIN_TONS, Math.round(tons - room.output * 0.05)))}>−5%</button>
                <button type="button" className="secondary" disabled={tons >= Math.floor(room.spare)} data-tip={`Five per cent more of what it makes a year: ${Math.round(room.output * 0.05).toLocaleString('en-US')} tons.`} onClick={() => setTons(Math.min(Math.floor(room.spare), Math.round(tons + room.output * 0.05)))}>+5%</button>
                {([0.25, 0.5, 0.75, 1] as const).map((x) => {
                  const t = Math.min(Math.floor(room.spare), Math.round(room.output * x));
                  return <button key={x} type="button" className="secondary" disabled={t < CONTRACT_MIN_TONS} data-tip={x === 1 ? `All it can still promise: ${Math.floor(room.spare).toLocaleString('en-US')} tons a year.` : `${Math.round(x * 100)}% of the ${Math.round(room.output).toLocaleString('en-US')} tons it makes a year at full work${t < Math.round(room.output * x) ? ', as far as it has tons unpromised' : ''}.`} onClick={() => setTons(t)}>{x === 1 ? 'All production' : `${Math.round(x * 100)}%`}</button>;
                })}
              </span>
            </div>
          )}
          <div className="desk-row works-lever">
            <span>Price a ton</span>
            <span className="contract-terms">
              <span className="small quiet">{cur()}</span>
              <input type="number" className="contract-num" min={0.05} step={0.05} value={price} onChange={(e) => setPrice(Number(e.target.value))} aria-label="Price a ton" />
              {room && room.market > 0 ? <span className="small quiet">{Math.round((price / room.market) * 100)}% of the going price</span> : null}
            </span>
          </div>
          <div className="desk-row works-lever">
            <span />
            <span className="contract-terms contract-steps">
              <button type="button" className="secondary" disabled={price <= 0.05} data-tip="One per cent cheaper a ton." onClick={() => setPrice(stepPrice(price, -0.01))}>−1%</button>
              <button type="button" className="secondary" data-tip="One per cent dearer a ton." onClick={() => setPrice(stepPrice(price, 0.01))}>+1%</button>
              {room && room.market > 0 ? <button type="button" className="secondary" disabled={Math.abs(price - centsOf(room.market)) < 0.005} data-tip={`The going price on the ${roadName(road)}'s line: ${perTon(room.market)} a ton.`} onClick={() => setPrice(centsOf(room.market))}>Market price</button> : null}
            </span>
          </div>
          <div className="desk-row works-lever">
            <span>Term</span>
            <select value={years} onChange={(e) => setYears(Number(e.target.value))} aria-label="Term">
              {CONTRACT_YEARS.map((x) => <option key={x} value={x}>{x} year{x === 1 ? '' : 's'}</option>)}
            </select>
          </div>
          {room && (
            <p className="quiet small">
              The {roadName(road)} uses about {Math.round(room.need).toLocaleString('en-US')} tons a year not already under contract. {w.name} can spare {Math.floor(room.spare).toLocaleString('en-US')} tons a year at full work. The going price on its line is {perTon(room.market)}.
            </p>
          )}
          {typeof quote === 'string' ? <p className="small down">{quote}</p> : quote ? (
            <p className="small">
              {quote.tons.toLocaleString('en-US')} tons a year at {perTon(quote.price)} a ton for {years} year{years === 1 ? '' : 's'}, {Math.round((quote.price / quote.market) * 100)}% of the going price: about {formatDollars(quote.tons * quote.price)} a year, {formatDollars(quote.tons * quote.price * years)} in all.
              {quote.shortfall > 0.5 ? <span className="down"> On its present levers it makes {Math.round(quote.shortfall).toLocaleString('en-US')} tons a year too few for this and what it has promised already: run it harder, or pay for the tons it misses.</span> : null}
              {quote.surplus > 0.5 ? <span className="down"> The {roadName(road)} uses only {Math.round(quote.need).toLocaleString('en-US')} of these tons: the other {Math.round(quote.surplus).toLocaleString('en-US')} it must sell to the dealers, losing about {formatDollars(quote.surplusLoss)} a year.</span> : null}
              {quote.notoriety > 0 ? <span className="down"> Selling your own road so dear is self-dealing: about {quote.notoriety} notoriety, and its shareholders will hold it against your board.</span> : null}
            </p>
          ) : null}
          <div className="works-actions">
            <button type="button" className="secondary" disabled={typeof quote !== 'object' || !quote} onClick={() => act({ type: 'worksContract', id: w.id, railroad: road, tons, price, years })}>Sign the contract</button>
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
      <h4 className="label">Bonds</h4>
      <p className="quiet small">Sell bonds on the works through a banking house, as a railroad does. The money comes to you; the coupons come out of the works every month, and the principal falls due at the end of the term. A buyer of the works takes its bonds over.</p>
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
            <p className="small">A house would take them at {(offer.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%{offer.security === 'plant' ? ', a first mortgage on the plant' : ', on its earnings'}: {formatDollars(offer.proceeds)} to you after its commission, and {formatDollars((sum * offer.rate) / 12)} a month in coupons.</p>
          ) : null}
          <div className="works-actions">
            <button type="button" className="secondary" disabled={typeof offer !== 'object' || !offer} onClick={() => act({ type: 'worksBonds', id: w.id, amount: sum, years })}>Sell the bonds</button>
          </div>
        </>
      )}
    </>
  );
}
