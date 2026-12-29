import { Rng } from '../rng';
import type { RailGameState, RailNews } from './railGame';
import type { PolMoney, Politician } from './politicians';
import { pressTerms } from './agents';
import { hasBlocs, houseHere, minds } from './blocs';
import { rivalsIn } from './bosses';
import { PLAYER } from './control';
import { difficultyOf } from './difficulty';
import { offence } from './legal';
import { hasGain, playerStates } from './lobbying';
import { coin } from './money';
import { opinionIn } from './opinion';
import { politiciansIn, recordOf } from './politicians';
import { CONGRESS, LEGISLATURES } from './politics';
import { priced } from './prices';
import { reformBill, wantOf } from './stateBills';
import { noteDeed } from './politicalMemory';
import { worldOf } from './railGame';
import { OUTCRY_HEAT, outcryAtYou } from './outcry';
import { inNation, isWorldMap } from './era';
import { capitalOf, leagueIn } from './politicsAbroad';

// What it costs to lean on a house (roadmap step 7.4). Money spent on its
// members makes the next favor cost more and carries less far, and it is
// noticed. Notoriety, bought votes that came out, high rates and wrecks do
// the rest: the anger in a state builds, and past a point it takes a shape,
// a reform drive, an investigating committee or a story in the papers. A
// rival can pay to stir it. It cools if you leave the place alone, and
// faster with good works or a friendly paper. Nothing here touches a house
// you have never troubled, or rolls the game's own dice.

export interface Backlash {
  /** How angry the state is with you, 0 to 1. */
  heat: number;
  /** What you have spent on the house lately, in shares of what it costs to buy. */
  spent: number;
  /** Months left of a reform drive. */
  drive?: number;
  /** Months until an investigating committee reports. */
  probe?: number;
  /** Months of quiet after the last trouble. */
  rest?: number;
  /** The rival who last paid to stir it, and the month. */
  by?: string;
  stirred?: number;
  /** The months you last gave to the state, and last had your side put in its papers. */
  works?: number;
  papers?: number;
}

/** Share of what you have spent that the house still remembers a month later. */
export const SPEND_KEEP = 0.9;
/** What prices rise by once you have spent what the whole house costs, and the most they rise by. */
export const COST_RISE = 0.8;
export const COST_RISE_MAX = 2;
/** What feeds it: the price of the whole house spent there of late, the most money can do, and a name as black as it gets. */
export const MONEY_HEAT = 0.45;
export const MONEY_HEAT_MAX = 0.6;
export const NAME_HEAT = 0.45;
/** How fast anger moves toward its mark, a month. */
export const HEAT_PACE = 0.07;
/** Anger at which trouble can start, and the odds a month for each point above it. */
export const RESTLESS = 0.35;
export const TROUBLE = 0.25;
export const DRIVE_MONTHS = 12;
export const PROBE_MONTHS = 4;
export const REST_MONTHS = 10;
/** How far anger pulls down the mark a house's mood settles to. */
export const HEAT_ON_MOOD = 0.3;
/** How far anger takes the nerve of a man deciding whether to be bought. */
export const HEAT_ON_NERVE = 0.3;
/** What a reform drive does each month to the house's mood, and to the bill before it. */
export const DRIVE_MOOD = 0.012;
export const DRIVE_PUSH = 0.015;
/** Odds a man you pay is sent home at an election while a drive is on. */
export const DRIVE_RETIRE = 0.6;
/** How much readier old payments are to come out while a committee sits. */
export const PROBE_LEAK = 3;
/** Odds a month that a rival pays to stir up a state, what it costs him against the house's price, and what it adds. */
export const STIR_ODDS = 1 / 40;
export const STIR_SHARE = 0.15;
export const STIR_HEAT = 0.12;

const monthNo = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** What there is against you in a state, if anything. */
export const backlashOf = (state: Pick<RailGameState, 'backlash'>, body: string): Backlash | undefined => state.backlash?.[body];
/** How angry a state is with you, 0 to 1. */
export const heatIn = (state: Pick<RailGameState, 'backlash'>, body: string): number => state.backlash?.[body]?.heat ?? 0;
/** A reform drive is on there. */
export const driveOn = (state: Pick<RailGameState, 'backlash'>, body: string): boolean => (state.backlash?.[body]?.drive ?? 0) > 0;
/** An investigating committee is sitting there. */
export const probeOn = (state: Pick<RailGameState, 'backlash'>, body: string): boolean => (state.backlash?.[body]?.probe ?? 0) > 0;

/** What prices in a house are multiplied by, for what you have spent there lately. Your lobbyist's money is divided by it. */
export function markup(state: Pick<RailGameState, 'backlash'>, body: string): number {
  return 1 + Math.min(COST_RISE_MAX, (state.backlash?.[body]?.spent ?? 0) * COST_RISE);
}

