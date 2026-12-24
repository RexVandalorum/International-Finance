import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  FIRM_LOT, firmAffords, firmBuyInPrice, firmCost, firmCoverProblem, firmDebt, firmDividends, firmEarnings, firmFloat, firmProceeds, firmShortDeposit, firmShortEquity,
  firmShortProblem, firmShortValue, firmTradeProblem, isLine, listedFirms, shortOfFirm, stockOf, type Firm, type FirmEntry,
} from '../../sim/rail/firmMarket';
import { blockPrice, firmCanvassCost, firmMeeting, firmMoveProblem, firmStandCost, firmVotes, type FirmMove } from '../../sim/rail/firmControl';
import { MIN_STAKE_TO_STAND } from '../../sim/rail/control';
import { SIZES, worksLabel } from '../../sim/rail/industry';
import { callRate, marginDown } from '../../sim/rail/margin';
import { coin } from '../../sim/rail/money';
import { buyCost, MONTH_NAMES, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { KIND_SPECS } from '../../sim/rail/shipping';
import { worksIn } from '../../sim/rail/worksCompany';
import { formatDollars, formatDollarsCompact } from '../format';
import { Sparkline } from '../Sparkline';
import { ActionTiles, bullets, type ActionTile } from './ActionTiles';
import { Help, Icon, IconButton } from './Icons';
import { OrderForm } from './Orders';
import { sortRows, type TableSort } from './tableSort';

// Industrial shares in the Exchange's table: a line for each company with the
// same buttons as the railroad list, and under it who owns it, how a meeting
// of its shareholders would go, and what you can do about that.

type Act = (a: RailAction) => void;
/** A company of yours as the Industry drawer knows it. */
export type CompanyPick = `works:${number}` | `line:${number}`;

const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number) => (n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');
const money = (n: number) => `${Math.abs(n) < 0.5 ? '' : n < 0 ? '−' : '+'}${formatDollars(Math.abs(n))}`;
const many = (n: number) => n.toLocaleString('en-US');
const lotsOf = (shares: number) => (shares / FIRM_LOT).toLocaleString('en-US', { maximumFractionDigits: 1 });
const part = (n: number, of: number) => {
  const p = (n / Math.max(1, of)) * 100;
  return p > 0 && p < 1 ? 'under 1%' : `${Math.round(p)}%`;
};
const NO_SIZE = 'Set how many at the top first';

/** Industrial shares you hold or are short of. */
export const heldFirms = (game: RailGameState): FirmEntry[] => listedFirms(game).filter((e) => (e.f.mine ?? 0) > 0 || !!shortOfFirm(game, e.key));

/** What a holding or a short comes to, against what it cost where that is known. */
function standing(game: RailGameState, { f, key }: FirmEntry): { value: number; cost?: number; gain?: number; gainPct?: number } {
  const price = f.quote!.price;
  const s = shortOfFirm(game, key);
  if (s) {
    const gain = firmShortEquity(game, key) - s.deposit;
    return { value: -s.shares * price, cost: s.proceeds, gain, gainPct: s.proceeds > 0 ? gain / s.proceeds : 0 };
  }
  const value = (f.mine ?? 0) * price;
  if (!value || !f.cost) return { value };
  return { value, cost: f.cost, gain: value - f.cost, gainPct: (value - f.cost) / f.cost };
}

/** Your industrial shares together: what they are worth, what those with a known cost cost you, and what they pay. */
export function firmSums(game: RailGameState): { value: number; cost: number; gain: number; income: number } {
  const sum = { value: 0, cost: 0, gain: 0, income: 0 };
  for (const e of heldFirms(game)) {
    if (shortOfFirm(game, e.key)) continue;
    const s = standing(game, e);
    sum.value += s.value;
    sum.cost += s.cost ?? s.value;
    sum.gain += s.gain ?? 0;
    sum.income += (firmDividends(e.f) / e.f.shares!) * (e.f.mine ?? 0);
  }
  return sum;
}

const back = (f: Firm, months: number) => {
  const h = f.quote!.history;
  const prev = h.length > months ? h[h.length - 1 - months]! : h[0] ?? f.quote!.price;
  return prev > 0 ? f.quote!.price / prev - 1 : 0;
};
const revenueOf = (f: Firm) => (f.books as { revenue: number }[]).slice(-12).reduce((s, b) => s + b.revenue, 0);

/** What a column of the Exchange's table sorts a company by. */
function sortValue(game: RailGameState, e: FirmEntry, key: string): number | string | undefined {
  const { f } = e;
  const price = f.quote!.price;
  const shares = f.shares!;
  const s = standing(game, e);
  const held = (f.mine ?? 0) > 0 || !!shortOfFirm(game, e.key);
  switch (key) {
    case 'name': return f.name;
    case 'price': return price;
    case 'month': return back(f, 1);
    case 'year': return back(f, 12);
    case 'chart': return back(f, 24);
    case 'pays': return firmDividends(f) / shares / price;
    case 'lot': return price * FIRM_LOT;
    case 'held': return held ? (shortOfFirm(game, e.key) ? -shortOfFirm(game, e.key)!.shares : f.mine) : undefined;
    case 'value': return held ? s.value : undefined;
    case 'cost': return s.cost;
    case 'gain': return s.gain;
    case 'gainPct': return s.gainPct;
    case 'revenue': return revenueOf(f);
    case 'eps': return firmEarnings(f) / shares;
    case 'pe': return firmEarnings(f) > 0 ? (price * shares) / firmEarnings(f) : undefined;
    case 'debt': return firmDebt(game, f);
    case 'cap': return price * shares;
    case 'income': return held ? (firmDividends(f) / shares) * (f.mine ?? 0) : undefined;
    default: return undefined;
  }
}

/** The last time a company was asked for from elsewhere, so that it opens once and not each time the list is drawn. */
let answered = 0;

/** Listed companies and shipping lines, a row each, in the Exchange's own columns. */
export function FirmRows({ game, act, cols, lot, firms, sort, onCity, onCompany, asked }: {
  game: RailGameState; act: Act; cols: string[]; lot: number; firms: FirmEntry[]; sort: TableSort; onCity?: (id: string) => void; onCompany?: (c: CompanyPick) => void;
  /** One to open, asked for from elsewhere. */
  asked?: { key: string; at: number };
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const wanted = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    if (!asked || asked.at === answered) return;
    answered = asked.at;
    setOpen(asked.key);
    requestAnimationFrame(() => wanted.current?.scrollIntoView({ block: 'center' }));
  }, [asked]);
  return (
    <>
      {sortRows(firms, sort, (e, k) => sortValue(game, e, k)).map((e) => {
        const { f, key } = e;
        const price = f.quote!.price;
        const shares = f.shares!;
        const short = shortOfFirm(game, key);
        const mine = f.mine ?? 0;
        const has = mine > 0 || !!short;
        const s = standing(game, e);
        const each = firmDividends(f) / shares;
        const earns = firmEarnings(f);
        const debt = firmDebt(game, f);
        const cells: Record<string, [ReactNode, string?]> = {
          price: [coin(price, 2), 'strong'],
          month: [signed(back(f, 1)), moved(back(f, 1))],
          year: [signed(back(f, 12)), moved(back(f, 12))],
          chart: [<Sparkline values={f.quote!.history} width={72} height={18} label={`${f.name} price by month`} />],
          pays: [each > 0 ? `${short ? 'owe ' : ''}${((each / price) * 100).toFixed(1)}%` : 'none', each > 0 ? '' : 'quiet'],
          lot: [formatDollars(FIRM_LOT * price)],
          held: [short ? `−${lotsOf(short.shares)}` : mine ? lotsOf(mine) : '', short ? 'down' : ''],
          value: [has ? `${s.value < 0 ? '−' : ''}${formatDollars(Math.abs(s.value))}` : '', s.value < 0 ? 'down' : ''],
          cost: [s.cost !== undefined ? formatDollars(s.cost) : ''],
          gain: [s.gain !== undefined ? money(s.gain) : '', s.gain !== undefined ? moved(s.gainPct ?? 0) : ''],
          gainPct: [s.gainPct !== undefined ? signed(s.gainPct) : '', s.gainPct !== undefined ? moved(s.gainPct) : ''],
          revenue: [formatDollarsCompact(revenueOf(f))],
          eps: [coin(earns / shares, 2), earns < 0 ? 'down' : ''],
          pe: [earns > 0 ? ((price * shares) / earns).toFixed(1) : '—', earns > 0 ? '' : 'quiet'],
          debt: [debt ? formatDollarsCompact(debt) : 'None'],
          cap: [formatDollarsCompact(price * shares)],
          income: [short ? (each > 0 ? `−${formatDollars(each * short.shares)}` : '') : mine && each > 0 ? formatDollars(each * mine) : '', short ? 'down' : ''],
        };
        const isOpen = open === key;
        const toggle = () => { setOpen(isOpen ? null : key); setOrdering(false); };
        return (
          <Fragment key={key}>
            <tr ref={isOpen ? wanted : undefined} className={`${isOpen ? 'open' : ''}${mine > 0 ? ' held' : ''}`} onClick={(ev) => { if (!(ev.target as HTMLElement).closest('button, a, input, select')) toggle(); }}>
              <th scope="row">
                <div className="inst-line">
                  <span className="inst-label">
                    <Chair e={e} />
                    <button className="name" aria-expanded={isOpen} data-tip={f.name} onClick={toggle}>{shortFirmName(f)}</button>
                  </span>
                  <Trades game={game} act={act} e={e} lot={lot} />
                </div>
                {isOpen && <Extras game={game} act={act} e={e} lot={lot} ordering={ordering} setOrdering={setOrdering} />}
              </th>
              {cols.map((k) => <td key={k} className={`${k === 'chart' ? '' : 'num'} ${cells[k]?.[1] ?? ''}`}>{cells[k]?.[0] ?? '—'}</td>)}
            </tr>
            {isOpen && (
              <tr className="desk firm-desk"><td colSpan={cols.length + 1}><div className="offering-fit">
                {ordering && <OrderForm key={`${key}:${short ? 'short' : ''}`} game={game} act={act} market="firm" asset={key} qty={Math.max(FIRM_LOT, Math.min(lot * FIRM_LOT, firmFloat(f)))} />}
                <FirmDesk game={game} act={act} e={e} onCity={onCity} onCompany={onCompany} />
              </div></td></tr>
            )}
          </Fragment>
        );
      })}
    </>
  );
}

