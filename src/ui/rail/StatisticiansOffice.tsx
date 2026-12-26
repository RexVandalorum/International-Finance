import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { eighths } from '../../sim/rail/money';
import { isBritain } from '../../sim/rail/era';
import type { Network } from '../../sim/rail/network';
import type { RailGameState } from '../../sim/rail/railGame';
import { OPENING_VIEW, type Beside, type Fact, type OfficePage, type OfficeView, type Part, type Period, type SplitId, type Step, type Unit } from '../../sim/rail/officeBooks';
import { officeRoads, otherRoads } from '../../sim/rail/officeRoads';
import { hasRegionMarkets } from '../../sim/rail/regionMarkets';
import { officePage } from '../../sim/rail/statistician';
import { formatDollars, formatPct } from '../format';
import { bullets } from './ActionTiles';
import { Help } from './Icons';
import { Bars, Line, shortMonth, trendPoints, type Bar, type LinePoint } from './officeChart';
import { count, LEAST, SAY, signed, toTheCent } from './officeFigures';
import { ariaSort, nextSort, sortMark, sortRows, type TableSort } from './tableSort';

// The Statistician's Office: a room over the map where any figure of your own
// money, of a road or of the country opens into what it is made of. The figures
// all come from statistician.ts; this only draws them and remembers where you
// are.

/** Where you are in the Office, and the pages you came by. Kept while the game is open. */
export interface OfficeVisit { view: OfficeView; back: OfficeView[] }
export const FIRST_VISIT: OfficeVisit = { view: OPENING_VIEW, back: [] };
const BACK_MAX = 60;

export const visit = (v: OfficeVisit, view: OfficeView): OfficeVisit => ({ view, back: [...v.back, v.view].slice(-BACK_MAX) });
export const goBack = (v: OfficeVisit): OfficeVisit => (v.back.length ? { view: v.back.at(-1)!, back: v.back.slice(0, -1) } : v);

/** The rooms of the Office, each with the page it opens at. */
const ROOMS: { id: string; label: string; tip: string; path: Step[]; open?: (game: RailGameState) => boolean }[] = [
  { id: 'worth', label: 'Your fortune', tip: 'What you are worth, what moved it, and where your cash came from and went', path: OPENING_VIEW.path },
  { id: 'roads', label: 'Your roads', tip: 'The books of the roads you run, down to one lane of freight', path: [] },
  { id: 'rivals', label: 'Other roads', tip: 'The accounts that everybody else’s roads print', path: [{ k: 'rivals' }], open: (game) => otherRoads(game).length > 0 },
  { id: 'barons', label: 'The barons', tip: 'What each is worth, and you among them', path: [{ k: 'barons' }] },
  { id: 'markets', label: 'Markets', tip: 'What grain, coal, iron and a day’s work fetch in each region', path: [{ k: 'markets' }], open: hasRegionMarkets },
  { id: 'towns', label: 'Towns', tip: 'How many people live in each, and why it grows', path: [{ k: 'towns' }] },
];
const roomOf = (path: Step[]): string => { const k = path[0]?.k; return ROOMS.some((r) => r.id === k) ? k! : 'roads'; };

