import { distinctOfficerOffers, newOfficerPortrait } from './npcPortraits';
import type { PaintedPortrait } from './portraitDesign';
import { priced } from './prices';
import { nextCondition, PLAYER, UPKEEP_FOR, type Maintenance } from './control';
import { revisedLift } from './commission';
import { rateCap } from './politics';
import { PAR, RATE_RANGE, standardRate, trailing, type CompanyState, type RailGameState, type RailNews } from './railGame';
import type { TraitId } from './traits';
import { coin } from './money';
import { aggrieved, groupPay, LABOR_COST_SHARE, laborCostFactor, laborMorale } from './labor';
import { officerWorksBudget } from './worksOfficer';
import { drawBackground, drawTraits, fx, roadFx, type OfficerTraitId } from './officerTraits';
import { officerIdentity, type Identity } from './officerNames';
import { originOfName } from './peopleOrigins';
import { behind, EQUIPMENT_PARTS, FACILITIES_PARTS, frontier as frontierOf, plantMorale, type Budget, type TechPart } from './technology';

// The men who run a railroad for you. You set every lever yourself until you
// hire someone for a post; then they run that post's levers by their own
// lights each month, and add what they are good at. You can overrule them,
// but each time you do their patience wears thinner, and at the end of it
// they resign.

export type Post = 'president' | 'superintendent' | 'engineer' | 'treasurer' | 'counsel';
export type Lever = 'rates' | 'payout' | 'business' | 'aid' | 'wages' | 'conditions' | 'stock' | 'equipment' | 'maintenance' | 'safety' | 'facilities' | 'works' | 'legal';
export type RollingStock = 'short' | 'normal' | 'ample';
export type Safety = 'cheap' | 'standard' | 'thorough';

export const POSTS: Post[] = ['president', 'superintendent', 'engineer', 'treasurer', 'counsel'];
export const POST_LABEL: Record<Post, string> = {
  president: 'President', superintendent: 'General superintendent', engineer: 'Chief engineer', treasurer: 'Treasurer', counsel: 'General counsel',
};
export const POST_LEVERS: Record<Post, Lever[]> = {
  president: ['rates', 'payout', 'business', 'aid'], superintendent: ['wages', 'conditions', 'stock', 'equipment'], engineer: ['maintenance', 'safety', 'facilities', 'works'], treasurer: [], counsel: ['legal'],
};
export const POST_DUTY: Record<Post, string> = {
  president: 'Sets the rates and the dividend, travels the line drumming up business, and talks the towns along a new line into voting it aid bonds. What he spends on business is his own affair, and no one tells a president no, short of firing him.',
  superintendent: 'Runs the trains. Sets wages from a fifth under the going rate to a fifth over, sets the working conditions, and keeps the cars and engines, buying new ones as his budget allows. An able man has cars where the traffic will be, while a poor one misses the harvest.',
  engineer: 'Sets what is spent on the track and engines, from half what holds them as they are to half as much again, on safety, and on the shops, stations and yards along the line. Within the works budget you give him he picks the stations, elevators, docks and cottages that will pay, lets the contracts himself, and asks you for the money for anything bigger. Skimp on safety and there are wrecks and injured men, and the suits that follow.',
  treasurer: 'Deals with the bankers. Borrows short when the treasury has been in the red three months, at rates that depend on how good he is, and tells you when there is money to call in costly bonds. A good one warns of bonds coming due and of a receiver three or four months ahead, a poor one only the month before. He holds the keys to the safe. An honest, able man catches other officers with their hands in it, and a sharp one may help himself.',
  counsel: 'Heads off small suits, settles small claims, whittles down the big ones and softens fines, within the legal budget. Works best with a lobbyist in the capitals.',
};

/** The values a player may set each numeric lever to. */
export const LEVER_VALUES: Partial<Record<Lever, number[]>> = {
  rates: Array.from({ length: 21 }, (_, i) => Math.round((0.5 + i * 0.05) * 100) / 100),
  // A rate on the $100 face of each share. Over ten per cent the public notices, and fifteen is as far as any board dared.
  payout: [0, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.12, 0.15],
  business: [0, 1, 2, 3],
  aid: [0, 1],
  wages: [-0.2, -0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2],
  conditions: [-2, -1, 0, 1, 2],
  maintenance: [-0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5],
  equipment: [0, 1, 2, 3],
  facilities: [0, 1, 2, 3],
  works: [0, 1, 2, 3],
  legal: [-1, 0, 1],
};

