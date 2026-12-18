import type { BondIssue } from './banks';
import { DEFAULT_SPEC, survey } from './building';
import { isIndiana } from './era';
import { bossesIn } from './bossData';
import { influence } from './lobbying';
import { PLAYER } from './control';
import { hash } from './executives';
import { foundForBill } from './indiana';
import { opinionIn } from './opinion';
import { effectiveMood } from './politics';
import { baronActive } from './rivals';
import { applyBillMove, billMoveProblem, type BillTrack, type FederalMove } from './federal';
import type { Rng } from '../rng';
import { hired, reachIn } from './lobbyist';
import { cur } from './money';
import { buildPrice } from './prices';
import { canManage, worldOf, type CompanyState, type RailGameState, type RailNews } from './railGame';

// Railroad Fever's route bonus bills. The Indiana legislature has passed five
// acts that lend state credit to whichever company will build a particular
// line: the roads the capital and the lake shore have wanted since the
// Internal Improvement Act went broke. A road you run may claim one. The state
// lends it, free of interest, 60% of what a direct line between the two towns
// costs to build: a third when the claim is filed, a third when the road opens
// its next stretch of track, and the last third when it reaches the far end.
// The whole loan falls due twenty years after the claim. A road that has not
// reached the far end by the bill's deadline forfeits what it has not been
// paid and must give back at once what it has.
//
// When the state goes bankrupt (Indiana defaults in July 1841) the bills go
// with it: the open ones are dropped, and a claim still building gets nothing
// more. What it was lent it keeps, and still owes. A player with a great
// lobbyist in Indianapolis, a boss there and a good many friends in the house
// may press the legislature once for part of what the road was promised.
//
// The barons want the money too. Each of the Indiana men of 1840 has his eye
// on one bill, and will charter a road of his own to ask for it if he has
// none that reaches its towns; and he works against anyone else's claim on it.

export interface RouteBill {
  id: string;
  /** The two towns, by id; the road must join them on its own track. */
  from: string;
  to: string;
  /** Months after the claim to reach the far end. */
  months: number;
}

export const ROUTE_BILLS: RouteBill[] = [
  { id: 'lawrenceburg-indianapolis', from: 'lawrenceburg', to: 'indianapolis', months: 36 },
  { id: 'jeffersonville-indianapolis', from: 'jeffersonville', to: 'indianapolis', months: 36 },
  { id: 'terre-haute-indianapolis', from: 'terre-haute', to: 'indianapolis', months: 36 },
  { id: 'lafayette-michigan-city', from: 'lafayette', to: 'michigan-city', months: 36 },
  { id: 'new-albany-lafayette', from: 'new-albany', to: 'lafayette', months: 60 },
];

/** The state's share of a direct line's cost. */
export const ROUTE_BONUS_SHARE = 0.6;
/** Paid in this many parts. */
export const ROUTE_INSTALLMENTS = 3;
/** Years until the state wants its money back. */
export const ROUTE_REPAY_YEARS = 20;
/** The lender's name and id in a road's bond ledger. */
export const ROUTE_LENDER = 'state-aid';
export const ROUTE_LENDER_NAME = 'State of Indiana';
/** The state house that passed the bills. */
export const ROUTE_STATE = 'Indiana';
/** Influence there it takes to press a bankrupt legislature, and what pressing spends. */
export const PRESS_INFLUENCE = 1;
/** A lobbyist's reach there, by his skill as a fixer, that counts as great. */
export const PRESS_LOBBYIST = 1.3;
/** The least and most of what is still owed that pressing gets. */
export const PRESS_SHARE_MIN = 0.25;
export const PRESS_SHARE_MAX = 0.6;

/** Months a claim waits before the house votes on it. */
export const ROUTE_VOTE_MONTHS = 2;
/** Months a road the house refused must wait to ask for the same bill again. */
export const ROUTE_RETRY_MONTHS = 6;
/** Odds a month that a baron after a bill asks for it, and that any other baron whose road reaches a bill's town does. */
export const BARON_ASK_CHANCE = 0.3;
export const OPPORTUNE_ASK_CHANCE = 0.04;
/** What each baron who wants the bill for himself takes off another's odds in the vote. */
export const RIVAL_OPPOSITION = 0.12;

