import { useEffect, useRef, useState } from 'react';
import { firstYearEstimate, type FirstYear, type RailGameState } from '../../sim/rail/railGame';
import { HAMLET_UPKEEP, STOP_RULES, type StopLevel } from '../../sim/rail/towns';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { less } from './CharterSheet';

/** The three routes offered for a new line, from the straightest to the one that takes in every hamlet. */
export const ROUTE_CHOICES: StopLevel[] = ['direct', 'villages', 'every'];
const ROUTE_LABEL: Partial<Record<StopLevel, string>> = { direct: 'Air Line', villages: 'Villages', every: 'Every Hamlet' };

/** One route to price: its bid, and the game with the line applied for, made only when its year is run. */
export interface RouteTrial {
  cost: number;
  /** Changes whenever the line or its contract does, so a stale year is never shown. */
  key: string;
  make: () => RailGameState | null;
}

export interface RouteEstimate {
  cost: number;
  /** The first year: undefined while it is being run, null when there is none. */
  year: FirstYear | null | undefined;
  /** The trial the year was run for. */
  key?: string;
}

export type RouteEstimates = Partial<Record<StopLevel, RouteEstimate>>;

/**
 * Years already run, kept for the month they were run in. The clock moves the game on every day,
 * but a line's first year only changes when the month turns or an order changes the game, so the
 * figures stay put while the clock runs rather than blinking out and back each day.
 */
const runs = new Map<string, Map<string, FirstYear | null>>();
function stampOf(world: RailGameState): string {
  return `${world.year}-${world.month}-${world.nextId}-${world.projects.length}`;
}
function cacheOf(world: RailGameState): Map<string, FirstYear | null> {
  const stamp = stampOf(world);
  let m = runs.get(stamp);
  if (!m) {
    runs.set(stamp, (m = new Map()));
    // Only the last few months are worth keeping.
    while (runs.size > 4) runs.delete(runs.keys().next().value!);
  }
  return m;
}

/**
 * A year's traffic for each route, run one at a time in the background so the drawer stays quick.
 * `world` is the game the trials are made from; with `base`, each year is what the line adds to the road.
 */
export function useRouteEstimates(trials: Partial<Record<StopLevel, RouteTrial>> | null, railroad: string, world: RailGameState, base?: RailGameState): RouteEstimates | null {
  const [, setTick] = useState(0);
  const key = trials ? ROUTE_CHOICES.map((l) => trials[l]?.key ?? '-').join('|') : '';
  const latest = useRef(trials);
  latest.current = trials;
  const stamp = stampOf(world);
  const baseKey = `base:${railroad}`;
  // The figures last shown, kept on screen while the new month's are run.
  const shown = useRef<RouteEstimates | null>(null);
  useEffect(() => {
    if (!key) return;
    const cache = cacheOf(world);
    const jobs: (() => void)[] = [];
    if (base && !cache.has(baseKey)) jobs.push(() => cache.set(baseKey, firstYearEstimate(base, railroad)));
    for (const l of ROUTE_CHOICES) {
      const t = latest.current?.[l];
      if (t && !cache.has(t.key)) jobs.push(() => { const g = t.make(); cache.set(t.key, g ? firstYearEstimate(g, railroad) : null); });
    }
    if (!jobs.length) return;
    let timer = 0;
    const next = (k: number) => {
      timer = window.setTimeout(() => {
        jobs[k]!();
        setTick((n) => n + 1);
        if (k + 1 < jobs.length) next(k + 1);
      }, k === 0 ? 200 : 0);
    };
    next(0);
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, stamp, !!base, railroad]);
  if (!trials) return null;
  const cache = cacheOf(world);
  const before = base ? cache.get(baseKey) : null;
  const out: RouteEstimates = {};
  for (const l of ROUTE_CHOICES) {
    const t = trials[l];
    if (!t) continue;
    const after = cache.get(t.key);
    const ready = cache.has(t.key) && (!base || cache.has(baseKey));
    const old = shown.current?.[l];
    // Until this month's year is run, the same line's last figures stand.
    const year = ready ? (after && before ? less(after, before) : after ?? null) : old && old.key === t.key ? old.year : undefined;
    out[l] = { cost: t.cost, year, key: t.key };
  }
  shown.current = out;
  return out;
}

/** What a route earns a year after working expenses and the bonds' interest. */
export function routeProfit(year: FirstYear, bondInterest = 0): number {
  return year.gross - year.expenses - bondInterest;
}

