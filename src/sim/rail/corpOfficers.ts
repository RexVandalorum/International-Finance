import { distinctOfficerOffers, officerPortrait } from './npcPortraits';
import { hash, makeOfficer, SEVERANCE, fillIn, type Executive, type Post } from './executives';
import { fx } from './officerTraits';
import { officerIdentity } from './officerNames';
import type { RailGameState, RailNews } from './railGame';
import { SIZES, WORKS_SPECS, type Works } from './industry';
import { VESSELS, type ShippingLine } from './shipping';
import { cur } from './money';

// The officers of your other corporations: a president, a manager, a
// treasurer and a counsel for each works and each shipping line. The
// president finds the buyers and the shippers; the manager runs the works or
// the boats; the treasurer keeps the books, deals with the bond houses and
// holds the keys to the safe; counsel fights the claims after an accident or
// a wreck. An office left empty is run by clerks, and it shows.

export type CorpPost = 'president' | 'manager' | 'treasurer' | 'counsel';
export const CORP_POSTS: CorpPost[] = ['president', 'manager', 'treasurer', 'counsel'];
export type CorpKind = 'works' | 'line';

/** The railroad post whose men, tempers and traits fill each corporation office. */
export const CORP_AS: Record<CorpPost, Post> = { president: 'president', manager: 'superintendent', treasurer: 'treasurer', counsel: 'counsel' };

export function corpLabel(kind: CorpKind, post: CorpPost): string {
  return post === 'manager' ? (kind === 'line' ? 'Marine superintendent' : 'General manager') : { president: 'President', treasurer: 'Treasurer', counsel: 'Counsel' }[post];
}
export function corpDuty(kind: CorpKind, post: CorpPost): string {
  return {
    president: kind === 'line' ? 'Calls on the shippers and the traveling public and keeps the agents up to the mark. An able man fills the boats.' : 'Finds the buyers and holds them. An able man sells more of the output, and at better prices.',
    manager: kind === 'line' ? 'Runs the boats, with their crews, coal and the repair yards. An able man runs them cheaper and loses fewer.' : 'Runs the works, with the hands, the stuff and the plant. An able man runs it cheaper and has fewer accidents.',
    treasurer: 'Keeps the books, deals with the bond houses and holds the keys to the safe. An able man borrows cheaper, and a light-fingered one helps himself.',
    counsel: 'Fights the claims after an accident or a wreck, and settles for less the abler he is.',
  }[post];
}
export const CORP_VACANCY_TIP: Record<CorpPost, string> = {
  president: 'No one minds the buyers. Takings 1.5% lower.',
  manager: 'The foremen run things as they please. Working costs 2% higher and 10% more accidents.',
  treasurer: 'Clerks keep the books with no one over them. 1.5% of takings goes astray, and bonds cost half a point more.',
  counsel: 'Every claim is paid at the asking price, and 15% more besides.',
};
/** Takings with no president, and working costs and accidents with no manager. */
export const CORP_VACANT_SALES = 0.985;
export const CORP_VACANT_COSTS = 1.02;
export const CORP_VACANT_ACCIDENTS = 1.1;

// What they are paid, and what it saves. A works' wage bill and a line's crew
// bill already carried the foremen, the chief clerk and the agent who did the
// officers' work before there were officers. Each officer is paid on the scale
// of the company's payroll, a little over 3% of it for an average man, and each
// post filled takes the same sum off the wage bill: the men he replaces. So a
// full slate of average men costs the books nothing, an able man costs more and
// earns it back in what he is good at, and an empty post still has its penalty.

/** An average officer's pay as a share of the company's full-time payroll. */
export const CORP_POST_SHARE = 0.032;
/** The least an officer is paid, an average man, however small the company. */
export const CORP_MIN_PAY = 600;
/** An average railroad officer's salary (makeOfficer at full pay); a corporation officer never asks more. */
export const RAIL_AVG_SALARY = 16_000;

type Holder = { officers?: Partial<Record<CorpPost, Executive>>; officerPay?: number };
type Sized = Holder & ({ fleet: ShippingLine['fleet'] } | Pick<Works, 'kind' | 'size'>);

/** The company's full-time payroll a year: a works' hands, a line's crews. */
export function corpPayroll(h: Sized, costLevel = 1): number {
  if ('fleet' in h) return h.fleet.reduce((s, v) => s + VESSELS[v.cls].crew, 0) * costLevel;
  return WORKS_SPECS[h.kind].labor * SIZES[h.size]!.scale * costLevel;
}

/** What an average man asks a year for any post in this company. */
export function corpPostPay(h: Sized, costLevel = 1): number {
  return Math.max(CORP_MIN_PAY, Math.min(RAIL_AVG_SALARY, corpPayroll(h, costLevel) * CORP_POST_SHARE));
}

/** Taken off the wage or crew bill a month for the foremen and clerks the officers replace. */
export function corpStaffSaving(h: Sized, costLevel = 1): number {
  const filled = CORP_POSTS.filter((p) => h.officers?.[p]).length;
  return (filled * corpPostPay(h, costLevel)) / 12;
}