const SPLIT: Record<SplitId, { label: string; tip: string }> = {
  kind: { label: 'What you own', tip: 'Each kind of property, and what you owe' },
  item: { label: 'Each one', tip: 'Each by itself' },
  moved: { label: 'What moved it', tip: 'Where it stood at the start, and everything that raised it or brought it down since' },
  holding: { label: 'Each holding', tip: 'What each made for you, by its price, your trades in it and what it paid' },
  payer: { label: 'Who paid', tip: 'Each by name' },
  works: { label: 'Works', tip: 'Each works of the company' },
  buyer: { label: 'Buyer', tip: 'Who took the goods' },
  run: { label: 'Who runs it', tip: 'The roads in each baron’s hands, and those run by their own boards' },
  baron: { label: 'Baron', tip: 'Each of them, and you' },
  good: { label: 'Goods', tip: 'Each good, and a day’s work' },
  region: { label: 'Region', tip: 'Each town trades at the center nearest to it' },
  state: { label: 'State', tip: 'The towns of each together' },
  town: { label: 'Town', tip: 'Each by itself' },
  road: { label: 'Railroad', tip: 'Each by itself' },
  account: { label: 'Account', tip: 'What came in, less what went out' },
  goods: { label: 'Goods', tip: 'Each kind of freight, the passengers and the local business' },
  lane: { label: 'Lane', tip: 'One kind of goods between two towns' },
  from: { label: 'Sending town', tip: 'The town the freight or the passengers set out from' },
  to: { label: 'Receiving town', tip: 'The town they were bound for' },
  stretch: { label: 'Stretch of line', tip: 'Between one station and the next, by its miles, its villages and its hamlets' },
  traffic: { label: 'What it carried', tip: 'The cost of hauling each kind of traffic, and of keeping up the line' },
  dept: { label: 'Department', tip: 'The heads of the road’s annual report' },
  cost: { label: 'Wages and goods', tip: 'What the department’s money bought' },
  craft: { label: 'Trade', tip: 'Each trade’s part of the payroll' },
  time: { label: 'Month', tip: 'Month by month' },
};
const UNITS: { id: 'month' | 'quarter' | 'year' | 'all'; label: string; tip: string }[] = [
  { id: 'month', label: 'Month', tip: 'The last month closed' },
  { id: 'quarter', label: 'Quarter', tip: 'Three months together' },
  { id: 'year', label: 'Twelve months', tip: 'A whole round of the seasons' },
  { id: 'all', label: 'Every year', tip: 'As far back as the books go' },
];
/** Rows the table shows before it is asked for the rest. */
const ROWS = 40;
/** Splits a title says nothing of, as the page is a list of just those. */
const UNSAID: SplitId[] = ['kind', 'item', 'holding', 'baron', 'good'];
const BARS = 12;

/** What a column holds: a figure every page may have, or one of the page's own by its name. */
type ColId = 'main' | 'beside' | 'change' | 'earned' | 'cost' | 'cleared' | 'carried' | 'count' | 'price' | 'paid' | 'share' | `more:${string}`;
interface Col { id: ColId; label: string; tip: string; unit: Unit; value: (p: Part) => number | undefined; show: (p: Part) => ReactNode; tone?: (p: Part) => string; /** Its lines add up to something. */ sums?: boolean }

const carried = (p: { tons?: number; riders?: number }): string => (p.tons ? `${count(p.tons)} tons` : p.riders ? `${count(p.riders)} riders` : '—');
const carriedTip = (p: { tons?: number; riders?: number }): string | undefined => (p.tons && p.riders ? `And ${count(p.riders)} passengers` : undefined);
const tone = (n: number | undefined, worse = false, least = 0.5) => (n === undefined || Math.abs(n) < least ? '' : n > 0 !== worse ? 'up' : 'down');
const sum = (n: number | undefined) => (n === undefined ? '—' : formatDollars(n));