/** The most profitable route, once every route's year has been run. */
export function bestRoute(estimates: RouteEstimates | null, bondInterest = 0): StopLevel | null {
  if (!estimates) return null;
  const all = ROUTE_CHOICES.map((l) => [l, estimates[l]] as const).filter(([, e]) => e);
  if (!all.length || all.some(([, e]) => e!.year === undefined)) return null;
  let best: StopLevel | null = null;
  let top = -Infinity;
  let cost = Infinity;
  for (const [l, e] of all) {
    if (!e!.year) continue;
    const p = Math.round(routeProfit(e!.year, bondInterest));
    // On a tie the cheaper line wins: the same money for less outlay.
    if (p > top || (p === top && e!.cost < cost)) { top = p; cost = e!.cost; best = l; }
  }
  return best;
}

/**
 * Picks the most profitable route once for each line drawn on the map. After the player picks
 * a route themselves, the line keeps it while they change the contract.
 */
export function useAutoRoute(best: StopLevel | null, lineKey: string, current: StopLevel, set: (l: StopLevel) => void): (l: StopLevel) => void {
  const done = useRef('');
  useEffect(() => {
    if (!best || !lineKey || done.current === lineKey) return;
    done.current = lineKey;
    if (best !== current) set(best);
  }, [best, lineKey, current, set]);
  return (l: StopLevel) => { done.current = lineKey; set(l); };
}

/** The route as three tiles: each with its cost, revenue and profit, and the most profitable outlined. */
export function RouteTiles({ level, pick, estimates, best, bondInterest = 0, mania }: {
  level: StopLevel;
  pick: (l: StopLevel) => void;
  estimates: RouteEstimates | null;
  best: StopLevel | null;
  bondInterest?: number;
  mania: boolean;
}) {
  const [open, setOpen] = useState(false);
  const word = (l: StopLevel) => (mania && l === 'villages' ? 'Market Towns' : ROUTE_LABEL[l] ?? STOP_RULES[l].label);
  const about = (l: StopLevel) => {
    const r = STOP_RULES[l];
    return `${word(l)}. ${r.text}${r.pace < 1 ? ` The gangs lay about ${Math.round((1 - r.pace) * 100)}% fewer miles a month.` : ''}${r.hamlets > 0 ? ` Each hamlet siding costs ${formatDollars(HAMLET_UPKEEP)} a year to keep.` : ''}${l === best ? ' The most profitable route.' : ''}`;
  };
  const fig = (n: number | undefined) => (n === undefined ? '…' : formatDollarsCompact(n));
  return (
    <div className="span option-group">
      <span className="label">Route</span>
      <div className="route-tiles" role="radiogroup" aria-label="Route">
        {ROUTE_CHOICES.map((l) => {
          const e = estimates?.[l];
          const y = e?.year;
          const profit = y ? routeProfit(y, bondInterest) : undefined;
          const rows = y ? (Object.entries(y.revenue) as [keyof FirstYear['revenue'], number][]).filter(([, v]) => Math.abs(v) >= 500) : [];
          const choose = () => pick(l);
          return (
            <div key={l} role="radio" tabIndex={0} aria-checked={level === l} data-tip={about(l)}
              className={`option-tile route-tile${level === l ? ' active' : ''}${best === l ? ' best' : ''}`}
              onClick={choose} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(); } }}>
              <span className="option-name">{word(l)}</span>
              <dl className="route-figs">
                <div><dt>Cost</dt><dd>{e ? formatDollarsCompact(e.cost) : '—'}</dd></div>
                <div><dt>Revenue</dt><dd>{!e ? '—' : y === null ? 'n/a' : fig(y?.gross)}</dd></div>
                <div className="route-net">
                  <dt><button type="button" className="sheet-fold" aria-expanded={open} disabled={!y}
                    data-tip={open ? 'Hide the revenue and expenses' : 'Net earnings a year. Show the revenue by traffic and the expenses'}
                    onClick={(ev) => { ev.stopPropagation(); setOpen(!open); }}>{open ? '▾' : '▸'} Profit</button></dt>
                  <dd className={profit !== undefined && profit < 0 ? 'down' : undefined}>{!e ? '—' : y === null ? 'n/a' : fig(profit)}</dd>
                </div>
                {open && y && (
                  <>
                    {rows.map(([k, v]) => <div key={k} className="route-sub"><dt>{k === 'local' ? 'Local business' : FREIGHT_LABEL[k]}</dt><dd>{formatDollarsCompact(v)}</dd></div>)}
                    <div className="route-sub"><dt>Gross</dt><dd>{formatDollarsCompact(y.gross)}</dd></div>
                    <div className="route-sub"><dt data-tip={y.gross > 0 ? `Operating ratio ${formatPct(y.expenses / y.gross, 0)}` : undefined}>Expenses</dt><dd>−{formatDollarsCompact(y.expenses)}</dd></div>
                    {bondInterest > 0 && <div className="route-sub"><dt>Interest</dt><dd>−{formatDollarsCompact(bondInterest)}</dd></div>}
                    {e && e.cost > 0 && <div className="route-sub"><dt>On cost</dt><dd>{formatPct(profit! / e.cost, 1)}</dd></div>}
                  </>
                )}
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