/** How far the members' feeling can carry a vote either way: the vote passes when support plus a draw within this of nothing is over 0. */
export const ROUTE_VOTE_SWING = 0.25;
/** Moves that mean nothing on a bonus claim: there is no veto to ask the governor for, and nothing to amend. */
export const ROUTE_NO_MOVES: FederalMove[] = ['governor', 'amend'];

/** A claim before the legislature, worked like any bill with the same moves. */
export interface RouteAsk extends BillTrack {
  railroad: string;
  /** Months since year 0 when it went before the house. */
  filed: number;
  /** The baron who asked, when it was not you. */
  by?: string;
}

/** A bill claimed by a road. */
export interface RouteClaim {
  railroad: string;
  /** Months since year 0 when it was claimed. */
  at: number;
  total: number;
  /** Installments paid so far, 1 to 3. */
  paid: number;
  /** New lines the road had opened when the claim was filed, to tell when it opens the next. */
  lines: number;
  /** 'building' until it reaches the far end; 'done' after, 'forfeit' when it missed the deadline, 'stopped' when the state went bankrupt first. */
  status: 'building' | 'done' | 'forfeit' | 'stopped';
  /** Pressed out of a bankrupt legislature, once. */
  pressed?: number;
}

const money = (n: number) => `${cur()}${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const monthsOf = (state: Pick<RailGameState, 'year' | 'month'>) => state.year * 12 + state.month - 1;

export const routeBillById = (id: string) => ROUTE_BILLS.find((b) => b.id === id);

/** Whether the scenario has the bills at all. */
export const hasRouteBills = (state: Pick<RailGameState, 'scenarioId'>) => isIndiana(state.scenarioId);

/** Whether the state behind the bills has defaulted. */
export const stateBroke = (state: Pick<RailGameState, 'defaulted'>) => !!state.defaulted?.includes(ROUTE_STATE);

/** The towns' names, "Lafayette to Michigan City". */
export function routeBillTitle(state: RailGameState, bill: RouteBill): string {
  const { network } = worldOf(state);
  return `${network.cities.get(bill.from)?.name ?? bill.from} to ${network.cities.get(bill.to)?.name ?? bill.to}`;
}

/** What the state would lend on this bill now: 60% of a direct line's cost, to the thousand. */
export function routeBonus(state: RailGameState, bill: RouteBill): number {
  const s = survey(worldOf(state).network, bill.from, bill.to, { ...DEFAULT_SPEC, stops: 'direct' }, state.year, buildPrice(state));
  return s ? Math.round((s.cost * ROUTE_BONUS_SHARE) / 1000) * 1000 : 0;
}

/** Whether a road's own track joins two towns. */
export function joins(state: RailGameState, railroad: string, from: string, to: string): boolean {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return false;
  const next = new Map<string, string[]>();
  for (const s of rr.segments) {
    (next.get(s.from) ?? next.set(s.from, []).get(s.from)!).push(s.to);
    (next.get(s.to) ?? next.set(s.to, []).get(s.to)!).push(s.from);
  }
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift()!;
    if (at === to) return true;
    for (const n of next.get(at) ?? []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  }
  return false;
}

/** The road whose own track already joins a bill's towns, if any: the state then has no reason to pay for the line. */
export function routeJoinedBy(state: RailGameState, bill: RouteBill): string | undefined {
  for (const id of worldOf(state).network.railroads.keys()) if (joins(state, id, bill.from, bill.to)) return id;
  return undefined;
}

/** The bills still open to a claim: not claimed, not withdrawn, and no road joining their towns yet. */
export function openRouteBills(state: RailGameState): RouteBill[] {
  if (!hasRouteBills(state) || stateBroke(state)) return [];
  return ROUTE_BILLS.filter((b) => !state.routeBills?.[b.id] && !state.routeAsks?.[b.id] && !state.routeBillsWithdrawn?.includes(b.id) && !routeJoinedBy(state, b));
}

/** New lines a road has opened since the game began. */
const linesOpened = (state: RailGameState, railroad: string) => state.built.filter((b) => b.railroad === railroad).length;

/** Each installment, the last taking what rounding left. */
export function installment(total: number, k: number): number {
  const part = Math.round(total / ROUTE_INSTALLMENTS / 1000) * 1000;
  return k < ROUTE_INSTALLMENTS ? part : total - part * (ROUTE_INSTALLMENTS - 1);
}

/** Why this road can't claim this bill now, or null. */
export function routeClaimProblem(state: RailGameState, billId: string, railroad: string): string | null {
  if (!hasRouteBills(state)) return 'No such bill here.';
  const bill = routeBillById(billId);
  if (!bill) return 'No such bill.';
  if (state.routeBills?.[billId]) return 'Already claimed.';
  if (stateBroke(state)) return 'The state is bankrupt.';
  if (!canManage(state, railroad)) return 'Not a road you run.';
  if (state.routeAsks?.[billId]) return 'Already before the house.';
  const wait = (state.routeRefused?.[`${railroad}|${billId}`] ?? 0) - monthsOf(state);
  if (wait > 0) return `The house refused it, so ask again in ${wait} mo.`;
  if (state.routeBillsWithdrawn?.includes(billId) || routeJoinedBy(state, bill)) return 'Withdrawn, as a road already joins them.';
  if (routeBonus(state, bill) <= 0) return 'No direct line can be surveyed.';
  return null;
}

/** The state's loan on the road's bond ledger, if it has one. */
function stateIssue(c: CompanyState, billId: string): BondIssue | undefined {
  return c.issues?.find((i) => i.bank === ROUTE_LENDER && i.lender === `${ROUTE_LENDER_NAME} (${billId})`);
}

/** Lend the road one installment, as interest-free bonds due twenty years from the claim. */
function lend(state: RailGameState, claim: RouteClaim, billId: string, amount: number): void {
  const c = state.companies[claim.railroad];
  if (!c || amount <= 0) return;
  c.treasury += amount;
  c.bonds += amount;
  const issue = stateIssue(c, billId);
  if (issue) issue.amount += amount;
  else (c.issues ??= []).push({ bank: ROUTE_LENDER, lender: `${ROUTE_LENDER_NAME} (${billId})`, amount, rate: 0, year: Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS, month: (claim.at % 12) + 1, sinking: 0 });
  claim.paid += 1;
}

/** Follow a road through the mergers that folded it into another. */
function survivorOf(state: RailGameState, id: string): string {
  for (let k = 0; k < 10 && state.merged?.[id]; k++) id = state.merged[id]!;
  return id;
}

/** The barons who want this bill for a road of their own, and will work against anyone else's claim on it. */
export function rivalsFor(state: RailGameState, billId: string, railroad: string): string[] {
  const owner = state.companies[railroad]?.controller;
  return worldOf(state).scenario.barons.filter((b) => b.aims?.bill === billId && b.id !== owner && baronActive(state, b)).map((b) => b.name);
}

/** Support for a claim from its odds, and back: the vote is support plus an even draw within the swing either way. */
export const supportFromOdds = (odds: number) => (odds - 0.5) * 2 * ROUTE_VOTE_SWING;
export const oddsFromSupport = (support: number) => Math.max(0, Math.min(1, 0.5 + support / (2 * ROUTE_VOTE_SWING)));

/**
 * The odds the house grants this road the bill. Before the house, what its
 * support says, moved by everyone's work on it; otherwise where a claim would
 * start: a friendly house, and for you your friends, people and agents there;
 * less for every baron who wants it himself.
 */
export function routeVoteOdds(state: RailGameState, billId: string, railroad: string): number {
  const ask = state.routeAsks?.[billId];
  if (ask && ask.railroad === railroad) return oddsFromSupport(askSupport(state, billId, ask));
  return startOdds(state, billId, railroad);
}

/** A claim's support, for a claim filed before support was kept. */
function askSupport(state: RailGameState, billId: string, ask: RouteAsk): number {
  return ask.support ?? supportFromOdds(startOdds(state, billId, ask.railroad));
}

function startOdds(state: RailGameState, billId: string, railroad: string): number {
  let p = 0.55 + 0.25 * effectiveMood(state, ROUTE_STATE);
  if (state.companies[railroad]?.controller === PLAYER || canManage(state, railroad)) {
    p += 0.15 * opinionIn(state, ROUTE_STATE) + 0.08 * Math.min(3, influence(state, ROUTE_STATE));
    if (lobbyPull(state) >= 1) p += 0.08;
    if (bossesIn(state, ROUTE_STATE).length) p += 0.05;
  } else p += 0.05;
  p -= RIVAL_OPPOSITION * rivalsFor(state, billId, railroad).length;
  return Math.max(0.1, Math.min(0.95, p));
}

/** Put a claim before the house, which votes on it in two months. Mutates the state; for you, the caller checks routeClaimProblem first. */
export function askRouteBill(state: RailGameState, billId: string, railroad: string, news: RailNews[], by?: string): void {
  const bill = routeBillById(billId)!;
  (state.routeAsks ??= {})[billId] = { railroad, filed: monthsOf(state), support: supportFromOdds(startOdds(state, billId, railroad)), monthsLeft: ROUTE_VOTE_MONTHS, ...(by ? { by } : {}) };
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  const against = rivalsFor(state, billId, railroad);
  news.push({ kind: 'politics', railroad, text: `The ${short} asks the ${ROUTE_STATE} legislature for the state's bonus on a line from ${routeBillTitle(state, bill)}, ${money(routeBonus(state, bill))}. The house votes in ${ROUTE_VOTE_MONTHS} months. Work it from the bill's tile under Politics.${against.length ? ` ${against.join(' and ')} will work against it.` : ''}` });
}

/** Why you can't make this move on the claim before the house now, or null. */
export function routeMoveProblem(state: RailGameState, billId: string, move: FederalMove): string | null {
  if (ROUTE_NO_MOVES.includes(move)) return 'Not on a bonus claim.';
  const ask = state.routeAsks?.[billId];
  if (!ask) return 'No claim on it before the house.';
  return billMoveProblem(state, ROUTE_STATE, { ...ask, support: askSupport(state, billId, ask) }, move);
}

/** Work the house on a claim before it, for it or against it, as on any bill. Mutates the state; the caller checks routeMoveProblem. */
export function routeMove(state: RailGameState, billId: string, move: FederalMove, side: 1 | -1, rng: Rng, news: RailNews[]): void {
  const ask = state.routeAsks![billId]!;
  ask.support = askSupport(state, billId, ask);
  const short = worldOf(state).network.railroads.get(ask.railroad)?.short ?? ask.railroad;
  applyBillMove(state, ROUTE_STATE, ask, `The ${short}'s claim on the ${routeBillTitle(state, routeBillById(billId)!)} bonus`, move, side, rng, news);
}