export const CONDITIONS_LABEL: Record<number, string> = { [-2]: 'Slave driver', [-1]: 'Hard', 0: 'Fair', 1: 'Decent', 2: 'Hero of the working man' };
/** Running costs at each level of working conditions. */
const CONDITIONS_COST: Record<number, number> = { [-2]: 0.93, [-1]: 0.965, 0: 1, 1: 1.05, 2: 1.12 };
export const BUSINESS_LABEL: Record<number, string> = { 0: 'Nothing beyond the timetable', 1: 'Calls on the shippers', 2: 'Agents in every town', 3: 'Excursions, bands and banquets' };
/** What drumming up business costs a month, before the road's size. */
const BUSINESS_BASE = [0, 1500, 4000, 9000];
export const LEGAL_LABEL: Record<number, string> = { [-1]: 'Lean, settling what we must', 0: 'The usual retainers', 1: 'Ample, with the best firms in every state' };

/** Whether a value is one the lever takes. */
export function leverValueOk(lever: Lever, value: number): boolean {
  const vals = LEVER_VALUES[lever];
  return !!vals && vals.some((v) => Math.abs(v - value) < 1e-9);
}

/** Set a numeric lever. Mutates the state; the caller checks leverValueOk. */
export function setLeverValue(state: RailGameState, railroad: string, lever: Lever, value: number): void {
  const c = state.companies[railroad]!;
  // The lever reads against the standard tariff of the year, as every rates figure on screen does.
  if (lever === 'rates') c.rateIndex = Math.min(rateCap(state, railroad), Math.min(RATE_RANGE.max, Math.max(RATE_RANGE.min, value)) * standardRate(state, railroad));
  else if (lever === 'payout') c.parRate = value;
  else if (lever === 'business') c.business = value;
  else if (lever === 'aid') c.aid = value > 0;
  else if (lever === 'wages') {
    c.wageLevel = value;
    c.wages = 'standard';
  } else if (lever === 'conditions') c.conditions = value;
  else if (lever === 'maintenance') c.upkeepLevel = value;
  else if (lever === 'equipment') c.equipment = value;
  else if (lever === 'facilities') c.facilities = value;
  else if (lever === 'works') c.worksBudget = value;
  else if (lever === 'legal') c.legal = value;
}

// An office with no one at its head still has its clerks, and they do the
// work slowly and badly: a road you run pays for every post left empty.
// Holding the post yourself fills it.

/** What each empty office costs a road you run. */
export const VACANCY = { revenue: 0.985, running: 1.02, build: 1.04, wreck: 1.1, bond: 0.005, legal: 1.15 } as const;
export const VACANCY_TIP: Record<Post, string> = {
  president: 'No one drums up the traffic or minds the shippers. Revenue 1.5% lower.',
  superintendent: 'The division clerks run the trains as they please. Running costs 2% higher.',
  engineer: 'No one checks the contractors or walks the track. New track 4% more costly and 10% more wrecks.',
  treasurer: 'The bankers see no one minding the books. Bonds cost half a point more.',
  counsel: 'Claims go to whatever lawyer is handy. 15% more claims and suits go against the road.',
};

/** The post is empty on a road you run. */
export function vacant(c: Pick<CompanyState, 'controller' | 'execs'>, post: Post): boolean {
  return c.controller === PLAYER && !c.execs?.[post];
}

/** The widest an officer moves wages, upkeep or safety from the usual. */
export const LEVEL_RANGE = 0.2;
/** Share of running costs that is wages, before track wear is booked to upkeep. */
export const WAGE_SHARE = LABOR_COST_SHARE;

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
  /** Cosmetic only, absent on legacy or self-held posts. */
  portrait?: PaintedPortrait;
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
  /** A president's trait, which sets how he spends on business and how he does with the towns. */
  trait?: TraitId;
  /** What sort of man he is: see officerTraits. */
  traits?: OfficerTraitId[];
  /** His age when hired, and his years in the business then. Missing on men hired in old saves. */
  age?: number;
  years?: number;
}

