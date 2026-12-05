import { eraOf, isMania } from './era';
import type { Post } from './executives';

// What sort of man an officer is, beyond his temper and his skill. Each hired
// man brings none, one or two of these; most give something and cost
// something. They act only through the post he holds, and some change him
// year by year: an ambitious man grows into the job, a drinker grows out of it.

export type OfficerTraitId =
  | 'westPoint' | 'riseFromRodman' | 'carefulOfLife' | 'upFromTheRanks' | 'hiresPinkertons' | 'stickler' | 'grainTrade'
  | 'honest' | 'lightFingered' | 'bottle' | 'ambitious' | 'loyal' | 'statehouse' | 'wallStreet' | 'churchman'
  | 'silverTongue' | 'closeFisted' | 'setInWays' | 'bulldog' | 'militaryRailroads' | 'thinSkinned' | 'bookkeeper';

/** How a trait moves the officer's work. Multipliers default to 1, additions to 0. */
export interface OfficerFx {
  /** Overrules he will take, added to the usual. */
  patience?: number;
  /** On the salary he asks. */
  salary?: number;
  /** On the chance he helps himself from the till or pads the accounts. */
  honesty?: number;
  /** On a treasurer's chance of catching others at it. */
  eye?: number;
  /** Added to where the men's temper heads (superintendent). */
  morale?: number;
  /** On the chance of wrecks (engineer). */
  wreck?: number;
  /** On the cost of new track (engineer). */
  build?: number;
  /** On running costs (superintendent). */
  running?: number;
  /** On revenue (president, superintendent). */
  revenue?: number;
  /** On the odds a town votes aid (president). */
  aid?: number;
  /** Off the bond rate (treasurer). */
  bond?: number;
  /** Added to what counsel is worth. */
  legal?: number;
  /** Skill gained (or lost) each January. */
  growth?: number;
}

export interface OfficerTrait {
  id: OfficerTraitId;
  label: string;
  /** One line for the tooltip: what he brings and what it costs. */
  tip: string;
  posts: Post[];
  fx: OfficerFx;
  /** Only met with from this year. */
  from?: number;
  /** Only on American roads. */
  american?: boolean;
}

const ALL: Post[] = ['president', 'superintendent', 'engineer', 'treasurer', 'counsel'];
const street = () => (isMania(eraOf()) ? 'Lombard Street' : 'Wall Street');

export const OFFICER_TRAITS: Record<OfficerTraitId, OfficerTrait> = {
  westPoint: { id: 'westPoint', label: 'West Point man', tip: 'Trained as an army engineer. New track 5% cheaper and 15% fewer wrecks; asks 10% more.', posts: ['engineer'], fx: { build: 0.95, wreck: 0.85, salary: 1.1 }, american: true },
  riseFromRodman: { id: 'riseFromRodman', label: 'Rose from rodman', tip: 'Learned on the survey gangs. Cheaper by 15%, and grows more able every year.', posts: ['engineer', 'superintendent'], fx: { salary: 0.85, growth: 0.03 } },
  carefulOfLife: { id: 'carefulOfLife', label: 'Careful of life', tip: 'Will not run a train he would not ride. 30% fewer wrecks; running costs 1% higher.', posts: ['engineer', 'superintendent'], fx: { wreck: 0.7, running: 1.01 } },
  upFromTheRanks: { id: 'upFromTheRanks', label: 'Up from the ranks', tip: 'Fired an engine once. The men trust him: their temper runs higher.', posts: ['superintendent', 'engineer'], fx: { morale: 0.05 } },
  hiresPinkertons: { id: 'hiresPinkertons', label: 'Hires Pinkertons', tip: 'Keeps detectives among the men. Running costs 2% lower; the men hate him.', posts: ['superintendent'], fx: { running: 0.98, morale: -0.06 }, from: 1855, american: true },
  stickler: { id: 'stickler', label: 'Stickler for the timetable', tip: 'Trains run to the minute. Revenue 2% higher.', posts: ['superintendent'], fx: { revenue: 1.02 } },
  grainTrade: { id: 'grainTrade', label: 'Knows the grain trade', tip: 'Has the shippers\' ear. Revenue 1.5% higher.', posts: ['superintendent', 'president'], fx: { revenue: 1.015 } },
  honest: { id: 'honest', label: 'Honest as the day', tip: 'Never takes a dollar, and a treasurer like him catches those who do. Asks 5% more.', posts: ALL, fx: { honesty: 0, eye: 1.4, salary: 1.05 } },
  lightFingered: { id: 'lightFingered', label: 'Light-fingered', tip: 'Cheap by 10%, and you will find out why: two and a half times as likely to rob the road.', posts: ['superintendent', 'engineer', 'treasurer'], fx: { honesty: 2.5, salary: 0.9 } },
  bottle: { id: 'bottle', label: 'Fond of the bottle', tip: 'Cheap by 15%, but loses his grip a little every year.', posts: ALL, fx: { salary: 0.85, growth: -0.04 } },
  ambitious: { id: 'ambitious', label: 'Ambitious', tip: 'Grows into the job year by year, but has less patience with being overruled.', posts: ALL, fx: { growth: 0.03, patience: -1 } },
  loyal: { id: 'loyal', label: 'Loyal to the road', tip: 'Takes two more overrules before he resigns.', posts: ALL, fx: { patience: 2 } },
  thinSkinned: { id: 'thinSkinned', label: 'Thin-skinned', tip: 'Resigns at the first overrule. Asks 10% less.', posts: ALL, fx: { patience: -2, salary: 0.9 } },
  statehouse: { id: 'statehouse', get label() { return isMania(eraOf()) ? 'Friend at Westminster' : 'Friend at the statehouse'; }, tip: 'Town meetings vote aid 40% more often; counsel worth more in court.', posts: ['president', 'counsel'], fx: { aid: 1.4, legal: 0.06 } },
  silverTongue: { id: 'silverTongue', label: 'Silver-tongued', tip: 'Talks towns round: aid 25% more often, and revenue 1% higher.', posts: ['president'], fx: { aid: 1.25, revenue: 1.01 } },
  churchman: { id: 'churchman', label: 'Pillar of the church', tip: 'Half as likely to steal, and the towns trust him: aid 10% more often.', posts: ALL, fx: { honesty: 0.5, aid: 1.1 } },
  wallStreet: { id: 'wallStreet', get label() { return `Knows ${street()}`; }, tip: 'Borrows 0.4 points cheaper, but has expensive habits: half again as likely to rob the safe.', posts: ['treasurer'], fx: { bond: 0.004, honesty: 1.5 } },
  bookkeeper: { id: 'bookkeeper', label: 'Old bookkeeper', tip: 'Every column foots. Catches others at the till 25% more often.', posts: ['treasurer'], fx: { eye: 1.25 } },
  closeFisted: { id: 'closeFisted', label: 'Close-fisted', tip: 'Running costs 1.5% lower; the men grumble.', posts: ['superintendent', 'engineer'], fx: { running: 0.985, morale: -0.02 } },
  setInWays: { id: 'setInWays', label: 'Set in his ways', tip: 'Patient with being overruled, but slow to change. Revenue 1% lower.', posts: ['president', 'superintendent'], fx: { patience: 1, revenue: 0.99 } },
  bulldog: { id: 'bulldog', label: 'Bulldog in court', tip: 'Fights every claim. Counsel worth more; asks 15% more.', posts: ['counsel'], fx: { legal: 0.08, salary: 1.15 } },
  militaryRailroads: { id: 'militaryRailroads', label: 'Ran the military railroads', tip: 'Learned his trade moving armies. Running costs 2% lower and 10% fewer wrecks.', posts: ['superintendent', 'engineer'], fx: { running: 0.98, wreck: 0.9 }, from: 1865, american: true },
};