/** Grant every claim before the house at once, as though the members had all said aye. For tests. Mutates the state. */
export function grantRouteAsks(state: RailGameState, news: RailNews[] = []): RailGameState {
  for (const [billId, ask] of Object.entries(state.routeAsks ?? {})) claimRouteBill(state, billId, ask.railroad, news);
  delete state.routeAsks;
  return state;
}

/** The house votes on the claims whose time has come. Mutates the state. */
function routeVotes(state: RailGameState, news: RailNews[]): void {
  if (!state.routeAsks) return;
  const { network } = worldOf(state);
  for (const [billId, ask] of Object.entries(state.routeAsks)) {
    const bill = routeBillById(billId);
    const id = survivorOf(state, ask.railroad);
    if (!bill || !state.companies[id] || state.routeBills?.[billId] || state.routeBillsWithdrawn?.includes(billId)) {
      delete state.routeAsks[billId];
      continue;
    }
    ask.support = askSupport(state, billId, ask);
    // A member on your retainer leans the house your way: for your claim, against a baron's.
    if ((state.legislatures?.[ROUTE_STATE]?.lobbied ?? 0) > 0) ask.support = Math.max(-1, Math.min(1, ask.support + (canManage(state, id) ? 0.015 : -0.015)));
    ask.monthsLeft = ask.filed + ROUTE_VOTE_MONTHS - monthsOf(state);
    if (ask.monthsLeft > 0) continue;
    delete state.routeAsks[billId];
    if (ask.support + (hash(`${state.seed}|routeVote|${billId}|${ask.filed}|${id}`) - 0.5) * 2 * ROUTE_VOTE_SWING > 0) claimRouteBill(state, billId, id, news);
    else {
      (state.routeRefused ??= {})[`${id}|${billId}`] = monthsOf(state) + ROUTE_RETRY_MONTHS;
      const against = rivalsFor(state, billId, id);
      news.push({ kind: 'politics', railroad: id, text: `The ${ROUTE_STATE} legislature refuses the ${network.railroads.get(id)?.short ?? id} the bonus for ${routeBillTitle(state, bill)}${against.length ? `, ${against.join(' and ')} having seen to it` : ''}. The bill stays open to any road that asks.` });
    }
  }
  if (!Object.keys(state.routeAsks).length) delete state.routeAsks;
}

