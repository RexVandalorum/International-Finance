import { caughtOdds } from './association';
import { BOARD, controllerName, PLAYER } from './control';
import { calendarNow, historyOn, monthAt } from './datedHistory';
import { hash } from './executives';
import { interestOf } from './interest';
import { roadPair } from './network';
import { THROUGH_SAVES } from './commission';
import { priced } from './prices';
import { competition, competitors, relativeRate } from './rivals';
import { canManage, standardRate, worldOf, type RailGameState, type RailNews } from './railGame';
import { rateCap } from './politics';
import { BRITISH_TREATIES } from './scenarios/britishTreaties';

// Treaties. Two companies with a line each to the same town could cut their
// fares until neither paid, or sign a paper. The papers said what part of the
// traffic each was to have. A company that carried more than its part paid
// over some of the difference, so there was nothing to be won by carrying
// more. When they could not agree what the parts should be they sent for an
// arbitrator, who was often Mr. Gladstone. Some of the papers had a clause
// against a third company, whose traffic nobody was to take, and those were
// kept in a locked drawer.
//
// The pools of the American scenarios hold rates for a whole road. A treaty is
// between its members only, and a company may be in several at once.

export interface Treaty {
  id: string;
  name: string;
  members: string[];
  /** Each member's part of the traffic they compete for. The parts add up to one. */
  parts: Record<string, number>;
  /** When it was signed and when it runs out, on the scenario's calendar. */
  since: number;
  until: number;
  /** The company whose through traffic they have agreed to refuse. */
  shut?: string;
  /** What each has carried since the last award, and how last month was settled. */
  carried: Record<string, number>;
  last: Record<string, { carried: number; paid: number }>;
  /** Companies of yours asked to sign, and when the offer lapses. */
  asked?: Record<string, number>;
  /** The month the arbitrator reports, and the month he last did. */
  award?: number;
  awarded?: number;
  /** Members that have given notice, and when they go. */
  leaving?: Record<string, number>;
  /** The treaty of history it is. */
  dated?: string;
}

export interface TreatyBooks {
  treaties?: Treaty[];
  /** Companies that will sign nothing with one another, as roadPair, until a month. */
  slighted?: Record<string, number>;
  /** What handing traffic between two companies costs over the usual, as the network takes it. */
  pairs?: Record<string, number>;
}

/** The part of the takings over its share that a company pays in. */
export const OVER_PAID = 0.5;
/** The most of a month's gross a settlement gives or takes. */
export const SETTLED_MOST = 0.08;
export const TREATY_YEARS = [5, 10, 14] as const;
/** What it costs, in equivalent miles, to get traffic past a company that has agreed not to take it. */
export const SHUT_MILES = 40;
export const NOTICE_MONTHS = 6;
/** What an arbitrator costs, how long he takes, and how often he will come. */
export const ARBITER_FEE = 10_000;
export const ARBITER_MONTHS = 3;
export const ARBITER_REST = 24;
/** How far he moves the parts toward what each has carried. */
export const AWARD_PULL = 0.7;
/** How long a company remembers a broken treaty. */
export const SLIGHT_MONTHS = 36;
export const BREAK_NOTORIETY = 2;
export const SHUT_NOTORIETY = 4;
/** What another company wants added to its part before it will shut a third one out. */
export const SHUT_EXTRA = 0.03;
/** The odds in a month that a clause against another company gets into the newspapers. */
const LEAK_ODDS = 0.008;
const CUT = 0.82;
const CUT_MONTHS = 8;
/** A member charging less than this of the agreed rates has broken it. */
const BREACH = 0.97;
const ASKED_MONTHS = 3;
/** The least a company is ever content with. */
const LEAST_PART = 0.05;

export const treatiesOf = (state: Pick<RailGameState, 'interest'>): Treaty[] => state.interest?.treaties ?? [];
export const treatiesWith = (state: Pick<RailGameState, 'interest'>, id: string): Treaty[] => treatiesOf(state).filter((t) => t.members.includes(id));
/** Whether a treaty stands between two companies. */
export const allied = (state: Pick<RailGameState, 'interest'>, a: string, b: string): boolean => treatiesOf(state).some((t) => t.members.includes(a) && t.members.includes(b));