/** Overrules this man will take before resigning. */
export const patienceOf = (e: Executive) => Math.max(1, PATIENCE + fx(e, 'patience'));

/** Traits a president may bring, and what each spends drumming up business (0 to 3). */
export const PRESIDENT_TRAITS: { trait?: TraitId; business: number; text: string }[] = [
  { trait: 'pennyPincher', business: 0, text: 'A penny-pincher. Spends nothing on drumming up business.' },
  { business: 1, text: 'Calls on the shippers himself.' },
  { trait: 'politician', business: 1, text: 'A politician. Does well with the town meetings.' },
  { trait: 'builder', business: 2, text: 'A builder. Keeps agents in every town, and spends to do it.' },
  { trait: 'showman', business: 3, text: 'A showman, with excursions, bands and banquets, at a great cost.' },
];
export const presidentTrait = (e: Executive) => PRESIDENT_TRAITS.find((t) => t.trait === e.trait) ?? PRESIDENT_TRAITS[1]!;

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
/** Where each temper sets wages against the going rate, before the times move it. */
const WAGE_TEMPER: Record<string, number> = { 'hard-driver': -0.15, fair: 0, lavish: 0.1 };
/** Where each temper sets the budget for new engines and cars, and for shops and stations. */
const PLANT_TEMPER: Record<string, Budget> = { 'hard-driver': 0, fair: 1, lavish: 2, skimper: 0, sound: 1, perfectionist: 2 };

/** What an officer spends on new plant: his temper, held back by an empty till, and nothing above the usual once the road has the best there is. */
function plantBudget(state: RailGameState, c: CompanyState, e: Executive, parts: TechPart[]): Budget {
  let level: number = PLANT_TEMPER[e.temper] ?? 1;
  const months = cashMonths(c);
  if (months < 1) level = 0;
  else if (months < 3) level = Math.min(level, 1);
  // An able man who sees the road far behind its rivals asks for more, if the till will bear it.
  else if (months > 6 && e.skill >= 0.6 && c.tech && parts.some((p) => c.tech![p] < frontierOf(p, state.year) - 0.8)) level = Math.min(3, level + 1);
  if (c.tech && !behind(c.tech, parts, state.year)) level = Math.min(level, 1);
  return level as Budget;
}

/** Where each temper sets the upkeep and safety budgets. */
const BUDGET_TEMPER: Record<string, number> = { skimper: -0.15, sound: 0, perfectionist: 0.15 };

/** A fired executive is paid this share of a year's salary. */
export const SEVERANCE = 0.5;


/** A small deterministic hash, so the candidates on offer are the same until the year turns. */
export function hash(s: string): number {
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

/** A man who would take the post, drawn from a key: his age and years first, then his skill, which the years raise, and his traits. */
export function makeOfficer(state: Pick<RailGameState, 'year' | 'scenarioId' | 'priceDrift'>, key: string, who: string | Identity, post: Post, i: number, payScale = 1): Executive {
  // A bare name (tests, old callers) is given the origin its surname belongs to.
  const id: Identity = typeof who === 'string' ? { name: who, origin: originOfName(who, state.scenarioId), faceKey: key, slot: 0 } : who;
  const name = id.name;
  const list = tempers(post);
  const b = drawBackground((salt) => hash(`${key}|bg-${salt}`));
  // Talent and the years each count: a green man is rarely first rate, an old hand rarely poor.
  const skill = Math.round(Math.min(0.95, 0.3 + hash(key + 's') * 0.45 + Math.min(1, b.years / 25) * 0.2) * 100) / 100;
  const traits = drawTraits(post, state.year, state.scenarioId, (salt) => hash(`${key}|trait-${salt}`), b);
  const e: Executive = {
    name,
    post,
    temper: list[(i + Math.floor(hash(key + 't') * list.length)) % list.length]!,
    skill,
    salary: priced(state, Math.round(((4000 + skill * 20000) * payScale * fx({ traits }, 'salary')) / 500) * 500),
    patience: PATIENCE,
    hired: state.year,
    age: b.age,
    years: b.years,
    portrait: newOfficerPortrait(state.scenarioId, id, b.age),
    ...(traits.length ? { traits } : {}),
    ...(post === 'president' ? (() => { const t = PRESIDENT_TRAITS[Math.floor(hash(key + 'trait') * PRESIDENT_TRAITS.length)]!; return t.trait ? { trait: t.trait } : {}; })() : {}),
  };
  e.patience = patienceOf(e);
  return e;
}

/** Three men who would take the post this year. */
export function candidates(state: RailGameState, railroad: string, post: Post): Executive[] {
  return distinctOfficerOffers(state, [0, 1, 2].map((i) => makeOfficer(state, `${state.seed}|${railroad}|${post}|${state.year}|${i}`, officerIdentity(state.scenarioId, `${state.seed}|${railroad}|${post}|${state.year}`, i, state.year), post, i)));
}

/** A man hired before officers had ages: give him one, and traits if he had none, from his name. Mutates him. */
export function fillIn(e: Executive, state: Pick<RailGameState, 'year' | 'scenarioId'>): void {
  if (e.self || e.age !== undefined) return;
  const key = `${e.name}|${e.post}|${e.hired}`;
  const b = drawBackground((salt) => hash(`${key}|bg-${salt}`));
  e.age = b.age;
  e.years = b.years;
  if (!e.traits?.length) {
    const traits = drawTraits(e.post, e.hired, state.scenarioId, (salt) => hash(`${key}|trait-${salt}`), b);
    if (traits.length) e.traits = traits;
  }
}

/** His age now. */
export const ageNow = (e: Executive, year: number) => (e.age ?? 45) + Math.max(0, year - e.hired);
/** His years in the business now. */
export const yearsNow = (e: Executive, year: number) => (e.years ?? 15) + Math.max(0, year - e.hired);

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
  if (e && !e.self && lever === 'business') return e;
  return e && !e.self && !(c.overrides ?? []).includes(lever) ? e : null;
}

