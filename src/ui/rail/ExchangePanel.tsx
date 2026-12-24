import { Fragment, useState, useSyncExternalStore, type ReactNode } from 'react';
import { buyInPrice, coverProblem, SHORT_MARGIN, shortable, shortEquity, shortProblem, shortValue } from '../../sim/rail/street';
import { assetFill, assetIncome, assetProblem, exchangeOf, exchangeWorth, defaulted, fundamentals, GROUPS, INSTRUMENTS, listed, lotWords, quote, weekly, type Exchange, type Fundamentals, type Instrument } from '../../sim/rail/exchange';
import { priceTip } from './whyView';
import { followedMarket, GOOD_LABEL } from '../../sim/rail/regionMarkets';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { formatDollars, formatDollarsCompact } from '../format';
import { Sparkline } from '../Sparkline';
import { Help, Icon, IconButton, type IconName } from './Icons';
import { ColumnOrder, ViewMenu } from './Controls';
import { useTradeSize } from './TradeSize';
import { OrderForm } from './Orders';
import { SchemeDesk } from './SchemeDesk';
import { coin } from '../../sim/rail/money';
import { bondBlocks, listedRoadBonds } from '../../sim/rail/bondBlocks';
import { BOND_LOT, bondsIncome, bondsWorth } from '../../sim/rail/wrecking';
import { heldRoadBonds, OfferingRows, RoadBondRows } from './RailBonds';
import { FirmRows, firmSums, heldFirms, type CompanyPick } from './FirmStocks';
import { listedFirms } from '../../sim/rail/firmMarket';
import { ariaSort, nextSort, sortMark, sortRows, useTableSort, type TableSort } from './tableSort';
import { useColumnWidths } from './colWidths';
import { bullets } from './ActionTiles';

// The Exchange's columns and the player's own views of them, kept like the
// railroad list's: a standard view, and up to eight of the player's making.

interface Ctx {
  i: Instrument;
  x: Exchange;
  price: number;
  lots: number;
  f: Fundamentals;
  /** It has stopped paying. */
  dead: boolean;
}

interface Col {
  label: string;
  tip: string;
  show: (c: Ctx) => ReactNode;
  cls?: (c: Ctx) => string;
  /** What the column sorts by; undefined sorts last either way. */
  sort: (c: Ctx) => number | undefined;
}

const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number) => (n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');
const back = ({ x, i, price }: Ctx, months: number) => {
  const h = x.history[i.id] ?? [];
  // The last entry is this month's close; the one before it is a month back.
  const prev = h.length > months ? h[h.length - 1 - months]! : h[0] ?? price;
  return prev > 0 ? price / prev - 1 : 0;
};
/** A short position in it, if you have one: it counts as a negative holding. */
const shortIn = ({ x, i }: Ctx) => x.short?.[i.id];
const worth = (c: Ctx) => {
  const s = shortIn(c);
  return s ? -s.lots * c.i.lot * c.price : c.lots * c.i.lot * c.price;
};
const gain = (c: Ctx) => {
  const s = shortIn(c);
  return s ? shortEquity(c.x, c.i.id) - s.deposit : worth(c) - (c.x.cost[c.i.id] ?? 0);
};
const gainPct = (c: Ctx) => {
  const s = shortIn(c);
  const cost = s ? s.proceeds : c.x.cost[c.i.id] ?? 0;
  return cost > 0 ? gain(c) / cost : 0;
};
const has = (c: Ctx) => c.lots > 0 || !!shortIn(c);
const none = '';
const dash = '—';
const units = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n.toLocaleString('en-US'));

