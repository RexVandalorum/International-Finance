import { RailShortDesk } from './RailShortDesk';
import { railCoverProblem, railShortDeposit, railShortProblem } from '../../sim/rail/railShort';
import { Fragment, useEffect, useRef, useState } from 'react';
import { ColumnOrder, reorderWithin, ViewMenu } from './Controls';
import { TradeSizeBar, useTradeSize } from './TradeSize';
import { roadDrag } from './Dock';
import { OrderForm } from './Orders';
import { SchemeDesk } from './SchemeDesk';
import { isBritain } from '../../sim/rail/era';
import { CharterModal } from './CharterModal';
import { Help, Icon, IconButton } from './Icons';
import { controllerName, publicShares } from '../../sim/rail/control';
import { routeMiles, type Network } from '../../sim/rail/network';
import { buyCost, floatingDebt, operatingRatio, sellProceeds, sharesCost, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { tradeEdge } from '../../sim/rail/backgrounds';
import { relativeRate } from '../../sim/rail/rivals';
import { nameWord } from '../../sim/rail/shipperRules';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import type { Railroad } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { Swatch } from './RailDetail';
import { callRate, marginBuy, marginDown, marginEquity, marginLoan, marginMaint } from '../../sim/rail/margin';
import { baronColor, INDEPENDENT_COLOR, playerColor, type Selection } from './selection';
import { assignKey, hotkeysNow, keyOf, useHotkeys } from './hotkeys';
import { KeyPicker } from './KeyPicker';
import { col, COL_GROUPS, COLS, MAX_VIEWS, STANDARD, useShareViews, type ColId, type View } from './shareColumns';
import { coin } from '../../sim/rail/money';
import { useColumnWidths } from './colWidths';
import { showCompare, useCompare } from './compare';

const PREFS_KEY = 'international-finance:rail:share-list';
const FOLDED_KEY = 'international-finance:rail:share-list-folded';
const FLAT_PREFS_KEY = 'international-finance:rail:stock-list';
const FLAT_SHUT_KEY = 'international-finance:rail:stock-list-shut';

function loadFolded(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(FOLDED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function saveFolded(f: Set<string>): void {
  try {
    localStorage.setItem(FOLDED_KEY, JSON.stringify([...f]));
  } catch {
    // Lasts for this visit.
  }
}

/** Sorted by owner, by name, or by any column. A column named 'owner' sorts on who runs the road. */
type SortKey = 'owner' | 'name' | `col:${ColId}`;

interface Prefs { key: SortKey; desc: boolean; heldFirst: boolean }

function loadPrefs(flat = false): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(flat ? FLAT_PREFS_KEY : PREFS_KEY) ?? '') as Prefs;
    // Sorts kept from before the columns could be chosen named the column bare.
    const old = p && typeof p.key === 'string' ? (p.key as string).replace(/^earnings$/, 'gross') : '';
    if (old === 'owner' || old === 'name') return flat && old === 'owner' ? { ...p, key: 'name' } : p;
    if (old.replace(/^col:/, '') in COLS) return { ...p, key: `col:${old.replace(/^col:/, '')}` as SortKey };
  } catch {
    // No saved preference; fall through to the default.
  }
  return { key: flat ? 'name' : 'owner', desc: false, heldFirst: false };
}

function loadFlatShut(): boolean {
  try {
    // Shut until you first open it, so the Markets drawer stays short.
    return localStorage.getItem(FLAT_SHUT_KEY) !== '0';
  } catch {
    return true;
  }
}

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  selection: Selection;
  onSelect: (s: Selection) => void;
  /** The list asks to cover the whole screen, and perhaps to stop the clock while it does. */
  onCover?: (cover: boolean, pause: boolean) => void;
  /** The list is showing its second set of columns, and wants a wide drawer to show them in. */
  onWide?: (wide: boolean) => void;
  /** A road to open out in the list, sent from its window; `at` changes with each ask. */
  expand?: { id: string; at: number } | null;
  /** One list of every road, A to Z or by a column, with no grouping by owner: the stock list in Markets. */
  flat?: boolean;
  /** Shown on a page of its own: the list never folds away. */
  noFold?: boolean;
  /** Only the roads you hold, run or are short of. */
  mineOnly?: boolean;
}