/** Whether a road's track, or the route it means to build, reaches a town. */
function reaches(state: RailGameState, railroad: string, town: string): boolean {
  if (state.indiana?.schemes[railroad]?.route.includes(town)) return true;
  return !!worldOf(state).network.railroads.get(railroad)?.segments.some((s) => s.from === town || s.to === town);
}

/**
 * The barons go after the bills: each who has none in hand or before the
 * house asks for the one he wants (or, when it is gone, any still open) with
 * a road of his that reaches its towns, chartering one if he has none. Any
 * other baron whose road reaches a bill's town may now and then ask for it.
 * Mutates the state.
 */
function baronsAsk(state: RailGameState, news: RailNews[]): void {
  const open = openRouteBills(state);
  if (!open.length) return;
  const { scenario } = worldOf(state);
  const at = monthsOf(state);
  for (const b of scenario.barons) {
    if (!open.length) return;
    if (!baronActive(state, b)) continue;
    const his = (id: string) => state.companies[id]?.controller === b.id;
    if (Object.values(state.routeBills ?? {}).some((c) => c.status === 'building' && his(c.railroad))) continue;
    if (Object.values(state.routeAsks ?? {}).some((a) => his(a.railroad))) continue;
    const roads = Object.keys(state.companies).filter(his);
    const touching = (bill: RouteBill) => roads.find((id) => (reaches(state, id, bill.from) || reaches(state, id, bill.to)) && (state.routeRefused?.[`${id}|${bill.id}`] ?? 0) <= at);
    const roll = hash(`${state.seed}|routeAsk|${b.id}|${at}`);
    let bill: RouteBill | undefined;
    let road: string | undefined;
    if (b.aims?.bill) {
      if (roll >= BARON_ASK_CHANCE) continue;
      // The bill he wants, or failing that the nearest thing to it still open.
      bill = open.find((x) => x.id === b.aims!.bill) ?? open.find((x) => touching(x)) ?? open[Math.floor(hash(`${state.seed}|routeAskPick|${b.id}|${at}`) * open.length)];
      if (!bill) continue;
      road = touching(bill);
      // A road the house turned down waits; a man without one charters one.
      if (!road && roads.some((id) => (state.routeRefused?.[`${id}|${bill!.id}`] ?? 0) > at)) continue;
      road ??= foundForBill(state, b, bill.from, bill.to, news) ?? undefined;
    } else {
      if (roll >= OPPORTUNE_ASK_CHANCE) continue;
      bill = open.find((x) => touching(x));
      road = bill && touching(bill);
    }
    if (!bill || !road) continue;
    askRouteBill(state, bill.id, road, news, b.id);
    open.splice(open.indexOf(bill), 1);
  }
}