const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const roll = (state: RailGameState, key: string) => hash(`${state.seed}|treaty|${key}|${calendarNow(state)}`);
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const aims = (state: RailGameState, id: string) => worldOf(state).scenario.barons.find((b) => b.id === state.companies[id]?.controller)?.aims ?? { aggression: 0.25, pooling: 0.6 };

/** Whether one company still holds a grudge against another. */
export const slighted = (state: RailGameState, a: string, b: string): boolean => (state.interest?.slighted?.[roadPair(a, b)] ?? 0) > calendarNow(state);
export function slight(state: RailGameState, a: string, b: string, months = SLIGHT_MONTHS): void {
  const g = interestOf(state);
  const k = roadPair(a, b);
  g.slighted = { ...g.slighted, [k]: Math.max(g.slighted?.[k] ?? 0, calendarNow(state) + months) };
}

/** A company cuts its rates and holds them down. Mutates the state. */
export function cutRates(state: RailGameState, id: string, to = CUT, months = CUT_MONTHS): void {
  const c = state.companies[id];
  if (!c || c.controller === PLAYER || c.receivership > 0) return;
  c.rateIndex = Math.min(c.rateIndex, standardRate(state, id) * to);
  c.warHold = Math.max(c.warHold ?? 0, months);
}

/** The part of a company's traffic the others in a treaty could take, leaving out any it already shares under an older one. */
export function treatyWeight(state: RailGameState, id: string, members: readonly string[], older: readonly Treaty[] = []): number {
  // Every road between them counts, however little it carries, and whether or not the two ever meet.
  const { network, flows } = worldOf(state);
  let all = 0;
  for (const [k, w] of competition(network, flows).get(id) ?? []) if (members.includes(k) && !older.some((t) => t.members.includes(id) && t.members.includes(k))) all += w;
  return Math.min(1, all);
}

function takings(state: RailGameState, id: string, members: readonly string[], older: readonly Treaty[] = []): number {
  const last = state.companies[id]?.results.at(-1);
  return last ? Math.max(0, last.gross) * treatyWeight(state, id, members, older) : 0;
}

const total = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
function level(parts: Record<string, number>): Record<string, number> {
  const all = total(parts);
  return all > 0 ? Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v / all])) : parts;
}

/** What each company carries now of the traffic they compete for, as parts of the whole. */
export function partsNow(state: RailGameState, members: readonly string[], older: readonly Treaty[] = []): Record<string, number> {
  const took = Object.fromEntries(members.map((m) => [m, takings(state, m, members, older)]));
  return total(took) > 0 ? level(took) : Object.fromEntries(members.map((m) => [m, 1 / members.length]));
}

/** Put the agreed tariff up at the companies that keep to it. */
function holdRates(state: RailGameState, id: string): void {
  const c = state.companies[id]!;
  c.rateIndex = Math.max(c.rateIndex, Math.min(standardRate(state, id), rateCap(state, id)));
  c.warHold = 0;
  c.warMonths = 0;
}

/** Companies the network must treat as shut out, and those the commissioners have told to take each other's traffic. Mutates the state. */
export function redrawPairs(state: RailGameState): void {
  const g = state.interest;
  if (!g) return;
  const pairs: Record<string, number> = {};
  for (const t of treatiesOf(state)) if (t.shut && state.companies[t.shut]) for (const m of t.members) if (m !== t.shut) pairs[roadPair(m, t.shut)] = SHUT_MILES;
  // An order of the Railway Commissioners stands over any treaty.
  for (const k of Object.keys(g.commission?.through ?? {})) pairs[k] = -THROUGH_SAVES;
  if (Object.keys(pairs).length) g.pairs = pairs;
  else delete g.pairs;
}

