import { useState } from 'react';
import { isMania } from '../../sim/rail/era';
import { Help, Icon, type IconName } from './Icons';
import { collateral, LOAN_CALL, LOAN_STEP, loanLimit, loanProblem, loanRate, loanRoom, personalLoan } from '../../sim/rail/loans';
import {
  type ItemId, HOMES, homeCost, homeOf, isHome, flightTerms, CHARITY, charityProblem, ITEM_IDS, ITEMS, itemProblem, MATCHES, marryProblem, suitChance, suitWorth, MOVE_COST, possessionsValue, standingTarget, upkeep, standingBenefits, type Match,
} from '../../sim/rail/personal';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { TRAITS } from '../../sim/rail/traits';
import { formatDollars } from '../format';
import { Portrait } from './Portrait';
import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { backersDue, backgroundOf, buyOutProblem, MISSED_LIMIT } from '../../sim/rail/backgrounds';

export function standingWord(s: number): string {
  if (s >= 70) return 'At the top of society';
  if (s >= 45) return 'Received everywhere';
  if (s >= 25) return 'Respectable';
  if (s >= 10) return 'New money';
  return 'Unknown to society';
}

/** You, your family, your houses and your amusements. */
const suitWord = (p: number) => (p >= 0.8 ? 'Her family would be glad of you.' : p >= 0.6 ? 'Her family is likely to accept.' : p >= 0.4 ? 'It could go either way.' : p >= 0.2 ? 'Her family is likely to refuse you.' : 'Her family would not hear of it.');

type PersonalTab = 'society' | 'banker' | 'spending';
const PERSONAL_TABS: { id: PersonalTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'society', label: 'Society', icon: 'tophat', tip: 'You, your standing, your family and your home' },
  { id: 'banker', label: 'Banker', icon: 'bank', tip: 'Borrow on your own note against what you own' },
  { id: 'spending', label: 'Spending', icon: 'house', tip: 'Houses, amusements and good works' },
];
const TAB_KEY = 'international-finance:rail:personal-tab';