const votes = (x: number) => `${(x * 100).toFixed(Math.abs(x - 0.5) < 0.02 ? 1 : 0)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** A firm's name as the list has room for it: Cambria Iron, but Tredegar Co. */
function shortFirmName(f: Firm): string {
  const s = f.name.replace(/^The /, '').replace(/ Company$/, '');
  return s.includes(' ') || s === f.name ? s : `${s} Co.`;
}

/** A works' name in a list of them: Iron furnace, rolling mill. */
const within = (label: string, i: number) => (i > 0 && !label.startsWith('Bessemer') ? label.charAt(0).toLowerCase() + label.slice(1) : label);

/** A hat before the name of a company you run, red while other men are after it, and a gavel where your directors stand for one. */
function Chair({ e: { f, yours } }: { e: FirmEntry }) {
  if (yours) {
    const after = (f.block ?? 0) > 0;
    return <span className={`firm-mark${after ? ' down' : ''}`} data-tip={after ? `You run it. ${cap(f.owner ?? 'Others')} hold ${part(f.block!, f.shares!)} of it and want the chair.` : 'You run it'}><Icon name="tophat" size={13} /></span>;
  }
  return f.stand ? <span className="firm-mark" data-tip={`Your directors stand at its meeting in ${MONTH_NAMES[firmMeeting(f) - 1]}`}><Icon name="meeting" size={13} /></span> : null;
}

/** Buy, sell, and sell all, as on the share list. */
function Trades({ game, act, e, lot }: { game: RailGameState; act: Act; e: FirmEntry; lot: number }) {
  const { f, key, kind } = e;
  const mine = f.mine ?? 0;
  const float = firmFloat(f);
  // Ask for more than the public has, and the button takes what there is.
  const n = Math.min(lot * FIRM_LOT, Math.max(FIRM_LOT, float));
  const buyWhy = lot <= 0 ? NO_SIZE : firmTradeProblem(game, key, 'buy', n);
  const sellN = Math.min(lot * FIRM_LOT, mine);
  const sell = (k: number) => act({ type: 'firmShares', firm: kind, id: f.id, deal: 'sell', shares: k });
  const chair = (k: number) => (e.yours && mine > f.shares! / 2 && mine - k <= f.shares! / 2 ? '. You would hold half or less, and could lose the chair' : '');
  return (
    <span className="icon-row trade">
      <IconButton icon="buy" className="buy" disabled={!!buyWhy} label={`Buy ${many(n)} shares of ${f.name}`}
        tip={buyWhy ?? `Buy ${many(n)} shares for about ${formatDollars(firmCost(game, f, n))}${n < lot * FIRM_LOT ? ', all the public has' : ''}`}
        onClick={() => act({ type: 'firmShares', firm: kind, id: f.id, deal: 'buy', shares: n })} />
      <IconButton icon="sell" className="sell" disabled={game.finished || !sellN} label={`Sell ${many(sellN || lot * FIRM_LOT)} shares of ${f.name}`}
        tip={!mine ? 'You hold none to sell' : lot <= 0 ? NO_SIZE : `Sell ${many(sellN)} shares for about ${formatDollars(firmProceeds(game, f, sellN))}${chair(sellN)}`} onClick={() => sell(sellN)} />
      <IconButton icon="sellAll" className="sell" disabled={game.finished || !mine} label={`Sell all ${f.name}`}
        tip={mine ? `Sell all ${many(mine)} shares for about ${formatDollars(firmProceeds(game, f, mine))}${chair(mine)}` : 'You hold none to sell'} onClick={() => sell(mine)} />
    </span>
  );
}

/** On margin, short, cover, and an order. */
function Extras({ game, act, e, lot, ordering, setOrdering }: { game: RailGameState; act: Act; e: FirmEntry; lot: number; ordering: boolean; setOrdering: (on: boolean) => void }) {
  const { f, key, kind } = e;
  const n = Math.min(lot * FIRM_LOT, Math.max(FIRM_LOT, firmFloat(f)));
  const marginWhy = lot <= 0 ? NO_SIZE : firmTradeProblem(game, key, 'buy', n, true);
  const cost = marginWhy ? 0 : firmCost(game, f, n);
  const m = lot * FIRM_LOT;
  const short = shortOfFirm(game, key);
  const shortWhy = lot <= 0 ? NO_SIZE : firmShortProblem(game, key, m);
  const b = short ? Math.min(m, short.shares) : 0;
  const coverWhy = !short ? 'You are not short of it' : lot <= 0 ? NO_SIZE : firmCoverProblem(game, key, b);
  const cover = (k: number) => formatDollars(buyCost(stockOf(f), k));
  return (
    <span className="icon-row trade extras">
      <IconButton icon="margin" className="buy" disabled={!!marginWhy} label={`Buy ${many(n)} shares on margin`}
        tip={marginWhy ?? `Buy ${many(n)} shares for about ${formatDollars(cost)}, putting up ${Math.round(marginDown(game) * 100)}% and borrowing the rest from your broker. Interest about ${formatDollars((cost * (1 - marginDown(game)) * callRate(game)) / 12)} a month`}
        onClick={() => act({ type: 'firmShares', firm: kind, id: f.id, deal: 'buy', shares: n, margin: true })} />
      <IconButton icon="short" className="sell" disabled={!!shortWhy} label={`Sell ${many(m)} shares short`}
        tip={shortWhy ?? `Sell ${many(m)} borrowed shares, putting up ${formatDollars(firmShortDeposit(f, m))}. Buy them back cheaper later to profit`} onClick={() => act({ type: 'firmShort', firm: kind, id: f.id, shares: m })} />
      <IconButton icon="cover" className="buy" disabled={!!coverWhy} label={`Buy in ${many(b || m)} shares`}
        tip={coverWhy ?? `Buy back ${many(b)} of the shares you sold short, for about ${cover(b)}`} onClick={() => act({ type: 'firmCover', firm: kind, id: f.id, shares: b })} />
      <IconButton icon="coverAll" className="buy" disabled={!short} label="Buy in all"
        tip={short ? `Buy back all ${many(short.shares)} shares you sold short, for about ${cover(short.shares)}` : 'You are not short of it'}
        onClick={() => short && act({ type: 'firmCover', firm: kind, id: f.id, shares: short.shares })} />
      <IconButton icon="order" className={ordering ? 'on' : ''} label={ordering ? 'Hide the order form' : 'Leave an order'}
        tip={ordering ? 'Hide the order form' : 'Leave a limit, stop or trailing order to buy or sell later'} onClick={() => setOrdering(!ordering)} />
    </span>
  );
}

/** What a listed company is, how it stands, who owns it, and the fight for its chair. */
function FirmDesk({ game, act, e, onCity, onCompany }: { game: RailGameState; act: Act; e: FirmEntry; onCity?: (id: string) => void; onCompany?: (c: CompanyPick) => void }) {
  const { f, key, yours } = e;
  const price = f.quote!.price;
  const shares = f.shares!;
  const earns = firmEarnings(f);
  const paid = firmDividends(f);
  const debt = firmDebt(game, f);
  const short = shortOfFirm(game, key);
  const s = standing(game, e);
  const works = isLine(f) ? [] : worksIn(game, f.id);
  const page: CompanyPick | undefined = !yours ? undefined : isLine(f) ? `line:${f.id}` : works[0] && `works:${works[0].id}`;
  return (
    <>
      <strong>{page && onCompany ? <button type="button" className="link" onClick={() => onCompany(page)}>{f.name}</button> : f.name}</strong>
      <div className="small">
        {isLine(f) ? <>{KIND_SPECS[f.kind].label}, {f.fleet.length} {f.fleet.length === 1 ? 'vessel' : 'vessels'}, from <Town game={game} id={f.home} onCity={onCity} /></>
          : works.map((w, i) => <Fragment key={`${w.kind}-${w.id}`}>{i > 0 && ', '}{within(worksLabel(w.kind, game.year, game.scenarioId, w.plant), i)} at <Town game={game} id={w.city} onCity={onCity} /> <span className="quiet">({w.building > 0 ? 'building' : SIZES[w.size]!.label.toLowerCase()})</span></Fragment>)}
      </div>
      <dl className="desk-facts small">
        <div data-tip="Cleared over the last 12 months, after coupons"><dt>Earnings</dt><dd>{formatDollarsCompact(earns)} a year</dd></div>
        <div><dt>P/E</dt><dd>{earns > 0 ? ((price * shares) / earns).toFixed(1) : 'no earnings to speak of'}</dd></div>
        <div data-tip={`${coin(paid / shares, 2)} a share over the last 12 months`}><dt>Yield</dt><dd>{paid > 0 ? `${((paid / shares / price) * 100).toFixed(1)}%` : 'none'}</dd></div>
        <div data-tip="Its treasury, its plant and a few years of what it earns, less its bonds"><dt>Worth a share</dt><dd>{coin(f.quote!.fair, 2)}</dd></div>
        <div><dt>{f.treasury < 0 ? 'Notes' : 'Treasury'}</dt><dd className={f.treasury < 0 ? 'down' : ''}>{formatDollarsCompact(Math.abs(f.treasury))}</dd></div>
        <div><dt>Bonds</dt><dd>{debt ? formatDollarsCompact(debt) : 'None'}</dd></div>
        <div><dt>Shares out</dt><dd>{many(shares)}</dd></div>
        <div><dt>Market value</dt><dd>{formatDollarsCompact(price * shares)}</dd></div>
      </dl>
      <div className="desk-chart"><Sparkline values={f.quote!.history} width={300} height={44} label={`${f.name} price by month, two years`} /></div>
      {short && (
        <div className="short-desk small">
          <strong>Selling short<Help topic="shortSelling" /></strong>
          <div>You are short {many(short.shares)} shares, sold for {formatDollars(short.proceeds)}. To buy them back today would cost {formatDollars(firmShortValue(game, key))}, <span className={moved(s.gainPct ?? 0)}>{(s.gain ?? 0) < 0 ? 'a loss' : 'a gain'} of {formatDollars(Math.abs(s.gain ?? 0))}</span>.
            Your broker buys you in if the price reaches {coin(firmBuyInPrice(game, key), 2)}.</div>
        </div>
      )}
      <FirmChair game={game} act={act} e={e} />
    </>
  );
}

function Town({ game, id, onCity }: { game: RailGameState; id: string; onCity?: (id: string) => void }) {
  const name = worldOf(game).network.cities.get(id)?.name ?? id;
  return onCity ? <button type="button" className="link" onClick={() => onCity(id)}>{name}</button> : <>{name}</>;
}

/** Who holds a company's shares: you, the men with a block, and the public. */
export function OwnersBar({ f, yours }: { f: Firm; yours: boolean }) {
  const shares = f.shares ?? 1;
  const mine = f.mine ?? 0;
  const block = f.block ?? 0;
  const public_ = Math.max(0, shares - mine - block);
  const pc = (n: number) => `${((n / shares) * 100).toFixed(2)}%`;
  return (
    <div className="owners">
      <div className="holders" role="img" aria-label={`You hold ${part(mine, shares)}${block ? `, ${f.owner ?? 'others'} ${part(block, shares)}` : ''}, and the public ${part(public_, shares)}`}>
        <span style={{ width: pc(mine) }} /><b style={{ width: pc(block) }} /><i />
      </div>
      <ul className="plain owners-key small">
        <li className="you" data-tip={`${many(mine)} of ${many(shares)} shares`}>You {part(mine, shares)}</li>
        {block > 0 && <li className="block" data-tip={bullets(`${many(block)} shares`, yours ? 'They want your chair.' : 'They run it.')}>{cap(f.owner ?? 'Others')} {part(block, shares)}</li>}
        <li className="public" data-tip={`${many(public_)} shares in the public's hands`}>Public {part(public_, shares)}</li>
      </ul>
    </div>
  );
}

