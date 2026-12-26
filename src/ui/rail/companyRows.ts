import { abroadWorth } from '../../sim/rail/abroad';
import { isJapan } from '../../sim/rail/era';
import { buyOutPrice, buyOutProblem, rivalValue, rivalWorksOf, theirContext } from '../../sim/rail/capitalists';
import { onMapCities } from '../../sim/rail/edgeTowns';
import { blockPrice, firmMoveProblem } from '../../sim/rail/firmControl';
import { firmDebt, firmDividends, firmEarnings, firmEntries, firmShortEquity, firmWorth, isLine, listingProblem, shortOfFirm, type FirmEntry } from '../../sim/rail/firmMarket';
import { handsOf, monthIndex, stakeWorth, worksDebt, worksLabel, worksOf, worksValue, type WorksKind } from '../../sim/rail/industry';
import { lightLines } from '../../sim/rail/lightRailways';
import { buyLocalProblem, localWorksAt, type LocalWorks } from '../../sim/rail/localWorks';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import { KIND_SPECS, type LineKind } from '../../sim/rail/shipping';
import { companyOf, worksIn, yourPart } from '../../sim/rail/worksCompany';
import type { IndustryPick } from './IndustryDrawer';
import { showsAbroad, showsLight } from './VenturesPanel';

// Every company on the map that is not a railroad, as the list in the Industry
// drawer has them: yours, those you hold shares in, the rest of the Exchange,
// and the works that private men and the towns' own men would sell outright.

export type CompanyGroup = 'yours' | 'held' | 'sale' | `baron:${string}` | 'listed' | 'private' | 'local';

export interface GroupInfo {
  id: CompanyGroup;
  title: string;
  tip?: string;
  shut?: boolean;
  /** The baron it belongs to, for his color. */
  baron?: string;
}

const GROUPS: GroupInfo[] = [
  { id: 'yours', title: 'Your companies' },
  { id: 'held', title: 'Companies you hold shares in' },
  { id: 'sale', title: 'For sale', tip: 'Works their creditors are selling, or that their owners have given up. They go for less than they are worth, for a few months.' },
  { id: 'listed', title: 'On the Exchange', tip: 'Run by other men. You can buy their shares, and vote them out of the chair.' },
  { id: 'private', title: 'In private hands', tip: 'Works that capitalists have put up. They will sell one outright.' },
  { id: 'local', title: 'Local owners', tip: 'Works that a town\'s own men have always run. They will sell one outright.', shut: true },
];

/** The list's groups: yours first, then the ones for sale, each baron's, the man with the most first, and the rest. */
export function companyGroups(game: RailGameState, rows: CompanyRow[]): GroupInfo[] {
  const sums = new Map<string, number>();
  for (const r of rows) if (r.group.startsWith('baron:')) sums.set(r.group, (sums.get(r.group) ?? 0) + (r.worth ?? 0));
  const barons = [...sums].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id]): GroupInfo => {
    const baron = id.slice('baron:'.length);
    const name = worldOf(game).scenario.barons.find((b) => b.id === baron)?.name ?? baron;
    return { id: id as CompanyGroup, title: name, baron, tip: `Run by ${name}. Buy the listed ones on the Exchange, or pay him for his shares and take his place.` };
  });
  const at = GROUPS.findIndex((g) => g.id === 'listed');
  return [...GROUPS.slice(0, at), ...barons, ...GROUPS.slice(at)];
}

export type CompanyMark = { works: WorksKind } | { line: LineKind } | { icon: 'shovel' | 'railcar' | 'map' };

export interface CompanyRow {
  id: string;
  group: CompanyGroup;
  name: string;
  mark: CompanyMark;
  /** What it does, in words: iron furnace and rolling mill. */
  trade: string;
  /** The towns it is in, or its home port. */
  towns: string[];
  owner: string;
  /** The page of the drawer it has, where it is yours. */
  page?: NonNullable<IndustryPick['company']>;
  /** The company behind it, where it has shares. */
  firm?: FirmEntry;
  /** Cleared and taken in over the last twelve months. */
  net?: number;
  revenue?: number;
  /** All its shares at the market, or what it would count for without one. */
  worth?: number;
  debt?: number;
  treasury?: number;
  hands?: number;
  /** Months until it opens. */
  opens?: number;
  /** The part of it that is yours, and what that is worth. */
  stake?: number;
  value?: number;
  /** What that part has gained, against what it cost you, where that is known. */
  gain?: number;
  gainPct?: number;
  /** What a year's dividends come to on the price of a share. */
  yield?: number;
  /** The price of the whole of it, and how to buy it. */
  ask?: { price: number; problem: string | null; act: RailAction };
  /** The men who run it would sell their shares together, and the chair with them. */
  block?: { price: number; problem: string | null; act: RailAction };
  /** Months for which it can still be had at that price. */
  until?: number;
  /** Why its shares are not dealt in. */
  unlisted?: string;
  /** What is wrong there this month: on strike, or found out. */
  trouble?: string;
}