const entry = (state: RailGameState, body: string): Backlash => ((state.backlash ??= {})[body] ??= { heat: 0, spent: 0 });

/** Money has gone to a house or its members. Mutates the state. */
export function noteSpend(state: RailGameState, body: string, dollars: number, weight = 1): void {
  if (dollars <= 0 || !minds(state, body)) return;
  entry(state, body).spent += (dollars / Math.max(1, priced(state, LEGISLATURES[body]!.price))) * weight;
}

/** Something has happened that angers a state, at once. Mutates the state. */
export function anger(state: RailGameState, body: string, by: number): void {
  if (by <= 0 || !minds(state, body)) return;
  const e = entry(state, body);
  e.heat = clamp(e.heat + by);
}

/** The whole country thinks a little better of you. Mutates the state. */
export function coolAll(state: RailGameState, by: number): void {
  for (const e of Object.values(state.backlash ?? {})) e.heat = clamp(e.heat - by);
}

export interface HeatWhy { name: number; money: number; public: number; papers: number; hold: number }

/** Where anger is heading in a state if nothing new happens, and why. */
export function heatTarget(state: RailGameState, body: string): { target: number; why: HeatWhy } {
  const why: HeatWhy = {
    name: (state.notoriety / 100) * NAME_HEAT,
    money: Math.min(MONEY_HEAT_MAX, (state.backlash?.[body]?.spent ?? 0) * MONEY_HEAT),
    public: Math.max(0, -opinionIn(state, body)) * 0.6,
    papers: hasGain(state, body, 'press') ? -0.1 : 0,
    hold: outcryAtYou(state, body) * OUTCRY_HEAT,
  };
  return { target: clamp(why.name + why.money + why.public + why.papers + why.hold), why };
}

export function heatWord(heat: number): string {
  if (heat >= 0.75) return 'up in arms';
  if (heat >= 0.55) return 'in a temper';
  if (heat >= RESTLESS) return 'restless';
  if (heat >= 0.15) return 'stirring';
  return 'quiet';
}

const baronName = (state: RailGameState, id: string) => worldOf(state).scenario.barons.find((b) => b.id === id)?.name ?? 'A rival';
const where = (state: RailGameState, body: string) => (body === CONGRESS ? capitalOf(state.scenarioId) : body);
/** "the Ohio papers", or those of the capital. */
const papersOf = (state: RailGameState, body: string) => (body === CONGRESS && where(state, body).startsWith('the ') ? 'capital\'s' : where(state, body));

type Secret = { p: Politician; m: PolMoney };

/** Money of yours in the pockets of a house's men that nobody has found yet. */
function secretsIn(state: RailGameState, body: string): Secret[] {
  return politiciansIn(state, body).flatMap((p) => (recordOf(state, p).money ?? [])
    .filter((m) => m.by === PLAYER && m.amount > 0 && !m.out && !m.refused && monthNo(state) - m.at <= 36).map((m) => ({ p, m })));
}

/** A payment is found out. Mutates the state. */
function expose(state: RailGameState, body: string, s: Secret, rng: Rng, news: RailNews[], severity: number): void {
  s.m.out = true;
  noteDeed(state, s.p.key, 'exposed');
  const l = state.legislatures[body];
  if (l) l.mood = Math.max(-1, l.mood - 0.08);
  offence(state, rng, news, { states: body === CONGRESS ? [] : [body], body, severity, cause: body === CONGRESS ? `bribing ${CONGRESS}` : 'corrupting the legislature' });
}

const famous = (state: RailGameState, by: number) => { state.notoriety = Math.max(0, Math.min(100, state.notoriety + by)); };