/** Levers you cannot take from the officer who holds them. */
export const OVERRULE_BARRED: Lever[] = ['business'];

const skillOf = (c: CompanyState, post: Post) => executive(c, post)?.skill ?? 0;

const clampLevel = (x: number) => Math.round(Math.max(-LEVEL_RANGE, Math.min(LEVEL_RANGE, x)) * 100) / 100;

/** Wages against the going rate where a superintendent sets them, or undefined where you do. */
export function wageLevel(c: CompanyState): number {
  return c.wageLevel ?? (c.wages === 'cut' ? -LEVEL_RANGE : 0);
}

/** Upkeep spending against what holds the road as it is, where a chief engineer sets it. */
export function upkeepLevel(c: CompanyState): number | undefined {
  return c.controller === PLAYER || leverHolder(c, 'maintenance') ? c.upkeepLevel : undefined;
}

/** Safety spending against the usual, where a chief engineer sets it. */
export function safetyLevel(c: CompanyState): number | undefined {
  return leverHolder(c, 'safety') ? c.safetyLevel ?? 0 : undefined;
}

/** Running costs from the wage bill: your own cut of a fifth saves about 12%; an officer's level moves the wage share of the costs. */
export function wageCostFactor(c: CompanyState): number {
  return 1 + WAGE_SHARE * wageLevel(c);
}

/** The men's temper when nothing has been done to them. */
export const MORALE_START = 0.6;
/** Below this the men are restless, and may strike. */
export const UNREST = 0.45;

/** How hard the men are pressed, 0 to 1: the chance of a strike scales with it. A wage cut presses at once; bad conditions through their temper. */
export function wagePressure(c: CompanyState): number {
  // The worst-paid trade feels a cut first, whether it is the whole scale or only theirs.
  const level = Math.min(wageLevel(c), groupPay(c, aggrieved(c)));
  const cut = level < -0.02 ? Math.min(1, -level / LEVEL_RANGE) : 0;
  const unrest = Math.max(0, (UNREST - (c.morale ?? MORALE_START)) / UNREST);
  return Math.min(1, Math.max(cut, unrest));
}

