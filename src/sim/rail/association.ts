import { PLAYER } from './control';
import { hash } from './executives';
import { passed } from './federal';
import { cur } from './money';
import { competitors, poolOf, relativeRate, standardRate, type Pool } from './rivals';
import { rateCap } from './politics';
import { dealsOf } from './rebates';
import type { AssociationRules } from './types';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';

// The pool of a whole region. In 1875 Albert Fink joined the warring roads of
// the South in a Railway and Steamship Association: every member charges the
// one tariff, and the traffic they compete for is divided among them by
// allotment. A road that carries more than its allotment pays part of the
// excess over to the roads that carried less, so there is nothing to be won
// by cutting rates.
//
// There is something to be won by secret rebates. Traffic drawn off with them
// costs half its takings at the month's settlement, but the allotments are
// struck again each January on what each road has carried, and a road that
// has cheated all year gets more for ever after. The commissioner's
// inspectors read the waybills. A road they catch loses its deposit, is put
// out of the pool, and has the rest of it cutting rates at its door.

export interface AssocBooks {
  /** Each member's part of the traffic they compete for. The parts add up to one. */
  allot: Record<string, number>;
  /** Each member's deposit with the commissioner, forfeit if it cheats. */
  deposit: Record<string, number>;
  /** What each member has carried of that traffic since January, in dollars. */
  carried: Record<string, number>;
  /** The last month's settlement: what each member carried, and what it was paid, or paid in below zero. */
  last: Record<string, { carried: number; paid: number }>;
  /** Roads put out, and when they may come back, in months since year 0. */
  barred: Record<string, number>;
}

/** The part of the takings over its allotment a road pays in. */
export const EXCESS_PAID = 0.5;
/** A deposit, as a share of a year's receipts. */
export const DEPOSIT_RATE = 0.02;
/** How far January's allotments move toward what each road carried. */
export const REALLOT = 0.4;
/** Months out for a road caught cheating. */
export const BAR_MONTHS = 24;
/** Odds a month that the inspectors find a rebate: something for each deal, and more the deeper it cuts. */
export const CAUGHT_BASE = 0.01;
export const CAUGHT_PER_CUT = 0.1;
/** What the others cut their rates to against a road put out, and for how long. */
const PUNISH_RATE = 0.8;
const PUNISH_MONTHS = 8;
/** Odds a month that a bold rival member is caught at it. */
const RIVAL_CAUGHT = 0.0025;
/** A road cutting its open tariff below this has broken the agreement. */
const BREACH = 0.97;
/** Fewer than this is no association. */
const FEWEST = 3;

const monthNo = (year: number, month: number) => year * 12 + month - 1;
const nowOf = (s: Pick<RailGameState, 'year' | 'month'>) => monthNo(s.year, s.month);
const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const shortOf = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

export type Association = Pool & { assoc: AssocBooks };

/** The region's pool, while it stands. */
export function associationOf(state: Pick<RailGameState, 'pools'>): Association | undefined {
  return state.pools.find((p): p is Association => !!p.assoc);
}

export const associationRules = (state: RailGameState): AssociationRules | undefined => worldOf(state).scenario.association;

/** The part of a road's traffic that other members could take, with no road counted for more than there is. */
export function contested(state: RailGameState, id: string, members: string[]): number {
  return Math.min(1, competitors(state, id).filter((k) => members.includes(k.id)).reduce((s, k) => s + k.weight, 0));
}

/** What a road took last month from the traffic the members compete for. */
function takings(state: RailGameState, id: string, members: string[]): number {
  const last = state.companies[id]?.results.at(-1);
  return last ? Math.max(0, last.gross) * contested(state, id, members) : 0;
}

/** Whether a road has business in the pool: it runs, and its rivals are in it. */
function fits(state: RailGameState, id: string, members: string[]): boolean {
  const c = state.companies[id];
  return !!c && c.receivership === 0 && !c.sale && !c.lease && contested(state, id, members) > 0;
}

