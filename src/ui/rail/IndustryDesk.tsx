import { useMemo, useState } from 'react';
import type { Network } from '../../sim/rail/network';
import { railroadsAt } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { worldOf } from '../../sim/rail/railGame';
import {
  estimateYear, expandCost, expandProblem, EXPAND_MONTHS, foundingCost, foundProblem, kindsOnMap, OUTPUT_LEVELS, planContext, planWorks, SALE_DISCOUNT, SHIPPING_RULES, siteProblemFor, SIZES, WAGE_LEVELS,
  WORKS_SPECS, worksLabel, worksValue, type OutputLevel, type ShippingRule, type WageLevel, type Works, type WorksKind,
} from '../../sim/rail/industry';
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
    return world.scenario.cities
      .filter((c) => !siteProblemFor(game, world.network, kind, c.id))
      .map((c) => ({ id: c.id, ...estimateYear(game, world, kind, c.id) }))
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
            <span className="option-cost">{formatDollarsCompact(foundingCost(game, k))}</span>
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
              <thead><tr><th>Town</th><th className="num" data-tip="Railroads with track into the town">Roads</th><th className="num" data-tip="What a small works would clear in a year, at full time and the going wage">A year</th><th className="num" data-tip="A year's earnings against what it costs to found">Return</th></tr></thead>
              <tbody>
                {shown.map((s) => (
                  <tr key={s.id} className={s.id === city ? 'picked' : undefined} onClick={() => setCity(s.id)}>
                    <td><button type="button" className="link" onClick={() => setCity(s.id)}>{cityName(s.id)}</button></td>
                    <td className="num">{roads(s.id) || <span className="quiet" data-tip="No railroad reaches it yet">none</span>}</td>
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
                  {picked && <p className="small">A small one would clear about <strong className={picked.net < 0 ? 'down' : ''}>{formatDollars(Math.round(picked.net / 1000) * 1000)}</strong> a year, {pct(picked.railShare)} of it shipped by rail.</p>}
                  <div className="found-row">
                    <input aria-label="Name of the works" value={name} maxLength={48} placeholder={`${cityName(city)} ${worksLabel(kind, game.year, game.scenarioId)}`} onChange={(e) => setName(e.target.value)} />
                    <button className="secondary" disabled={!!pickedProblem} data-tip={pickedProblem ?? undefined} onClick={() => { act({ type: 'foundWorks', kind, city, ...(name.trim() ? { name } : {}) }); setName(''); onFounded(); }}>
                      Found it, {formatDollars(foundingCost(game, kind))}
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

/** One of your works: its state, its levers, its books, and where its goods go. */
export function IndustryWorksDesk({ network, game, act, works }: { network: Network; game: RailGameState; act: (a: RailAction) => void; works: Works }) {
  const [selling, setSelling] = useState(false);
  const w = works;
  const spec = WORKS_SPECS[w.kind];
  const label = worksLabel(w.kind, game.year, game.scenarioId);
  const world = useMemo(() => worldOf(game), [game]);
  const plan = useMemo(() => planWorks(planContext(game, world), w), [game, world, w]);
  const cityName = (id: string) => network.cities.get(id)?.name ?? id;
  const roadName = (id: string) => network.railroads.get(id)?.short ?? id;
  const lever = (l: { output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule }) => act({ type: 'worksLevers', id: w.id, ...l });
  const year = w.books.slice(-12);
  const sum = (k: 'tons' | 'revenue' | 'freight' | 'inputs' | 'wages' | 'upkeep' | 'net') => year.reduce((s, b) => s + b[k], 0);
  const grow = expandCost(game, w);
  const growProblem = expandProblem(game, w.id);
  const value = worksValue(w);
  const carriers = Object.entries(plan.carriers).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  const carried = carriers.reduce((s, [, v]) => s + v, 0);
  const mine = (id: string) => game.companies[id]?.controller === PLAYER;
  const ownShare = carried ? carriers.filter(([id]) => mine(id)).reduce((s, [, v]) => s + v, 0) / carried : 0;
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
      <Segmented label="Wages" value={w.wages} options={WAGE_LEVELS} set={(wages) => lever({ wages })} tip="What to pay the hands" />
      {!spec.trade && <Segmented label="Shipping" value={w.shipping} options={SHIPPING_RULES} set={(shipping) => lever({ shipping })} tip="Which railroads carry its goods" />}

      <h4 className="label">This month, as things stand</h4>
      <table className="kv report-sheet">
        <tbody>
          <tr><th scope="row">Price of {spec.product}</th><td className="num">{perTon(plan.price)}{spec.trade ? ' a ton handled' : ' a ton'}</td></tr>
          {!spec.trade && <tr><th scope="row">Made and sold</th><td className="num">{Math.round(plan.tons).toLocaleString('en-US')} tons</td></tr>}
          <tr><th scope="row">Clears</th><td className={`num${plan.net < 0 ? ' down' : ''}`}>{formatDollars(plan.net)}</td></tr>
          {plan.drive && <tr><th scope="row">Driven to</th><td>{cityName(plan.drive.to)}, {plan.drive.miles} miles to the railhead</td></tr>}
        </tbody>
      </table>

      {!spec.trade && w.building <= 0 && (plan.markets.length > 0 || plan.suppliers.length > 0) && (
        <>
          <h4 className="label">Where it goes, and what the roads charge</h4>
          <ul className="plain works-routes small">
            {plan.markets.map((m) => <li key={m.to}>{cityName(m.to)} <span className="quiet">{pct(m.share)} of the rail trade, {perTon(m.charge)} a ton</span></li>)}
            {plan.byWater > 0 && <li>By boat <span className="quiet">{Math.round(plan.byWater).toLocaleString('en-US')} tons this month</span></li>}
            {plan.suppliers.map((s) => <li key={s.label}>{s.label} from {s.city === w.city ? 'the town itself' : cityName(s.city)} <span className="quiet">{s.city === w.city ? 'no freight' : `${perTon(s.charge)} a ton`}</span></li>)}
          </ul>
          {carriers.length > 0 && (
            <p className="small">
              It pays the railroads about {formatDollars(carried)} a month: {carriers.slice(0, 4).map(([id, v]) => `${roadName(id)}${mine(id) ? ' (yours)' : ''} ${formatDollarsCompact(v)}`).join(', ')}.{ownShare > 0 ? ` ${pct(ownShare)} of it to your own roads.` : ''}
            </p>
          )}
        </>
      )}

      {year.length > 0 && (
        <>
          <h4 className="label">The books, last {year.length === 1 ? 'month' : `${year.length} months`}</h4>
          <table className="kv report-sheet works-books">
            <tbody>
              <tr><th scope="row">{spec.trade ? 'Tons handled' : 'Tons sold'}</th><td className="num">{sum('tons').toLocaleString('en-US')}</td></tr>
              <tr><th scope="row">Sales</th><td className="num">{formatDollars(sum('revenue'))}</td></tr>
              {!spec.trade && <tr><th scope="row">Freight</th><td className="num">−{formatDollars(sum('freight'))}</td></tr>}
              {sum('inputs') > 0 && <tr><th scope="row">Stuff and supplies</th><td className="num">−{formatDollars(sum('inputs'))}</td></tr>}
              <tr><th scope="row">Wages</th><td className="num">−{formatDollars(sum('wages'))}</td></tr>
              <tr><th scope="row">Upkeep</th><td className="num">−{formatDollars(sum('upkeep'))}</td></tr>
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
            <button type="button" className="secondary" onClick={() => { act({ type: 'sellWorks', id: w.id }); setSelling(false); }}>Sell for {formatDollars(Math.round(value * SALE_DISCOUNT))}</button>
            <button type="button" className="link small" onClick={() => setSelling(false)}>Keep it</button>
          </span>
        ) : (
          <button type="button" className="link small" data-tip={`A buyer would pay about ${formatDollars(Math.round(value * SALE_DISCOUNT))}: its plant, and a few years of what it earns. You have put ${formatDollars(w.invested)} into it.`} onClick={() => setSelling(true)}>Sell the works</button>
        )}
      </div>
      <p className="quiet small">It has paid you {formatDollars(w.paid)} since it opened.</p>
    </div>
  );
}