/** Every railroad's shares and working results: sortable, with a summary under each row. */
export function ShareList({ network, game, act, selection, onSelect, onCover, onWide, expand, flat = false, mineOnly = false, noFold = false }: Props) {
  const keepOpen = mineOnly || noFold;
  // The list alone on its page fills the drawer, and its column titles stay in view as the roads scroll under them.
  const fill = !flat || noFold;
  const shareViews = useShareViews();
  const hotkeys = useHotkeys();
  const view = shareViews.view;
  const [expanded, setExpanded] = useState(false);
  const british = isBritain(game.scenarioId);
  // Selling a whole holding takes a second click, a few seconds apart at most: it can give up a road.
  const [armed, setArmed] = useState<string | null>(null);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(null), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);
  const [editing, setEditing] = useState(false);
  const wide = view.expandable && expanded;
  const shown: ColId[] = wide ? [...view.cols, ...view.more.filter((id) => !view.cols.includes(id))] : view.cols;
  const covering = wide && view.cover;
  useEffect(() => {
    onCover?.(covering, covering && view.pause);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [covering, view.pause]);
  useEffect(() => {
    onWide?.(wide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wide]);
  // Leaving the drawer gives the screen back.
  useEffect(() => () => {
    onCover?.(false, false);
    onWide?.(false);
  }, []);
  const pickView = (id: string) => {
    shareViews.pick(id);
    setEditing(false);
  };
  // Another view, by a click or by its number key, starts collapsed.
  useEffect(() => setExpanded(false), [view.id]);
  const lot = useTradeSize();
  // The order form under a row opens only when you ask for it.
  const [ordering, setOrdering] = useState<Set<string>>(new Set());
  const [scheming, setScheming] = useState<Set<string>>(new Set());
  const flip = (set: (f: (o: Set<string>) => Set<string>) => void, id: string, on: boolean) => set((o) => { const n = new Set(o); if (on) n.add(id); else n.delete(id); return n; });
  const [chartering, setChartering] = useState(false);
  /** Words typed to narrow the list to the roads whose names hold them. */
  const [find, setFind] = useState('');
  const comparing = useCompare();
  const loan = marginLoan(game);
  const [prefs, setPrefsState] = useState<Prefs>(() => loadPrefs(flat));
  const [shut, setShutState] = useState(() => flat && loadFlatShut());
  const setShut = (v: boolean) => {
    setShutState(v);
    try {
      localStorage.setItem(FLAT_SHUT_KEY, v ? '1' : '0');
    } catch {
      // Only a convenience.
    }
  };
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [folded, setFoldedState] = useState<Set<string>>(loadFolded);
  const setFolded = (f: Set<string>) => {
    setFoldedState(f);
    saveFolded(f);
  };
  const fold = (title: string) => {
    const n = new Set(folded);
    if (n.has(title)) n.delete(title);
    else n.add(title);
    setFolded(n);
  };
  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    try {
      localStorage.setItem(flat ? FLAT_PREFS_KEY : PREFS_KEY, JSON.stringify(p));
    } catch {
      // Storage unavailable: the choice lasts for this visit.
    }
  };
  const ctl = (id: string) => game.companies[id]!.controller;
  const held = (id: string) => game.holdings[id] ?? 0;
  const scroller = useRef<HTMLDivElement>(null);
  const picked = selection?.kind === 'railroad' ? selection.id : '';
  const ownerOrder = (id: string) => {
    const c = ctl(id);
    if (c === 'player') return -1;
    const i = network.scenario.barons.findIndex((b) => b.id === c);
    return i >= 0 ? i : 999;
  };
  const value = (r: Railroad): number | string => {
    const c = game.companies[r.id]!;
    if (prefs.key === 'owner') return ownerOrder(r.id);
    if (prefs.key === 'name') return r.short;
    return col(prefs.key.slice(4) as ColId).value({ game, network, r, c });
  };
  // Your own lines first, then the roads you hold shares in, then everyone else's under their owners.
  const tier = (id: string) => (ctl(id) === 'player' ? 0 : held(id) > 0 ? 1 : 2);
  const mine = (id: string) => ctl(id) === 'player' || held(id) > 0 || !!game.railShorts?.[id];
  // A state's own railroad has no shares to list.
  const rows = [...network.scenario.railroads].filter((r) => !game.companies[r.id]!.crown).filter((r) => !mineOnly || mine(r.id)).filter((r) => !find.trim() || `${r.short} ${r.name}`.toLowerCase().includes(find.trim().toLowerCase())).sort((a, b) => {
    const t = flat ? 0 : tier(a.id) - tier(b.id);
    if (t) return t;
    // Every other road stays under its owner; the chosen column sorts within.
    if (!flat && tier(a.id) === 2) {
      const o = ownerOrder(a.id) - ownerOrder(b.id);
      if (o) return o;
    }
    if (prefs.key === 'owner') return a.short.localeCompare(b.short);
    const va = value(a);
    const vb = value(b);
    const d = typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number);
    return prefs.desc ? -d : d;
  });

  const groupOf = (id: string): { title: string; color: string } | null => {
    if (flat) return null;
    const c = ctl(id);
    if (c === 'player') return { title: 'Your lines', color: playerColor() };
    if (held(id) > 0) return { title: 'Roads you hold shares in', color: playerColor() };
    const b = network.scenario.barons.find((x) => x.id === c);
    return b ? { title: b.name, color: baronColor(network, b.id) } : { title: 'Independent boards', color: INDEPENDENT_COLOR };
  };

  const widths = useColumnWidths('international-finance:rail:railroads-widths');
  const fixedCols = widths.table(['name', ...shown]);
  const header = (id: ColId) => {
    const k = col(id);
    const key: SortKey = `col:${id}`;
    const active = prefs.key === key;
    return (
      <th key={id} scope="col" className={`${k.text ? '' : 'num'} resizable`} aria-sort={active ? (prefs.desc ? 'descending' : 'ascending') : 'none'} {...widths.head(id)}>
        <button
          className={`sort${active ? ' active' : ''}`}
          data-tip={k.tip}
          onClick={() => setPrefs({ ...prefs, key, desc: active ? !prefs.desc : !k.text && !k.lowFirst })}
        >
          {k.label}{active ? (prefs.desc ? ' ▾' : ' ▴') : ''}
        </button>
        {widths.grip(id, k.label)}
      </th>
    );
  };

  const toggle = (id: string) => setOpen((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  const groupStats = new Map<string, { roads: number; miles: number }>();
  for (const r of rows) {
    const g = groupOf(r.id);
    if (!g) continue;
    const st = groupStats.get(g.title) ?? { roads: 0, miles: 0 };
    st.roads += 1;
    st.miles += routeMiles(r);
    groupStats.set(g.title, st);
  }
  // The road picked on the map: open its owner's group and bring its row into view.
  useEffect(() => {
    if (flat || !picked || !network.railroads.has(picked)) return;
    const g = groupOf(picked)!.title;
    if (folded.has(g)) {
      const n = new Set(folded);
      n.delete(g);
      setFoldedState(n);
    }
    requestAnimationFrame(() => scroller.current?.querySelector(`[data-road="${picked}"] .trade`)?.scrollIntoView({ block: 'center', inline: 'nearest' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);
  // Sent here by the Shares button on a road's window: open that road's row.
  useEffect(() => {
    if (!expand || !network.railroads.has(expand.id)) return;
    setOpen((s) => new Set(s).add(expand.id));
    const g = groupOf(expand.id)?.title ?? '';
    if (folded.has(g)) {
      const n = new Set(folded);
      n.delete(g);
      setFoldedState(n);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => scroller.current?.querySelector(`[data-road="${expand.id}"]`)?.scrollIntoView({ block: 'start', inline: 'nearest' })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expand?.at]);
  const allFolded = groupStats.size > 0 && [...groupStats.keys()].every((t) => folded.has(t));
  let lastGroup = '';
  return (
    <section className={`panel share-panel${flat ? ' stock-list' : ''}${fill ? ' fill-panel' : ''}`} aria-labelledby={flat ? 'stocks-title' : 'roads-title'}>
      {chartering && <CharterModal game={game} act={act} onClose={() => setChartering(false)} onFounded={(id) => onSelect({ kind: 'railroad', id })} />}
      {flat && (
        <h2 id="stocks-title" className="fold-head">
          <button type="button" className="group-toggle" aria-expanded={!shut || keepOpen} onClick={() => setShut(!shut)}>
            <span className="caret">{shut && !keepOpen ? '▸' : '▾'}</span>{british ? 'Railway Shares' : 'Railroad Stocks'}
            <span className="quiet small"> · {rows.length} {british ? 'railways' : 'roads'}{mineOnly ? ' of yours' : ', A to Z or by any column'}</span>
          </button>
        </h2>
      )}
      {!(flat && shut && !keepOpen) && <>
      {mineOnly && rows.length === 0 && !find.trim() && <p className="quiet small">You hold no railroad shares and are short of none.</p>}
      <div className="panel-head">
        {!flat && <h2 id="roads-title">The Share List<Help topic="shares" /></h2>}
        {!flat && !game.finished && <IconButton icon="charter" text={british ? 'Promote a new railway' : 'Charter a new railroad'} label={british ? 'Promote a new railway' : 'Charter a new railroad'} tip="Found a company of your own, with shares, bonds and its first line" onClick={() => setChartering(true)} />}
        {!flat && <TradeSizeBar unit="Shares" />}
      </div>
      {loan > 0 && (
        <p className={`small broker${marginEquity(game) < marginMaint(game) * 1.5 ? ' down' : ''}`}>
          {loan > 0
            ? <>You owe your broker <strong>{formatDollars(loan)}</strong> at {Math.round(callRate(game) * 100)}% call money. Your equity is {Math.round(marginEquity(game) * 100)}% of your shares' value. Below {Math.round(marginMaint(game) * 100)}% he calls for more, and sells you out if you can't pay. Sales go to him first.{' '}
                <button className="link small" disabled={game.cash <= 0} data-tip={game.cash <= 0 ? 'You have no cash to pay with' : `Leaves ${formatDollars(Math.max(0, loan - game.cash))} owing`} onClick={() => act({ type: 'repayMargin', amount: loan })}>Pay {formatDollars(Math.min(loan, Math.max(0, game.cash)))} down</button></>
            : <>On margin you put up {Math.round(marginDown(game) * 100)}% and your broker lends the rest at {Math.round(callRate(game) * 100)}% a year, against all your shares. If prices fall until your equity is under {Math.round(marginMaint(game) * 100)}%, he calls for more money or sells you out.</>}
        </p>
      )}
      <div className="table-bar">
        {groupStats.size > 0 && (
          <button type="button" className="icon-button owner-fold" aria-expanded={!allFolded}
            data-tip={allFolded ? 'Open every owner’s group of roads' : 'Fold every owner’s group to one line'}
            onClick={() => setFolded(allFolded ? new Set() : new Set(groupStats.keys()))}>
            <span className="caret">{allFolded ? '▸' : '▾'}</span>{allFolded ? 'Expand Ownership View' : 'Collapse Ownership View'}
          </button>
        )}
        <ViewMenu views={[STANDARD, ...shareViews.views].map((v) => ({ id: v.id, name: v.name, key: keyOf(hotkeys, { kind: 'view', id: v.id }) || undefined }))} current={view.id} pick={pickView}
          onNew={shareViews.views.length < MAX_VIEWS ? () => { shareViews.add(); setExpanded(false); setEditing(true); } : undefined}
          onEdit={view.id !== STANDARD.id ? () => setEditing(!editing) : undefined} editing={editing} />
        <input type="search" className="table-find" placeholder="Find" aria-label={`Find a ${british ? 'railway' : 'railroad'} by name`} value={find} onChange={(e) => setFind(e.target.value)} />
        <IconButton icon="ledger" className={comparing.open ? 'on' : ''} text="Compare" label={`Compare ${british ? 'railways' : 'railroads'}`}
          tip={comparing.ids.length ? `Open the comparison of ${comparing.ids.length} ${comparing.ids.length === 1 ? 'road' : 'roads'}` : 'Set up to four roads side by side. Each road’s window can add itself too'}
          onClick={() => showCompare(!comparing.open)} />
        {view.expandable && (
          <button type="button" className={`icon-button expand-view${expanded ? ' on' : ''}`} aria-pressed={expanded} aria-label={expanded ? 'Collapse' : 'Expand'} data-tip={expanded ? 'Back to the columns always shown' : view.cover ? `Show every column, over the whole screen${view.pause ? ', with the clock stopped' : ''}` : 'Show every column, and scroll sideways to see them'} onClick={() => setExpanded(!expanded)}>
            <Icon name="expand" />
          </button>
        )}
      </div>
      {editing && view.id !== STANDARD.id && <ViewEditor view={view} change={shareViews.change} remove={() => { shareViews.remove(view.id); setEditing(false); setExpanded(false); }} />}
      <div className={`table-scroll share-scroll ${fill ? 'fill-scroll' : 'capped-scroll'}`} ref={scroller}>
        <table className={`market-table rail-table${shown.length > 5 ? ' many-cols' : ''} ${fixedCols.className}`} style={fixedCols.style}>
          <thead>
            <tr>
              <th scope="col" className="resizable" aria-sort={prefs.key === 'name' ? (prefs.desc ? 'descending' : 'ascending') : 'none'} {...widths.head('name')}>
                <button
                  className={`sort${prefs.key === 'name' || prefs.key === 'owner' ? ' active' : ''}`}
                  title={flat ? 'A to Z, then Z to A' : 'Group by owner, then A to Z, then Z to A'}
                  onClick={() => setPrefs(flat ? { ...prefs, key: 'name', desc: prefs.key === 'name' && !prefs.desc } : prefs.key === 'owner' ? { ...prefs, key: 'name', desc: false } : prefs.key === 'name' && !prefs.desc ? { ...prefs, key: 'name', desc: true } : { ...prefs, key: 'owner', desc: false })}
                >
                  {`${british ? 'Railway' : 'Railroad'}${prefs.key === 'owner' ? ', by owner' : prefs.key === 'name' ? ` ${prefs.desc ? '▾' : '▴'}` : ''}`}
                </button>
                {widths.grip('name', british ? 'Railway' : 'Railroad')}
              </th>
              {shown.map(header)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = game.companies[r.id]!;
              const h = held(r.id);
              const x = { game, network, r, c, act };
              const selected = selection?.kind === 'railroad' && selection.id === r.id;
              const canBuy = !game.finished && lot > 0 && lot <= publicShares(game, r.id) && buyCost(c, lot) <= game.cash;
              const marginWhy = game.finished ? 'The game is over' : lot <= 0 ? NO_SIZE : lot > publicShares(game, r.id) ? 'Not that many shares in public hands' : (() => { const m = marginBuy(game, r.id, buyCost(c, lot)); return typeof m === 'string' ? m : null; })();
              const g = groupOf(r.id);
              const isFolded = !!g && folded.has(g.title) && !find.trim();
              const st = g ? groupStats.get(g.title) : undefined;
              const groupRow = g && g.title !== lastGroup ? (
                <tr key={`g-${g.title}`} className="group-row">
                  <th colSpan={shown.length + 1} scope="rowgroup">
                    <button className="group-toggle" aria-expanded={!isFolded} onClick={() => fold(g.title)}>
                      <span className="caret">{isFolded ? '▸' : '▾'}</span><Swatch color={g.color} />{g.title}
                      <span className="quiet small"> · {st?.roads} road{st?.roads === 1 ? '' : 's'}, {st?.miles.toLocaleString('en-US')} miles</span>
                    </button>
                  </th>
                </tr>
              ) : null;
              if (g) lastGroup = g.title;
              if (isFolded) return <Fragment key={r.id}>{groupRow}</Fragment>;
              const isOpen = open.has(r.id);
              return (
                <Fragment key={r.id}>
                  {groupRow}
                  <tr data-road={r.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('button, a, input, select')) toggle(r.id); }} className={`${selected ? 'selected' : ''}${isOpen ? ' expanded' : ''}${ctl(r.id) === 'player' ? ' owned' : h ? ' held' : ''}`}>
                    <td className="inst">
                      <div className="inst-line"><span className="inst-label">
                      <button className="expander" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} more on the ${r.short}`} onClick={() => toggle(r.id)}>{isOpen ? '▾' : '▸'}</button>
                      {(flat || g?.title === 'Roads you hold shares in') && <Swatch color={baronColor(network, ctl(r.id))} />}
                      <button className="link inst-name" {...roadDrag(r.id)} data-tip="Drag to the dock to pin it to a number key" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{r.short}</button>
                      {game.railShorts?.[r.id] && <span className="short-tag" data-tip={`You are short ${game.railShorts[r.id]!.shares.toLocaleString('en-US')} shares`}>short</span>}
                      </span>
                      <span className="icon-row trade">
                        <IconButton icon="buy" className="buy" disabled={!canBuy} label={`Buy ${lot} ${r.short}`}
                          tip={canBuy ? `Buy ${lot.toLocaleString('en-US')} shares for about ${formatDollars(sharesCost(game, r.id, lot))}, your own buying and the broker's turn included` : lot <= 0 ? NO_SIZE : lot > publicShares(game, r.id) ? 'Not that many shares in public hands' : `Not enough cash for ${lot.toLocaleString('en-US')} shares`}
                          onClick={() => act({ type: 'buy', railroad: r.id, shares: lot })} />
                        <IconButton icon="sell" className="sell" disabled={game.finished || h === 0 || lot <= 0} label={`Sell ${Math.min(lot, h) || lot} ${r.short}`}
                          tip={lot <= 0 ? NO_SIZE : h ? `Sell ${Math.min(lot, h).toLocaleString('en-US')} shares for about ${formatDollars(sellProceeds(c, Math.min(lot, h)) * (1 + tradeEdge(game)))}` : 'You hold no shares to sell'}
                          onClick={() => act({ type: 'sell', railroad: r.id, shares: Math.min(lot, h) })} />
                        <IconButton icon="sellAll" className={`sell${armed === r.id ? ' armed' : ''}`} disabled={game.finished || h === 0}
                          text={armed === r.id ? 'Sell all?' : undefined}
                          label={armed === r.id ? `Confirm selling all ${h.toLocaleString('en-US')} ${r.short}` : `Sell all ${r.short}`}
                          tip={!h ? 'You hold no shares to sell' : armed === r.id ? `Click again to sell all ${h.toLocaleString('en-US')} shares for about ${formatDollars(sellProceeds(c, h) * (1 + tradeEdge(game)))}${ctl(r.id) === 'player' ? '. You control this road, and without the shares you will lose it.' : ''}` : `Sell all ${h.toLocaleString('en-US')} shares at once, for about ${formatDollars(sellProceeds(c, h) * (1 + tradeEdge(game)))}`}
                          onClick={() => {
                            if (armed !== r.id) { setArmed(r.id); return; }
                            setArmed(null);
                            act({ type: 'sell', railroad: r.id, shares: h });
                          }} />
                      </span></div>
                      {isOpen && <div className="icon-row trade extras"><RailExtras game={game} act={act} id={r.id} n={lot} marginWhy={marginWhy} ordering={ordering.has(r.id)} setOrdering={(on) => flip(setOrdering, r.id, on)} scheming={scheming.has(r.id)} setScheming={(on) => flip(setScheming, r.id, on)} /></div>}
                    </td>
                    {shown.map((id) => {
                      const k = col(id);
                      return <td key={id} className={`${k.text ? '' : 'num '}${k.cls?.(x) ?? ''}`}>{k.show(x)}</td>;
                    })}
                  </tr>
                  {isOpen && (
                    <tr className="row-detail">
                      <td colSpan={shown.length + 1}>
                        {scheming.has(r.id) && <SchemeDesk game={game} act={act} market="rail" asset={r.id} />}
                        {ordering.has(r.id) && <OrderForm game={game} act={act} market="rail" asset={r.id} qty={lot} />}
                        <RailShortDesk game={game} act={act} railroad={r.id} n={lot} statusOnly />
                        <RowSummary network={network} game={game} railroad={r} onOpen={() => onSelect({ kind: 'railroad', id: r.id })} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      </>}
    </section>
  );
}

const NO_SIZE = 'Set how many at the top first';

/** The rest of a road's trades, shown in its row once you open it: on margin, short, cover, and an order. */
function RailExtras({ game, act, id, n, marginWhy, ordering, setOrdering, scheming, setScheming }: {
  game: RailGameState; act: (a: RailAction) => void; id: string; n: number; marginWhy: string | null; ordering: boolean; setOrdering: (on: boolean) => void;
  scheming: boolean; setScheming: (on: boolean) => void;
}) {
  const c = game.companies[id]!;
  const short = game.railShorts?.[id];
  const shortWhy = n <= 0 ? NO_SIZE : railShortProblem(game, id, n);
  const back = short ? Math.min(n, short.shares) : 0;
  const coverWhy = !short ? 'You are not short of it' : n <= 0 ? NO_SIZE : railCoverProblem(game, id, back);
  const fmt = (k: number) => k.toLocaleString('en-US');
  return (
    <>
      <IconButton icon="margin" className="buy" disabled={!!marginWhy} label={`Buy ${fmt(n)} on margin`}
        tip={marginWhy ?? `Buy ${fmt(n)} shares for about ${formatDollars(n * c.price)}, putting up ${Math.round(marginDown(game) * 100)}% and borrowing the rest from your broker. Interest about ${formatDollars(n * c.price * (1 - marginDown(game)) * callRate(game) / 12)} a month at today's call rate of ${Math.round(callRate(game) * 100)}%, which moves with the money market`}
        onClick={() => act({ type: 'buy', railroad: id, shares: n, margin: true })} />
      <IconButton icon="short" className="sell" disabled={!!shortWhy} label={`Sell ${fmt(n)} short`}
        tip={shortWhy ?? `Sell ${fmt(n)} borrowed shares, putting up ${formatDollars(railShortDeposit(game, id, n))}. Buy them back cheaper later to profit`}
        onClick={() => act({ type: 'shortRail', railroad: id, shares: n })} />
      <IconButton icon="cover" className="buy" disabled={!!coverWhy} label={`Buy in ${fmt(back || n)}`}
        tip={coverWhy ?? `Buy back ${fmt(back)} of the shares you sold short, for about ${formatDollars(buyCost(c, back))}`}
        onClick={() => act({ type: 'coverRail', railroad: id, shares: back })} />
      <IconButton icon="coverAll" className="buy" disabled={!short} label="Buy in all"
        tip={short ? `Buy back all ${fmt(short.shares)} shares you sold short, for about ${formatDollars(buyCost(c, short.shares))}` : 'You are not short of it'}
        onClick={() => short && act({ type: 'coverRail', railroad: id, shares: short.shares })} />
      <IconButton icon="order" className={ordering ? 'on' : ''} label={ordering ? 'Hide the order form' : 'Leave an order'}
        tip={ordering ? 'Hide the order form' : 'Leave a limit, stop or trailing order to buy or sell later'} onClick={() => setOrdering(!ordering)} />
      <IconButton icon="mask" className={scheming ? 'on' : ''} label={scheming ? 'Hide the schemes' : 'Schemes'}
        tip={scheming ? 'Hide the schemes' : 'A bull pool, painted tape, a bear raid, or a corner'} onClick={() => setScheming(!scheming)} />
    </>
  );
}

/** Name a view, choose its columns, and say how it expands. */
function ViewEditor({ view, change, remove }: { view: View; change: (v: View) => void; remove: () => void }) {
  const flip = (list: 'cols' | 'more', id: ColId) => {
    const has = view[list].includes(id);
    change({ ...view, [list]: has ? view[list].filter((x) => x !== id) : [...view[list], id] });
  };
  const order = (list: 'cols' | 'more') => {
    const ids = list === 'more' ? view.more.filter((id) => !view.cols.includes(id)) : view.cols;
    if (ids.length < 2) return null;
    return <ColumnOrder ids={ids} label={(id) => col(id as ColId).label} onOrder={(next) => change({ ...view, [list]: reorderWithin(view[list], next as ColId[]) })} />;
  };
  const picker = (list: 'cols' | 'more', title: string, note: string) => (
    <fieldset className="col-picker">
      <legend data-tip={note}>{title}</legend>
      {COL_GROUPS.map((g) => (
        <div key={g.label} className="col-group">
          <span className="label">{g.label}</span>
          {g.ids.map((id) => {
            const taken = list === 'more' && view.cols.includes(id);
            return (
              <label key={id} className={`check small${taken ? ' quiet' : ''}`} data-tip={taken ? 'Always shown already' : col(id).tip}>
                <input type="checkbox" disabled={taken} checked={taken || view[list].includes(id)} onChange={() => flip(list, id)} /> {col(id).label}
              </label>
            );
          })}
        </div>
      ))}
      {order(list)}
    </fieldset>
  );
  return (
    <div className="view-editor">
      <div className="view-editor-head">
        <label className="small">Name <input type="text" value={view.name} maxLength={24} onChange={(e) => change({ ...view, name: e.target.value })} /></label>
        <label className="check small"><input type="checkbox" checked={view.expandable} onChange={(e) => change({ ...view, expandable: e.target.checked })} /> Expandable, with a second set of columns behind an Expand button</label>
        <KeyPicker target={{ kind: 'view', id: view.id }} />
        <button className="link small down" onClick={() => { assignKey(keyOf(hotkeysNow(), { kind: 'view', id: view.id }), null); remove(); }}>Delete this view</button>
      </div>
      {picker('cols', 'Always shown', 'Tick the columns you want, then drag them into order in the row below')}
      {view.expandable && (
        <>
          {picker('more', 'Shown when expanded', 'Added to the right of the columns always shown')}
          <fieldset className="col-picker">
            <legend>When expanded</legend>
            <div className="col-group">
              <label className="check small"><input type="radio" name={`cover-${view.id}`} checked={!view.cover} onChange={() => change({ ...view, cover: false })} /> Stay beside the map and scroll sideways</label>
              <label className="check small"><input type="radio" name={`cover-${view.id}`} checked={view.cover} onChange={() => change({ ...view, cover: true })} /> Cover the whole screen</label>
              <label className={`check small${view.cover ? '' : ' quiet'}`}><input type="checkbox" disabled={!view.cover} checked={view.cover && view.pause} onChange={(e) => change({ ...view, pause: e.target.checked })} /> Stop the clock while it covers the screen</label>
            </div>
          </fieldset>
        </>
      )}
    </div>
  );
}

/** A road's figures under its row, laid out like a ledger. */
function RowSummary({ network, game, railroad, onOpen }: { network: Network; game: RailGameState; railroad: Railroad; onOpen: () => void }) {
  const c = game.companies[railroad.id]!;
  const t = trailing(c.results);
  const holders = Object.entries(c.stakes).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const mine = game.holdings[railroad.id] ?? 0;
  const debt = floatingDebt(c);
  const miles = routeMiles(railroad);
  const double = railroad.segments.filter((s) => s.double).reduce((n, s) => n + s.miles, 0);
  const steel = railroad.segments.filter((s) => s.rail === 'steel').reduce((n, s) => n + s.miles, 0);
  const pct = (n: number) => formatPct(n / c.shares, 1);
  return (
    <div className="row-summary ledger">
      <Ledger title="Ownership" rows={[
        ['Controlled by', controllerName(network.scenario, c.controller) + (c.receivership > 0 ? ' (receiver)' : '')],
        ...holders.map(([k, n]): LedgerRow => [controllerName(network.scenario, k), pct(n)]),
        ['You', mine ? pct(mine) : '–'],
        ['The public', pct(publicShares(game, railroad.id))],
        ['Annual meeting', MONTHS[c.meetingMonth - 1]!],
      ]} />
      <Ledger title="Last 12 months" rows={[
        ['Gross earnings', formatDollarsCompact(t.gross)],
        ['Working expenses', formatDollarsCompact(t.expenses)],
        ['Interest', formatDollarsCompact(t.interest)],
        ['Net', formatDollarsCompact(t.net), t.net < 0],
        ['Operating ratio', formatPct(operatingRatio(c.results), 0)],
      ]} />
      <Ledger title="Capital" rows={[
        ['Shares', c.shares.toLocaleString('en-US')],
        ['Bonds', formatDollarsCompact(c.bonds)],
        ['Bond interest a year', formatDollarsCompact(c.bondInterest)],
        [debt > 0 ? 'Floating debt' : 'Cash', formatDollarsCompact(debt > 0 ? debt : c.treasury), debt > 0],
        ['Dividend', c.dividend > 0 ? `${coin(c.dividend, 2)}` : 'None'],
      ]} />
      <div className="ledger-block">
        <h4>Share Price, Last 3 Years</h4>
        <Sparkline values={c.priceHistory} width={180} height={44} label={`${railroad.short} share price`} />
        <p className="small quiet">{c.shares.toLocaleString('en-US')} shares · earnings {formatDollarsCompact(t.gross)} a year</p>
      </div>
      <Ledger title="The road" rows={[
        ['Miles', miles.toLocaleString('en-US')],
        ['Double track', `${double.toLocaleString('en-US')} mi`],
        ['Steel rail', `${steel.toLocaleString('en-US')} mi`],
        ['Track and engines', `${Math.round(c.condition * 100)} / 100`],
        ['Rates', `${Math.round(relativeRate(game, railroad.id) * 100)}% of tariff`],
        ...(c.shippers ? [['Among its shippers', nameWord(c.shippers.name).toLowerCase()] as [string, string]] : []),
      ]} />
      <div className="ledger-block wide">
        <h4>Biggest Traffic, a Month</h4>
        {c.topFlows.length ? (
          <table className="kv">
            <tbody>
              {c.topFlows.slice(0, 5).map((f) => (
                <tr key={`${f.from}>${f.to}>${f.freight}`}>
                  <th scope="row">{FREIGHT_LABEL[f.freight]}</th>
                  <td>{network.cities.get(f.from)!.name} to {network.cities.get(f.to)!.name}</td>
                  <td className="num">{formatDollarsCompact(f.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="quiet">No through traffic yet.</p>}
        <button className="secondary" onClick={onOpen}>Open the full report</button>
      </div>
    </div>
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type LedgerRow = [string, string] | [string, string, boolean];

function Ledger({ title, rows }: { title: string; rows: LedgerRow[] }) {
  return (
    <div className="ledger-block">
      <h4>{title}</h4>
      <table className="kv">
        <tbody>
          {rows.map(([k, v, bad]) => (
            <tr key={k}><th scope="row">{k}</th><td className={`num${bad ? ' down' : ''}`}>{v}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
