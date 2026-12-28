import { houseWords } from '../../sim/rail/stateBills';
import { inNation, isInterest } from '../../sim/rail/era';
import { LinesDesk } from './FinanceHousesPanel';
import { useState } from 'react';
import { CONTRACTOR_BOND_RATE } from '../../sim/rail/building';
import { hired } from '../../sim/rail/lobbyist';
import { CONGRESS } from '../../sim/rail/politics';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import {
  ALLOTS, capitalProblem, clawbackShare, exposeChance, exposureWord, friendPull, giftOffers, giftProblem, ownShare, PAYOUT_LABEL, placedIn, placedShare, REPEAT_SEVERITY, ROLE_DUTY, ROLE_LABEL,
  SHELL_ROLES, shellCandidates, shellPortfolioWorth, shellProblem, shellSalaries, shellWorth, strikesOf, type PayoutRule, type Shell, type ShellRole, type ShellYear,
} from '../../sim/rail/shell';
import { charterBodies, defaultCharter, foundingOffers, foundingSums, friendLabel, generalLaw, GIFT_SHARES, MAX_CAPITAL, type Deal, type FriendOffer } from '../../sim/rail/shellFounding';
import { priced } from '../../sim/rail/prices';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Tile } from './FinanceTab';
import { Segmented } from './IndustryDesk';
import { Help, Icon, type IconName } from './Icons';
import { CoinInput } from './CoinInput';
import { WarnLine } from './WarnLine';

const skillWord = (s: number) => (s >= 0.8 ? 'first rate' : s >= 0.6 ? 'able' : s >= 0.45 ? 'middling' : 'green');

type ShellTab = 'overview' | 'lines' | 'shares' | 'officers' | 'finances' | 'holdings';
const TABS: { id: ShellTab; label: string; icon: IconName; tip: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'control', tip: 'What it has paid and how much talk there is' },
  { id: 'lines', label: 'Lines', icon: 'shovel', tip: 'Lines it builds for other companies, and is paid for in shares' },
  { id: 'shares', label: 'Shares', icon: 'stock', tip: 'Who holds the company, and who else to cut in' },
  { id: 'officers', label: 'Officers', icon: 'hire', tip: 'President, treasurer and counsel' },
  { id: 'finances', label: 'Finances', icon: 'pay', tip: 'Treasury, capital, what it pays out, and its books by year' },
  { id: 'holdings', label: 'Holdings', icon: 'bonds', tip: 'Railroad shares and bonds it took in payment' },
];

/** Your own construction company, after Crédit Mobilier: how it stands, its owners, its officers, its books and the paper it holds. */
export function ShellDesk({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [tab, setTab] = useState<ShellTab>('overview');
  const s = game.shell;
  if (!s) return null;
  if (s.exposed) {
    return (
      <div className="company-desk">
        <p className="small">
          {s.name} is finished. {s.inquiry ? `The committee reports in ${s.inquiry} month${s.inquiry === 1 ? '' : 's'}, and will want about ${formatDollars(s.profits * clawbackShare(s))} back${(s.treasury ?? 0) > 0 ? `, the ${formatDollars(s.treasury!)} in its treasury first` : ''}.` : `It paid you ${formatDollars(s.paid ?? s.profits)} before the papers got it.`}
        </p>
        <p className="quiet small">Found another with the button above, behind a straw man.</p>
      </div>
    );
  }
  const y = s.books?.[game.year];
  return (
    <div className="company-desk">
      <p className="quiet small">{s.charter ? `${s.charter} charter` : 'Chartered'} · organized {s.founded}</p>
      <nav className="detail-tabs" role="tablist" aria-label="Construction company">
        {TABS.filter((t) => t.id !== 'lines' || isInterest(game.scenarioId)).map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} data-tip={t.tip} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />{tab === t.id && <span>{t.label}</span>}
          </button>
        ))}
      </nav>
      {tab === 'overview' && (
        <>
          <dl className="fin-tiles">
            <Tile label="Paid you" value={formatDollarsCompact(s.paid ?? s.profits)} sub={(s.paidOut ?? 0) > 0 ? `${formatDollarsCompact(s.paidOut!)} to others` : undefined} tip="Everything it has paid out to you, all told" />
            <Tile label="Margin" value={formatDollarsCompact(s.profits)} sub={y?.margin ? `${formatDollarsCompact(y.margin)} this year` : undefined} tip="All it has taken on its contracts, all told" />
            <Tile label="Treasury" value={formatDollarsCompact(s.treasury ?? 0)} tip="The company's own cash. It pays the officers first, and the committee would seize it first" />
            <Tile label="Your share" value={formatPct(ownShare(s), 1)} tip="Of everything it pays out, and of what it is worth" />
          </dl>
          <p className={`small ${s.exposure >= 4 ? 'down' : 'quiet'}`} data-tip={`About a ${formatPct(exposeChance(game), 1)} chance a month the story breaks.`}>{exposureWord(s.exposure)}</p>
        </>
      )}
      {tab === 'lines' && <LinesDesk game={game} act={act} />}
      {tab === 'shares' && <><Ownership game={game} s={s} act={act} /><CutIn game={game} act={act} /></>}
      {tab === 'officers' && <Officers game={game} s={s} act={act} />}
      {tab === 'finances' && <Books game={game} s={s} act={act} />}
      {tab === 'holdings' && <Holdings game={game} s={s} act={act} />}
    </div>
  );
}