const drop = (state: RailGameState, t: Treaty) => {
  interestOf(state).treaties = treatiesOf(state).filter((x) => x !== t);
  redrawPairs(state);
};

/** Take a company out. A treaty of one is no treaty. Mutates the state. */
function remove(state: RailGameState, t: Treaty, id: string): void {
  t.members = t.members.filter((m) => m !== id);
  for (const r of [t.parts, t.carried, t.last, t.leaving ?? {}]) delete r[id];
  t.parts = level(t.parts);
  if (t.members.length < 2) drop(state, t);
  else redrawPairs(state);
}

// --- What you may sign ------------------------------------------------------

export interface TreatyOffer {
  /** The part each carries now. */
  yours: number;
  /** The most the other will let you have. */
  most: number;
}

/** What the other company would accept. */
export function treatyOffer(state: RailGameState, id: string, other: string, shut?: string): TreatyOffer {
  const now = partsNow(state, [id, other], treatiesOf(state));
  const a = aims(state, other);
  const tired = (state.companies[other]!.warMonths ?? 0) >= 3 ? 0.95 : 1;
  const theirs = now[other]! * (1 + 0.12 * (1 - a.pooling) + 0.08 * a.aggression) * tired + (shut ? SHUT_EXTRA : 0);
  return { yours: now[id]!, most: Math.max(LEAST_PART, Math.min(1 - LEAST_PART, Math.floor((1 - theirs) * 100) / 100)) };
}

/** Companies this one competes with and might sign with. */
export function treatyPartners(state: RailGameState, id: string): string[] {
  return competitors(state, id).map((k) => k.id).filter((k) => state.companies[k] && state.companies[k]!.controller !== PLAYER && !state.companies[k]!.lease);
}

/** Companies the two of them could agree to shut out. */
export function shutChoices(state: RailGameState, id: string, other: string): string[] {
  const theirs = new Set(competitors(state, other).map((k) => k.id));
  const chair = state.companies[other]?.controller;
  return competitors(state, id).map((k) => k.id).filter((k) => k !== other && theirs.has(k) && !allied(state, other, k) && !allied(state, id, k)
    && state.companies[k]!.controller !== PLAYER && (chair === BOARD || state.companies[k]!.controller !== chair));
}

export function treatyProblem(state: RailGameState, id: string, other: string, share: number, years: number, shut?: string): string | null {
  const o = state.companies[other];
  if (!state.interest || state.finished || !canManage(state, id)) return 'You do not run this company.';
  if (!o || !treatyPartners(state, id).includes(other)) return 'The two do not compete for the same traffic.';
  if (allied(state, id, other)) return 'You have a treaty with it already.';
  const against = treatiesOf(state).find((t) => (t.shut === other && t.members.includes(id)) || (t.shut === id && t.members.includes(other)));
  if (against) return `${against.name.replace(/^t/, 'T')} is against ${against.shut === id ? 'you' : 'it'}.`;
  if (o.receivership > 0 || state.companies[id]!.receivership > 0) return 'A company in Chancery can sign nothing.';
  if (slighted(state, id, other)) return `The ${shortOf(state, other)} will sign nothing with you for the present.`;
  if (!(TREATY_YEARS as readonly number[]).includes(years)) return 'Choose how long it is to run.';
  if (shut && !shutChoices(state, id, other).includes(shut)) return 'They will not agree to shut that company out.';
  if (!(share >= LEAST_PART) || share > treatyOffer(state, id, other, shut).most + 1e-9) return 'They want more than that for themselves.';
  return null;
}

