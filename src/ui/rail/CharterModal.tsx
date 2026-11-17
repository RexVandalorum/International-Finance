import { cur } from '../../sim/rail/money';
import { useMemo, useState } from 'react';
import { RESERVE_CHOICES, reservedShares } from '../../sim/rail/treasuryStock';
import { createPortal } from 'react-dom';
import { CHARTER_COST, CHARTER_MONTHS, DEFAULT_SPEC, specProblem, survey, surveyProblem, type BuildSpec } from '../../sim/rail/building';
import { chartersNeeded } from '../../sim/rail/charters';
import { CONGRESS, LEGISLATURES } from '../../sim/rail/politics';
import {
  bankOffers, foundingProblem, PAR, PUBLIC_SUBSCRIPTION_MAX, railStep, subscriptionProceeds, worldOf, type RailAction, type RailGameState,
} from '../../sim/rail/railGame';
import { shellActive } from '../../sim/rail/shell';
import { formatDollars, formatPct } from '../format';
import { BOND_SIZES, bankClosedReason, CAPITALS, ContractForm } from './FinanceDesk';
import { Help } from './Icons';
import { RailMap } from './RailMap';

/** How many shares the public is asked to take, as a multiple of yours. */
const PUBLIC_MULTIPLES = [0, 0.5, 1, 2, PUBLIC_SUBSCRIPTION_MAX];

/**
 * Charter a railroad of your own in one sitting: its name and home state,
 * your subscription and the public's, bonds if a house will take them, and
 * the first line.
 */
