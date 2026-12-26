import { creditReport } from '../../sim/rail/credit';
import { useSyncExternalStore, type ReactNode } from 'react';
import { controllerName, publicShares } from '../../sim/rail/control';
import { routeMiles, type Network } from '../../sim/rail/network';
import { averageCost, dividendIncome, earningsPerShare, floatingDebt, operatingRatio, trailing, type CompanyState, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { callsYou, onBoard } from '../../sim/rail/board';
import type { Railroad } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { coin } from '../../sim/rail/money';
import { fortuneOf, openBooksOf, OfficeDoor } from './officeDoor';
import { railShortEquity, railShortOf } from '../../sim/rail/railShort';

// The columns the share list can show, and the views a player makes of them.
// The standard view is the list as it always was. A custom view names its own
// columns, may have a second set that shows when it is expanded, and says
// whether expanding scrolls sideways or covers the screen.

export interface ColCtx {
  game: RailGameState;
  network: Network;
  r: Railroad;
  c: CompanyState;
  /** For the columns that hold a control, such as the meeting box. */
  act?: (a: RailAction) => void;
}

export interface Col {
  label: string;
  /** What the figure is, for the picker and the header's tooltip. */
  tip: string;
  /** What the column sorts on. */
  value: (x: ColCtx) => number | string;
  show: (x: ColCtx) => ReactNode;
  cls?: (x: ColCtx) => string;
  /** Words, not figures: set left and sorted A to Z first. */
  text?: boolean;
  /** Smaller is better, so the first click sorts upward. */
  lowFirst?: boolean;
}

const held = (x: ColCtx) => x.game.holdings[x.r.id] ?? 0;
const back = (c: CompanyState, months: number) => {
  const h = c.priceHistory;
  const prev = h.length > months ? h[h.length - 1 - months]! : h[0] ?? c.price;
  return prev ? (c.price - prev) / prev : 0;
};
const moved = (n: number) => (n > 0.0001 ? 'up' : n < -0.0001 ? 'down' : 'quiet');
const signed = (n: number) => `${n >= 0 ? '+' : ''}${formatPct(n)}`;
const big = (n: number) => (Math.abs(n) >= 1_000_000 ? formatDollarsCompact(n) : formatDollars(n));
const dash = '–';
/** Your gain on a road: on the shares you hold at what you paid, or on a short at what it sold for. */
const gainOf = (x: ColCtx): number | undefined => {
  const s = railShortOf(x.game, x.r.id);
  if (s) return railShortEquity(x.game, x.r.id) - s.deposit;
  const avg = averageCost(x.game, x.r.id);
  return held(x) > 0 && avg !== undefined ? held(x) * (x.c.price - avg) : undefined;
};
const gainPctOf = (x: ColCtx): number | undefined => {
  const s = railShortOf(x.game, x.r.id);
  if (s) return s.proceeds > 0 ? (railShortEquity(x.game, x.r.id) - s.deposit) / s.proceeds : undefined;
  const avg = averageCost(x.game, x.r.id);
  return held(x) > 0 && avg ? x.c.price / avg - 1 : undefined;
};
const debt = (c: CompanyState) => c.bonds + floatingDebt(c);

export const COLS = {
  price: { label: 'Price', tip: 'The last sale, a share', value: ({ c }) => c.price, show: ({ c }) => `${coin(c.price, 2)}`, cls: () => 'strong' },
  change: { label: '1 mo', tip: 'The price against a month ago', value: ({ c }) => back(c, 1), show: ({ c }) => (c.priceHistory.length > 1 ? signed(back(c, 1)) : dash), cls: ({ c }) => moved(back(c, 1)) },
  year: { label: '12 mo', tip: 'The price against a year ago', value: ({ c }) => back(c, 12), show: ({ c }) => (c.priceHistory.length > 1 ? signed(back(c, 12)) : dash), cls: ({ c }) => moved(back(c, 12)) },
  trend: { label: 'Chart', tip: 'The price over the last two years', value: ({ c }) => back(c, 24), show: ({ c, r }) => <Sparkline values={c.priceHistory.slice(-24)} width={72} height={18} label={`${r.short} share price`} /> },
  held: { label: 'You hold', tip: 'Shares you own', value: (x) => held(x), show: (x) => (held(x) ? held(x).toLocaleString('en-US') : dash) },
  value: { label: 'Value', tip: 'Your shares at the market', value: (x) => held(x) * x.c.price, show: (x) => (held(x) ? <OfficeDoor to={fortuneOf('shares', x.r.id)}>{big(held(x) * x.c.price)}</OfficeDoor> : dash) },
  gain: { label: 'Gain', tip: 'What your shares have gained or lost on what you paid, or when short, on what the sale brought', value: (x) => gainOf(x) ?? 0, show: (x) => (gainOf(x) === undefined ? dash : `${gainOf(x)! < 0 ? '−' : '+'}${big(Math.abs(gainOf(x)!))}`), cls: (x) => moved(gainOf(x) ?? 0) },
  gainPct: { label: 'Gain %', tip: 'What your shares have gained or lost, against what you paid', value: (x) => gainPctOf(x) ?? 0, show: (x) => (gainPctOf(x) === undefined ? dash : signed(gainPctOf(x)!)), cls: (x) => moved(gainPctOf(x) ?? 0) },
  income: { label: 'Income', tip: 'Dividends your shares have paid you since you bought them', value: (x) => dividendIncome(x.game, x.r.id), show: (x) => (dividendIncome(x.game, x.r.id) >= 0.5 ? big(dividendIncome(x.game, x.r.id)) : dash) },
  stake: { label: 'Your %', tip: 'Your share of the company', value: (x) => held(x) / x.c.shares, show: (x) => (held(x) ? formatPct(held(x) / x.c.shares, 1) : dash) },
  owner: { label: 'Run by', tip: 'Who holds the chair', value: ({ c, network }) => controllerName(network.scenario, c.controller), show: ({ c, network }) => controllerName(network.scenario, c.controller) + (c.receivership > 0 ? ' (receiver)' : ''), text: true },
  miles: { label: 'Miles', tip: 'Route miles', value: ({ r }) => routeMiles(r), show: ({ r }) => routeMiles(r).toLocaleString('en-US') },
  gross: { label: 'Revenue', tip: 'Gross earnings, last 12 months', value: ({ c }) => trailing(c.results).gross, show: ({ game, c, r }) => <OfficeDoor to={openBooksOf(game, r.id, { k: 'gross' })}>{formatDollarsCompact(trailing(c.results).gross)}</OfficeDoor> },
  net: { label: 'Net', tip: 'Net earnings after interest, last 12 months', value: ({ c }) => trailing(c.results).net, show: ({ game, c, r }) => <OfficeDoor to={openBooksOf(game, r.id)}>{formatDollarsCompact(trailing(c.results).net)}</OfficeDoor>, cls: ({ c }) => (trailing(c.results).net < 0 ? 'down' : '') },
  perMile: { label: 'Rev / mile', tip: 'Gross earnings a mile of road, last 12 months', value: ({ c, r }) => trailing(c.results).gross / Math.max(1, routeMiles(r)), show: ({ c, r }) => (routeMiles(r) ? formatDollarsCompact(trailing(c.results).gross / routeMiles(r)) : dash) },
  ratio: { label: 'Op. ratio', tip: 'Working expenses as a share of gross, where lower is better', value: ({ c }) => operatingRatio(c.results), show: ({ c }) => (c.results.length ? formatPct(operatingRatio(c.results)) : dash), cls: ({ c }) => (operatingRatio(c.results) >= 0.85 ? 'down' : ''), lowFirst: true },
  eps: { label: 'EPS', tip: 'Net earnings a share, last 12 months', value: ({ c }) => earningsPerShare(c), show: ({ c }) => `${coin(earningsPerShare(c), 2)}`, cls: ({ c }) => (earningsPerShare(c) < 0 ? 'down' : '') },
  pe: { label: 'P/E', tip: 'The price as a multiple of earnings a share, where lower is cheaper', value: ({ c }) => (earningsPerShare(c) > 0.01 ? c.price / earningsPerShare(c) : 9999), show: ({ c }) => (earningsPerShare(c) > 0.01 ? (c.price / earningsPerShare(c)).toFixed(1) : dash), lowFirst: true },
  dividend: { label: 'Dividend', tip: 'Dividend a share, a year', value: ({ c }) => c.dividend, show: ({ c }) => (c.dividend > 0 ? `${coin(c.dividend, 2)}` : dash) },
  yield: { label: 'Yield', tip: 'The dividend as a return on the price', value: ({ c }) => c.dividend / Math.max(1, c.price), show: ({ c }) => (c.dividend > 0 ? formatPct(c.dividend / Math.max(1, c.price), 1) : dash) },
  bonds: { label: 'Bonds', tip: 'Bonded debt outstanding', value: ({ c }) => c.bonds, show: ({ c }) => (c.bonds ? formatDollarsCompact(c.bonds) : dash), lowFirst: true },
  interest: { label: 'Interest', tip: 'Interest on the bonds, a year', value: ({ c }) => c.bondInterest, show: ({ c }) => (c.bondInterest ? formatDollarsCompact(c.bondInterest) : dash), lowFirst: true },
  cover: { label: 'Cover', tip: 'Earnings before interest as a multiple of the interest, where under 1.5 is thin', value: ({ c }) => { const t = trailing(c.results); return t.interest > 0 ? (t.net + t.interest) / t.interest : 99; }, show: ({ c }) => { const t = trailing(c.results); return t.interest > 0 ? `${((t.net + t.interest) / t.interest).toFixed(1)}×` : dash; }, cls: ({ c }) => { const t = trailing(c.results); return t.interest > 0 && (t.net + t.interest) / t.interest < 1.5 ? 'down' : ''; } },
  treasury: { label: 'Treasury', tip: 'Cash in the treasury, where a minus is floating debt', value: ({ c }) => c.treasury, show: ({ c }) => formatDollarsCompact(c.treasury), cls: ({ c }) => (c.treasury < 0 ? 'down' : '') },
  credit: { label: 'Credit', tip: 'What a new issue of bonds would have to pay a year, from its earnings, its debts and the money market', value: ({ game, r }) => creditReport(game, r.id)?.rate ?? 0, show: ({ game, r }) => { const k = creditReport(game, r.id); return k ? `${k.word}, ${formatPct(k.rate, 1)}` : dash; }, lowFirst: true },
  debtMile: { label: 'Debt / mile', tip: 'Bonds and floating debt a mile of road', value: ({ c, r }) => debt(c) / Math.max(1, routeMiles(r)), show: ({ c, r }) => (routeMiles(r) ? formatDollarsCompact(debt(c) / routeMiles(r)) : dash), lowFirst: true },
  cap: { label: 'Mkt value', tip: 'All the shares at the market price', value: ({ c }) => c.shares * c.price, show: ({ c }) => formatDollarsCompact(c.shares * c.price) },
  shares: { label: 'Shares', tip: 'Shares outstanding', value: ({ c }) => c.shares, show: ({ c }) => c.shares.toLocaleString('en-US') },
  float: { label: 'Public', tip: 'The share of the stock in the public\'s hands, which a buyer can get', value: ({ c, game, r }) => publicShares(game, r.id) / c.shares, show: ({ c, game, r }) => formatPct(publicShares(game, r.id) / c.shares) },
  meeting: {
    label: 'Meeting',
    tip: 'Ticked, the road\'s annual meeting calls you in when it sits, and unticked, it sits without you. Only roads whose board you sit on.',
    value: ({ game, r }) => (onBoard(game, r.id) ? (callsYou(game, r.id) ? 2 : 1) : 0),
    show: ({ game, r, act }) => (onBoard(game, r.id)
      ? <input type="checkbox" aria-label={`Call me to the ${r.short}'s annual meeting`} checked={callsYou(game, r.id)} disabled={!act} onClick={(e) => e.stopPropagation()} onChange={(e) => act?.({ type: 'meetingCall', railroad: r.id, call: e.target.checked })} />
      : dash),
  },
  condition: { label: 'Track', tip: 'State of the track and engines, out of 100', value: ({ c }) => c.condition, show: ({ c }) => String(Math.round(c.condition * 100)), cls: ({ c }) => (c.condition < 0.5 ? 'down' : '') },
} satisfies Record<string, Col>;

export type ColId = keyof typeof COLS;
export const COL_IDS = Object.keys(COLS) as ColId[];
export const col = (id: ColId): Col => COLS[id];

/** The columns in the picker, by what they tell you. */
export const COL_GROUPS: { label: string; ids: ColId[] }[] = [
  { label: 'The shares', ids: ['price', 'change', 'year', 'trend', 'cap', 'shares', 'float'] },
  { label: 'Your holding', ids: ['held', 'value', 'gain', 'gainPct', 'income', 'stake'] },
  { label: 'Earnings', ids: ['gross', 'net', 'perMile', 'ratio', 'eps', 'pe', 'dividend', 'yield'] },
  { label: 'Debt and cash', ids: ['bonds', 'interest', 'cover', 'debtMile', 'treasury'] },
  { label: 'The road', ids: ['owner', 'miles', 'condition', 'meeting'] },
];

export interface View {
  id: string;
  name: string;
  /** Columns always shown. */
  cols: ColId[];
  /** Whether the view has a second set of columns that an Expand button shows. */
  expandable: boolean;
  more: ColId[];
  /** Expanded, the list covers the whole screen; otherwise it scrolls sideways where it is. */
  cover: boolean;
  /** Stop the clock while the list covers the screen. */
  pause: boolean;
}

export const STANDARD: View = { id: 'standard', name: 'Standard', cols: ['price', 'change', 'held', 'value', 'gain', 'gainPct'], expandable: false, more: [], cover: false, pause: false };
export const MAX_VIEWS = 8;

interface Store {
  views: View[];
  active: string;
}

const KEY = 'international-finance:rail:share-views';
const known = (ids: unknown): ColId[] => (Array.isArray(ids) ? [...new Set(ids.filter((id): id is ColId => typeof id === 'string' && id in COLS))] : []);

function load(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null;
    if (raw && Array.isArray(raw.views)) {
      const views = raw.views
        .filter((v) => v && typeof v.id === 'string' && v.id !== STANDARD.id)
        .slice(0, MAX_VIEWS)
        .map((v) => ({ id: v.id, name: String(v.name || 'My view').slice(0, 24), cols: known(v.cols), expandable: !!v.expandable, more: known(v.more), cover: !!v.cover, pause: !!v.pause }));
      return { views, active: views.some((v) => v.id === raw.active) ? raw.active : STANDARD.id };
    }
  } catch {
    // Nothing kept, or it cannot be read: the standard view alone.
  }
  return { views: [], active: STANDARD.id };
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

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Show a view by its id, from anywhere: the number keys use it. False if there is no such view. */
export function pickShareView(id: string): boolean {
  if (id !== STANDARD.id && !store.views.some((v) => v.id === id)) return false;
  save({ ...store, active: id });
  return true;
}

export const shareViewName = (id: string): string | undefined => (id === STANDARD.id ? STANDARD.name : store.views.find((v) => v.id === id)?.name);

/** The player's views of the share list, kept in this browser. */
export function useShareViews() {
  const s = useSyncExternalStore(subscribe, () => store);
  const view = s.views.find((v) => v.id === s.active) ?? STANDARD;
  return {
    views: s.views,
    view,
    pick: (id: string) => save({ ...store, active: id }),
    add: () => {
      const id = `v${Date.now().toString(36)}`;
      const v: View = { id, name: `View ${store.views.length + 1}`, cols: ['price', 'gross', 'net', 'dividend', 'yield', 'bonds'], expandable: false, more: ['ratio', 'eps', 'pe', 'cover', 'debtMile', 'treasury'], cover: true, pause: true };
      save({ views: [...store.views, v], active: id });
      return id;
    },
    change: (v: View) => save({ ...store, views: store.views.map((x) => (x.id === v.id ? v : x)) }),
    remove: (id: string) => save({ views: store.views.filter((x) => x.id !== id), active: STANDARD.id }),
  };
}