const pctLabel = (x: number) => `${Math.round(x * 1000) / 10}%`;

/** Founding a construction company, from the Industry drawer: the charter, who must be squared, who else to cut in, and its capital. */
export function FoundCompany({ game, act, onFounded }: { game: RailGameState; act: (a: RailAction) => void; onFounded: () => void }) {
  const [name, setName] = useState('');
  const [charter, setCharter] = useState(() => defaultCharter(game));
  const [deals, setDeals] = useState<Record<string, Deal>>({});
  const [capital, setCapital] = useState(0);
  const s = game.shell;
  const owned = !!s && !s.exposed;
  const plan = { charter, capital, deals };
  const offers = foundingOffers(game, charter);
  const sums = foundingSums(game, plan, strikesOf(game));
  const problem = shellProblem(game, name, plan);
  const maxCapital = priced(game, MAX_CAPITAL);
  const dealOf = (o: FriendOffer): Deal => deals[o.key] ?? (o.required ? { pay: 'cash' } : { pay: 'none' });
  const dealValue = (d: Deal) => (d.pay === 'shares' ? `shares:${d.share}` : d.pay);
  const setDeal = (o: FriendOffer, v: string) => setDeals({ ...deals, [o.key]: v.startsWith('shares:') ? { pay: 'shares', share: Number(v.slice(7)) } : v === 'cash' ? { pay: 'cash' } : { pay: 'none' } });
  return (
    <div className="company-desk found-company">
      <h3>A Construction Company<Help topic="shell" /></h3>
      {owned ? (
        <p className="quiet small">You already own one, {s!.name}. A road needs only one company to let its contracts to.</p>
      ) : (
        <>
          {strikesOf(game) > 0 && (
            <p className="small down" data-tip="A straw man must stand in front, and the lawyers charge for their nerve.">
              The papers know your methods now, and a new company would draw talk {Math.round(REPEAT_SEVERITY * strikesOf(game) * 100)}% faster, and a second scandal would cost more.
            </p>
          )}
          <label className="desk-row">
            <span>Name</span>
            <input aria-label="Name of the company" value={name} maxLength={48} placeholder={inNation(game.scenarioId, 'Crédit Mobilier of America', 'Contract and Works Company', 'Rhenish Building Company', 'Nippon Civil Engineering Company')} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="desk-row" data-tip="The house that grants its charter. Where a general incorporation law stands, the papers are filed and no one need be squared.">
            <span>Charter</span>
            <select value={charter} onChange={(e) => { setCharter(e.target.value); setDeals({}); }}>
              {charterBodies(game).map((b) => <option key={b} value={b}>{b}{generalLaw(game, b) ? ' (general law)' : ''}</option>)}
            </select>
          </label>
          <ul className="plain shell-squaring" aria-label="Who to square, and who to cut in">
            {offers.map((o) => (
              <li key={o.key} className={o.required ? 'required' : undefined}>
                <span data-tip={o.tip}>{o.label}{o.required && <span className="down small" data-tip="The charter does not pass until they are squared"> ✱</span>}</span>
                <select aria-label={`Terms for ${o.label}`} value={dealValue(dealOf(o))} onChange={(e) => setDeal(o, e.target.value)}>
                  {o.required ? (
                    <>
                      {o.cash !== undefined && <option value="cash">{formatDollars(o.cash)} cash</option>}
                      <option value={`shares:${o.share}`}>{pctLabel(o.share)} of it</option>
                      {GIFT_SHARES.filter((g) => g > o.share).map((g) => <option key={g} value={`shares:${g}`}>{pctLabel(g)} of it</option>)}
                    </>
                  ) : (
                    <>
                      <option value="none">Leave out</option>
                      {[...new Set([...GIFT_SHARES, o.share])].sort((x, y) => x - y).map((g) => <option key={g} value={`shares:${g}`}>{pctLabel(g)} of it</option>)}
                    </>
                  )}
                </select>
              </li>
            ))}
            {offers.length === 0 && <li className="quiet small">No one to square.</li>}
          </ul>
          <label className="desk-row" data-tip="Cash you pay into its treasury. It pays the officers' salaries before your pocket does, and the committee would seize it first.">
            <span>Capital</span>
            <span className="slider-row">
              <input type="range" min={0} max={maxCapital} step={priced(game, 5_000)} value={capital} aria-label="Capital to pay in" onChange={(e) => setCapital(Number(e.target.value))} />
              <span className="small">{formatDollars(capital)}</span>
            </span>
          </label>
          <dl className="fin-tiles">
            <Tile label="Fees" value={formatDollarsCompact(sums.lawyers + sums.fee)} tip={`Lawyers ${formatDollars(sums.lawyers)}, ${generalLaw(game, sums.charter) ? 'filing' : 'charter'} fee ${formatDollars(sums.fee)}`} />
            <Tile label="Squaring" value={formatDollarsCompact(sums.squaring)} tip="Cash to those who must be squared" />
            <Tile label="Cash in all" value={formatDollarsCompact(sums.cash)} tone={game.cash < sums.cash ? 'down' : undefined} />
            <Tile label="You keep" value={formatPct(1 - sums.given, 1)} />
          </dl>
          <div className="found-row">
            <button className="secondary" disabled={!!problem} data-tip={problem ?? undefined} onClick={() => { act({ type: 'organizeShell', name, plan }); setName(''); setDeals({}); setCapital(0); onFounded(); }}>
              Organize it, {formatDollars(sums.cash)}
            </button>
          </div>
          <WarnLine>{name ? problem : null}</WarnLine>
        </>
      )}
    </div>
  );
}

