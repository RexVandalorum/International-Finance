import { distinctOfficerOffers, officerPortrait } from './npcPortraits';
import { hash, makeOfficer, SEVERANCE, fillIn, type Executive, type Post } from './executives';
import { fx } from './officerTraits';
import { officerIdentity } from './officerNames';
import type { RailGameState, RailNews } from './railGame';
import { SIZES, WORKS_SPECS, type Works } from './industry';
import { VESSELS, type ShippingLine } from './shipping';
import { coin } from './money';
import { companyById, HEAD_POSTS, worksIn, type IndustryCo } from './worksCompany';

// The officers of your other corporations: a president, a manager, a
// treasurer and a counsel for each works and each shipping line. The
// president finds the buyers and the shippers; the manager runs the works or
// the boats; the treasurer keeps the books, deals with the bond houses and
// holds the keys to the safe; counsel fights the claims after an accident or
// a wreck. An office left empty is run by clerks, and it shows.
//
// Where works are companies (worksCompany.ts), the company keeps one president,
// one treasurer and one counsel for all its works, and each works its manager.
// The heads are hired on the scale of the whole company's payroll, and each
// works bears its part of their pay. Every function here still takes the works:
// `seatOf` finds who keeps the office.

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

type Holder = {
  officers?: Partial<Record<CorpPost, Executive>>;
  officerPay?: number;
  /** The part of the president's, treasurer's and counsel's pay this works bears, where they serve several. */
  headShare?: number;
  /** How many open works the company's president sees to. */
  spread?: number;
};
type Sized = Holder & ({ fleet: ShippingLine['fleet'] } | Pick<Works, 'kind' | 'size'>);

/** A works' or a line's full-time payroll a year: a works' hands, a line's crews. */
export function corpPayroll(h: Sized, costLevel = 1): number {
  if ('fleet' in h) return h.fleet.reduce((s, v) => s + VESSELS[v.cls].crew, 0) * costLevel;
  return WORKS_SPECS[h.kind].labor * SIZES[h.size]!.scale * costLevel;
}

/** What an average man asks a year to serve a payroll of this size. */
const payFor = (payroll: number): number => Math.max(CORP_MIN_PAY, Math.min(RAIL_AVG_SALARY, payroll * CORP_POST_SHARE));

/** What an average man asks a year for any post in this works or line. */
export function corpPostPay(h: Sized, costLevel = 1): number {
  return payFor(corpPayroll(h, costLevel));
}

// One president, treasurer and counsel serve all a company's works. The
// largest works sets the scale of their pay, and each works past it adds only
// part of its payroll, so two works in one company pay one set of heads for not
// much more than one, where two companies pay two. Each works still takes its
// own foremen and clerks off its wage bill, so the difference is the saving.
// The price is the president's time: spread over many works, he does a little
// less for each, and past three or four works that costs more than it saves.

/** The part of each works' payroll past the largest that the heads are paid on. */
export const HEAD_SPREAD = 0.4;
/** Takings lost at each works for every other open works its president sees to. */
export const STRETCH = 0.004;

/** The president's takings at each works, against one who has only that works to see to. */
export const stretchOf = (spread = 1): number => 1 - STRETCH * Math.max(0, spread - 1);

/** The payroll a company's heads are paid on: the largest works', and part of the rest. */
export function headPayroll(works: Pick<Works, 'kind' | 'size'>[], costLevel = 1): number {
  const p = works.map((w) => corpPayroll(w, costLevel)).sort((a, b) => b - a);
  return (p[0] ?? 0) + HEAD_SPREAD * p.slice(1).reduce((s, x) => s + x, 0);
}

/** What an average man asks to be head of all these works together. */
export function headPay(works: Pick<Works, 'kind' | 'size'>[], costLevel = 1): number {
  return payFor(headPayroll(works, costLevel));
}

/** What these works would save a year on their heads in one company, against each in a company of its own, with average men in every post. */
export function headSaving(works: Pick<Works, 'kind' | 'size'>[], costLevel = 1): number {
  if (works.length < 2) return 0;
  return HEAD_POSTS.length * (works.reduce((s, w) => s + payFor(corpPayroll(w, costLevel)), 0) - headPay(works, costLevel));
}

/** Taken off the wage or crew bill a month for the foremen and clerks the officers replace. */
export function corpStaffSaving(h: Sized, costLevel = 1): number {
  const filled = CORP_POSTS.filter((p) => h.officers?.[p]).length;
  return (filled * corpPostPay(h, costLevel)) / 12;
}

