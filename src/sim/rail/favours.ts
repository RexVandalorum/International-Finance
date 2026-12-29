import { priced } from './prices';
import type { Rng } from '../rng';
import { inNation, nationOf } from './era';
import { offence } from './legal';
import { legalChance } from './difficulty';
import { playerStates } from './lobbying';
import { officerName } from './officerNames';
import { CONGRESS, LEGISLATURES } from './politics';
import { PLAYER } from './control';
import { hasBlocs } from './blocs';
import { membersOf } from './members';
import { noteExposed, noteMoney, polKey } from './politicians';
import { coin } from './money';
import { hash } from './executives';
import type { RailGameState, RailNews } from './railGame';
import { noteDeed } from './politicalMemory';

// Favours. Members ask: a depot at their town, a clerkship for a nephew,
// passes for the family, a word before you move your stock, shares at par in
// the next venture. Grant one and the member owes you; call in what he owes
// on a close vote. Refuse, or let the letter lie, and the house cools a
// little. Debts are forgotten after a few years, and at the next election.

export type FavourKind = 'depot' | 'nephew' | 'passes' | 'tip' | 'shares';

export interface FavourSpec {
  label: string;
  /** What it costs you, in the national body; a state member asks less, by the house's price. */
  cost: number;
  notoriety: number;
  /** Chance a granted favour comes out. */
  exposure: number;
  /** Paid by one of your roads rather than from your own pocket. */
  road?: boolean;
  blurb: string;
}

export const FAVOURS: Record<FavourKind, FavourSpec> = {
  depot: { label: 'A depot at his town', cost: 40_000, notoriety: 0, exposure: 0, road: true, blurb: 'A station where no train needs to stop. Your road pays for it.' },
  nephew: { label: 'A clerkship for his nephew', cost: 8_000, notoriety: 0, exposure: 0, blurb: 'A desk in your offices and a salary for a young man who will not come to it.' },
  passes: { label: 'Passes for his family', cost: 2_000, notoriety: 1, exposure: 0.05, road: true, blurb: 'Free travel on your lines, for the member and all his relations.' },
  tip: { label: 'A word before you move', cost: 0, notoriety: 2, exposure: 0.12, blurb: 'He would like to know before the papers do. If it comes out, it is a scandal.' },
  shares: { label: 'Shares at par', cost: 30_000, notoriety: 3, exposure: 0.15, blurb: 'A block of your next venture\'s stock at par, as the Crédit Mobilier men had theirs. If it comes out, it is a scandal.' },
};

export const FAVOUR_ORDER = Object.keys(FAVOURS) as FavourKind[];

export interface FavourAsk {
  id: number;
  body: string;
  member: string;
  /** Which of the house's named members he is, where it has them. */
  memberId?: string;
  kind: FavourKind;
  /** Months left to answer. */
  months: number;
}

export interface Iou {
  body: string;
  member: string;
  memberId?: string;
  /** You won him his seat, and the party he won it for. */
  seat?: boolean;
  party?: string;
  /** Months before he forgets. */
  left: number;
}

export interface Favours {
  asks: FavourAsk[];
  ious: Iou[];
  next: number;
}

/** Odds a member of a house where you run track asks a favour, a month. */
export const ASK_CHANCE = 1 / 30;
export const MAX_ASKS = 3;
export const ANSWER_MONTHS = 3;
export const IOU_MONTHS = 36;
/** What a refusal does to the house's feeling for the railroads. */
export const REFUSE_MOOD = 0.03;

export function favours(state: RailGameState): Favours {
  return (state.favours ??= { asks: [], ious: [], next: 1 });
}

/** What members of a house owe you. */
export function iousIn(state: Pick<RailGameState, 'favours'>, body: string): number {
  return state.favours?.ious.filter((i) => i.body === body).length ?? 0;
}

export function favourCost(state: Pick<RailGameState, 'priceDrift'>, body: string, kind: FavourKind): number {
  const scale = body === CONGRESS ? 1 : Math.max(0.15, (LEGISLATURES[body]?.price ?? 50_000) / (LEGISLATURES[CONGRESS]?.price ?? 250_000));
  return priced(state, Math.round((FAVOURS[kind].cost * scale) / 500) * 500);
}

/** Your road with the most track, to pay for a depot or passes. */
export function favourRoad(state: RailGameState): string | undefined {
  return Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER && c.receivership === 0).sort((a, b) => b[1].treasury - a[1].treasury)[0]?.[0];
}

export function grantProblem(state: RailGameState, id: number): string | null {
  const a = state.favours?.asks.find((x) => x.id === id);
  if (!a) return 'He has stopped asking.';
  if (state.finished) return 'The game is over.';
  const cost = favourCost(state, a.body, a.kind);
  if (FAVOURS[a.kind].road) {
    const road = favourRoad(state);
    if (!road) return 'You run no road to do it.';
    if (state.companies[road]!.treasury < cost) return 'Your road cannot spare the money.';
  } else if (state.cash < cost) return 'You do not have the cash.';
  return null;
}

