import { Fragment, useEffect, useRef, useState } from 'react';
import { CharterModal } from './CharterModal';
import { Help, IconButton } from './Icons';
import { controllerName, publicShares } from '../../sim/rail/control';
import { routeMiles, type Network } from '../../sim/rail/network';
import { buyCost, earningsPerShare, floatingDebt, operatingRatio, trailing, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import type { Railroad } from '../../sim/rail/types';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { Sparkline } from '../Sparkline';
import { Swatch } from './RailDetail';
import { marginDownTrait } from '../../sim/rail/traits';
import { callRate, MARGIN_MAINT, marginBuy, marginEquity, marginLoan } from '../../sim/rail/margin';
import { baronColor, INDEPENDENT_COLOR, PLAYER_COLOR, type Selection } from './selection';

const LOT_SIZES = [10, 100, 500, 1000, 5000, 10000];
const LOT_KEY = 'international-finance:rail:lot';

/** The lot size last used, kept in this browser. */
function loadLot(): number {
  try {
    const n = Number(localStorage.getItem(LOT_KEY));
    return LOT_SIZES.includes(n) ? n : 100;
  } catch {
    return 100;
  }
}
const PREFS_KEY = 'international-finance:rail:share-list';
const FOLDED_KEY = 'international-finance:rail:share-list-folded';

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

type SortKey = 'owner' | 'name' | 'miles' | 'price' | 'change' | 'earnings' | 'ratio' | 'eps' | 'dividend' | 'held' | 'value';

interface Prefs { key: SortKey; desc: boolean; heldFirst: boolean }

function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '') as Prefs;
    if (p && typeof p.key === 'string') return p;
  } catch {
    // No saved preference; fall through to the default.
  }
  return { key: 'owner', desc: false, heldFirst: false };
}

interface Props {
  network: Network;
  game: RailGameState;
  act: (a: RailAction) => void;
  selection: Selection;
  onSelect: (s: Selection) => void;
}