/** File the claim and pay the first third: the house has voted it. Mutates the state. */
export function claimRouteBill(state: RailGameState, billId: string, railroad: string, news: RailNews[]): void {
  const bill = routeBillById(billId)!;
  const total = routeBonus(state, bill);
  const claim: RouteClaim = { railroad, at: monthsOf(state), total, paid: 0, lines: linesOpened(state, railroad), status: 'building' };
  (state.routeBills ??= {})[billId] = claim;
  lend(state, claim, billId, installment(total, 1));
  const short = worldOf(state).network.railroads.get(railroad)?.short ?? railroad;
  news.push({ kind: 'politics', railroad, text: `The ${ROUTE_STATE} legislature votes the ${short} the state's bonus for a line from ${routeBillTitle(state, bill)}, ${money(total)} lent free of interest, ${money(installment(total, 1))} now. It must reach ${worldOf(state).network.cities.get(bill.to)?.name} within ${bill.months / 12} years.` });
}

/** The months a claim has left before its deadline. */
export function monthsLeft(state: RailGameState, billId: string): number {
  const claim = state.routeBills?.[billId];
  const bill = routeBillById(billId);
  return claim && bill ? claim.at + bill.months - monthsOf(state) : 0;
}

/** What the road has had of the bill so far. */
export function received(claim: RouteClaim): number {
  let s = 0;
  for (let k = 1; k <= claim.paid; k++) s += installment(claim.total, k);
  return s + (claim.pressed ?? 0);
}

