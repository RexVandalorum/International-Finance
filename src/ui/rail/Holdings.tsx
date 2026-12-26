import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { eighths } from '../../sim/rail/money';
import { instrument, quote } from '../../sim/rail/exchange';
import type { Report } from '../../sim/rail/report';
import { formatDollars } from '../format';
import { ColumnViewEditor, ViewMenu } from './Controls';
import { fortuneOf, OfficeDoor, type DoorTo } from './officeDoor';

// The report's Holdings table, with views of the player's own making kept like
// the Exchange's: a standard view, and up to eight more.

type Position = Report['positions'][number];

interface Ctx {
  p: Position;
  /** All you hold long, at the market. */
  total: number;
}

interface Col {
  label: string;
  tip: string;
  show: (c: Ctx) => ReactNode;
  cls?: (c: Ctx) => string;
}

const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number) => (n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');
const change = ({ p }: Ctx) => (p.priceBefore > 0 ? p.price / p.priceBefore - 1 : 0);
// A short's value and cost are negative (what buying back costs, what the sale brought), so a gain is still value less cost.
const onCost = ({ p }: Ctx) => (p.cost ? (p.value - p.cost) / Math.abs(p.cost) : 0);
const gain = ({ p }: Ctx) => (p.cost === undefined ? 0 : p.value - p.cost);
const known = ({ p }: Ctx) => p.cost !== undefined && p.cost !== 0;

/** Where the Statistician's Office keeps it. */
const doorOf = (p: Position): DoorTo | undefined => (
  p.railroad ? (p.short ? fortuneOf('railShorts', p.railroad) : fortuneOf(p.kind === 'Railroad bonds' ? 'bonds' : 'shares', p.railroad))
    : p.asset ? fortuneOf('exchange', p.short ? `short:${p.asset}` : p.asset) : fortuneOf('industrials')
);

const COLS = {
  kind: { label: 'Kind', tip: 'Railroad shares, bonds, other stocks or commodities', show: ({ p }) => p.kind, cls: () => 'quiet' },
  qty: { label: 'Amount', tip: 'Shares or lots you hold', show: ({ p }) => p.qty },
  price: { label: 'Price', tip: 'The last quotation', show: ({ p }) => { const i = p.asset ? instrument(p.asset) : undefined; return i ? quote(i, p.price) : eighths(p.price); } },
  change: { label: 'Change', tip: 'The price against the start of the period this report covers', show: (c) => signed(change(c)), cls: (c) => moved(change(c) * (c.p.short ? -1 : 1)) },
  value: { label: 'Value', tip: 'What it is worth at the price', show: ({ p }) => <OfficeDoor to={doorOf(p)}>{formatDollars(p.value)}</OfficeDoor> },
  share: { label: 'Of all', tip: 'Its part of everything you hold', show: ({ p, total }) => (total > 0 && !p.short ? `${((p.value / total) * 100).toFixed(1)}%` : '—') },
  income: { label: 'Pays a year', tip: 'Dividends or coupons it brings you in a year at present rates', show: ({ p }) => (p.income ? formatDollars(p.income) : '—'), cls: ({ p }) => (p.income < 0 ? 'down' : p.income ? '' : 'quiet') },
  yield: { label: 'Yield', tip: 'What it pays in a year, against what it is worth', show: ({ p }) => (p.income && p.value !== 0 ? `${p.income < 0 ? '−' : ''}${((Math.abs(p.income) / Math.abs(p.value)) * 100).toFixed(1)}%` : '—'), cls: ({ p }) => (p.income ? '' : 'quiet') },
  cost: { label: 'Cost', tip: 'What you paid for what you hold', show: (c) => (known(c) ? formatDollars(c.p.cost!) : ''), cls: () => 'quiet' },
  gain: { label: 'Gain', tip: 'What it has gained or lost on what you paid', show: (c) => (known(c) ? `${Math.abs(gain(c)) < 0.5 ? '' : gain(c) < 0 ? '−' : '+'}${formatDollars(Math.abs(gain(c)))}` : ''), cls: (c) => (known(c) ? moved(onCost(c)) : 'quiet') },
  onCost: { label: 'On cost', tip: 'What it has gained or lost, against what you paid', show: (c) => (known(c) ? signed(onCost(c)) : ''), cls: (c) => (known(c) ? moved(onCost(c)) : 'quiet') },
} satisfies Record<string, Col>;

type ColId = keyof typeof COLS;
const ALL = Object.keys(COLS) as ColId[];
const CHOICES = ALL.map((id) => ({ id, label: COLS[id].label, tip: COLS[id].tip }));

interface HoldingsView {
  id: string;
  name: string;
  cols: ColId[];
}

const STANDARD: HoldingsView = { id: 'standard', name: 'Standard', cols: ['qty', 'value', 'income', 'onCost'] };
const MAX_VIEWS = 8;
const KEY = 'international-finance:rail:holdings-views';

interface Store {
  views: HoldingsView[];
  active: string;
}

function load(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null;
    if (raw && Array.isArray(raw.views)) {
      const views = raw.views
        .filter((v) => v && typeof v.id === 'string' && v.id !== STANDARD.id)
        .slice(0, MAX_VIEWS)
        .map((v) => ({ id: v.id, name: String(v.name || 'My view').slice(0, 24), cols: [...new Set((Array.isArray(v.cols) ? v.cols : []).filter((c): c is ColId => c in COLS))] }));
      return { views, active: views.some((v) => v.id === raw.active) ? raw.active : STANDARD.id };
    }
  } catch {
    // Nothing kept: the standard view alone.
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
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function useHoldingsViews() {
  const s = useSyncExternalStore(subscribe, () => store);
  return {
    views: s.views,
    view: s.views.find((v) => v.id === s.active) ?? STANDARD,
    pick: (id: string) => save({ ...store, active: id }),
    add: () => {
      const id = `h${Date.now().toString(36)}`;
      save({ views: [...store.views, { id, name: `View ${store.views.length + 1}`, cols: ['kind', 'qty', 'price', 'change', 'value', 'share', 'yield', 'gain', 'onCost'] }], active: id });
    },
    change: (v: HoldingsView) => save({ ...store, views: store.views.map((x) => (x.id === v.id ? v : x)) }),
    remove: (id: string) => save({ views: store.views.filter((x) => x.id !== id), active: STANDARD.id }),
  };
}

/** Everything you hold, one line each, in the columns of the view you choose. */
export function Holdings({ positions, onRoad, showChange=true }: { positions: Position[]; showChange?:boolean; onRoad?: (id: string) => void }) {
  const views = useHoldingsViews();
  const view = views.view;
  const [editing, setEditing] = useState(false);
  const total = positions.reduce((s, p) => s + (p.short ? 0 : p.value), 0);
  const net = positions.reduce((s, p) => s + p.value, 0);
  return (
    <div className="holdings">
      <h3>Holdings</h3>
      {positions.length === 0 ? <p className="quiet small">Nothing but cash and your possessions.</p> : <>
        <div className="table-bar">
          <ViewMenu views={[STANDARD, ...views.views]} current={view.id} pick={(id) => { views.pick(id); setEditing(false); }}
            onNew={views.views.length < MAX_VIEWS ? () => { views.add(); setEditing(true); } : undefined}
            onEdit={view.id !== STANDARD.id ? () => setEditing(!editing) : undefined} editing={editing} />
        </div>
        {editing && view.id !== STANDARD.id && (
          <ColumnViewEditor view={view} all={CHOICES} change={(v) => views.change({ ...v, cols: v.cols as ColId[] })} remove={() => { views.remove(view.id); setEditing(false); }} />
        )}
        <div className="scroll">
          <table className="report-table">
            <thead><tr><th scope="col">Holding</th>{view.cols.map((id) => <th key={id} scope="col" className={id === 'kind' ? '' : 'num'} data-tip={COLS[id].tip}>{COLS[id].label}</th>)}</tr></thead>
            <tbody>
              {positions.map((p) => {
                const c: Ctx = { p, total };
                return (
                  <tr key={`${p.short ? 'short:' : ''}${p.kind}:${p.asset ?? p.railroad ?? p.name}`} className={p.short ? 'short' : undefined}>
                    <th scope="row">
                      {p.railroad && onRoad ? <button className="link" onClick={() => onRoad(p.railroad!)}>{p.name}</button> : p.name}
                      {p.short && <span className="badge" data-tip="Sold short, so its value is what buying it back would cost, its cost what the sale brought">short</span>}
                    </th>
                    {view.cols.map((id) => {
                      const col: Col = COLS[id];
                      return <td key={id} className={`${id === 'kind' ? '' : 'num '}${col.cls?.(c) ?? ''}`}>{id==='change'&&(!showChange||p.kind==='Railroad bonds')?'—':col.show(c)}</td>;
                    })}
                  </tr>
                );
              })}
              {view.cols.includes('value') || view.cols.includes('income') ? (
                <tr className="total">
                  <th scope="row">In all</th>
                  {view.cols.map((id) => <td key={id} className="num">{id === 'value' ? formatDollars(net) : id === 'income' ? formatDollars(positions.reduce((s, p) => s + p.income, 0)) : ''}</td>)}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </>}
    </div>
  );
}