const last = (books: { net: number; revenue?: number }[]) => books.slice(-12);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** A works' name after another: iron furnace, rolling mill. */
export const midTrade = (label: string) => (label.startsWith('Bessemer') ? label : label.charAt(0).toLowerCase() + label.slice(1));

/** Several works in one line: two furnaces are named once. */
function trades(labels: string[]): string {
  const once = [...new Set(labels)];
  return once.map((l, i) => (i ? midTrade(l) : l)).join(', ');
}

/** What a holding or a short comes to, against what it cost where that is known. */
export function standing(game: RailGameState, { f, key }: FirmEntry): { value: number; cost?: number; gain?: number; gainPct?: number } {
  const price = f.quote!.price;
  const s = shortOfFirm(game, key);
  if (s) {
    const gain = firmShortEquity(game, key) - s.deposit;
    return { value: -s.shares * price, cost: s.proceeds, gain, gainPct: s.proceeds > 0 ? gain / s.proceeds : 0 };
  }
  const value = (f.mine ?? 0) * price;
  if (!value || !f.cost) return { value };
  return { value, cost: f.cost, gain: value - f.cost, gainPct: (value - f.cost) / f.cost };
}

function firmRow(game: RailGameState, e: FirmEntry): CompanyRow | undefined {
  const { f, key, yours } = e;
  const works = isLine(f) ? [] : worksIn(game, f.id);
  if (!isLine(f) && !works.length) return undefined;
  const { quote } = f;
  const worth = quote ? quote.price * (f.shares ?? 1) : firmWorth(game, f);
  const mine = yours ? yourPart(f) : (f.mine ?? 0) / Math.max(1, f.shares ?? 1);
  const short = quote && shortOfFirm(game, key);
  const books = f.books as { net: number; revenue: number }[];
  return {
    id: key, firm: e, name: f.name, owner: yours ? 'You' : cap(f.owner ?? 'Its shareholders'),
    group: yours ? 'yours' : mine > 0 || short ? 'held' : f.baron ? `baron:${f.baron}` : quote ? 'listed' : 'private',
    ...(!yours && !quote && f.block ? { block: { price: blockPrice(game, e).total, problem: firmMoveProblem(game, key, 'block'), act: { type: 'firmMove', firm: e.kind, id: f.id, move: 'block' } as const } } : {}),
    ...(isLine(f)
      ? { mark: { line: f.kind }, trade: KIND_SPECS[f.kind].label, towns: [f.home], ...(yours ? { page: `line:${f.id}` as const } : {}) }
      : {
        mark: { works: works[0]!.kind }, trade: trades(works.map((w) => worksLabel(w.kind, game.year, game.scenarioId, w.plant))), towns: [...new Set(works.map((w) => w.city))],
        hands: works.reduce((s, w) => s + handsOf(w), 0), ...(yours ? { page: `works:${works[0]!.id}` as const } : {}),
        ...(works.every((w) => w.building > 0) ? { opens: Math.min(...works.map((w) => w.building)) } : {}),
        ...(yours && works.some((w) => w.strike) ? { trouble: 'On strike' } : {}),
      }),
    ...(books.length ? { net: firmEarnings(f), revenue: last(books).reduce((s, b) => s + (b.revenue ?? 0), 0) } : {}),
    worth, debt: firmDebt(game, f), treasury: f.treasury,
    ...(mine > 0 ? { stake: mine } : {}),
    ...(quote ? (mine > 0 || short ? standing(game, e) : {}) : mine > 0 ? { value: stakeWorth(f, worth) } : {}),
    ...(quote ? { yield: firmDividends(f) / Math.max(1, worth) } : f.shares ? { unlisted: listingProblem(game, f) ?? undefined } : {}),
  };
}

/** The works a town's own men run, all over the map. They change with the month, not the day. */
export function townWorks(game: RailGameState): LocalWorks[] {
  const world = worldOf(game);
  const ctx = theirContext(game, world);
  return onMapCities(world.scenario.cities).flatMap((c) => localWorksAt(game, c.id, ctx));
}