const COLS = {
  price: { label: 'Price', tip: 'The last quotation', show: ({ i, price }) => quote(i, price), cls: () => 'strong', sort: ({ price }) => price },
  month: { label: 'Month', tip: 'The price against the last month-end', show: (c) => signed(back(c, 1)), cls: (c) => moved(back(c, 1)), sort: (c) => back(c, 1) },
  year: { label: '12 mo', tip: 'The price against a year ago', show: (c) => signed(back(c, 12)), cls: (c) => moved(back(c, 12)), sort: (c) => back(c, 12) },
  chart: { label: 'Chart', tip: 'Month-end prices over two years', show: ({ i, x }) => <Sparkline values={x.history[i.id] ?? []} width={72} height={18} label={`${i.short} price by month`} />, sort: (c) => back(c, 24) },
  pays: { label: 'Pays', tip: 'What it pays in a year, against its price, or when short, what you owe the lender', show: (c) => (c.dead ? 'In default' : c.i.income ? `${shortIn(c) ? 'owe ' : ''}${((c.i.income / c.price) * 100).toFixed(1)}%` : '—'), cls: (c) => (c.dead || (shortIn(c) && c.i.income) ? 'down' : c.i.income ? '' : 'quiet'), sort: (c) => (c.dead ? -1 : c.i.income ? (shortIn(c) ? -1 : 1) * (c.i.income / c.price) : 0) },
  lot: { label: 'A lot', tip: 'What one lot costs at the price', show: ({ i, price }) => formatDollars(i.lot * price), sort: ({ i, price }) => i.lot * price },
  depth: { label: 'Depth', tip: 'Lots that move the price one percent. The bigger, the more you can deal without moving it', show: ({ i }) => i.depth.toLocaleString('en-US'), sort: ({ i }) => i.depth },
  held: { label: 'Lots', tip: 'Lots you hold, or a minus when short', show: (c) => (shortIn(c) ? `−${shortIn(c)!.lots.toLocaleString('en-US')}` : c.lots ? c.lots.toLocaleString('en-US') : none), cls: (c) => (shortIn(c) ? 'down' : ''), sort: (c) => (shortIn(c) ? -shortIn(c)!.lots : c.lots || undefined) },
  value: { label: 'You hold', tip: 'What your lots are worth at the price, or when short, what buying them back would cost', show: (c) => (has(c) ? `${worth(c) < 0 ? '−' : ''}${formatDollars(Math.abs(worth(c)))}` : none), cls: (c) => (worth(c) < 0 ? 'down' : ''), sort: (c) => (has(c) ? worth(c) : undefined) },
  cost: { label: 'Cost', tip: 'What you paid for what you hold, or when short, what the sale brought', show: (c) => (shortIn(c) ? formatDollars(shortIn(c)!.proceeds) : c.lots ? formatDollars(c.x.cost[c.i.id] ?? 0) : none), sort: (c) => (shortIn(c) ? shortIn(c)!.proceeds : c.lots ? c.x.cost[c.i.id] ?? 0 : undefined) },
  gain: { label: 'Gain', tip: 'What your position has gained or lost', show: (c) => (has(c) ? `${Math.abs(gain(c)) < 0.5 ? '' : gain(c) < 0 ? '−' : '+'}${formatDollars(Math.abs(gain(c)))}` : none), cls: (c) => (has(c) ? moved(gainPct(c)) : ''), sort: (c) => (has(c) ? gain(c) : undefined) },
  gainPct: { label: 'Gain %', tip: 'What your position has gained or lost, against what you paid', show: (c) => (has(c) ? signed(gainPct(c)) : none), cls: (c) => (has(c) ? moved(gainPct(c)) : ''), sort: (c) => (has(c) ? gainPct(c) : undefined) },
  revenue: { label: 'Revenue', tip: 'What the company takes in a year (stocks only)', show: ({ f }) => (f.revenue ? formatDollarsCompact(f.revenue) : dash), cls: ({ f }) => (f.revenue ? '' : 'quiet'), sort: ({ f }) => f.revenue || undefined },
  eps: { label: 'EPS', tip: 'Earnings a share over the last year (stocks only)', show: ({ f }) => (f.eps !== undefined ? `${coin(f.eps, 2)}` : dash), cls: ({ f }) => (f.eps !== undefined ? '' : 'quiet'), sort: ({ f }) => f.eps },
  pe: { label: 'P/E', tip: 'The price over a year\'s earnings. The higher, the more costly the stock for what it earns', show: ({ f }) => (f.pe ? f.pe.toFixed(1) : dash), cls: ({ f }) => (f.pe ? '' : 'quiet'), sort: ({ f }) => f.pe || undefined },
  debt: { label: 'Debt', tip: 'The company\'s bonded debt (stocks only)', show: ({ f }) => (f.debt !== undefined ? (f.debt ? formatDollarsCompact(f.debt) : 'None') : dash), cls: ({ f }) => (f.debt !== undefined ? '' : 'quiet'), sort: ({ f }) => f.debt },
  cap: { label: 'Mkt value', tip: 'All the company\'s shares at the price (stocks only)', show: ({ f }) => (f.cap ? formatDollarsCompact(f.cap) : dash), cls: ({ f }) => (f.cap ? '' : 'quiet'), sort: ({ f }) => f.cap || undefined },
  volume: { label: 'Volume', tip: 'Units dealt on the Street this month, by everyone, in shares, bonds, bushels or barrels', show: ({ f }) => units(f.volume), sort: ({ f }) => f.volume },
  income: { label: 'Income', tip: 'What your holding pays you in a year, or when short, what you owe', show: (c) => (shortIn(c) && c.i.income && !c.dead ? `−${formatDollars(shortIn(c)!.lots * c.i.lot * c.i.income)}` : c.lots && c.i.income && !c.dead ? formatDollars(c.lots * c.i.lot * c.i.income) : none), cls: (c) => (shortIn(c) && c.i.income ? 'down' : ''), sort: (c) => (shortIn(c) && c.i.income && !c.dead ? -shortIn(c)!.lots * c.i.lot * c.i.income : c.lots && c.i.income && !c.dead ? c.lots * c.i.lot * c.i.income : undefined) },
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
      save({ views: [...store.views, { id, name: `View ${store.views.length + 1}`, cols: ['price', 'month', 'year', 'pe', 'volume', 'held', 'value', 'gain', 'gainPct'] }], active: id });
    },
    change: (v: ExView) => save({ ...store, views: store.views.map((x) => (x.id === v.id ? v : x)) }),
    remove: (id: string) => save({ views: store.views.filter((x) => x.id !== id), active: EX_STANDARD.id }),
  };
}