/** Where the men's temper is heading, from wages, conditions and the superintendent. */
export function moraleTarget(c: CompanyState, year?: number, scenarioId?: string): number {
  const sup = executive(c, 'superintendent');
  const temper = sup && !sup.self ? (sup.temper === 'hard-driver' ? -0.05 : sup.temper === 'lavish' ? 0.05 : 0) : 0;
  // Worn-out engines, link-and-pin couplers and a road falling to pieces maim men, and they know who to blame.
  const plant = year !== undefined && c.tech ? plantMorale(c.tech, year, c.condition) : 0;
  // Hours, discipline, benefits, the brotherhoods and the differentials between the trades.
  const labor = year !== undefined ? laborMorale(c, { year, scenarioId: scenarioId ?? '' }) : 0;
  return Math.max(0, Math.min(1, MORALE_START + wageLevel(c) * 1.5 + (c.conditions ?? 0) * 0.12 + temper + plant + labor + roadFx(c.execs, 'morale')));
}

/** Running costs from working conditions and how willingly the men work. */
export function workforceCost(c: CompanyState): number {
  return (CONDITIONS_COST[c.conditions ?? 0] ?? 1) * (1 + (MORALE_START - (c.morale ?? MORALE_START)) * 0.1) * laborCostFactor(c);
}

/** A month in the men's temper: it sinks fast and rises slowly. Sabotage when they are bitter, and too few hands when they are worse. Mutates the state. */
export function workforceMonth(state: RailGameState, names: Record<string, string>, news: RailNews[]): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) {
      delete c.morale;
      continue;
    }
    const m = c.morale ?? MORALE_START;
    const target = moraleTarget(c, state.year, state.scenarioId);
    c.morale = Math.round((m + (target - m) * (target < m ? 0.35 : 0.08)) * 1000) / 1000;
    if (c.morale < 0.2 && hash(`${state.seed}|${id}|${state.year}|${state.month}|sabotage`) < 0.04) {
      const cost = Math.round((10_000 + hash(`${state.seed}|${id}|${state.year}|${state.month}|sabotage-cost`) * 30_000) / 1000) * 1000;
      c.treasury -= cost;
      c.condition = Math.max(0.2, c.condition - 0.02);
      news.push({ kind: 'event', railroad: id, text: `Someone has pulled spikes and fouled switches on your ${names[id] ?? id}. The men say nothing. Repairs cost ${coin(cost)}.` });
    }
  }
}

/** Short of hands: men will not hire on to a road with that name. */
export function handsFactor(c: CompanyState): number {
  return (c.morale ?? MORALE_START) < 0.15 ? 0.95 : 1;
}

/** What drumming up business costs the road a month. */
export function businessCost(c: CompanyState): number {
  const level = businessLevel(c);
  const gross = c.results.at(-1)?.gross ?? 0;
  return level > 0 ? BUSINESS_BASE[level]! + gross * 0.01 * level : 0;
}

/** How hard the road is drumming up business, 0 to 3: the president's own way if one is hired, otherwise yours. */
export function businessLevel(c: CompanyState): number {
  const e = executive(c, 'president');
  if (e && !e.self) return presidentTrait(e).business;
  return c.business ?? 0;
}

/** What is spent on the track, against ordinary upkeep. */
export function upkeepFactor(c: CompanyState): number {
  const level = upkeepLevel(c);
  return level !== undefined ? 1 + level : UPKEEP_FOR[c.maintenance];
}

/** A month's wear or repair. An engineer's budget moves the road from where it stands; your own policy works as before. */
export function stepCondition(c: CompanyState): number {
  const level = upkeepLevel(c);
  if (level === undefined) return nextCondition(c.condition, c.maintenance);
  // Above what holds the road it improves, faster the more is spent; below, it wears, and badly at half.
  return Math.max(0.2, Math.min(1, c.condition + level * (level > 0 ? 0.04 : 0.05)));
}

/** What the president asks for carrying freight, against the standard tariff of the year. */
function presidentRate(state: RailGameState, id: string, c: CompanyState, pres: Executive, base: number, delay: number): number {
  let r = base;
  if (state.pools.some((p) => p.members.includes(id))) return 1;
  // Full trains will bear more; a slack year wants a cut to keep the cars moving.
  if (delay > 0.05) r += 0.05;
  if (state.economy < 0.95 && pres.temper !== 'gouger') r -= 0.05;
  if (state.economy > 1.05 && pres.temper !== 'rate-cutter') r += 0.05;
  // An able man reads the road's own books: losing money on thin rates, he puts them up.
  const recent = c.results.slice(-3);
  if (pres.skill >= 0.6 && recent.length === 3 && recent.every((m) => m.net < 0) && r < 1) r += 0.05;
  return Math.round(r * 100) / 100;
}