/** Sign with another company. The caller checks treatyProblem. Mutates the state. */
export function signTreaty(state: RailGameState, id: string, other: string, share: number, years: number, shut: string | undefined, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  const t: Treaty = {
    id: `treaty${state.nextId++}`, name: `the treaty between the ${shortOf(state, id)} and the ${shortOf(state, other)}`, members: [id, other],
    parts: { [id]: share, [other]: 1 - share }, since: now, until: now + years * 12, carried: {}, last: {}, ...(shut ? { shut } : {}),
  };
  g.treaties = [...treatiesOf(state), t];
  redrawPairs(state);
  holdRates(state, id);
  holdRates(state, other);
  news.push({ kind: 'pool', railroad: id, text: `Your ${shortOf(state, id)} and the ${shortOf(state, other)} have signed a treaty for ${years} years. Of the traffic they fought over, ${Math.round(share * 100)}% is to be yours.${shut ? ` There is another clause, about the ${shortOf(state, shut)}, that has not been given to the newspapers.` : ''}` });
}

export type TreatyMove = 'join' | 'refuse' | 'notice' | 'break' | 'arbitrate';

export const arbiterFee = (state: RailGameState) => priced(state, ARBITER_FEE);

export function treatyMoveProblem(state: RailGameState, id: string, treaty: string, move: TreatyMove): string | null {
  const t = treatiesOf(state).find((x) => x.id === treaty);
  if (!t || state.finished || !canManage(state, id)) return 'There is no such treaty.';
  if (move === 'join' || move === 'refuse') return t.asked?.[id] === undefined ? 'You have not been asked to sign.' : null;
  if (!t.members.includes(id)) return 'Your company is not in it.';
  if (move === 'notice') return t.leaving?.[id] !== undefined ? 'You have given notice.' : t.until - calendarNow(state) <= NOTICE_MONTHS ? 'It runs out sooner than that.' : null;
  if (move !== 'arbitrate') return null;
  if (t.award !== undefined) return 'The arbitrator is sitting.';
  if (calendarNow(state) - (t.awarded ?? t.since) < ARBITER_REST) return `The parts were settled within the last ${ARBITER_REST / 12} years.`;
  return state.companies[id]!.treasury < arbiterFee(state) ? 'The company does not have the cash.' : null;
}

/** Break faith with the others. They cut their rates and sign nothing more with you. Mutates the state. */
export function breakTreaty(state: RailGameState, t: Treaty, id: string, how: string, news: RailNews[]): void {
  const others = t.members.filter((m) => m !== id);
  const yours = state.companies[id]?.controller === PLAYER;
  remove(state, t, id);
  for (const m of others) {
    slight(state, id, m);
    cutRates(state, m);
  }
  if (yours) state.notoriety = Math.min(100, state.notoriety + BREAK_NOTORIETY);
  news.push({ kind: 'pool', railroad: id, text: `${how} ${t.name.replace(/^t/, 'T')} is broken, and the ${list(others.map((m) => shortOf(state, m)))} cut${others.length > 1 ? '' : 's'} ${others.length > 1 ? 'their' : 'its'} rates.` });
}

/** Answer, leave, break or send to arbitration. The caller checks treatyMoveProblem. Mutates the state. */
export function moveTreaty(state: RailGameState, id: string, treaty: string, move: TreatyMove, news: RailNews[]): void {
  const t = treatiesOf(state).find((x) => x.id === treaty)!;
  const short = shortOf(state, id);
  if (move === 'join' || move === 'refuse') {
    delete t.asked![id];
    if (move === 'refuse') return;
    enter(state, t, id);
    news.push({ kind: 'pool', railroad: id, text: `Your ${short} signs ${t.name}. Its part is ${Math.round(t.parts[id]! * 100)}% of the traffic the members compete for.` });
  } else if (move === 'notice') {
    t.leaving = { ...t.leaving, [id]: calendarNow(state) + NOTICE_MONTHS };
    news.push({ kind: 'pool', railroad: id, text: `Your ${short} gives ${NOTICE_MONTHS} months' notice that it will leave ${t.name}. Nobody can call it a breach.` });
  } else if (move === 'break') {
    breakTreaty(state, t, id, `Your ${short} will not be bound any longer.`, news);
  } else {
    state.companies[id]!.treasury -= arbiterFee(state);
    t.award = calendarNow(state) + ARBITER_MONTHS;
    news.push({ kind: 'pool', railroad: id, text: `Your ${short} asks for an arbitrator to divide the traffic afresh. He will report in ${ARBITER_MONTHS} months, on what each company has carried.` });
  }
}

