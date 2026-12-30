import { useMemo, useState } from 'react';
import {
  BOARD_SEATS, combineQuote, companyCredit, headChoices, type Keep, type KeepHeads, dealRoom, firmWorth, payInProblem, SHARE_ASK, SHARE_BID, sharePrices, shareQuote, sharesFor, type Firm, type FirmKind, type ShareDeal,
} from '../../sim/rail/companyShares';
import { companyWorth, SIZES, worksDebt, worksLabel, type Works } from '../../sim/rail/industry';
import { coin } from '../../sim/rail/money';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { WORKS_PAYOUTS } from '../../sim/rail/shipping';
import { companiesOf, worksIn, yourPart, type IndustryCo } from '../../sim/rail/worksCompany';
import { firmKey, listingProblem } from '../../sim/rail/firmMarket';
import { firmBooksOf, fortuneOf, OfficeDoor } from './officeDoor';
import { formatDollars, formatDollarsCompact } from '../format';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { CoinInput } from './CoinInput';
import { Tile } from './FinanceTab';
import { FirmChair, OwnersBar } from './FirmStocks';
import { Help } from './Icons';
import { Segmented } from './IndustryDesk';
import { WarnLine } from './WarnLine';
import { skillWord } from './OfficerTiles';
import { corpLabel } from '../../sim/rail/corpOfficers';
import type { Executive } from '../../sim/rail/executives';

const pct = (x: number, places = 0) => `${(x * 100).toFixed(places)}%`;
const many = (n: number) => n.toLocaleString('en-US');
type Act = (a: RailAction) => void;