function columnsOf(page: OfficePage, moneyRow: boolean): Col[] {
  const total = page.main;
  const unit = page.unit ?? 'money';
  const say = SAY[unit];
  const moved = page.split === 'moved' && !!page.asOf;
  const changed = (p: Part) => (p.beside === undefined ? undefined : p.main - p.beside);
  // Parts of a hundred that are added to it or taken off it go with their signs.
  const told = unit === 'usual' && page.split === 'moved';
  const mainTip = moved ? 'What it added, or took away' : page.asOf ? `What it stood at ${page.asOf}` : unit !== 'money' ? 'The average over the period' : page.spending ? 'What this part cost over the period' : 'What this part came to over the period';
  const cols: Col[] = [{ id: 'main', unit, label: page.partMeasure ?? (moved ? 'Amount' : page.measure), tip: mainTip, value: (p) => p.main, show: (p) => (told && !p.start ? signed(unit, p.main) : say(p.main)), tone: (p) => (p.main < 0 && (moved || !p.out) ? 'down' : '') }];
  if (page.besideLabel && page.parts.some((p) => p.beside !== undefined)) {
    cols.push({ id: 'beside', unit, label: page.besideLabel, tip: 'The same over what the page is set beside', value: (p) => p.beside, show: (p) => (p.beside === undefined ? '—' : say(p.beside)) });
    cols.push({ id: 'change', unit, label: 'Change', tip: 'This one less the one it is set beside', value: changed, show: (p) => { const d = changed(p); return d === undefined ? '—' : signed(unit, d); }, tone: (p) => tone(changed(p), page.spending, LEAST[unit]) });
  }
  for (const x of page.extras ?? []) {
    if (!page.parts.some((p) => p.more?.[x.id] !== undefined)) continue;
    cols.push({ id: `more:${x.id}`, unit: x.as, label: x.label, tip: x.tip, value: (p) => p.more?.[x.id], show: (p) => { const v = p.more?.[x.id]; return v === undefined ? '—' : x.tone === 'sign' ? signed(x.as, v) : SAY[x.as](v); }, ...(x.tone === 'down' ? { tone: (p: Part) => ((p.more?.[x.id] ?? 0) <= -LEAST[x.as] ? 'down' : '') } : {}), ...(x.sums ? { sums: true } : {}) });
  }
  if (page.traffic) {
    const from = page.costsFrom ? `. Hauling costs are kept from ${page.costsFrom}, so choose a period that starts there to see them` : '';
    // An older game has no hauling costs for a while, and a column of dashes says no more than the tile does.
    const costed = page.cost !== undefined || page.parts.some((p) => p.cost !== undefined);
    if (page.spending) cols.push({ id: 'earned', unit: 'money', label: 'Earned', tip: 'What the traffic paid', value: (p) => p.earned, show: (p) => sum(p.earned) });
    else if (costed) cols.push({ id: 'cost', unit: 'money', label: 'Cost to haul', tip: `Running the trains for it, with the wear on the track. Keeping up the line itself is not in it${from}`, value: (p) => p.cost, show: (p) => sum(p.cost) });
    if (costed) cols.push({ id: 'cleared', unit: 'money', label: 'Cleared', tip: `What it paid less what it cost to haul${from}`, value: (p) => p.cleared, show: (p) => sum(p.cleared), tone: (p) => ((p.cleared ?? 0) < 0 ? 'down' : '') });
    if (page.parts.some((p) => p.tons || p.riders)) cols.push({ id: 'carried', unit: 'count', label: 'Carried', tip: 'Tons of freight, or passengers', value: (p) => (p.tons ?? 0) || (p.riders ?? 0) || undefined, show: (p) => <span data-tip={carriedTip(p)}>{carried(p)}</span> });
  }
  const has = (f: (p: Part) => unknown) => page.parts.some((p) => f(p) !== undefined);
  if (page.counts && has((p) => p.count)) cols.push({ id: 'count', unit: 'count', label: page.counts, tip: page.counts === 'Tons' ? 'Tons sold over the period' : 'How many are held', value: (p) => p.count, show: (p) => (p.count === undefined ? '—' : count(p.count)) });
  if (has((p) => p.price)) cols.push({ id: 'price', unit: 'price', label: 'Price', tip: `The market’s price of one ${page.asOf ?? ''}`.trim(), value: (p) => p.price, show: (p) => (p.price === undefined ? '—' : quoted(p.price)) });
  if (has((p) => p.paid)) cols.push({ id: 'paid', unit: 'money', label: 'Paid you', tip: 'Dividends, coupons and profits over the period', value: (p) => p.paid, show: (p) => sum(p.paid) });
  if (moneyRow && !page.average && total > 0 && page.parts.every((p) => p.main >= 0)) cols.push({ id: 'share', unit: 'share', label: 'Share', tip: 'Of the whole page', value: (p) => p.main / total, show: (p) => formatPct(p.main / total) });
  return cols;
}