/** Put a company on a treaty's books with a part as large as what it carries. Mutates the treaty. */
function enter(state: RailGameState, t: Treaty, id: string): void {
  const older = treatiesOf(state).slice(0, treatiesOf(state).indexOf(t));
  t.members.push(id);
  const part = partsNow(state, t.members, older)[id]!;
  for (const m of Object.keys(t.parts)) t.parts[m]! *= 1 - part;
  t.parts[id] = part;
  t.parts = level(t.parts);
  redrawPairs(state);
  holdRates(state, id);
}

// --- The months -------------------------------------------------------------

/** The company an old name has gone into. */
export function nowCalled(state: Pick<RailGameState, 'merged'>, id: string): string {
  let at = id;
  while (state.merged?.[at]) at = state.merged[at]!;
  return at;
}

/** Treaties of history are signed on their dates by whoever is still there to sign. Mutates the state. */
function datedTreaties(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  for (const d of BRITISH_TREATIES) {
    const k = `treaty-${d.key}`;
    if (g.done.includes(k) || monthAt(...d.at) > now) continue;
    g.done.push(k);
    // A game that was past the day before it knew of it does without.
    if (now - monthAt(...d.at) > 12) continue;
    const there = [...new Set(d.members.map((m) => nowCalled(state, m)))].filter((m) => state.companies[m] && state.companies[m]!.receivership === 0);
    const members = there.filter((m) => state.companies[m]!.controller !== PLAYER);
    const yours = there.filter((m) => state.companies[m]!.controller === PLAYER);
    const shut = d.shut ? nowCalled(state, d.shut) : undefined;
    if (members.length < 2) continue;
    const t: Treaty = {
      id: `treaty${state.nextId++}`, name: d.name, members, parts: partsNow(state, members, treatiesOf(state)), since: now, until: monthAt(...d.until), carried: {}, last: {}, dated: d.key,
      ...(shut && state.companies[shut] && !members.includes(shut) ? { shut } : {}), ...(yours.length ? { asked: Object.fromEntries(yours.map((m) => [m, now + ASKED_MONTHS])) } : {}),
    };
    g.treaties = [...treatiesOf(state), t];
    for (const m of members) holdRates(state, m);
    news.push({ kind: 'pool', ...(yours.length ? { railroad: yours[0]! } : {}), text: `${d.text}${yours.length ? ` Your ${list(yours.map((m) => shortOf(state, m)))} ${yours.length > 1 ? 'are' : 'is'} asked to sign.` : ''}` });
  }
  redrawPairs(state);
}

/** The month's money between the members. Mutates the state. */
function settle(state: RailGameState, t: Treaty, older: readonly Treaty[]): void {
  const took = Object.fromEntries(t.members.map((m) => [m, takings(state, m, t.members, older)]));
  const all = total(took);
  t.last = {};
  // One that carried nothing when the parts were struck, and does now, is given what it carries.
  if (all > 0) for (const m of t.members) if ((t.parts[m] ?? 0) < 0.005 && took[m]! > 0) {
    t.parts[m] = took[m]! / all;
    t.parts = level(t.parts);
  }
  // And one with nothing left to carry is owed nothing for it.
  const due = level(Object.fromEntries(t.members.map((m) => [m, took[m]! > 0 ? t.parts[m] ?? 0 : 0])));
  const owed = Object.fromEntries(t.members.map((m) => [m, -(took[m]! - (due[m] ?? 0) * all) * OVER_PAID]));
  // When the parts are far from what is carried, all the settlements are cut down together until nobody's is out of reason.
  const cut = Math.min(1, ...t.members.filter((m) => owed[m]).map((m) => (Math.max(0, state.companies[m]!.results.at(-1)?.gross ?? 0) * SETTLED_MOST) / Math.abs(owed[m]!)));
  for (const m of t.members) {
    const paid = Math.round(owed[m]! * cut);
    state.companies[m]!.treasury += paid;
    t.last[m] = { carried: Math.round(took[m]!), paid };
    t.carried[m] = Math.round((t.carried[m] ?? 0) + took[m]!);
  }
}

