import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isBritain } from '../../sim/rail/era';
import type { Network } from '../../sim/rail/network';
import type { RailAction, RailGameState } from '../../sim/rail/railGame';
import { OPENING_VIEW, type Beside, type Fact, type OfficePage, type OfficeView, type Period, type SplitId, type Step } from '../../sim/rail/officeBooks';
import { officeRoads, otherRoads } from '../../sim/rail/officeRoads';
import { hasRegionMarkets } from '../../sim/rail/regionMarkets';
import { officePage } from '../../sim/rail/statistician';
import { formatDollars, formatPct } from '../format';
import { Help } from './Icons';
import { Atlas, KeepPlate } from './officeAtlas';
import { Line, trendPoints } from './officeChart';
import { CopyTable } from './officeCopy';
import { count, LEAST, SAY, toTheCent } from './officeFigures';
import { asking, doorOf, monthOf, ownOrder, PagePicture, pictureOf } from './officePicture';
import { carried, columnsOf, footOf, linesOf, quoted, sum, tableText, tone } from './officeTable';
import { ariaSort, nextSort, sortMark, type TableSort } from './tableSort';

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
  { id: 'plates', label: 'Your atlas', tip: 'The pages you have kept, with the figures of the day', path: [{ k: 'plates' }] },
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

interface OfficeProps { game: RailGameState; network: Network; at: OfficeVisit; go: (v: OfficeVisit) => void; act: (a: RailAction) => void }

export function StatisticiansOffice(props: OfficeProps) {
  const { game, network, at, go, act } = props;
  const { view } = at;
  // Somebody else's road is among the other roads, by whatever way you came to it.
  const [first] = view.path;
  const room = first?.k === 'road' && otherRoads(game).includes(first.id) ? 'rivals' : roomOf(view.path);
  const word = isBritain(game.scenarioId) ? 'railway' : 'railroad';
  const head = (
    <>
      <h2>The Statistician’s Office<Help topic="office" /></h2>
      <span className="segmented office-rooms" role="group" aria-label="Whose books">
        {ROOMS.filter((r) => !r.open || r.open(game)).map((r) => <button key={r.id} type="button" className={r.id === room ? 'active' : ''} aria-pressed={r.id === room} data-tip={r.tip} onClick={() => go(visit(at, { ...view, path: r.path, split: undefined, picture: undefined, beside: typeof view.beside === 'object' ? 'before' : view.beside }))}>{word === 'railway' ? r.label.replace('roads', 'railways') : r.label}</button>)}
      </span>
    </>
  );
  if (room === 'plates') return (
    <section className="office" aria-label="The Statistician’s Office">
      <header className="office-head">{head}</header>
      <Atlas game={game} network={network} open={(v) => go(visit(at, v))} act={act} />
    </section>
  );
  if (room === 'roads' && !officeRoads(game).length) return (
    <section className="office">
      <header className="office-head">{head}</header>
      <p className="office-none">You run no {word} yet. Take the chair of one and its books open here.</p>
    </section>
  );
  return <Page {...props} head={head} />;
}