function takeDeposit(state: RailGameState, p: Association, id: string): void {
  const c = state.companies[id]!;
  const d = Math.round(Math.min(Math.max(0, c.treasury) * 0.5, Math.max(0, trailing(c.results).gross) * DEPOSIT_RATE));
  c.treasury -= d;
  p.assoc.deposit[id] = d;
}

/** Strike the parts so they add up to one. */
function level(books: AssocBooks): void {
  const all = sum(books.allot);
  if (all > 0) for (const id of Object.keys(books.allot)) books.allot[id]! /= all;
}

/** The members' rivals have come or gone, and there is more or less for each to divide: the parts follow. Mutates the books. */
function reweigh(state: RailGameState, p: Association, was: string[]): void {
  for (const m of Object.keys(p.assoc.allot)) {
    const before = contested(state, m, was);
    if (before > 0) p.assoc.allot[m]! *= contested(state, m, p.members) / before;
  }
  level(p.assoc);
}

/** Put a road on the books: its deposit, and a part as large as what it carries. Mutates the state. */
export function enroll(state: RailGameState, p: Association, id: string): void {
  const was = [...p.members];
  if (!p.members.includes(id)) p.members.push(id);
  reweigh(state, p, was);
  p.invited = p.invited.filter((x) => x !== id);
  delete p.assoc.barred[id];
  const all = p.members.reduce((s, m) => s + takings(state, m, p.members), 0);
  const part = all > 0 ? takings(state, id, p.members) / all : 1 / p.members.length;
  for (const m of Object.keys(p.assoc.allot)) p.assoc.allot[m]! *= 1 - part;
  p.assoc.allot[id] = part;
  takeDeposit(state, p, id);
  level(p.assoc);
}

/** Take a road off the books, with its deposit unless it is forfeit. Mutates the state. */
export function strike(state: RailGameState, p: Association, id: string, forfeit = false): number {
  const books = p.assoc;
  const d = books.deposit[id] ?? 0;
  const was = [...new Set([...p.members, id])];
  p.members = p.members.filter((m) => m !== id);
  for (const k of ['allot', 'deposit', 'carried', 'last'] as const) delete books[k][id];
  reweigh(state, p, was);
  if (!forfeit) {
    const c = state.companies[id];
    if (c) c.treasury += d;
  } else if (d > 0 && p.members.length) {
    const each = d / p.members.length;
    for (const m of p.members) state.companies[m]!.treasury += each;
  }
  return d;
}

/** Give everyone's deposit back and close the books. Mutates the state. */
function dissolve(state: RailGameState, p: Association): void {
  for (const id of [...p.members]) strike(state, p, id);
  state.pools = state.pools.filter((x) => x !== p);
}

/** Put a road out for cheating, and set its rivals on it. Mutates the state. */
function expel(state: RailGameState, p: Association, id: string, news: RailNews[], how: string): void {
  const rules = associationRules(state)!;
  const yours = state.companies[id]!.controller === PLAYER;
  const foes = competitors(state, id).filter((k) => p.members.includes(k.id) && state.companies[k.id]!.controller !== state.companies[id]!.controller).slice(0, 3);
  const lost = strike(state, p, id, true);
  p.assoc.barred[id] = nowOf(state) + BAR_MONTHS;
  for (const k of foes) {
    const kc = state.companies[k.id]!;
    if (kc.controller === PLAYER) continue;
    kc.rateIndex = standardRate(state, k.id) * PUNISH_RATE;
    kc.warHold = PUNISH_MONTHS;
  }
  news.push({
    kind: 'pool', railroad: id, ...(yours ? { pop: 'expelled' as const } : {}),
    text: `${how} ${rules.commissioner} puts ${yours ? 'your' : 'the'} ${shortOf(state, id)} out of the pool for two years${lost > 0 ? ` and divides its deposit of ${money(lost)} among the others` : ''}.${foes.length ? ` The ${foes.map((k) => shortOf(state, k.id)).join(' and the ')} cut${foes.length === 1 ? 's' : ''} rates against it.` : ''}`,
  });
}

