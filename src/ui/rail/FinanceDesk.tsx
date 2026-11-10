import { CHARACTER_WORD, TRADE_WORD, type StopLevel, type StopsSurvey } from '../../sim/rail/towns';
import { Help, IconButton } from './Icons';
import { useState } from 'react';
import {
  buildPace, CHARTER_COST, CHARTER_MONTHS, CONTRACTOR_BOND_RATE, CONTRACTOR_CREDIT, CONTRACTOR_STOCK_PRICE, contractorById,
  CONTRACTORS, DEFAULT_SPEC, SHELL_CONTRACTOR, SHELL_MARKUPS, MAX_STOCK_ISSUE, MIN_FOUNDING_CAPITAL, PAYMENT_PREMIUM, QUALITY, specProblem, STEEL_YEAR, steelPremium, stopLevel, STOCK_ISSUE_DISCOUNT,
  survey, surveyProblem, type BuildQuality, type BuildSpec, type Contractor, type Payment, type Project,
} from '../../sim/rail/building';
import type { Network } from '../../sim/rail/network';
import { DARK_ARTS, darkArtProblem } from '../../sim/rail/darkArts';
import { effectiveMood, moodWord } from '../../sim/rail/politics';
import { clawbackShare, CONGRESS_COST, congressProblem, exposureWord, REPEAT_SEVERITY, shellActive, shellCost, shellProblem, strikesOf } from '../../sim/rail/shell';
import {
  bankOffers, buildingLeft, floatingDebt, foundingProblem, receivershipLimit, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { bankById } from '../../sim/rail/banks';
import { charteredStates, chartersNeeded, charterSupport, MOVE_LABEL, moveCost, OFFICE_TITLE, officialProblem, officialsOf, supportWord, type OfficialMove } from '../../sim/rail/charters';
import { LEGISLATURES } from '../../sim/rail/politics';
import { formatDollars, formatPct } from '../format';

const BOND_SIZES = [100_000, 250_000, 500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000];
export const MARKUP_RISK: Record<string, string> = {
  '5': 'hardly anyone notices',
  '10': 'some talk in time',
  '20': 'the press gallery will hear',
  '35': 'a scandal waiting to happen',
};
const STOCK_SHARES = [0.05, 0.1, MAX_STOCK_ISSUE];
const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

function bankClosedReason(id: string, year: number, month: number): string {
  if (id === 'kuhn' && (year < 1867 || (year === 1867 && month < 2))) return 'Not yet in business. Opens in New York in 1867.';
  if (id === 'cooke' && (year > 1873 || (year === 1873 && month > 8))) return 'Failed in the panic of 1873.';
  return 'Will not take this issue on the road\'s present earnings.';
}

const CAPITALS = [250_000, 500_000, 750_000, 1_000_000, 2_000_000, 5_000_000];

interface Props {
  network: Network;
  game: RailGameState;
  railroad: string;
  act: (a: RailAction) => void;
}

/** The company's money: treasury, debts, and raising more. */
export function FinanceDesk({ game, railroad, act }: Props) {
  const c = game.companies[railroad]!;
  const [bondSize, setBondSize] = useState(1_000_000);
  const [stockShare, setStockShare] = useState(0.1);
  const offers = bankOffers(game, railroad, bondSize);
  const anyOffer = offers.some((o) => o.offer);
  const floating = floatingDebt(c);
  const limit = receivershipLimit(c);
  const newShares = Math.floor(c.shares * stockShare);
  const canIssueStock = c.price >= 10;

  return (
    <div className="finance">
      <h3>The Treasury<Help topic="treasury" /></h3>
      <dl className="facts">
        <div><dt>{floating > 0 ? 'Floating debt' : 'Cash in hand'}</dt><dd className={floating > 0 ? 'down' : ''}>{formatDollars(floating > 0 ? floating : c.treasury)}</dd></div>
        <div><dt>Bonded debt</dt><dd>{formatDollars(c.bonds)}</dd></div>
        <div><dt>Bond interest</dt><dd>{formatDollars(c.bondInterest)} a year{c.bonds > 0 ? `, ${formatPct(c.bondInterest / c.bonds, 1)}` : ''}</dd></div>
      </dl>
      {floating > 0 ? (
        <p className={`small ${floating > limit * 0.6 ? 'down' : ''}`}>
          Floating debt costs 10% a year. Past {formatDollars(limit)} the creditors go to court and a receiver takes the line from you.
        </p>
      ) : (
        <p className="quiet small">Earnings come into the treasury each month; dividends and construction go out. Spending past what is in hand runs up floating debt at 10%.</p>
      )}

      {(c.issues?.length ?? 0) > 0 && (
        <>
          <h3>Bonds Outstanding<Help topic="bonds" /></h3>
          <table className="rail-table bank-table">
            <thead><tr><th>House</th><th className="num">Amount</th><th className="num">Rate</th><th className="num">Falls due</th></tr></thead>
            <tbody>
              {c.issues!.map((i, n) => (
                <tr key={n}>
                  <td>{bankById(i.bank)?.name ?? i.bank}{i.sinking > 0 ? <span className="quiet small"> · sinking fund {formatPct(i.sinking, 1)} a year</span> : null}</td>
                  <td className="num">{formatDollars(i.amount)}</td>
                  <td className="num">{formatPct(i.rate, 1)}</td>
                  <td className="num">{MONTHS[i.month - 1]} {i.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3>Sell Bonds<Help topic="bonds" /></h3>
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
      <p className="quiet small">
        {anyOffer
          ? 'Lower rates cost less each year, but watch the commission and the term. When bonds fall due the house refunds them at the going rate if it still likes the road; if not, the principal comes out of the treasury. A sinking fund retires part of the debt every month.'
          : 'No house will take bonds of that size. Bankers lend on earnings that cover the interest, or on a line under construction.'}
      </p>

      <label className="desk-row">
        <span>Stock issue</span>
        <select value={stockShare} onChange={(e) => setStockShare(Number(e.target.value))}>
          {STOCK_SHARES.map((n) => <option key={n} value={n}>{Math.floor(c.shares * n).toLocaleString('en-US')} new shares, {formatPct(n, 0)}</option>)}
        </select>
      </label>
      <button className="secondary" disabled={!canIssueStock || newShares <= 0} onClick={() => act({ type: 'issueStock', railroad, shares: newShares })}>
        {canIssueStock ? `Sell to the public for about ${formatDollars(newShares * c.price * STOCK_ISSUE_DISCOUNT)}` : 'The shares are too low to sell more'}
      </button>
      <p className="quiet small">New shares go at a {formatPct(1 - STOCK_ISSUE_DISCOUNT, 0)} discount to the market and dilute every holder, you included.</p>
    </div>
  );
}

/** Surveying, chartering and building new track. The two ends are picked on the map. */
export function BuildDesk({ network, game, railroad, act, from, to, clear }: Props & { from: string; to: string; clear: () => void }) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const [spec, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  const projects = game.projects.filter((p) => p.railroad === railroad);
  const problem = (from || to ? surveyProblem(network, rr, game.projects, from, to) : null)
    ?? specProblem(spec, game.year)
    ?? (spec.payment === 'stock' && c.shares === 0 ? 'The company has no shares to pay in.' : null);
  const s = from && to && !problem ? survey(network, from, to, spec, game.year) : null;
  const served = new Set(rr.segments.flatMap((seg) => [seg.from, seg.to]));
  const needed = from && to ? chartersNeeded(game, railroad, from, to) : [];
  const chartered = [...charteredStates(game, railroad)].sort();
  const name = (id: string) => network.cities.get(id)!.name;
  const left = buildingLeft(game, railroad);
  const credit = receivershipLimit(c) * CONTRACTOR_CREDIT;

  return (
    <div className="build">
      <h3>New Track<Help topic="newTrack" /></h3>
      {projects.length > 0 && (
        <ul className="plain projects">
          {projects.map((p) => (
            <li key={p.id}>
              <div className="project-head">
                <span>{name(p.from)} to {name(p.to)}<span className="quiet">, {p.miles} miles</span></span>
                <IconButton icon="halt" className="quiet-btn" label={p.stage === 'charter' ? 'Withdraw the charter' : 'Halt work'} tip={p.stage === 'charter' ? 'Withdraw the charter bill' : 'Halt work; track already laid stays, the rest is not built'} onClick={() => act({ type: 'halt', project: p.id })} />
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
                                title={m === 'cajole' ? 'Promise a depot in his district: free, but adds 3% to the line' : m === 'bribe' ? 'Big effect on the venal; a principled man will expose you' : 'Make the case in person'}>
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
          Still to pay for: {formatDollars(left)}.{projects.some((p) => (p.spec?.payment ?? 'cash') === 'cash') ? ` Contractors paid in cash will carry you to about ${formatDollars(credit)} of floating debt and then stop.` : ' The contractors are taking paper, so they ask no credit.'}
        </p>
      )}
      <div className="map-pick" aria-live="polite">
        <p className="small">
          {!from ? <>Click a city on the map to start the line{served.size > 0 ? ', one the road already reaches' : ''}.</>
            : !to ? <>From <strong>{name(from)}</strong>. Now click the city at the other end.</>
            : <>From <strong>{name(from)}</strong> to <strong>{name(to)}</strong>.</>}
        </p>
        {from && <button className="link small" onClick={clear}>Clear</button>}
      </div>
      <ContractForm spec={spec.contractor === 'shell' && !shellActive(game) ? DEFAULT_SPEC : spec} setSpec={setSpec} year={game.year} shellName={shellActive(game) ? game.shell!.name : undefined} />
      {problem && (from && to) && <p className="small down">{problem}</p>}
      {s && s.towns.stops.length > 0 && <TownStops survey={s.towns} />}
      {s && stopLevel(spec) !== 'direct' && s.towns.stops.length === 0 && <p className="quiet small">No villages lie near enough to the route to stop at.</p>}
      {s && (
        <p className="small">
          The surveyors make it <strong>{s.miles} miles</strong>{s.hilly ? ' through hill country' : ''}{s.bridges.length ? `, with a bridge over the ${s.bridges.join(' and the ')}` : ''}. {spec.contractor === 'shell' ? game.shell!.name : contractorById(spec.contractor).name} bid <strong>{formatDollars(s.cost)}</strong> and {s.months} months, at {Math.round(buildPace(spec))} miles a month.
        </p>
      )}
      <button className="secondary" disabled={!s} onClick={() => { act({ type: 'charter', railroad, from, to, spec }); clear(); }}>
        {needed.length ? `Apply for a charter in ${needed.join(' and ')} (${formatDollars(CHARTER_COST * needed.length)})` : 'Start building'}
      </button>
      <p className="quiet small">
        Chartered in {chartered.length ? chartered.join(', ') : 'no state yet'}. A line inside those states starts at once; one that crosses into a new state waits {CHARTER_MONTHS} months for that legislature.
        {needed.length ? ` The ${needed.map((st) => `${st} legislature is ${moodWord(effectiveMood(game, st))}`).join(' and the ')}. Rivals may fight it; a weak case is held for hearings and passed with costly conditions, and only a bought opposition kills one.` : ''}
        {' '}{served.size > 0 ? 'A new line must start from a city the railroad reaches.' : 'A new company can start anywhere.'}
      </p>
    </div>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

function honestyWord(h: number): string {
  if (h >= 0.9) return 'honest as the day';
  if (h >= 0.8) return 'straight enough';
  if (h >= 0.6) return 'keeps its own books';
  return 'pads every bill';
}

function contractorTerms(k: Contractor): string {
  const price = k.price === 1 ? 'usual prices' : k.price > 1 ? `${pct(k.price - 1)} dearer` : `${pct(1 - k.price)} cheaper`;
  const pace = `${Math.round(10 * k.pace)} miles a month`;
  const hills = k.hills < 1 ? ', half the hill premium' : k.hills > 1 ? ', slow in the hills' : '';
  return `${price}, ${pace}${hills}, ${honestyWord(k.honesty)}`;
}

/** How a project is being built, in a few words. */
export function specSummary(spec: BuildSpec | undefined): string {
  const s = spec ?? DEFAULT_SPEC;
  const parts = [s.contractor === 'shell' ? `your company at a ${s.markup} markup` : contractorById(s.contractor).name, QUALITY[s.quality].label.toLowerCase()];
  if (s.double) parts.push('double track');
  parts.push(s.rail === 'steel' ? 'steel rails' : 'iron rails');
  if (stopLevel(s) === 'villages') parts.push('stopping at the villages');
  if (s.payment !== 'cash') parts.push(`paid in ${s.payment}`);
  return parts.join(', ');
}

/** Contractor, payment and standard for a new line. */
function ContractForm({ spec, setSpec, year, shellName }: { spec: BuildSpec; setSpec: (s: BuildSpec) => void; year: number; shellName?: string }) {
  const k = contractorById(spec.contractor);
  const set = <K extends keyof BuildSpec>(key: K, v: BuildSpec[K]) => setSpec({ ...spec, [key]: v });
  const steel = year >= STEEL_YEAR;
  return (
    <fieldset className="contract">
      <legend>The contract</legend>
      <label className="span">Contractor
        <select value={spec.contractor} onChange={(e) => setSpec({ ...spec, contractor: e.target.value, markup: e.target.value === 'shell' ? spec.markup ?? '10' : undefined })}>
          {CONTRACTORS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          {shellName && <option value={SHELL_CONTRACTOR.id}>{shellName} (yours)</option>}
        </select>
      </label>
      {spec.contractor === 'shell' ? (
        <>
          <label className="span">Markup
            <select value={spec.markup} onChange={(e) => set('markup', e.target.value)}>
              {Object.entries(SHELL_MARKUPS).map(([m, x]) => <option key={m} value={m}>{m}% over cost: keep {pct(1 - 1 / x)}, {MARKUP_RISK[m] ?? ''}</option>)}
            </select>
          </label>
          <p className="quiet small span">{SHELL_CONTRACTOR.blurb} The railroad pays the bill. The talk builds up across every contract and fades only slowly, and while the work runs an engineer may spot the padding. If it comes out, the committee makes you repay half of a modest skim and all of a greedy one.</p>
        </>
      ) : (
        <p className="quiet small span">{k.blurb} <em>{contractorTerms(k)}.</em></p>
      )}
      <label className="span">Paid in
        <select value={spec.payment} onChange={(e) => set('payment', e.target.value as Payment)}>
          <option value="cash">Cash from the treasury</option>
          <option value="bonds">Bonds at par, {pct(CONTRACTOR_BOND_RATE)} interest (+{pct(PAYMENT_PREMIUM.bonds - 1)})</option>
          <option value="stock">New stock at {pct(CONTRACTOR_STOCK_PRICE)} of market (+{pct(PAYMENT_PREMIUM.stock - 1)})</option>
        </select>
      </label>
      <label>Standard
        <select value={spec.quality} onChange={(e) => set('quality', e.target.value as BuildQuality)}>
          {(Object.keys(QUALITY) as BuildQuality[]).map((q) => <option key={q} value={q}>{QUALITY[q].label}</option>)}
        </select>
      </label>
      <label>Rails
        <select value={spec.rail} onChange={(e) => set('rail', e.target.value as BuildSpec['rail'])}>
          <option value="iron">Iron</option>
          <option value="steel" disabled={!steel}>{steel ? `Bessemer steel (+${pct(steelPremium(year))})` : `Bessemer steel (from ${STEEL_YEAR})`}</option>
        </select>
      </label>
      <p className="quiet small span">{QUALITY[spec.quality].text}</p>
      <div className="checks span">
        <label><input type="checkbox" checked={spec.double} onChange={(e) => set('double', e.target.checked)} /> Double track</label>
      </div>
      <label className="span">Stops on the way
        <select value={stopLevel(spec)} onChange={(e) => setSpec({ ...spec, towns: false, stops: e.target.value as StopLevel })}>
          <option value="direct">None: the straightest line</option>
          <option value="villages">At the villages on the way</option>
        </select>
      </label>
      <p className="quiet small span">
        {spec.rail === 'steel' ? 'Steel rails outlast iron three times over and cut track upkeep. ' : ''}
        {spec.double ? 'A second track costs more and is slower to lay, but trains no longer wait on sidings. ' : ''}
        {stopLevel(spec) !== 'direct' ? 'Each stop bends the line, adds miles and a depot, and slows the through trains; in return the village\'s farmers or miners ship with you, more as it grows. Booster villages vote aid bonds, though not all of them pay. ' : ''}
      </p>
    </fieldset>
  );
}

function TownStops({ survey }: { survey: StopsSurvey }) {
  return (
    <div className="town-stops">
      <table className="kv">
        <thead><tr><th scope="col">Village</th><th scope="col" className="num">People</th><th scope="col">Lives by</th><th scope="col">The people</th></tr></thead>
        <tbody>
          {survey.stops.map(({ town }) => (
            <tr key={town.name}>
              <th scope="row">{town.name}</th>
              <td className="num">{town.population.toLocaleString('en-US')}</td>
              <td>{TRADE_WORD[town.trade]}</td>
              <td className={town.character === 'grasping' || town.character === 'fading' ? 'down' : town.character === 'booster' || town.character === 'growing' ? 'up' : ''}>{CHARACTER_WORD[town.character]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        The stops add <strong>{survey.extraMiles} miles</strong> and {formatDollars(survey.extraCost)} in depots and right of way, and bring {survey.people.toLocaleString('en-US')} people onto the line, worth about {formatDollars(Math.round(survey.business / 1000) * 1000)} a year in local business to start.
        {survey.aidPromised > 0 ? <> The boosters promise <strong>{formatDollars(survey.aidPromised)}</strong> in aid bonds when the line opens.</> : null}
      </p>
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

/** Your own construction company, after Crédit Mobilier. */
export function ShellPanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [name, setName] = useState('');
  const s = game.shell;
  const problem = shellProblem(game, name);
  if (game.finished && !s) return null;
  return (
    <section className="panel shell" aria-labelledby="shell-title">
      <h2 id="shell-title">{s && !s.exposed ? s.name : 'A Construction Company'}<Help topic="shell" /></h2>
      {s && !s.exposed ? (
        <>
          <p className="small">
            Organized {s.founded}. It has paid you <strong>{formatDollars(s.profits)}</strong> so far.
            {s.congress ? ' Shares are placed with friends in Congress.' : ''}
          </p>
          <p className={`small ${s.exposure >= 4 ? 'down' : 'quiet'}`}>{exposureWord(s.exposure)}</p>
          <p className="quiet small">Award it any contract in the Construction drawer: new track (choose it as the contractor), or second tracks, steel, stations and other works, and changes of gauge (choose it under "Contracts go to").</p>
          {!s.congress && (
            <>
              <button className="secondary" disabled={!!congressProblem(game)} onClick={() => act({ type: 'shellCongress' })}>
                Place shares where they will do most good ({formatDollars(CONGRESS_COST)})
              </button>
              <p className="quiet small">Congressmen who own a piece of it will keep the story quiet for longer. If it breaks anyway, their names make it the scandal of the age.</p>
            </>
          )}
        </>
      ) : (
        <>
          {s?.exposed ? (
            <p className="small">
              {s.name} is finished. {s.inquiry ? `The committee reports in ${s.inquiry} month${s.inquiry === 1 ? '' : 's'}, and will want about ${formatDollars(s.profits * clawbackShare(s))} back.` : `It paid you ${formatDollars(s.profits)} before the papers got it.`}
            </p>
          ) : (
            <p className="quiet small">
              Organize a construction company that you own outright. The railroads you run award it their contracts at a markup, and the margin comes to you instead of their shareholders. If a newspaper gets the books, the shares fall, Congress investigates and you pay back half or more, depending on how greedy you were.
            </p>
          )}
          {strikesOf(game) > 0 && (
            <p className="small down">
              You can organize another behind a straw man, but the papers know your methods now. A new company would draw talk {Math.round(REPEAT_SEVERITY * strikesOf(game) * 100)}% faster, and if it is found out the scandal, the suits and the committee's fines will all be heavier.
            </p>
          )}
          {(
            <>
              <label className="desk-row">
                <span>Name</span>
                <input value={name} maxLength={48} placeholder="Crédit Mobilier of America" onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="secondary" disabled={!!problem} onClick={() => { act({ type: 'organizeShell', name }); setName(''); }}>
                Organize it ({formatDollars(shellCost(game))})
              </button>
              {problem && name && <p className="small down">{problem}</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}

/** Start a railroad of your own. */
export function FoundCompany({ game, act, onFounded }: { game: RailGameState; act: (a: RailAction) => void; onFounded: (id: string) => void }) {
  const [name, setName] = useState('');
  const [capital, setCapital] = useState(500_000);
  const [home, setHome] = useState('Ohio');
  const problem = foundingProblem(game, name, capital);
  if (game.finished) return null;
  return (
    <section className="panel found" aria-labelledby="found-title">
      <h2 id="found-title">Charter a New Railroad<Help topic="charter" /></h2>
      <p className="quiet small">Put up the capital yourself and own every share. The company starts with no track: lay its first line from the Construction drawer.</p>
      <label className="desk-row">
        <span>Name</span>
        <input value={name} maxLength={48} placeholder="Lake Erie and Western Railroad" onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="desk-row">
        <span>Capital</span>
        <select value={capital} onChange={(e) => setCapital(Number(e.target.value))}>
          {CAPITALS.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
        </select>
      </label>
      <label className="desk-row">
        <span>Chartered in</span>
        <select value={home} onChange={(e) => setHome(e.target.value)}>
          {Object.keys(LEGISLATURES).filter((s) => s !== 'Congress').map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <button
        className="secondary"
        disabled={!!problem}
        onClick={() => {
          act({ type: 'found', name, capital, home });
          onFounded(`own-${game.nextId}`);
          setName('');
        }}
      >
        Found the company
      </button>
      {problem && name && <p className="small down">{problem}</p>}
      {!name && <p className="quiet small">At least {formatDollars(MIN_FOUNDING_CAPITAL)} of capital.</p>}
    </section>
  );
}