/** What the arbitrator would give each member on what it has carried. */
export function awardOn(t: Treaty): Record<string, number> {
  const all = total(t.carried);
  if (all <= 0) return t.parts;
  return level(Object.fromEntries(t.members.map((m) => [m, (t.parts[m] ?? 0) * (1 - AWARD_PULL) + ((t.carried[m] ?? 0) / all) * AWARD_PULL])));
}

function award(state: RailGameState, t: Treaty, news: RailNews[]): void {
  const was = t.parts;
  // He has his own opinion of managers.
  t.parts = level(Object.fromEntries(Object.entries(awardOn(t)).map(([m, x]) => [m, x * (0.96 + 0.08 * hash(`${state.seed}|award|${t.id}|${m}|${t.award}`))])));
  t.awarded = calendarNow(state);
  delete t.award;
  t.carried = {};
  for (const m of t.members) if (state.companies[m]!.controller === PLAYER) news.push({ kind: 'pool', railroad: m, text: `The arbitrator has divided the traffic under ${t.name}. Your ${shortOf(state, m)} is to have ${(t.parts[m]! * 100).toFixed(1)}%, where it had ${((was[m] ?? 0) * 100).toFixed(1)}%. There is no appeal.` });
}

/** The clause against another company gets out. Mutates the state. */
function leak(state: RailGameState, t: Treaty, news: RailNews[]): void {
  const yours = t.members.filter((m) => state.companies[m]!.controller === PLAYER);
  const against = shortOf(state, t.shut!);
  if (yours.length) state.notoriety = Math.min(100, state.notoriety + SHUT_NOTORIETY);
  const house = state.legislatures?.Parliament;
  if (house && yours.length) house.mood = Math.max(-1, house.mood - 0.06);
  delete t.shut;
  redrawPairs(state);
  news.push({ ...(yours.length ? { pop: 'exposed' as const, railroad: yours[0]! } : {}), kind: 'scandal', text: `${t.name.replace(/^t/, 'T')} had a clause in it against the ${against}, and the ${against} has printed it. A committee of the House has read it aloud. The clause is dropped, and everyone who signed it says that it was somebody else's.` });
}

/** A treaty that has run its time. Mutates the state. */
function runOut(state: RailGameState, t: Treaty, news: RailNews[]): void {
  drop(state, t);
  const d = BRITISH_TREATIES.find((x) => x.key === t.dated);
  const yours = t.members.filter((m) => state.companies[m]!.controller === PLAYER);
  if (d?.endText) news.push({ kind: 'pool', text: d.endText });
  else if (yours.length) news.push({ kind: 'pool', railroad: yours[0]!, text: `${t.name.replace(/^t/, 'T')} has run out. The companies are free to cut against one another, or to sign again.` });
  const war = d?.war?.map((m) => nowCalled(state, m)).filter((m) => t.members.includes(m)) ?? [];
  if (war.length > 1) for (const m of war) cutRates(state, m, 0.85, 6);
}

