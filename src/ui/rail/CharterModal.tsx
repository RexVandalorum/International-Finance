import { trackPrice } from '../../sim/rail/railPrice';
import { isLondonStop } from '../../sim/rail/underground';
import { coin } from '../../sim/rail/money';
import { useCallback, useMemo, useState } from 'react';
import { inNation } from '../../sim/rail/era';
import { electricFounding } from '../../sim/rail/electricRoads';
import { RESERVE_CHOICES, reservedShares } from '../../sim/rail/treasuryStock';
import { createPortal } from 'react-dom';
import { bondSizes, CHARTER_COST, DEFAULT_SPEC, MIN_FOUNDING_CAPITAL, MIN_OWNERSHIP, specProblem, stopLevel, surveyRoute, type BuildSpec } from '../../sim/rail/building';
import { generalProblem, isGeneral } from '../../sim/rail/boom';
import { chartersNeeded } from '../../sim/rail/charters';
import { CHARTER_CREDIT_MAX, CHARTER_CREDIT_MIN, charterBondLimit, charterCredit, ownBuilder } from '../../sim/rail/charterCredit';
import { CONGRESS, LEGISLATURES } from '../../sim/rail/politics';
import {
  bankOffers, foundingProblem, PAR, railStep, routeProblem as routeProblemOf, subscriptionProceeds, worldOf, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { pickCity } from './ConstructionMenu';
import type { ContractorQuote } from './ContractTerms';
import { shellActive } from '../../sim/rail/shell';
import { formatDollars, formatPct } from '../format';
import { bankClosedReason, ContractForm } from './FinanceDesk';
import { Help } from './Icons';
import { bullets } from './ActionTiles';
import { RailMap } from './RailMap';
import { CharterSheet } from './CharterSheet';
import { bestRoute, ROUTE_CHOICES, useAutoRoute, useRouteEstimates, type RouteTrial } from './RouteTiles';
import type { StopLevel } from '../../sim/rail/towns';

/** Shares the company may be chartered with; at par each is its value. */
const SHARE_COUNTS = [10_000, 15_000, 20_000, 25_000, 30_000, 40_000, 50_000, 75_000, 100_000, 150_000, 200_000]
  .filter((n) => n * PAR >= MIN_FOUNDING_CAPITAL);
/** Your part of the stock, in percent: 5% to 100% in steps of 5. */
const OWN_STEP = 5;
const OWN_MIN = Math.round(MIN_OWNERSHIP * 100);
/** Your shares when you take pct% of total. */
const ownShares = (total: number, pct: number) => Math.max(1, Math.round((total * pct) / 100));

/**
 * Charter a railroad of your own in one sitting: its name and home state,
 * your subscription and the public's, bonds if a house will take them, and
 * the first line.
 */
export function CharterModal({ game, act, onClose, onFounded }: { game: RailGameState; act: (a: RailAction) => void; onClose: () => void; onFounded: (id: string) => void }) {
  const [name, setName] = useState('');
  // Only the states on the scenario's map charter roads: start at the magnate's own, else Ohio, else the first.
  const [home, setHome] = useState(() => {
    const states = Object.keys(LEGISLATURES).filter((st) => st !== CONGRESS);
    const own = game.personal ? worldOf(game).network.cities.get(game.personal.home)?.state : undefined;
    return [own, 'Ohio'].find((st) => st && states.includes(st)) ?? states[0] ?? '';
  });
  const [total, setTotal] = useState(10_000);
  // As much of it as you can pay for, to begin with.
  const [pct, setPct] = useState(() => {
    for (let p = 100; p > OWN_MIN; p -= OWN_STEP) if (ownShares(10_000, p) * PAR <= game.cash) return p;
    return OWN_MIN;
  });
  const [reserve, setReserve] = useState(0);
  const [bondPick, setBondSize] = useState(0);
  const [bank, setBank] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [via, setVia] = useState<string[]>([]);
  const [spec, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  const [buildNow, setBuildNow] = useState(true);
  const [kind, setKind] = useState<'steam' | 'electric' | 'wide'>('steam');
  const papers = useMemo(() => (kind === 'steam' ? {} : { electric: true, ...(kind === 'wide' ? { wide: true } : {}) }), [kind]);

  const mine = ownShares(total, pct);
  const capital = mine * PAR;
  const publicShares = total - mine;
  const value = total * PAR;
  const raised = subscriptionProceeds(game, publicShares);
  const id = `own-${game.nextId}`;
  const problem = foundingProblem(game, name, capital, publicShares);

  // Found the company on paper, to price its bonds and survey its first line as the real thing would be.
  const base = useMemo(
    () => railStep(game, { type: 'found', name: name.trim() || 'A New Railroad', capital, home, publicShares, ...papers }),
    [game, name, capital, home, publicShares, papers],
  );
  const founded = base !== game;
  const network = worldOf(base).network;
  const controllers = useMemo(() => Object.fromEntries(Object.entries(base.companies).map(([k, c]) => [k, c.controller])), [base.companies]);
  /** A click on the map: the start, then the end; each city after carries the line on through the old end. Clicking the end again takes it off. */
  const choose = (city: string) => {
    const next = pickCity({ tab: 'track', road: id, from, to, via, city: '' }, city);
    setFrom(next.from);
    setTo(next.to);
    setVia(next.via ?? []);
  };
  const clearRoute = () => { setFrom(''); setTo(''); setVia([]); };
  const stops = [from, ...via, to].filter(Boolean);
  const cityName = (c: string) => network.cities.get(c)?.name ?? c;
  const rr = network.railroads.get(id);
  const routeProblem = founded && rr && from && to ? routeProblemOf(base, id, stops) ?? specProblem(spec, game.year) ?? generalProblem(base, id, spec) : null;
  const legPrice = (towns: string[]) => trackPrice(game, 'line', towns);
  const route = founded && from && to && !routeProblem ? surveyRoute(network, stops, spec, game.year, legPrice) : null;
  const s = route?.total ?? null;
  const needed = s ? [...new Set(stops.slice(1).flatMap((b, k) => chartersNeeded(base, id, stops[k]!, b)))] : [];
  const routeOk = !!s;
  // Each contractor's bid for the same line, for the boxes to compare.
  const quote: ContractorQuote | undefined = s ? (k) => {
    const r = surveyRoute(network, stops, { ...spec, contractor: k, ...(k === 'shell' ? { markup: spec.markup ?? '5' } : {}) }, game.year, legPrice);
    return r ? { cost: r.total.cost, months: r.total.months } : null;
  } : undefined;
  const withRoute = useMemo(
    () => (routeOk ? railStep(base, stops.length > 2 ? { type: 'charterRoute', railroad: id, stops, spec } : { type: 'charter', railroad: id, from, to, spec }) : base),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [base, routeOk, id, stops.join(), spec],
  );
  // The houses lend a new road on your name and its first line; with your own construction company, without limit.
  const credit = charterCredit(game);
  const bondLimit = founded ? charterBondLimit(withRoute, id) ?? 0 : 0;
  const ownBuild = founded && ownBuilder(withRoute, id);
  const sizes = bondSizes(bondLimit);
  const bondSize = sizes.includes(bondPick) ? bondPick : 0;
  const offers = founded && bondSize > 0 ? bankOffers(withRoute, id, bondSize) : [];
  const offer = offers.find((o) => o.bank.id === bank)?.offer ?? null;
  // The same line by each of the three routes, priced and run for a year to compare on the route tiles.
  const trials = !s ? null : Object.fromEntries(ROUTE_CHOICES.flatMap((l) => {
    const bid = { ...spec, stops: l };
    const r = surveyRoute(network, stops, bid, game.year, legPrice);
    if (!r) return [];
    const a: RailAction = stops.length > 2 ? { type: 'charterRoute', railroad: id, stops, spec: bid } : { type: 'charter', railroad: id, from, to, spec: bid };
    const trial: RouteTrial = { cost: r.total.cost + CHARTER_COST * needed.length, key: JSON.stringify(a), make: () => railStep(base, a) };
    return [[l, trial]];
  })) as Partial<Record<StopLevel, RouteTrial>>;
  const bondInterest = offer ? bondSize * offer.rate : 0;
  const routes = useRouteEstimates(trials, id, base);
  const best = bestRoute(routes, bondInterest);
  const setStops = useCallback((l: StopLevel) => setSpec((sp) => ({ ...sp, stops: l })), []);
  const pickRoute = useAutoRoute(best, s ? stops.join('>') : '', stopLevel(spec), setStops);
  const bondCash = offer ? bondSize * (1 - offer.commission) : 0;
  const treasury = capital + raised + bondCash - CHARTER_COST * needed.length;

  const found = () => {
    act({
      type: 'found', name, capital, home, publicShares, ...papers,
      ...(reserve > 0 ? { reserve } : {}),
      ...(offer ? { bonds: { amount: bondSize, bank } } : {}),
      ...(s ? { route: { from, to, spec, ...(via.length ? { via } : {}), ...(buildNow ? {} : { hold: true }) } } : {}),
    });
    onFounded(id);
    onClose();
  };

  // On the body, so the drawer's resize handle and the menu bar cannot show through or over it.
  return createPortal(
    <div className="modal-back" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal charter-modal" role="dialog" aria-modal="true" aria-labelledby="charter-title">
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="charter-title">Charter a New Railroad<Help topic="charter" /></h2>

        <fieldset className="charter-part">
          <legend>The company</legend>
          <label className="desk-row"><span>Name</span>
            <input value={name} maxLength={48} placeholder={inNation(game.scenarioId, 'Lake Erie and Western Railroad', 'Severn and Dee Junction Railway', 'Elbe and Oder Railroad', kind !== 'steam' ? 'Kyoto and Osaka Electric Railway' : 'Musashi and Kai Railway')} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="desk-row"><span>Chartered in</span>
            <select value={home} onChange={(e) => setHome(e.target.value)}>
              {Object.keys(LEGISLATURES).filter((st) => st !== CONGRESS).map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </label>
          {!electricFounding(game, false) && (
            <label className="desk-row" data-tip={bullets('An electric road carries more people and less freight, and may be laid beside the state\'s lines', 'The wide gauge meets the other wide electric roads, and changes cars with everyone else', 'Its wires are paid for from the treasury as the track opens')}><span>Papers</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
                <option value="steam">A steam railroad</option>
                <option value="electric">An electric road, common gauge</option>
                {!electricFounding(game, true) && <option value="wide">An electric road, wide gauge</option>}
              </select>
            </label>
          )}
        </fieldset>

        <fieldset className="charter-part">
          <legend>Stock subscriptions</legend>
          <label className="desk-row" data-tip={`Shares go at par, ${coin(PAR)}, so the company starts out worth ${coin(PAR)} a share. The bond houses lend a new road ${credit.multiple} times its share capital on your name.`}><span>Shares</span>
            <select value={total} onChange={(e) => setTotal(Number(e.target.value))}>
              {SHARE_COUNTS.map((n) => <option key={n} value={n}>{n.toLocaleString('en-US')}, worth {formatDollars(n * PAR)}</option>)}
            </select>
          </label>
          <label className="desk-row own-row" data-tip={`You pay par for your part, and the public takes the rest. The brokers keep 5% of the public's money${game.notoriety > 0 ? ', and a promoter with your name gets less again' : ''}. Under half, a rival who buys up the public's shares could take the road at its annual meeting.`}><span>You own</span>
            <input type="range" min={OWN_MIN} max={100} step={OWN_STEP} value={pct} aria-label="Your part of the stock" onChange={(e) => setPct(Number(e.target.value))} />
            <strong className={pct < 50 ? 'down' : undefined}>{pct}%</strong>
          </label>
          <table className="sheet charter-stock">
            <tbody>
              <tr><td>You</td><td className="num">{mine.toLocaleString('en-US')} shares</td><td className={`num${capital > game.cash ? ' down' : ''}`}>{formatDollars(capital)}</td></tr>
              <tr><td>The public</td><td className="num">{publicShares.toLocaleString('en-US')} shares</td><td className="num" data-tip="What reaches the treasury after the brokers' commission.">{formatDollars(raised)}</td></tr>
            </tbody>
          </table>
          <label className="desk-row" data-tip="Shares authorized but not sold. They sit in the company's treasury with no vote and no dividend, and cost nothing now. Sell them from the finance tab when the road needs money, at the market price of the day."><span>Held back</span>
            <select value={reserve} onChange={(e) => setReserve(Number(e.target.value))}>
              {RESERVE_CHOICES.map((r) => <option key={r} value={r}>{r === 0 ? 'None, as every share is subscribed' : `${reservedShares(mine + publicShares, r).toLocaleString('en-US')} shares, ${formatPct(r, 0)} of the stock`}</option>)}
            </select>
          </label>
        </fieldset>

        <fieldset className="charter-part">
          <legend>Bonds</legend>
          <label className="desk-row" data-tip={bullets(...(ownBuild
            ? ['Your own construction company builds the line and takes the bonds, so you may sell as many as you like.', 'Bonds beyond the share capital cost more interest.']
            : [`On your name the houses lend ${credit.multiple}× the share capital, ${formatDollars(credit.multiple * value)} here.`, `Every road can borrow ${CHARTER_CREDIT_MIN}×. Roads of yours that pay, standing and a banker's friendship raise it up to ${CHARTER_CREDIT_MAX}×, and notoriety lowers it.`, `Construction bonds on the first line come on top, up to ${CHARTER_CREDIT_MAX}× in all${from && to ? `, ${formatDollars(bondLimit)} here` : ''}.`, 'Bonds beyond the share capital cost more interest.']))}><span>Issue</span>
            <select value={bondSize} onChange={(e) => { setBondSize(Number(e.target.value)); setBank(''); }}>
              <option value={0}>No bonds</option>
              {sizes.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
            </select>
          </label>
          {bondSize > 0 && (
            <ul className="plain bank-choices">
              {offers.map(({ bank: b, offer: o }) => (
                <li key={b.id}>
                  <label className={`check small${o ? '' : ' quiet'}`}>
                    <input type="radio" name="charter-bank" disabled={!o} checked={bank === b.id} onChange={() => setBank(b.id)} />
                    <span><strong>{b.name}</strong>{o ? `, ${formatPct(o.rate, 1)} for ${o.term} years, ${formatPct(o.commission, 1)} commission${o.security === 'construction' ? ', construction bonds' : ''}` : `, ${bankClosedReason(b.id, game.year, game.month)}`}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {bondSize > 0 && !offers.some((o) => o.offer) && <p className="small quiet">No house is lending on new roads this month.</p>}
        </fieldset>

        <fieldset className="charter-part">
          <legend data-tip="Optional. You can also lay the first line later from the Construction drawer. Scroll to zoom and drag to move about.">The first line</legend>
          <p className="small">{!from ? 'Click the city where the line begins.' : !to ? <>From <strong>{cityName(from)}</strong>. Now click the city where it ends.</> : <>From <strong>{cityName(from)}</strong>{via.map((v) => <span key={v}> by <strong>{cityName(v)}</strong></span>)} to <strong>{cityName(to)}</strong>. Click another city to carry the line on, or the last one to take it off.</>}
            {from && <> <button className="link small" onClick={clearRoute}>Clear</button></>}</p>
          <div className="charter-map">
            <RailMap fill network={network} selection={null} route={null} controllers={controllers} resources={false} year={game.year} pick={{ road: id, from, to, via }}
              onSelect={(sel) => { if (sel?.kind === 'city') choose(sel.id); }} />
          </div>
          {from && to && (
            <>
              <ContractForm london={stops.some(isLondonStop)} spec={spec.contractor === 'shell' && !shellActive(game) ? DEFAULT_SPEC : spec} setSpec={setSpec} year={game.year} game={withRoute} railroad={id} total={s?.cost ?? 0} quote={quote}
                routes={routes} best={best} pickRoute={pickRoute} bondInterest={bondInterest} />
              {routeProblem && <p className="small down">{routeProblem}</p>}
              {s && route && (
                <CharterSheet legs={route.legs} stops={stops} cityName={cityName} charters={needed} charterFee={CHARTER_COST * needed.length}
                  game={withRoute} railroad={id} bondInterest={bondInterest} direct={stopLevel(spec) === 'direct'} known={routes?.[stopLevel(spec)]} />
              )}
              {s && (
                <label className="check small">
                  <input type="checkbox" checked={buildNow} onChange={(e) => setBuildNow(e.target.checked)} />
                  <span>Begin construction right away{needed.length ? ' once the charter passes' : ''}. Leave this unticked to hold the line as a charter on paper. You can let the contracts later from the Construction drawer.</span>
                </label>
              )}
            </>
          )}
        </fieldset>

        <div className="charter-sum">
          <div><span>Your money</span><strong>{formatDollars(capital)}</strong></div>
          <div><span>The public's</span><strong>{formatDollars(raised)}</strong></div>
          <div><span>Bonds</span><strong>{formatDollars(bondCash)}</strong></div>
          {needed.length > 0 && <div><span>Charter fees</span><strong>−{formatDollars(CHARTER_COST * needed.length)}</strong></div>}
          <div className="total"><span>Treasury to start</span><strong>{formatDollars(treasury)}</strong></div>
          {s && <p className="small quiet">{isGeneral(spec) ? 'The contractor takes new shares for the line, and no cash.' : treasury >= s.cost ? 'Enough to pay for the line as it is built.' : `${formatDollars(s.cost - treasury)} short of the line's cost, so earnings, more bonds or floating debt must cover the rest.`}</p>}
        </div>

        {problem && name && <p className="small down">{problem}</p>}
        <div className="modal-actions">
          <button className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!!problem} data-tip={problem ?? undefined} onClick={found}>Found the {name.trim() ? name.trim() : 'company'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