/** Every company but the railroads, in the list's groups, the largest first in each. */
export function companyRows(game: RailGameState, local: LocalWorks[]): CompanyRow[] {
  const rows: CompanyRow[] = [];
  const { shell } = game;
  if (shell) rows.push({ id: 'shell', group: 'yours', name: shell.name, mark: { icon: 'shovel' }, trade: 'Construction', towns: [], owner: 'You', page: 'shell', ...(shell.exposed ? { trouble: 'Exposed' } : {}) });
  for (const e of firmEntries(game)) {
    const r = firmRow(game, e);
    if (r) rows.push(r);
  }
  for (const w of worksOf(game)) {
    if (companyOf(game, w)) continue;
    const books = last(w.books);
    const worth = worksValue(w) - worksDebt(w);
    rows.push({
      id: `works:${w.id}`, group: 'yours', name: w.name, mark: { works: w.kind }, trade: worksLabel(w.kind, game.year, game.scenarioId, w.plant), towns: [w.city], owner: 'You', page: `works:${w.id}`,
      ...(books.length ? { net: books.reduce((s, b) => s + b.net, 0) * (12 / books.length), revenue: books.reduce((s, b) => s + (b.revenue ?? 0), 0) } : {}),
      worth, value: worth, stake: 1, debt: worksDebt(w), hands: handsOf(w), ...(w.building > 0 ? { opens: w.building } : {}), ...(w.strike ? { trouble: 'On strike' } : {}),
    });
  }
  const light = lightLines(game);
  if (showsLight(game)) rows.push({ id: 'light', group: 'yours', name: 'Light railways', mark: { icon: 'railcar' }, trade: 'Light railways', towns: [], owner: 'You', page: 'light', ...(light.length ? { net: light.reduce((s, l) => s + (l.last ?? 0), 0) * 12 } : {}) });
  if (showsAbroad(game)) rows.push({ id: 'abroad', group: 'yours', name: isJapan(game.scenarioId) ? 'The empire\'s railroads' : 'Railroads abroad', mark: { icon: 'map' }, trade: 'Railroads abroad', towns: [], owner: 'You', page: 'abroad', ...(abroadWorth(game) > 0 ? { worth: abroadWorth(game), value: abroadWorth(game) } : {}) });
  for (const r of rivalWorksOf(game)) {
    if (r.co !== undefined) continue;
    rows.push({
      id: `rival:${r.id}`, group: r.sale ? 'sale' : 'private', ...(r.sale ? { until: Math.max(1, r.sale.until - monthIndex(game.year, game.month)) } : {}), name: r.name, mark: { works: r.kind }, trade: worksLabel(r.kind, game.year, game.scenarioId, r.plant), towns: [r.city], owner: cap(r.owner),
      ...(r.building > 0 ? { opens: r.building } : { net: r.earn * 12 }), worth: rivalValue(r),
      hands: handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building, plant: r.plant }),
      ask: { price: buyOutPrice(r), problem: buyOutProblem(game, r.id), act: { type: 'buyRivalWorks', id: r.id } },
    });
  }
  for (const w of local) {
    rows.push({
      id: `local:${w.city}:${w.kind}`, group: 'local', name: w.name, mark: { works: w.kind }, trade: worksLabel(w.kind, game.year, game.scenarioId, w.plant), towns: [w.city], owner: w.owner,
      net: w.earn, worth: w.value, hands: w.hands, ask: { price: w.price, problem: null, act: { type: 'buyLocalWorks', city: w.city, kind: w.kind } },
    });
  }
  const order = companyGroups(game, rows).map((g) => g.id);
  return rows.map((r, i) => ({ r, i })).sort((a, b) => order.indexOf(a.r.group) - order.indexOf(b.r.group) || (b.r.worth ?? 0) - (a.r.worth ?? 0) || a.i - b.i).map((x) => x.r);
}

/** What stands in the way of buying a works outright, worked out for the row that is open. */
export function askProblem(game: RailGameState, r: CompanyRow): string | null {
  const a = r.ask?.act;
  return a?.type === 'buyLocalWorks' ? buyLocalProblem(game, a.city, a.kind) : r.ask?.problem ?? null;
}

/** The page in the Industry drawer of a company as the Desk's books name it: company-3, line-2, works-5. */
export function companyPage(game: RailGameState, id: string): NonNullable<IndustryPick['company']> {
  const [kind, n] = [id.slice(0, id.indexOf('-')), Number(id.slice(id.indexOf('-') + 1))];
  if (kind === 'line') return `line:${n}`;
  if (kind === 'works') return `works:${n}`;
  const first = kind === 'company' ? worksIn(game, n)[0] : undefined;
  return first ? `works:${first.id}` : 'list';
}
