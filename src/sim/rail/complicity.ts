import type { Rng } from '../rng';
import { PLAYER } from './control';
import { hash, POST_LABEL, type Executive, type Post } from './executives';
import { corruptible, informFactor, upright } from './officerTraits';
import type { CompanyState, RailGameState, RailNews } from './railGame';
import { cur } from './money';

// Officers and the back-room work. The men who keep a road's books and sign
// its contracts know when the books are cooked, when a shipper is getting a
// rebate, when the construction company is billing double and when a judge
// has been bought. A man who can be bought, and is, covers for it: he keeps
// the second set of books, burns the letters and keeps his mouth shut. Leave
// him out of it and he may sell what he knows. An upright man will not be
// party to it at all, and may go to the papers.

export type Scheme = 'books' | 'rebates' | 'ring' | 'judge' | 'stock';

/** Which officers know of each scheme on their road. */
export const KNOWS: Record<Scheme, Post[]> = {
  books: ['treasurer', 'president'],
  rebates: ['president', 'treasurer', 'counsel'],
  ring: ['engineer', 'treasurer'],
  judge: ['counsel'],
  stock: ['counsel', 'treasurer'],
};

export const SCHEME_LABEL: Record<Scheme, string> = {
  books: 'the cooked books', rebates: 'the rebates', ring: 'the construction contracts', judge: 'the injunction', stock: 'the new shares',
};

/** A corrupt man's cut, against his salary, a year. */
export const CUT_SHARE = 0.5;
/** Each corrupt man in on a scheme, and paid, takes this off the odds of its coming out. */
export const COVER_PAID = 0.7;
/** Each upright man who knows of it adds this. */
export const COVER_UPRIGHT = 1.2;
/** Monthly odds that a man who knows goes to the papers, before what sort he is. */
export const INFORM_BASE = 0.004;
export const INFORM_UPRIGHT = 5;
export const INFORM_UNPAID = 3;

/** The schemes running on a road you run. */
export function roadSchemes(state: RailGameState, id: string): Scheme[] {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER) return [];
  const out: Scheme[] = [];
  if ((c.cooked ?? 0) > 0) out.push('books');
  if (state.rebates?.deals.some((d) => d.railroad === id)) out.push('rebates');
  const s = state.shell;
  if (s && !s.exposed && (s.skimmed[id] ?? 0) > 0 && state.projects.some((p) => p.railroad === id && p.stage === 'building')) out.push('ring');
  if (c.injunction?.byPlayer && c.injunction.months > 0) out.push('judge');
  return out;
}

export interface Knower {
  e: Executive;
  /** Where he works: the road's post, or a works' office. */
  where: string;
  post: Post;
}

/** The hired men who know of a scheme on this road: its own officers, and for rebates to your works, that works' president, treasurer and counsel. */
export function knowers(state: RailGameState, id: string, scheme: Scheme): Knower[] {
  const c = state.companies[id];
  if (!c) return [];
  const out: Knower[] = [];
  for (const post of KNOWS[scheme]) {
    const e = c.execs?.[post];
    if (e && !e.self) out.push({ e, where: id, post });
  }
  if (scheme === 'rebates') {
    for (const d of state.rebates?.deals ?? []) {
      if (d.railroad !== id || d.works === undefined) continue;
      const w = state.industries?.find((x) => x.id === d.works);
      for (const post of ['president', 'treasurer', 'counsel'] as const) {
        const e = w?.officers?.[post];
        if (e && !out.some((k) => k.e === e)) out.push({ e, where: w!.name, post });
      }
    }
  }
  return out;
}

/** The road cuts its corrupt officers in, and has paid them. */
export const cutPaid = (c: Pick<CompanyState, 'officerCut' | 'cutUnpaid'>) => !!c.officerCut && !c.cutUnpaid;

/** What a man's cut comes to a month. */
export const cutOf = (e: Executive) => Math.round((e.salary * CUT_SHARE) / 12 / 50) * 50;

