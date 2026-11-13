import { Fragment, useState, useSyncExternalStore, type ReactNode } from 'react';
import { assetFill, assetIncome, assetProblem, exchangeOf, exchangeWorth, INSTRUMENTS, KIND_LABEL, KIND_ORDER, lotWords, quote, weekly, type Exchange, type Instrument } from '../../sim/rail/exchange';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { formatDollars } from '../format';
import { Sparkline } from '../Sparkline';
import { Help } from './Icons';

// The Exchange's columns and the player's own views of them, kept like the
// railroad list's: a standard view, and up to eight of the player's making.

interface Ctx {
  i: Instrument;
  x: Exchange;
  price: number;
  lots: number;
}

interface Col {
  label: string;
  tip: string;
  show: (c: Ctx) => ReactNode;
  cls?: (c: Ctx) => string;
}

const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number) => (n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');
const back = ({ x, i, price }: Ctx, months: number) => {
  const h = x.history[i.id] ?? [];
  // The last entry is this month's close; the one before it is a month back.
  const prev = h.length > months ? h[h.length - 1 - months]! : h[0] ?? price;
  return prev > 0 ? price / prev - 1 : 0;
};
const worth = ({ i, price, lots }: Ctx) => lots * i.lot * price;
const gain = (c: Ctx) => worth(c) - (c.x.cost[c.i.id] ?? 0);
const gainPct = (c: Ctx) => {
  const cost = c.x.cost[c.i.id] ?? 0;
  return cost > 0 ? gain(c) / cost : 0;
};
const none = '';

const COLS = {
  price: { label: 'Price', tip: 'The last quotation', show: ({ i, price }) => quote(i, price), cls: () => 'strong' },
  month: { label: 'Month', tip: 'The price against the last month-end', show: (c) => signed(back(c, 1)), cls: (c) => moved(back(c, 1)) },
  year: { label: '12 mo', tip: 'The price against a year ago', show: (c) => signed(back(c, 12)), cls: (c) => moved(back(c, 12)) },
  chart: { label: 'Chart', tip: 'Month-end prices over two years', show: ({ i, x }) => <Sparkline values={x.history[i.id] ?? []} width={72} height={18} label={`${i.short} price by month`} /> },
  pays: { label: 'Pays', tip: 'What it pays in a year, against its price', show: ({ i, price }) => (i.income ? `${((i.income / price) * 100).toFixed(1)}%` : '—'), cls: ({ i }) => (i.income ? '' : 'quiet') },
  lot: { label: 'A lot', tip: 'What one lot costs at the price', show: ({ i, price }) => formatDollars(i.lot * price) },
  depth: { label: 'Depth', tip: 'Lots that move the price one per cent: the bigger, the more you can deal without moving it', show: ({ i }) => i.depth.toLocaleString('en-US') },
  held: { label: 'Lots', tip: 'Lots you hold', show: ({ lots }) => (lots ? lots.toLocaleString('en-US') : none) },
  value: { label: 'You hold', tip: 'What your lots are worth at the price', show: (c) => (c.lots ? formatDollars(worth(c)) : none) },
  cost: { label: 'Cost', tip: 'What you paid for what you hold', show: (c) => (c.lots ? formatDollars(c.x.cost[c.i.id] ?? 0) : none) },
  gain: { label: 'Gain', tip: 'What your position has gained or lost, in dollars', show: (c) => (c.lots ? `${Math.abs(gain(c)) < 0.5 ? '' : gain(c) < 0 ? '−' : '+'}${formatDollars(Math.abs(gain(c)))}` : none), cls: (c) => (c.lots ? moved(gain(c) / Math.max(1, c.x.cost[c.i.id] ?? 1)) : '') },
  gainPct: { label: 'Gain %', tip: 'What your position has gained or lost, against what you paid', show: (c) => (c.lots ? signed(gainPct(c)) : none), cls: (c) => (c.lots ? moved(gainPct(c)) : '') },
  income: { label: 'Income', tip: 'What your holding pays you in a year', show: ({ i, lots }) => (lots && i.income ? formatDollars(lots * i.lot * i.income) : none) },
} satisfies Record<string, Col>;

export type ExColId = keyof typeof COLS;
const ALL = Object.keys(COLS) as ExColId[];
const col = (id: ExColId): Col => COLS[id];

export interface ExView {
  id: string;
  name: string;
  cols: ExColId[];
}

export const EX_STANDARD: ExView = { id: 'standard', name: 'Standard', cols: ['price', 'month', 'pays', 'value', 'gainPct'] };
const MAX_VIEWS = 8;
const KEY = 'international-finance:rail:exchange-views';

interface Store {
  views: ExView[];
  active: string;
}

function load(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null;
    if (raw && Array.isArray(raw.views)) {
      const views = raw.views
        .filter((v) => v && typeof v.id === 'string' && v.id !== EX_STANDARD.id)
        .slice(0, MAX_VIEWS)
        .map((v) => ({ id: v.id, name: String(v.name || 'My view').slice(0, 24), cols: [...new Set((Array.isArray(v.cols) ? v.cols : []).filter((c): c is ExColId => c in COLS))] }));
      return { views, active: views.some((v) => v.id === raw.active) ? raw.active : EX_STANDARD.id };
    }
  } catch {
    // Nothing kept: the standard view alone.
  }
  return { views: [], active: EX_STANDARD.id };
}

