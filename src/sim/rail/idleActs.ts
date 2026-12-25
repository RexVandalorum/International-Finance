import { buildPrice } from './prices';
import { PLAYER } from './control';
import { calendarNow, calendarOf, historyOn, lineKey, linesToCome, monthAt } from './datedHistory';
import { isInterest } from './era';
import { hash } from './executives';
import { interestOf } from './interest';
import { coin } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { IDLE_ACTS, type IdleAct } from './scenarios/britishCalendar';

// The Acts of the Mania. Parliament passed nine thousand miles of railway in
// three sessions and two thirds of a railway Act is its price. A company that
// holds one may build without going back to Westminster. A company that cannot
// afford to build still has the landowners to deal with, until the
// Abandonment Act of August 1850 lets it give the line up. Boards that have no
// money will sell an Act, and any works begun on it, for very little.

/** What has become of an Act since the game began. */
export interface ActFate {
  /** The company that has bought it. */
  by?: string;
  /** Given up by its board, and going for less. */
  dropped?: boolean;
  /** Gone for good. */
  dead?: boolean;
}

export interface ActBooks {
  /** By road|from|to, for the Acts something has happened to. */
  acts: Record<string, ActFate>;
}

/** An Act a company of yours holds or might buy. */
export interface Act extends IdleAct {
  key: string;
  /** A line history opened within these years, so it is on the company's own calendar. */
  due?: boolean;
  dropped?: boolean;
}

/** The Abandonment of Railways Act, and the end of 1853, when the last of the Mania's powers ran out. */
export const ABANDON_FROM = monthAt(1850, 8);
export const ACTS_END = monthAt(1853, 12);
/** What a mile cost to build, for what an Act is worth. */
const MILE = 21_000;
/** A board sells its Act for this part of the line's cost, and its works for this part of what was spent on them. */
export const ACT_PRICE = 0.015;
export const WORKS_PRICE = 0.3;
/** Once it has given the line up, it takes half. */
export const DROPPED_PRICE = 0.5;
/** Giving a line up by the Act of 1850 brings back this much of its cost, in deposits and land sold off again. */
export const DEPOSIT = 0.02;
/** Letting the powers run out costs this much, to landowners who were told a railway was coming. */
export const CLAIMS = 0.015;

const keyOf = (a: Pick<IdleAct, 'road' | 'from' | 'to'>) => `${a.road}|${a.from}|${a.to}`;
const samePair = (a: { from: string; to: string }, from: string, to: string) => (a.from === from && a.to === to) || (a.from === to && a.to === from);

/** Whether Acts of the Mania still run. */
export const actsRun = (state: RailGameState): boolean => isInterest(state.scenarioId) && historyOn(state) && calendarNow(state) <= ACTS_END;

/** Whether a line is built or building already. */
function used(state: RailGameState, road: string, from: string, to: string): boolean {
  return !!worldOf(state).network.railroads.get(road)?.segments.some((s) => samePair(s, from, to)) || state.projects.some((p) => p.railroad === road && samePair(p, from, to));
}

/** The Acts a company holds and has not used. */
export function actsHeld(state: RailGameState, id: string): Act[] {
  if (!actsRun(state)) return [];
  const fates = state.interest?.acts ?? {};
  const held: Act[] = IDLE_ACTS.flatMap((a) => {
    const key = keyOf(a);
    const f = fates[key];
    return (f?.by ?? a.road) === id && !f?.dead && !(f?.dropped && !f.by) ? [{ ...a, key }] : [];
  });
  for (const o of linesToCome(state, id)) {
    if (monthAt(o[4], o[5]) > ACTS_END || held.some((a) => samePair(a, o[1], o[2]))) continue;
    const key = lineKey(o);
    if (!fates[key]?.dead) held.push({ road: id, from: o[1], to: o[2], miles: o[3], key, due: true });
  }
  return held.filter((a) => !used(state, id, a.from, a.to));
}

/** Whether a company may build a line without going to Parliament for it. */
export const hasAct = (state: RailGameState, id: string, from: string, to: string): boolean => actsHeld(state, id).some((a) => samePair(a, from, to));

/** The part of a line's cost left to spend: some of the work was done before the money ran out. */
export function worksLeft(state: RailGameState, id: string, from: string, to: string): number {
  return 1 - (actsHeld(state, id).find((a) => samePair(a, from, to))?.begun ?? 0);
}

/** What a line would cost to build, near enough to set a price on its Act. */
const lineCost = (state: RailGameState, a: Pick<IdleAct, 'miles'>) => a.miles * MILE * buildPrice(state);
const thousands = (x: number) => Math.max(1000, Math.round(x / 1000) * 1000);

/** What the board that has an Act wants for it. */
export function actPrice(state: RailGameState, a: Act): number {
  return thousands(lineCost(state, a) * (ACT_PRICE + WORKS_PRICE * (a.begun ?? 0)) * (a.dropped ? DROPPED_PRICE : 1));
}

export const depositBack = (state: RailGameState, a: Pick<IdleAct, 'miles'>): number => thousands(lineCost(state, a) * DEPOSIT);
export const claimsOn = (state: RailGameState, a: Pick<IdleAct, 'miles'>): number => thousands(lineCost(state, a) * CLAIMS);