/** One tile beside the figure. */
function FactTile({ label, value, sub, tip, tone: t, onClick }: { label: string; value: ReactNode; sub?: string; tip?: string; tone?: string; onClick?: () => void }) {
  return (
    <div className="fin-tile">
      <dt data-tip={tip}>{label}</dt>
      <dd>{onClick ? <button type="button" className={`link office-fact ${t ?? ''}`} onClick={onClick}><strong>{value}</strong></button> : <strong className={t}>{value}</strong>}{sub && <span className="quiet">{sub}</span>}</dd>
    </div>
  );
}

/** A fact of the page's own as it is printed. */
const factValue = (f: Fact): ReactNode => (typeof f.value === 'string' ? f.value : f.as === 'share' ? formatPct(f.value).replace('-', '−') : f.as === 'price' ? quoted(f.value) : f.as === 'cents' ? toTheCent(f.value) : f.as === 'count' ? count(f.value) : formatDollars(f.value));

export function StatisticiansOffice({ game, network, at, go }: { game: RailGameState; network: Network; at: OfficeVisit; go: (v: OfficeVisit) => void }) {
  const page = useMemo(() => officePage(game, network, at.view), [game, network, at.view]);
  const [sort, setSort] = useState<{ key: string; sort: TableSort }>({ key: '', sort: { key: null, desc: false } });
  const [whole, setWhole] = useState('');
  // Another page is read from its top, wherever the last one was left.
  const room = useRef<HTMLElement>(null);
  const place = JSON.stringify(at.view.path);
  useEffect(() => { room.current?.closest('.drawer')?.scrollTo(0, 0); }, [place]);
  const { view } = page;
  const roads = officeRoads(game);
  const move = (change: Partial<OfficeView>) => go(visit(at, { ...view, ...change }));
  const open = (step: Step) => move({ path: [...view.path, step], split: undefined });
  const word = isBritain(game.scenarioId) ? 'railway' : 'railroad';

  const here = roomOf(view.path);
  const rooms = (
    <span className="segmented office-rooms" role="group" aria-label="Whose books">
      {ROOMS.filter((r) => !r.open || r.open(game)).map((r) => <button key={r.id} type="button" className={r.id === here ? 'active' : ''} aria-pressed={r.id === here} data-tip={r.tip} onClick={() => move({ path: r.path, split: undefined, beside: typeof view.beside === 'object' ? 'before' : view.beside })}>{word === 'railway' ? r.label.replace('roads', 'railways') : r.label}</button>)}
    </span>
  );
  if (here === 'roads' && !roads.length) return (
    <section className="office">
      <header className="office-head"><h2>The Statistician’s Office<Help topic="office" /></h2>{rooms}</header>
      <p className="office-none">You run no {word} yet. Take the chair of one and its books open here.</p>
    </section>
  );

  const unit = page.unit ?? 'money';
  const say = SAY[unit];
  const years = view.period.unit === 'all';
  const time = page.split === 'time';
  // A sort lasts while you go down the same split, and the months keep their order until you ask for another.
  const sortKey = time ? 'time' : 'parts';
  // Lines that take away from one another have no share of the whole.
  const cols = columnsOf(page, page.split !== 'account' && page.split !== 'moved' && !page.apart);
  const byLane = page.split === 'lane' || page.split === 'from' || page.split === 'to';
  const chosen: TableSort = (sort.key === sortKey || (sort.key === 'loss' && byLane)) && cols.some((c) => c.id === sort.sort.key) ? sort.sort : time || page.split === 'account' ? { key: null, desc: false } : { key: 'main', desc: true };
  // What is only left over stands under the lines that have a name, whatever the order.
  const first = page.parts.filter((p) => p.start);
  const named = sortRows(page.parts.filter((p) => !p.rest && !p.start), chosen, (p, k) => cols.find((c) => c.id === k)?.value(p));
  const rest = sortRows(page.parts.filter((p) => p.rest), chosen, (p, k) => cols.find((c) => c.id === k)?.value(p));
  const rows = [...named, ...rest];
  const col = cols.find((c) => c.id === chosen.key) ?? cols[0]!;
  const partTip = (p: Part) => bullets(p.label, ...cols.map((c) => { const v = c.id === 'carried' ? carried(p) : c.show(p); return typeof v === 'string' && v !== '—' ? `${c.label} ${v}` : undefined; }));
  const openPart = (p: Part) => (p.step ? () => open(p.step!) : p.period ? () => move({ period: p.period!, split: undefined }) : p.view ? () => move({ split: undefined, ...p.view! }) : undefined);
  const pageId = JSON.stringify([view.path, page.split]);
  const kept = whole === pageId || named.length <= ROWS + 5 ? named : named.slice(0, ROWS);
  const more = named.slice(kept.length);
  const drawn = (list: Part[]) => list.filter((p) => { const v = col.value(p); return v !== undefined && Math.abs(v) >= 2 * LEAST[col.unit]; });
  const bars: Bar[] = (drawn(named).length > 2 ? drawn(named) : drawn(rows)).slice(0, BARS)
    .map((p) => ({ key: p.key, label: p.label, tip: partTip(p), value: col.value(p)!, ...(col.id === 'main' && p.beside !== undefined && !page.apart ? { beside: p.beside } : {}), ...(p.rest ? { rest: true } : {}), ...(openPart(p) ? { open: openPart(p)! } : {}) }));
  const asLine = time && page.parts.length > 4;
  const linePoints: LinePoint[] = asLine ? page.parts.map((p) => ({ key: p.key, label: p.label, short: shortMonth(p.label), value: col.value(p) ?? 0, ...(col.id === 'main' && p.beside !== undefined && !page.apart ? { beside: p.beside } : {}), ...(openPart(p) ? { open: openPart(p)! } : {}) })) : [];
  const asTrend = !asLine && !bars.length && page.trend.length > 1;
  const trendSpan = page.trend.length ? `${page.trend[0]!.label} to ${page.trend.at(-1)!.label.replace('Today', 'today')}` : '';
  const change = page.beside === undefined ? undefined : page.main - page.beside;
  const toMonth = (end: number) => move({ period: page.yearly ? { unit: 'one', year: Math.floor(end / 12) } : { unit: 'month', end } });
  // All the years together have no time before them to be set beside.
  const besideValue = typeof view.beside === 'object' ? JSON.stringify(view.beside) : years ? 'none' : view.beside;
  const times = years ? [] : page.times ?? ['before', 'lastYear'];
  const groups = [...new Set((page.besides ?? []).map((b) => b.group))];
  const units = page.periods ?? UNITS.map(({ id, ...u }) => ({ unit: id, ...u }));
  const single = page.tons && page.riders ? undefined : page.tons || page.riders;
  const each = page.tons ? 'ton' : 'passenger';
  const splitLabel = (s: SplitId) => (page.splitNames?.[s] ?? (s === page.split && page.splitName && s !== 'holding' ? page.splitName : s === 'time' ? (years ? 'Year' : 'Month') : s === 'road' && word === 'railway' ? 'Railway' : s === 'state' && word === 'railway' ? 'Country' : SPLIT[s].label));
  const plateTitle = !page.split ? page.title : page.split === 'moved' ? `${page.title}, ${(page.splitNames?.moved ?? 'what moved it').toLowerCase()}` : UNSAID.includes(page.split) ? page.title : `${page.title}, by ${splitLabel(page.split).toLowerCase()}`;
  const when = page.asOf ? ` ${page.asOf}` : `, ${page.period}`;

  return (
    <section className="office" ref={room} aria-label="The Statistician’s Office">
      <header className="office-head">
        <h2>The Statistician’s Office<Help topic="office" /></h2>
        {rooms}
        <nav className="office-path" aria-label="Where you are">
          <button type="button" className="office-back" disabled={!at.back.length} aria-label="Back to the last page" data-tip="Back to the last page (Backspace)" onClick={() => go(goBack(at))}>◂</button>
          <ol>
            {page.crumbs.map((c, i) => {
              const last = i === page.crumbs.length - 1;
              return <li key={i}>{last ? <span aria-current="page">{c.label}</span> : <button type="button" className="link" onClick={() => move({ path: c.path, split: undefined })}>{c.label}</button>}</li>;
            })}
          </ol>
        </nav>
      </header>

      <div className="office-tools">
        {page.splits.length > 0 && (
          <span className="office-tool" role="group" aria-label="Split by">
            <span className="label">Split by</span>
            <span className="segmented">
              {page.splits.map((s) => <button key={s} type="button" className={s === page.split ? 'active' : ''} aria-pressed={s === page.split} data-tip={s === 'time' && (years || page.yearly) ? 'Year by year' : SPLIT[s].tip} onClick={() => move({ split: s })}>{splitLabel(s)}</button>)}
            </span>
          </span>
        )}
        {units.length > 0 && <span className="office-tool" role="group" aria-label="Period">
          <span className="label">Period</span>
          <span className="segmented">
            {units.map((u) => { const on = view.period.unit === u.unit || (u.unit === 'all' && view.period.unit === 'one'); return <button key={u.unit} type="button" className={on ? 'active' : ''} aria-pressed={on} data-tip={u.tip} onClick={() => move({ period: { unit: u.unit } as Period })}>{u.label}</button>; })}
          </span>
          <Stepper page={page} set={(period) => move({ period })} />
        </span>}
        {times.length + groups.length > 0 && <label className="office-tool">
          <span className="label">Set beside</span>
          <select value={besideValue} onChange={(e) => { const v = e.target.value; move({ beside: (v.startsWith('{') ? JSON.parse(v) : v) as Beside }); }}>
            {times.includes('before') && <option value="before">{page.periods ? 'The count before' : 'The period before'}</option>}
            {times.includes('lastYear') && <option value="lastYear">A year before</option>}
            {groups.map((g) => <optgroup key={g} label={g}>{page.besides!.filter((b) => b.group === g).map((b) => { const v = JSON.stringify(b.to); return <option key={v} value={v}>{b.label}</option>; })}</optgroup>)}
            <option value="none">Nothing</option>
          </select>
        </label>}
      </div>

      <div key={place} className={`office-body${page.split ? '' : ' alone'}`}>
        <div className="office-left">
          {!page.bare && <div className="office-figure">
            <div>
              <p className="label">{page.measure}{when}</p>
              <p className={`office-sum${page.main < 0 && !page.spending ? ' down' : ''}`}>{say(page.main)}{unit === 'tons' ? ' tons' : ''}</p>
              {change !== undefined && page.besideLabel && (
                <p className="office-change"><span className={tone(change, page.spending, LEAST[unit])}>{change >= LEAST[unit] ? '▲' : change <= -LEAST[unit] ? '▼' : '='} {say(Math.abs(change))}{page.beside && unit !== 'usual' && Math.abs(change) >= LEAST[unit] && typeof view.beside !== 'object' ? `, ${formatPct(Math.abs(change / page.beside), Math.abs(change / page.beside) < 0.095 ? 1 : 0)}` : ''}</span> <span className="quiet">{page.since ?? againstWhat(view, page)}</span></p>
              )}
            </div>
            {page.doors.length > 0 && <div className="office-doors">{page.doors.map((d) => <button key={d.label} type="button" className="small" data-tip={d.tip} onClick={() => go(visit(at, d.to))}>{d.label} ▸</button>)}</div>}
          </div>}

          {page.facts.length > 0 && (
            <dl className="fin-tiles office-facts">
              {page.facts.map((f) => <FactTile key={f.label} label={f.label} value={factValue(f)} {...(f.sub ? { sub: f.sub } : {})} {...(f.tip ? { tip: f.tip } : {})} {...(f.tone ? { tone: f.tone } : {})} {...(f.to ? { onClick: () => go(visit(at, f.to!)) } : {})} />)}
            </dl>
          )}

          {page.traffic && (
            <dl className="fin-tiles office-facts">
              {page.spending && <FactTile label="Earned" value={sum(page.earned)} />}
              {!page.spending && <FactTile label="Cost to haul" value={sum(page.cost)} tip="Running the trains for it, with the wear on the track" sub={page.costsFrom ? `Kept from ${page.costsFrom}` : page.cost === undefined ? 'Kept from now on' : page.earned ? `${formatPct(page.cost / page.earned, 0)} of what it paid` : undefined} />}
              <FactTile label="Cleared" value={sum(page.cleared)} tone={tone(page.cleared)} tip="What it paid less what it cost to haul. Keeping up the line and interest come out of it" />
              {(page.tons || page.riders) && <FactTile label="Carried" value={carried(page)} sub={page.tons && page.riders ? `and ${count(page.riders)} riders` : undefined} />}
              {single !== undefined && page.earned !== undefined && <FactTile label={`A ${each} pays`} value={toTheCent(page.earned / single)} />}
              {single !== undefined && page.cost !== undefined && <FactTile label={`A ${each} costs`} value={toTheCent(page.cost / single)} />}
              {page.losing && <FactTile label="Lanes at a loss" value={`${count(page.losing.lanes)} of ${count(page.losing.of)}`} tone={page.losing.lanes ? 'down' : ''} sub={page.losing.lanes ? `${formatDollars(page.losing.lost)} lost` : undefined} tip="Lanes booked by name that cost more to haul than they paid. Click to see them, the worst first"
                onClick={page.splits.includes('lane') || page.splits.includes('from') || page.splits.includes('to') ? () => { setSort({ key: 'loss', sort: { key: 'cleared', desc: false } }); move({ split: page.splits.includes('lane') ? 'lane' : page.splits.includes('to') ? 'to' : 'from' }); } : undefined} />}
            </dl>
          )}

          {page.bare ? <div className="office-plates">
            {page.parts.filter((p) => p.trend?.length).map((p) => (
              <figure key={p.key} className="office-plate">
                <figcaption><strong>{openPart(p) ? <button type="button" className="link" onClick={openPart(p)}>{p.label}</button> : p.label}{p.note && <span> {p.note}</span>}</strong></figcaption>
                <Line height={150} unit={unit} name={p.label} points={trendPoints(p.trend!, (end) => move({ path: [...view.path, p.step!], split: undefined, period: { unit: 'month', end } }))} />
              </figure>
            ))}
          </div> : <figure className="office-plate">
            <figcaption><strong>{plateTitle}</strong><span>{asTrend || (time && page.yearly) ? trendSpan : page.partWhen ? page.partWhen : page.asOf && page.split !== 'moved' && !time ? page.asOf.replace(/^./, (x) => x.toUpperCase()) : page.period}{col.id !== 'main' ? `. ${col.label}` : ''}</span></figcaption>
            {asLine ? <Line points={linePoints} name={col.label} unit={col.unit} {...(page.besideLabel ? { besideName: page.besideLabel } : {})} />
              : bars.length ? <Bars bars={bars} say={unit === 'usual' && page.split === 'moved' ? (n) => signed('usual', n) : SAY[col.unit]} from={col.unit === 'usual' && page.split !== 'moved' ? 1 : 0} signed={col.unit !== 'usual' && (col.id === 'cleared' || col.id === 'change' || !page.spending)} {...(page.besideLabel ? { besideName: page.besideLabel } : {})} />
              : asTrend ? <Line points={trendPoints(page.trend, toMonth)} name={page.measure} unit={unit} />
              : <p className="quiet">The books hold nothing to draw for this period.</p>}
          </figure>}

          {(!time || (years && !asLine)) && page.split && page.trend.length > 2 && (
            <figure className="office-plate">
              <figcaption><strong>{page.title}, {page.yearly ? 'year by year' : 'month by month'}</strong><span>{trendSpan}</span></figcaption>
              <Line height={170} unit={unit} name={page.measure} points={trendPoints(page.trend, toMonth)} />
            </figure>
          )}
        </div>

        {page.split && (
          <div className="office-right table-scroll">
            <table className="market-table office-table" aria-label={plateTitle}>
              <thead>
                <tr>
                  <th scope="col">{splitLabel(page.split)}</th>
                  {cols.map((c) => <th key={c.id} scope="col" className="num" aria-sort={ariaSort(chosen, c.id)}><button type="button" className="sort-head" data-tip={c.tip} onClick={() => setSort({ key: sortKey, sort: nextSort(chosen, c.id) })}>{c.label}{sortMark(chosen, c.id)}</button></th>)}
                </tr>
              </thead>
              <tbody>
                {[...first, ...kept, ...(more.length ? ['more' as const] : []), ...rest].map((p) => {
                  if (p === 'more') return (
                    <tr key="more" className="more">
                      <th scope="row"><button type="button" className="link" onClick={() => setWhole(pageId)}>Show {count(more.length)} more</button></th>
                      {cols.map((c) => <td key={c.id} className="num quiet">{c.id === 'main' && !page.average ? say(more.reduce((a, x) => a + x.main, 0)) : ''}</td>)}
                    </tr>
                  );
                  const to = openPart(p);
                  return (
                    <tr key={p.key} className={`${to ? 'opens' : ''}${p.rest || p.start ? ' rest' : ''}`} onClick={to}>
                      <th scope="row">{to ? <button type="button" className="link" data-tip={p.tip} onClick={(e) => { e.stopPropagation(); to(); }}>{p.label}</button> : <span data-tip={p.tip}>{p.label}</span>}{p.note && <span className="quiet small office-word"> {p.note}</span>}</th>
                      {cols.map((c) => <td key={c.id} className={`num ${c.tone?.(p) ?? ''}`}>{c.show(p)}</td>)}
                    </tr>
                  );
                })}
              </tbody>
              {!page.apart && <tfoot>
                <tr>
                  <th scope="row">{page.average ? 'Average' : page.title}</th>
                  {cols.map((c) => <td key={c.id} className="num">{footOf(page, c)}</td>)}
                </tr>
              </tfoot>}
            </table>
            {page.shared && <p className="quiet small office-note" data-tip={page.shared}>Shared out by the payroll and usual prices</p>}
          </div>
        )}
      </div>
    </section>
  );
}

