import { distinctOfficerFace, occupiedOfficerFaces } from './npcPortraits';
import type { PaintedSitter } from './portraitDesign';
import type { RailGameState, RailNews } from './railGame';
import { makeOfficer, POST_LABEL, POST_LEVERS, POSTS, SEVERANCE, type Executive, type Post } from './executives';
import { officerIdentity } from './officerNames';
import { fx } from './officerTraits';
import { appointCorp, CORP_POSTS, corpCandidates, corpLabel, corpOf, fireCorp, type CorpKind, type CorpPost } from './corpOfficers';
import type { OfficeKind } from './officerBullets';

// Asking the board to find you a management team. You give the board one
// general instruction: improve the company, keep it as it is, or cut every
// cost. The board looks further than the three men you would see yourself,
// takes the best fit for each office, and dismisses any sitting officer who
// falls well short of the man it could have instead, paying his severance.
// Posts you hold yourself are left alone.

export type Brief = 'improve' | 'steady' | 'cut';
export const BRIEFS: Brief[] = ['improve', 'steady', 'cut'];

const NOUN: Record<OfficeKind, string> = { road: 'road', works: 'works', line: 'line' };
export function briefLabel(brief: Brief, kind: OfficeKind): string {
  return brief === 'improve' ? `Improve the ${NOUN[kind]}` : brief === 'steady' ? 'Keep the status quo' : 'Cut every cost';
}
export const BRIEF_TIP: Record<Brief, string> = {
  improve: 'The ablest men, and those whose habits build the business up, whatever they ask.',
  steady: 'Sound, middling men who will run things as they run now and not rock the boat.',
  cut: 'Cheap men who run lean, with lower salaries, lower running costs, and no spending ahead of the traffic.',
};

/** How many men the board weighs for each office. */
export const BOARD_POOL = 5;
/** How far short of the board's best a sitting officer must fall to be let go. */
export const BOARD_MARGIN = 1.5;

/** Where each temper leaves a railroad under each instruction, in points. */
const TEMPER_FIT: Record<Brief, Record<string, number>> = {
  improve: { 'rate-cutter': 1, steady: 0.5, gouger: -1, 'hard-driver': -2, fair: 0.5, lavish: 2, skimper: -3, sound: 0.5, perfectionist: 2.5, cautious: 0, sharp: 0.5, scrupulous: 0.5, fixer: 0 },
  steady: { 'rate-cutter': -1.5, steady: 2, gouger: -1.5, 'hard-driver': -2, fair: 2, lavish: -1.5, skimper: -2, sound: 2, perfectionist: -1.5, cautious: 1, sharp: -1, scrupulous: 1, fixer: -1 },
  cut: { 'rate-cutter': -0.5, steady: 0, gouger: 1, 'hard-driver': 3, fair: 0, lavish: -3, skimper: 3, sound: 0, perfectionist: -3, cautious: 0.5, sharp: 0, scrupulous: 0, fixer: 0 },
};
/** A railroad president's spending on business under each instruction. */
const PRESIDENT_FIT: Record<Brief, Record<string, number>> = {
  improve: { builder: 1.5, politician: 1, showman: 0.5, pennyPincher: -1.5 },
  steady: { showman: -1, pennyPincher: -0.5 },
  cut: { pennyPincher: 3, builder: -1.5, showman: -3 },
};

/** What a man's traits add to the company, in rough points: takings, costs, wrecks, the towns, the courts, the bond houses, the men, his growth and his honesty. */
function gain(e: Executive): number {
  return (fx(e, 'revenue') - 1) * 100 + (1 - fx(e, 'running')) * 60 + (1 - fx(e, 'build')) * 30 + (1 - fx(e, 'wreck')) * 10
    + (fx(e, 'aid') - 1) * 5 + fx(e, 'legal') * 30 + fx(e, 'bond') * 300 + fx(e, 'morale') * 20 + fx(e, 'growth') * 50 - (fx(e, 'honesty') - 1) * 1.5;
}

/** How well a man fits the board's instruction. `pay` is the usual salary for the office. */
export function boardFit(e: Executive, brief: Brief, kind: OfficeKind, pay: number): number {
  const rel = pay > 0 ? e.salary / pay : 1;
  // A works or a line has no levers for a temper to set, save a sharp treasurer's habits.
  const temper = kind === 'road' ? TEMPER_FIT[brief][e.temper] ?? 0 : e.temper === 'sharp' ? (brief === 'cut' ? 0 : -1) : 0;
  const pres = kind === 'road' && e.post === 'president' ? PRESIDENT_FIT[brief][e.trait ?? 'none'] ?? 0 : 0;
  const g = gain(e);
  if (brief === 'improve') return e.skill * 10 + g + temper + pres - (rel - 1);
  if (brief === 'steady') return e.skill * 6 + g * 0.5 + temper + pres + fx(e, 'patience') * 0.5 - Math.abs(fx(e, 'growth')) * 20 - Math.abs(rel - 1) * 2;
  return e.skill * 3 + (1 - rel) * 8 + (1 - fx(e, 'running')) * 150 + temper + pres + Math.min(0, g);
}