/** Officers hired before pay was scaled to the company were paid 40% of a railroad's; rescale them once. Mutates. */
function rescaleOld(h: Holder, usual: number): void {
  if (h.officerPay) return;
  const k = usual / (RAIL_AVG_SALARY * 0.4);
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

type Corps = Pick<RailGameState, 'industries' | 'shippingLines' | 'industryCos'>;

/** Whoever keeps an office: the works or the line itself, or the company for the heads of a works that has one. */
export function seatOf(state: Corps, kind: CorpKind, id: number, post: CorpPost): Holder | undefined {
  const h = corpOf(state, kind, id);
  if (kind === 'line' || post === 'manager' || !h) return h;
  return companyById(state, (h as Works).co) ?? h;
}

/** What the usual man asks for an office there. */
function seatPay(state: Corps & Pick<RailGameState, 'costLevel'>, kind: CorpKind, id: number, post: CorpPost): number {
  const h = corpOf(state, kind, id);
  if (!h) return CORP_MIN_PAY;
  const level = state.costLevel ?? 1;
  const co = kind === 'works' && post !== 'manager' ? companyById(state, (h as Works).co) : undefined;
  return co ? headPay(worksIn(state, co.id), level) : corpPostPay(h as Sized, level);
}

/** A works with everyone who serves it: its own manager, and its company's president, treasurer and counsel. */
export function staffed<T extends Works>(state: Corps, w: T): T & Holder {
  const co = companyById(state, w.co);
  if (!co) return w;
  const payroll = (list: Works[]) => list.reduce((s, x) => s + corpPayroll(x), 0);
  const open = worksIn(state, co.id).filter(corpOpen);
  return { ...w, officers: { ...co.officers, ...(w.officers?.manager ? { manager: w.officers.manager } : {}) }, headShare: open.length > 1 ? corpPayroll(w) / Math.max(1, payroll(open)) : 1, spread: Math.max(1, open.length) };
}

/** The four officers of a works or a line, whoever keeps them. */
export function officersOf(state: Corps, kind: CorpKind, id: number): Partial<Record<CorpPost, Executive>> | undefined {
  const h = corpOf(state, kind, id);
  return kind === 'works' && h ? staffed(state, h as Works).officers : h?.officers;
}

/** Fit the heads' pay to a company that has grown or shrunk since they were hired. Mutates the company. */
export function refitHeads(co: Pick<IndustryCo, 'officers'>, before: number, now: number): void {
  if (before <= 0 || now === before) return;
  for (const e of Object.values(co.officers ?? {})) if (e) e.salary = Math.max(100, Math.round((e.salary * now) / before / 50) * 50);
}

/** Men who would take the post this year: three on offer, or more when the board searches (salt 'board'). */
export function corpCandidates(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, n = 3, salt = ''): Executive[] {
  // The same men call on a company whichever of its works you ask from.
  const at = (post === 'manager' ? undefined : companyNamed(state, kind, id)?.id) ?? id;
  const base = `${state.seed}|${kind}-${at}|${post}|${state.year}${salt ? `|${salt}` : ''}`;
  const scale = seatPay(state, kind, id, post) / RAIL_AVG_SALARY;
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

/** The manager's pay a month, which a works carries on its wage bill. Nothing until it opens. */
export function corpManagerPay(h: Holder & Parameters<typeof corpOpen>[0]): number {
  return corpOpen(h) ? (h.officers?.manager?.salary ?? 0) / 12 : 0;
}

/** What the offices cost a month: the salaries, and the clerks' waste with no treasurer. Nothing until the company opens. A works carries its manager in its wages instead (`manager` false). */
export function corpOfficeCost(h: Holder & Parameters<typeof corpOpen>[0], takings: number, manager = true): number {
  if (!corpOpen(h)) return 0;
  const salaries = CORP_POSTS.reduce((s, p) => s + (p === 'manager' && !manager ? 0 : (h.officers?.[p]?.salary ?? 0) * (p === 'manager' ? 1 : h.headShare ?? 1)), 0) / 12;
  return salaries + (h.officers?.treasurer ? 0 : CORP_WASTE * Math.max(0, takings));
}

/** Takings against the usual, from the president, and from the manager's traits as for a railroad superintendent. */
export function corpSalesFactor(h: Holder): number {
  const e = h.officers?.president;
  return (e ? (1 + (e.skill - 0.45) * 0.05) * fx(e, 'revenue') * stretchOf(h.spread) : CORP_VACANT_SALES) * fx(h.officers?.manager, 'revenue');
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
  const now = seatOf(state, kind, id, post)?.officers?.[post];
  if (now) return `${now.name} holds the post.`;
  return null;
}

const companyNamed = (state: Corps, kind: CorpKind, id: number): IndustryCo | undefined => (kind === 'works' ? companyById(state, (corpOf(state, kind, id) as Works | undefined)?.co) : undefined);

/** Hire a man. Mutates the state. */
export function hireCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, candidate: number): boolean {
  if (corpHireProblem(state, kind, id, post)) return false;
  const e = corpCandidates(state, kind, id, post)[candidate];
  if (!e) return false;
  appointCorp(state, kind, id, post, e);
  const h = (post === 'manager' ? undefined : companyNamed(state, kind, id)) ?? corpOf(state, kind, id)!;
  state.news.push({ kind: 'personal', tab: 'industry', text: `${e.name} becomes ${corpLabel(kind, post).toLowerCase()} of ${kind === 'line' ? 'the ' : ''}${h.name}, at ${coin(e.salary)} a year.` });
  return true;
}

/** Put a man in an office, with no news. Mutates the state; the caller checks the office is open. */
export function appointCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost, e: Executive): void {
  const h = seatOf(state, kind, id, post)!;
  rescaleOld(h, seatPay(state, kind, id, post));
  h.officers = { ...h.officers, [post]: e };
}