/** Every railroad's shares and working results: sortable, with a summary under each row. */
export function ShareList({ network, game, act, selection, onSelect }: Props) {
  const [lot, setLotState] = useState(loadLot);
  const setLot = (n: number) => {
    setLotState(n);
    try {
      localStorage.setItem(LOT_KEY, String(n));
    } catch {
      // Only a convenience.
    }
  };
  const [onMargin, setOnMargin] = useState(false);
  const [chartering, setChartering] = useState(false);
  const loan = marginLoan(game);
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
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
      localStorage.setItem(PREFS_KEY, JSON.stringify(p));
    } catch {
      // Storage unavailable: the choice lasts for this visit.
    }
  };
  const ctl = (id: string) => game.companies[id]!.controller;
  const held = (id: string) => game.holdings[id] ?? 0;
  const scroller = useRef<HTMLDivElement>(null);
  const picked = selection?.kind === 'railroad' ? selection.id : '';
  const change = (id: string) => {
    const h = game.companies[id]!.priceHistory;
    const prev = h.length > 1 ? h[h.length - 2]! : game.companies[id]!.price;
    return prev ? (game.companies[id]!.price - prev) / prev : 0;
  };
  const ownerOrder = (id: string) => {
    const c = ctl(id);
    if (c === 'player') return -1;
    const i = network.scenario.barons.findIndex((b) => b.id === c);
    return i >= 0 ? i : 999;
  };
  const value = (r: Railroad): number | string => {
    const c = game.companies[r.id]!;
    switch (prefs.key) {
      case 'owner': return ownerOrder(r.id);
      case 'name': return r.short;
      case 'miles': return routeMiles(r);
      case 'price': return c.price;
      case 'change': return change(r.id);
      case 'earnings': return trailing(c.results).gross;
      case 'ratio': return operatingRatio(c.results);
      case 'eps': return earningsPerShare(c);
      case 'dividend': return c.dividend;
      case 'held': return held(r.id);
      case 'value': return held(r.id) * c.price;
    }
  };
  // Your own lines first, then the roads you hold shares in, then everyone else's under their owners.
  const tier = (id: string) => (ctl(id) === 'player' ? 0 : held(id) > 0 ? 1 : 2);
  const rows = [...network.scenario.railroads].sort((a, b) => {
    const t = tier(a.id) - tier(b.id);
    if (t) return t;
    // Every other road stays under its owner; the chosen column sorts within.
    if (tier(a.id) === 2) {
      const o = ownerOrder(a.id) - ownerOrder(b.id);
      if (o) return o;
    }
    if (prefs.key === 'owner') return a.short.localeCompare(b.short);
    const va = value(a);
    const vb = value(b);
    const d = typeof va === 'string' ? va.localeCompare(vb as string) : va - (vb as number);
    return prefs.desc ? -d : d;
  });

  const groupOf = (id: string) => {
    const c = ctl(id);
    if (c === 'player') return { title: 'Your lines', color: PLAYER_COLOR };
    if (held(id) > 0) return { title: 'Roads you hold shares in', color: PLAYER_COLOR };
    const b = network.scenario.barons.find((x) => x.id === c);
    return b ? { title: b.name, color: b.color } : { title: 'Independent boards', color: INDEPENDENT_COLOR };
  };

  const header = (key: SortKey, label: string, num = true) => {
    const active = prefs.key === key;
    return (
      <th scope="col" className={num ? 'num' : ''} aria-sort={active ? (prefs.desc ? 'descending' : 'ascending') : 'none'}>
        <button
          className={`sort${active ? ' active' : ''}`}
          onClick={() => setPrefs({ ...prefs, key, desc: active ? !prefs.desc : num && key !== 'ratio' && key !== 'owner' })}
        >
          {label}{active ? (prefs.desc ? ' ▾' : ' ▴') : ''}
        </button>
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
    if (!picked || !network.railroads.has(picked)) return;
    const g = groupOf(picked).title;
    if (folded.has(g)) {
      const n = new Set(folded);
      n.delete(g);
      setFoldedState(n);
    }
    requestAnimationFrame(() => scroller.current?.querySelector(`[data-road="${picked}"] .trade`)?.scrollIntoView({ block: 'center', inline: 'nearest' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);
  const allFolded = groupStats.size > 0 && [...groupStats.keys()].every((t) => folded.has(t));
  let lastGroup = '';
  return (
    <section className="panel share-panel" aria-labelledby="roads-title">
      {chartering && <CharterModal game={game} act={act} onClose={() => setChartering(false)} onFounded={(id) => onSelect({ kind: 'railroad', id })} />}
      <div className="panel-head">
        <h2 id="roads-title">The Share List<Help topic="shares" /></h2>
        {!game.finished && <IconButton icon="charter" text="Charter a new railroad" label="Charter a new railroad" tip="Found a company of your own: shares, bonds and its first line" onClick={() => setChartering(true)} />}
        <div className="lots" role="group" aria-label="Trade size">
          <span className="label">Lot size</span>
          {LOT_SIZES.map((n) => (
            <button key={n} className={n === lot ? 'chip active' : 'chip'} onClick={() => setLot(n)}>{n.toLocaleString('en-US')}</button>
          ))}
        </div>
        <label className="check small margin-toggle" title={`Put up ${Math.round(marginDownTrait(game) * 100)}% and borrow the rest from your broker`}>
          <input type="checkbox" checked={onMargin} onChange={(e) => setOnMargin(e.target.checked)} /> Buy on margin
        </label>
        {groupStats.size > 0 && (
          <button className="link small" onClick={() => setFolded(allFolded ? new Set() : new Set(groupStats.keys()))}>
            {allFolded ? 'Expand Ownership View' : 'Collapse Ownership View'}
          </button>
        )}
      </div>
      {(onMargin || loan > 0) && (
        <p className={`small broker${marginEquity(game) < MARGIN_MAINT * 1.5 ? ' down' : ''}`}>
          {loan > 0
            ? <>You owe your broker <strong>{formatDollars(loan)}</strong> at {Math.round(callRate(game) * 100)}% call money. Your equity is {Math.round(marginEquity(game) * 100)}% of your shares' value; below {Math.round(MARGIN_MAINT * 100)}% he calls for more, and sells you out if you can't pay. Sales go to him first.{' '}
                <button className="link small" disabled={game.cash <= 0} onClick={() => act({ type: 'repayMargin', amount: loan })}>Pay {formatDollars(Math.min(loan, Math.max(0, game.cash)))} down</button></>
            : <>On margin you put up {Math.round(marginDownTrait(game) * 100)}% and your broker lends the rest at {Math.round(callRate(game) * 100)}% a year, against all your shares. If prices fall until your equity is under {Math.round(MARGIN_MAINT * 100)}%, he calls for more money or sells you out.</>}
        </p>
      )}
      <div className="table-scroll share-scroll" ref={scroller}>
        <table className="market-table rail-table">
          <thead>
            <tr>
              <th scope="col" aria-sort={prefs.key === 'name' ? (prefs.desc ? 'descending' : 'ascending') : 'none'}>
                <button
                  className={`sort${prefs.key === 'name' || prefs.key === 'owner' ? ' active' : ''}`}
                  title="Group by owner, then A to Z, then Z to A"
                  onClick={() => setPrefs(prefs.key === 'owner' ? { ...prefs, key: 'name', desc: false } : prefs.key === 'name' && !prefs.desc ? { ...prefs, key: 'name', desc: true } : { ...prefs, key: 'owner', desc: false })}
                >
                  {prefs.key === 'owner' ? 'Railroad, by owner' : prefs.key === 'name' ? `Railroad ${prefs.desc ? '▾' : '▴'}` : 'Railroad'}
                </button>
              </th>
              {header('price', 'Price')}
              {header('change', '1 mo')}
              {header('held', 'You hold')}
              {header('value', 'Value')}
              <th scope="col"><span className="sr-only">Trade</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const c = game.companies[r.id]!;
              const hist = c.priceHistory;
              const ch = change(r.id);
              const h = held(r.id);
              const selected = selection?.kind === 'railroad' && selection.id === r.id;
              const canBuy = !game.finished && lot <= publicShares(game, r.id) && (onMargin ? typeof marginBuy(game, r.id, buyCost(c, lot)) !== 'string' : buyCost(c, lot) <= game.cash);
              const g = groupOf(r.id);
              const isFolded = !!g && folded.has(g.title);
              const st = g ? groupStats.get(g.title) : undefined;
              const groupRow = g && g.title !== lastGroup ? (
                <tr key={`g-${g.title}`} className="group-row">
                  <th colSpan={6} scope="rowgroup">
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
                  <tr data-road={r.id} className={`${selected ? 'selected' : ''}${isOpen ? ' expanded' : ''}${ctl(r.id) === 'player' ? ' owned' : h ? ' held' : ''}`}>
                    <td className="inst">
                      <button className="expander" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} more on the ${r.short}`} onClick={() => toggle(r.id)}>{isOpen ? '▾' : '▸'}</button>
                      {g?.title === 'Roads you hold shares in' && <Swatch color={baronColor(network, ctl(r.id))} />}
                      <button className="link inst-name" onClick={() => onSelect({ kind: 'railroad', id: r.id })}>{r.short}</button>
                    </td>
                    <td className="num strong">${c.price.toFixed(2)}</td>
                    <td className={`num ${ch > 0.0001 ? 'up' : ch < -0.0001 ? 'down' : 'quiet'}`}>{hist.length > 1 ? `${ch >= 0 ? '+' : ''}${formatPct(ch)}` : '–'}</td>
                    <td className="num">{h ? h.toLocaleString('en-US') : '–'}</td>
                    <td className="num">{h ? (h * c.price >= 1_000_000 ? formatDollarsCompact(h * c.price) : formatDollars(h * c.price)) : '–'}</td>
                    <td className="trade">
                      <span className="icon-row">
                        <IconButton icon={onMargin ? 'margin' : 'buy'} className="buy" disabled={!canBuy} label={`Buy ${lot} ${r.short}${onMargin ? ' on margin' : ''}`}
                          tip={canBuy ? `Buy ${lot.toLocaleString('en-US')} shares for about ${formatDollars(lot * c.price)}${onMargin ? ', the broker lending part' : ''}` : `Not enough cash for ${lot.toLocaleString('en-US')} shares`}
                          onClick={() => act({ type: 'buy', railroad: r.id, shares: lot, ...(onMargin ? { margin: true } : {}) })} />
                        <IconButton icon="sell" className="sell" disabled={game.finished || h === 0} label={`Sell ${Math.min(lot, h) || lot} ${r.short}`}
                          tip={h ? `Sell ${Math.min(lot, h).toLocaleString('en-US')} shares for about ${formatDollars(Math.min(lot, h) * c.price)}` : 'You hold no shares to sell'}
                          onClick={() => act({ type: 'sell', railroad: r.id, shares: Math.min(lot, h) })} />
                      </span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="row-detail">
                      <td colSpan={6}><RowSummary network={network} game={game} railroad={r} onOpen={() => onSelect({ kind: 'railroad', id: r.id })} /></td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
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
        ['Dividend', c.dividend > 0 ? `$${c.dividend.toFixed(2)}` : 'None'],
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
        ['Rates', `${Math.round(c.rateIndex * 100)}% of tariff`],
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
