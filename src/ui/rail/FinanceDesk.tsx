import { creditOf, creditWorth } from '../../sim/rail/credit';
import { isLondonStop } from '../../sim/rail/underground';
import { coverOf, coverWanted, usualCoupon } from '../../sim/rail/creditRule';
import { roadBondRoom } from '../../sim/rail/charterCredit';
import { darkArtCash } from '../../sim/rail/darkArts';
import { terminalProblem, withTerminal } from '../../sim/rail/terminals';
import { TerminalPicker } from './TerminalDesk';
import { trackPrice } from '../../sim/rail/railPrice';
import { LEGISLATURES } from '../../sim/rail/politics';
import {
  bestBankRate, DIRECTOR_COMMISSION_STEP, DIRECTOR_DEFAULT_TERM, DIRECTOR_MAX_COMMISSION, DIRECTOR_MAX_RATE, DIRECTOR_MIN, DIRECTOR_RATE_STEP, DIRECTOR_STEPS, DIRECTOR_TERMS,
  directorLoanProblem, directorLoansOwed, directorRate, disaffection, FAIR_COMMISSION, FAIR_RATE_MARGIN, selfDealing, selfDealingCost, termWord,
} from '../../sim/rail/directorLoans';
import { privateLoanProblem, privateOffers } from '../../sim/rail/lenders';
import { coin } from '../../sim/rail/money';
import { isBritain, inNation, nationOf, isGermany, isJapan } from '../../sim/rail/era';
import type { StopLevel } from '../../sim/rail/towns';
import { bestRoute, ROUTE_CHOICES, RouteTiles, useAutoRoute, useRouteEstimates, type RouteEstimates, type RouteTrial } from './RouteTiles';
import { CharterSheet } from './CharterSheet';
import { BondTiles, dueWord, Terms } from './BondTiles';
import { bullets } from './ActionTiles';
import { IdleActs } from './InterestPanel';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { useCallback, useMemo, useState } from 'react';
import {
  bondSizes, CHARTER_COST, CHARTER_MONTHS, CONTRACTOR_CREDIT, contractorById,
  DEFAULT_SPEC, GENERAL, MAX_STOCK_ISSUE, payMix, termsFactor, QUALITY, specProblem, steelYear, steelPremium, stopLevel, STOCK_ISSUE_DISCOUNT,
  survey, surveyProblem, surveySpur, spurProblem, type BuildQuality, type BuildSpec, type Project, type Survey,
} from '../../sim/rail/building';
import { generalProblem } from '../../sim/rail/boom';
import { ContractorPicker, GeneralPay, mixProblem, PayMixPicker, rawMix, type ContractorQuote } from './ContractTerms';
import { CrossingPicker } from './Crossings';
import { BRIDGE_TYPES, crossingCost, crossingMonths, type BridgeType } from '../../sim/rail/bridges';
import type { Network } from '../../sim/rail/network';
import { DARK_ARTS, darkArtProblem } from '../../sim/rail/darkArts';
import { effectiveMood, moodWord } from '../../sim/rail/politics';
import { shellActive } from '../../sim/rail/shell';
import {
  bankOffers, bondRoom, buildingLeft, railStep, receivershipLimit, type RailAction, type RailGameState,
  routeProblem, trailing,
} from '../../sim/rail/railGame';
import { charteredStates, chartersNeeded, charterSupport, MOVE_LABEL, moveCost, OFFICE_TITLE, officialProblem, officialsOf, supportWord, type OfficialMove } from '../../sim/rail/charters';
import { formatDollars, formatPct } from '../format';
import { BUY_IN_PREMIUM, buyInCost, buyInProblem, MAX_BUY_IN, RESALE_DISCOUNT, resaleProblem, resaleProceeds, treasuryShares } from '../../sim/rail/treasuryStock';
import { WarnLine } from './WarnLine';

export { MARKUP_RISK } from './ContractTerms';

export function bankClosedReason(id: string, year: number, month: number, why?: string): string {
  if (id === 'kuhn' && (year < 1867 || (year === 1867 && month < 2))) return 'Not yet in business. Opens in New York in 1867.';
  if (id === 'cooke' && (year > 1873 || (year === 1873 && month > 8))) return 'Failed in the panic of 1873.';
  return why ?? 'Will not take this issue on the road\'s present earnings.';
}

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

