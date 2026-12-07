import { hash, makeOfficer, SEVERANCE, fillIn, type Executive } from './executives';
import { fx } from './officerTraits';
import { officerName } from './officerNames';
import type { RailGameState, RailNews } from './railGame';
import type { Works } from './industry';
import type { ShippingLine } from './shipping';
import { cur } from './money';

// The officers of your other corporations: a treasurer and a counsel for each
// works and each shipping line. The treasurer keeps the books, deals with the
// bond houses and holds the keys to the safe; counsel fights the claims after
// an accident or a wreck. An office left empty is run by clerks, who waste a
// little of every month's takings and settle every claim at the asking price.

export type CorpPost = 'treasurer' | 'counsel';
export const CORP_POSTS: CorpPost[] = ['treasurer', 'counsel'];
export type CorpKind = 'works' | 'line';

export const CORP_LABEL: Record<CorpPost, string> = { treasurer: 'Treasurer', counsel: 'Counsel' };
export const CORP_DUTY: Record<CorpPost, string> = {
  treasurer: 'Keeps the books, deals with the bond houses and holds the keys to the safe. An able man borrows cheaper; a light-fingered one helps himself.',
  counsel: 'Fights the claims after an accident or a wreck, and settles for less the abler he is.',
};
export const CORP_VACANCY_TIP: Record<CorpPost, string> = {
  treasurer: 'Clerks keep the books with no one over them: 1.5% of takings goes astray, and bonds cost half a point more.',
  counsel: 'Every claim is paid at the asking price, and 15% more besides.',
};

/** Corporation officers are paid this share of what a railroad's would ask. */
export const CORP_PAY = 0.4;
/** Share of a month's takings lost for each empty office. */
export const CORP_WASTE = 0.015;
/** Bond rate added with no treasurer. */
export const CORP_VACANT_BOND = 0.005;
/** Claims with no counsel, against the asking price. */
export const CORP_VACANT_CLAIMS = 1.15;
/** Monthly chance at most that a treasurer robs the corporation. */
const CORP_THEFT = 0.008;

type Holder = { officers?: Partial<Record<CorpPost, Executive>> };

export function corpOf(state: Pick<RailGameState, 'industries' | 'shippingLines'>, kind: CorpKind, id: number): (Works | ShippingLine) | undefined {
  return kind === 'works' ? state.industries?.find((w) => w.id === id) : state.shippingLines?.find((l) => l.id === id);
}

/** Three men who would take the post this year. */
export function corpCandidates(state: RailGameState, kind: CorpKind, id: number, post: CorpPost): Executive[] {
  const base = `${state.seed}|${kind}-${id}|${post}|${state.year}`;
  return [0, 1, 2].map((i) => makeOfficer(state, `${base}|${i}`, officerName(state.scenarioId, base, i), post, i, CORP_PAY));
}

/** Empty offices. */
export const corpVacancies = (h: Holder) => CORP_POSTS.filter((p) => !h.officers?.[p]).length;

/** What the offices cost a month: the salaries, and the clerks' waste where an office is empty. */
export function corpOfficeCost(h: Holder, takings: number): number {
  const salaries = Object.values(h.officers ?? {}).reduce((s, e) => s + (e?.salary ?? 0), 0) / 12;
  return salaries + corpVacancies(h) * CORP_WASTE * Math.max(0, takings);
}

/** Off the bond rate: an able treasurer shaves it, a poor one or none adds to it. */
export function corpBondDiscount(h: Holder): number {
  const e = h.officers?.treasurer;
  return e ? (e.skill - 0.5) * 0.03 + fx(e, 'bond') : -CORP_VACANT_BOND;
}

/** Claims after an accident or a wreck, against the asking price. */
export function corpClaimFactor(h: Holder): number {
  const e = h.officers?.counsel;
  return e ? Math.max(0.4, 1 - 0.4 * e.skill - fx(e, 'legal')) : CORP_VACANT_CLAIMS;
}

export function corpHireProblem(state: RailGameState, kind: CorpKind, id: number, post: CorpPost): string | null {
  const h = corpOf(state, kind, id);
  if (!h) return 'No such company.';
  if (!CORP_POSTS.includes(post)) return 'No such post.';
  if (h.officers?.[post]) return `${h.officers[post]!.name} holds the post.`;
  return null;
}

/** Hire a man. Mutates the state. */
export function hireCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, candidate: number): boolean {
  if (corpHireProblem(state, kind, id, post)) return false;
  const e = corpCandidates(state, kind, id, post)[candidate];
  if (!e) return false;
  const h = corpOf(state, kind, id)!;
  h.officers = { ...h.officers, [post]: e };
  state.news.push({ kind: 'personal', tab: 'industry', text: `${e.name} becomes ${post} of ${kind === 'line' ? 'the ' : ''}${h.name}, at ${cur()}${e.salary.toLocaleString('en-US')} a year.` });
  return true;
}

/** Dismiss a man, with half a year's pay. Mutates the state. */
export function fireCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost): boolean {
  const h = corpOf(state, kind, id);
  const e = h?.officers?.[post];
  if (!h || !e) return false;
  const severance = Math.round(e.salary * SEVERANCE);
  if (kind === 'line') (h as ShippingLine).treasury -= severance;
  else state.cash -= severance;
  delete h.officers![post];
  return true;
}

const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;

/** The officers' year and their temptations. Mutates the state. */
export function corpOfficersMonth(state: RailGameState, news: RailNews[]): void {
  const all: [CorpKind, Works | ShippingLine][] = [...(state.industries ?? []).map((w) => ['works', w] as [CorpKind, Works]), ...(state.shippingLines ?? []).map((l) => ['line', l] as [CorpKind, ShippingLine])];
  for (const [kind, h] of all) {
    for (const e of Object.values(h.officers ?? {})) {
      if (!e) continue;
      fillIn(e, state);
      const g = fx(e, 'growth');
      if (state.month === 1 && g && state.year > e.hired) e.skill = Math.round(Math.max(0.2, Math.min(0.95, e.skill + g)) * 100) / 100;
    }
    const tre = h.officers?.treasurer;
    if (!tre) continue;
    const takings = h.books.slice(-12).reduce((s, b) => s + Math.max(0, b.revenue), 0);
    if (takings < 50_000) continue;
    const odds = CORP_THEFT * (tre.temper === 'sharp' ? 1 : 0.35) * (1.2 - tre.skill) * fx(tre, 'honesty');
    if (hash(`${state.seed}|${kind}-${h.id}|${state.year}|${state.month}|safe`) >= odds) continue;
    const taken = Math.round((takings * 0.04) / 500) * 500;
    if (kind === 'line') (h as ShippingLine).treasury -= taken;
    else state.cash -= taken;
    delete h.officers!.treasurer;
    news.push({ kind: 'scandal', tab: 'industry', text: `${tre.name}, treasurer of ${kind === 'line' ? 'the ' : ''}${h.name}, is gone, and ${money(taken)} with him. The post is vacant.` });
  }
}