export const OFFICER_TRAIT_IDS = Object.keys(OFFICER_TRAITS) as OfficerTraitId[];

/** Pairs a man cannot be at once. */
const CLASH: [OfficerTraitId, OfficerTraitId][] = [
  ['honest', 'lightFingered'], ['honest', 'wallStreet'], ['churchman', 'lightFingered'], ['churchman', 'bottle'], ['loyal', 'ambitious'], ['loyal', 'thinSkinned'],
  ['ambitious', 'setInWays'], ['thinSkinned', 'setInWays'], ['riseFromRodman', 'setInWays'], ['upFromTheRanks', 'hiresPinkertons'], ['upFromTheRanks', 'closeFisted'], ['westPoint', 'riseFromRodman'],
];
const clashes = (a: OfficerTraitId, b: OfficerTraitId) => a === b || CLASH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Traits a man in this post might bring, in this year and place. */
export function traitsFor(post: Post, year: number, scenarioId: string): OfficerTraitId[] {
  return OFFICER_TRAIT_IDS.filter((id) => {
    const t = OFFICER_TRAITS[id];
    return t.posts.includes(post) && (t.from === undefined || year >= t.from) && !(t.american && isMania(scenarioId));
  });
}

/** None, one or two traits, drawn from a number per draw (0 to 1). */
export function drawTraits(post: Post, year: number, scenarioId: string, r: (salt: string) => number): OfficerTraitId[] {
  const pool = traitsFor(post, year, scenarioId);
  const n = r('n') < 0.2 ? 0 : r('n') < 0.75 ? 1 : 2;
  const out: OfficerTraitId[] = [];
  for (let k = 0; out.length < n && k < 6; k++) {
    const pick = pool[Math.floor(r(`t${k}`) * pool.length)];
    if (pick && !out.some((o) => clashes(o, pick))) out.push(pick);
  }
  return out;
}

type Num = keyof OfficerFx;
const ADDITIVE: Num[] = ['patience', 'morale', 'bond', 'legal', 'growth'];

/** One effect of an officer's traits taken together: a product for multipliers, a sum for additions. */
export function fx(e: { traits?: OfficerTraitId[] } | undefined, key: Num): number {
  const add = ADDITIVE.includes(key);
  let v = add ? 0 : 1;
  for (const id of e?.traits ?? []) {
    const x = OFFICER_TRAITS[id]?.fx[key];
    if (x === undefined) continue;
    v = add ? v + x : v * x;
  }
  return v;
}

/** One effect of every hired officer of a road taken together. */
export function roadFx(execs: Partial<Record<Post, { traits?: OfficerTraitId[]; self?: boolean }>> | undefined, key: Num): number {
  const add = ADDITIVE.includes(key);
  let v = add ? 0 : 1;
  for (const e of Object.values(execs ?? {})) {
    if (!e || e.self) continue;
    const x = fx(e, key);
    v = add ? v + x : v * x;
  }
  return v;
}