/** The owners of a listed company, how a meeting would go today, and your moves for its chair. */
export function FirmChair({ game, act, e }: { game: RailGameState; act: Act; e: FirmEntry }) {
  const { f, key, kind, yours } = e;
  const mine = f.mine ?? 0;
  const shares = f.shares!;
  const block = f.block ?? 0;
  const safe = yours && mine > shares / 2;
  // Before you have put anyone up, it shows how they would do.
  const could = !yours && !f.stand && mine >= shares * MIN_STAKE_TO_STAND;
  const v = firmVotes(game, could ? { f: { ...f, stand: true }, yours } : e);
  const month = MONTH_NAMES[firmMeeting(f) - 1]!;
  const cast = Math.max(1, v.yours + v.theirs);
  const move = (m: FirmMove) => act({ type: 'firmMove', firm: kind, id: f.id, move: m });
  const go = (m: FirmMove, label: string) => <button type="button" className="secondary" onClick={() => move(m)}>{label}</button>;
  const tile = (m: FirmMove, t: Omit<ActionTile, 'id' | 'body'>, label: string, lines: ReactNode): ActionTile => {
    const why = firmMoveProblem(game, key, m);
    return { id: m, ...t, tip: bullets(t.tip, why), off: !!why, body: <>{lines}{why ? <p className="small quiet">{why}</p> : go(m, label)}</> };
  };
  const tiles: ActionTile[] = [];
  if (!yours && mine > shares / 2) tiles.push(tile('take', { icon: 'meeting', title: 'Take the Chair', sub: 'Now', tip: 'You hold more than half, so you may call a meeting at once.' }, 'Take the chair', null));
  else if (!yours && !f.stand) tiles.push(tile('stand', { icon: 'meeting', title: 'Put Up Directors', sub: coin(firmStandCost(game)), tip: `Your men stand at the ${month} meeting, and whoever carries the votes runs the company.` }, `Put them up for ${coin(firmStandCost(game))}`, null));
  else if (!yours) tiles.push({ ...tile('withdraw', { icon: 'meeting', title: 'Directors Standing', sub: month, tip: 'Your men stand at the next meeting.' }, 'Withdraw them', null), done: true });
  if (block > 0) {
    const b = blockPrice(game, e);
    const after = mine + b.shares;
    tiles.push(tile('block', { icon: 'buyin', title: yours ? 'Buy Them Out' : 'Buy Their Block', sub: formatDollarsCompact(b.total), tip: `${cap(f.owner ?? 'They')} sell their ${many(b.shares)} shares together, for more than the market.${yours ? '' : ' You take their place in the chair.'}` }, `Buy ${many(b.shares)} shares for ${formatDollars(b.total)}`,
      <dl className="share-sum small">
        <div><dt>Price</dt><dd><strong>{coin(b.price, 2)}</strong> <span className="quiet">against {coin(f.quote!.price, 2)} on the Exchange</span></dd></div>
        <div><dt>You hold</dt><dd>{part(mine, shares)} → {part(after, shares)}{yours ? '' : ', and the chair with it'}</dd></div>
      </dl>));
  }
  if ((yours && !safe) || f.stand) tiles.push({ ...tile('canvass', { icon: 'agents', title: 'Canvass', sub: f.canvassed ? 'Done' : coin(firmCanvassCost(f)), tip: 'Send men round the small shareholders before the meeting. It turns some of them to your side.' }, `Send them for ${coin(firmCanvassCost(f))}`, null), done: !!f.canvassed });
  if (!yours && !(mine > shares / 2)) tiles.push(halfTile(game, act, e));
  return (
    <div className="firm-chair">
      <h4 className="label">Who Runs It<Help topic="companyVotes" /></h4>
      <OwnersBar f={f} yours={yours} />
      <p className="small">
        {safe ? 'You hold more than half, so nobody can put you out.'
          : <>
            <span data-tip={bullets('Its shareholders meet once a year.', 'The public votes some of its shares, mostly for the men in charge while the company earns and pays.', v.reasons.length > 0 && `They are cooling because ${v.reasons.join(', and ')}.`)}>Meets in {month}</span>
            {yours || f.stand || could ? <>. Today {yours ? 'you' : could ? 'directors of yours' : 'your directors'} would <span className={v.chair ? 'up' : 'down'}>{v.chair ? 'win' : 'lose'}</span> by {votes(Math.max(v.yours, v.theirs) / cast)} of the votes to {votes(Math.min(v.yours, v.theirs) / cast)}</> : null}.
          </>}
      </p>
      {!game.finished && <ActionTiles key={key} tiles={tiles} label="The chair" className="works-plant" />}
    </div>
  );
}

