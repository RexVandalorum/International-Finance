import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { FIRM_LOT, firmFloat, shortOfFirm } from '../../sim/rail/firmMarket';
import { coin } from '../../sim/rail/money';
import { MONTH_NAMES, worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { blockMen, forMen, hasCompanies } from '../../sim/rail/worksCompany';
import { formatDollars, formatDollarsCompact, formatPct } from '../format';
import { firmBooksOf, fortuneOf, OfficeDoor, type DoorTo } from './officeDoor';
import { Sparkline } from '../Sparkline';
import { bullets } from './ActionTiles';
import { useColumnWidths } from './colWidths';
import { askProblem, companyGroups, companyRows, townWorks, type CompanyGroup, type CompanyRow } from './companyRows';
import { ColumnViewEditor, ViewMenu } from './Controls';
import { back, Chair, Extras, FirmDesk, OwnersBar, shortFirmName, Town, Trades } from './FirmStocks';
import { Icon } from './Icons';
import { WorksGlyph } from './IndustryDesk';
import type { IndustryPick } from './IndustryDrawer';
import { OrderForm } from './Orders';
import { Swatch } from './RailDetail';
import { baronColor } from './selection';
import { LineGlyph } from './ShippingDesk';
import { ariaSort, nextSort, sortMark, sortRows, useTableSort, type TableSort } from './tableSort';
import { MAX_TABLE_VIEWS, tableViews, type TableView } from './tableViews';
import { useTradeSize } from './TradeSize';

// The Industry drawer's list of every company but the railroads, laid out like
// the share list: groups by who owns them, the player's own columns, the same
// buttons to buy and sell, and a row that opens to the rest.

type Ctx = { game: RailGameState; r: CompanyRow };
interface Col {
  label: string;
  tip: string;
  show: (c: Ctx) => ReactNode;
  cls?: (c: Ctx) => string;
  /** What the column sorts by; undefined goes last either way. */
  sort: (c: Ctx) => number | string | undefined;
  /** Words, not figures: set left, and sorted A to Z first. */
  text?: boolean;
}

const dash = '–';
const signed = (n: number) => (Math.abs(n) < 0.0005 ? 'unch.' : `${n > 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(1)}%`);
const moved = (n: number | undefined) => (n === undefined ? '' : n > 0.0005 ? 'up' : n < -0.0005 ? 'down' : 'quiet');
const compact = (n: number | undefined) => (n === undefined ? dash : formatDollarsCompact(n));
const quoteOf = (r: CompanyRow) => r.firm?.f.quote;
const move = (r: CompanyRow, months: number) => (quoteOf(r) ? back(r.firm!.f, months) : undefined);
const town = ({ game, r }: Ctx) => r.towns.map((t) => worldOf(game).network.cities.get(t)?.name ?? t).join(', ');

/** Where the Statistician's Office keeps the books of a company of yours, and your part of one. */
const booksDoor = (r: CompanyRow): DoorTo | undefined => {
  const [, kind, id] = /^(works|company|line):(\d+)$/.exec(r.id) ?? [];
  return r.page && r.net !== undefined && kind ? firmBooksOf(kind as 'works' | 'company' | 'line', Number(id)) : undefined;
};
const valueDoor = (r: CompanyRow): DoorTo | undefined => {
  const [, kind, id] = /^(works|company|line):(\d+)$/.exec(r.id) ?? [];
  if (!r.value || !kind) return undefined;
  return !r.page ? fortuneOf('industrials', r.id) : kind === 'line' ? fortuneOf('shipping', id) : fortuneOf('works', kind === 'company' ? `co:${id}` : id);
};

const COLS = {
  worth: { label: 'Worth', tip: 'All its shares at the price on the Exchange, or its plant, its money and a few years of earnings, less its debts', show: ({ r }) => compact(r.worth), cls: () => 'strong', sort: ({ r }) => r.worth },
  net: { label: 'Net', tip: 'Cleared over the last 12 months, after the coupons on its bonds, or the months until it opens', show: ({ r }) => (r.opens ? `in ${r.opens} mo` : <OfficeDoor to={booksDoor(r)}>{compact(r.net)}</OfficeDoor>), cls: ({ r }) => (r.opens ? 'quiet' : (r.net ?? 0) < 0 ? 'down' : ''), sort: ({ r }) => r.net },
  price: { label: 'Price', tip: 'A share on the Exchange', show: ({ r }) => (quoteOf(r) ? coin(quoteOf(r)!.price, 2) : dash), cls: ({ r }) => (quoteOf(r) ? '' : 'quiet'), sort: ({ r }) => quoteOf(r)?.price },
  change: { label: '1 mo', tip: 'The price against a month ago', show: ({ r }) => (move(r, 1) === undefined ? dash : signed(move(r, 1)!)), cls: ({ r }) => moved(move(r, 1)) || 'quiet', sort: ({ r }) => move(r, 1) },
  year: { label: '12 mo', tip: 'The price against a year ago', show: ({ r }) => (move(r, 12) === undefined ? dash : signed(move(r, 12)!)), cls: ({ r }) => moved(move(r, 12)) || 'quiet', sort: ({ r }) => move(r, 12) },
  chart: { label: 'Chart', tip: 'The price over the last two years', show: ({ r }) => (quoteOf(r) ? <Sparkline values={quoteOf(r)!.history} width={72} height={18} label={`${r.name} share price`} /> : dash), sort: ({ r }) => move(r, 24) },
  ask: { label: 'Asks', tip: 'What its owners want for the whole of it, where they would sell', show: ({ r }) => (r.ask ? formatDollarsCompact(r.ask.price) : dash), cls: ({ r }) => (r.ask ? '' : 'quiet'), sort: ({ r }) => r.ask?.price },
  stake: { label: 'Your %', tip: 'Your part of the company', show: ({ r }) => (r.stake ? formatPct(r.stake) : dash), cls: ({ r }) => (r.stake ? '' : 'quiet'), sort: ({ r }) => r.stake },
  held: { label: 'You hold', tip: 'Shares you own, or a minus when short', show: ({ game, r }) => { const s = r.firm && shortOfFirm(game, r.firm.key); return s ? `−${s.shares.toLocaleString('en-US')}` : r.firm?.f.mine ? r.firm.f.mine.toLocaleString('en-US') : dash; }, sort: ({ game, r }) => { const s = r.firm && shortOfFirm(game, r.firm.key); return s ? -s.shares : r.firm?.f.mine || undefined; } },
  value: { label: 'Value', tip: 'What your part is worth', show: ({ r }) => <OfficeDoor to={valueDoor(r)}>{compact(r.value)}</OfficeDoor>, cls: ({ r }) => (r.value === undefined ? 'quiet' : ''), sort: ({ r }) => r.value },
  gain: { label: 'Gain', tip: 'What your part has gained or lost, against what you paid', show: ({ r }) => (r.gain === undefined ? dash : `${r.gain < 0 ? '' : '+'}${formatDollarsCompact(r.gain)}`), cls: ({ r }) => moved(r.gainPct) || 'quiet', sort: ({ r }) => r.gain },
  gainPct: { label: 'Gain %', tip: 'What your part has gained or lost, against what you paid', show: ({ r }) => (r.gainPct === undefined ? dash : signed(r.gainPct)), cls: ({ r }) => moved(r.gainPct) || 'quiet', sort: ({ r }) => r.gainPct },
  revenue: { label: 'Revenue', tip: 'Taken in over the last 12 months', show: ({ r }) => <OfficeDoor to={r.revenue !== undefined && booksDoor(r)}>{compact(r.revenue)}</OfficeDoor>, cls: ({ r }) => (r.revenue === undefined ? 'quiet' : ''), sort: ({ r }) => r.revenue },
  pe: { label: 'P/E', tip: 'What it is worth over a year\'s earnings, where lower is cheaper', show: ({ r }) => ((r.net ?? 0) > 0 && r.worth ? (r.worth / r.net!).toFixed(1) : dash), sort: ({ r }) => ((r.net ?? 0) > 0 && r.worth ? r.worth / r.net! : undefined) },
  yield: { label: 'Yield', tip: 'A year\'s dividends against the price of a share', show: ({ r }) => (r.yield ? formatPct(r.yield, 1) : dash), cls: ({ r }) => (r.yield ? '' : 'quiet'), sort: ({ r }) => r.yield },
  debt: { label: 'Bonds', tip: 'Its bonds outstanding', show: ({ r }) => (r.debt ? formatDollarsCompact(r.debt) : dash), cls: ({ r }) => (r.debt ? '' : 'quiet'), sort: ({ r }) => r.debt },
  treasury: { label: 'Treasury', tip: 'Cash in its treasury, where a minus is notes it owes', show: ({ r }) => compact(r.treasury), cls: ({ r }) => ((r.treasury ?? 0) < 0 ? 'down' : r.treasury === undefined ? 'quiet' : ''), sort: ({ r }) => r.treasury },
  hands: { label: 'Hands', tip: 'Men at work there', show: ({ r }) => (r.hands ? r.hands.toLocaleString('en-US') : dash), cls: ({ r }) => (r.hands ? '' : 'quiet'), sort: ({ r }) => r.hands },
  trade: { label: 'Trade', tip: 'What it does', show: ({ r }) => r.trade, sort: ({ r }) => r.trade, text: true },
  town: { label: 'Town', tip: 'Where it is, or the home port of its boats', show: (c) => town(c) || dash, sort: (c) => town(c) || undefined, text: true },
  owner: { label: 'Run by', tip: 'Who holds the chair', show: ({ r }) => r.owner, sort: ({ r }) => r.owner, text: true },
} satisfies Record<string, Col>;

type ColId = keyof typeof COLS;
const COL_IDS = Object.keys(COLS) as ColId[];
const col = (id: ColId): Col => COLS[id];
const STANDARD: TableView<ColId> = { id: 'standard', name: 'Standard', cols: ['worth', 'net', 'price', 'change', 'stake', 'value', 'gainPct'] };
const useViews = tableViews<ColId>('international-finance:rail:company-views', STANDARD, COL_IDS, ['trade', 'town', 'worth', 'net', 'ask', 'yield']);
const FOLD_KEY = 'international-finance:rail:company-list-folds';

/** The groups rolled up or opened by hand. The rest are as they start. */
function loadFolds(): Partial<Record<CompanyGroup, boolean>> {
  try {
    const v = JSON.parse(localStorage.getItem(FOLD_KEY) ?? '{}') as Record<string, unknown> | null;
    return Object.fromEntries(Object.entries(v ?? {}).filter(([, on]) => typeof on === 'boolean')) as Partial<Record<CompanyGroup, boolean>>;
  } catch {
    return {};
  }
}

const flipped = (set: Set<string>, id: string, on: boolean) => {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
};

const Mark = ({ r }: { r: CompanyRow }) => ('works' in r.mark ? <WorksGlyph kind={r.mark.works} size={13} /> : 'line' in r.mark ? <LineGlyph kind={r.mark.line} size={13} /> : <Icon name={r.mark.icon} size={13} />);

/** Every company on the map but the railroads. */
export function CompanyList({ game, act, open, onCity }: { game: RailGameState; act: (a: RailAction) => void; open: (page: NonNullable<IndustryPick['company']>) => void; onCity?: (id: string) => void }) {
  const views = useViews();
  const { view } = views;
  const [editing, setEditing] = useState(false);
  const [find, setFind] = useState('');
  const [kept, setSort] = useTableSort('international-finance:rail:company-list-sort');
  // A sort on a column the view no longer shows falls back to the listed order.
  const sort: TableSort = kept.key === 'name' || view.cols.includes(kept.key as ColId) ? kept : { key: null, desc: false };
  const [folds, setFolds] = useState(loadFolds);
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [ordering, setOrdering] = useState<Set<string>>(new Set());
  const widths = useColumnWidths('international-finance:rail:company-list-widths');
  const lot = useTradeSize();
  // What the towns own is worked out from the whole map, so not on every day of the month.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const local = useMemo(() => townWorks(game), [game.scenarioId, game.seed, game.year, game.month, game.industries?.length, game.rivalWorks?.length]);
  const all = companyRows(game, local);
  const want = find.trim().toLowerCase();
  const rows = want ? all.filter((r) => `${r.name} ${r.owner} ${r.trade} ${town({ game, r })}`.toLowerCase().includes(want)) : all;
  const groups = companyGroups(game, all).map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.id) })).filter((g) => g.rows.length);
  // The towns' own works start folded, unless there is nothing else to show.
  const isShut = (g: { id: CompanyGroup; shut?: boolean }) => !want && (folds[g.id] ?? (!!g.shut && groups.length > 1));
  const allShut = groups.every(isShut);
  const fold = (next: Partial<Record<CompanyGroup, boolean>>) => {
    const f = { ...folds, ...next };
    setFolds(f);
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify(f));
    } catch {
      // Lasts for this visit.
    }
  };
  const toggle = (id: string) => setOpened(flipped(opened, id, !opened.has(id)));
  const head = (key: string, label: string, cls: string, tip: string, text = false) => (
    <th key={key} scope="col" className={`${cls} resizable`} aria-sort={ariaSort(sort, key)} {...widths.head(key)}>
      <button type="button" className={`sort${sort.key === key ? ' active' : ''}`} data-tip={tip} onClick={() => setSort(nextSort(sort, key, text, key === 'name'))}>{label}{sortMark(sort, key)}</button>
      {widths.grip(key, label)}
    </th>
  );
  const span = view.cols.length + 1;
  const fixed = widths.table(['name', ...view.cols]);
  return (
    <>
      <div className="table-bar">
        <button type="button" className="icon-button owner-fold" aria-expanded={!allShut} data-tip={allShut ? 'Open every group of companies' : 'Fold every group to one line'} onClick={() => fold(Object.fromEntries(groups.map((g) => [g.id, !allShut])))}>
          <span className="caret">{allShut ? '▸' : '▾'}</span>{allShut ? 'Expand All' : 'Collapse All'}
        </button>
        <ViewMenu views={[STANDARD, ...views.views]} current={view.id} pick={(id) => { views.pick(id); setEditing(false); }}
          onNew={views.views.length < MAX_TABLE_VIEWS ? () => { views.add(); setEditing(true); } : undefined}
          onEdit={view.id !== STANDARD.id ? () => setEditing(!editing) : undefined} editing={editing} />
        <input type="search" className="table-find" placeholder="Find" aria-label="Find a company by its name, trade, town or owner" value={find} onChange={(e) => setFind(e.target.value)} />
      </div>
      {editing && view.id !== STANDARD.id && <ColumnViewEditor view={view} all={COL_IDS.map((id) => ({ id, label: col(id).label, tip: col(id).tip }))} change={(v) => views.change({ ...v, cols: v.cols as ColId[] })} remove={() => { views.remove(view.id); setEditing(false); }} />}
      <div className="table-scroll fill-scroll">
        <table className={`market-table rail-table${view.cols.length > 5 ? ' many-cols' : ''} ${fixed.className}`} style={fixed.style}>
          <thead>
            <tr>
              {head('name', 'Company', '', 'The largest first, then A to Z, then Z to A', true)}
              {view.cols.map((id) => head(id, col(id).label, id === 'chart' || col(id).text ? '' : 'num', col(id).tip, col(id).text))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const shut = isShut(g);
              return (
                <Fragment key={g.id}>
                  <tr className="group-row">
                    <th scope="rowgroup" colSpan={span}>
                      <button type="button" className="group-toggle" aria-expanded={!shut} data-tip={g.tip} onClick={() => fold({ [g.id]: !shut })}><span className="caret">{shut ? '▸' : '▾'}</span>{g.baron && <Swatch color={baronColor(worldOf(game).network, g.baron)} />}{g.title}<span className="quiet small"> · {g.rows.length}</span></button>
                    </th>
                  </tr>
                  {!shut && sortRows(g.rows, sort, (r, k) => (k === 'name' ? r.name : col(k as ColId).sort({ game, r }))).map((r) => {
                    const isOpen = opened.has(r.id);
                    const listed = r.firm?.f.quote ? r.firm : undefined;
                    return (
                      <Fragment key={r.id}>
                        <tr data-company={r.id} className={`${isOpen ? 'expanded' : ''}${g.id === 'yours' ? ' owned' : g.id === 'held' ? ' held' : ''}`} onClick={(ev) => { if (!(ev.target as HTMLElement).closest('button, a, input, select')) toggle(r.id); }}>
                          <td className="inst">
                            <div className="inst-line">
                              <span className={`inst-label${listed ? '' : ' alone'}`}>
                                <button type="button" className="expander" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} more on ${r.name}`} onClick={() => toggle(r.id)}>{isOpen ? '▾' : '▸'}</button>
                                <span className="company-mark" data-tip={bullets(`${r.trade}${r.towns.length ? `, ${town({ game, r })}` : ''}`, r.owner !== 'You' && `Owner: ${r.owner}`)}><Mark r={r} /></span>
                                {r.firm && (!r.firm.yours || (r.firm.f.block ?? 0) > 0) && <Chair e={r.firm} />}
                                <button type="button" className={`link inst-name${r.trouble ? ' down' : ''}`} data-tip={[r.name, r.trouble, r.page && 'Open its page'].filter(Boolean).join('. ')} onClick={() => (r.page ? open(r.page) : toggle(r.id))}>{r.firm ? shortFirmName(r.firm.f) : r.name.replace(' and warehouses', '')}</button>
                              </span>
                              {listed && <Trades game={game} act={act} e={listed} lot={lot} />}
                            </div>
                            {isOpen && listed && <Extras game={game} act={act} e={listed} lot={lot} ordering={ordering.has(r.id)} setOrdering={(on) => setOrdering(flipped(ordering, r.id, on))} />}
                          </td>
                          {view.cols.map((id) => <td key={id} className={`${id === 'chart' || col(id).text ? '' : 'num'} ${col(id).cls?.({ game, r }) ?? ''}`}>{col(id).show({ game, r })}</td>)}
                        </tr>
                        {isOpen && (
                          <tr className="row-detail"><td colSpan={span}><div className="exchange row-fit">
                            {listed && ordering.has(r.id) && <OrderForm game={game} act={act} market="firm" asset={listed.key} qty={Math.max(FIRM_LOT, Math.min(lot * FIRM_LOT, firmFloat(listed.f)))} />}
                            {listed ? <FirmDesk game={game} act={act} e={listed} onCity={onCity} onCompany={open} /> : <PrivateDesk game={game} act={act} r={r} onCity={onCity} open={open} />}
                          </div></td></tr>
                        )}
                      </Fragment>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {want && !rows.length && <p className="quiet small">No company by that name.</p>}
      </div>
    </>
  );
}

/** The month so many months from now, and its year where that is another. */
function saleEnd(game: RailGameState, months: number): string {
  const at = game.year * 12 + game.month - 1 + months;
  const year = Math.floor(at / 12);
  return `${MONTH_NAMES[at % 12]}${year === game.year ? '' : ` ${year}`}`;
}

/** What there is to know of a company with no shares on the Exchange, and how to buy it or open its page. */
function PrivateDesk({ game, act, r, onCity, open }: { game: RailGameState; act: (a: RailAction) => void; r: CompanyRow; onCity?: (id: string) => void; open: (page: NonNullable<IndustryPick['company']>) => void }) {
  const problem = r.ask ? askProblem(game, r) : null;
  const facts: [string, ReactNode, string?][] = [
    ['Earnings', r.opens ? `opens in ${r.opens} mo` : r.net === undefined ? 'none yet' : `${formatDollarsCompact(r.net)} a year`],
    ...(r.revenue !== undefined ? [['Revenue', `${formatDollarsCompact(r.revenue)} a year`] as [string, ReactNode]] : []),
    ...(r.worth !== undefined ? [['Worth', formatDollarsCompact(r.worth), 'Its plant, its money and a few years of what it earns, less its debts'] as [string, ReactNode, string]] : []),
    ...(r.hands ? [['Hands', r.hands.toLocaleString('en-US')] as [string, ReactNode]] : []),
    ...(r.treasury !== undefined ? [[r.treasury < 0 ? 'Notes' : 'Treasury', formatDollarsCompact(Math.abs(r.treasury))] as [string, ReactNode]] : []),
    ...(r.debt !== undefined ? [['Bonds', r.debt ? formatDollarsCompact(r.debt) : 'None'] as [string, ReactNode]] : []),
  ];
  return (
    <>
      <strong>{r.name}</strong>
      <div className="small">{r.trade}{r.towns.map((t, i) => <Fragment key={t}>{i ? ', ' : r.firm?.kind === 'line' ? ', from ' : ' at '}<Town game={game} id={t} onCity={onCity} /></Fragment>)}{r.owner !== 'You' && <span className="quiet"> · {r.owner}</span>}</div>
      <dl className="desk-facts small">{facts.map(([k, v, tip]) => <div key={k} data-tip={tip}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {r.firm && hasCompanies(game.scenarioId) && (r.stake ?? (r.firm.f.block ? 0 : 1)) < 1 && <OwnersBar f={r.firm.f} yours={r.firm.yours} />}
      {r.unlisted && hasCompanies(game.scenarioId) && <p className="small quiet">{r.unlisted}</p>}
      {r.until && <p className="small">For sale until {saleEnd(game, r.until)}, for less than it is worth.</p>}
      {(r.page || r.ask || r.block) && (
        <div className="desk-row">
          {r.page && <button type="button" className="secondary" onClick={() => open(r.page!)}>Open its page</button>}
          {r.ask && !r.opens && <button type="button" className="secondary" disabled={!!problem} data-tip={problem ?? (r.until ? 'What its sellers will take for it now' : 'Its plant and a few years of what it earns, and a fifth over for the owners')} onClick={() => act(r.ask!.act)}>Buy it, {formatDollars(r.ask.price)}</button>}
          {r.block && <button type="button" className="secondary" disabled={!!r.block.problem} data-tip={r.block.problem ?? `The ${formatPct((r.firm!.f.block ?? 0) / Math.max(1, r.firm!.f.shares ?? 1))} held by ${blockMen(r.firm!.f)}, and the chair with it`} onClick={() => act(r.block!.act)}>Buy {forMen(r.firm!.f, 'him', 'them')} out, {formatDollars(r.block.price)}</button>}
        </div>
      )}
      {(r.ask ? problem : r.block?.problem) && <p className="small quiet">{r.ask ? problem : r.block!.problem}</p>}
    </>
  );
}
