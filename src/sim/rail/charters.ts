import { charterTrait, lobbyTrait } from './traits';
import type { Rng } from '../rng';
import type { Project } from './building';
import { PLAYER } from './control';
import { charterOddsPenalty } from './darkArts';
import { effectiveMood, LEGISLATURES } from './politics';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { offence, warrantIn } from './legal';

// Charters by state. A railroad chartered in a state may build anywhere in
// it; crossing into a new state takes that state's charter. A charter takes
// a few months, during which rivals fight it and you work the officials, or
// pay a lobbyist to. Charters are seldom refused outright: a weak case is
// held over for hearings, then passed with costly conditions.

export type Temper = 'venal' | 'ambitious' | 'principled';
export type Office = 'governor' | 'speaker' | 'chairman';

export interface Official {
  id: string;
  state: string;
  office: Office;
  name: string;
  temper: Temper;
}

export const OFFICE_TITLE: Record<Office, string> = {
  governor: 'Governor',
  speaker: 'Speaker of the House',
  chairman: 'Chairman, Railroad Committee',
};

/** Share of the legislature's price each office asks for a bribe. */
const OFFICE_PRICE: Record<Office, number> = { governor: 0.6, speaker: 0.4, chairman: 0.25 };

const people: [string, [string, Temper], [string, Temper], [string, Temper]][] = [
  ['New York', ['Ezra Whitcomb', 'ambitious'], ['Horace Van Wyck', 'venal'], ['Silas Burrell', 'venal']],
  ['Pennsylvania', ['Josiah Hartley Moore', 'ambitious'], ['Amos Kittredge', 'venal'], ['Daniel Rupp', 'ambitious']],
  ['Maryland', ['Thomas Calvert Hale', 'principled'], ['Ambrose Ridgely', 'ambitious'], ['Peregrine Lusby', 'venal']],
  ['West Virginia', ['Nathaniel Boggess', 'principled'], ['Jesse Vandal', 'venal'], ['Lemuel Hite', 'ambitious']],
  ['Ohio', ['Rutherford Glenn', 'principled'], ['Cyrus Hambleton', 'ambitious'], ['Erastus Pugh', 'venal']],
  ['Indiana', ['Oliver Pratt', 'ambitious'], ['Lucius Barbour', 'venal'], ['Wendell Shanks', 'venal']],
  ['Michigan', ['Henry Crane', 'principled'], ['Zachariah Ferris', 'ambitious'], ['Bela Cole', 'venal']],
  ['Illinois', ['Richard Ashby', 'ambitious'], ['Augustus Prentiss', 'venal'], ['Elihu Tandy', 'principled']],
  ['Missouri', ['Thomas Fenwick', 'ambitious'], ['Absalom Cheatham', 'venal'], ['Calvin Mudd', 'venal']],
];

export const OFFICIALS: Official[] = people.flatMap(([state, ...offices]) =>
  (['governor', 'speaker', 'chairman'] as const).map((office, i) => ({
    id: `${state.toLowerCase().replace(/\s+/g, '-')}-${office}`,
    state,
    office,
    name: offices[i]![0],
    temper: offices[i]![1],
  })),
);

/** The officials now in office in a state, after any elections. */
export function officialsOf(stateName: string, state?: RailGameState): Official[] {
  return OFFICIALS.filter((o) => o.state === stateName).map((o) => officialNow(o, state));
}

function officialNow(o: Official, state?: RailGameState): Official {
  const now = state?.officeholders?.[o.id];
  return now ? { ...o, ...now } : o;
}

export function officialById(state: RailGameState, id: string): Official | undefined {
  const o = OFFICIALS.find((x) => x.id === id);
  return o ? officialNow(o, state) : undefined;
}

export function officialPrice(o: Official): number {
  return Math.round(((LEGISLATURES[o.state]?.price ?? 50_000) * OFFICE_PRICE[o.office]) / 1000) * 1000;
}

/** States where a railroad may build: those it holds charters in, and those it already runs in. */
export function charteredStates(state: RailGameState, railroad: string): Set<string> {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const out = new Set(state.charters?.[railroad] ?? []);
  for (const s of rr?.segments ?? []) for (const c of [s.from, s.to]) out.add(network.cities.get(c)?.state ?? '');
  out.delete('');
  return out;
}