/** How the company stands: its money, your part of it, and its works when it has more than one. */
export function CompanySummary({ game, co, id, open, cityName }: { game: RailGameState; co: IndustryCo; id: number; open: (id: number) => void; cityName: (id: string) => string }) {
  const works = worksIn(game, co.id);
  const year = co.books.slice(-12);
  const net = year.reduce((s, b) => s + b.net, 0);
  const debt = works.reduce((s, w) => s + worksDebt(w), 0);
  const worth = companyWorth(game, co);
  const notes = co.treasury < 0 ? -co.treasury : 0;
  return (
    <>
      <dl className="fin-tiles exec-summary">
        <Tile label={notes ? 'Notes' : 'Treasury'} value={formatDollarsCompact(notes || co.treasury)} tone={notes ? 'down' : undefined}
          tip={notes ? `It has spent more than it had. Notes cost 10% a year, and past ${formatDollars(companyCredit(game, co))} its creditors sell its works.` : 'The company\'s own money, for new plant, coupons and dividends'} />
        <Tile label="Net" value={formatDollarsCompact(net)} office={year.length > 0 && firmBooksOf('company', co.id)} tone={net < 0 ? 'down' : undefined} sub={year.length < 12 ? `${year.length} month${year.length === 1 ? '' : 's'}` : 'Last 12 months'} tip="Cleared by all its works, after coupons" />
        <Tile label="You hold" value={pct(yourPart(co))} sub={`${many(co.mine)} of ${many(co.shares)}`} tip="Your shares, of all the shares out" />
        <Tile label="Your part" value={formatDollarsCompact(worth * yourPart(co))} office={fortuneOf('works', `co:${co.id}`)} sub={`Of ${formatDollarsCompact(worth)}`} tip="What the company is worth, with its treasury and its works, less its bonds" />
        <Tile label="Bonds" value={formatDollarsCompact(debt)} sub={debt ? undefined : 'None'} />
        <Tile label="Paid you" value={formatDollarsCompact(co.paid)} sub={`Since ${co.founded[0]}`} tip="Dividends on your shares since it was founded" />
      </dl>
      {works.length > 1 && (
        <table className="accounts report-table works-sites">
          <thead><tr><th>Works</th><th>Town</th><th className="num">Size</th><th className="num" data-tip="Cleared over the last 12 months">Net</th><th className="num">Bonds</th></tr></thead>
          <tbody>
            {works.map((w) => {
              const got = w.books.slice(-12).reduce((s, b) => s + b.net, 0);
              return (
                <tr key={w.id} className={w.id === id ? 'picked' : undefined}>
                  <td><button type="button" className="link" data-tip={worksLabel(w.kind, game.year, game.scenarioId, w.plant)} onClick={() => open(w.id)}>{w.name}</button></td>
                  <td>{cityName(w.city)}</td>
                  <td className="num">{SIZES[w.size]!.label}</td>
                  <td className={`num${got < 0 ? ' down' : ''}`}>{w.building > 0 ? `${w.building} mo` : <OfficeDoor to={w.books.length > 0 && firmBooksOf('works', w.id)}>{formatDollarsCompact(got)}</OfficeDoor>}</td>
                  <td className="num">{worksDebt(w) ? formatDollarsCompact(worksDebt(w)) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

/** The company's money: what is in the treasury, money paid in, and its dividends. */
export function CompanyMoney({ game, act, co }: { game: RailGameState; act: Act; co: IndustryCo }) {
  return (
    <>
      <h4 className="label">Treasury</h4>
      <dl className="fin-tiles">
        <Tile label={co.treasury < 0 ? 'Notes' : 'Treasury'} value={formatDollarsCompact(Math.abs(co.treasury))} tone={co.treasury < 0 ? 'down' : undefined} />
        <Tile label="Paid in" value={formatDollarsCompact(co.capital)} tip="For its shares, all told" />
        <Tile label="Dividends" value={formatDollarsCompact(co.books.slice(-12).reduce((s, b) => s + (b.dividend ?? 0) + (b.others ?? 0), 0))} sub="Last 12 months" />
      </dl>
      <PayInRow game={game} act={act} firm="company" f={co} />
      <Segmented label="Dividend" value={co.payout} options={WORKS_PAYOUTS} set={(payout) => act({ type: 'companyPayout', id: co.id, payout })} tip="How much of each half year's earnings to pay out, in June and December" />
      <ExtraDividend game={game} act={act} firm="company" f={co} />
    </>
  );
}

/** Money of your own into the treasury, for new shares. */
export function PayInRow({ game, act, firm, f }: { game: RailGameState; act: Act; firm: FirmKind; f: Firm }) {
  const [amount, setAmount] = useState(25_000);
  const problem = payInProblem(game, firm, f.id, amount);
  const shares = f.shares && !problem ? sharesFor(game, f, amount) : 0;
  return (
    <div className="desk-row money-row">
      <span data-tip={bullets('Your own money into the treasury.', !!f.shares && 'You get new shares for it, at what a share is worth now.')}>Pay in</span>
      <CoinInput min={1000} step={5000} value={amount} aria-label="Money to pay in" onSum={(n) => setAmount(Math.max(0, Math.round(n || 0)))} />
      <button type="button" className="secondary" disabled={!!problem} data-tip={problem ?? (shares ? `For ${many(shares)} new shares` : undefined)}
        onClick={() => act(firm === 'line' ? { type: 'linePayIn', id: f.id, amount } : { type: 'companyPayIn', id: f.id, amount })}>Pay in</button>
    </div>
  );
}

/** A dividend out of the treasury now. */
export function ExtraDividend({ game, act, firm, f }: { game: RailGameState; act: Act; firm: FirmKind; f: Firm }) {
  const [want, setWant] = useState<number | null>(null);
  const most = Math.max(0, Math.floor(f.treasury / 1000) * 1000);
  if (!f.shares || most < 1000) return null;
  const amount = Math.min(most, want ?? most);
  const part = yourPart(f);
  return (
    <div className="desk-row money-row">
      <span data-tip="Paid now out of the treasury, besides the half-yearly dividend, on every share alike.">Extra dividend</span>
      <CoinInput min={1000} max={most} step={1000} value={amount} aria-label="Extra dividend" onSum={(n) => setWant(Math.max(0, Math.round(n || 0)))} />
      <button type="button" className="secondary" disabled={amount < 1 || game.finished} data-tip={part < 1 ? `${formatDollars(amount * part)} of it to you` : undefined}
        onClick={() => { act({ type: 'firmDividend', firm, id: f.id, amount }); setWant(null); }}>Pay it</button>
    </div>
  );
}

/** A way out where a treasury is short of a price: pay in the difference. */
export function PutUp({ game, act, co, need }: { game: RailGameState; act: Act; co: IndustryCo | undefined; need: number }) {
  if (!co || co.treasury >= need) return null;
  const short = Math.ceil((need - co.treasury) / 100) * 100;
  const problem = payInProblem(game, 'company', co.id, short);
  return (
    <button type="button" className="link small" disabled={!!problem} data-tip={problem ?? `Its treasury holds ${formatDollars(Math.max(0, co.treasury))}. Pay in the rest from your own cash.`}
      onClick={() => act({ type: 'companyPayIn', id: co.id, amount: short })}>Pay in {formatDollars(short)}</button>
  );
}

const DEALS: Record<ShareDeal, { icon: ActionTile['icon']; title: string; tip: string[]; does: (n: string, sum: string) => string }> = {
  sell: { icon: 'sell', title: 'Sell Some of Yours', tip: ['The money comes to you.', `Private investors pay ${pct(SHARE_BID)} of what a share is worth, less in a panic or if your name is bad.`], does: (n, sum) => `Sell ${n} shares for ${sum}` },
  issue: { icon: 'stock', title: 'Sell New Shares', tip: ['The money goes to the treasury.', 'New shares make your part of the company smaller.'], does: (n, sum) => `Raise ${sum} on ${n} new shares` },
  buy: { icon: 'buy', title: 'Buy Others\' Shares', tip: ['You pay for them and hold them.', `Their holders ask ${pct(SHARE_ASK)} of what a share is worth.`], does: (n, sum) => `Buy ${n} shares for ${sum}` },
  retire: { icon: 'buyin', title: 'Buy In Shares', tip: ['The treasury pays for them and they are canceled.', 'Everyone left holds a larger part.'], does: (n, sum) => `Buy in ${n} shares for ${sum}` },
};

/** The shares of a company or a line: who holds them, what they are worth, and ways to deal in them. */
export function FirmShares({ game, act, firm, f }: { game: RailGameState; act: Act; firm: FirmKind; f: Firm }) {
  const shares = f.shares ?? 0;
  const mine = f.mine ?? 0;
  const { worth, bid, ask } = sharePrices(game, f);
  const each = f.books.slice(-12).reduce((s, b) => s + (b.dividend ?? 0) + (b.others ?? 0), 0) / Math.max(1, shares);
  const others = firm === 'company' ? companiesOf(game).filter((c) => c.id !== f.id) : [];
  const listed = !!f.quote;
  const waits = listed ? null : listingProblem(game, f);
  const tiles: ActionTile[] = [
    ...(['sell', 'issue', 'buy', 'retire'] as ShareDeal[]).filter((d) => d === 'sell' || d === 'issue' || mine < shares).map((deal): ActionTile => {
      const d = DEALS[deal];
      const room = dealRoom(game, f, deal);
      const why = shareQuote(game, firm, f.id, deal, Math.max(1, room));
      return {
        id: deal, icon: d.icon, title: d.title, sub: coin(deal === 'sell' || deal === 'issue' ? bid : ask, 2), tip: bullets(d.tip[0], listed ? 'At the price on the Exchange. A large deal moves it.' : d.tip[1], typeof why === 'string' && why), off: typeof why === 'string',
        body: typeof why === 'string' ? <p className="small quiet">{why}</p> : <DealBody game={game} act={act} firm={firm} f={f} deal={deal} room={room} />,
      };
    }),
    ...(others.length ? [{
      id: 'combine', icon: 'industry' as const, title: 'Join Another', sub: 'Two into one', tip: bullets('Its works, its treasury and its bonds go to another company of yours.', 'Its holders get new shares in that company for what theirs are worth.'),
      body: <Combine game={game} act={act} co={f as IndustryCo} others={others} />,
    }] : []),
  ];
  return (
    <>
      <h4 className="label">Shares<Help topic="companies" /></h4>
      <dl className="fin-tiles">
        {f.quote ? <Tile label="On the Exchange" value={coin(f.quote.price, 2)} sub={`${many(shares)} shares out`} tip="The last price dealt at" /> : <Tile label="Shares out" value={many(shares)} />}
        <Tile label="You hold" value={pct(yourPart(f), yourPart(f) < 1 ? 1 : 0)} sub={many(mine)} />
        <Tile label="Worth a share" value={coin(f.quote?.fair ?? worth, 2)} tip={listed ? 'Its treasury, its plant and a few years of what it earns at these prices, less its bonds. The price on the Exchange follows it.' : 'The company\'s worth over the shares out'} sub={`${formatDollarsCompact(f.quote ? f.quote.fair * shares : firmWorth(game, f))} in all`} />
        <Tile label="Paid a share" value={coin(each, 2)} sub={`${pct(each / Math.max(1, worth), 1)} on its worth`} tip="Dividends over the last 12 months" />
      </dl>
      {listed ? null : <>
        <OwnersBar f={f} yours />
        <p className="quiet small">{waits ? `Not on the Exchange. ${waits}` : 'It goes on the Exchange at the month\'s end.'}</p>
      </>}
      <ActionTiles key={f.id} tiles={tiles} label="Shares" className="works-plant" />
      {listed && <FirmChair game={game} act={act} e={{ key: firmKey(firm, f.id), kind: firm, f, yours: true }} />}
    </>
  );
}

function DealBody({ game, act, firm, f, deal, room }: { game: RailGameState; act: Act; firm: FirmKind; f: Firm; deal: ShareDeal; room: number }) {
  const [want, setWant] = useState(Math.max(1, Math.round(room / 2)));
  const n = Math.max(1, Math.min(room, want));
  const q = shareQuote(game, firm, f.id, deal, n);
  if (typeof q === 'string') return <p className="small quiet">{q}</p>;
  return (
    <>
      <div className="share-slider">
        <input type="range" min={1} max={room} step={1} value={n} aria-label="Shares" onChange={(e) => setWant(Number(e.target.value))} />
        <div className="share-stops quiet small" aria-hidden="true"><span>1</span><span>{many(room)}</span></div>
      </div>
      <dl className="share-sum small">
        <div><dt>Shares</dt><dd><strong>{many(q.shares)}</strong> <span className="quiet">at {coin(q.price, 2)}</span></dd></div>
        <div><dt>You hold</dt><dd>{pct(yourPart(f), 1)} → {pct(q.after.mine / q.after.shares, 1)}</dd></div>
      </dl>
      <WarnLine>{(deal === 'sell' || deal === 'issue') && yourPart(f) > 0.5 && q.after.mine / q.after.shares <= 0.5 && 'With half the shares or less you can be voted out of the chair.'}</WarnLine>
      <button type="button" className="secondary" onClick={() => act({ type: 'firmShares', firm, id: f.id, deal, shares: q.shares })}>{DEALS[deal].does(many(q.shares), formatDollars(q.total))}</button>
    </>
  );
}

function Combine({ game, act, co, others }: { game: RailGameState; act: Act; co: IndustryCo; others: IndustryCo[] }) {
  const [into, setInto] = useState(others[0]!.id);
  const [name, setName] = useState('');
  const [keep, setKeep] = useState<KeepHeads>({});
  const to = others.find((c) => c.id === into) ?? others[0]!;
  const q = useMemo(() => combineQuote(game, co.id, to.id, keep), [game, co.id, to.id, keep]);
  const heads = typeof q === 'string' ? headChoices(co, to, keep) : q.heads;
  const man = (e: Executive) => (e.self ? 'You' : `${e.name}, ${skillWord(e.skill)}`);
  const share = (x: { shares: number; mine: number }) => x.mine / Math.max(1, x.shares);
  return (
    <>
      <label className="desk-row"><span>Joins</span>
        <select value={to.id} onChange={(e) => { setInto(Number(e.target.value)); setKeep({}); }}>{others.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </label>
      <label className="desk-row"><span>Name</span>
        <input value={name} maxLength={48} placeholder={to.name} onChange={(e) => setName(e.target.value)} />
      </label>
      {heads.map((h) => (
        <label key={h.post} className="desk-row"><span data-tip={h.from && h.into ? 'One man keeps the office. The other leaves with half a year\'s pay. The abler one is chosen to start.' : h.from || h.into ? 'Only one of the two companies has a man in this office.' : 'Neither company has a man in this office.'}>{corpLabel('works', h.post)}</span>
          {h.from && h.into ? (
            <select value={h.keep} onChange={(e) => setKeep({ ...keep, [h.post]: e.target.value as Keep })}>
              <option value="into">{man(h.into)}</option>
              <option value="from">{man(h.from)}</option>
            </select>
          ) : <span className="quiet">{h.from ? man(h.from) : h.into ? man(h.into) : 'Vacant'}</span>}
        </label>
      ))}
      {typeof q === 'string' ? <p className="small down">{q}</p> : (
        <dl className="share-sum small">
          <div><dt>You will hold</dt><dd>{pct(share(q.after), 1)}</dd></div>
          <div data-tip={`Directors sit in proportion to the shares. ${to.name} has ${BOARD_SEATS}.`}><dt>Your seats</dt><dd>{q.seats.before.yours} → {q.seats.after.yours} of {BOARD_SEATS}</dd></div>
          <div data-tip="One president, treasurer and counsel for all the works, paid on a scale that grows slower than the works. Average men, a year."><dt>Heads saved</dt><dd>{formatDollars(q.saving)}</dd></div>
          <div data-tip="The men who leave the board, half a year's pay each, out of the treasury"><dt>Officers let go</dt><dd>{formatDollars(q.severance)}</dd></div>
        </dl>
      )}
      <WarnLine>{typeof q !== 'string' && (share(q.after) <= 0.5 && share(to) > 0.5 ? 'With half the shares or less you can be voted out of the chair.' : q.spread > 3 ? `Its president will be spread over ${q.spread} works and does less at each.` : null)}</WarnLine>
      <button type="button" className="secondary" disabled={typeof q === 'string'} onClick={() => act({ type: 'combineCompanies', id: co.id, into: to.id, ...(name.trim() ? { name } : {}), ...(Object.keys(keep).length ? { keep } : {}) })}>Join them</button>
    </>
  );
}

/** Who is to own a new works: a company you have, or a new one with others taking some of the shares. */
export function OwnerRows({ game, cost, demand, co, setCo, stake, setStake }: {
  game: RailGameState; cost: number; demand: number; co?: number; setCo?: (id: number | undefined) => void; stake: number; setStake: (x: number) => void;
}) {
  const mine = companiesOf(game);
  const least = Math.round((1 - demand) * 100);
  const part = Math.max(least, Math.round(stake * 100));
  return (
    <>
      {setCo && mine.length > 0 && (
        <label className="desk-row"><span data-tip="A company you have pays out of its treasury. A new one is paid for by its shareholders.">Owner</span>
          <select value={co ?? ''} onChange={(e) => setCo(e.target.value ? Number(e.target.value) : undefined)}>
            <option value="">A new company</option>
            {mine.map((c) => <option key={c.id} value={c.id}>{c.name}, {formatDollarsCompact(Math.max(0, c.treasury))} in hand</option>)}
          </select>
        </label>
      )}
      {co === undefined && (
        <label className="desk-row own-row"><span data-tip={bullets('Others pay for the rest of the shares and take their part of the dividends.', least >= 100 ? 'No one will come in on this one as things stand.' : `They will take up to ${100 - least}% of this one. The better it should pay and the better your name, the more they take.`, 'You keep more than half.')}>You own</span>
          {least < 100 && <input type="range" min={least} max={100} step={1} value={part} aria-label="Your part of the shares" onChange={(e) => setStake(Number(e.target.value) / 100)} />}
          <strong>{part}%</strong>
          {part < 100 && <span className="quiet small">{formatDollarsCompact(cost * (1 - part / 100))} from others</span>}
        </label>
      )}
    </>
  );
}

/** Pick one of a company's works. */
export function WorksPicker({ works, id, open }: { works: Works[]; id: number; open: (id: number) => void }) {
  if (works.length < 2) return null;
  return (
    <div className="line-calls works-picker" role="radiogroup" aria-label="Works">
      {works.map((w) => <button key={w.id} type="button" role="radio" aria-checked={w.id === id} className={`chip${w.id === id ? ' active' : ''}`} onClick={() => open(w.id)}>{w.name}</button>)}
    </div>
  );
}