/** How far you are from half the shares, and what the rest would cost on the Exchange. */
function halfTile(game: RailGameState, act: Act, e: FirmEntry): ActionTile {
  const { f } = e;
  const need = Math.floor(f.shares! / 2) + 1 - (f.mine ?? 0);
  const float = firmFloat(f);
  const n = Math.min(need, float);
  const enough = need <= float;
  const cost = n > 0 ? firmCost(game, f, n) : 0;
  const can = n > 0 ? firmAffords(game, f, game.cash, n) : 0;
  return {
    id: 'half', icon: 'stock', title: 'Buy to Half', sub: enough ? formatDollarsCompact(cost) : 'Too few sold', off: !enough,
    tip: bullets('With more than half the shares you can take the chair without a vote.', !enough && `The public has only ${many(float)} shares, and you need ${many(need)}.`),
    body: !enough ? <p className="small quiet">The public has only {many(float)} shares, and you need {many(need)}.</p> : <>
      <p className="small">You need {many(need)} more shares. Bought at once they would cost about {formatDollars(cost)}, or {coin(cost / n, 2)} each, as your buying runs the price up. Spread over some months they come cheaper.</p>
      <button type="button" className="secondary" disabled={can < 1} onClick={() => act({ type: 'firmShares', firm: e.kind, id: f.id, deal: 'buy', shares: can })}>{can >= n ? `Buy ${many(n)} shares` : can > 0 ? `Buy ${many(can)}, all you can pay for` : 'You have not the cash'}</button>
    </>,
  };
}