/** States a line from one city to another would need new charters in. */
export function chartersNeeded(state: RailGameState, railroad: string, from: string, to: string): string[] {
  const { network } = worldOf(state);
  const have = charteredStates(state, railroad);
  const want = [...new Set([from, to].map((c) => network.cities.get(c)?.state ?? ''))].filter(Boolean);
  return want.filter((s) => !have.has(s));
}

/** How the charter stands before the legislature: above 0 it passes. */
export function charterSupport(state: RailGameState, p: Project): number {
  const mine = (p.owner ?? PLAYER) === PLAYER;
  const states = p.states?.length ? p.states : [];
  let s = 0.3;
  for (const st of states) s += (effectiveMood(state, st) * 0.3) / states.length;
  if (states.some((st) => (state.legislatures?.[st]?.bought ?? 0) > 0)) s += mine ? 1 : -1;
  if (p.bribed === 'pass') s += 0.8;
  if (p.bribed === 'block') s -= 0.9;
  if (p.contested) s -= 0.35;
  s += (p.support ?? 0) - (p.opposition ?? 0);
  if (mine) s -= charterOddsPenalty(state) - charterTrait(state);
  if (mine && states.some((st) => warrantIn(state, st))) s -= 0.3;
  return s;
}

export function supportWord(s: number): string {
  if (s >= 0.6) return 'sure to pass';
  if (s >= 0.2) return 'likely to pass';
  if (s >= 0) return 'close';
  if (s >= -0.35) return 'in trouble: expect hearings and conditions';
  return 'facing defeat';
}

export type CharterOutcome = 'granted' | 'conditions' | 'delayed' | 'denied';

/** The legislature votes. Mutates the project: a delay adds months, conditions add cost. */
export function voteCharter(state: RailGameState, p: Project, rng: Rng): CharterOutcome {
  const s = charterSupport(state, p) + (rng.next() - 0.5) * 0.3;
  if (s >= 0) return 'granted';
  if (!p.delayed) {
    p.delayed = true;
    p.monthsLeft = 2;
    return 'delayed';
  }
  if (s >= -0.35) {
    p.cost += Math.round((p.cost * Math.min(0.25, 0.1 - s * 0.4)) / 1000) * 1000;
    return 'conditions';
  }
  return 'denied';
}

/** Grant the charters a project was waiting on. */
export function grantCharters(state: RailGameState, p: Project): void {
  if (!p.states?.length) return;
  const list = ((state.charters ??= {})[p.railroad] ??= []);
  for (const s of p.states) if (!list.includes(s)) list.push(s);
}

// Working the officials yourself.

export type OfficialMove = 'lobby' | 'cajole' | 'bribe';

export const MOVE_LABEL: Record<OfficialMove, string> = { lobby: 'Lobby', cajole: 'Cajole', bribe: 'Bribe' };

/** What a move does on each temper: support gained, or lost if negative. */
const MOVE_EFFECT: Record<OfficialMove, Record<Temper, number>> = {
  lobby: { venal: 0.1, ambitious: 0.15, principled: 0.15 },
  cajole: { venal: 0.1, ambitious: 0.25, principled: 0.05 },
  bribe: { venal: 0.45, ambitious: 0.3, principled: -0.2 },
};

export const BRIBE_NOTORIETY = 4;
export const EXPOSED_NOTORIETY = 10;
/** Cajoling promises a depot or a spur in the official's district: it adds this share to the cost of the line. */
export const CAJOLE_COST = 0.03;

export function moveCost(o: Official, move: OfficialMove): number {
  if (move === 'bribe') return officialPrice(o);
  if (move === 'lobby') return Math.round((officialPrice(o) * 0.25) / 1000) * 1000;
  return 0;
}

export function officialProblem(state: RailGameState, projectId: string, officialId: string, move: OfficialMove): string | null {
  const p = state.projects.find((x) => x.id === projectId);
  const o = officialById(state, officialId);
  if (!p || !o || (p.owner ?? PLAYER) !== PLAYER || p.stage !== 'charter') return 'No charter before that legislature.';
  if (!(p.states ?? []).includes(o.state)) return 'That official has no say in this charter.';
  if ((p.worked ?? []).includes(o.id)) return 'You have already seen to this one.';
  if (warrantIn(state, o.state)) return `There is a warrant for your arrest in ${o.state}.`;
  if (state.cash < moveCost(o, move)) return 'You do not have the cash.';
  return null;
}

