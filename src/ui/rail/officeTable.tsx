import type { ReactNode } from 'react';
import { cur, eighths, inCoin } from '../../sim/rail/money';
import type { OfficePage, Part, Unit } from '../../sim/rail/officeBooks';
import { formatDollars, formatPct } from '../format';
import { count, LEAST, SAY, signed, toTheCent } from './officeFigures';
import { sortRows, type TableSort } from './tableSort';

// The Office's table: its columns, the order of its lines and its foot, and the
// same table as plain text for a spreadsheet.

/** What a column holds: a figure every page may have, or one of the page's own by its name. */
export type ColId = 'main' | 'beside' | 'change' | 'earned' | 'cost' | 'cleared' | 'carried' | 'count' | 'price' | 'paid' | 'share' | `more:${string}`;
export interface Col { id: ColId; label: string; tip: string; unit: Unit; value: (p: Part) => number | undefined; show: (p: Part) => ReactNode; tone?: (p: Part) => string; /** Its lines add up to something. */ sums?: boolean }

export const carried = (p: { tons?: number; riders?: number }): string => (p.tons ? `${count(p.tons)} tons` : p.riders ? `${count(p.riders)} riders` : '—');
const carriedTip = (p: { tons?: number; riders?: number }): string | undefined => (p.tons && p.riders ? `And ${count(p.riders)} passengers` : undefined);
export const tone = (n: number | undefined, worse = false, least = 0.5) => (n === undefined || Math.abs(n) < least ? '' : n > 0 !== worse ? 'up' : 'down');
export const sum = (n: number | undefined) => (n === undefined ? '—' : formatDollars(n));
/** A price as the tape prints it, and what is under a dollar in cents. */
export const quoted = (p: number): string => (p >= 1 ? eighths(p) : toTheCent(p));

/** The columns a page's lines fill. Lines that take away from one another have no share of the whole. */
export function columnsOf(page: OfficePage): Col[] {
  const total = page.main;
  const shares = page.split !== 'account' && page.split !== 'moved' && !page.apart;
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
  if (shares && !page.average && total > 0 && page.parts.every((p) => p.main >= 0)) cols.push({ id: 'share', unit: 'share', label: 'Share', tip: 'Of the whole page', value: (p) => p.main / total, show: (p) => formatPct(p.main / total) });
  return cols;
}

/** The foot of a column: the page's own figure, or the sum of the lines where they have one. */
function footValue(page: OfficePage, c: Col): number | undefined {
  const all = (f: (p: Part) => number | undefined) => page.parts.reduce((a, p) => a + (f(p) ?? 0), 0);
  switch (c.id) {
    case 'main': return page.main;
    case 'beside': return page.beside;
    case 'change': return page.beside === undefined ? undefined : page.main - page.beside;
    case 'earned': return page.earned;
    case 'cost': return page.cost;
    case 'cleared': return page.cleared;
    case 'carried': return page.tons || page.riders;
    case 'count': return page.counts === 'Tons' ? all((p) => p.count) : undefined;
    case 'price': return undefined;
    case 'paid': return all((p) => p.paid);
    case 'share': return 1;
    default: return c.sums ? all(c.value) : undefined;
  }
}
export function footOf(page: OfficePage, c: Col): string {
  if (c.id === 'carried') return carried(page);
  if (c.id === 'share') return formatPct(1, 0);
  const v = footValue(page, c);
  // A column of the lines' own that has no sum is left blank.
  if (v === undefined) return c.id === 'count' || c.id === 'price' || c.id.startsWith('more:') ? '' : '—';
  return c.id === 'change' ? signed(c.unit, v) : SAY[c.unit](v);
}

/** The lines in the order asked for: where a page of changes begins, those with a name, and under them what is only left over. */
export function linesOf(page: OfficePage, cols: Col[], by: TableSort): { first: Part[]; named: Part[]; rest: Part[] } {
  const value = (p: Part, k: string) => cols.find((c) => c.id === k)?.value(p);
  return { first: page.parts.filter((p) => p.start), named: sortRows(page.parts.filter((p) => !p.rest && !p.start), by, value), rest: sortRows(page.parts.filter((p) => p.rest), by, value) };
}

// ---- As text ----

/** A figure as a spreadsheet takes it: no signs or commas, in the coin the game writes. */
function plain(unit: Unit, n: number | undefined): string {
  if (n === undefined) return '';
  const to = (places: number, x: number) => String(Number(x.toFixed(places)) || 0);
  switch (unit) {
    case 'money': return to(2, inCoin(n));
    case 'price': return to(3, inCoin(n));
    case 'usual': case 'share': return `${to(2, n * 100)}%`;
    default: return to(0, n);
  }
}
const cell = (s: string): string => s.replace(/[\t\r\n]+/g, ' ').trim();

/** The whole table as lines of text with tabs between, every line of it whatever the screen has room for. */
export function tableText(page: OfficePage, cols: Col[], by: TableSort, title: string, heading: string): string {
  const { first, named, rest } = linesOf(page, cols, by);
  // Freight and passengers share a column on the screen, and each need their own here.
  const out = cols.flatMap((c): { label: string; line: (p: Part) => string; foot: string }[] => {
    if (c.id === 'carried') {
      return ([['Tons', 'tons'], ['Passengers', 'riders']] as const).filter(([, k]) => page.parts.some((p) => p[k])).map(([label, k]) => ({ label, line: (p) => plain('count', p[k]), foot: plain('count', page[k]) }));
    }
    const money = c.unit === 'money' || c.unit === 'price';
    return [{ label: money ? `${c.label} (${cur()})` : c.label, line: (p) => plain(c.unit, c.value(p)), foot: plain(c.unit, footValue(page, c)) }];
  });
  const names = [...first, ...named, ...rest].map((p) => [p.label, p.note].filter(Boolean).join(' '));
  return [
    [title, page.asOf ?? page.period],
    [heading, ...out.map((o) => o.label)],
    ...[...first, ...named, ...rest].map((p, i) => [names[i]!, ...out.map((o) => o.line(p))]),
    ...(page.apart ? [] : [[page.average ? 'Average' : page.title, ...out.map((o) => o.foot)]]),
  ].map((r) => r.map(cell).join('\t')).join('\n');
}