/** What a stopped claim was promised and never paid. */
export const stillOwed = (claim: RouteClaim) => Math.max(0, claim.total - received(claim));

/** How hard your lobbyist can push in the state house: his reach there by his skill as a fixer. */
export function lobbyPull(state: RailGameState): number {
  const l = hired(state);
  return l ? reachIn(l, ROUTE_STATE) * l.fixer : 0;
}

/** The share of what is owed that pressing would get: more for more friends in the house. */
export function pressShare(state: RailGameState): number {
  const more = Math.max(0, influence(state, ROUTE_STATE) - PRESS_INFLUENCE);
  return Math.min(PRESS_SHARE_MAX, PRESS_SHARE_MIN + 0.2 * more + 0.25 * Math.max(0, lobbyPull(state) - PRESS_LOBBYIST));
}

/** What pressing would get now, to the thousand. */
export function pressAmount(state: RailGameState, claim: RouteClaim): number {
  return Math.round((stillOwed(claim) * pressShare(state)) / 1000) * 1000;
}

/** The things a press needs that you lack, for a tooltip; empty when you have them all. */
export function pressLacks(state: RailGameState): string[] {
  const out: string[] = [];
  if (lobbyPull(state) < PRESS_LOBBYIST) out.push(`A great lobbyist in ${ROUTE_STATE}`);
  if (!bossesIn(state, ROUTE_STATE).length) out.push(`A boss in ${ROUTE_STATE}`);
  if (influence(state, ROUTE_STATE) < PRESS_INFLUENCE) out.push(`More influence in ${ROUTE_STATE}`);
  return out;
}

/** Why you can't press the legislature on this bill now, or null. */
export function pressProblem(state: RailGameState, billId: string): string | null {
  const claim = state.routeBills?.[billId];
  if (!claim || claim.status !== 'stopped') return 'Nothing stopped to press for.';
  if (claim.pressed !== undefined) return 'Already pressed.';
  if (!canManage(state, claim.railroad)) return 'Not a road you run.';
  const lacks = pressLacks(state);
  if (lacks.length) return `Still needs ${lacks.join(', ').toLowerCase()}.`;
  if (pressAmount(state, claim) <= 0) return 'Nothing left owed.';
  return null;
}

/** Cajole the bankrupt legislature into paying part of what it promised, spending your friends there. Mutates the state; the caller checks pressProblem first. */
export function pressRouteBill(state: RailGameState, billId: string, news: RailNews[]): void {
  const claim = state.routeBills![billId]!;
  const bill = routeBillById(billId)!;
  const pay = pressAmount(state, claim);
  const c = state.companies[claim.railroad];
  if (c && pay > 0) {
    c.treasury += pay;
    c.bonds += pay;
    const issue = stateIssue(c, billId);
    if (issue) issue.amount += pay;
    else (c.issues ??= []).push({ bank: ROUTE_LENDER, lender: `${ROUTE_LENDER_NAME} (${billId})`, amount: pay, rate: 0, year: Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS, month: (claim.at % 12) + 1, sinking: 0 });
  }
  claim.pressed = pay;
  (state.lobbyInfluence ??= {})[ROUTE_STATE] = Math.max(0, influence(state, ROUTE_STATE) - PRESS_INFLUENCE);
  const short = worldOf(state).network.railroads.get(claim.railroad)?.short ?? claim.railroad;
  news.push({ kind: 'politics', railroad: claim.railroad, text: `Your friends in the ${ROUTE_STATE} house find ${money(pay)} in an empty treasury for the ${short}'s ${routeBillTitle(state, bill)} bonus. It is all the state will ever pay on it.` });
}

