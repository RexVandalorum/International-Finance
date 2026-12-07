import { eraOf, isMania } from './era';
import type { Post } from './executives';

// What sort of man an officer is, beyond his temper and his skill. Each hired
// man brings one to three of these: one from his nature, and often one from
// the years he has put in and one from his age. Most give something and cost
// something. They act only through the post he holds, and some change him
// year by year: an ambitious man grows into the job, a drinker grows out of it.

export type OfficerTraitId =
  | 'westPoint' | 'riseFromRodman' | 'carefulOfLife' | 'upFromTheRanks' | 'hiresPinkertons' | 'stickler' | 'grainTrade'
  | 'honest' | 'lightFingered' | 'bottle' | 'ambitious' | 'loyal' | 'statehouse' | 'wallStreet' | 'churchman'
  | 'silverTongue' | 'closeFisted' | 'setInWays' | 'bulldog' | 'militaryRailroads' | 'thinSkinned' | 'bookkeeper'
  | 'greenhorn' | 'oldHand' | 'failing' | 'hasHisPrice';

/** Where a trait comes from: the man's nature, the years he has put in, or his age. */
export type TraitSource = 'personality' | 'experience' | 'age';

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
  /** Where it comes from. */
  source: TraitSource;
  /** Only in a man this old, inclusive. */
  age?: [number, number];
  /** Only in a man with this many years in the business, inclusive. */
  years?: [number, number];
  /** He can be bought: helps with the back-room work for a cut, and talks if he is not paid. */
  corrupt?: boolean;
  /** He will have no part in the back-room work, and may go to the papers about it. */
  upright?: boolean;
  /** Multiplies the odds he goes to the papers about schemes he knows of. */
  inform?: number;
}

const ALL: Post[] = ['president', 'superintendent', 'engineer', 'treasurer', 'counsel'];
const street = () => (isMania(eraOf()) ? 'Lombard Street' : 'Wall Street');