/** Running costs against the usual, from the superintendent, rolling stock and the men. */
export function runningCostFactor(c: CompanyState): number {
  return (1 - skillOf(c, 'superintendent') * 0.05) * STOCK[c.stock ?? 'normal'].cost * (c.controller === PLAYER ? workforceCost(c) * roadFx(c.execs, 'running') * (vacant(c, 'superintendent') ? VACANCY.running : 1) : 1);
}

/** The busy months, when the crops move and cars are short everywhere. */
const PEAK = [9, 10, 11];

/** Revenue against the usual, from the president, rolling stock, business and the men. An able superintendent has cars where the traffic is; a poor one misses it, and more so in the busy months. */
export function serviceFactor(c: CompanyState, month = 1): number {
  const sup = skillOf(c, 'superintendent');
  const placed = (sup - 0.45) * 0.06 * (PEAK.includes(month) ? 1.6 : 1);
  const business = 1 + businessLevel(c) * 0.012 * (0.5 + skillOf(c, 'president'));
  return (1 + skillOf(c, 'president') * 0.03) * (STOCK[c.stock ?? 'normal'].revenue + (c.controller === PLAYER ? placed : 0)) * business * (c.controller === PLAYER ? handsFactor(c) * roadFx(c.execs, 'revenue') * (vacant(c, 'president') ? VACANCY.revenue : 1) : 1);
}

/** Track upkeep against the usual, from safety. */
export function safetyUpkeep(c: CompanyState): number {
  const level = safetyLevel(c);
  return level !== undefined ? 1 + 0.5 * level : SAFETY[c.safety ?? 'standard'].upkeep;
}

export function wreckFactor(c: CompanyState): number {
  const level = safetyLevel(c);
  return (level !== undefined ? 1 - 2.5 * level : SAFETY[c.safety ?? 'standard'].wreck) * roadFx(c.execs, 'wreck') * (vacant(c, 'engineer') ? VACANCY.wreck : 1);
}

/** New track costs this much less with a good chief engineer. */
export function constructionFactor(c: CompanyState): number {
  return (1 - skillOf(c, 'engineer') * 0.08) * roadFx(c.execs, 'build') * (vacant(c, 'engineer') ? VACANCY.build : 1);
}

/** Off the bond rate, with a good treasurer. */
export function treasurerDiscount(c: CompanyState): number {
  const e = executive(c, 'treasurer');
  // A good man shaves the rate; a poor or green one pays well over the odds.
  return e ? (e.skill - 0.5) * (e.temper === 'sharp' ? 0.05 : 0.04) + (e.self ? 0 : fx(e, 'bond')) : vacant(c, 'treasurer') ? -VACANCY.bond : 0;
}

/** Counsel does more with a lobbyist's friends on the bench and in the capitals. */
export const LOBBYIST_HELP = 1.25;

/** How much one road's counsel is worth, 0 to about 0.7. */
export function counselWorth(state: RailGameState, c: CompanyState): number {
  const e = executive(c, 'counsel');
  const budget = 1 + (c.legal ?? 0) * 0.3;
  return e ? Math.min(0.85, (e.skill * (e.temper === 'fixer' ? 0.6 : 0.45) + (e.self ? 0 : fx(e, 'legal'))) * (state.lobbyHire ? LOBBYIST_HELP : 1) * budget) : 0;
}

/** What the legal budget costs a month: retainers by the size of the road. */
export function legalCost(c: CompanyState, miles: number): number {
  const level = c.legal ?? 0;
  if (level < 0) return 0;
  return Math.round((1_000 + miles * 6) * (level > 0 ? 2.5 : 1));
}

/** How the legal budget moves the odds against you: a lean budget loses more and pays more. */
export function legalRisk(c: CompanyState): number {
  return ((c.legal ?? 0) < 0 ? 1.5 : (c.legal ?? 0) > 0 ? 0.8 : 1) * (vacant(c, 'counsel') ? VACANCY.legal : 1);
}