function Page({ game, network, at, go, act, head }: OfficeProps & { head: ReactNode }) {
  const page = useMemo(() => officePage(game, network, at.view), [game, network, at.view]);
  const [sort, setSort] = useState<{ key: string; sort: TableSort }>({ key: '', sort: { key: null, desc: false } });
  const [whole, setWhole] = useState('');
  // Another page is read from its top, wherever the last one was left.
  const room = useRef<HTMLElement>(null);
  const place = JSON.stringify(at.view.path);
  useEffect(() => { room.current?.closest('.drawer')?.scrollTo(0, 0); }, [place]);
  const { view } = page;
  const to = (v: OfficeView) => go(visit(at, v));
  const move = (change: Partial<OfficeView>) => to({ ...view, ...('path' in change ? { picture: undefined } : {}), ...change });
  const word = isBritain(game.scenarioId) ? 'railway' : 'railroad';

  const unit = page.unit ?? 'money';
  const say = SAY[unit];
  const years = view.period.unit === 'all';
  const time = page.split === 'time';
  // A sort lasts while you go down the same split, and the months keep their order until you ask for another.
  const sortKey = time ? 'time' : 'parts';
  const cols = columnsOf(page);
  const byLane = page.split === 'lane' || page.split === 'from' || page.split === 'to';
  const chosen: TableSort = (sort.key === sortKey || (sort.key === 'loss' && byLane)) && cols.some((c) => c.id === sort.sort.key) ? sort.sort : ownOrder(page);
  // What is only left over stands under the lines that have a name, whatever the order.
  const { first, named, rest } = linesOf(page, cols, chosen);
  const pageId = JSON.stringify([view.path, page.split]);
  const kept = whole === pageId || named.length <= ROWS + 5 ? named : named.slice(0, ROWS);
  const more = named.slice(kept.length);
  const picture = pictureOf(page, cols, chosen, to);
  const change = page.beside === undefined ? undefined : page.main - page.beside;
  const toMonth = (end: number) => to(monthOf(page, end));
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
  const asTrend = picture.kind === 'trend';
  const byMonths = page.yearly ? 'year by year' : 'month by month';

  return (
    <section className="office" ref={room} aria-label="The Statistician’s Office">
      <header className="office-head">
        {head}
        <nav className="office-path" aria-label="Where you are">
          <button type="button" className="office-back" disabled={!at.back.length} aria-label="Back to the last page" data-tip="Back to the last page (Backspace)" onClick={() => go(goBack(at))}>◂</button>
          <ol>
            {page.crumbs.map((c, i) => {
              const last = i === page.crumbs.length - 1;
              return <li key={i}>{last ? <span aria-current="page">{c.label}</span> : <button type="button" className="link" onClick={() => move({ path: c.path, split: undefined })}>{c.label}</button>}</li>;
            })}
          </ol>
          <KeepPlate key={JSON.stringify([view.path, view.split])} game={game} page={page} act={act} />
        </nav>
      </header>

      <div className="office-tools">
        {page.splits.length > 0 && (
          <span className="office-tool" role="group" aria-label="Split by">
            <span className="label">Split by</span>
            <span className="segmented">
              {page.splits.map((s) => <button key={s} type="button" className={s === page.split ? 'active' : ''} aria-pressed={s === page.split} data-tip={s === 'time' && (years || page.yearly) ? 'Year by year' : SPLIT[s].tip} onClick={() => move({ split: s, picture: s === 'time' || time ? undefined : asking(page, picture.kind === 'map' ? 'map' : 'ranks', s) })}>{splitLabel(s)}</button>)}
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
                <figcaption><strong>{p.step ? <button type="button" className="link" onClick={doorOf(page, p, to)}>{p.label}</button> : p.label}{p.note && <span> {p.note}</span>}</strong></figcaption>
                <Line height={150} unit={unit} name={p.label} points={trendPoints(p.trend!, (end) => move({ path: [...view.path, p.step!], split: undefined, period: { unit: 'month', end } }))} />
              </figure>
            ))}
          </div> : <figure className="office-plate">
            {page.map && <span className="segmented office-draw" role="group" aria-label="Drawn as">
              {([['map', 'Map', 'As bands along the lines, as wide as what went over them'], ['ranks', time ? 'Line' : 'Bars', time ? 'Month by month' : 'The largest lines, longest first']] as const).map(([id, label, tip]) => {
                const on = (picture.kind === 'map') === (id === 'map');
                return <button key={id} type="button" className={on ? 'active' : ''} aria-pressed={on} data-tip={tip} onClick={() => to({ ...view, picture: asking(page, id) })}>{label}</button>;
              })}
            </span>}
            <figcaption><strong>{picture.kind === 'map' ? `${page.title} on the map` : plateTitle}</strong><span>{asTrend || (time && page.yearly) ? picture.span : page.partWhen ? page.partWhen : page.asOf && page.split !== 'moved' && !time ? page.asOf.replace(/^./, (x) => x.toUpperCase()) : page.period}{picture.kind !== 'map' && picture.col.id !== 'main' ? `. ${picture.col.label}` : ''}</span></figcaption>
            <PagePicture game={game} network={network} page={page} picture={picture} go={to} />
          </figure>}

          {(!time || (years && picture.kind !== 'line')) && page.split && page.trend.length > 2 && (
            <figure className="office-plate">
              <figcaption><strong>{page.title}, {byMonths}</strong><span>{picture.span}</span></figcaption>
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
                  const open = doorOf(page, p, to);
                  return (
                    <tr key={p.key} className={`${open ? 'opens' : ''}${p.rest || p.start ? ' rest' : ''}`} onClick={open}>
                      <th scope="row">{open ? <button type="button" className="link" data-tip={p.tip} onClick={(e) => { e.stopPropagation(); open(); }}>{p.label}</button> : <span data-tip={p.tip}>{p.label}</span>}{p.note && <span className="quiet small office-word"> {p.note}</span>}</th>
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
            <div className="office-under">
              {page.shared && <p className="quiet small office-note" data-tip={page.shared}>Shared out by the payroll and usual prices</p>}
              <CopyTable text={() => tableText(page, cols, chosen, [...page.crumbs.map((c) => c.label), page.measure].join(', '), splitLabel(page.split!))} />
            </div>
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