/** What a change is counted from, for a page that does not say. */
function againstWhat(view: OfficeView, page: OfficePage): string {
  const { beside, period } = view;
  if (typeof beside === 'object') return `against ${'road' in beside ? 'the ' : ''}${page.besideLabel === 'You' || page.besideLabel === 'Yours' ? page.besideLabel.toLowerCase() : page.besideLabel}`;
  return beside === 'lastYear' ? 'on a year before' : period.unit === 'one' ? `on ${page.besideLabel}` : 'on the period before';
}

/** The foot of a column: the page's own figure, or the sum of the lines where they have one. */
function footOf(page: OfficePage, c: Col): ReactNode {
  const say = SAY[page.unit ?? 'money'];
  const change = page.beside === undefined ? undefined : page.main - page.beside;
  const all = (f: (p: Part) => number | undefined) => page.parts.reduce((a, p) => a + (f(p) ?? 0), 0);
  switch (c.id) {
    case 'main': return say(page.main);
    case 'beside': return page.beside === undefined ? '—' : say(page.beside);
    case 'change': return change === undefined ? '—' : signed(page.unit ?? 'money', change);
    case 'earned': return sum(page.earned);
    case 'cost': return sum(page.cost);
    case 'cleared': return sum(page.cleared);
    case 'carried': return carried(page);
    case 'count': return page.counts === 'Tons' ? count(all((p) => p.count)) : '';
    case 'price': return '';
    case 'paid': return formatDollars(all((p) => p.paid));
    case 'share': return formatPct(1, 0);
    default: return c.sums ? SAY[c.unit](all(c.value)) : '';
  }
}

/** A price as the tape prints it, and what is under a dollar in cents. */
const quoted = (p: number): string => (p >= 1 ? eighths(p) : toTheCent(p));

function Stepper({ page, set }: { page: OfficePage; set: (p: Period) => void }) {
  const { earlier, later } = page;
  return (
    <span className="office-step">
      <button type="button" aria-label="The period before" disabled={!earlier} onClick={() => earlier && set(earlier)}>◂</button>
      <output aria-live="polite">{page.period}</output>
      <button type="button" aria-label="The period after" disabled={!later} onClick={() => later && set(later)}>▸</button>
    </span>
  );
}