/** Make a move on an official. Mutates the state; the caller checks officialProblem first. */
export function workOfficial(state: RailGameState, projectId: string, officialId: string, move: OfficialMove, news: RailNews[], rng?: Rng): void {
  const p = state.projects.find((x) => x.id === projectId)!;
  const o = officialById(state, officialId)!;
  const who = `${OFFICE_TITLE[o.office]} ${o.name}`;
  state.cash -= moveCost(o, move);
  (p.worked ??= []).push(o.id);
  const effect = MOVE_EFFECT[move][o.temper];
  p.support = (p.support ?? 0) + effect;
  if (move === 'cajole') p.cost += Math.round((p.cost * CAJOLE_COST) / 1000) * 1000;
  if (move === 'bribe') {
    if (effect < 0) {
      state.notoriety = Math.min(100, state.notoriety + EXPOSED_NOTORIETY);
      news.push({ kind: 'scandal', text: `${who} of ${o.state} refuses your envelope and reads the offer into the record. The papers have it by morning.` });
      if (rng) offence(state, rng, news, { states: [o.state], severity: 0.6, cause: 'attempted bribery' });
    } else {
      state.notoriety = Math.min(100, state.notoriety + BRIBE_NOTORIETY);
      news.push({ kind: 'politics', text: `${who} of ${o.state} pockets the money and promises his friends.` });
    }
  } else if (move === 'cajole') {
    news.push({ kind: 'politics', text: `${who} of ${o.state} will help, once the line promises a depot in his district.` });
  } else {
    news.push({ kind: 'politics', text: `You call on ${who} of ${o.state} and make the case for the line.` });
  }
}

// A lobbyist on a budget works every charter you have pending.

export type LobbyTier = 'modest' | 'generous' | 'lavish';

export const LOBBY_TIERS: Record<LobbyTier, { label: string; monthly: number; lift: number; risk: number }> = {
  modest: { label: 'Modest', monthly: 3_000, lift: 0.04, risk: 0 },
  generous: { label: 'Generous', monthly: 8_000, lift: 0.09, risk: 0.02 },
  lavish: { label: 'Lavish', monthly: 20_000, lift: 0.18, risk: 0.06 },
};

export const LOBBYIST_NAME = 'Sam Ward';

/** How hard the lobbyist works a state: the share of his budget it gets. */
export type LobbyPriority = 'high' | 'normal' | 'low';
export const PRIORITY_WEIGHT: Record<LobbyPriority, number> = { high: 3, normal: 2, low: 1 };
export const PRIORITY_LABEL: Record<LobbyPriority, string> = { high: 'First call', normal: 'Steady', low: 'When he can' };

export interface LobbyTarget {
  state: string;
  priority: LobbyPriority;
}

/** Special errands, paid for up front and carried out the next month. */
export type LobbyOrderKind = 'blockCharter' | 'buyJudges' | 'stallGranger';

export interface LobbyOrder {
  kind: LobbyOrderKind;
  state: string;
  /** For blockCharter: the rival's charter. */
  project?: string;
  /** The odds he had when he took the money. */
  odds: number;
}

export const ORDERS: Record<LobbyOrderKind, { label: string; share: number; exposure: number; notoriety: number }> = {
  blockCharter: { label: 'Buy votes against a rival charter', share: 0.5, exposure: 0.15, notoriety: 8 },
  buyJudges: { label: 'Buy the judges', share: 0.6, exposure: 0.2, notoriety: 10 },
  stallGranger: { label: 'Keep a Granger law off the floor', share: 0.4, exposure: 0.12, notoriety: 6 },
};

/** Odds an errand comes off, by the lobbyist's budget: a well-paid man has better friends. */
export const ORDER_ODDS: Record<LobbyTier, number> = { modest: 0.55, generous: 0.7, lavish: 0.85 };
export const JUDGE_MONTHS = 24;
export const STALL_MONTHS = 12;
/** A charter the lobbyist bought votes against loses this much support. */
export const BLOCK_OPPOSITION = 0.6;

/** The states he works, and how hard: what you set, or else the states your pending charters need. */
export function lobbyTargets(state: RailGameState): LobbyTarget[] {
  if (state.lobbyPlan) return state.lobbyPlan.filter((t) => LEGISLATURES[t.state]);
  const pending = state.projects.filter((p) => (p.owner ?? PLAYER) === PLAYER && p.stage === 'charter');
  return [...new Set(pending.flatMap((p) => p.states ?? []))].map((s) => ({ state: s, priority: 'normal' as const }));
}