/** What the board would do with one office. */
export interface BoardMove<P extends string = string> {
  post: P;
  /** The sitting officer, if he stays. */
  keep?: Executive;
  /** The sitting officer, if he goes. */
  out?: Executive;
  /** The man it appoints. */
  hire?: Executive;
  /** You hold the post yourself; the board leaves it be. */
  self?: boolean;
}

function decide<P extends string>(posts: P[], sitting: Partial<Record<P, Executive>> | undefined, pool: (p: P) => Executive[], brief: Brief, kind: OfficeKind, used: Set<PaintedSitter>): BoardMove<P>[] {
  return posts.map((post) => {
    const now = sitting?.[post];
    if (now?.self) return { post, self: true };
    const men = pool(post);
    const pay = men.reduce((s, e) => s + e.salary, 0) / Math.max(1, men.length);
    const fit = (e: Executive) => boardFit(e, brief, kind, pay);
    const best = men.reduce((b, e) => (fit(e) > fit(b) ? e : b), men[0]!);
    if (!now) return { post, hire: distinctOfficerFace(best,used) };
    if (best.name === now.name || fit(best) - fit(now) < BOARD_MARGIN) return { post, keep: now };
    return { post, out: now, hire: distinctOfficerFace(best,used) };
  });
}

/** The men the board weighs for a railroad office. */
function railPool(state: RailGameState, railroad: string, post: Post): Executive[] {
  const base = `${state.seed}|${railroad}|${post}|${state.year}|board`;
  return Array.from({ length: BOARD_POOL }, (_, i) => makeOfficer(state, `${base}|${i}`, officerIdentity(state.scenarioId, base, i, state.year), post, i));
}

export function railBoardPlan(state: RailGameState, railroad: string, brief: Brief): BoardMove<Post>[] {
  return decide(POSTS, state.companies[railroad]?.execs, (p) => railPool(state, railroad, p), brief, 'road', occupiedOfficerFaces(state));
}

export function corpBoardPlan(state: RailGameState, kind: CorpKind, id: number, brief: Brief): BoardMove<CorpPost>[] {
  const h = corpOf(state, kind, id);
  return decide(CORP_POSTS, h?.officers, (p) => corpCandidates(state, kind, id, p, BOARD_POOL, 'board'), brief, kind, occupiedOfficerFaces(state));
}

/** Severance the plan pays, and the change in salaries a year. */
export function planCost(plan: BoardMove[]): { severance: number; salaries: number } {
  return {
    severance: plan.reduce((s, m) => s + (m.out ? Math.round(m.out.salary * SEVERANCE) : 0), 0),
    salaries: plan.reduce((s, m) => s + (m.hire?.salary ?? 0) - (m.out?.salary ?? 0), 0),
  };
}

/** Nothing for the board to do. */
export const planIdle = (plan: BoardMove[]) => plan.every((m) => !m.hire);

const names = (list: string[]) => (list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

function story(company: string, brief: Brief, kind: OfficeKind, plan: BoardMove[], label: (p: string) => string): string {
  const gone = plan.filter((m) => m.out).map((m) => m.out!.name);
  const hired = plan.filter((m) => m.hire).map((m) => `${m.hire!.name} as ${label(m.post).toLowerCase()}`);
  return `Told to ${briefLabel(brief, kind).toLowerCase()}, the board of ${company}${gone.length ? ` dismisses ${names(gone)} and` : ''} appoints ${names(hired)}.`;
}

/** Carry out the board's plan for a railroad, by its short name. Mutates the state; the caller checks you run the road. */
export function railBoardHire(state: RailGameState, railroad: string, short: string, brief: Brief, news: RailNews[]): boolean {
  const plan = railBoardPlan(state, railroad, brief);
  if (planIdle(plan)) return false;
  const c = state.companies[railroad]!;
  for (const m of plan) {
    if (!m.hire) continue;
    if (m.out) c.treasury -= Math.round(m.out.salary * SEVERANCE);
    c.execs = { ...c.execs, [m.post]: m.hire };
    c.overrides = (c.overrides ?? []).filter((l) => !POST_LEVERS[m.post].includes(l));
  }
  news.push({ kind: 'control', text: story(`the ${short}`, brief, 'road', plan, (p) => POST_LABEL[p as Post]) });
  return true;
}

/** Carry out the board's plan for a works or a line. Mutates the state. */
export function corpBoardHire(state: RailGameState, kind: CorpKind, id: number, brief: Brief, news: RailNews[]): boolean {
  const h = corpOf(state, kind, id);
  if (!h) return false;
  const plan = corpBoardPlan(state, kind, id, brief);
  if (planIdle(plan)) return false;
  for (const m of plan) {
    if (!m.hire) continue;
    if (m.out) fireCorp(state, kind, id, m.post);
    appointCorp(state, kind, id, m.post, m.hire);
  }
  news.push({ kind: 'personal', tab: 'industry', text: story(`${kind === 'line' ? 'the ' : ''}${h.name}`, brief, kind, plan, (p) => corpLabel(kind, p as CorpPost)) });
  return true;
}