/** Trouble breaks out in a state that has had enough of you. Mutates the state. */
function trouble(state: RailGameState, body: string, e: Backlash, rng: Rng, news: RailNews[]): void {
  const secret = secretsIn(state, body);
  const kinds = [
    // Nobody canvasses for a reform where nobody votes.
    ['drive', body === CONGRESS || !hasBlocs(state, body) ? 0 : 1],
    ['probe', secret.length || e.spent > 0.2 ? 1 : 0.3],
    ['story', e.spent > 0.2 ? 0.8 : 0],
  ] as const;
  let r = rng.next() * kinds.reduce((a, [, w]) => a + w, 0);
  const kind = kinds.find(([, w]) => (r -= w) <= 0)?.[0] ?? 'probe';
  e.rest = REST_MONTHS;
  if (kind === 'drive') {
    e.drive = DRIVE_MONTHS;
    news.push({ kind: 'politics', text: `A reform drive is on in ${body}. There are meetings in the ${inNation(state.scenarioId, isWorldMap(state.scenarioId) ? 'squares' : 'courthouses', 'town halls', 'beer halls', 'theaters')} and pledges against railroad money, and your name is in every speech.` });
    reformBill(state, body, rng, news);
  } else if (kind === 'probe') {
    e.probe = PROBE_MONTHS;
    news.push({
      pop: 'inquiry', kind: 'scandal',
      reasons: [...(e.spent > 0.2 ? [`${coin(Math.round((e.spent * priced(state, LEGISLATURES[body]!.price)) / 1000) * 1000)} spent on the house of late`] : []), ...(secret.length ? ['Members who live beyond their pay'] : []), ...(state.notoriety >= 30 ? ['Your name in the papers'] : []), ...(opinionIn(state, body) < -0.15 ? ['Your rates and your wrecks'] : []), 'The temper of the voters'],
      text: `${houseHere(state, body).replace(/^./, (c) => c.toUpperCase())} names a ${hasBlocs(state, body) ? 'committee' : 'commission'} to look into your influence there. It reports in ${PROBE_MONTHS} months, and until then nobody's secrets are safe.`,
    });
  } else {
    famous(state, 5);
    if (state.opinion?.[body] !== undefined) state.opinion[body] = Math.max(-1, state.opinion[body]! - 0.1);
    if (state.lobbyInfluence?.[body]) state.lobbyInfluence[body]! *= 0.7;
    news.push({ pop: 'exposed', kind: 'scandal', text: `The ${papersOf(state, body)} papers print a table of what you have spent on the members, dinner by dinner. Some of your friends there stop answering letters.` });
  }
}

/** The committee reports. Mutates the state. */
function report(state: RailGameState, body: string, e: Backlash, rng: Rng, news: RailNews[]): void {
  delete e.probe;
  const secret = secretsIn(state, body);
  const s = secret[Math.floor(rng.next() * secret.length)];
  if (s) {
    famous(state, 8);
    news.push({ pop: 'bribery', kind: 'scandal', text: `The committee in ${where(state, body)} reports. It has found ${coin(s.m.amount)} of yours in ${s.p.name}'s accounts, and prints the whole of it.` });
    expose(state, body, s, rng, news, 0.35);
  } else if (e.spent > 0.4) {
    famous(state, 3);
    news.push({ kind: 'scandal', text: `The committee in ${where(state, body)} reports. It finds a great many hotel bills paid on your account and nobody who will say what for.` });
  } else {
    famous(state, -2);
    e.heat = clamp(e.heat - 0.2);
    news.push({ kind: 'politics', text: `The committee in ${where(state, body)} reports. It has found nothing against you, and says so in one page.` });
  }
}

/** A rival who runs track there pays to keep the anger up. Mutates the state. */
function stir(state: RailGameState, body: string, e: Backlash, news: RailNews[]): void {
  const cost = priced(state, Math.round((LEGISLATURES[body]!.price * STIR_SHARE) / 500) * 500);
  const cash = (id: string) => state.baronCash[id] ?? 0;
  const baron = rivalsIn(state, body).filter((id) => id !== state.playingAs && cash(id) > cost * 20).sort((a, b) => cash(b) - cash(a))[0];
  if (!baron) return;
  state.baronCash[baron]! -= cost;
  e.heat = clamp(e.heat + STIR_HEAT);
  e.by = baron;
  e.stirred = monthNo(state);
  news.push({ kind: 'politics', text: `${leagueIn(state.scenarioId, state.year)} opens its rooms in ${where(state, body)} and talks of nobody but you. The word is that ${baronName(state, baron)} pays the rent.` });
}