/** Each target's share of the budget, from 0 to 1. */
export function lobbyShares(state: RailGameState): Map<string, number> {
  const targets = lobbyTargets(state).filter((t) => !warrantIn(state, t.state));
  const total = targets.reduce((s, t) => s + PRIORITY_WEIGHT[t.priority], 0);
  return new Map(targets.map((t) => [t.state, total ? PRIORITY_WEIGHT[t.priority] / total : 0]));
}

/** How much a month of his money lifts a state's mood. Big legislatures cost more to move. */
export function moodLift(tier: LobbyTier, share: number, stateName: string): number {
  return LOBBY_TIERS[tier].lift * share * 0.5 * (60_000 / (LEGISLATURES[stateName]?.price ?? 60_000));
}

export function orderCost(o: { kind: LobbyOrderKind; state: string }): number {
  return Math.round(((LEGISLATURES[o.state]?.price ?? 50_000) * ORDERS[o.kind].share) / 1000) * 1000;
}

export function orderProblem(state: RailGameState, o: { kind: LobbyOrderKind; state: string; project?: string }): string | null {
  if (!state.lobbyist) return `Put ${LOBBYIST_NAME} on a budget first.`;
  const info = LEGISLATURES[o.state];
  if (!info || o.state === 'Congress') return 'Choose a state.';
  if (warrantIn(state, o.state)) return `There is a warrant for your arrest in ${o.state}.`;
  if ((state.lobbyOrders ?? []).some((x) => x.kind === o.kind && x.state === o.state && x.project === o.project)) return 'He is already on it.';
  if (o.kind === 'blockCharter') {
    const p = state.projects.find((x) => x.id === o.project);
    if (!p || p.stage !== 'charter' || (p.owner ?? PLAYER) === PLAYER) return 'Choose a rival charter before the legislature.';
    if (!(p.states ?? []).includes(o.state)) return 'That legislature has no say in it.';
    if (p.bribed === 'block' || (p.blocked ?? []).includes(o.state)) return 'The votes are already bought.';
  }
  if (o.kind === 'buyJudges' && (state.judges?.[o.state] ?? 0) > 0) return `The ${o.state} bench is already yours.`;
  if (o.kind === 'stallGranger') {
    if (!info.granger) return 'There is no Granger movement there.';
    if (state.legislatures?.[o.state]?.granger) return 'The Granger law has passed; only a friendlier legislature can repeal it.';
    if ((state.legislatures?.[o.state]?.stalled ?? 0) > 0) return 'The bill is already buried in committee.';
  }
  if (state.cash < orderCost(o)) return `It takes ${formatMoney(orderCost(o))}.`;
  return null;
}

const formatMoney = (n: number) => `$${n.toLocaleString('en-US')}`;

/** Give him an errand: the money goes now, the work next month. Mutates the state; the caller checks orderProblem first. */
export function placeOrder(state: RailGameState, o: { kind: LobbyOrderKind; state: string; project?: string }): void {
  state.cash -= orderCost(o);
  (state.lobbyOrders ??= []).push({ ...o, odds: ORDER_ODDS[state.lobbyist!] });
}

/** The lobbyist spends his budget across the states you gave him, runs his errands, and now and then is caught at it. Mutates the state. */
export function lobbyistMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  runOrders(state, rng, news);
  const tier = state.lobbyist;
  if (!tier) return;
  const t = LOBBY_TIERS[tier];
  if (state.cash < t.monthly) {
    state.lobbyist = undefined;
    news.push({ kind: 'politics', text: `${LOBBYIST_NAME} goes unpaid and takes his dinners elsewhere.` });
    return;
  }
  state.cash -= t.monthly;
  const shares = lobbyShares(state);
  for (const [st, w] of shares) {
    const l = state.legislatures?.[st];
    if (l) l.mood = Math.min(1, l.mood + moodLift(tier, w, st) * lobbyTrait(state));
  }
  const pending = state.projects.filter((p) => (p.owner ?? PLAYER) === PLAYER && p.stage === 'charter');
  for (const p of pending) {
    const w = (p.states ?? []).reduce((s, st) => s + (shares.get(st) ?? 0), 0);
    p.support = (p.support ?? 0) + t.lift * Math.min(1, w) * lobbyTrait(state);
  }
  if (shares.size && t.risk > 0 && rng.chance(t.risk)) {
    let r = rng.next();
    let caught = [...shares.keys()][0]!;
    for (const [st, w] of shares) {
      caught = st;
      if ((r -= w) <= 0) break;
    }
    state.notoriety = Math.min(100, state.notoriety + (tier === 'lavish' ? 10 : 5));
    const l = state.legislatures?.[caught];
    if (l) l.mood = Math.max(-1, l.mood - 0.15);
    for (const p of pending) if ((p.states ?? []).includes(caught)) p.support = (p.support ?? 0) - 0.2;
    news.push({ kind: 'scandal', text: `A committee clerk in ${caught} talks: ${LOBBYIST_NAME} has been paying legislators' hotel bills on your account. The opposition makes a speech of it.` });
    offence(state, rng, news, { states: [caught], severity: 0.2, cause: 'corrupting the legislature' });
  }
}