/** A month of the treaties. Mutates the state. */
export function treatiesMonth(state: RailGameState, news: RailNews[]): void {
  const now = calendarNow(state);
  for (const t of [...treatiesOf(state)]) {
    for (const [id, until] of Object.entries(t.asked ?? {})) if (until <= now || state.companies[id]?.controller !== PLAYER) delete t.asked![id];
    if (t.asked && !Object.keys(t.asked).length) delete t.asked;
    for (const id of [...t.members]) if (!state.companies[id] || state.companies[id]!.receivership > 0) remove(state, t, id);
    for (const [id, at] of Object.entries(t.leaving ?? {})) {
      if (at > now || !t.members.includes(id)) continue;
      const others = t.members.filter((m) => m !== id);
      remove(state, t, id);
      news.push({ kind: 'pool', railroad: id, text: `The ${shortOf(state, id)}'s notice is up, and it is free of ${t.name}. ${others.length > 1 ? `The ${list(others.map((m) => shortOf(state, m)))} go on without it.` : 'There is nothing left of it.'}` });
    }
    if (!treatiesOf(state).includes(t)) continue;
    if (now >= t.until) { runOut(state, t, news); continue; }
    discipline(state, t, news);
    if (!treatiesOf(state).includes(t)) continue;
    settle(state, t, treatiesOf(state).slice(0, treatiesOf(state).indexOf(t)));
    if (t.award !== undefined && now >= t.award) award(state, t, news);
    else if (t.award === undefined && now - (t.awarded ?? t.since) >= ARBITER_REST && state.month === 1) {
      // A company that carries a good deal more than its part wants the parts looked at.
      const fair = awardOn(t);
      const wants = t.members.find((m) => state.companies[m]!.controller !== PLAYER && fair[m]! - t.parts[m]! > 0.04);
      if (wants) {
        t.award = now + ARBITER_MONTHS;
        if (t.members.some((m) => state.companies[m]!.controller === PLAYER)) news.push({ kind: 'pool', railroad: wants, text: `The ${shortOf(state, wants)} says that it carries more than ${t.name} gives it, and has sent for the arbitrator.` });
      }
    }
    if (t.shut && t.dated === undefined && roll(state, `leak-${t.id}`) < LEAK_ODDS) leak(state, t, news);
  }
  if (historyOn(state)) datedTreaties(state, news);
}

/** Members who carry for less than they signed for. Mutates the state. */
function discipline(state: RailGameState, t: Treaty, news: RailNews[]): void {
  const withYou = t.members.some((m) => state.companies[m]!.controller === PLAYER);
  for (const id of t.members) {
    const c = state.companies[id]!;
    if (c.controller === PLAYER) {
      const lawful = Math.min(1, rateCap(state, id) / standardRate(state, id));
      if (relativeRate(state, id) < lawful * BREACH) return breakTreaty(state, t, id, `Your ${shortOf(state, id)} charges less than it signed for.`, news);
      const odds = caughtOdds(state, id);
      if (odds > 0 && roll(state, `caught-${id}`) < odds) return breakTreaty(state, t, id, `Your ${shortOf(state, id)} has been paying money back to its customers, and one of them has told the others.`, news);
    } else if (withYou && !t.dated && roll(state, `rival-${id}`) < 0.0035 * aims(state, id).aggression) {
      const who = controllerName(worldOf(state).scenario, c.controller);
      const yours = t.members.filter((m) => state.companies[m]!.controller === PLAYER);
      remove(state, t, id);
      for (const m of yours) slight(state, id, m, 12);
      cutRates(state, id);
      news.push({ kind: 'pool', railroad: id, text: `${c.controller === BOARD ? `The board of the ${shortOf(state, id)}` : who} has found a flaw in ${t.name} and says that it is void. The ${shortOf(state, id)} cuts its rates.` });
      return;
    }
  }
}

/** One company has gone into another, and takes its papers with it. Mutates the state. */
export function treatiesJoined(state: RailGameState, buyer: string, target: string): void {
  for (const t of [...treatiesOf(state)]) {
    if (t.shut === target) t.shut = buyer;
    if (t.asked) delete t.asked[target];
    if (!t.members.includes(target)) continue;
    if (t.members.includes(buyer)) {
      const add = (r: Record<string, number>) => { if (r[target] !== undefined) r[buyer] = (r[buyer] ?? 0) + r[target]!; };
      add(t.parts);
      add(t.carried);
    } else {
      t.members.push(buyer);
      t.parts[buyer] = t.parts[target] ?? 0;
      t.carried[buyer] = t.carried[target] ?? 0;
    }
    if (t.shut && t.members.includes(t.shut)) delete t.shut;
    remove(state, t, target);
  }
  redrawPairs(state);
}