let store = load();
const listeners = new Set<() => void>();
function save(s: Store): void {
  store = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Lasts for this visit.
  }
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function useExchangeViews() {
  const s = useSyncExternalStore(subscribe, () => store);
  return {
    views: s.views,
    view: s.views.find((v) => v.id === s.active) ?? EX_STANDARD,
    pick: (id: string) => save({ ...store, active: id }),
    add: () => {
      const id = `x${Date.now().toString(36)}`;
      save({ views: [...store.views, { id, name: `View ${store.views.length + 1}`, cols: ['price', 'month', 'year', 'chart', 'held', 'value', 'gain', 'gainPct'] }], active: id });
    },
    change: (v: ExView) => save({ ...store, views: store.views.map((x) => (x.id === v.id ? v : x)) }),
    remove: (id: string) => save({ views: store.views.filter((x) => x.id !== id), active: EX_STANDARD.id }),
  };
}

/** The wider market: governments, other stocks and the commodity pits, with a desk to deal at under each name. */
export function ExchangePanel({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [lots, setLots] = useState(1);
  const [editing, setEditing] = useState(false);
  const views = useExchangeViews();
  const view = views.view;
  const x = exchangeOf(game);
  const held = exchangeWorth(game);
  const cost = Object.values(x.cost).reduce((s, c) => s + c, 0);
  const income = assetIncome(game);
  const span = view.cols.length + 1;
  return (
    <section className="panel exchange">
      <h2>The Exchange<Help topic="exchange" /></h2>
      <p className="quiet small">
        {held > 0 ? <>You hold {formatDollars(held)} here, <span className={held < cost ? 'down' : 'up'}>{signed(cost > 0 ? held / cost - 1 : 0)}</span> on what you paid{income > 0 ? `, paying ${formatDollars(income)} a year` : ''}. </> : ''}
        Commodities are priced every week, the rest at the month's end. Click a name to deal in it.
      </p>
      <div className="view-bar" role="group" aria-label="Views of the Exchange">
        <span className="label">View</span>
        {[EX_STANDARD, ...views.views].map((v) => (
          <button key={v.id} className={v.id === view.id ? 'chip active' : 'chip'} aria-pressed={v.id === view.id} onClick={() => { views.pick(v.id); setEditing(false); }}>{v.name}</button>
        ))}
        {views.views.length < MAX_VIEWS && <button className="link small" data-tip="Make a view of your own and choose its columns" onClick={() => { views.add(); setEditing(true); }}>+ New view</button>}
        {view.id !== EX_STANDARD.id && <button className="link small" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Edit this view'}</button>}
      </div>
      {editing && view.id !== EX_STANDARD.id && <ViewEditor view={view} change={views.change} remove={() => { views.remove(view.id); setEditing(false); }} />}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              {view.cols.map((id) => <th key={id} scope="col" className={id === 'chart' ? '' : 'num'} data-tip={col(id).tip}>{col(id).label}</th>)}
            </tr>
          </thead>
          <tbody>
            {KIND_ORDER.map((kind) => (
              <Fragment key={kind}>
                <tr className="kind"><th scope="colgroup" colSpan={span}>{KIND_LABEL[kind]}</th></tr>
                {INSTRUMENTS.filter((i) => i.kind === kind).map((i) => {
                  const c: Ctx = { i, x, price: x.prices[i.id] ?? i.base, lots: x.held[i.id] ?? 0 };
                  const isOpen = open === i.id;
                  return (
                    <Fragment key={i.id}>
                      <tr className={`${isOpen ? 'open' : ''}${c.lots > 0 ? ' held' : ''}`}>
                        <th scope="row"><button className="name" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : i.id); setLots(1); }}>{i.short}</button></th>
                        {view.cols.map((id) => <td key={id} className={`${id === 'chart' ? '' : 'num'} ${col(id).cls?.(c) ?? ''}`}>{col(id).show(c)}</td>)}
                      </tr>
                      {isOpen && <tr className="desk"><td colSpan={span}><Desk game={game} act={act} i={i} lots={lots} setLots={setLots} /></td></tr>}
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ViewEditor({ view, change, remove }: { view: ExView; change: (v: ExView) => void; remove: () => void }) {
  const flip = (id: ExColId) => change({ ...view, cols: view.cols.includes(id) ? view.cols.filter((c) => c !== id) : [...view.cols, id] });
  const move = (id: ExColId, by: -1 | 1) => {
    const at = view.cols.indexOf(id);
    const cols = [...view.cols];
    cols.splice(at, 1);
    cols.splice(at + by, 0, id);
    change({ ...view, cols });
  };
  return (
    <div className="view-editor">
      <div className="view-editor-head">
        <label className="small">Name <input type="text" value={view.name} maxLength={24} onChange={(e) => change({ ...view, name: e.target.value })} /></label>
        <button className="link small down" onClick={remove}>Delete this view</button>
      </div>
      <fieldset className="col-picker">
        <legend>Columns</legend>
        <p className="quiet small">Tick the columns you want, then move them left and right in the row below.</p>
        <div className="col-group">
          {ALL.map((id) => (
            <label key={id} className="check small" data-tip={col(id).tip}>
              <input type="checkbox" checked={view.cols.includes(id)} onChange={() => flip(id)} /> {col(id).label}
            </label>
          ))}
        </div>
        {view.cols.length > 1 && (
          <ol className="col-order" aria-label="Order of the columns, left to right">
            {view.cols.map((id, k) => (
              <li key={id}>
                <button aria-label={`Move ${col(id).label} left`} disabled={k === 0} onClick={() => move(id, -1)}>◂</button>
                <span>{col(id).label}</span>
                <button aria-label={`Move ${col(id).label} right`} disabled={k === view.cols.length - 1} onClick={() => move(id, 1)}>▸</button>
              </li>
            ))}
          </ol>
        )}
      </fieldset>
    </div>
  );
}

function Desk({ game, act, i, lots, setLots }: { game: RailGameState; act: (a: RailAction) => void; i: Instrument; lots: number; setLots: (n: number) => void }) {
  const x = exchangeOf(game);
  const mine = x.held[i.id] ?? 0;
  const cost = x.cost[i.id] ?? 0;
  const price = x.prices[i.id] ?? i.base;
  const n = Math.max(1, Math.floor(lots) || 1);
  const buyAt = assetFill(game, i.id, n);
  const sellAt = assetFill(game, i.id, -n);
  const buyWhy = assetProblem(game, i.id, n);
  const sellWhy = assetProblem(game, i.id, -n);
  const gained = mine * i.lot * price - cost;
  return (
    <>
      <strong>{i.name}</strong>
      <div className="quiet small">{i.blurb}</div>
      <div className="small">
        Priced for each {i.unit}{weekly(i) ? ', every week' : ''}. A lot is {lotWords(i)}, {formatDollars(i.lot * price)} at today's price.
        {i.income ? ` Pays ${quote(i, i.income)} a year on each, half in June and half in December.` : ''}
      </div>
      {mine > 0 && (
        <div className="small">
          You hold {mine.toLocaleString('en-US')} {mine === 1 ? 'lot' : 'lots'}, bought for {formatDollars(cost)} and worth {formatDollars(mine * i.lot * price)}:{' '}
          <span className={gained < 0 ? 'down' : 'up'}>{gained < 0 ? 'a loss' : 'a gain'} of {formatDollars(Math.abs(gained))}, {signed(cost > 0 ? gained / cost : 0)}</span>.
        </div>
      )}
      <div className="desk-chart"><Sparkline values={x.history[i.id] ?? []} width={300} height={44} label={`${i.short} price by month, two years`} /></div>
      <div className="desk-row">
        <label>Lots <input type="number" min={1} step={1} value={lots} onChange={(e) => setLots(Number(e.target.value))} /></label>
        <button disabled={!!buyWhy} title={buyWhy ?? undefined} onClick={() => act({ type: 'tradeAsset', id: i.id, lots: n })}>Buy for {formatDollars(buyAt * n * i.lot)}</button>
        <button className="secondary" disabled={!!sellWhy} title={sellWhy ?? undefined} onClick={() => act({ type: 'tradeAsset', id: i.id, lots: -n })}>Sell for {formatDollars(sellAt * n * i.lot)}</button>
        <button className="secondary" disabled={mine === 0 || !!assetProblem(game, i.id, -mine)} onClick={() => act({ type: 'tradeAsset', id: i.id, lots: -mine })}>Sell all{mine > 0 ? ` ${mine} for ${formatDollars(assetFill(game, i.id, -mine) * mine * i.lot)}` : ''}</button>
      </div>
      {buyWhy && sellWhy && <div className="quiet small">{buyWhy}</div>}
    </>
  );
}
