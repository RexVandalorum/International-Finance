import { PLAYER, type Maintenance } from './control';
import type { CompanyState, RailGameState, RailNews } from './railGame';

// The men who run a railroad for you. You set every lever yourself until you
// hire someone for a post; then they run that post's levers by their own
// lights each month, and add what they are good at. You can overrule them,
// but each time you do their patience wears thinner, and at the end of it
// they resign.

export type Post = 'president' | 'superintendent' | 'engineer' | 'treasurer' | 'counsel';
export type Lever = 'rates' | 'payout' | 'wages' | 'stock' | 'maintenance' | 'safety';
export type RollingStock = 'short' | 'normal' | 'ample';
export type Safety = 'cheap' | 'standard' | 'thorough';

export const POSTS: Post[] = ['president', 'superintendent', 'engineer', 'treasurer', 'counsel'];
export const POST_LABEL: Record<Post, string> = {
  president: 'President', superintendent: 'General superintendent', engineer: 'Chief engineer', treasurer: 'Treasurer', counsel: 'General counsel',
};
export const POST_LEVERS: Record<Post, Lever[]> = {
  president: ['rates', 'payout'], superintendent: ['wages', 'stock'], engineer: ['maintenance', 'safety'], treasurer: [], counsel: [],
};
export const POST_DUTY: Record<Post, string> = {
  president: 'Sets rates and the dividend, and drums up business along the line.',
  superintendent: 'Runs the trains: wages and rolling stock. A good one cuts running costs.',
  engineer: 'Keeps up the track and the safety of the line, and builds new track for less.',
  treasurer: 'Deals with the bankers. A good one sells bonds at a lower rate.',
  counsel: 'Keeps you out of court. A good one softens fines and settlements.',
};

/** Rolling stock: cars and engines on hand, against what the traffic needs. */
export const STOCK = {
  short: { label: 'Make do with what we have', revenue: 0.93, cost: 0.95 },
  normal: { label: 'Enough for the traffic', revenue: 1, cost: 1 },
  ample: { label: 'Plenty of cars and engines', revenue: 1.05, cost: 1.07 },
} as const;

/** Safety: brakes, signals and watchmen. */
export const SAFETY = {
  cheap: { label: 'Hand brakes and luck', wreck: 1.6, upkeep: 0.95 },
  standard: { label: 'The usual precautions', wreck: 1, upkeep: 1 },
  thorough: { label: 'Air brakes and block signals', wreck: 0.4, upkeep: 1.1 },
} as const;

/** How each temper runs its post's levers. */
const TEMPERS = {
  president: {
    'rate-cutter': { text: 'Cuts rates to fill the trains, and pays half of earnings out.', rates: 0.9, payout: 0.5 },
    steady: { text: 'Charges the tariff and pays three quarters of earnings out.', rates: 1, payout: 0.75 },
    gouger: { text: 'Charges what the traffic will bear and pays out every dollar.', rates: 1.15, payout: 1 },
  },
  superintendent: {
    'hard-driver': { text: 'Cuts wages and makes do with the cars on hand.', wages: 'cut', stock: 'short' },
    fair: { text: 'Pays the going rate and keeps enough cars for the traffic.', wages: 'standard', stock: 'normal' },
    lavish: { text: 'Pays the going rate and buys cars and engines ahead of the traffic.', wages: 'standard', stock: 'ample' },
  },
  engineer: {
    skimper: { text: 'Defers repairs and trusts to hand brakes.', maintenance: 'defer', safety: 'cheap' },
    sound: { text: 'Keeps the track up and takes the usual precautions.', maintenance: 'normal', safety: 'standard' },
    perfectionist: { text: 'Rebuilds the track and fits air brakes and signals.', maintenance: 'improve', safety: 'thorough' },
  },
  treasurer: {
    cautious: { text: 'Keeps the bankers sweet.' },
    sharp: { text: 'Plays one bank against another.' },
  },
  counsel: {
    scrupulous: { text: 'Plays it straight with the courts.' },
    fixer: { text: 'Knows which judges can be reached.' },
  },
} as const;

export interface Executive {
  name: string;
  post: Post;
  temper: string;
  /** 0.3 to 0.95: how good they are at the job. */
  skill: number;
  /** Dollars a year, paid by the company. */
  salary: number;
  /** Overrules they will take before resigning. */
  patience: number;
  hired: number;
  /** You hold the post yourself. */
  self?: boolean;
}

export const PATIENCE = 3;

// Taking a post yourself. You set its levers as you always could, but now you
// draw the salary and add what you have learned: a green hand at first, better
// with every month in the job. You can hold only so many posts before your
// attention is spread thin.