export const OFFICER_TRAITS: Record<OfficerTraitId, OfficerTrait> = {
  westPoint: { id: 'westPoint', label: 'West Point Man', tip: 'Trained as an army engineer. New track 5% cheaper and 15% fewer wrecks; asks 10% more.', posts: ['engineer'], fx: { build: 0.95, wreck: 0.85, salary: 1.1 }, american: true, source: 'experience', age: [26, 70] },
  riseFromRodman: { id: 'riseFromRodman', label: 'Rose from rodman', tip: 'Learned on the survey gangs. Cheaper by 15%, and grows more able every year.', posts: ['engineer', 'superintendent'], fx: { salary: 0.85, growth: 0.03 }, source: 'experience', years: [10, 60] },
  carefulOfLife: { id: 'carefulOfLife', label: 'Careful of Life', tip: 'Will not run a train he would not ride. 30% fewer accidents, running costs 1% higher.', posts: ['engineer', 'superintendent'], fx: { wreck: 0.7, running: 1.01 }, source: 'personality' },
  upFromTheRanks: { id: 'upFromTheRanks', label: 'Up from the Ranks', tip: 'Fired an engine once. The men trust him: their temper runs higher.', posts: ['superintendent', 'engineer'], fx: { morale: 0.05 }, source: 'experience', years: [15, 60] },
  hiresPinkertons: { id: 'hiresPinkertons', label: 'Hires Pinkertons', tip: 'Keeps detectives among the men. Running costs 2% lower; the men hate him.', posts: ['superintendent'], fx: { running: 0.98, morale: -0.06 }, from: 1855, american: true, source: 'personality' },
  stickler: { id: 'stickler', label: 'Stickler for the Timetable', tip: 'Trains run to the minute. Revenue 2% higher.', posts: ['superintendent'], fx: { revenue: 1.02 }, source: 'personality' },
  grainTrade: { id: 'grainTrade', label: 'Knows the Grain Trade', tip: 'Has the shippers\' ear. Revenue 1.5% higher.', posts: ['superintendent', 'president'], fx: { revenue: 1.015 }, source: 'experience', years: [8, 60] },
  honest: { id: 'honest', label: 'Honest as the Day', tip: 'Never takes a dollar, and a treasurer like him catches those who do. Asks 5% more.', posts: ALL, fx: { honesty: 0, eye: 1.4, salary: 1.05 }, source: 'personality', upright: true },
  lightFingered: { id: 'lightFingered', label: 'Light-fingered', tip: 'Cheap by 10%, and you will find out why: two and a half times as likely to rob the road.', posts: ['superintendent', 'engineer', 'treasurer'], fx: { honesty: 2.5, salary: 0.9 }, source: 'personality', corrupt: true },
  bottle: { id: 'bottle', label: 'Fond of the Bottle', tip: 'Cheap by 15%, but loses his grip a little every year.', posts: ALL, fx: { salary: 0.85, growth: -0.04 }, source: 'personality' },
  ambitious: { id: 'ambitious', label: 'Ambitious', tip: 'Grows into the job year by year, but has less patience with being overruled.', posts: ALL, fx: { growth: 0.03, patience: -1 }, source: 'age', age: [20, 40] },
  loyal: { id: 'loyal', label: 'Loyal', tip: 'Does not mind being overruled as much and half as likely to turn on you.', posts: ALL, fx: { patience: 2 }, source: 'personality', inform: 0.5 },
  thinSkinned: { id: 'thinSkinned', label: 'Thin-skinned', tip: 'Resigns at the first overrule. Asks 10% less.', posts: ALL, fx: { patience: -2, salary: 0.9 }, source: 'age', age: [20, 38] },
  statehouse: { id: 'statehouse', get label() { return isMania(eraOf()) ? 'Friend at Westminster' : 'Friend at the Statehouse'; }, tip: 'Town meetings vote aid 40% more often; counsel worth more in court.', posts: ['president', 'counsel'], fx: { aid: 1.4, legal: 0.06 }, source: 'experience', years: [12, 60] },
  silverTongue: { id: 'silverTongue', label: 'Silver-tongued', tip: 'Talks towns round. Aid 25% more often, and revenue 1% higher.', posts: ['president'], fx: { aid: 1.25, revenue: 1.01 }, source: 'personality' },
  churchman: { id: 'churchman', label: 'Pillar of the Church', tip: 'Half as likely to steal, and the towns trust him. Aid 10% more often.', posts: ALL, fx: { honesty: 0.5, aid: 1.1 }, source: 'personality', upright: true },
  wallStreet: { id: 'wallStreet', get label() { return `Knows ${street()}`; }, tip: 'Borrows 0.4 points cheaper, but has expensive habits. Half again as likely to rob the safe.', posts: ['treasurer'], fx: { bond: 0.004, honesty: 1.5 }, source: 'experience', years: [5, 60], corrupt: true },
  bookkeeper: { id: 'bookkeeper', label: 'Old Bookkeeper', tip: 'Every column foots. Catches others at the till 25% more often.', posts: ['treasurer'], fx: { eye: 1.25 }, source: 'experience', years: [15, 60] },
  closeFisted: { id: 'closeFisted', label: 'Close-fisted', tip: 'Running costs 1.5% lower, the men grumble.', posts: ['superintendent', 'engineer'], fx: { running: 0.985, morale: -0.02 }, source: 'personality' },
  setInWays: { id: 'setInWays', label: 'Set in His Ways', tip: 'Patient with being overruled, but slow to change. Revenue 1% lower.', posts: ['president', 'superintendent'], fx: { patience: 1, revenue: 0.99 }, source: 'age', age: [50, 90] },
  bulldog: { id: 'bulldog', label: 'Bulldog in Court', tip: 'Fights every claim. Counsel worth more and he asks 15% more.', posts: ['counsel'], fx: { legal: 0.08, salary: 1.15 }, source: 'personality' },
  greenhorn: { id: 'greenhorn', label: 'Green Hand', tip: 'Recent Harvard graduate who came highly recommended. Cheap by 20% and learns fast, but makes a beginner\'s mistakes. Accidents more likely and less eye for a padded account.', posts: ALL, fx: { salary: 0.8, growth: 0.04, wreck: 1.1, eye: 0.8 }, source: 'experience', age: [24, 35], years: [0, 4] },
  oldHand: { id: 'oldHand', label: 'Old Hand', tip: 'Thirty years in the business and seen it all. 10% fewer wrecks, sharper eye for the accounts, counsel worth more; asks 10% more and learns nothing new.', posts: ALL, fx: { wreck: 0.9, eye: 1.15, legal: 0.03, salary: 1.1, growth: -0.01 }, source: 'experience', years: [25, 60] },
  failing: { id: 'failing', label: 'Failing Health', tip: 'Past his best and slipping a little every year. Asks 10% less.', posts: ALL, fx: { salary: 0.9, growth: -0.03 }, source: 'age', age: [60, 90] },
  hasHisPrice: { id: 'hasHisPrice', label: 'Has His Price', tip: 'Cut him in and he covers the back-room work and keeps quiet. Leave him out and he may sell what he knows. A little likelier to help himself.', posts: ALL, fx: { honesty: 1.3, salary: 0.95 }, source: 'personality', corrupt: true },
  militaryRailroads: { id: 'militaryRailroads', label: 'Ran the Military Railroads', tip: 'Learned his trade moving armies. Running costs 2% lower and 10% fewer accidents.', posts: ['superintendent', 'engineer'], fx: { running: 0.98, wreck: 0.9 }, from: 1865, american: true, source: 'experience', age: [24, 70] },
};

export const OFFICER_TRAIT_IDS = Object.keys(OFFICER_TRAITS) as OfficerTraitId[];