/** Grant a favour: pay, and the member owes you. Mutates the state; the caller checks grantProblem. */
export function grantFavour(state: RailGameState, id: number, rng: Rng, news: RailNews[]): void {
  const f = favours(state);
  const a = f.asks.find((x) => x.id === id)!;
  f.asks = f.asks.filter((x) => x !== a);
  const spec = FAVOURS[a.kind];
  const cost = favourCost(state, a.body, a.kind);
  if (spec.road) state.companies[favourRoad(state)!]!.treasury -= cost;
  else state.cash -= cost;
  state.notoriety = Math.min(100, state.notoriety + spec.notoriety);
  f.ious.push({ body: a.body, member: a.member, ...(a.memberId ? { memberId: a.memberId } : {}), left: IOU_MONTHS });
  const key = polKey(a.memberId ?? 'owed', a.member);
  noteMoney(state, key, { what: spec.label, amount: cost, by: PLAYER });
  noteDeed(state, key, 'favor');
  // Passes are no favour where the law forbids them.
  const exposure = spec.exposure + (a.kind === 'passes' && state.stateLaws?.[a.body]?.antiPass ? 0.2 : 0);
  if (exposure && rng.chance(legalChance(state, exposure))) {
    state.notoriety = Math.min(100, state.notoriety + 6);
    f.ious = f.ious.filter((i) => !(i.member === a.member && i.body === a.body));
    noteExposed(state, key);
    const l = state.legislatures?.[a.body];
    if (l) l.mood = Math.max(-1, l.mood - 0.1);
    news.push({ pop: 'bribery', kind: 'scandal', text: `The papers have it. ${a.member} of ${a.body === CONGRESS ? CONGRESS : `the ${a.body} legislature`} took ${spec.label.toLowerCase()} from you. He votes against you now, loudly, to save his seat.` });
    offence(state, rng, news, { states: a.body === CONGRESS ? [] : [a.body], severity: 0.2, cause: a.body === CONGRESS ? `bribing ${CONGRESS}` : 'corrupting the legislature' });
  }
}

/** Turn a member down. Mutates the state. */
export function refuseFavour(state: RailGameState, id: number): void {
  const f = favours(state);
  const a = f.asks.find((x) => x.id === id);
  if (!a) return;
  f.asks = f.asks.filter((x) => x !== a);
  if (a.memberId) noteDeed(state, polKey(a.memberId, a.member), 'refused');
  const l = state.legislatures?.[a.body];
  if (l) l.mood = Math.max(-1, l.mood - REFUSE_MOOD);
}

/** Call in one debt in a house: the member who owes you longest. Mutates the state; returns the debt, or undefined if none. */
export function callIn(state: RailGameState, body: string): Iou | undefined {
  const f = state.favours;
  const i = f?.ious.filter((x) => x.body === body).sort((a, b) => a.left - b.left)[0];
  if (!f || !i) return undefined;
  f.ious = f.ious.filter((x) => x !== i);
  return i;
}

/** Members ask, letters lie unanswered, and debts are forgotten. Mutates the state. */
export function favoursMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const f = favours(state);
  for (const a of f.asks) a.months -= 1;
  for (const a of f.asks.filter((x) => x.months <= 0)) refuseFavour(state, a.id);
  for (const i of f.ious) i.left -= 1;
  f.ious = f.ious.filter((i) => i.left > 0);
  // After the November elections, half the members who owed you have gone home.
  if (state.month === 12 && state.year % 2 === 0 && f.ious.length) {
    const before = f.ious.length;
    // A named member keeps his debt while he keeps his seat, and a man you just seated has yet to sit.
    f.ious = f.ious.filter((i, k) => k % 2 === 0 || (hasBlocs(state, i.body) && (!!i.memberId || !!i.seat)));
    if (f.ious.length < before) news.push({ kind: 'politics', text: `The elections send home ${before - f.ious.length} of the members who owed you favors.` });
  }
  if (f.asks.length >= MAX_ASKS) return;
  const bodies = [...playerStates(state)].filter((s) => LEGISLATURES[s] && state.legislatures?.[s]);
  if (state.lobbyHire) bodies.push(CONGRESS);
  for (const body of bodies) {
    if (f.asks.length >= MAX_ASKS || f.asks.some((a) => a.body === body) || !rng.chance(ASK_CHANCE)) continue;
    const kinds = FAVOUR_ORDER.filter((k) => !(nationOf(state.scenarioId) !== 'us' && k === 'depot' && body === CONGRESS));
    const kind = kinds[Math.floor(rng.next() * kinds.length)]!;
    // Where the house has named members, one of those who can be had asks.
    const open = hasBlocs(state, body) ? membersOf(state, body).filter((m) => m.temper !== 'principled' && !f.ious.some((i) => i.memberId === m.id)) : [];
    const m = open[Math.floor(hash(`ask|${state.seed}|${body}|${state.year}|${state.month}`) * open.length)];
    const member = m?.name ?? officerName(state.scenarioId, `member|${body}|${state.year}|${state.month}`, 0, state.year);
    f.asks.push({ id: f.next++, body, member, ...(m ? { memberId: m.id } : {}), kind, months: ANSWER_MONTHS });
    news.push({ kind: 'politics', text: `${member}, ${body === CONGRESS ? inNation(state.scenarioId, 'of the House', 'M.P.', state.germany?.stage ? 'of the Reichstag' : 'a delegate to the customs conference', state.japan?.diet ? 'of the Diet' : 'a councilor of the Cabinet') : inNation(state.scenarioId, `of the ${body} legislature`, `of the ${body} legislature`, `of the chamber in ${/ states$/.test(body) ? 'the ' : ''}${body}`, `of the ${body} assembly`)}, writes to ask a favor (${FAVOURS[kind].label.toLowerCase()}).${FAVOURS[kind].cost ? ` It would cost ${coin(favourCost(state, body, kind))}.` : ''}` });
  }
}