export function CharterModal({ game, act, onClose, onFounded }: { game: RailGameState; act: (a: RailAction) => void; onClose: () => void; onFounded: (id: string) => void }) {
  const [name, setName] = useState('');
  const [home, setHome] = useState('Ohio');
  const affordable = CAPITALS.filter((n) => n <= game.cash);
  const [capital, setCapital] = useState(affordable.includes(500_000) ? 500_000 : affordable[0] ?? CAPITALS[0]!);
  const [multiple, setMultiple] = useState(1);
  const [reserve, setReserve] = useState(0);
  const [bondSize, setBondSize] = useState(0);
  const [bank, setBank] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [spec, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  const [buildNow, setBuildNow] = useState(true);

  const mine = Math.floor(capital / PAR);
  const publicShares = Math.floor(mine * multiple);
  const raised = subscriptionProceeds(game, publicShares);
  const id = `own-${game.nextId}`;
  const problem = foundingProblem(game, name, capital, publicShares);

  // Found the company on paper, to price its bonds and survey its first line as the real thing would be.
  const base = useMemo(
    () => railStep(game, { type: 'found', name: name.trim() || 'A New Railroad', capital, home, publicShares }),
    [game, name, capital, home, publicShares],
  );
  const founded = base !== game;
  const network = worldOf(base).network;
  const controllers = useMemo(() => Object.fromEntries(Object.entries(base.companies).map(([k, c]) => [k, c.controller])), [base.companies]);
  /** A click on the map: the first city, then the second; a third starts again. */
  const choose = (city: string) => {
    if (!from || (from && to)) {
      setFrom(city);
      setTo('');
    } else if (city !== from) setTo(city);
  };
  const rr = network.railroads.get(id);
  const routeProblem = founded && rr && from && to ? surveyProblem(network, rr, base.projects, from, to) ?? specProblem(spec, game.year) : null;
  const s = founded && from && to && !routeProblem ? survey(network, from, to, spec, game.year) : null;
  const needed = s ? chartersNeeded(base, id, from, to) : [];
  const routeOk = !!s;
  const withRoute = useMemo(() => (routeOk ? railStep(base, { type: 'charter', railroad: id, from, to, spec }) : base), [base, routeOk, id, from, to, spec]);
  const offers = founded && bondSize > 0 ? bankOffers(withRoute, id, bondSize) : [];
  const offer = offers.find((o) => o.bank.id === bank)?.offer ?? null;
  const bondCash = offer ? bondSize * (1 - offer.commission) : 0;
  const treasury = capital + raised + bondCash - CHARTER_COST * needed.length;
  const ownShare = mine / (mine + publicShares);

  const found = () => {
    act({
      type: 'found', name, capital, home, publicShares,
      ...(reserve > 0 ? { reserve } : {}),
      ...(offer ? { bonds: { amount: bondSize, bank } } : {}),
      ...(s ? { route: { from, to, spec, ...(buildNow ? {} : { hold: true }) } } : {}),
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
        <p className="quiet small">Name the company, subscribe for its shares, offer some to the public if you like, and file for its first line.</p>

        <fieldset className="charter-part">
          <legend>The company</legend>
          <label className="desk-row"><span>Name</span>
            <input value={name} maxLength={48} placeholder="Lake Erie and Western Railroad" onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="desk-row"><span>Chartered in</span>
            <select value={home} onChange={(e) => setHome(e.target.value)}>
              {Object.keys(LEGISLATURES).filter((st) => st !== CONGRESS).map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </label>
        </fieldset>

        <fieldset className="charter-part">
          <legend>Stock subscriptions</legend>
          <label className="desk-row"><span>You take</span>
            <select value={capital} onChange={(e) => setCapital(Number(e.target.value))}>
              {CAPITALS.map((n) => <option key={n} value={n} disabled={n > game.cash}>{(n / PAR).toLocaleString('en-US')} shares, {formatDollars(n)}</option>)}
            </select>
          </label>
          <label className="desk-row"><span>The public</span>
            <select value={multiple} onChange={(e) => setMultiple(Number(e.target.value))}>
              {PUBLIC_MULTIPLES.map((m) => <option key={m} value={m}>{m === 0 ? 'None: you own it all' : `${Math.floor(mine * m).toLocaleString('en-US')} shares, ${formatDollars(subscriptionProceeds(game, Math.floor(mine * m)))} in`}</option>)}
            </select>
          </label>
          <p className="small quiet">
            Shares go at par, {cur()}{PAR}. The brokers keep 5% of the public's money{game.notoriety > 0 ? ', and a promoter with your name gets less again' : ''}.
            {' '}You would own <strong>{formatPct(ownShare, 0)}</strong> of {(mine + publicShares).toLocaleString('en-US')} shares.
            {ownShare < 0.5 ? <span className="down"> Under half: a rival who buys up the public's shares could take the road at its annual meeting.</span> : ''}
          </p>
          <label className="desk-row"><span>Held back</span>
            <select value={reserve} onChange={(e) => setReserve(Number(e.target.value))}>
              {RESERVE_CHOICES.map((r) => <option key={r} value={r}>{r === 0 ? 'None: every share is subscribed' : `${reservedShares(mine + publicShares, r).toLocaleString('en-US')} shares, ${formatPct(r, 0)} of the stock`}</option>)}
            </select>
          </label>
          {reserve > 0 && (
            <p className="small quiet">
              These shares are authorized but not sold. They sit in the company's treasury with no vote and no dividend, and cost nothing now. Sell them from the finance tab when the road needs money, at the market price of the day.
            </p>
          )}
        </fieldset>

        <details className="charter-part" open={bondSize > 0}>
          <summary>Bonds <span className="quiet small">{offer ? `${formatDollars(bondSize)} at ${formatPct(offer.rate, 1)}` : 'none'}</span></summary>
          <label className="desk-row"><span>Issue</span>
            <select value={bondSize} onChange={(e) => { setBondSize(Number(e.target.value)); setBank(''); }}>
              <option value={0}>No bonds</option>
              {BOND_SIZES.map((n) => <option key={n} value={n}>{formatDollars(n)}</option>)}
            </select>
          </label>
          {bondSize > 0 && (
            <ul className="plain bank-choices">
              {offers.map(({ bank: b, offer: o }) => (
                <li key={b.id}>
                  <label className={`check small${o ? '' : ' quiet'}`}>
                    <input type="radio" name="charter-bank" disabled={!o} checked={bank === b.id} onChange={() => setBank(b.id)} />
                    <span><strong>{b.name}</strong>{o ? `: ${formatPct(o.rate, 1)} for ${o.term} years, ${formatPct(o.commission, 1)} commission${o.security === 'construction' ? ', construction bonds' : ''}` : `: ${bankClosedReason(b.id, game.year, game.month)}`}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {bondSize > 0 && !offers.some((o) => o.offer) && <p className="small quiet">A new road has no earnings to lend on. Houses will take construction bonds against a first line, so pick the route below.</p>}
        </details>

        <fieldset className="charter-part">
          <legend>The first line</legend>
          <p className="small">{!from ? 'Click the city where the line begins.' : !to ? <>From <strong>{network.cities.get(from)?.name}</strong>. Now click the city where it ends.</> : <>From <strong>{network.cities.get(from)?.name}</strong> to <strong>{network.cities.get(to)?.name}</strong>. Click another city to start again.</>}
            {from && <> <button className="link small" onClick={() => { setFrom(''); setTo(''); }}>Clear</button></>}</p>
          <div className="charter-map">
            <RailMap fill network={network} selection={null} route={null} controllers={controllers} resources={false} pick={{ road: id, from, to }}
              onSelect={(sel) => { if (sel?.kind === 'city') choose(sel.id); }} />
          </div>
          {from && to && (
            <>
              <ContractForm spec={spec.contractor === 'shell' && !shellActive(game) ? DEFAULT_SPEC : spec} setSpec={setSpec} year={game.year} game={game} railroad="" total={s?.cost ?? 0} />
              {routeProblem && <p className="small down">{routeProblem}</p>}
              {s && (
                <p className="small">
                  <strong>{s.miles} miles</strong>{s.hilly ? ' through hill country' : ''}{s.bridges.length ? `, bridging the ${s.bridges.join(' and the ')}` : ''}: bid at <strong>{formatDollars(s.cost)}</strong> and {s.months} months.
                  {needed.length ? ` It needs a charter from the ${needed.join(' and ')} legislature${needed.length > 1 ? 's' : ''}: ${formatDollars(CHARTER_COST * needed.length)}, and the vote comes in ${CHARTER_MONTHS} months.` : buildNow ? ' Building starts at once.' : ''}
                </p>
              )}
              {s && (
                <label className="check small">
                  <input type="checkbox" checked={buildNow} onChange={(e) => setBuildNow(e.target.checked)} />
                  <span>Begin construction right away{needed.length ? ' once the charter passes' : ''}. Leave this unticked to hold the line as a charter on paper; you can let the contracts later from the Construction drawer.</span>
                </label>
              )}
            </>
          )}
          <p className="small quiet">Optional. You can also lay the first line later from the Construction drawer. Scroll to zoom and drag to move about.</p>
        </fieldset>

        <div className="charter-sum">
          <div><span>Your money</span><strong>{formatDollars(capital)}</strong></div>
          <div><span>The public's</span><strong>{formatDollars(raised)}</strong></div>
          <div><span>Bonds</span><strong>{formatDollars(bondCash)}</strong></div>
          {needed.length > 0 && <div><span>Charter fees</span><strong>−{formatDollars(CHARTER_COST * needed.length)}</strong></div>}
          <div className="total"><span>Treasury to start</span><strong>{formatDollars(treasury)}</strong></div>
          {s && <p className="small quiet">{treasury >= s.cost ? 'Enough to pay for the line as it is built.' : `${formatDollars(s.cost - treasury)} short of the line's cost: earnings, more bonds or floating debt must cover the rest.`}</p>}
        </div>

        {problem && name && <p className="small down">{problem}</p>}
        <div className="modal-actions">
          <button className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={!!problem} onClick={found}>Found the {name.trim() ? name.trim() : 'company'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