/** Odds a month that the inspectors find the rebates a road is paying. */
export function caughtOdds(state: RailGameState, id: string): number {
  const deals = dealsOf(state).filter((d) => d.railroad === id);
  return Math.min(0.5, deals.reduce((s, d) => s + CAUGHT_BASE + CAUGHT_PER_CUT * d.cut + (d.drawback ? 0.02 : 0), 0));
}

/** Form the pool: every road with a rival in it, but yours, which are asked. */
function form(state: RailGameState, rules: AssociationRules, news: RailNews[]): void {
  const ids = Object.keys(state.companies).filter((id) => competitors(state, id).length > 0);
  let members = ids.filter((id) => state.companies[id]!.controller !== PLAYER);
  // Dropping one road may leave another without a rival, so go round until all fit.
  for (let n = -1; n !== members.length;) {
    n = members.length;
    members = members.filter((id) => fits(state, id, members));
  }
  if (members.length < FEWEST) return;
  const p: Association = {
    id: `pool${state.nextId++}`, members: [], invited: [], formed: { year: state.year, month: state.month },
    assoc: { allot: {}, deposit: {}, carried: {}, last: {}, barred: {} },
  };
  // The small pools go into the great one, but for any you are in.
  for (const q of state.pools) if (!q.members.some((id) => state.companies[id]?.controller === PLAYER)) q.members = [];
  const mine = new Set(state.pools.flatMap((q) => q.members));
  state.pools = [...state.pools.filter((q) => q.members.length > 1), p];
  members = members.filter((id) => !mine.has(id));
  p.members = [...members];
  const all = members.reduce((s, m) => s + takings(state, m, members), 0);
  for (const m of members) {
    p.assoc.allot[m] = all > 0 ? takings(state, m, members) / all : 1 / members.length;
    takeDeposit(state, p, m);
    state.companies[m]!.rateIndex = Math.min(standardRate(state, m), rateCap(state, m));
    state.companies[m]!.warHold = 0;
  }
  level(p.assoc);
  invite(state, p);
  news.push({ kind: 'pool', text: `${rules.text}${p.invited.length ? ` It asks your ${p.invited.map((id) => shortOf(state, id)).join(' and ')} to come in.` : ''}` });
}

/** Ask in your roads that have rivals among the members. */
function invite(state: RailGameState, p: Association): string[] {
  const asked = Object.keys(state.companies).filter((id) => state.companies[id]!.controller === PLAYER && !p.members.includes(id) && !p.invited.includes(id)
    && !poolOf(state, id) && (p.assoc.barred[id] ?? 0) <= nowOf(state) && fits(state, id, p.members));
  p.invited.push(...asked);
  return asked;
}

/** The month's settlement between the members. Mutates the state. */
function settle(state: RailGameState, p: Association): void {
  const books = p.assoc;
  const took = Object.fromEntries(p.members.map((m) => [m, takings(state, m, p.members)]));
  const all = sum(took);
  const over: Record<string, number> = {};
  for (const m of p.members) {
    over[m] = took[m]! - (books.allot[m] ?? 0) * all;
    books.carried[m] = (books.carried[m] ?? 0) + took[m]!;
  }
  // What the roads over their parts pay in is what the roads under theirs draw out.
  books.last = {};
  for (const m of p.members) {
    const paid = -over[m]! * EXCESS_PAID;
    state.companies[m]!.treasury += paid;
    books.last[m] = { carried: took[m]!, paid };
  }
}

/** January: the allotments are struck again, part of the way toward what each road carried. */
function reallot(state: RailGameState, p: Association, news: RailNews[]): void {
  const books = p.assoc;
  const all = sum(books.carried);
  if (all > 0) {
    const was = { ...books.allot };
    for (const m of p.members) books.allot[m] = (books.allot[m] ?? 0) * (1 - REALLOT) + ((books.carried[m] ?? 0) / all) * REALLOT;
    level(books);
    const yours = p.members.filter((m) => state.companies[m]!.controller === PLAYER);
    for (const m of yours) {
      const d = (books.allot[m] ?? 0) - (was[m] ?? 0);
      if (Math.abs(d) >= 0.002) news.push({ kind: 'pool', railroad: m, text: `${associationRules(state)!.commissioner} strikes the pool's allotments for the year. Your ${shortOf(state, m)} has ${((books.allot[m] ?? 0) * 100).toFixed(1)}%, ${d > 0 ? 'up' : 'down'} from ${((was[m] ?? 0) * 100).toFixed(1)}%.` });
    }
  }
  books.carried = {};
}