/** The state has defaulted: drop the open bills and stop paying on the claimed ones. Mutates the state. */
function bankruptBills(state: RailGameState, news: RailNews[]): void {
  const open = openRouteBillsBeforeDefault(state);
  const stopped: string[] = [];
  for (const [billId, claim] of Object.entries(state.routeBills ?? {})) {
    if (claim.status !== 'building') continue;
    claim.status = 'stopped';
    stopped.push(billId);
  }
  const asked = Object.keys(state.routeAsks ?? {});
  delete state.routeAsks;
  if (!open.length && !stopped.length && !asked.length) return;
  (state.routeBillsWithdrawn ??= []).push(...open.map((b) => b.id));
  news.push({ kind: 'politics', text: `The ${ROUTE_STATE} legislature, bankrupt, repeals its railroad bonus acts.${stopped.length ? ' Roads that claimed one keep what they were lent and owe it still, but will be paid nothing more.' : ''}` });
}

/** The bills that were open to a claim, ignoring the default. */
function openRouteBillsBeforeDefault(state: RailGameState): RouteBill[] {
  return ROUTE_BILLS.filter((b) => !state.routeBills?.[b.id] && !state.routeBillsWithdrawn?.includes(b.id));
}

/** A month of the route bills: installments for track opened and ends reached, forfeits for deadlines missed. Mutates the state. */
export function routeBillsMonth(state: RailGameState, news: RailNews[]): void {
  if (!hasRouteBills(state)) return;
  const { network } = worldOf(state);
  if (stateBroke(state)) {
    if (!state.routeBillsBroke) {
      state.routeBillsBroke = true;
      bankruptBills(state, news);
    }
    return;
  }
  // A bill nobody has claimed is withdrawn for good once any road joins its towns.
  for (const bill of ROUTE_BILLS) {
    if (state.routeBills?.[bill.id] || state.routeBillsWithdrawn?.includes(bill.id)) continue;
    const by = routeJoinedBy(state, bill);
    // A claim before the house is decided first: the road that asked may be the one that joined them.
    if (by && state.routeAsks?.[bill.id] && survivorOf(state, state.routeAsks[bill.id]!.railroad) === by) continue;
    if (!by) continue;
    (state.routeBillsWithdrawn ??= []).push(bill.id);
    news.push({ kind: 'politics', text: `The ${network.railroads.get(by)?.short ?? by} now joins ${routeBillTitle(state, bill)}, and the legislature repeals the bonus for that line.` });
  }
  routeVotes(state, news);
  baronsAsk(state, news);
  if (!state.routeBills) return;
  for (const [billId, claim] of Object.entries(state.routeBills)) {
    if (claim.status !== 'building') continue;
    const bill = routeBillById(billId);
    if (!bill) continue;
    // A road folded into another carries its bill with it.
    const id = survivorOf(state, claim.railroad);
    if (id !== claim.railroad) Object.assign(claim, { railroad: id, lines: linesOpened(state, id) });
    const c = state.companies[id];
    if (!c) continue;
    const short = network.railroads.get(id)?.short ?? id;
    const title = routeBillTitle(state, bill);
    const reached = joins(state, id, bill.from, bill.to);
    if (claim.paid < 2 && (reached || linesOpened(state, id) > claim.lines)) {
      lend(state, claim, billId, installment(claim.total, 2));
      news.push({ kind: 'politics', railroad: id, text: `The ${short} opens new track, and the state pays the second third of its ${title} bonus, ${money(installment(claim.total, 2))}.` });
    }
    if (reached) {
      lend(state, claim, billId, installment(claim.total, 3));
      claim.status = 'done';
      news.push({ kind: 'politics', railroad: id, text: `The ${short} joins ${title}. The state pays the last of its bonus, ${money(installment(claim.total, 3))}, and the ${money(claim.total)} falls due in ${Math.floor(claim.at / 12) + ROUTE_REPAY_YEARS}.` });
      continue;
    }
    if (monthsOf(state) >= claim.at + bill.months) {
      // The terms are broken: nothing more is paid, and what was paid is called in at once.
      claim.status = 'forfeit';
      const issue = stateIssue(c, billId);
      const owed = issue?.amount ?? 0;
      if (issue && owed > 0) {
        c.treasury -= owed;
        c.bonds = Math.max(0, c.bonds - owed);
        c.constructionBonds = Math.min(c.constructionBonds, c.bonds);
        issue.amount = 0;
        c.issues = c.issues!.filter((i) => i.amount > 0);
      }
      news.push({ kind: 'politics', railroad: id, text: `The ${short} has not reached ${network.cities.get(bill.to)?.name} in time. The state cancels its ${title} bonus and calls in the ${money(owed)} already lent, out of the road's treasury.` });
    }
  }
}
