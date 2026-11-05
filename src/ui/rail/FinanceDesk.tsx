import { useState } from 'react';
import { BOND_COMMISSION, CHARTER_COST, CHARTER_MONTHS, CHARTER_ODDS, CONTRACTOR_CREDIT, MAX_STOCK_ISSUE, MIN_FOUNDING_CAPITAL, STOCK_ISSUE_DISCOUNT, survey, surveyProblem } from '../../sim/rail/building';
import type { Network } from '../../sim/rail/network';
import { DARK_ARTS, darkArtProblem } from '../../sim/rail/darkArts';
import {
  bondTerms, buildingLeft, floatingDebt, foundingProblem, receivershipLimit, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { formatDollars, formatPct } from '../format';

const BOND_SIZES = [100_000, 250_000, 500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000];
const STOCK_SHARES = [0.05, 0.1, MAX_STOCK_ISSUE];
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
  const offer = bondTerms(game, railroad, bondSize);
  const floating = floatingDebt(c);
  const limit = receivershipLimit(c);
  const newShares = Math.floor(c.shares * stockShare);
  const canIssueStock = c.price >= 10;

  return (
    <div className="finance">
      <h3>The treasury</h3>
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

      <label className="desk-row">
        <span>Bond issue</span>
        <select value={bondSize} onChange={(e) => setBondSize(Number(e.target.value))}>
          {BOND_SIZES.map((n) => {
            const o = bondTerms(game, railroad, n);
            return <option key={n} value={n}>{formatDollars(n)}{o ? `, ${formatPct(o.rate, 0)}` : ', no buyers'}</option>;
          })}
        </select>
      </label>
      <button className="secondary" disabled={!offer} onClick={() => act({ type: 'issueBonds', railroad, amount: bondSize })}>
        {offer ? `Sell ${formatDollars(bondSize)} of ${offer.security === 'construction' ? 'construction ' : ''}bonds at ${formatPct(offer.rate, 0)}` : 'No buyers for bonds of that size'}
      </button>
      <p className="quiet small">
        {offer?.security === 'construction'
          ? 'Secured on the line being built. The bankers keep a commission of ' + formatPct(BOND_COMMISSION, 0) + '.'
          : offer
            ? `Secured on earnings. The bankers keep ${formatPct(BOND_COMMISSION, 0)}.`
            : 'Bankers lend on earnings that cover the interest, or on a line under construction.'}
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

/** Surveying, chartering and building new track. */
export function BuildDesk({ network, game, railroad, act }: Props) {
  const rr = network.railroads.get(railroad)!;
  const c = game.companies[railroad]!;
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const projects = game.projects.filter((p) => p.railroad === railroad);
  const problem = from || to ? surveyProblem(network, rr, game.projects, from, to) : null;
  const s = from && to && !problem ? survey(network, from, to) : null;
  const served = new Set(rr.segments.flatMap((seg) => [seg.from, seg.to]));
  const cities = [...network.scenario.cities].sort((a, b) => a.name.localeCompare(b.name));
  const name = (id: string) => network.cities.get(id)!.name;
  const left = buildingLeft(game, railroad);
  const credit = receivershipLimit(c) * CONTRACTOR_CREDIT;

  return (
    <div className="build">
      <h3>New track</h3>
      {projects.length > 0 && (
        <ul className="plain projects">
          {projects.map((p) => (
            <li key={p.id}>
              <div className="project-head">
                <span>{name(p.from)} to {name(p.to)}<span className="quiet">, {p.miles} miles</span></span>
                <button className="link small" onClick={() => act({ type: 'halt', project: p.id })}>{p.stage === 'charter' ? 'Withdraw' : 'Halt work'}</button>
              </div>
              {p.stage === 'charter' ? (
                <>
                  <p className="quiet small">
                    Before the legislature. The vote comes in {p.monthsLeft} month{p.monthsLeft === 1 ? '' : 's'}.
                    {p.contested ? ' A rival\'s lobbyists are working against it.' : ''}
                    {p.bribed === 'pass' ? ' The votes have been bought.' : ''}
                  </p>
                  {!p.bribed && (
                    <button className="link small" disabled={!!darkArtProblem(game, { type: 'bribe', project: p.id })} onClick={() => act({ type: 'bribe', project: p.id })}>
                      Buy the votes ({formatDollars(DARK_ARTS.bribePass.cash)}, notoriety +{DARK_ARTS.bribePass.notoriety})
                    </button>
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
          Still to pay for: {formatDollars(left)}. The contractors will carry you to about {formatDollars(credit)} of floating debt and then stop.
        </p>
      )}
      <div className="route-pickers">
        <label>From
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">Choose a city</option>
            {cities.map((city) => <option key={city.id} value={city.id}>{city.name}{served.has(city.id) ? ' ·' : ''}</option>)}
          </select>
        </label>
        <label>To
          <select value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Choose a city</option>
            {cities.map((city) => <option key={city.id} value={city.id}>{city.name}{served.has(city.id) ? ' ·' : ''}</option>)}
          </select>
        </label>
      </div>
      {problem && (from && to) && <p className="small down">{problem}</p>}
      {s && (
        <p className="small">
          The surveyors make it <strong>{s.miles} miles</strong>{s.hilly ? ' through hill country' : ''}, costing about <strong>{formatDollars(s.cost)}</strong> and {s.months} months to build at 10 miles a month.
        </p>
      )}
      <button className="secondary" disabled={!s} onClick={() => { act({ type: 'charter', railroad, from, to }); setFrom(''); setTo(''); }}>
        Apply for a charter ({formatDollars(CHARTER_COST)})
      </button>
      <p className="quiet small">
        The legislature votes after {CHARTER_MONTHS} months and passes about {Math.round(CHARTER_ODDS * 4)} charters in 4. {served.size > 0 ? 'A new line must start from a city the railroad reaches (marked ·).' : 'A new company can start anywhere.'}
      </p>
    </div>
  );
}

/** Start a railroad of your own. */
export function FoundCompany({ game, act, onFounded }: { game: RailGameState; act: (a: RailAction) => void; onFounded: (id: string) => void }) {
  const [name, setName] = useState('');
  const [capital, setCapital] = useState(500_000);
  const problem = foundingProblem(game, name, capital);
  if (game.finished) return null;
  return (
    <section className="panel found" aria-labelledby="found-title">
      <h2 id="found-title">Charter a new railroad</h2>
      <p className="quiet small">Put up the capital yourself and own every share. The company starts with no track: survey its first line from the railroad's own panel.</p>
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
      <button
        className="secondary"
        disabled={!!problem}
        onClick={() => {
          act({ type: 'found', name, capital });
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
