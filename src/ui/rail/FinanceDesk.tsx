import { LEGISLATURES } from '../../sim/rail/politics';
import {
  bestBankRate, DIRECTOR_COMMISSION_STEP, DIRECTOR_DEFAULT_TERM, DIRECTOR_MAX_COMMISSION, DIRECTOR_MAX_RATE, DIRECTOR_MIN, DIRECTOR_RATE_STEP, DIRECTOR_STEPS, DIRECTOR_TERMS,
  directorLoanProblem, directorLoansOwed, directorRate, disaffection, FAIR_COMMISSION, FAIR_RATE_MARGIN, selfDealing, selfDealingCost, termWord,
} from '../../sim/rail/directorLoans';
import { privateLoanProblem, privateOffers, STREET } from '../../sim/rail/lenders';
import { cur } from '../../sim/rail/money';
import { isMania } from '../../sim/rail/era';
import { CHARACTER_WORD, GRASPING_COST, HAMLET_UPKEEP, STOP_LEVELS, STOP_RULES, TRADE_SHORT, TRADE_WORD, type StopLevel, type StopsSurvey, type TownCharacter } from '../../sim/rail/towns';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { useState } from 'react';
import {
  buildPace, CHARTER_COST, CHARTER_MONTHS, CONTRACTOR_CREDIT, contractorById,
  DEFAULT_SPEC, MAX_STOCK_ISSUE, payMix, termsFactor, QUALITY, specProblem, STEEL_YEAR, steelPremium, stopLevel, STOCK_ISSUE_DISCOUNT,
  survey, surveyProblem, surveySpur, spurProblem, type BuildQuality, type BuildSpec, type Project,
} from '../../sim/rail/building';
import { ContractorPicker, PayMixPicker, type ContractorQuote } from './ContractTerms';
import { CrossingPicker } from './Crossings';
import { BRIDGE_TYPES, crossingCost, crossingMonths, type BridgeType } from '../../sim/rail/bridges';
import type { Network } from '../../sim/rail/network';
import { DARK_ARTS, darkArtProblem } from '../../sim/rail/darkArts';
import { effectiveMood, moodWord } from '../../sim/rail/politics';
import { shellActive } from '../../sim/rail/shell';
import {
  bankOffers, bondRoom, buildingLeft, receivershipLimit, type RailAction, type RailGameState,
  routeProblem,
} from '../../sim/rail/railGame';
import { charteredStates, chartersNeeded, charterSupport, MOVE_LABEL, moveCost, OFFICE_TITLE, officialProblem, officialsOf, supportWord, type OfficialMove } from '../../sim/rail/charters';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { BUY_IN_PREMIUM, buyInCost, buyInProblem, MAX_BUY_IN, RESALE_DISCOUNT, resaleProblem, resaleProceeds, treasuryShares } from '../../sim/rail/treasuryStock';

export const BOND_SIZES = [100_000, 250_000, 500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000];
export { MARKUP_RISK } from './ContractTerms';

export function bankClosedReason(id: string, year: number, month: number): string {
  if (id === 'kuhn' && (year < 1867 || (year === 1867 && month < 2))) return 'Not yet in business. Opens in New York in 1867.';
  if (id === 'cooke' && (year > 1873 || (year === 1873 && month > 8))) return 'Failed in the panic of 1873.';
  return 'Will not take this issue on the road\'s present earnings.';
}

export const CAPITALS = [250_000, 500_000, 750_000, 1_000_000, 2_000_000, 5_000_000];

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