/** Out of the line's treasury, the works' company's, or your own pocket where a works has none. */
function takeFrom(state: RailGameState, kind: CorpKind, h: Works | ShippingLine, sum: number): void {
  const till = kind === 'line' ? (h as ShippingLine) : companyById(state, (h as Works).co);
  if (till) till.treasury -= sum;
  else state.cash -= sum;
}

/** Dismiss a man, with half a year's pay. Mutates the state. */
export function fireCorp(state: RailGameState, kind: CorpKind, id: number, post: CorpPost): boolean {
  const h = corpOf(state, kind, id);
  const seat = seatOf(state, kind, id, post);
  const e = seat?.officers?.[post];
  if (!h || !seat || !e) return false;
  takeFrom(state, kind, h, Math.round(e.salary * SEVERANCE));
  delete seat.officers![post];
  return true;
}

const money = (n: number) => `${coin(n)}`;

/** The officers' year and their temptations. Mutates the state. */
export function corpOfficersMonth(state: RailGameState, news: RailNews[]): void {
  const level = state.costLevel ?? 1;
  const all: [CorpKind, Works | ShippingLine | IndustryCo, number][] = [
    ...(state.industries ?? []).map((w): [CorpKind, Works, number] => ['works', w, corpPostPay(w, level)]),
    ...(state.industryCos ?? []).map((c): [CorpKind, IndustryCo, number] => ['works', c, headPay(worksIn(state, c.id), level)]),
    ...(state.shippingLines ?? []).map((l): [CorpKind, ShippingLine, number] => ['line', l, corpPostPay(l, level)]),
  ];
  for (const [kind, h, usual] of all) {
    rescaleOld(h, usual);
    for (const e of Object.values(h.officers ?? {})) {
      if (!e) continue;
      fillIn(e, state);
      const g = fx(e, 'growth');
      if (state.month === 1 && g && state.year > e.hired) e.skill = Math.round(Math.max(0.2, Math.min(0.95, e.skill + g)) * 100) / 100;
    }
    const tre = h.officers?.treasurer;
    if (!tre) continue;
    const takings = (h.books as { revenue: number }[]).slice(-12).reduce((s, b) => s + Math.max(0, b.revenue), 0);
    if (takings < 50_000) continue;
    const odds = CORP_THEFT * (tre.temper === 'sharp' ? 1 : 0.35) * (1.2 - tre.skill) * fx(tre, 'honesty');
    if (hash(`${state.seed}|${kind}-${h.id}|${state.year}|${state.month}|safe`) >= odds) continue;
    const taken = Math.round((takings * 0.04) / 500) * 500;
    if ('treasury' in h) h.treasury -= taken;
    else state.cash -= taken;
    delete h.officers!.treasurer;
    news.push({ pop: 'embezzled', kind: 'scandal', tab: 'industry', subjectPortrait: officerPortrait(tre), text: `${tre.name}, treasurer of ${kind === 'line' ? 'the ' : ''}${h.name}, is gone, and ${money(taken)} with him. The post is vacant.` });
  }
}