/** The corrupt men in on this road's schemes, each once. */
export function onTheTake(state: RailGameState, id: string): Knower[] {
  const out: Knower[] = [];
  for (const s of roadSchemes(state, id)) for (const k of knowers(state, id, s)) if (corruptible(k.e) && !out.some((o) => o.e === k.e)) out.push(k);
  return out;
}

/** What cutting them in costs you a month. */
export function cutDue(state: RailGameState, id: string): number {
  return onTheTake(state, id).reduce((s, k) => s + cutOf(k.e), 0);
}

/** How the officers move the odds of a scheme coming out: a paid corrupt man covers for it, an upright one makes it harder to hide. */
export function cover(state: RailGameState, id: string, scheme: Scheme): number {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER) return 1;
  let f = 1;
  for (const k of knowers(state, id, scheme)) {
    if (upright(k.e)) f *= COVER_UPRIGHT;
    else if (corruptible(k.e) && cutPaid(c)) f *= COVER_PAID;
  }
  return Math.max(0.3, f);
}

/** Monthly odds that this man goes to the papers. */
export function informOdds(c: Pick<CompanyState, 'officerCut' | 'cutUnpaid'>, e: Executive): number {
  // A loyal man is half as likely to talk, on top of anything else that keeps him quiet.
  const loyal = informFactor(e);
  if (upright(e)) return INFORM_BASE * INFORM_UPRIGHT * loyal;
  if (corruptible(e)) return cutPaid(c) ? 0 : INFORM_BASE * INFORM_UNPAID * loyal;
  return INFORM_BASE * loyal;
}

/** Hooks each scheme's exposure, filled in by the modules that own them, so this one need not import them. */
export interface Whistles {
  books: (state: RailGameState, id: string, rng: Rng, news: RailNews[]) => void;
  rebates: (state: RailGameState, id: string, rng: Rng, news: RailNews[]) => void;
  ring: (state: RailGameState, id: string, rng: Rng, news: RailNews[]) => void;
  judge: (state: RailGameState, id: string, rng: Rng, news: RailNews[]) => void;
}

const money = (n: number) => `${cur()}${Math.round(n).toLocaleString('en-US')}`;

/** Pay the cuts, and see who talks. Mutates the state. */
export function complicityMonth(state: RailGameState, rng: Rng, news: RailNews[], whistles: Whistles, short: (id: string) => string): void {
  for (const [id, c] of Object.entries(state.companies)) {
    const schemes = roadSchemes(state, id);
    if (!schemes.length) {
      delete c.cutUnpaid;
      continue;
    }
    if (c.officerCut) {
      const due = cutDue(state, id);
      if (due > 0 && state.cash >= due) {
        state.cash -= due;
        if (c.cutUnpaid) news.push({ kind: 'personal', railroad: id, text: `The ${short(id)}'s officers have their cut again: ${money(due)} this month.` });
        delete c.cutUnpaid;
      } else if (due > 0 && !c.cutUnpaid) {
        c.cutUnpaid = true;
        news.push({ kind: 'personal', railroad: id, text: `You are short of the ${money(due)} the ${short(id)}'s officers expect for their silence. They notice.` });
      }
    }
    for (const scheme of schemes) {
      if (scheme === 'stock') continue;
      const talker = knowers(state, id, scheme).find((k) => hash(`${state.seed}|${id}|${k.e.name}|${state.year}|${state.month}|${scheme}|talks`) < informOdds(c, k.e));
      if (!talker) continue;
      const why = upright(talker.e) ? 'will be no party to it' : 'has had no share of it';
      const title = talker.where === id ? `${POST_LABEL[talker.post].toLowerCase()} of your ${short(id)}` : `${POST_LABEL[talker.post].toLowerCase()} of ${talker.where}`;
      news.push({ kind: 'scandal', railroad: id, text: `${talker.e.name}, ${title}, ${why}. He resigns and takes what he knows of ${SCHEME_LABEL[scheme]} to the papers.` });
      if (talker.where === id) delete c.execs![talker.post];
      else for (const w of state.industries ?? []) for (const p of ['president', 'treasurer', 'counsel'] as const) if (w.officers?.[p] === talker.e) delete w.officers[p];
      whistles[scheme](state, id, rng, news);
      break;
    }
  }
}