/** Cut a boss, a party or members in after the founding. */
function CutIn({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const offers = giftOffers(game);
  const [key, setKey] = useState('');
  const [share, setShare] = useState(GIFT_SHARES[0]!);
  const pick = offers.find((o) => o.key === key) ?? offers[0];
  if (!pick) return null;
  const problem = giftProblem(game, pick.key, share);
  return (
    <div className="shell-block">
      <h3 data-tip="A slice of your own share, given to a party or a boss where it will do most good. They take their part of everything it pays out, and their names are in the books if the story breaks.">Cut Someone In</h3>
      <div className="desk-row">
        <span>Who</span>
        <select value={pick.key} onChange={(e) => setKey(e.target.value)} aria-label="Who to cut in">
          {offers.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </div>
      <div className="found-row cut-in">
        <select value={share} onChange={(e) => setShare(Number(e.target.value))} aria-label="How much">
          {GIFT_SHARES.map((g) => <option key={g} value={g}>{pctLabel(g)} of the company</option>)}
        </select>
        <button className="secondary" disabled={!!problem} data-tip={problem ?? pick.tip} onClick={() => act({ type: 'shellGift', key: pick.key, share })}>Give</button>
      </div>
    </div>
  );
}

const BOOK_ROWS: { key: keyof ShellYear; label: string; tip?: string; minus?: boolean; strong?: boolean }[] = [
  { key: 'billed', label: 'Contracts billed', tip: 'What it billed the railroads for work done' },
  { key: 'work', label: 'Cost of the work', tip: 'Gangs, iron, ties and subcontractors', minus: true },
  { key: 'margin', label: 'Margin', strong: true },
  { key: 'inPaper', label: 'of it in railroad paper', tip: 'Taken in the roads\' bonds and shares rather than cash' },
  { key: 'paper', label: 'Coupons and dividends', tip: 'On the railroad paper it holds' },
  { key: 'sales', label: 'Paper sold', tip: 'Railroad shares it sold, and cash from mergers' },
  { key: 'salaries', label: 'Officers\' salaries', minus: true },
  { key: 'fromYou', label: 'of them from your pocket', tip: 'When the treasury ran dry' },
  { key: 'toYou', label: 'Paid to you', strong: true },
  { key: 'toOthers', label: 'Paid to other holders' },
  { key: 'kept', label: 'Kept in the treasury' },
  { key: 'paidIn', label: 'Capital paid in' },
];

/** Its treasury, capital, payout rule and books by year. */
function Books({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  const [amount, setAmount] = useState(Math.round(priced(game, 10_000) / 1000) * 1000);
  const years = Object.keys(s.books ?? {}).map(Number).sort((a, b) => b - a).slice(0, 4);
  const paper = shellPortfolioWorth(game);
  const payIn = capitalProblem(game, amount);
  const draw = capitalProblem(game, -amount);
  const rules = Object.fromEntries((Object.keys(PAYOUT_LABEL) as PayoutRule[]).map((k) => [k, { label: k === 'all' ? 'All' : k === 'half' ? 'Half' : 'None', tip: PAYOUT_LABEL[k] }])) as Record<PayoutRule, { label: string; tip: string }>;
  return (
    <>
      <dl className="fin-tiles">
        <Tile label="Treasury" value={formatDollarsCompact(s.treasury ?? 0)} />
        <Tile label="Paper held" value={formatDollarsCompact(paper)} tip="Railroad shares at the market, bonds at 90" />
        <Tile label="Capital in" value={formatDollarsCompact(s.capital ?? 0)} tip="What you have paid in, less what you have drawn" />
        <Tile label="Worth to you" value={formatDollarsCompact(shellWorth(game))} tip="Your share of its treasury and paper" />
      </dl>
      <Segmented label="Pay out" value={s.payout ?? 'all'} options={rules} set={(rule) => act({ type: 'shellPayout', rule })} tip="How much of what it earns it pays out at once. What it keeps pays the officers, and is seized first if the story breaks." />
      <div className="found-row" data-tip="Pay more capital in from your pocket, or draw a dividend out of the treasury, your share to you and the rest to the others who hold its shares.">
        <CoinInput min={0} step={1000} value={amount} aria-label="Sum" onSum={(n) => setAmount(Math.max(0, n))} />
        <button className="secondary" disabled={!!payIn} data-tip={payIn ?? undefined} onClick={() => act({ type: 'shellCapital', amount })}>Pay in</button>
        <button className="secondary" disabled={!!draw} data-tip={draw ?? undefined} onClick={() => act({ type: 'shellCapital', amount: -amount })}>Draw dividend</button>
      </div>
      <div className="shell-block">
        <h3>Books</h3>
        {years.length === 0 ? <p className="quiet small">No books yet.</p> : (
          <table className="accounts shell-books">
            <thead><tr><th /> {years.map((yr) => <th key={yr} className="num">{yr}</th>)}</tr></thead>
            <tbody>
              {BOOK_ROWS.filter((r) => years.some((yr) => (s.books![yr]![r.key] ?? 0) !== 0)).map((r) => (
                <tr key={r.key} className={r.strong ? 'total' : undefined}>
                  <td data-tip={r.tip}>{r.label}</td>
                  {years.map((yr) => {
                    const v = s.books![yr]![r.key] ?? 0;
                    return <td key={yr} className="num">{v ? `${r.minus ? '−' : ''}${formatDollars(v)}` : '—'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

/** Who owns it: you, and the members its shares have been placed with. */
function Ownership({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  const { congress, states } = placedIn(s);
  const lobbyist = hired(game);
  const where = Object.entries(s.placed ?? {}).filter(([, f]) => f > 0.0005).sort((a, b) => b[1] - a[1]);
  const placing = (s.allot ?? 0) > placedShare(s) + 1e-6;
  return (
    <div className="shell-block">
      <h3>The Shares</h3>
      <table className="accounts shell-owners">
        <thead><tr><th>Holder</th><th className="num">Share</th><th className="num">Paid them</th></tr></thead>
        <tbody>
          <tr className="total"><td>You</td><td className="num">{formatPct(ownShare(s), 1)}</td><td className="num">{formatDollars(s.paid ?? s.profits)}</td></tr>
          {where.map(([b, f]) => (
            <tr key={`m-${b}`}><td>Members of {houseWords(b)}</td><td className="num">{formatPct(f, 1)}</td><td className="num">{formatDollars((s.paidOut ?? 0) * (f / Math.max(1e-9, placedShare(s))))}</td></tr>
          ))}
          {s.congress && !s.placed?.[CONGRESS] && <tr><td>Members of {CONGRESS}, before you kept count</td><td className="num">{formatPct(0.1, 1)}</td><td /></tr>}
          {(s.friends ?? []).map((f) => {
            const pull = friendPull(game, f);
            return (
              <tr key={`f-${f.kind}-${f.id}-${f.body}`} className={pull === 0 ? 'quiet' : undefined}>
                <td data-tip={pull === 0 ? (f.fell ? 'Fallen, and his books named the company.' : 'Gone from the scene, with no pull left.') : pull < 20 ? 'Out of power in that house, with little pull.' : `A friend in ${f.body}.`}>{friendLabel(f)}{pull === 0 ? ' (fallen)' : pull < 20 ? ' (out of power)' : ''}</td>
                <td className="num">{formatPct(f.share, 1)}</td>
                <td className="num">{formatDollars((s.paidOut ?? 0) * (f.share / Math.max(1e-9, placedShare(s))))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <label className="desk-row" data-tip={`Its president places shares in ${CONGRESS}, a little each month, and your lobbyist in the ${inNation(game.scenarioId, 'state houses', 'committees', 'governments', 'governors')} he works. Members who hold them are your friends where they sit, and keep the story down, in ${CONGRESS} most of all. They also take their share of everything it pays out. If the story breaks, their names make it far worse.`}>
        <span>Place up to</span>
        <select value={s.allot ?? 0} onChange={(e) => act({ type: 'shellAllot', share: Number(e.target.value) })}>
          {ALLOTS.map((a) => <option key={a} value={a}>{a === 0 ? 'No more' : `${formatPct(a, 0)} of the company, all told`}</option>)}
        </select>
      </label>
      {placing && (
        <p className="small">
          {s.officers?.president ? `${s.officers.president.name} is placing shares in ${CONGRESS}.` : <span className="down">With no president, none go to {CONGRESS}.</span>}{' '}
          {lobbyist ? `${lobbyist.name} is placing them in the states he works.` : <span className="down">With no lobbyist, none go to the {inNation(game.scenarioId, 'state houses', 'committees', 'governments', 'governors')}.</span>}
        </p>
      )}
      {(congress > 0 || states > 0) && <p className="quiet small">Placed shares cut the chance of the story breaking by about {formatPct(Math.min(0.5, congress * 4) + Math.min(0.25, states * 2), 0)}.</p>}
    </div>
  );
}

/** President, treasurer and counsel: who holds each post, or who would take it. */
function Officers({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  return (
    <div className="shell-block">
      <h3>Officers</h3>
      <p className="quiet small">They draw {formatDollars(shellSalaries(s))} a month between them, from your own pocket. An officer who goes unpaid resigns.</p>
      <ul className="plain shell-officers">
        {SHELL_ROLES.map((role) => <OfficerRow key={role} game={game} s={s} role={role} act={act} />)}
      </ul>
    </div>
  );
}

function OfficerRow({ game, s, role, act }: { game: RailGameState; s: Shell; role: ShellRole; act: (a: RailAction) => void }) {
  const [open, setOpen] = useState(false);
  const o = s.officers?.[role];
  const pool = shellCandidates(game, role);
  return (
    <li>
      <div className="officer-head">
        <strong data-tip={ROLE_DUTY[role]}>{ROLE_LABEL[role]}</strong>
        {o ? <span className="small">{o.name}, {skillWord(o.skill)}, {formatDollars(o.salary)} a month</span> : <span className="small down">Vacant</span>}
        <span className="officer-acts">
          <button className="link small" onClick={() => setOpen(!open)}>{open ? 'Close' : o ? 'Replace' : 'Hire'}</button>
          {o && <button className="link small" onClick={() => act({ type: 'shellFire', role })}>Dismiss</button>}
        </span>
      </div>
      {open && <p className="quiet small">{ROLE_DUTY[role]}</p>}
      {open && (
        <ul className="plain shell-pool">
          {pool.map((c, k) => (
            <li key={c.name + k}>
              <div><strong>{c.name}</strong> <span className="small">{skillWord(c.skill)} ({Math.round(c.skill * 100)}), {formatDollars(c.salary)} a month</span></div>
              <div className="quiet small">{c.blurb}</div>
              <button className="secondary small" disabled={o?.name === c.name} onClick={() => { act({ type: 'shellHire', role, pick: k }); setOpen(false); }}>{o?.name === c.name ? 'In the post' : 'Hire him'}</button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Railroad shares and bonds it took in payment: hold them for the dividends and coupons, or sell. */
function Holdings({ game, s, act }: { game: RailGameState; s: Shell; act: (a: RailAction) => void }) {
  const { network } = worldOf(game);
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const stock = Object.entries(s.stock ?? {}).filter(([, n]) => n > 0);
  const bonds = Object.entries(s.bonds ?? {}).filter(([, n]) => n > 0);
  return (
    <div className="shell-block">
      <h3 data-tip={`Dividends, coupons and the money from any sale are paid straight out, your ${formatPct(ownShare(s), 0)} to you and the rest to the members who hold its shares. Selling a big block weighs on the road's price.`}>What It Holds</h3>
      {stock.length + bonds.length === 0 ? (
        <p className="quiet small" data-tip="Let it a contract paid partly in a road's bonds or new stock, and it keeps its margin in that paper.">Nothing yet.</p>
      ) : (
        <table className="accounts shell-holdings">
          <thead><tr><th>Road</th><th className="num">Held</th><th className="num">Worth</th><th className="num">Pays a year</th><th /></tr></thead>
          <tbody>
            {stock.map(([id, n]) => {
              const c = game.companies[id];
              const half = Math.floor(n / 2);
              return (
                <tr key={`s-${id}`}>
                  <td>{short(id)} shares</td>
                  <td className="num">{n.toLocaleString('en-US')}</td>
                  <td className="num">{formatDollars(n * (c?.price ?? 0))}</td>
                  <td className="num">{c?.dividend ? formatDollars(n * c.dividend) : '—'}</td>
                  <td className="trade">
                    {half > 0 && <button className="link small" onClick={() => act({ type: 'shellSell', railroad: id, shares: half })}>Sell half</button>}{' '}
                    <button className="link small" onClick={() => act({ type: 'shellSell', railroad: id, shares: n })}>Sell all</button>
                  </td>
                </tr>
              );
            })}
            {bonds.map(([id, face]) => (
              <tr key={`b-${id}`}>
                <td>{short(id)} bonds</td>
                <td className="num">{formatDollars(face)} face</td>
                <td className="num">{formatDollars(face * 0.9)}</td>
                <td className="num">{formatDollars(face * CONTRACTOR_BOND_RATE)}</td>
                <td className="quiet small">held to maturity</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

    </div>
  );
}