/** Selling a road's bonds through one of the banking houses. */
export function BondSale({ game, railroad, act }: { game: RailGameState; railroad: string; act: (a: RailAction) => void }) {
  const [bondSize, setBondSize] = useState(1_000_000);
  const offers = bankOffers(game, railroad, bondSize);
  const anyOffer = offers.some((o) => o.offer);
  return (
    <div className="finance">
      <h3 data-tip="Lower rates cost less each year, but watch the commission and the term. When bonds fall due the house refunds them at the going rate if it still likes the road; if not, the principal comes out of the treasury. A sinking fund retires part of the debt every month.">Sell Bonds<Help topic="bonds" /></h3>
      <label className="desk-row">
        <span>Bond issue</span>
        <select value={bondSize} onChange={(e) => setBondSize(Number(e.target.value))}>
          {BOND_SIZES.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
        </select>
      </label>
      <ul className="bank-list">
        {offers.map(({ bank, offer }) => (
          <li key={bank.id} className={offer ? '' : 'declined'}>
            <div className="bank-head">
              <div><strong>{bank.name}</strong> <span className="quiet small">{bank.city}</span></div>
              {offer && <IconButton icon="bonds" label={`Sell bonds through ${bank.name} at ${formatPct(offer.rate, 1)}`} text={formatPct(offer.rate, 1)} tip={`Sell ${formatDollars(bondSize)} of bonds through ${bank.name} at ${formatPct(offer.rate, 1)} a year`} onClick={() => act({ type: 'issueBonds', railroad, amount: bondSize, bank: bank.id })} />}
            </div>
            <div className="quiet small">{bank.blurb}</div>
            <div className="small bank-terms">
              {offer
                ? `${offer.security === 'construction' ? 'Construction bonds. ' : ''}You get ${formatDollars(bondSize * (1 - offer.commission))} after a ${formatPct(offer.commission, 1)} commission. Due in ${offer.term} years${offer.sinking > 0 ? `, with ${formatPct(offer.sinking, 1)} retired each year through a sinking fund` : ''}.`
                : bankClosedReason(bank.id, game.year, game.month)}
            </div>
          </li>
        ))}
      </ul>
      {!anyOffer && <PrivateLenders game={game} railroad={railroad} amount={bondSize} act={act} />}
      <DirectorLoan game={game} railroad={railroad} act={act} />
      {!anyOffer && <p className="quiet small">
        {bondSize > bondRoom(game.companies[railroad]!) ? `Its charter allows bonds up to twice its share capital: ${formatDollars(bondRoom(game.companies[railroad]!))} more. Sell new stock to raise the limit.` : 'No house will take bonds of that size. Bankers lend on earnings that cover the interest, or on a line under construction.'}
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
        <div><dt>Raises</dt><dd><strong>{formatDollars(cash)}</strong> <span className="quiet">at about {cur()}{(cash / Math.max(1, n)).toFixed(2)} a share</span></dd></div>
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
      <button className="secondary" disabled={!!problem} data-tip={problem ?? `The road bids ${formatPct(BUY_IN_PREMIUM - 1, 0)} over the market, out of its cash in hand. Shares in the treasury have no vote and draw no dividend, so the shares left count for more at the meeting and in the dividend. Sell them again from the Issue shares desk.`} onClick={() => act({ type: 'buyIn', railroad, shares: n })}>
        Buy them from the public for about {formatDollars(buyInCost(c, n))}
      </button>
      {problem && <p className="small down">{problem}</p>}
    </div>
  );
}

/** Surveying, chartering and building new track. The two ends are picked on the map. */
export function BuildDesk({ network, game, railroad, act, from, to, via = [], clear, spur = false, setSpur }: Props & { from: string; to: string; via?: string[]; clear: () => void; spur?: boolean; setSpur?: (on: boolean) => void }) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const [spec, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  const projects = game.projects.filter((p) => p.railroad === railroad);
  // A spur is booked from the station nearer its junction, which the survey finds.
  const branch = spur && to ? surveySpur(network, rr, to, spec, game.year) : null;
  const stops = spur ? (branch ? [branch.from, to] : [to].filter(Boolean)) : [from, ...via, to].filter(Boolean);
  const problem = (spur ? (to ? spurProblem(network, rr, game.projects, to, game.year) : null)
    : (from || to ? (stops.length < 2 ? surveyProblem(network, rr, game.projects, from, to, game.year) : routeProblem(game, railroad, stops)) : null))
    ?? specProblem(spec, game.year)
    ?? (payMix(spec).stock > 0 && c.shares === 0 ? 'The company has no shares to pay in.' : null);
  const ready = spur ? !!to : !!(from && to);
  // Each leg surveyed on its own; the contract is the sum of them, built at once.
  const legs = !ready || problem ? [] : spur ? [branch] : stops.slice(1).map((b, k) => survey(network, stops[k]!, b, spec, game.year));
  const s = legs.length && legs.every(Boolean) ? {
    ...legs[0]!,
    miles: legs.reduce((t, l) => t + l!.miles, 0),
    cost: legs.reduce((t, l) => t + l!.cost, 0),
    months: Math.max(...legs.map((l) => l!.months)),
    hilly: legs.some((l) => l!.hilly),
    bridges: [...new Set(legs.flatMap((l) => l!.bridges))],
    crossings: legs.flatMap((l) => l!.crossings ?? []),
  } : null;
  // The great rivers on the way, each once, for the choice of how to cross them.
  const rivers = s ? [...new Map(s.crossings.map((x) => [x.river, { river: x.river, early: x.early }])).values()] : [];
  const crossingQuoteFor = (river: string, t: BridgeType) => ({
    cost: Math.round((crossingCost(river, t, game.year) * (spec.double ? 1.3 : 1) * termsFactor(spec)) / 1000) * 1000,
    months: crossingMonths(river, t, game.year, spec.contractor),
  });
  // Each contractor's bid for the same line, for the boxes to compare.
  const quote: ContractorQuote | undefined = s ? (id) => {
    const bid = { ...spec, contractor: id, ...(id === 'shell' ? { markup: spec.markup ?? '5' } : {}) };
    const each = spur ? [surveySpur(network, rr, to, bid, game.year)] : stops.slice(1).map((b, k) => survey(network, stops[k]!, b, bid, game.year));
    return each.every(Boolean) ? { cost: each.reduce((t, l) => t + l!.cost, 0), months: Math.max(...each.map((l) => l!.months)) } : null;
  } : undefined;
  const served = new Set(rr.segments.flatMap((seg) => [seg.from, seg.to]));
  const needed = ready && stops.length > 1 ? [...new Set(stops.slice(1).flatMap((b, k) => chartersNeeded(game, railroad, stops[k]!, b)))] : [];
  const chartered = [...charteredStates(game, railroad)].sort();
  const name = (id: string) => network.cities.get(id)!.name;
  const left = buildingLeft(game, railroad);
  const credit = receivershipLimit(c) * CONTRACTOR_CREDIT;

  const mania = isMania(game.scenarioId);
  const houseName = (st: string) => (mania ? (LEGISLATURES[st]?.name ?? st).replace(/^The /, '') : `${st} legislature`);
  const charterNote = [
    mania ? `Every new line needs its own Act. Its bill goes before the committees for the country it runs in and waits ${CHARTER_MONTHS} months for them.` : `Chartered in ${chartered.length ? chartered.join(', ') : 'no state yet'}. A line inside those states starts at once; one that crosses into a new state waits ${CHARTER_MONTHS} months for that legislature.`,
    needed.length ? `The ${needed.map((st) => `${houseName(st)} ${mania ? 'are' : 'is'} ${moodWord(effectiveMood(game, st))}`).join(' and the ')}. Rivals may fight it; a weak case is held for hearings and passed with costly conditions, and only a bought opposition kills one.` : '',
    served.size > 0 ? 'A new line must start from a city the railroad reaches, or branch from its track as a spur.' : 'A new company can start anywhere.',
  ].filter(Boolean).join(' ');
  const needsLine = `${mania ? 'Needs an Act' : 'Needs a charter'}: ${needed.map((st) => `${houseName(st)} ${moodWord(effectiveMood(game, st)).toLowerCase()}`).join(', ')}; ${CHARTER_MONTHS} months.`;
  return (
    <div className="build">
      <h3>New Track<Help topic="newTrack" /></h3>
      {projects.length > 0 && (
        <ul className="plain projects">
          {projects.map((p) => (
            <li key={p.id}>
              <div className="project-head">
                <span>{name(p.from)} to {name(p.to)}<span className="quiet">, {p.miles} miles</span></span>
                <IconButton icon="halt" className="halt-btn" text={p.stage === 'charter' ? 'Withdraw' : 'Halt work'} label={p.stage === 'charter' ? 'Withdraw the charter' : 'Halt work'} tip={p.stage === 'charter' ? 'Withdraw the charter bill' : 'Halt work; track already laid stays, the rest is not built'} onClick={() => act({ type: 'halt', project: p.id })} />
              </div>
              <ProjectNote p={p} />
              {p.stage === 'charter' ? (
                <>
                  <p className="quiet small">
                    Before the {(p.states ?? []).join(' and ')} legislature{(p.states?.length ?? 0) > 1 ? 's' : ''}{p.delayed ? ', held over for hearings' : ''}. The vote comes in {p.monthsLeft} month{p.monthsLeft === 1 ? '' : 's'}.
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
                                data-tip={officialProblem(game, p.id, o.id, m) ?? (m === 'cajole' ? 'Promise a depot in his district: free, but adds 3% to the line' : m === 'bribe' ? 'Big effect on the venal; a principled man will expose you' : 'Make the case in person')}>
                                {MOVE_LABEL[m]}{moveCost(o, m) ? ` ${formatDollars(moveCost(o, m))}` : ''}
                              </button>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                  {!p.bribed && (
                    <IconButton icon="bribe" className="danger" disabled={!!darkArtProblem(game, { type: 'bribe', project: p.id })} label="Buy the votes" text={`Buy the votes ${formatDollars(DARK_ARTS.bribePass.cash)}`}
                      tip={darkArtProblem(game, { type: 'bribe', project: p.id }) ?? `Pay ${formatDollars(DARK_ARTS.bribePass.cash)} to pass the charter; notoriety +${DARK_ARTS.bribePass.notoriety}`}
                      onClick={() => act({ type: 'bribe', project: p.id })} />
                  )}
                </>
              ) : (
                <>
                  <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((p.spent / p.cost) * 100)}>
                    <span style={{ width: `${(p.spent / p.cost) * 100}%` }} />
                  </div>
                  <p className={`small ${p.stalled ? 'down' : 'quiet'}`}>
                    {p.stalled ? 'Work stopped: the contractors want paying. ' : ''}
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
          Still to pay for: {formatDollars(left)}.{projects.some((p) => payMix(p.spec).cash > 0) ? ` Contractors paid in cash will carry you to about ${formatDollars(credit)} of floating debt and then stop.` : ' The contractors are taking paper, so they ask no credit.'}
        </p>
      )}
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
      <ContractForm spec={spec.contractor === 'shell' && !shellActive(game) ? DEFAULT_SPEC : spec} setSpec={setSpec} year={game.year} game={game} railroad={railroad} total={s?.cost ?? 0} quote={quote} />
      {s && <CrossingPicker rivers={rivers} year={game.year} chosen={spec.crossings ?? {}} setChosen={(crossings) => setSpec({ ...spec, crossings })} quote={crossingQuoteFor} />}
      {problem && ready && <p className="small down">{problem}</p>}
      {s && legs.map((l, k) => (l!.towns.stops.length > 0 || l!.towns.hamlets > 0) && (
        <div key={k}>
          {legs.length > 1 && <p className="small route-leg"><strong>{name(stops[k]!)} to {name(stops[k + 1]!)}</strong>, {l!.miles} miles, {formatDollars(l!.cost)}</p>}
          <TownStops survey={l!.towns} />
        </div>
      ))}
      {s && stopLevel(spec) !== 'direct' && legs.every((l) => l!.towns.stops.length === 0 && !l!.towns.hamlets) && <p className="quiet small">No villages lie near enough to the route to stop at.</p>}
      {s && (
        <p className="small">
          The surveyors make it <strong>{s.miles} miles</strong>{s.hilly ? ' through hill country' : ''}{s.bridges.length ? `, crossing the ${s.bridges.map((b) => { const x = s.crossings.find((c) => c.river === b); return x ? `${b} by ${BRIDGE_TYPES[x.type].label.toLowerCase()}` : b; }).join(' and the ')}` : ''}.{s.crossings.some((x) => x.months > Math.ceil(s.miles / buildPace(spec))) ? ' The bridge sets the pace: the contract runs as long as it takes.' : ''} {spec.contractor === 'shell' ? game.shell!.name : contractorById(spec.contractor).name} bid <strong>{formatDollars(s.cost)}</strong> and {s.months} months, at {Math.round(buildPace(spec))} miles a month{legs.length > 1 ? `, with gangs on all ${legs.length} legs at once` : ''}.
        </p>
      )}
      <button className="secondary" disabled={!s} data-tip={s ? charterNote : spur ? 'Pick the town the spur is to reach first' : 'Pick the two ends of the line first'} onClick={() => { const sent = { ...spec, crossings: Object.fromEntries((s?.crossings ?? []).map((x) => [x.river, x.type])) }; act(spur ? { type: 'charterSpur', railroad, to, spec: sent } : stops.length > 2 ? { type: 'charterRoute', railroad, stops, spec: sent } : { type: 'charter', railroad, from, to, spec: sent }); clear(); }}>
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
/** A cost against the usual, in a word or a per cent. */
const relCost = (f: number) => (f === 1 ? 'usual' : f > 1 ? `+${pct(f - 1)}` : `−${pct(1 - f)}`);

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
export function ContractForm({ spec, setSpec, year, game, railroad, total, quote }: { spec: BuildSpec; setSpec: (s: BuildSpec) => void; year: number; game: RailGameState; railroad: string; total: number; quote?: ContractorQuote }) {
  const set = <K extends keyof BuildSpec>(key: K, v: BuildSpec[K]) => setSpec({ ...spec, [key]: v });
  const steel = year >= STEEL_YEAR;
  return (
    <fieldset className="contract">
      <legend>The contract</legend>
      <div className="span contract-who">
        <ContractorPicker game={game} terms={spec} quote={quote} setTerms={(t) => setSpec({ ...spec, contractor: t.contractor, markup: t.markup })} />
      </div>
      <PayMixPicker mix={payMix(spec)} setMix={(mix) => setSpec({ ...spec, payment: 'cash', mix })} total={total} game={game} railroad={railroad} />
      <OptionTiles label="Track" value={spec.quality} set={(q) => set('quality', q)} options={(Object.keys(QUALITY) as BuildQuality[]).map((q) => ({
        id: q, icon: QUALITY_ICON[q], label: QUALITY_SHORT[q], cost: relCost(QUALITY[q].cost), tip: `${QUALITY[q].label}: ${QUALITY[q].text}`,
      }))} />
      <OptionTiles label="Rails" value={spec.rail} set={(r) => set('rail', r)} options={[
        { id: 'iron', icon: 'iron', label: 'Iron', cost: 'usual', tip: 'Iron rails: the usual rail, worn out in ten years or so under heavy traffic.' },
        { id: 'steel', icon: 'steel', label: 'Steel', cost: steel ? `+${pct(steelPremium(year))}` : `from ${STEEL_YEAR}`, disabled: !steel,
          tip: steel ? 'Bessemer steel: outlasts iron three times over and cuts track upkeep.' : `Bessemer steel rails are not made until ${STEEL_YEAR}.` },
      ]} />
      <div className="checks span">
        <label data-tip="A second track costs more and is slower to lay, but trains no longer wait on sidings"><input type="checkbox" checked={spec.double} onChange={(e) => set('double', e.target.checked)} /> Double track</label>
      </div>
      <RouteSlider level={stopLevel(spec)} set={(v) => set('stops', v)} mania={isMania(game.scenarioId)} />
    </fieldset>
  );
}

/** How closely the line keeps to the settlements on its way: five settings from an air line to every hamlet. */
function RouteSlider({ level, set, mania }: { level: StopLevel; set: (v: StopLevel) => void; mania: boolean }) {
  const i = STOP_LEVELS.indexOf(level);
  const word = (l: StopLevel) => (mania && l === 'villages' ? 'Market towns' : STOP_RULES[l].label);
  const about = (l: StopLevel) => {
    const r = STOP_RULES[l];
    return `${word(l)}. ${r.text}${r.pace < 1 ? ` The gangs lay about ${Math.round((1 - r.pace) * 100)}% fewer miles a month.` : ''}${r.hamlets > 0 ? ` Each hamlet siding costs ${formatDollars(HAMLET_UPKEEP)} a year to keep.` : ''}`;
  };
  return (
    <div className="span route-slider" data-tip={about(level)}>
      <label className="label" htmlFor="route-level">Route</label>
      <input id="route-level" type="range" min={0} max={STOP_LEVELS.length - 1} step={1} value={i}
        aria-valuetext={word(level)} onChange={(e) => set(STOP_LEVELS[Number(e.target.value)]!)} />
      <div className="route-ticks" aria-hidden>
        {STOP_LEVELS.map((l) => <button type="button" tabIndex={-1} key={l} className={l === level ? 'active' : ''} data-tip={about(l)} onClick={() => set(l)}>{word(l)}</button>)}
      </div>
    </div>
  );
}

const OUTLOOK: Record<TownCharacter, string> = { booster: 'Boosters', growing: 'Growing', steady: 'Steady', grasping: 'Grasping', fading: 'Fading' };

/** Each village a surveyed line would stop at: who lives there, what it trades in, what it brings and what it costs to stop. */
function TownStops({ survey }: { survey: StopsSurvey }) {
  const round = (n: number, to: number) => Math.round(n / to) * to;
  const costs = survey.stops.reduce((t, x) => t + (x.cost ?? x.site), 0);
  return (
    <div className="town-stops">
      {survey.stops.length > 0 && <table className="kv village-table">
        <thead><tr>
          <th scope="col">Village</th>
          <th scope="col" className="num">People</th>
          <th scope="col" data-tip="What the village lives by, and the station whose mines, wells or timber it works for">Industry</th>
          <th scope="col" className="num" data-tip="Local business a year when the line opens, before working costs">Revenue</th>
          <th scope="col" className="num" data-tip="The bend out of the straight line and the depot and right of way, on the contractor's terms">Stop cost</th>
          <th scope="col" data-tip="How the village is faring and how it treats a railroad">Outlook</th>
        </tr></thead>
        <tbody>
          {survey.stops.map((x) => {
            const t = x.town;
            const tone = t.character === 'grasping' || t.character === 'fading' ? 'down' : t.character === 'booster' || t.character === 'growing' ? 'up' : '';
            const word = CHARACTER_WORD[t.character];
            const outlookTip = `${word[0]!.toUpperCase()}${word.slice(1)}. ${x.growth >= 0 ? 'Grows' : 'Shrinks'} about ${Math.abs(x.growth * 100).toFixed(1)}% a year.`
              + (x.aid ? ` Promises ${formatDollars(round(x.aid, 1000))} in aid bonds when the line opens, if it keeps its word.` : '')
              + (t.character === 'grasping' ? ` Its right of way costs ${formatDollars(GRASPING_COST)} more.` : '');
            return (
              <tr key={t.name}>
                <th scope="row">{t.name}</th>
                <td className="num">{x.people.toLocaleString('en-US')}</td>
                <td data-tip={t.near ? `${TRADE_WORD[t.trade]} for ${t.near}` : 'Farms round about'}>{TRADE_SHORT[t.trade]}</td>
                <td className="num">{formatDollarsCompact(x.business)}</td>
                <td className="num" data-tip={`${Math.round(x.miles * 10) / 10} miles of bend, ${formatDollars(x.site)} depot and right of way`}>{formatDollarsCompact(x.cost ?? x.site)}</td>
                <td className={tone} data-tip={outlookTip}>{OUTLOOK[t.character]}</td>
              </tr>
            );
          })}
        </tbody>
        {survey.stops.length > 1 && <tfoot><tr>
          <th scope="row">{survey.stops.length} villages</th>
          <td className="num">{survey.stops.reduce((t, x) => t + x.people, 0).toLocaleString('en-US')}</td>
          <td />
          <td className="num">{formatDollarsCompact(survey.stops.reduce((t, x) => t + x.business, 0))}</td>
          <td className="num">{formatDollarsCompact(costs)}</td>
          <td>{survey.aidPromised ? <span className="up" data-tip={`${formatDollars(survey.aidPromised)} in aid bonds promised by the boosters, if they keep their word`}>+{formatDollarsCompact(survey.aidPromised)}</span> : null}</td>
        </tr></tfoot>}
      </table>}
      {survey.hamlets > 0 && <p className="small" data-tip={`Sidings and feeders to hamlets too small for the map. Each costs ${formatDollars(HAMLET_UPKEEP)} a year to keep and earns little until the country round them fills up. Whether it does, no surveyor can say.`}>
        Plus <strong>{survey.hamlets} hamlet{survey.hamlets === 1 ? '' : 's'}</strong>: {formatDollars(survey.hamletUpkeep)} a year to keep.
      </p>}
    </div>
  );
}

function ProjectNote({ p }: { p: Project }) {
  return (
    <p className="quiet small">
      {specSummary(p.spec)}.{p.padded ? <span className="down"> Extras billed so far: {formatDollars(p.padded)}.</span> : null}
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
      <ul className="bank-list private-lenders">
        {offers.map((o) => {
          // A lender who will not go to the full sum still offers what he will.
          const n = Math.min(amount, o.max);
          const why = privateLoanProblem(game, railroad, o.lender, n, amount);
          return (
            <li key={o.lender} className={why ? 'declined' : o.lender === STREET ? 'street' : ''}>
              <div className="bank-head">
                <div><strong>{o.name}</strong></div>
                {!why && <IconButton icon="bonds" label={`Borrow from ${o.name} at ${formatPct(o.rate, 1)}`} text={formatPct(o.rate, 1)} tip={`Borrow ${formatDollars(n)} from ${o.name} at ${formatPct(o.rate, 1)} a year`} onClick={() => act({ type: 'borrowPrivately', railroad, lender: o.lender, amount: n, asked: amount })} />}
              </div>
              <div className="quiet small">{o.blurb}</div>
              <div className="small bank-terms">{why ?? `${n < amount ? `Will go to ${formatDollars(n)}, no more. ` : ''}You get ${formatDollars(n * (1 - o.commission))} after ${formatPct(o.commission, 0)} kept back. ${formatDollars(n)} due in ${o.term} years, with nothing paid off before.`}</div>
            </li>
          );
        })}
      </ul>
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
      <button type="button" aria-label={`${label}: down ${by}`} data-tip={`Down ${by}`} disabled={value <= 0} onClick={() => set(clamp(value - step))}>−</button>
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
      <button type="button" aria-label={`${label}: up ${by}`} data-tip={`Up ${by}`} disabled={value >= max} onClick={() => set(clamp(value + step))}>+</button>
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
      <p className="quiet small">{bank !== null ? <>Fair: up to {formatPct(bank + FAIR_RATE_MARGIN, 2)}, {formatPct(FAIR_COMMISSION, 0)} kept back.</> : <>No bank will lend this. Fair: up to {formatPct(FAIR_COMMISSION, 0)} kept back.</>}</p>
      <div className="loan-grid">
        <span className="quiet small">Amount</span>
        <div className="loan-entry" role="group" aria-label="Sum to lend">
          <span className="loan-amount">
            <button type="button" aria-label={`Take away ${by}`} data-tip={`Take away ${by}`} disabled={amount <= DIRECTOR_MIN} onClick={() => set(Math.max(DIRECTOR_MIN, amount - step))}>−</button>
            <input type="text" inputMode="numeric" aria-label="Sum to lend" data-tip={`Type any sum, or the up and down keys to step by ${by}`}
              value={`${cur()}${amount.toLocaleString('en-US')}`}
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
        <p className="small down">Self-dealing: {dealing.reasons.join(' and ')}. It would cost you {cost.notoriety} notoriety and {Math.round(cost.loyalty * 100)} points of the shareholders’ loyalty at the next meeting.</p>
      )}
      {sore > 0 && <p className="small quiet">The shareholders still hold {Math.round(sore * 100)} points of loyalty back over your past loans. It fades month by month.</p>}
    </div>
  );
}