/** Selling a road's bonds through one of the banking houses. */
export function BondSale({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const company = game.companies[railroad];
  // Only the issues the charter still allows: a small road is not quoted a large one.
  const sizes = company ? bondSizes(roadBondRoom(game, railroad)) : [];
  const [bondPick, setBondSize] = useState(1_000_000);
  const bondSize = sizes.includes(bondPick) ? bondPick : sizes.filter((n) => n <= bondPick).at(-1) ?? sizes[0] ?? 0;
  const offers = bankOffers(game, railroad, bondSize);
  const anyOffer = offers.some((o) => o.offer);
  // On maps where credit follows earnings, the cover each house wants moves with the times, and new bonds weigh on the old.
  const credit = creditOf(game, railroad);
  const refusal = (strict: number): string | undefined => {
    if (!credit || bondSize <= 0) return undefined;
    const left = coverOf(credit, bondSize * usualCoupon(credit.level));
    const wants = coverWanted(credit) * strict;
    return left < wants ? `Will not take this issue. It would leave the interest covered ${left.toFixed(1)} times, and this house wants ${wants.toFixed(1)}.` : undefined;
  };
  // Last year's earnings before interest, to say how well they would cover the new interest too.
  const t = company ? trailing(company.results) : undefined;
  const coverWith = (extra: number) => {
    if (!t) return '–';
    const due = t.interest + extra;
    return due > 0 ? `${((t.net + t.interest) / due).toFixed(1)}×` : '–';
  };
  return (
    <div className="finance">
      <h3 data-tip={bullets('Lower rates cost less each year, but watch the commission and the term', 'Click a house for its full terms', 'A sinking fund retires part of the debt every month', 'At maturity the house refunds the bonds if it still likes the road, else the treasury pays')}>Sell Bonds<Help topic="bonds" /></h3>
      <label className="desk-row">
        <span>Bond issue</span>
        <select value={bondSize} onChange={(e) => setBondSize(Number(e.target.value))}>
          {sizes.length === 0 && <option value={0}>None, the charter's limit is reached</option>}
          {sizes.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
        </select>
      </label>
      <BondTiles label="Banking houses' offers" tiles={[...offers].sort((a, b) => Number(!a.offer) - Number(!b.offer) || (a.offer?.rate ?? 0) - (b.offer?.rate ?? 0)).map(({ bank, offer }) => {
        const due = offer ? { year: game.year + offer.term, month: game.month } : undefined;
        return {
          id: bank.id,
          name: bank.name,
          rate: offer?.rate ?? 0,
          due,
          off: offer ? null : bankClosedReason(bank.id, game.year, game.month, refusal(bank.cover)),
          tip: offer ? `${bank.city}. You get ${formatDollars(bondSize * (1 - offer.commission))}` : undefined,
          more: (
            <>
              <p className="small quiet">{bank.blurb}</p>
              {offer && <Terms rows={[
                ['House', `${bank.name}, ${bank.city}`],
                ['You receive', <strong key="r">{formatDollars(bondSize * (1 - offer.commission))}</strong>],
                ['Commission', `${formatPct(offer.commission, 1)}, ${formatDollars(bondSize * offer.commission)}`],
                ['Interest a year', formatDollars(bondSize * offer.rate)],
                ['Treasury after', `${formatDollars(company!.treasury)} → ${formatDollars(company!.treasury + bondSize * (1 - offer.commission))}`],
                ['Interest cover', <span key="c" data-tip="Last 12 months’ earnings before interest, against the interest now and with these bonds. Under 1.5× is thin">{coverWith(0)} → {coverWith(bondSize * offer.rate)}</span>],
                credit && company!.bonds > 0 && ['Old bonds worth', <span key="w" data-tip="What the road’s earnings say its bonds out now are worth on the Street, for 100 of face, before and after this issue">{Math.round(creditWorth(game, railroad)! * 100)} → {Math.round(creditWorth(game, railroad, { interest: bondSize * offer.rate, debt: bondSize })! * 100)}</span>],
                ['Term', `${offer.term} years, due ${dueWord(due)}`],
                ['Sinking fund', offer.sinking > 0 ? `${formatPct(offer.sinking, 1)} retired each year` : 'None'],
                ['Security', offer.security === 'construction' ? 'Construction bonds, on the line building' : 'The road\'s earnings'],
                ['At maturity', 'Refunded at the day\'s rate if the house still likes the road, else paid from the treasury'],
              ]} />}
              {offer && <button type="button" className="secondary" onClick={() => act({ type: 'issueBonds', railroad, amount: bondSize, bank: bank.id })}>
                Sell {formatDollars(bondSize)} at {formatPct(offer.rate, 1)}
              </button>}
            </>
          ),
        };
      })} />
      {!anyOffer && <PrivateLenders game={game} railroad={railroad} amount={bondSize} act={act} />}
      <DirectorLoan game={game} railroad={railroad} act={act} />
      {!anyOffer && <p className="quiet small">
        {bondSize > roadBondRoom(game, railroad) ? `Its charter allows bonds up to twice its share capital, ${formatDollars(bondRoom(game.companies[railroad]!))} more. Sell new stock to raise the limit.` : 'No house will take bonds of that size. Bankers lend on earnings that cover the interest, or on a line under construction.'}
      </p>}
    </div>
  );
}

/** Selling shares to the public: new ones, or those the road holds in its treasury. */
export function StockIssue({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const held = treasuryShares(c);
  const [source, setSource] = useState<'treasury' | 'new'>(held > 0 ? 'treasury' : 'new');
  const from = held > 0 ? source : 'new';
  const [newPart, setNewPart] = useState(0.1);
  const [heldPart, setHeldPart] = useState(1);
  const n = from === 'new' ? Math.floor(c.shares * newPart) : Math.max(1, Math.floor(held * heldPart));
  const cash = from === 'new' ? Math.round(n * c.price * STOCK_ISSUE_DISCOUNT) : resaleProceeds(c, n);
  const problem = from === 'new'
    ? (c.price < 10 ? 'The shares are too low to sell more.' : n <= 0 ? 'Choose how many shares to sell.' : null)
    : resaleProblem(game, railroad, n);
  const step = from === 'new' ? 0.05 : 0.1;
  const part = from === 'new' ? newPart : heldPart;
  const setPart = from === 'new' ? setNewPart : setHeldPart;
  const max = from === 'new' ? MAX_STOCK_ISSUE : 1;
  // Your share of the voting stock now and after the sale: new shares and treasury shares sold both add to the count.
  const mine = game.holdings[railroad] ?? 0;
  const voting = Math.max(1, c.shares - held);
  const stakeNow = mine / voting;
  const stakeAfter = mine / (voting + n);
  return (
    <div className="finance">
      <h3>Issue Shares<Help topic={from === 'new' ? 'capital' : 'treasuryStock'} /></h3>
      <label className="desk-row">
        <span>Shares</span>
        <select value={from} onChange={(e) => setSource(e.target.value as 'treasury' | 'new')}>
          <option value="new">New shares, issued now</option>
          {held > 0 && <option value="treasury">From the treasury, {held.toLocaleString('en-US')} held</option>}
        </select>
      </label>
      <div className="share-slider">
        <input type="range" min={step} max={max} step={step} value={part} aria-label={from === 'new' ? 'Share of the stock to issue' : 'Share of the treasury stock to sell'}
          aria-valuetext={formatPct(part, 0)} onChange={(e) => setPart(Number(e.target.value))} />
        <div className="share-stops quiet small" aria-hidden="true"><span>{formatPct(step, 0)}</span><span>{formatPct(max, 0)}</span></div>
      </div>
      <dl className="share-sum small">
        <div><dt>{from === 'new' ? 'New shares' : 'Sold'}</dt><dd><strong>{n.toLocaleString('en-US')}</strong> <span className="quiet">{formatPct(part, 0)} of {from === 'new' ? 'the stock' : 'the treasury\'s'}</span></dd></div>
        <div><dt>{from === 'new' ? 'Outstanding after' : 'Left in the treasury'}</dt><dd>{(from === 'new' ? c.shares + n : held - n).toLocaleString('en-US')}</dd></div>
        {mine > 0 && <div data-tip="Your shares against all the shares that vote, before and after. Shares held in the road's own treasury do not vote"><dt>Your stake</dt><dd className={stakeAfter < 0.5 && stakeNow >= 0.5 ? 'down' : ''}>{formatPct(stakeNow, 1)} → {formatPct(stakeAfter, 1)}</dd></div>}
        <div><dt>Raises</dt><dd><strong>{formatDollars(cash)}</strong> <span className="quiet">at about {coin(cash / Math.max(1, n), 2)} a share</span></dd></div>
      </dl>
      <button className="secondary" disabled={!!problem} data-tip={problem ?? `${from === 'new'
          ? `New shares go at a ${formatPct(1 - STOCK_ISSUE_DISCOUNT, 0)} discount to the market and dilute every holder, you included.`
          : `Treasury shares are sold quietly through the brokers at ${formatPct(1 - RESALE_DISCOUNT, 0)} under the market. They come back into the count with their votes and dividends.`} Either way the extra supply weighs on the price, and the money goes into the road's treasury.`}
        onClick={() => act(from === 'new' ? { type: 'issueStock', railroad, shares: n } : { type: 'resellTreasury', railroad, shares: n })}>
        {problem ?? `Sell ${n.toLocaleString('en-US')} shares for about ${formatDollars(cash)}`}
      </button>
    </div>
  );
}

const BUY_IN_SHARES = [0.02, 0.05, MAX_BUY_IN];

/** Buying the road's own shares back into its treasury, and selling them again. */
export function BuyIn({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const held = treasuryShares(c);
  const [part, setPart] = useState(0.05);
  const n = Math.floor(c.shares * part);
  const problem = buyInProblem(game, railroad, n);
  return (
    <div className="finance">
      <h3>Buy In Shares<Help topic="treasuryStock" /></h3>
      <p className="small">
        {held > 0 ? <>The treasury holds <strong>{held.toLocaleString('en-US')}</strong> of the road's own shares, worth about {formatDollars(held * c.price)}. </> : 'The road holds none of its own shares. '}
        {c.shares.toLocaleString('en-US')} are outstanding.
      </p>
      <label className="desk-row">
        <span>Buy in</span>
        <select value={part} onChange={(e) => setPart(Number(e.target.value))}>
          {BUY_IN_SHARES.map((f) => <option key={f} value={f}>{Math.floor(c.shares * f).toLocaleString('en-US')} shares, {formatPct(f, 0)}</option>)}
        </select>
      </label>
      <button className="secondary" disabled={!!problem} data-tip={problem ?? `The road bids ${formatPct(BUY_IN_PREMIUM - 1, 0)} over the market, out of its cash in hand. Shares in the treasury have no vote and draw no dividend, so the shares left count for more at the meeting and in the dividend. Sell them again from the Issue Shares desk.`} onClick={() => act({ type: 'buyIn', railroad, shares: n })}>
        Buy them from the public for about {formatDollars(buyInCost(c, n))}
      </button>
      <WarnLine>{problem}</WarnLine>
    </div>
  );
}

/** Surveying, chartering and building new track. The two ends are picked on the map. */
export function BuildDesk({ network, game, railroad, act, from, to, via = [], clear, spur = false, setSpur }: Props & { from: string; to: string; via?: string[]; clear: () => void; spur?: boolean; setSpur?: (on: boolean) => void }) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const [picked, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  // No new entrance where the road is in the great city already.
  const spec = withTerminal(network, railroad, spur ? [to] : [from, ...via, to].filter(Boolean), picked);
  const projects = game.projects.filter((p) => p.railroad === railroad);
  // A spur is booked from the station nearer its junction, which the survey finds.
  const branch = spur && to ? surveySpur(network, rr, to, spec, game.year, trackPrice(game, 'line', [to])) : null;
  const stops = spur ? (branch ? [branch.from, to] : [to].filter(Boolean)) : [from, ...via, to].filter(Boolean);
  const problem = (spur ? (to ? spurProblem(network, rr, game.projects, to, game.year) : null)
    : (from || to ? (stops.length < 2 ? surveyProblem(network, rr, game.projects, from, to, game.year) : routeProblem(game, railroad, stops)) : null))
    ?? specProblem(spec, game.year)
    ?? generalProblem(game, railroad, spec)
    ?? terminalProblem(game, network, railroad, stops, spec)
    ?? (payMix(spec).stock > 0 && c.shares === 0 ? 'The company has no shares to pay in.' : null)
    ?? mixProblem(spec);
  const ready = spur ? !!to : !!(from && to);
  // Each leg surveyed on its own; the contract is the sum of them, built at once.
  const legs = !ready || problem ? [] : spur ? [branch] : stops.slice(1).map((b, k) => survey(network, stops[k]!, b, spec, game.year, trackPrice(game, 'line', [stops[k]!, b])));
  const s = legs.length && legs.every(Boolean) ? {
    ...legs[0]!,
    miles: legs.reduce((t, l) => t + l!.miles, 0),
    cost: legs.reduce((t, l) => t + l!.cost, 0),
    months: Math.max(...legs.map((l) => l!.months)),
    hilly: legs.some((l) => l!.hilly),
    bridges: [...new Set(legs.flatMap((l) => l!.bridges))],
    crossings: legs.flatMap((l) => l!.crossings ?? []),
  } : null;
  // A great city's entrance on the way, to buy or rent.
  const great = legs.find((l) => l?.terminal)?.terminal;
  // The great rivers on the way, each once, for the choice of how to cross them.
  const rivers = s ? [...new Map(s.crossings.map((x) => [x.river, { river: x.river, early: x.early }])).values()] : [];
  const crossingQuoteFor = (river: string, t: BridgeType) => ({
    cost: Math.round((crossingCost(river, t, game.year) * (spec.double ? 1.3 : 1) * termsFactor(spec)) / 1000) * 1000,
    months: crossingMonths(river, t, game.year, spec.contractor),
  });
  // Each contractor's bid for the same line, for the boxes to compare.
  const quote: ContractorQuote | undefined = s ? (id) => {
    const bid = { ...spec, contractor: id, ...(id === 'shell' ? { markup: spec.markup ?? '5' } : {}) };
    const each = spur ? [surveySpur(network, rr, to, bid, game.year, trackPrice(game, 'line', [to]))] : stops.slice(1).map((b, k) => survey(network, stops[k]!, b, bid, game.year, trackPrice(game, 'line', [stops[k]!, b])));
    return each.every(Boolean) ? { cost: each.reduce((t, l) => t + l!.cost, 0), months: Math.max(...each.map((l) => l!.months)) } : null;
  } : undefined;
  const served = new Set(rr.segments.flatMap((seg) => [seg.from, seg.to]));
  const sent = { ...spec, crossings: Object.fromEntries((s?.crossings ?? []).map((x) => [x.river, x.type])) };
  const action: RailAction | null = !s ? null : spur ? { type: 'charterSpur', railroad, to, spec: sent } : stops.length > 2 ? { type: 'charterRoute', railroad, stops, spec: sent } : { type: 'charter', railroad, from, to, spec: sent };
  // The game with the line applied for, to run its first year on.
  const actionKey = action ? JSON.stringify(action) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const withLine = useMemo(() => (action ? railStep(game, action) : game), [game, actionKey]);
  const needed = ready && stops.length > 1 ? [...new Set(stops.slice(1).flatMap((b, k) => chartersNeeded(game, railroad, stops[k]!, b)))] : [];
  // The same line by each of the three routes, priced and run for a year to compare on the route tiles.
  const trials = !s ? null : Object.fromEntries(ROUTE_CHOICES.flatMap((l) => {
    const bid = { ...spec, stops: l };
    const each = spur ? [surveySpur(network, rr, to, bid, game.year, trackPrice(game, 'line', [to]))] : stops.slice(1).map((b, k) => survey(network, stops[k]!, b, bid, game.year, trackPrice(game, 'line', [stops[k]!, b])));
    if (!each.every(Boolean)) return [];
    const spec2 = { ...sent, stops: l };
    const a: RailAction = spur ? { type: 'charterSpur', railroad, to, spec: spec2 } : stops.length > 2 ? { type: 'charterRoute', railroad, stops, spec: spec2 } : { type: 'charter', railroad, from, to, spec: spec2 };
    const trial: RouteTrial = { cost: each.reduce((t, x) => t + x!.cost, 0) + CHARTER_COST * needed.length, key: JSON.stringify(a), make: () => railStep(game, a) };
    return [[l, trial]];
  })) as Partial<Record<StopLevel, RouteTrial>>;
  const routes = useRouteEstimates(trials, railroad, game, served.size > 0 ? game : undefined);
  const best = bestRoute(routes);
  const lineKey = s ? (spur ? `spur:${to}` : stops.join('>')) : '';
  const setStops = useCallback((l: StopLevel) => setSpec((sp) => ({ ...sp, stops: l })), []);
  const pickRoute = useAutoRoute(best, lineKey, stopLevel(spec), setStops);
  const chartered = [...charteredStates(game, railroad)].sort();
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  const left = buildingLeft(game, railroad);
  const credit = receivershipLimit(c) * CONTRACTOR_CREDIT;

  const mania = isBritain(game.scenarioId);
  const houseName = (st: string) => (nationOf(game.scenarioId) !== 'us' ? (LEGISLATURES[st]?.name ?? st).replace(/^The /, '') : `${st} legislature`);
  const charterNote = [
    isGermany(game.scenarioId) ? `It has concessions from ${chartered.length ? chartered.join(', ') : 'no government yet'}. A line inside those states starts at once, and one that crosses a new border waits ${CHARTER_MONTHS} months for that government.` : mania ? `Every new line needs its own Act. Its bill goes before the committees for the country it runs in and waits ${CHARTER_MONTHS} months for them.` : isJapan(game.scenarioId) ? `Licensed in ${chartered.length ? chartered.join(', ') : 'no prefecture yet'}. A line inside those prefectures starts at once, and one that crosses into a new one waits ${CHARTER_MONTHS} months for its governor.` : `Chartered in ${chartered.length ? chartered.join(', ') : 'no state yet'}. A line inside those states starts at once, and one that crosses into a new state waits ${CHARTER_MONTHS} months for that legislature.`,
    needed.length ? `The ${needed.map((st) => `${houseName(st)} ${mania ? 'are' : 'is'} ${moodWord(effectiveMood(game, st))}`).join(' and the ')}. Rivals may fight it. A weak case is held for hearings and passed with costly conditions, and only a bought opposition kills one.` : '',
    served.size > 0 ? 'A new line must start from a city the railroad reaches, or branch from its track as a spur.' : 'A new company can start anywhere.',
  ].filter(Boolean).join(' ');
  const needsLine = `${inNation(game.scenarioId, 'Needs a charter', 'Needs an Act', 'Needs a concession', 'Needs a license')} from ${needed.map((st) => `${houseName(st)} ${moodWord(effectiveMood(game, st)).toLowerCase()}`).join(', ')}, taking ${CHARTER_MONTHS} months.`;
  return (
    <div className="build">
      {projects.length > 0 && (
        <ul className="plain projects">
          {projects.map((p) => (
            <li key={p.id}>
              <div className="project-head">
                <span>{name(p.from)} to {name(p.to)}<span className="quiet">, {p.miles} miles</span></span>
                <IconButton icon="halt" className="halt-btn" text={p.stage === 'charter' ? 'Withdraw' : 'Halt work'} label={p.stage === 'charter' ? 'Withdraw the charter' : 'Halt work'} tip={p.stage === 'charter' ? 'Withdraw the charter bill' : 'Halt work. Track already laid stays, and the rest is not built'} onClick={() => act({ type: 'halt', project: p.id })} />
              </div>
              <ProjectNote p={p} />
              {p.stage === 'charter' ? (
                <>
                  <p className="quiet small">
                    Before the {nationOf(game.scenarioId) !== 'us' ? (p.states ?? []).map(houseName).join(' and the ') : `${(p.states ?? []).join(' and ')} legislature${(p.states?.length ?? 0) > 1 ? 's' : ''}`}{p.delayed ? ', held over for hearings' : ''}. The vote comes in {p.monthsLeft} month{p.monthsLeft === 1 ? '' : 's'}.
                    {p.contested ? ' A rival\'s lobbyists are working against it.' : ''}
                    {p.bribed === 'pass' ? ' The votes have been bought.' : ''}
                  </p>
                  <p className="small">The charter is <strong>{supportWord(charterSupport(game, p))}</strong>.</p>
                  <ul className="plain officials">
                    {(p.states ?? []).flatMap((st) => officialsOf(st, game)).map((o) => (
                      <li key={o.id}>
                        <div><strong>{o.name}</strong> <span className="quiet small">{OFFICE_TITLE[o.office]}, {o.state} · {o.temper}</span></div>
                        {(p.worked ?? []).includes(o.id) ? <span className="quiet small">Seen to.</span> : (
                          <div className="moves">
                            {(['lobby', 'cajole', 'bribe'] as OfficialMove[]).map((m) => (
                              <button key={m} className="link small" disabled={!!officialProblem(game, p.id, o.id, m)} onClick={() => act({ type: 'workOfficial', project: p.id, official: o.id, move: m })}
                                data-tip={officialProblem(game, p.id, o.id, m) ?? (m === 'cajole' ? 'Promise a depot in his district. It is free, but adds 3% to the line' : m === 'bribe' ? 'Big effect on the venal, but a principled man will expose you' : 'Make the case in person')}>
                                {MOVE_LABEL[m]}{moveCost(game, o, m) ? ` ${formatDollars(moveCost(game, o, m))}` : ''}
                              </button>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  {!p.bribed && (
                    <IconButton icon="bribe" className="danger" disabled={!!darkArtProblem(game, { type: 'bribe', project: p.id })} label="Buy the votes" text={`Buy the votes ${formatDollars(darkArtCash(game, 'bribePass'))}`}
                      tip={darkArtProblem(game, { type: 'bribe', project: p.id }) ?? `Pay ${formatDollars(darkArtCash(game, 'bribePass'))} to pass the charter, for notoriety +${DARK_ARTS.bribePass.notoriety}`}
                      onClick={() => act({ type: 'bribe', project: p.id })} />
                  )}
                </>
              ) : (
                <>
                  <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((p.spent / p.cost) * 100)}>
                    <span style={{ width: `${(p.spent / p.cost) * 100}%` }} />
                  </div>
                  <p className={`small ${p.stalled ? 'down' : 'quiet'}`}>
                    {p.stalled ? 'Work stopped, as the contractors want paying. ' : ''}
                    {Math.round((p.spent / p.cost) * p.miles)} of {p.miles} miles laid, {formatDollars(p.spent)} of {formatDollars(p.cost)}.
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <p className="small">
          Still {formatDollars(left)} to pay.{projects.some((p) => payMix(p.spec).cash > 0) ? ` Contractors paid in cash will carry you to about ${formatDollars(credit)} of floating debt and then stop.` : ' The contractors are taking paper, so they ask no credit.'}
        </p>
      )}
      <IdleActs network={network} game={game} railroad={railroad} act={act} />
      {setSpur && served.size > 0 && (
        <div className="option-tiles track-kind" role="radiogroup" aria-label="Kind of line">
          <button type="button" role="radio" aria-checked={!spur} className={`option-tile${!spur ? ' active' : ''}`} onClick={() => setSpur(false)} data-tip="A new line from a station the road reaches">
            <Icon name="shovel" size={20} /><span className="option-name">New line</span><span className="option-cost">from a station</span>
          </button>
          <button type="button" role="radio" aria-checked={spur} className={`option-tile${spur ? ' active' : ''}`} onClick={() => setSpur(true)} data-tip="A spur leaving the road's own track between stations, where it passes nearest the town">
            <Icon name="double" size={20} /><span className="option-name">Spur</span><span className="option-cost">from the track</span>
          </button>
        </div>
      )}
      <div className="map-pick" aria-live="polite">
        <p className="small">
          {spur ? (!to ? <>Click the town or city the spur is to reach. It leaves the road's track where the line passes nearest.</>
            : branch ? <>A spur to <strong>{name(to)}</strong>, leaving the {name(branch.junction.on[0])} and {name(branch.junction.on[1])} line {Math.min(...branch.junction.along)} miles out of {name(branch.from)}.</>
            : <>A spur to <strong>{name(to)}</strong>.</>)
          : !from ? <>Click a city on the map to start the line{served.size > 0 ? ', one the road already reaches' : ''}.</>
            : !to ? <>From <strong>{name(from)}</strong>. Now click the city at the other end.</>
            : <>From <strong>{name(from)}</strong>{via.map((v) => <span key={v}> by <strong>{name(v)}</strong></span>)} to <strong>{name(to)}</strong>. Click another city to carry the line on, or the last one to take it off.</>}
        </p>
        {(from || to) && <button className="link small" onClick={clear}>Clear</button>}
      </div>
      <ContractForm london={stops.some(isLondonStop)} spec={spec.contractor === 'shell' && !shellActive(game) ? DEFAULT_SPEC : spec} setSpec={setSpec} year={game.year} game={game} railroad={railroad} total={s?.cost ?? 0} quote={quote}
        routes={routes} best={best} pickRoute={pickRoute} />
      {s && <CrossingPicker rivers={rivers} year={game.year} chosen={spec.crossings ?? {}} setChosen={(crossings) => setSpec({ ...spec, crossings })} quote={crossingQuoteFor} />}
      {great && <TerminalPicker network={network} game={game} railroad={railroad} city={great.city} own={great.cost} share={spec.terminal === 'share'} setShare={(on) => setSpec({ ...spec, terminal: on ? 'share' : undefined })} />}
      <WarnLine>{ready ? problem : null}</WarnLine>
      {s && (
        <CharterSheet legs={legs as Survey[]} stops={stops} cityName={name} charters={needed} charterFee={CHARTER_COST * needed.length}
          game={withLine} base={served.size > 0 ? game : undefined} railroad={railroad} bondInterest={0} direct={stopLevel(spec) === 'direct'}
          known={routes?.[stopLevel(spec)]}
          funding={served.size > 0 ? { treasury: c.treasury, cash: payMix(spec).cash, earned: trailing(c.results).net / 12 } : undefined} />
      )}
      <button className="secondary" disabled={!s} data-tip={s ? charterNote : spur ? 'Pick the town the spur is to reach first' : 'Pick the two ends of the line first'} onClick={() => { if (action) act(action); clear(); }}>
        {needed.length ? `Apply for a charter in ${needed.join(' and ')} (${formatDollars(CHARTER_COST * needed.length)})` : 'Start building'}
      </button>
      {needed.length > 0 && <p className="quiet small" data-tip={charterNote}>{needsLine}</p>}
    </div>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;


/** How a project is being built, in a few words. */
export function specSummary(spec: BuildSpec | undefined): string {
  const s = spec ?? DEFAULT_SPEC;
  const parts = [s.contractor === 'shell' ? `your company at a ${s.markup} markup` : contractorById(s.contractor).name, QUALITY[s.quality].label.toLowerCase()];
  if (s.double) parts.push('double track');
  parts.push(s.rail === 'steel' ? 'steel rails' : 'iron rails');
  const level = stopLevel(s);
  if (level !== 'direct') parts.push(level === 'every' ? 'stopping at every hamlet' : level === 'country' ? 'with country stops' : level === 'main' ? 'stopping at the main villages' : 'stopping at the villages');
  for (const [river, type] of Object.entries(s.crossings ?? {})) parts.push(`the ${river} by ${BRIDGE_TYPES[type].label.toLowerCase()}`);
  const m = payMix(s);
  if (m.cash < 1) parts.push(`paid ${[m.cash && `${pct(m.cash)} cash`, m.bonds && `${pct(m.bonds)} bonds`, m.stock && `${pct(m.stock)} stock`].filter(Boolean).join(', ')}`);
  return parts.join(', ');
}

const QUALITY_ICON: Record<BuildQuality, IconName> = { cheap: 'trackCheap', standard: 'trackStandard', 'first-class': 'trackFirst' };
const QUALITY_SHORT: Record<BuildQuality, string> = { cheap: 'Cheap', standard: 'Standard', 'first-class': 'First class' };
/** A cost against the usual, for a tooltip. */
const costWord = (f: number) => (f === 1 ? 'the usual cost' : f > 1 ? `${pct(f - 1)} over the usual cost` : `${pct(1 - f)} under the usual cost`);

/** A choice drawn as a row of small tiles: an icon, its name and its cost against the usual, beside it. */
export function OptionTiles<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: { id: T; icon: IconName; label: string; cost: string; tip: string; disabled?: boolean; current?: boolean }[] }) {
  return (
    <div className="span option-group">
      <span className="label">{label}</span>
      <div className="option-tiles" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} aria-disabled={o.disabled || undefined} data-tip={o.tip}
            className={`option-tile${value === o.id ? ' active' : ''}${o.current ? ' current' : ''}`} onClick={() => !o.disabled && set(o.id)}>
            <Icon name={o.icon} size={20} />
            <span className="option-name">{o.label}</span>
            <span className="option-cost">{o.cost}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Contractor, payment and standard for a new line. */
export function ContractForm({ spec, setSpec, year, game, railroad, total, quote, routes = null, best = null, pickRoute, bondInterest = 0, london = false }: {
  spec: BuildSpec; setSpec: (s: BuildSpec) => void; year: number; game: RailGameState; railroad: string; total: number; quote?: ContractorQuote;
  /** Each route's cost and first year, for the route tiles. */
  routes?: RouteEstimates | null;
  best?: StopLevel | null;
  pickRoute?: (l: StopLevel) => void;
  bondInterest?: number;
  /** Under London: always double, with no villages to go round by. */
  london?: boolean;
}) {
  const set = <K extends keyof BuildSpec>(key: K, v: BuildSpec[K]) => setSpec({ ...spec, [key]: v });
  const steel = year >= steelYear();
  const qualities = Object.keys(QUALITY) as BuildQuality[];
  return (
    <fieldset className="contract">
      <legend>The contract</legend>
      <div className="span contract-who">
        <ContractorPicker game={game} wholeLine terms={spec} quote={quote} setTerms={(t) => setSpec({ ...spec, contractor: t.contractor, markup: t.markup })} />
      </div>
      {spec.contractor === GENERAL ? <GeneralPay game={game} railroad={railroad} total={total} />
        : <PayMixPicker mix={rawMix(spec)} setMix={(mix) => setSpec({ ...spec, payment: 'cash', mix })} total={total} game={game} railroad={railroad} />}
      <div className="span build-opts">
        <span className="label" style={{ gridColumn: '1 / 4' }}>Track</span>
        <span className="label" style={{ gridColumn: '5 / 7' }}>Rails</span>
        <div role="radiogroup" aria-label="Track" className="build-opts-group">
          {qualities.map((q) => (
            <TrackTile key={q} on={spec.quality === q} icon={QUALITY_ICON[q]} label={QUALITY_SHORT[q]} pick={() => set('quality', q)}
              tip={`${QUALITY[q].label}, ${costWord(QUALITY[q].cost)}. ${QUALITY[q].text}`} />
          ))}
        </div>
        <span aria-hidden="true" />
        <div role="radiogroup" aria-label="Rails" className="build-opts-group">
          <TrackTile on={spec.rail === 'iron'} icon="iron" label="Iron" pick={() => set('rail', 'iron')} tip="Iron rails at the usual cost, the usual rail, worn out in ten years or so under heavy traffic." />
          <TrackTile on={spec.rail === 'steel'} icon="steel" label="Steel" disabled={!steel} pick={() => set('rail', 'steel')}
            tip={steel ? `Bessemer steel, ${pct(steelPremium(year))} over the usual cost. It outlasts iron three times over and cuts track upkeep.` : `Bessemer steel rails are not made until ${steelYear()}.`} />
        </div>
      </div>
      {!london && <>
      <div className="checks span">
        <label data-tip="A second track costs more and is slower to lay, but trains no longer wait on sidings"><input type="checkbox" checked={spec.double} onChange={(e) => set('double', e.target.checked)} /> Double track</label>
      </div>
      <RouteTiles level={stopLevel(spec)} pick={pickRoute ?? ((l) => set('stops', l))} estimates={routes} best={best} bondInterest={bondInterest} mania={isBritain(game.scenarioId)} />
      </>}
    </fieldset>
  );
}

/** One tile of the track and rail choices: an icon and a name, with the cost in its tooltip. */
function TrackTile({ on, icon, label, tip, pick, disabled }: { on: boolean; icon: IconName; label: string; tip: string; pick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={on} aria-disabled={disabled || undefined} data-tip={tip}
      className={`option-tile bare${on ? ' active' : ''}`} onClick={() => !disabled && pick()}>
      <Icon name={icon} size={20} />
      <span className="option-name">{label}</span>
    </button>
  );
}

function ProjectNote({ p }: { p: Project }) {
  return (
    <p className="quiet small">
      {specSummary(p.spec)}.{p.padded ? <span className="down"> Extras billed so far come to {formatDollars(p.padded)}.</span> : null}
    </p>
  );
}

/** When no house will lend: a baron who deals in money, or the Street. */
function PrivateLenders({ game, railroad, amount, act }: { game: RailGameState; railroad: string; amount: number; act: (a: RailAction) => void }) {
  const offers = privateOffers(game, railroad, amount);
  if (!offers.length) return null;
  return (
    <>
      <h4 className="label">Elsewhere</h4>
      <BondTiles label="Private lenders" tiles={offers.map((o) => {
        // A lender who will not go to the full sum still offers what he will.
        const n = Math.min(amount, o.max);
        const why = privateLoanProblem(game, railroad, o.lender, n, amount);
        const due = { year: game.year + o.term, month: game.month };
        return {
          id: o.lender,
          name: o.name,
          rate: o.rate,
          due,
          off: why,
          tip: `You get ${formatDollars(n * (1 - o.commission))}`,
          more: (
            <>
              <p className="small quiet">{o.blurb}</p>
              <Terms rows={[
                n < amount && ['Will lend', `${formatDollars(n)}, no more`],
                ['You receive', <strong key="r">{formatDollars(n * (1 - o.commission))}</strong>],
                ['Kept back', `${formatPct(o.commission, 0)}, ${formatDollars(n * o.commission)}`],
                ['Interest a year', formatDollars(n * o.rate)],
                ['Term', `${o.term} years, due ${dueWord(due)}`],
                ['Sinking fund', 'None, all due in one sum'],
              ]} />
              {!why && <button type="button" className="secondary" onClick={() => act({ type: 'borrowPrivately', railroad, lender: o.lender, amount: n, asked: amount })}>
                Borrow {formatDollars(n)} at {formatPct(o.rate, 1)}
              </button>}
            </>
          ),
        };
      })} />
    </>
  );
}

/** − and + either side of a percentage you may also type, kept between 0 and the most allowed. */
function PctStepper({ value, set, step, max, label, warn }: { value: number; set: (v: number) => void; step: number; max: number; label: string; warn?: boolean }) {
  const clamp = (v: number) => Math.max(0, Math.min(max, Math.round(v * 10000) / 10000));
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? `${Math.round(value * 10000) / 100}`;
  const by = formatPct(step, 2).replace(/0+%$/, '%').replace(/\.%$/, '%');
  return (
    <span className={`loan-amount loan-pct${warn ? ' warn' : ''}`}>
      <button type="button" aria-label={`${label} down ${by}`} data-tip={`Down ${by}`} disabled={value <= 0} onClick={() => set(clamp(value - step))}>−</button>
      <input type="text" inputMode="decimal" aria-label={label} value={shown}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value.replace(/[^0-9.]/g, ''));
          if (Number.isFinite(n)) set(clamp(n / 100));
        }}
        onBlur={() => setText(null)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault();
          setText(null);
          set(clamp(value + (e.key === 'ArrowUp' ? step : -step)));
        }}
        onFocus={(e) => e.target.select()} />
      <span className="loan-unit" aria-hidden="true">%</span>
      <button type="button" aria-label={`${label} up ${by}`} data-tip={`Up ${by}`} disabled={value >= max} onClick={() => set(clamp(value + step))}>+</button>
    </span>
  );
}

/** Lending the road money out of your own pocket, on terms you set. */
function DirectorLoan({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const c = game.companies[railroad]!;
  const [amount, setAmount] = useState(100_000);
  const [stepAt, setStepAt] = useState(1);
  const bank = bestBankRate(game, railroad, amount);
  const [rate, setRate] = useState(() => bank ?? directorRate(c));
  const [commission, setCommission] = useState(0);
  const [months, setMonths] = useState(DIRECTOR_DEFAULT_TERM);
  const step = DIRECTOR_STEPS[stepAt]!;
  const set = (n: number) => setAmount(Math.max(0, Math.round(n)));
  const terms = { amount, rate, commission, months };
  const why = directorLoanProblem(game, railroad, terms);
  const dealing = selfDealing(game, railroad, terms);
  const cost = selfDealingCost(game, railroad, terms);
  const rateHigh = bank !== null && rate > bank + FAIR_RATE_MARGIN + 1e-9;
  const feeHigh = commission > FAIR_COMMISSION + 1e-9;
  const owed = directorLoansOwed(game, railroad);
  const sore = disaffection(c);
  const by = formatDollars(step);
  const net = Math.round(amount * (1 - commission));
  return (
    <div className="director-loan">
      <h4 className="label" data-tip={`Put your own money into the road on terms you set. It owes you as it owes its bondholders. ${bank !== null
        ? `The banks would lend this at ${formatPct(bank, 2)}. Charge more than ${formatPct(bank + FAIR_RATE_MARGIN, 2)}, or keep back more than ${formatPct(FAIR_COMMISSION, 0)}, and the papers and the shareholders will call it self-dealing.`
        : `No bank will lend this, so any rate is fair game. Keep back more than ${formatPct(FAIR_COMMISSION, 0)} and the papers and the shareholders will call it self-dealing.`}`}>Lend It Yourself</h4>
      <p className="quiet small">{bank !== null ? <>Fair is up to {formatPct(bank + FAIR_RATE_MARGIN, 2)}, with {formatPct(FAIR_COMMISSION, 0)} kept back.</> : <>No bank will lend this. Fair is up to {formatPct(FAIR_COMMISSION, 0)} kept back.</>}</p>
      <div className="loan-grid">
        <span className="quiet small">Amount</span>
        <div className="loan-entry" role="group" aria-label="Sum to lend">
          <span className="loan-amount">
            <button type="button" aria-label={`Take away ${by}`} data-tip={`Take away ${by}`} disabled={amount <= DIRECTOR_MIN} onClick={() => set(Math.max(DIRECTOR_MIN, amount - step))}>−</button>
            <input type="text" inputMode="numeric" aria-label="Sum to lend" data-tip={`Type any sum, or the up and down keys to step by ${by}`}
              value={`${coin(amount)}`}
              onChange={(e) => set(Number(e.target.value.replace(/[^0-9]/g, '')) || 0)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
                e.preventDefault();
                set(e.key === 'ArrowUp' ? amount + step : Math.max(DIRECTOR_MIN, amount - step));
              }}
              onFocus={(e) => e.target.select()} />
            <button type="button" aria-label={`Add ${by}`} data-tip={`Add ${by}`} onClick={() => set(amount + step)}>+</button>
          </span>
          <span className="loan-step" role="group" aria-label="Step">
            <span className="quiet small">Step</span>
            <output aria-live="polite">{by}</output>
            <span className="loan-step-arrows">
              <button type="button" aria-label="Larger step" data-tip="Step by a larger sum" disabled={stepAt === DIRECTOR_STEPS.length - 1} onClick={() => setStepAt(stepAt + 1)}>▲</button>
              <button type="button" aria-label="Smaller step" data-tip="Step by a smaller sum" disabled={stepAt === 0} onClick={() => setStepAt(stepAt - 1)}>▼</button>
            </span>
          </span>
        </div>
        <span className="quiet small">Rate</span>
        <div className="loan-entry">
          <PctStepper label="Rate a year" value={rate} set={setRate} step={DIRECTOR_RATE_STEP} max={DIRECTOR_MAX_RATE} warn={rateHigh} />
          <span className="quiet small">a year, 0 to {formatPct(DIRECTOR_MAX_RATE, 0)}</span>
          {bank !== null && <button type="button" className="link small" onClick={() => setRate(bank)}>Match the banks</button>}
        </div>
        <span className="quiet small">Commission</span>
        <div className="loan-entry">
          <PctStepper label="Commission" value={commission} set={setCommission} step={DIRECTOR_COMMISSION_STEP} max={DIRECTOR_MAX_COMMISSION} warn={feeHigh} />
          <span className="quiet small">kept back, 0 to {formatPct(DIRECTOR_MAX_COMMISSION, 0)}</span>
        </div>
        <label className="quiet small" htmlFor={`loan-term-${railroad}`}>Term</label>
        <div className="loan-entry">
          <select id={`loan-term-${railroad}`} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {DIRECTOR_TERMS.map((m) => <option key={m} value={m}>{termWord(m)}</option>)}
          </select>
          <button type="button" className="secondary" disabled={!!why} data-tip={why ?? `Lend the road ${formatDollars(amount)} at ${formatPct(rate, 2)} for ${termWord(months)}`}
            onClick={() => !why && act({ type: 'lendToRoad', railroad, ...terms })}>Lend</button>
        </div>
      </div>
      <div className="small bank-terms">
        {why ?? `You put up ${formatDollars(net)}${commission > 0 ? `, keeping ${formatDollars(amount - net)} back as commission` : ''}. The road owes ${formatDollars(amount)} and pays you ${formatDollars(amount * rate)} a year until it falls due in ${termWord(months)}. You have ${formatDollars(game.cash)} in hand.`}
        {owed > 0 ? ` It owes you ${formatDollars(owed)} already.` : ''}
      </div>
      {dealing.reasons.length > 0 && (
        <p className="small down">This is self-dealing, with {dealing.reasons.join(' and ')}. It would cost you {cost.notoriety} notoriety and {Math.round(cost.loyalty * 100)} points of the shareholders’ loyalty at the next meeting.</p>
      )}
      {sore > 0 && <p className="small quiet">The shareholders still hold {Math.round(sore * 100)} points of loyalty back over your past loans. It fades month by month.</p>}
    </div>
  );
}