export function PersonalPanel({ network, game, act }: { network: Network; game: RailGameState; act: (a: RailAction) => void }) {
  const [tab, setTabState] = useState<PersonalTab>(() => {
    try {
      const t = localStorage.getItem(TAB_KEY);
      return t === 'banker' || t === 'spending' ? t : 'society';
    } catch {
      return 'society';
    }
  });
  const setTab = (t: PersonalTab) => {
    setTabState(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch {
      // Lasts for this visit.
    }
  };
  const me = game.player;
  const p = game.personal;
  if (!me || !p) return <section className="panel"><p className="quiet">This game was started before private lives were kept. Start a new game from the Game menu to have one.</p></section>;
  const homes = [...network.cities.values()].filter((c) => c.population >= 40_000).sort((a, b) => b.population - a.population);
  const homeCity = network.cities.get(p.home);
  const age = game.year - me.born;
  const matches = Object.keys(MATCHES) as Match[];
  const worth = suitWorth(game);
  return (
    <>
      <nav className="detail-tabs personal-tabs" role="tablist" aria-label="Private life">
        {PERSONAL_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} data-tip={t.tip} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} /><span>{t.label}</span>
          </button>
        ))}
      </nav>
      {tab === 'banker' && <LoanDesk game={game} act={act} />}
      {tab === 'spending' && <SpendingDesk game={game} act={act} home={homeCity?.name ?? ''} />}
      {tab === 'society' && <>
      <section className="panel personal">
        <div className="me">
          <Portrait p={me.portrait ?? DEFAULT_PORTRAIT} size={84} label={me.name} />
          <div>
            <h2>{me.name}</h2>
            <p className="small quiet">Born {me.born}, aged {age}. Lives in {homeCity?.name ?? p.home}.</p>
            <p className="small"><strong>{standingWord(p.standing)}</strong> <span className="quiet">· standing {Math.round(p.standing)} out of 100, heading for {Math.round(standingTarget(game))}</span></p>
          </div>
        </div>
        {me.traits.length > 0 && (
          <ul className="plain small">
            {me.traits.map((t) => <li key={t}><strong>{TRAITS[t].label}.</strong> {TRAITS[t].good} <span className="down">{TRAITS[t].bad}</span></li>)}
          </ul>
        )}
        <div className="standing-bar" role="img" aria-label={`Standing ${Math.round(p.standing)} of 100`}><span style={{ width: `${p.standing}%` }} /><i style={{ left: `${standingTarget(game)}%` }} /></div>
        <h3 className="standing-head">What society does for you</h3>
        <table className="standing-perks small">
          <tbody>
            {standingBenefits(game).map((b) => (
              <tr key={b.label}><th scope="row">{b.label}</th><td>{b.now}</td><td className="quiet">up to {b.most}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="quiet small">Every perk grows with your standing. Houses, amusements, a family and good works raise it; a bad name pulls it down.</p>
      </section>

      <BackgroundDesk game={game} act={act} />

      <section className="panel">
        <h2>Family<Help topic="family" /></h2>
        {p.spouse ? (
          <p className="small">Married to <strong>{p.spouse.name}</strong>{p.spouse.match !== 'love' || game.playingAs ? '' : ', for love'}. {game.playingAs ? '' : MATCHES[p.spouse.match].blurb}</p>
        ) : (
          <>
            <p className="small">You are a bachelor. Society has views on whom you should marry.</p>
            <ul className="plain">
              {matches.map((m) => (
                <li key={m} className="item-row">
                  <span><strong>{MATCHES[m].label}.</strong> <span className="small quiet">{MATCHES[m].blurb}</span>{m !== 'love' && <span className={`small suit ${suitChance(game, m, worth) < 0.4 ? 'down' : 'quiet'}`}> {suitWord(suitChance(game, m, worth))}</span>}</span>
                  <button className="link small" disabled={!!marryProblem(game, m)} data-tip={marryProblem(game, m) ?? (m === 'love' ? 'She will have you as you are' : 'Her family weighs your standing in society, your fortune and your name in the papers')} onClick={() => act({ type: 'marry', match: m })}>Propose</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {p.children.length > 0
          ? <p className="small">Children: {p.children.map((c) => `${c.name} (${game.year - c.born < 1 ? 'an infant' : game.year - c.born})`).join(', ')}.</p>
          : p.spouse && <p className="small quiet">No children yet.</p>}
      </section>

      <section className="panel">
        <h2>Home<Help topic="home" /></h2>
        <p className="small">You live in {homeCity?.name}. {homeCity?.state === 'District of Columbia' ? 'Congress sits at your door, though no state legislature counts you as its own.' : isMania(game.scenarioId) ? `The committees on ${homeCity?.state === 'England' ? 'English' : homeCity?.state === 'Wales' ? 'Welsh' : 'Scottish'} bills are a little kinder to a man who lives there.` : `The ${homeCity?.state} legislature is a little kinder to a magnate who lives in the state.`}</p>
        <label className="desk-row">
          <span>Move to</span>
          <select value={p.home} onChange={(e) => act({ type: 'moveHome', city: e.target.value })} disabled={game.cash < MOVE_COST}>
            {homes.map((c) => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
          </select>
        </label>
        <p className="quiet small">Moving costs {formatDollars(MOVE_COST)}.</p>
      </section>

      <FleeDesk game={game} act={act} />
      </>}
    </>
  );
}

const ITEM_ICON: Record<ItemId, IconName> = {
  rooms: 'window', townhouse: 'house', mansion: 'estate', newport: 'sun', yacht: 'boat', railcar: 'railcar', art: 'picture', opera: 'mask', trotters: 'horse', church: 'church', university: 'university',
};

/** Houses, amusements and good works, as cards: the story of each in its tooltip. */
function SpendingDesk({ game, act, home }: { game: RailGameState; act: (a: RailAction) => void; home: string }) {
  const p = game.personal!;
  return (
    <section className="panel">
      <h2>Spending Your Own Money<Help topic="spending" /></h2>
      <p className="small">Upkeep {formatDollars(upkeep(game))} a month. What you own would fetch about {formatDollars(possessionsValue(game))}, and counts in your net worth.</p>
      <h3>Where You Live</h3>
      <ul className="plain item-cards homes" role="radiogroup" aria-label="Where you live">
        {HOMES.map((id) => {
          const it = ITEMS[id];
          const here = homeOf(p) === id;
          const problem = here ? null : itemProblem(game, id);
          const cost = homeCost(game, id);
          const label = id === 'mansion' && home ? `${it.label} in ${home}` : it.label;
          return (
            <li key={id} className={`item-card${here ? ' owned' : ''}`} data-tip={`${it.blurb} Upkeep ${formatDollars(it.upkeep)} a month.`}>
              <Icon name={ITEM_ICON[id]} size={22} />
              <strong>{label}</strong>
              <span className="small quiet">{it.cost ? formatDollars(it.cost) : 'Rented'} · {formatDollars(it.upkeep)} a month · standing +{it.standing}</span>
              {here
                ? <span className="small"><strong>You live here</strong></span>
                : <button role="radio" aria-checked={false} className="secondary small" disabled={!!problem} data-tip={problem ?? (cost >= 0 ? `Costs ${formatDollars(cost)} after your present home is sold` : `Your present home sells for ${formatDollars(-cost)} more than this costs`)} onClick={() => act({ type: 'buyItem', item: id })}>
                    {cost > 0 ? `Move here, ${formatDollars(cost)}` : cost < 0 ? `Move here, +${formatDollars(-cost)}` : 'Move here'}
                  </button>}
            </li>
          );
        })}
      </ul>
      <h3>Possessions and Good Works</h3>
      <ul className="plain item-cards">
        {ITEM_IDS.filter((id) => !isHome(id)).map((id) => {
          const it = ITEMS[id];
          const owned = !!p.owned[id];
          const problem = itemProblem(game, id);
          const gift = it.resale === 0 && !it.upkeep;
          const label = id === 'mansion' && home ? `${it.label} in ${home}` : it.label;
          return (
            <li key={id} className={`item-card${owned ? ' owned' : ''}`} data-tip={`${it.blurb}${it.upkeep ? ` Upkeep ${formatDollars(it.upkeep)} a month.` : ''}${it.absolves ? ` Notoriety -${it.absolves}.` : ''}`}>
              <Icon name={ITEM_ICON[id]} size={22} />
              <strong>{label}</strong>
              <span className="small quiet">{formatDollars(it.cost)} · standing +{it.standing}</span>
              {owned
                ? (it.resale > 0 ? <button className="link small" onClick={() => act({ type: 'sellItem', item: id })}>Sell ({formatDollars(it.cost * it.resale)})</button> : <span className="small quiet">{gift ? 'Given' : 'Yours'}</span>)
                : <button className="secondary small" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => act({ type: 'buyItem', item: id })}>{gift ? 'Give' : 'Buy'}</button>}
            </li>
          );
        })}
        <li className="item-card" data-tip={`Hospitals, orphanages and the Y.M.C.A. Once a year; notoriety -${CHARITY.absolves}.`}>
          <Icon name="heart" size={22} />
          <strong>Give to charity</strong>
          <span className="small quiet">{formatDollars(CHARITY.cost)} · standing +{CHARITY.standing}</span>
          <button className="secondary small" disabled={!!charityProblem(game)} data-tip={charityProblem(game) ?? undefined} onClick={() => act({ type: 'charity' })}>Give</button>
        </li>
      </ul>
    </section>
  );
}

/** The last resort: take ship abroad, out of the courts' reach. */
function FleeDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [sure, setSure] = useState(false);
  if (game.finished) return null;
  const { left, cost } = flightTerms(game);
  const law = game.legal;
  const trouble = (law?.warrants.length ?? 0) + (law?.judgments?.length ?? 0);
  return (
    <section className="panel flee-desk">
      <h2>Flee the Country</h2>
      <p className="small">
        {isMania(game.scenarioId) ? 'Take the night mail to Dover and the packet for Boulogne, where English debtors live cheaply and no writ can follow.' : 'Take the night steamer for Havana and a ship for Spain, as Boss Tweed did.'} It ends the game: no court can jail you, and your career is summed up with the fortune you take with you.
        {' '}You would leave behind your houses and possessions{left > 0 ? `, worth about ${formatDollars(left)}` : ''}, and passage and a hurried sale would cost about {formatDollars(cost)}.
      </p>
      {trouble > 0 && <p className="small"><strong>{trouble} warrant{trouble === 1 ? '' : 's'} or judgment{trouble === 1 ? '' : 's'}</strong> stand against you.</p>}
      {!sure
        ? <button className="secondary" onClick={() => setSure(true)}>Flee the country…</button>
        : (
          <div className="flee-confirm">
            <p className="small"><strong>This ends the game.</strong> There is no playing on from abroad.</p>
            <button className="primary" onClick={() => act({ type: 'flee' })}>Take ship tonight</button>
            <button className="link" onClick={() => setSure(false)}>Stay and face it</button>
          </div>
        )}
    </section>
  );
}

/** Borrowing on your own note, against your shares and possessions. */
/** Where your money came from, and whom you answer to for it. */
function BackgroundDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const bg = backgroundOf(game);
  if (!bg) return null;
  const b = game.backers;
  const problem = buyOutProblem(game);
  const flags = game.backgroundFlags ?? {};
  return (
    <section className="panel background-desk">
      <h2>{bg.label}<Help topic="backgrounds" /></h2>
      <p className="small">{bg.edge} <span className="down">{bg.catch}</span></p>
      <p className="small quiet">{bg.cast}</p>
      {bg.id === 'heir' && <p className="small">{flags.disowned ? 'The family has closed its doors to you.' : flags.cutOff ? 'The trust pays you nothing while your name is in the papers.' : 'The family trust pays you $4,000 a month.'}</p>}
      {b ? (
        <>
          <dl className="facts">
            <div><dt>Their capital in your hands</dt><dd>{formatDollars(b.capital)}</dd></div>
            <div><dt>Due each quarter</dt><dd>{formatDollars(backersDue(game))}, at {Math.round(b.rate * 100)}% a year</dd></div>
            <div><dt>Payments missed</dt><dd className={b.missed ? 'down' : ''}>{b.missed} of the {MISSED_LIMIT} they will bear</dd></div>
          </dl>
          <button className="secondary" disabled={!!problem} data-tip={problem ?? 'Return every dollar of their capital and answer to no one'} onClick={() => act({ type: 'buyOutBackers' })}>Pay them off, {formatDollars(b.capital)}</button>
          {problem && <p className="small quiet">{problem}</p>}
        </>
      ) : bg.backed ? <p className="small">You have returned their capital, and answer to no one.</p> : null}
    </section>
  );
}

export function LoanDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const loan = personalLoan(game);
  const room = loanRoom(game);
  const limit = loanLimit(game);
  const sec = collateral(game);
  const [want, setWant] = useState(0);
  const amount = Math.min(room, want || Math.min(room, 100_000));
  const steps = [...new Set([25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_500_000].filter((n) => n < room).concat(room))].filter((n) => n >= LOAN_STEP);
  return (
    <section className="panel loan-desk">
      <h2>Your Banker<Help topic="loans" /></h2>
      <dl className="facts">
        <div><dt>Shares, less your broker's loan</dt><dd>{formatDollars(sec.shares)}</dd></div>
        <div><dt>Houses and possessions</dt><dd>{formatDollars(sec.goods)}</dd></div>
        <div><dt>He will lend up to</dt><dd>{formatDollars(limit)}</dd></div>
        <div><dt>You owe him</dt><dd className={loan > limit ? 'down' : ''}>{formatDollars(loan)}{loan > 0 ? `, costing ${formatDollars((loan * loanRate(game)) / 12)} a month` : ''}</dd></div>
      </dl>
      {steps.length > 0 ? (
        <label className="desk-row">
          <span>Borrow</span>
          <select value={amount} onChange={(e) => setWant(Number(e.target.value))}>
            {steps.map((n) => <option key={n} value={n}>{formatDollars(n)}{n === room ? ', all he will lend' : ''}</option>)}
          </select>
        </label>
      ) : <p className="quiet small">{loanProblem(game, LOAN_STEP) ?? 'Your banker will lend no more on what you own.'}</p>}
      <div className="pool-actions">
        <button className="secondary" disabled={steps.length === 0 || !!loanProblem(game, amount)} data-tip={loanProblem(game, amount) ?? `At ${(loanRate(game) * 100).toFixed(1)}% a year`} onClick={() => act({ type: 'takeLoan', amount })}>Borrow at {(loanRate(game) * 100).toFixed(1)}%</button>
      </div>
      {loan > 0 ? (
        <div className="repay-row" role="group" aria-label="Pay back part of the loan">
          <span className="label">Pay back</span>
          {[0.1, 0.2, 0.35, 0.5, 0.75, 1].map((f) => {
            const sum = Math.round(loan * f);
            return <button key={f} className="chip" disabled={sum > game.cash || sum < 1} data-tip={sum > game.cash ? `${formatDollars(sum)}: more than your cash` : `${formatDollars(sum)} of the ${formatDollars(loan)} you owe`} onClick={() => act({ type: 'repayLoan', amount: sum })}>{Math.round(f * 100)}%</button>;
          })}
        </div>
      ) : <p className="quiet small">You owe him nothing.</p>}
      <p className="quiet small">He lends half the value of your shares and six-tenths of your possessions, and charges more to a notorious man and when money is tight. If your security shrinks until the loan is {Math.round((LOAN_CALL - 1) * 100)}% over what he would lend, he calls the difference and sells your shares and houses to get it.</p>
    </section>
  );
}