export const SELF_NAME = 'You';
/** Posts you can hold before your attention spreads thin. */
export const SELF_FULL = 3;
/** Most posts you can hold at once, across all your roads. */
export const MAX_POSTS = 6;
export const SELF_SALARY: Record<Post, number> = { president: 10_000, superintendent: 6_000, engineer: 6_000, treasurer: 5_000, counsel: 5_000 };
/** Months in a post to learn it fully. */
const LEARNING_MONTHS = 60;

/** Your own skill at a post, from the months you have held it anywhere. */
export function learnedSkill(state: RailGameState, post: Post): number {
  return 0.35 + 0.5 * Math.min(1, (state.experience?.[post] ?? 0) / LEARNING_MONTHS);
}

export function postsHeld(state: RailGameState): { railroad: string; post: Post }[] {
  const out: { railroad: string; post: Post }[] = [];
  for (const [railroad, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    for (const e of Object.values(c.execs ?? {})) if (e?.self) out.push({ railroad, post: e.post });
  }
  return out;
}

/** How much of your skill you bring to each post, with this many held. */
export function attention(held: number): number {
  return held <= SELF_FULL ? 1 : SELF_FULL / held;
}

/** Bring every post you hold up to date with what you know and how thin you are spread. Mutates the state. */
export function refreshSelf(state: RailGameState): void {
  const held = postsHeld(state);
  const a = attention(held.length);
  for (const { railroad, post } of held) state.companies[railroad]!.execs![post]!.skill = Math.round(learnedSkill(state, post) * a * 100) / 100;
}

export function takePostProblem(state: RailGameState, railroad: string, post: Post): string | null {
  const c = state.companies[railroad];
  if (!c || c.controller !== PLAYER || c.receivership > 0 || !POSTS.includes(post)) return 'You do not run this road.';
  const e = c.execs?.[post];
  if (e?.self) return 'You hold it already.';
  if (e) return `${e.name} holds the post. Dismiss him first.`;
  if (postsHeld(state).length >= MAX_POSTS) return `You hold ${MAX_POSTS} posts already. Give one up first.`;
  return null;
}

/** Name yourself to a post. Mutates the state; the caller checks takePostProblem first. */
export function takePost(state: RailGameState, railroad: string, post: Post): void {
  const c = state.companies[railroad]!;
  c.execs = { ...c.execs, [post]: { name: SELF_NAME, post, temper: 'self', skill: 0, salary: SELF_SALARY[post], patience: PATIENCE, hired: state.year, self: true } };
  c.overrides = (c.overrides ?? []).filter((l) => !POST_LEVERS[post].includes(l));
  refreshSelf(state);
}
/** A fired executive is paid this share of a year's salary. */
export const SEVERANCE = 0.5;

const FIRST = ['Horace', 'Silas', 'Ezra', 'Josiah', 'Amos', 'Elihu', 'Thaddeus', 'Cyrus', 'Hiram', 'Gideon', 'Ambrose', 'Lucius', 'Erastus', 'Zenas', 'Orrin', 'Rufus'];
const LAST = ['Whitcomb', 'Pettibone', 'Haskell', 'Brainerd', 'Starkweather', 'Coffin', 'Gilchrist', 'Thayer', 'Loomis', 'Bassett', 'Prentiss', 'Ruggles', 'Dunham', 'Sprague', 'Wadsworth', 'Kimball'];

/** A small deterministic hash, so the candidates on offer are the same until the year turns. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

export function tempers(post: Post): string[] {
  return Object.keys(TEMPERS[post]);
}

export function temperText(post: Post, temper: string): string {
  return (TEMPERS[post] as Record<string, { text: string }>)[temper]?.text ?? '';
}

/** Three men who would take the post this year. */
export function candidates(state: RailGameState, railroad: string, post: Post): Executive[] {
  const list = tempers(post);
  return [0, 1, 2].map((i) => {
    const key = `${state.seed}|${railroad}|${post}|${state.year}|${i}`;
    const skill = Math.round((0.3 + hash(key + 's') * 0.65) * 100) / 100;
    return {
      name: `${FIRST[(Math.floor(hash(key + 'f') * FIRST.length) + i * 5) % FIRST.length]} ${LAST[(Math.floor(hash(`${state.seed}|${railroad}|${post}|${state.year}`) * LAST.length) + i * 7) % LAST.length]}`,
      post,
      temper: list[(i + Math.floor(hash(key + 't') * list.length)) % list.length]!,
      skill,
      salary: Math.round((4000 + skill * 20000) / 500) * 500,
      patience: PATIENCE,
      hired: state.year,
    };
  });
}

export function executive(c: CompanyState, post: Post): Executive | undefined {
  return c.execs?.[post];
}

/** The post whose holder runs this lever. */
export function postFor(lever: Lever): Post {
  return POSTS.find((p) => POST_LEVERS[p].includes(lever))!;
}

/** Who runs a lever now: the executive's name, or null if you do. */
export function leverHolder(c: CompanyState, lever: Lever): Executive | null {
  const e = executive(c, postFor(lever));
  return e && !e.self && !(c.overrides ?? []).includes(lever) ? e : null;
}

const skillOf = (c: CompanyState, post: Post) => executive(c, post)?.skill ?? 0;

/** Running costs against the usual, from the superintendent and rolling stock. */
export function runningCostFactor(c: CompanyState): number {
  return (1 - skillOf(c, 'superintendent') * 0.05) * STOCK[c.stock ?? 'normal'].cost;
}

/** Revenue against the usual, from the president and rolling stock. */
export function serviceFactor(c: CompanyState): number {
  return (1 + skillOf(c, 'president') * 0.03) * STOCK[c.stock ?? 'normal'].revenue;
}

/** Track upkeep against the usual, from safety. */
export function safetyUpkeep(c: CompanyState): number {
  return SAFETY[c.safety ?? 'standard'].upkeep;
}

export function wreckFactor(c: CompanyState): number {
  return SAFETY[c.safety ?? 'standard'].wreck;
}

/** New track costs this much less with a good chief engineer. */
export function constructionFactor(c: CompanyState): number {
  return 1 - skillOf(c, 'engineer') * 0.08;
}

/** Off the bond rate, with a good treasurer. */
export function treasurerDiscount(c: CompanyState): number {
  const e = executive(c, 'treasurer');
  return e ? e.skill * (e.temper === 'sharp' ? 0.012 : 0.008) : 0;
}

/** Fines and settlements against you are cut by your best counsel. */
export function counselFactor(state: RailGameState): number {
  let best = 0;
  for (const c of Object.values(state.companies)) {
    if (c.controller !== PLAYER) continue;
    const e = executive(c, 'counsel');
    if (e) best = Math.max(best, e.skill * (e.temper === 'fixer' ? 0.6 : 0.45));
  }
  return 1 - best;
}

/** You have set a lever yourself: if someone holds it, they take it badly. Mutates the company. Returns their name if they resign. */
export function overrule(c: CompanyState, lever: Lever): string | null {
  const e = executive(c, postFor(lever));
  if (!e || e.self) return null;
  const overrides = c.overrides ?? [];
  if (overrides.includes(lever)) return null;
  c.overrides = [...overrides, lever];
  e.patience -= 1;
  if (e.patience > 0) return null;
  delete c.execs![e.post];
  c.overrides = c.overrides.filter((l) => !POST_LEVERS[e.post].includes(l));
  return e.name;
}

/** Executives run their levers, collect their pay, and leave a line you no longer control. Mutates the state. */
export function executivesMonth(state: RailGameState, names: Record<string, string>, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.execs || Object.keys(c.execs).length === 0) continue;
    if (c.controller !== PLAYER) {
      c.execs = {};
      c.overrides = [];
      continue;
    }
    for (const e of Object.values(c.execs)) {
      c.treasury -= e.salary / 12;
      if (e.self) state.cash += e.salary / 12;
      else if (state.month === 1) e.patience = Math.min(PATIENCE, e.patience + 1);
    }
    const run = (lever: Lever) => !!leverHolder(c, lever);
    const pres = c.execs.president;
    if (pres) {
      const t = TEMPERS.president[pres.temper as keyof typeof TEMPERS.president];
      if (run('rates')) c.rateIndex = t.rates;
      // No one pays a dividend out of borrowed money for long.
      if (run('payout')) c.payout = c.treasury < 0 ? 0 : t.payout;
    }
    const sup = c.execs.superintendent;
    if (sup) {
      const t = TEMPERS.superintendent[sup.temper as keyof typeof TEMPERS.superintendent];
      if (run('wages')) {
        const wages = (c.strike ?? 0) > 0 && sup.temper !== 'hard-driver' ? 'standard' : t.wages;
        if (wages === 'standard' && c.wages === 'cut' && c.strike) {
          c.strike = 0;
          news.push({ kind: 'event', text: `${sup.name} restores the old wages on the ${names[id] ?? id} and the men go back to work.` });
        }
        c.wages = wages;
      }
      if (run('stock')) c.stock = t.stock;
    }
    const eng = c.execs.engineer;
    if (eng) {
      const t = TEMPERS.engineer[eng.temper as keyof typeof TEMPERS.engineer];
      if (run('maintenance')) c.maintenance = (c.treasury < 0 && t.maintenance === 'improve' ? 'normal' : t.maintenance) as Maintenance;
      if (run('safety')) c.safety = t.safety;
    }
  }
  const kinds = new Set(postsHeld(state).map((h) => h.post));
  for (const post of kinds) (state.experience ??= {})[post] = (state.experience?.[post] ?? 0) + 1;
  refreshSelf(state);
}