/** Fines and settlements against you are cut by your best counsel. */
export function counselFactor(state: RailGameState): number {
  let best = 0;
  for (const c of Object.values(state.companies)) {
    if (c.controller !== PLAYER) continue;
    best = Math.max(best, counselWorth(state, c));
  }
  // Your construction company's counsel takes your part in every suit too.
  const shellCounsel = state.shell?.officers?.counsel;
  if (shellCounsel) best = Math.max(best, 0.5 * shellCounsel.skill);
  return 1 - best;
}

/** You have set a lever yourself: if someone holds it, they take it badly. Mutates the company. Returns their name if they resign. */
export function overrule(c: CompanyState, lever: Lever): string | null {
  const e = executive(c, postFor(lever));
  if (!e || e.self || lever === 'business') return null;
  const overrides = c.overrides ?? [];
  if (overrides.includes(lever)) return null;
  c.overrides = [...overrides, lever];
  e.patience -= 1;
  if (e.patience > 0) return null;
  delete c.execs![e.post];
  c.overrides = c.overrides.filter((l) => !POST_LEVERS[e.post].includes(l));
  return e.name;
}

/** How many months the treasury would carry the road's running costs and interest at the last quarter's rate. */
export function cashMonths(c: CompanyState): number {
  const t = trailing(c.results, 3);
  const months = Math.max(1, Math.min(3, c.results.length));
  const outgo = (t.expenses + t.interest) / months;
  return c.treasury / Math.max(5_000, outgo);
}

/** How much the track and engines lost last month, from 0 (held) up. */
export function wearRate(c: CompanyState): number {
  return c.conditionWas === undefined ? 0 : Math.max(0, c.conditionWas - c.condition);
}