/** Pairs a man cannot be at once. */
const CLASH: [OfficerTraitId, OfficerTraitId][] = [
  ['honest', 'lightFingered'], ['honest', 'wallStreet'], ['churchman', 'lightFingered'], ['churchman', 'bottle'], ['loyal', 'ambitious'], ['loyal', 'thinSkinned'],
  ['ambitious', 'setInWays'], ['thinSkinned', 'setInWays'], ['riseFromRodman', 'setInWays'], ['upFromTheRanks', 'hiresPinkertons'], ['upFromTheRanks', 'closeFisted'], ['westPoint', 'riseFromRodman'],
  ['honest', 'hasHisPrice'], ['churchman', 'hasHisPrice'], ['lightFingered', 'hasHisPrice'], ['greenhorn', 'oldHand'], ['greenhorn', 'setInWays'], ['ambitious', 'failing'],
];
const clashes = (a: OfficerTraitId, b: OfficerTraitId) => a === b || CLASH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Traits a man in this post might bring, in this year and place. */
export function traitsFor(post: Post, year: number, scenarioId: string): OfficerTraitId[] {
  return OFFICER_TRAIT_IDS.filter((id) => {
    const t = OFFICER_TRAITS[id];
    return t.posts.includes(post) && (t.from === undefined || year >= t.from) && !(t.american && isMania(scenarioId));
  });
}

/** Who a man is before his traits: his age and his years in the business. */
export interface Background {
  age: number;
  years: number;
}

/** A man's age and years in the business, from numbers per draw (0 to 1). Officers run from their late twenties to their late sixties. */
export function drawBackground(r: (salt: string) => number): Background {
  const age = 27 + Math.floor(r('age') * 41);
  // Most came to the business in their twenties; some late, from the army, the law or the counting house.
  const start = 18 + Math.floor(r('start') * Math.min(age - 20, 24));
  return { age, years: Math.max(0, Math.min(age - 18, age - start)) };
}

const fits = (t: OfficerTrait, b: Background) => (!t.age || (b.age >= t.age[0] && b.age <= t.age[1])) && (!t.years || (b.years >= t.years[0] && b.years <= t.years[1]));

/**
 * One to three traits, drawn from a number per draw (0 to 1): always one from
 * his nature, often one from his years in the business, and one from his age
 * when he is young or old enough for it to show.
 */
export function drawTraits(post: Post, year: number, scenarioId: string, r: (salt: string) => number, b: Background = { age: 45, years: 15 }): OfficerTraitId[] {
  const pool = traitsFor(post, year, scenarioId).filter((id) => fits(OFFICER_TRAITS[id], b));
  const from = (source: TraitSource) => pool.filter((id) => OFFICER_TRAITS[id].source === source);
  const out: OfficerTraitId[] = [];
  const take = (list: OfficerTraitId[], salt: string) => {
    const open = list.filter((t) => !out.some((o) => clashes(o, t)));
    const pick = open[Math.floor(r(`${salt}0`) * open.length)];
    if (pick) out.push(pick);
  };
  // The years and the age come first, as they would to anyone who met him; his nature after.
  const veteran = b.years <= 4 || b.years >= 25;
  if (r('exp') < (veteran ? 0.85 : 0.55)) take(from('experience'), 'e');
  const marked = b.age <= 38 || b.age >= 52;
  if (marked && r('age-t') < 0.6) take(from('age'), 'a');
  take(from('personality'), 'p');
  if (!out.length) take(pool, 't');
  return out.slice(0, 3);
}

/** He can be bought. */
export const corruptible = (e: { traits?: OfficerTraitId[]; temper?: string } | undefined): boolean =>
  !!e && !upright(e) && ((e.traits ?? []).some((t) => OFFICER_TRAITS[t]?.corrupt) || e.temper === 'sharp' || e.temper === 'fixer');

/** How much likelier than usual he is to go to the papers, from his traits. */
export const informFactor = (e: { traits?: OfficerTraitId[] } | undefined): number => (e?.traits ?? []).reduce((f, t) => f * (OFFICER_TRAITS[t]?.inform ?? 1), 1);

/** He will have no part in it. */
export const upright = (e: { traits?: OfficerTraitId[] } | undefined): boolean => (e?.traits ?? []).some((t) => OFFICER_TRAITS[t]?.upright);

/** A line on who the man is: his age, his years in the business, and what sort he is. */
export function sketch(e: { age?: number; years?: number; traits?: OfficerTraitId[] }): string {
  const parts: string[] = [];
  if (e.age) parts.push(`aged ${e.age}`);
  if (e.years !== undefined) parts.push(e.years <= 1 ? 'new to the business' : `${e.years} years in the business`);
  const traits = (e.traits ?? []).map((t) => OFFICER_TRAITS[t]?.label).filter((x): x is string => !!x);
  const head = parts.length ? `${parts.join(', ')}` : '';
  const tail = traits.length ? traits.length === 1 ? traits[0]! : `${traits.slice(0, -1).join(', ')} and ${traits.at(-1)}` : '';
  const line = [head, tail].filter(Boolean).join('; ');
  return line ? `${line[0]!.toUpperCase()}${line.slice(1)}.` : '';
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