/** Officers hired before pay was scaled to the company were paid 40% of a railroad's; rescale them once. Mutates. */
function rescaleOld(h: Sized, costLevel: number): void {
  if (h.officerPay) return;
  const k = corpPostPay(h, costLevel) / (RAIL_AVG_SALARY * 0.4);
  for (const e of Object.values(h.officers ?? {})) if (e) e.salary = Math.max(100, Math.round((e.salary * k) / 50) * 50);
  h.officerPay = 1;
}
/** Share of a month's takings lost with no treasurer. */
export const CORP_WASTE = 0.015;
/** Bond rate added with no treasurer. */
export const CORP_VACANT_BOND = 0.005;
/** Claims with no counsel, against the asking price. */
export const CORP_VACANT_CLAIMS = 1.15;
/** Monthly chance at most that a treasurer robs the corporation. */
const CORP_THEFT = 0.008;

export function corpOf(state: Pick<RailGameState, 'industries' | 'shippingLines'>, kind: CorpKind, id: number): (Works | ShippingLine) | undefined {
  return kind === 'works' ? state.industries?.find((w) => w.id === id) : state.shippingLines?.find((l) => l.id === id);
}

/** Men who would take the post this year: three on offer, or more when the board searches (salt 'board'). */
export function corpCandidates(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, n = 3, salt = ''): Executive[] {
  const base = `${state.seed}|${kind}-${id}|${post}|${state.year}${salt ? `|${salt}` : ''}`;
  const h = corpOf(state, kind, id);
  const scale = h ? corpPostPay(h as Sized, state.costLevel ?? 1) / RAIL_AVG_SALARY : CORP_MIN_PAY / RAIL_AVG_SALARY;
  const offers = Array.from({ length: n }, (_, i) => {
    const e = makeOfficer(state, `${base}|${i}`, officerIdentity(state.scenarioId, base, i, state.year), CORP_AS[post], i);
    e.salary = Math.max(100, Math.round((e.salary * scale) / 50) * 50);
    return e;
  });
  return salt === 'board' ? offers : distinctOfficerOffers(state,offers);
}

/** Empty offices. */
export const corpVacancies = (h: Holder) => CORP_POSTS.filter((p) => !h.officers?.[p]).length;

/** Open for business: a works once it is built, a line once its first boat is afloat. Officers draw no pay before. */
export function corpOpen(h: { building?: number; fleet?: { building?: number }[]; books?: { revenue: number }[] }): boolean {
  if (h.fleet) return h.fleet.some((v) => !v.building) || !!h.books?.some((b) => b.revenue > 0);
  return !(h.building && h.building > 0);
}

/** What the offices cost a month: the salaries, and the clerks' waste with no treasurer. Nothing until the company opens. */
export function corpOfficeCost(h: Holder & Parameters<typeof corpOpen>[0], takings: number): number {
  if (!corpOpen(h)) return 0;
  const salaries = Object.values(h.officers ?? {}).reduce((s, e) => s + (e?.salary ?? 0), 0) / 12;
  return salaries + (h.officers?.treasurer ? 0 : CORP_WASTE * Math.max(0, takings));
}

/** Takings against the usual, from the president, and from the manager's traits as for a railroad superintendent. */
export function corpSalesFactor(h: Holder): number {
  const e = h.officers?.president;
  return (e ? (1 + (e.skill - 0.45) * 0.05) * fx(e, 'revenue') : CORP_VACANT_SALES) * fx(h.officers?.manager, 'revenue');
}

/** Where the manager's traits move the hands' temper, as a railroad superintendent's move the men's. */
export function corpMoraleShift(h: Holder): number {
  return fx(h.officers?.manager, 'morale');
}

/** Working costs against the usual, from the manager. */
export function corpCostFactor(h: Holder): number {
  const e = h.officers?.manager;
  return e ? (1 - (e.skill - 0.45) * 0.06) * fx(e, 'running') : CORP_VACANT_COSTS;
}

/** Accidents and wrecks against the usual, from the manager. */
export function corpAccidentFactor(h: Holder): number {
  const e = h.officers?.manager;
  return e ? (1.15 - e.skill * 0.3) * fx(e, 'wreck') : CORP_VACANT_ACCIDENTS;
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
  appointCorp(state, kind, id, post, e);
  const h = corpOf(state, kind, id)!;
  state.news.push({ kind: 'personal', tab: 'industry', text: `${e.name} becomes ${corpLabel(kind, post).toLowerCase()} of ${kind === 'line' ? 'the ' : ''}${h.name}, at ${cur()}${e.salary.toLocaleString('en-US')} a year.` });
  return true;
}

/** Put a man in an office, with no news. Mutates the state; the caller checks the office is open. */
export function appointCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, e: Executive): void {
  const h = corpOf(state, kind, id)!;
  rescaleOld(h as Sized, state.costLevel ?? 1);
  h.officers = { ...h.officers, [post]: e };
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
    rescaleOld(h as Sized, state.costLevel ?? 1);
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
    news.push({ pop: 'embezzled', kind: 'scandal', tab: 'industry', subjectPortrait: officerPortrait(tre), text: `${tre.name}, treasurer of ${kind === 'line' ? 'the ' : ''}${h.name}, is gone, and ${money(taken)} with him. The post is vacant.` });
  }
}