/** A month of the regional pool: it forms, polices its members, settles, and ends when the law ends it. Mutates the state. */
export function associationMonth(state: RailGameState, news: RailNews[]): void {
  const rules = associationRules(state);
  if (!rules || state.finished) return;
  const now = nowOf(state);
  let p = associationOf(state);
  const forbidden = now >= monthNo(...rules.until) || passed(state, 'interstate');
  if (!p) {
    if (now === monthNo(...rules.from) && !forbidden) form(state, rules, news);
    return;
  }
  if (forbidden) {
    dissolve(state, p);
    news.push({ kind: 'pool', text: rules.endText });
    return;
  }
  const { scenario } = worldOf(state);
  const luck = (key: string) => hash(`${state.seed}|assoc|${key}|${state.year}|${state.month}`);
  // Roads merged away, sold up or in a receiver's hands leave the books.
  for (const id of new Set([...p.members, ...Object.keys(p.assoc.allot)])) {
    if (!state.companies[id] || state.companies[id]!.receivership > 0) strike(state, p, id);
    else if (!p.members.includes(id)) strike(state, p, id);
  }
  p.invited = p.invited.filter((id) => state.companies[id]?.controller === PLAYER);
  // Discipline: an open cut is a breach at once, and a secret one when the inspectors find it.
  for (const id of [...p.members]) {
    const c = state.companies[id]!;
    // The commissioner lets a member cut against a road he has put out.
    if (c.controller !== PLAYER && (c.warHold ?? 0) > 0) continue;
    if (relativeRate(state, id) < Math.min(1, rateCap(state, id) / standardRate(state, id)) * BREACH) {
      expel(state, p, id, news, `The ${shortOf(state, id)} cuts its open tariff below the agreed one.`);
    } else if (c.controller === PLAYER) {
      const odds = caughtOdds(state, id);
      if (odds > 0 && luck(`caught-${id}`) < odds) expel(state, p, id, news, `The commissioner's inspectors match your ${shortOf(state, id)}'s waybills against its books, and find the money it has been paying back to shippers.`);
    } else {
      const bold = scenario.barons.find((b) => b.id === c.controller)?.aims?.aggression ?? 0.25;
      if (luck(`rival-${id}`) < RIVAL_CAUGHT * bold) expel(state, p, id, news, `The commissioner's inspectors catch the ${shortOf(state, id)} paying rebates in secret.`);
    }
  }
  // A road whose rivals have all gone has nothing to divide.
  for (const id of p.members.filter((m) => contested(state, m, p!.members) <= 0)) strike(state, p, id);
  if (p.members.length < FEWEST) {
    dissolve(state, p);
    news.push({ kind: 'pool', text: `Too few roads are left in the ${rules.name}, and ${rules.commissioner} closes its books.` });
    return;
  }
  settle(state, p);
  if (state.month !== 1) return;
  reallot(state, p, news);
  // New roads, and those that have served their time, come in with the new year.
  for (const id of Object.keys(state.companies)) {
    const c = state.companies[id]!;
    if (c.controller === PLAYER || p.members.includes(id) || poolOf(state, id) || (p.assoc.barred[id] ?? 0) > now || !fits(state, id, p.members)) continue;
    const will = scenario.barons.find((b) => b.id === c.controller)?.aims?.pooling ?? 0.6;
    if (luck(`join-${id}`) < will) {
      enroll(state, p, id);
      c.rateIndex = Math.min(standardRate(state, id), rateCap(state, id));
      c.warHold = 0;
    }
  }
  const asked = invite(state, p);
  if (asked.length) news.push({ kind: 'pool', text: `The ${rules.name} asks your ${asked.map((id) => shortOf(state, id)).join(' and ')} to come in.` });
}