function runOrders(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const orders = state.lobbyOrders ?? [];
  if (!orders.length) return;
  state.lobbyOrders = [];
  const { network } = worldOf(state);
  for (const o of orders) {
    const spec = ORDERS[o.kind];
    const ok = rng.chance(o.odds);
    if (o.kind === 'blockCharter') {
      const p = state.projects.find((x) => x.id === o.project);
      if (!p || p.stage !== 'charter') {
        news.push({ kind: 'politics', text: `The charter ${LOBBYIST_NAME} was to fight is already decided. He keeps the money for next time, he says.` });
      } else {
        const rr = network.railroads.get(p.railroad);
        if (ok) {
          p.opposition = (p.opposition ?? 0) + BLOCK_OPPOSITION;
          (p.blocked ??= []).push(o.state);
          news.push({ kind: 'politics', text: `${LOBBYIST_NAME} has the votes in ${o.state}: the ${rr?.short ?? 'rival'} charter will find the committee room cold.` });
        } else {
          news.push({ kind: 'politics', text: `${LOBBYIST_NAME} could not buy enough of the ${o.state} members to stop the ${rr?.short ?? 'rival'} charter. Someone outbid him.` });
        }
      }
    } else if (o.kind === 'buyJudges') {
      if (ok) {
        (state.judges ??= {})[o.state] = JUDGE_MONTHS;
        news.push({ kind: 'politics', text: `The ${o.state} bench is friendly now. Warrants there will be hard to swear out against you, and suits easier to win, for two years.` });
      } else {
        news.push({ kind: 'politics', text: `The ${o.state} judges take ${LOBBYIST_NAME}'s dinners but not his envelopes.` });
      }
    } else {
      const l = state.legislatures?.[o.state];
      if (ok && l) {
        l.stalled = STALL_MONTHS;
        news.push({ kind: 'politics', text: `The Granger bill in ${o.state} goes to a committee that never meets. It is safe for a year.` });
      } else {
        news.push({ kind: 'politics', text: `The Grange men in ${o.state} will not be bought. ${LOBBYIST_NAME} comes back with nothing.` });
      }
    }
    if (rng.chance(spec.exposure)) {
      state.notoriety = Math.min(100, state.notoriety + spec.notoriety);
      news.push({ kind: 'scandal', text: `The papers have it: ${LOBBYIST_NAME}, acting for you, ${o.kind === 'buyJudges' ? 'has been buying judges' : o.kind === 'stallGranger' ? 'paid members to bury the Granger bill' : 'paid members to vote down a rival charter'} in ${o.state}.` });
      offence(state, rng, news, { states: [o.state], severity: o.kind === 'buyJudges' ? 0.5 : 0.35, cause: o.kind === 'buyJudges' ? 'corrupting the courts' : 'corrupting the legislature' });
      if (o.kind === 'buyJudges' && state.judges?.[o.state]) delete state.judges[o.state];
    }
  }
}

/** The bought judges serve out their time. Mutates the state. */
export function judgesMonth(state: RailGameState): void {
  for (const [st, m] of Object.entries(state.judges ?? {})) {
    if (m <= 1) delete state.judges![st];
    else state.judges![st] = m - 1;
  }
  for (const l of Object.values(state.legislatures ?? {})) if ((l.stalled ?? 0) > 0) l.stalled! -= 1;
}