/** The wider market: governments, other stocks and the commodity pits, with a desk to deal at under each name. */
export function ExchangePanel({ game, act, mineOnly = false, groups, title = 'The Exchange', onRoad, onCity, onCompany, firmAsked, fill = false }: {
  game: RailGameState; act: (a: RailAction) => void; mineOnly?: boolean; groups?: string[]; title?: string; onRoad?: (id: string) => void;
  onCity?: (id: string) => void; onCompany?: (c: CompanyPick) => void;
  /** An industrial company to open in the list, asked for from elsewhere. */
  firmAsked?: { key: string; at: number };
  /** The only list on its page: it fills the drawer and scrolls under its column titles. */
  fill?: boolean;
}) {
  const shownGroups = groups ? GROUPS.filter((g) => groups.includes(g.id)) : GROUPS;
  const weekly = shownGroups.some((g) => ['agriculture', 'metals', 'energy'].includes(g.id));
  const [open, setOpen] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [scheming, setScheming] = useState(false);
  const lot = useTradeSize();
  const [editing, setEditing] = useState(false);
  const views = useExchangeViews();
  const view = views.view;
  const x = exchangeOf(game);
  // Showing only yours, the railroad bonds you hold count in with the rest.
  const roadsHeld = mineOnly ? heldRoadBonds(game) : [];
  // Industrial companies stand with the stocks, in a group of their own.
  const firms = !shownGroups.some((g) => g.id === 'stock') ? [] : mineOnly ? heldFirms(game) : listedFirms(game);
  const inFirms = mineOnly || firms.length ? firmSums(game) : { value: 0, cost: 0, gain: 0, income: 0 };
  const held = exchangeWorth(game) + (mineOnly ? bondsWorth(game) : 0) + inFirms.value;
  const cost = Object.values(x.cost).reduce((s, c) => s + c, 0) + roadsHeld.reduce((s, id) => s + (game.bondsHeld?.[id]?.cost ?? 0), 0) + inFirms.cost;
  const income = assetIncome(game) + (mineOnly ? bondsIncome(game) : 0) + inFirms.income;
  const span = view.cols.length + 1;
  const [kept, setSort] = useTableSort(SORT_KEY);
  /** Words typed to narrow the table to the names that hold them. */
  const [find, setFind] = useState('');
  const want = find.trim().toLowerCase();
  const roadsNet = worldOf(game).network;
  const found = (...names: (string | undefined)[]) => !want || names.some((n) => n?.toLowerCase().includes(want));
  // A sort on a column the view no longer shows falls back to the listed order.
  const sort: TableSort = kept.key === 'name' || view.cols.includes(kept.key as ExColId) ? kept : { key: null, desc: false };
  const widths = useColumnWidths(WIDTH_KEY);
  const head = (key: string, label: string, cls: string, tip?: string, text = false) => (
    <th key={key} scope="col" className={`${cls} resizable`} aria-sort={ariaSort(sort, key)} {...widths.head(key)}>
      <button type="button" className={`sort${sort.key === key ? ' active' : ''}`} data-tip={tip} onClick={() => setSort(nextSort(sort, key, text, key === 'name'))}>
        {label}{sortMark(sort, key)}
      </button>
      {widths.grip(key, label)}
    </th>
  );
  const [folded, setFolded] = useState<Record<string, boolean>>(loadFolded);
  const fold = (id: string, shut: boolean) => {
    const next = { ...folded, [id]: shut };
    setFolded(next);
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify(next));
    } catch {
      // Lasts for this visit.
    }
  };
  return (
    <section className={`panel exchange${fill ? ' fill-panel' : ''}`}>
      <h2 data-tip={weekly ? (groups ? 'Priced every week' : "Commodities are priced every week, the rest at the month's end") : groups ? "Priced at the month's end" : undefined}>{title}<Help topic="exchange" /></h2>
      {held > 0 ? (
        <p className="quiet small">You hold {formatDollars(held)} here, <span className={held < cost ? 'down' : 'up'}>{signed(cost > 0 ? held / cost - 1 : 0)}</span> on what you paid{income > 0 ? `, paying ${formatDollars(income)} a year` : ''}.</p>
      ) : mineOnly && !Object.keys(x.short ?? {}).length && !firms.length ? <p className="quiet small">You hold nothing here just now.</p> : null}
      <div className="table-bar">
        <ViewMenu views={[EX_STANDARD, ...views.views]} current={view.id} pick={(id) => { views.pick(id); setEditing(false); }}
          onNew={views.views.length < MAX_VIEWS ? () => { views.add(); setEditing(true); } : undefined}
          onEdit={view.id !== EX_STANDARD.id ? () => setEditing(!editing) : undefined} editing={editing} />
        <input type="search" className="table-find" placeholder="Find" aria-label="Find on the Exchange by name" value={find} onChange={(e) => setFind(e.target.value)} />
      </div>
      {editing && view.id !== EX_STANDARD.id && <ViewEditor view={view} change={views.change} remove={() => { views.remove(view.id); setEditing(false); }} />}
      <div className={`scroll ${fill ? 'fill-scroll' : 'capped-scroll'}`}>
        <table {...widths.table(['name', ...view.cols])}>
          <thead>
            <tr>
              {head('name', 'Name', '', 'In listed order, then A to Z, then Z to A', true)}
              {view.cols.map((id) => head(id, col(id).label, id === 'chart' ? '' : 'num', col(id).tip))}
            </tr>
          </thead>
          <tbody>
            {firms.length > 0 && (() => {
              const rows = firms.filter((e) => found(e.f.name, e.f.owner));
              if (!rows.length) return null;
              const mine = heldFirms(game).length;
              const shut = !mineOnly && !want && (folded.industrial ?? false);
              return (
                <Fragment key="industrial">
                  <tr className="kind"><th scope="colgroup" colSpan={span}>
                    <button className="group-toggle" aria-expanded={!shut} data-tip={bullets(`${rows.length} companies that make and carry things${mine ? `, and you hold shares in ${mine}` : ''}.`, 'A company worth $500,000 or more is listed once it has half a year of accounts and a tenth of its shares in other hands.')} onClick={() => fold('industrial', !shut)}>{shut ? '▸' : '▾'} <Icon name="works" /> Industrial companies <span className="quiet small">{rows.length}{mine && !mineOnly ? `, ${mine} held` : ''}</span></button>
                  </th></tr>
                  {!shut && <FirmRows game={game} act={act} cols={view.cols} lot={lot} firms={rows} sort={sort} onCity={onCity} onCompany={onCompany} asked={firmAsked} />}
                </Fragment>
              );
            })()}
            {shownGroups.map((g) => {
              const yours = (i: Instrument) => (x.held[i.id] ?? 0) > 0 || !!x.short?.[i.id];
              const ctx = (i: Instrument): Ctx => ({ i, x, price: x.prices[i.id] ?? i.base, lots: x.held[i.id] ?? 0, f: fundamentals(game, i), dead: defaulted(game, i) });
              // Sorted within each group, so bonds stay with bonds and grain with grain.
              const items = sortRows(INSTRUMENTS.filter((i) => g.has(i) && (mineOnly ? yours(i) : listed(game, i) || yours(i)) && found(i.short, i.name)), sort,
                (i, k) => (k === 'name' ? i.short : col(k as ExColId).sort(ctx(i))));
              // The banking houses' railroad bonds come under the corporate bonds, apart from those on the Exchange.
              const offers = g.id === 'corporate' && !mineOnly && !want ? bondBlocks(game).length : 0;
              // So do the roads' bonds the houses have let go to the brokers, each with a line of its own.
              const roadIds = (g.id !== 'corporate' ? [] : mineOnly ? roadsHeld : listedRoadBonds(game)).filter((id) => found(roadsNet.railroads.get(id)?.short, roadsNet.railroads.get(id)?.name));
              const roads = roadIds.length;
              if (!items.length && !offers && !roads && (want || !(g.id === 'corporate' && !mineOnly && groups))) return null;
              const mine = items.filter(yours).length + (mineOnly ? roads : roadIds.filter((id) => (game.bondsHeld?.[id]?.face ?? 0) >= BOND_LOT).length);
              // A group you hold nothing in stays folded until you open it; showing only yours opens them all.
              const shut = !mineOnly && !want && (folded[g.id] ?? (mine === 0 && !groups));
              return (
              <Fragment key={g.id}>
                <tr className="kind"><th scope="colgroup" colSpan={span}>
                  <button className="group-toggle" aria-expanded={!shut} data-tip={`${g.label}, ${items.length + roads}${mine ? `, ${mine} of them yours` : ''}${offers ? `, and ${offers} banker's ${offers === 1 ? 'offering' : 'offerings'}` : ''}`} onClick={() => fold(g.id, !shut)}>{shut ? '▸' : '▾'} <Icon name={GROUP_ICON[g.id] ?? 'chart'} /> {g.label} <span className="quiet small">{items.length + roads}{mine ? `, ${mine} held` : ''}{offers ? ` · ${offers} offered` : ''}</span></button>
                </th></tr>
                {!shut && items.map((i) => {
                  const c = ctx(i);
                  const isOpen = open === i.id;
                  return (
                    <Fragment key={i.id}>
                      <tr className={`${isOpen ? 'open' : ''}${c.lots > 0 ? ' held' : ''}`} onClick={(e) => { if (!(e.target as HTMLElement).closest('button, a, input, select')) { setOpen(isOpen ? null : i.id); setOrdering(false); setScheming(false); } }}>
                        <th scope="row"><div className="inst-line"><span className="inst-label"><button className="name" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : i.id); setOrdering(false); setScheming(false); }}>{i.short}</button>{x.short?.[i.id] ? <span className="short-tag" data-tip={`You are short ${x.short[i.id]!.lots} ${x.short[i.id]!.lots === 1 ? 'lot' : 'lots'}`}>short {x.short[i.id]!.lots}</span> : null}</span>
                          <TradeButtons game={game} act={act} i={i} lot={lot} extras={false} ordering={ordering} setOrdering={setOrdering} /></div>
                          {isOpen && <TradeButtons game={game} act={act} i={i} lot={lot} extras ordering={ordering} setOrdering={setOrdering} scheming={scheming} setScheming={setScheming} />}</th>
                        {view.cols.map((id) => <td key={id} className={`${id === 'chart' ? '' : 'num'} ${col(id).cls?.(c) ?? ''}`}>{col(id).show(c)}</td>)}
                      </tr>
                      {isOpen && <tr className="desk"><td colSpan={span}><Desk game={game} act={act} i={i} ordering={ordering} scheming={scheming} lot={lot} /></td></tr>}
                    </Fragment>
                  );
                })}
                {!shut && roads > 0 && <RoadBondRows game={game} act={act} cols={view.cols} lot={lot} onRoad={onRoad} sort={sort} ids={roadIds} />}
                {!shut && g.id === 'corporate' && !mineOnly && !want && (offers > 0 || groups) && <OfferingRows game={game} act={act} span={span} onRoad={onRoad} />}
              </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const FOLD_KEY = 'international-finance:rail:exchange-fold';
const SORT_KEY = 'international-finance:rail:exchange-sort';
const WIDTH_KEY = 'international-finance:rail:exchange-widths';
const GROUP_ICON: Record<string, IconName> = { government: 'bonds', corporate: 'bonds', stock: 'stock', agriculture: 'wheat', metals: 'ingot', energy: 'flame' };

/** The groups you have opened or rolled up yourself, kept between visits; the rest follow what you hold. */
function loadFolded(): Record<string, boolean> {
  try {
    const v = JSON.parse(localStorage.getItem(FOLD_KEY) ?? '{}') as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v).filter(([, b]) => typeof b === 'boolean')) as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** Selling short and buying back, under the ordinary buttons. */
function ShortDesk({ game, i }: { game: RailGameState; i: Instrument }) {
  const x = exchangeOf(game);
  const p = x.short?.[i.id];
  const op = x.op?.id === i.id ? x.op : undefined;
  if (!p && !op) return null;
  const gain = p ? shortEquity(x, i.id) - p.deposit : 0;
  return (
    <div className="short-desk">
      <div className="small"><strong>Selling short<Help topic="shortSelling" /></strong></div>
      {p && (
        <div className="small">
          You are short {p.lots.toLocaleString('en-US')} {p.lots === 1 ? 'lot' : 'lots'}, sold for {formatDollars(p.proceeds)}. To buy them back today would cost {formatDollars(shortValue(x, i.id))}:{' '}
          {Math.abs(gain) < 1 ? <span>about even</span> : <span className={gain < 0 ? 'down' : 'up'}>{gain < 0 ? 'a loss' : 'a gain'} of {formatDollars(Math.abs(gain))}</span>}.
          {' '}Your broker holds {formatDollars(p.deposit)} of yours, and buys you in if the price reaches {quote(i, buyInPrice(x, i.id))}.
        </div>
      )}
      {op && <div className="small down">{op.kind === 'raid' ? 'A bear party is at work in it.' : 'Somebody is cornering it.'}</div>}
    </div>
  );
}

/** Buy, sell, and sell all, as on the share list. */
function TradeButtons({ game, act, i, lot, extras, ordering, setOrdering, scheming = false, setScheming }: { game: RailGameState; act: (a: RailAction) => void; i: Instrument; lot: number; extras: boolean; ordering: boolean; setOrdering: (on: boolean) => void; scheming?: boolean; setScheming?: (on: boolean) => void }) {
  const x = exchangeOf(game);
  const mine = x.held[i.id] ?? 0;
  const short = x.short?.[i.id];
  const back = short ? Math.min(lot, short.lots) : 0;
  const none = lot <= 0 ? 'Set how many at the top first' : null;
  const shortWhy = none ?? (shortable(i) ? shortProblem(game, i.id, lot) : 'It cannot be sold short');
  const coverWhy = !short ? 'You are not short of it' : none ?? coverProblem(game, i.id, back);
  const sellN = Math.min(lot, mine);
  const buyWhy = none ?? assetProblem(game, i.id, lot);
  const lots = (n: number) => `${n} ${n === 1 ? 'lot' : 'lots'}`;
  if (extras) return (
    <span className="icon-row trade extras">
      {shortable(i) && <IconButton icon="short" className="sell" disabled={!!shortWhy} label={`Sell ${lots(lot)} of ${i.short} short`}
        tip={shortWhy ?? `Sell ${lots(lot)} short, putting up ${formatDollars(assetFill(game, i.id, -lot) * lot * i.lot ** SHORT_MARGIN)}. Buy them back cheaper later to profit`}
        onClick={() => act({ type: 'sellShort', id: i.id, lots: lot })} />}
      {shortable(i) && <IconButton icon="cover" className="buy" disabled={!!coverWhy} label={`Buy in ${lots(back || lot)}`}
        tip={coverWhy ?? `Buy back ${lots(back)} you sold short, for about ${formatDollars(assetFill(game, i.id, back) * back * i.lot)}`}
        onClick={() => act({ type: 'coverShort', id: i.id, lots: back })} />}
      {shortable(i) && <IconButton icon="coverAll" className="buy" disabled={!short} label="Buy in all"
        tip={short ? `Buy back all ${lots(short.lots)} you sold short` : 'You are not short of it'}
        onClick={() => short && act({ type: 'coverShort', id: i.id, lots: short.lots })} />}
      {listed(game, i) && <IconButton icon="order" className={ordering ? 'on' : ''} label={ordering ? 'Hide the order form' : 'Leave an order'}
        tip={ordering ? 'Hide the order form' : 'Leave a limit, stop or trailing order to buy or sell later'} onClick={() => setOrdering(!ordering)} />}
      {(i.kind === 'stock' || i.kind === 'commodity') && setScheming && <IconButton icon="mask" className={scheming ? 'on' : ''} label={scheming ? 'Hide the schemes' : 'Schemes'}
        tip={scheming ? 'Hide the schemes' : 'A bull pool, painted tape, a bear raid, or a corner'} onClick={() => setScheming(!scheming)} />}
    </span>
  );
  return (
    <span className="icon-row trade">
      <IconButton icon="buy" className="buy" disabled={!!buyWhy} label={`Buy ${lots(lot)} of ${i.short}`}
        tip={buyWhy ?? `Buy ${lots(lot)} for about ${formatDollars(assetFill(game, i.id, lot) * lot * i.lot)}`}
        onClick={() => act({ type: 'tradeAsset', id: i.id, lots: lot })} />
      <IconButton icon="sell" className="sell" disabled={game.finished || mine === 0 || lot <= 0} label={`Sell ${lots(sellN || lot)} of ${i.short}`}
        tip={mine ? `Sell ${lots(sellN)} for about ${formatDollars(assetFill(game, i.id, -sellN) * sellN * i.lot)}` : 'You hold none to sell'}
        onClick={() => act({ type: 'tradeAsset', id: i.id, lots: -sellN })} />
      <IconButton icon="sellAll" className="sell" disabled={game.finished || mine === 0} label={`Sell all ${i.short}`}
        tip={mine ? `Sell all ${lots(mine)} for about ${formatDollars(assetFill(game, i.id, -mine) * mine * i.lot)}` : 'You hold none to sell'}
        onClick={() => act({ type: 'tradeAsset', id: i.id, lots: -mine })} />
    </span>
  );
}

function ViewEditor({ view, change, remove }: { view: ExView; change: (v: ExView) => void; remove: () => void }) {
  const flip = (id: ExColId) => change({ ...view, cols: view.cols.includes(id) ? view.cols.filter((c) => c !== id) : [...view.cols, id] });
  return (
    <div className="view-editor">
      <div className="view-editor-head">
        <label className="small">Name <input type="text" value={view.name} maxLength={24} onChange={(e) => change({ ...view, name: e.target.value })} /></label>
        <button className="link small down" onClick={remove}>Delete this view</button>
      </div>
      <fieldset className="col-picker">
        <legend data-tip="Tick the columns you want, then drag them into order in the row below">Columns</legend>
        <div className="col-group">
          {ALL.map((id) => (
            <label key={id} className="check small" data-tip={col(id).tip}>
              <input type="checkbox" checked={view.cols.includes(id)} onChange={() => flip(id)} /> {col(id).label}
            </label>
          ))}
        </div>
        {view.cols.length > 1 && <ColumnOrder ids={view.cols} label={(id) => col(id as ExColId).label} onOrder={(cols) => change({ ...view, cols: cols as ExColId[] })} />}
      </fieldset>
    </div>
  );
}

function Desk({ game, act, i, ordering, scheming, lot }: { game: RailGameState; act: (a: RailAction) => void; i: Instrument; ordering: boolean; scheming: boolean; lot: number }) {
  const x = exchangeOf(game);
  const mine = x.held[i.id] ?? 0;
  const cost = x.cost[i.id] ?? 0;
  const price = x.prices[i.id] ?? i.base;
  const gained = mine * i.lot * price - cost;
  const f = fundamentals(game, i);
  const follows = followedMarket(game, i.id);
  const why = follows && priceTip(game, follows.good, follows.at);
  return (
    <>
      {scheming && <SchemeDesk game={game} act={act} market="exchange" asset={i.id} />}
      {ordering && listed(game, i) && <OrderForm game={game} act={act} market="exchange" asset={i.id} qty={lot} />}
      <strong>{i.name}</strong>
      <div className="quiet small" data-tip={follows && `Follows the price of ${GOOD_LABEL[follows.good].toLowerCase()} at ${worldOf(game).network.cities.get(follows.at)?.name ?? follows.at}, under Goods${why ? `\n${why}` : ''}`}>{i.blurb}</div>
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
      <dl className="desk-facts small">
        {f.revenue !== undefined && <div><dt>Revenue</dt><dd>{formatDollarsCompact(f.revenue)} a year</dd></div>}
        {f.eps !== undefined && <div><dt>Earnings</dt><dd>{coin(f.eps, 2)} a share</dd></div>}
        {f.eps !== undefined && <div><dt>P/E</dt><dd>{f.pe ? f.pe.toFixed(1) : 'no earnings to speak of'}</dd></div>}
        {f.debt !== undefined && <div><dt>Bonded debt</dt><dd>{f.debt ? formatDollarsCompact(f.debt) : 'None'}</dd></div>}
        {f.cap !== undefined && <div><dt>Market value</dt><dd>{formatDollarsCompact(f.cap)}</dd></div>}
        {i.income ? <div><dt>Yield</dt><dd>{((i.income / price) * 100).toFixed(1)}% at the price</dd></div> : null}
        <div><dt>Dealt this month</dt><dd>{units(f.volume)} {i.unit === 'share' ? 'shares' : `× ${i.unit}`}</dd></div>
      </dl>
      <div className="desk-chart"><Sparkline values={x.history[i.id] ?? []} width={300} height={44} label={`${i.short} price by month, two years`} /></div>
      <ShortDesk game={game} i={i} />
    </>
  );
}