/** Acts other companies would sell to this one: lines that would touch its own, or any at all while it has no line. */
export function actsForSale(state: RailGameState, id: string): Act[] {
  if (!actsRun(state)) return [];
  const { network } = worldOf(state);
  const rr = network.railroads.get(id);
  if (!rr) return [];
  const at = new Set([...rr.segments.flatMap((s) => [s.from, s.to]), ...state.projects.filter((p) => p.railroad === id).flatMap((p) => [p.from, p.to]), ...actsHeld(state, id).flatMap((a) => [a.from, a.to])]);
  return IDLE_ACTS.flatMap((a) => {
    const key = keyOf(a);
    const f = state.interest?.acts[key];
    if (a.road === id || f?.dead || f?.by) return [];
    const c = state.companies[a.road];
    if (c?.controller === PLAYER || used(state, a.road, a.from, a.to) || used(state, id, a.from, a.to)) return [];
    if (at.size && !at.has(a.from) && !at.has(a.to)) return [];
    return [{ ...a, key, ...(f?.dropped ? { dropped: true } : {}) }];
  });
}

export type ActMove = 'buy' | 'abandon';

export function actProblem(state: RailGameState, id: string, key: string, move: ActMove): string | null {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER || state.finished) return 'It is not your company.';
  if (move === 'buy') {
    const a = actsForSale(state, id).find((x) => x.key === key);
    if (!a) return 'That Act is not to be had.';
    return c.treasury < actPrice(state, a) ? 'The company does not have the cash.' : null;
  }
  if (!actsHeld(state, id).some((x) => x.key === key)) return 'The company does not hold that Act.';
  return calendarNow(state) < ABANDON_FROM ? 'Parliament has not yet let a company give a line up.' : null;
}

/** Buy another company's Act, or give up one of your own. The caller checks actProblem. Mutates the state. */
export function moveAct(state: RailGameState, id: string, key: string, move: ActMove, news: RailNews[]): void {
  const g = interestOf(state);
  const c = state.companies[id]!;
  const { network } = worldOf(state);
  const line = (a: Act) => `${network.cities.get(a.from)!.name} to ${network.cities.get(a.to)!.name}`;
  const short = network.railroads.get(id)!.short;
  if (move === 'abandon') {
    const a = actsHeld(state, id).find((x) => x.key === key)!;
    const back = depositBack(state, a);
    c.treasury += back;
    g.acts[key] = { ...g.acts[key], dead: true };
    news.push({ kind: 'building', railroad: id, text: `The ${short} gives up its line from ${line(a)} under the Act of 1850, and ${coin(back)} comes back in deposits and land.` });
    return;
  }
  const a = actsForSale(state, id).find((x) => x.key === key)!;
  const price = actPrice(state, a);
  c.treasury -= price;
  c.invested += price;
  const seller = state.companies[a.road];
  if (seller) seller.treasury += price;
  g.acts[key] = { by: id };
  // The company that has sold its powers does not build the line later on.
  for (const o of calendarOf(state.scenarioId)?.openings ?? []) if (o[0] === a.road && samePair(a, o[1], o[2]) && !g.opened.includes(lineKey(o))) g.opened.push(lineKey(o));
  news.push({ kind: 'building', railroad: id, text: `The ${short} buys the Act for ${line(a)} for ${coin(price)}${a.begun ? ', with what has been built of it' : ''}. The ${network.railroads.get(a.road)?.short ?? 'old company'} is glad to be rid of it.` });
}

/** The month a board that has no money for a line gives it up. */
const dropsAt = (state: RailGameState, key: string) => ABANDON_FROM + 1 + Math.floor(hash(`${state.seed}|act|${key}`) * 24);

/** Boards give up their lines, and at the end of 1853 what is left of the Mania's powers runs out. Mutates the state. */
export function actsMonth(state: RailGameState, news: RailNews[]): void {
  const g = interestOf(state);
  const now = calendarNow(state);
  if (now < ABANDON_FROM || g.done.includes('acts-end')) return;
  const { network } = worldOf(state);
  const gone: string[] = [];
  for (const a of IDLE_ACTS) {
    const key = keyOf(a);
    const f = g.acts[key];
    const c = state.companies[a.road];
    if (f || !c || c.controller === PLAYER || now < dropsAt(state, key) || used(state, a.road, a.from, a.to)) continue;
    g.acts[key] = { dropped: true };
    gone.push(`the ${network.railroads.get(a.road)!.short} its line from ${network.cities.get(a.from)!.name} to ${network.cities.get(a.to)!.name}`);
  }
  if (gone.length) news.push({ kind: 'building', text: `Given up this month under the Abandonment Act, ${gone.length > 1 ? `${gone.slice(0, -1).join(', ')} and ${gone.at(-1)}` : gone[0]}.` });
  if (now < ACTS_END) return;
  // Your own companies have the landowners to answer to.
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    const idle = actsHeld(state, id);
    if (!idle.length) continue;
    const owed = idle.reduce((t, a) => t + claimsOn(state, a), 0);
    c.treasury -= owed;
    news.push({ kind: 'building', railroad: id, text: `The ${network.railroads.get(id)!.short}'s powers for ${idle.length} line${idle.length > 1 ? 's' : ''} it never began run out. The landowners' claims come to ${coin(owed)}.` });
  }
  g.done.push('acts-end');
}