/** Executives run their levers, collect their pay, and leave a line you no longer control. Mutates the state. */
export function executivesMonth(state: RailGameState, names: Record<string, string>, news: RailNews[], delays: Record<string, number> = {}): void {
  for (const [id, c] of Object.entries(state.companies)) {
    if (!c.execs || Object.keys(c.execs).length === 0) continue;
    if (c.controller !== PLAYER) {
      c.execs = {};
      c.overrides = [];
      continue;
    }
    for (const e of Object.values(c.execs)) {
      fillIn(e, state);
      c.treasury -= e.salary / 12;
      if (e.self) state.cash += e.salary / 12;
      else if (state.month === 1) {
        e.patience = Math.min(patienceOf(e), e.patience + 1);
        // An ambitious man grows into the job; a drinker grows out of it.
        const g = fx(e, 'growth');
        if (g && state.year > e.hired) e.skill = Math.round(Math.max(0.2, Math.min(0.95, e.skill + g)) * 100) / 100;
      }
    }
    const run = (lever: Lever) => !!leverHolder(c, lever);
    const pres = c.execs.president;
    if (pres && !pres.self) {
      const spent = businessCost(c);
      if (spent > 0) c.treasury -= spent;
    }
    if (pres) {
      const t = TEMPERS.president[pres.temper as keyof typeof TEMPERS.president];
      if (run('rates')) c.rateIndex = Math.min(rateCap(state, id), presidentRate(state, id, c, pres, t.rates, delays[id] ?? 0) * standardRate(state, id) * revisedLift(state, id));
      // No one pays a dividend out of borrowed money for long.
      if (run('payout')) {
        c.payout = c.treasury < 0 ? 0 : t.payout;
        // He declares a rate on par that the half-year's earnings will bear, in whole per cents.
        const eps = (trailing(c.results, 12).net / c.shares) * t.payout;
        let rate = c.treasury < 0 ? 0 : Math.max(0, Math.min(0.12, Math.floor((eps / PAR) * 100) / 100));
        // And he will not empty the till for it: thin cash halves it, a bare till passes it,
        // and the half-year's payment never takes more than half the cash in hand.
        const months = cashMonths(c);
        if (months < 1) rate = 0;
        else if (months < 3) rate = Math.floor(rate * 50) / 100;
        const fits = c.treasury > 0 && c.shares > 0 ? Math.floor(((c.treasury * 0.5) / c.shares / (PAR / 2)) * 100) / 100 : 0;
        c.parRate = Math.max(0, Math.min(rate, fits));
      }
    }
    const sup = c.execs.superintendent;
    if (sup) {
      const t = TEMPERS.superintendent[sup.temper as keyof typeof TEMPERS.superintendent];
      if (run('wages')) {
        // His temper sets the mark; hard times push it down and good times up. A poor hand at the job overdoes it.
        let level = WAGE_TEMPER[sup.temper] ?? 0;
        if (state.economy < 0.95) level -= 0.05;
        if (state.economy > 1.05) level += 0.05;
        if (sup.temper === 'hard-driver' && sup.skill < 0.5) level -= 0.05;
        const before = c.wages === 'cut' ? -LEVEL_RANGE : c.wageLevel ?? 0;
        if ((c.strike ?? 0) > 0 && sup.temper !== 'hard-driver') {
          level = Math.max(0, level);
          if (before < 0) {
            c.strike = 0;
            news.push({ kind: 'event', text: `${sup.name} restores the old wages on the ${names[id] ?? id} and the men go back to work.` });
          }
        }
        // He watches the men: near the point of striking, any but a dull hard-driver pays more to keep them.
        const morale = c.morale ?? MORALE_START;
        const restless = morale < UNREST + 0.1;
        if (restless && !(sup.temper === 'hard-driver' && sup.skill < 0.6)) level = Math.max(level + 0.05, morale < UNREST ? 0.05 : 0);
        // And short of cash, he trims the pay of contented men.
        else if (!restless && cashMonths(c) < 2) level -= 0.05;
        c.wages = 'standard';
        c.wageLevel = Math.round(clampLevel(level) * 20) / 20;
      }
      if (run('conditions')) {
        let cond = sup.temper === 'hard-driver' ? (sup.skill < 0.5 ? -2 : -1) : sup.temper === 'lavish' ? 1 : 0;
        // A capable man eases off when the men are near breaking.
        const morale = c.morale ?? MORALE_START;
        if (morale < UNREST + 0.1 && sup.skill >= 0.5) cond = Math.min(2, cond + 1);
        if (morale < UNREST && sup.skill >= 0.7) cond = Math.max(cond, 0);
        c.conditions = cond;
      }
      if (run('stock')) c.stock = t.stock;
      if (run('equipment')) c.equipment = plantBudget(state, c, sup, EQUIPMENT_PARTS);
    }
    const eng = c.execs.engineer;
    if (eng) {
      const t = TEMPERS.engineer[eng.temper as keyof typeof TEMPERS.engineer];
      if (run('maintenance')) {
        c.maintenance = (c.treasury < 0 && t.maintenance === 'improve' ? 'normal' : t.maintenance) as Maintenance;
        let level = BUDGET_TEMPER[eng.temper] ?? 0;
        // He spends by what is in the till: a bare one cuts deep, a thin one a little, a full one lets him catch up.
        const months = cashMonths(c);
        if (months < 0) level -= 0.3;
        else if (months < 1) level -= 0.2;
        else if (months < 3) level -= 0.1;
        else if (months > 9 && c.condition < 0.9) level += 0.1;
        // A road falling to pieces, or wearing out fast, gets more, unless he is a skimper by nature; a road in good order, less.
        if (eng.temper !== 'skimper') {
          if (c.condition < 0.5) level += 0.2;
          else if (c.condition < 0.7) level += 0.1;
          if (wearRate(c) > 0.01 && months >= 1) level += 0.1;
        }
        if (c.condition >= 0.95) level = Math.min(level, 0);
        if (c.condition >= 0.98) level = Math.min(level, -0.1);
        c.upkeepLevel = Math.round(Math.max(-0.5, Math.min(0.5, level)) * 10) / 10;
      }
      if (run('safety')) {
        c.safety = t.safety;
        c.safetyLevel = clampLevel((BUDGET_TEMPER[eng.temper] ?? 0) - (cashMonths(c) < 1 && eng.temper !== 'perfectionist' ? 0.05 : 0));
      }
      if (run('facilities')) c.facilities = plantBudget(state, c, eng, FACILITIES_PARTS);
      if (run('works')) c.worksBudget = officerWorksBudget(c, eng);
    }
  }
  for (const c of Object.values(state.companies)) if (c.controller === PLAYER) c.conditionWas = c.condition;
  const kinds = new Set(postsHeld(state).map((h) => h.post));
  for (const post of kinds) (state.experience ??= {})[post] = (state.experience?.[post] ?? 0) + 1;
  refreshSelf(state);
}