/** Anger builds or cools in every state you have troubled, and what is under way there runs on. Rolls its own dice. Mutates the state. */
export function backlashMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasBlocs(state) || !state.legislatures) return;
  const mine = playerStates(state);
  const now = monthNo(state);
  const rng = new Rng(((state.seed ?? 0) ^ Math.imul(now, 3266489917)) >>> 0);
  for (const body of Object.keys(LEGISLATURES)) {
    const had = backlashOf(state, body);
    if (!had && !mine.has(body)) continue;
    const { target } = heatTarget(state, body);
    if (!had && target <= 0) continue;
    const e = entry(state, body);
    // A name alone angers nobody where you have no road and spend no money.
    const mark = mine.has(body) || e.spent > 0.02 ? target : 0;
    e.heat = clamp(e.heat + (mark - e.heat) * HEAT_PACE);
    e.spent *= SPEND_KEEP;
    if (e.spent < 0.002) e.spent = 0;
    if (e.rest) e.rest = e.rest > 1 ? e.rest - 1 : undefined;
    if (e.rest === undefined) delete e.rest;
    if (e.drive) {
      const l = state.legislatures[body];
      if (l) l.mood = Math.max(-1, l.mood - DRIVE_MOOD);
      const b = state.stateBills?.open.find((x) => x.body === body && !x.merger && x.id !== 'purchase' && x.id !== 'canal');
      if (b) b.support = Math.max(-1, Math.min(1, b.support - DRIVE_PUSH * wantOf(b)));
      e.drive -= 1;
      if (e.drive <= 0 || e.heat < 0.2) {
        delete e.drive;
        news.push({ kind: 'politics', text: `The reform drive in ${body} is over. The halls are let to a circus.` });
      }
    }
    if (e.probe) {
      e.probe -= 1;
      if (e.probe <= 0) report(state, body, e, rng, news);
    }
    if (e.heat >= 0.15 && now - (e.stirred ?? -99) >= 12 && rng.chance(STIR_ODDS * (driveOn(state, body) ? 2 : 1))) stir(state, body, e, news);
    if (!e.rest && !e.drive && !e.probe && rng.chance(Math.max(0, e.heat - RESTLESS) * TROUBLE * difficultyOf(state).legal)) trouble(state, body, e, rng, news);
    if (e.heat < 0.005 && !e.spent && !e.drive && !e.probe && !e.rest && now - Math.max(e.works ?? 0, e.papers ?? 0, e.stirred ?? 0) >= 12) delete state.backlash![body];
  }
  if (state.backlash && !Object.keys(state.backlash).length) delete state.backlash;
}

// The cures, beyond leaving the place alone.

export type Calm = 'works' | 'papers';
export const CALMS: Record<Calm, { label: string; share: number; cool: number; every: number }> = {
  works: { label: 'Good Works', share: 0.2, cool: 0.2, every: 12 },
  papers: { label: 'Papers', share: 0.08, cool: 0.08, every: 3 },
};
/** What a gift to the state adds to the public's feeling where your roads run. */
export const WORKS_OPINION = 0.08;
/** Odds the papers' stories are traced to you, before your man's own. */
export const PAPERS_TRACED = 0.12;
const LAST = { works: 'works', papers: 'papers' } as const;

export function calmCost(state: RailGameState, body: string, move: Calm): number {
  const terms = move === 'papers' ? pressTerms(state)?.cost ?? 1 : 1;
  return priced(state, Math.max(500, Math.round(((LEGISLATURES[body]?.price ?? 50_000) * CALMS[move].share * terms) / 500) * 500));
}

export function calmProblem(state: RailGameState, body: string, move: Calm): string | null {
  if (!minds(state, body) || !CALMS[move]) return 'Not here.';
  if (state.finished) return 'The game is over.';
  if (move === 'works' && body === CONGRESS) return 'Choose a state.';
  if (move === 'papers' && !pressTerms(state)) return 'Hire a newspaper man first.';
  const e = backlashOf(state, body);
  if (!e || e.heat < 0.02) return 'Nobody there is angry with you.';
  const last = e[LAST[move]];
  if (last !== undefined && monthNo(state) - last < CALMS[move].every) return move === 'works' ? 'You have given there this year.' : 'They have run your side of it lately.';
  if (state.cash < calmCost(state, body, move)) return 'You do not have the cash.';
  return null;
}

/** Give something to the state, or have its papers put your side. Mutates the state; the caller checks calmProblem. */
export function calm(state: RailGameState, body: string, move: Calm, rng: Rng, news: RailNews[]): void {
  const e = entry(state, body);
  state.cash -= calmCost(state, body, move);
  e[LAST[move]] = monthNo(state);
  if (move === 'papers' && rng.chance(Math.min(0.95, PAPERS_TRACED * (pressTerms(state)?.exposure ?? 1)))) {
    e.heat = clamp(e.heat + 0.08);
    famous(state, 3);
    news.push({ pop: 'exposed', kind: 'scandal', text: `A rival paper in ${where(state, body)} prints the receipts for the kind words about you. They do more harm than the unkind ones.` });
    return;
  }
  e.heat = clamp(e.heat - CALMS[move].cool);
  if (move === 'works' && state.opinion?.[body] !== undefined) state.opinion[body] = Math.min(1, state.opinion[body]! + WORKS_OPINION);
  news.push({ kind: move === 'works' ? 'personal' : 'politics', text: move === 'works'
    ? `You give ${body} a ${inNation(state.scenarioId, isWorldMap(state.scenarioId) ? 'school of engineering' : 'normal school', 'mechanics\' institute', 'trade school', 'middle school')}, with your name over the door in small letters. Men who cursed you in the spring shake your hand at the opening.`
    : `The ${papersOf(state, body)} papers find room for your side of things, with the wages you pay, the towns you built and the widows who hold your bonds.` });
}
