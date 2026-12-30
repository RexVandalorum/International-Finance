import { strategicBuy, type StrategicReview } from './strategicTrades';
import { priced } from './prices';
import { dirtPenalty } from './agentJobs';
import { disaffection } from './directorLoans';
import { loyaltyTrait } from './traits';
import type { CompanyState, RailGameState, RailNews } from './railGame';
import type { RailScenario } from './types';
import { crownBacks, crownPrefersYou } from './crownStock';
import { depositVotes } from './greatBanks';
import { barred, loyaltyPenalty } from './darkArts';
import { smearPenalty } from './press';
import { paidInCapital } from './legal';

// Who runs each railroad. Shares carry votes; the board is elected at each
// company's annual meeting. The controlling baron (or the sitting board) votes
// its block for the management, and the public shareholders who turn up mostly
// follow the management unless the line is doing badly or a challenger has
// canvassed them. Anyone with a majority of the shares can call a special
// meeting and take the chair at once.

export const PLAYER = 'player';
/** The sitting directors of a line with no baron behind it. */
export const BOARD = 'board';
/** The government that owns a state railroad: not a board that can be bought, nor a baron who can be beaten (crown.ts). */
export const CROWN = 'crown';

/** Share of the public's shares voted at a meeting. */
export const PUBLIC_TURNOUT = 0.6;
/** Share of the public's votes that go to the sitting management. */
export const MANAGEMENT_LOYALTY = 0.8;
/** How much loyalty a line loses when it pays no dividend or earns under $1 a share. */
export const POOR_RESULTS_PENALTY = 0.25;
/** How far a canvass swings the public towards the challenger. */
export const CANVASS_SWING = 0.2;
/** A canvass costs this much for every share in public hands. */
export const CANVASS_COST_PER_SHARE = 0.5;
/** Lawyers and printing for a slate of directors. */
export const STAND_COST = 5_000;
/** You must hold this share of the stock to put up a slate. */
export const MIN_STAKE_TO_STAND = 0.05;
/** Loyalty a president loses for holding none of his own road; it shrinks to nothing as his stake reaches ABSENTEE_STAKE. */
export const ABSENTEE_PENALTY = 0.3;
export const ABSENTEE_STAKE = 0.2;
/** Loyalty lost for each share of the road's paid-in capital your firms have taken from it. */
export const LOOT_WEIGHT = 5;
/** The most loyalty what you took can cost you. */
export const LOOT_MAX = 0.45;
/** Share of the tally the shareholders forget at each annual meeting. */
export const LOOT_FADE = 0.4;
/** Loot, as a share of paid-in capital, that sets the shareholders organising a committee against you. */
export const COMMITTEE_LOOT = 0.02;
/** The longest the shareholders of a road you chartered leave you the chair, from the charter. */
export const FOUNDER_GRACE_MONTHS = 36;
/** Months of running trains the shareholders give a founder before they judge him on the road's earnings. */
export const FOUNDER_TRIAL_MONTHS = 12;
/** The least of a road you chartered you must keep to hold the founders' grace: the founding minimum. */
export const FOUNDER_GRACE_STAKE = 0.05;

/** A baron starts buying to defend his line once you hold this share of it. */
export const DEFENSE_TRIGGER = 0.1;
/** The most a baron buys in one month, as a share of the stock. */
export const DEFENSE_PACE = 0.02;

export type Maintenance = 'defer' | 'normal' | 'improve';
export const UPKEEP_FOR: Record<Maintenance, number> = { defer: 0.5, normal: 1, improve: 1.6 };

/** Running costs rise as the track and engines wear out. */
export function conditionCost(condition: number): number {
  return 1 + 0.6 * (0.75 - condition);
}

/** One month of wear or repair under a maintenance policy. */
export function nextCondition(condition: number, policy: Maintenance): number {
  if (policy === 'defer') return Math.max(0.2, condition - 0.01);
  if (policy === 'improve') return Math.min(1, condition + 0.008);
  // Ordinary upkeep slowly brings a line back to fair order, but no further.
  return condition < 0.75 ? Math.min(0.75, condition + 0.003) : Math.max(0.75, condition - 0.002);
}

export function blockHeld(c: CompanyState): number {
  return Object.values(c.stakes).reduce((s, n) => s + n, 0);
}

/** Shares neither you nor an insider holds. */
export function publicShares(state: RailGameState, id: string): number {
  const c = state.companies[id]!;
  return Math.max(0, c.shares - blockHeld(c) - (state.holdings[id] ?? 0) - (state.shell && !state.shell.exposed ? state.shell.stock?.[id] ?? 0 : 0));
}

export function poorResults(c: CompanyState): boolean {
  const recent = c.results.slice(-12);
  const net = recent.reduce((s, r) => s + r.net, 0);
  return c.dividend === 0 || net / c.shares < 1;
}

/** Loyalty the public holds back from a president with little or no stock of his own in the road. */
export function absenteePenalty(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER) return 0;
  const stake = (state.holdings[id] ?? 0) / Math.max(1, c.shares);
  return ABSENTEE_PENALTY * Math.max(0, 1 - stake / ABSENTEE_STAKE);
}

/** What you have taken out of a road through your own firms, as a share of its paid-in capital. */
export function lootShare(state: RailGameState, id: string): number {
  const c = state.companies[id];
  if (!c || !c.looted) return 0;
  return c.looted / Math.max(1, paidInCapital(state, id));
}

/** Loyalty the public holds back from a president whose firms have milked, rebated or overcharged the road. */
export function lootPenalty(state: RailGameState, id: string): number {
  return Math.min(LOOT_MAX, lootShare(state, id) * LOOT_WEIGHT);
}

/** Book money one of your firms took out of a road: milking, the construction ring's margin, rebates to your works. Mutates the state. */
export function noteLoot(state: RailGameState, id: string, amount: number): void {
  const c = state.companies[id];
  if (c && amount > 0) c.looted = (c.looted ?? 0) + amount;
}

/** Month count, for reckoning the founders' grace. */
const monthNo = (year: number, month: number) => year * 12 + month - 1;

/**
 * The last month (as year × 12 + month − 1) the shareholders of a road you chartered will leave you
 * the chair whatever the vote: while its first line is building and through its first year of trains,
 * never more than three years from the charter. Null when there is no grace: not your road, not one you
 * founded, too little of it left in your hands, or your firms caught bleeding it.
 */
export function founderGraceUntil(state: RailGameState, id: string): number | null {
  const c = state.companies[id];
  if (!c || !c.founded || c.controller !== PLAYER) return null;
  if ((state.holdings[id] ?? 0) < c.shares * FOUNDER_GRACE_STAKE) return null;
  if (lootShare(state, id) >= COMMITTEE_LOOT) return null;
  const at = c.charteredAt ?? monthNo(state.founded.find((f) => f.id === id)?.chartered ?? state.year, 1);
  const now = monthNo(state.year, state.month);
  const cap = at + FOUNDER_GRACE_MONTHS - 1;
  // Building, the trial lasts until the cap; once trains run, a year of them or the cap, whichever comes first.
  const until = c.openMonths === undefined ? cap : Math.min(cap, now + FOUNDER_TRIAL_MONTHS - 1 - c.openMonths);
  return now <= until ? until : null;
}

/** Whether the shareholders leave you the chair of a road you chartered this month, however they vote. */
export function founderGrace(state: RailGameState, id: string): boolean {
  return founderGraceUntil(state, id) !== null;
}

/** Why the public is cooling on your management, for a tooltip. */
export function loyaltyReasons(state: RailGameState, id: string): string[] {
  const c = state.companies[id];
  if (!c || c.controller !== PLAYER) return [];
  const out: string[] = [];
  if (poorResults(c)) out.push('the road pays nothing');
  if (absenteePenalty(state, id) > 0.01) out.push('you hold little of its stock');
  if (lootPenalty(state, id) > 0.01) out.push('your firms have been taking its money');
  if (disaffection(c) > 0.01) out.push('your loans to it');
  if (loyaltyPenalty(state) > 0) out.push('your name');
  return out;
}

export interface VoteCount {
  /** Votes for the sitting management. */
  management: number;
  /** Votes for the challenger: you when you hold a slate, otherwise whoever opposes you. */
  challenger: number;
  /** Who would hold the chair after a meeting held now. */
  winner: 'management' | 'challenger';
  loyalty: number;
  publicVotes: number;
  /** Whether you are the challenger in this count. */
  playerChallenging: boolean;
  /** The shareholders of a road you chartered leave you the chair however the count goes. */
  grace?: boolean;
}

/** No one's shares carry a vote: Morgan's trustees hold every one of them until their term is up (morgan.ts), or a state owns the road (crown.ts) or runs it (crownStock.ts). */
export function inTrust(state: Pick<RailGameState, 'year' | 'month'>, c: CompanyState): boolean {
  return !!c.crown || !!c.managed || (c.trust !== undefined && state.year * 12 + state.month - 1 < c.trust);
}

/** Whether a court that broke up a man's roads still keeps him out of this one's chair (monopolies.ts). */
export function partedFrom(state: Pick<RailGameState, 'year' | 'month' | 'parted'>, road: string, who: string): boolean {
  const p = state.parted?.[road];
  return !!p && p.who === who && state.year * 12 + state.month - 1 < p.until;
}

/** How a meeting held today would go. */
export function countVotes(state: RailGameState, id: string): VoteCount {
  const c = state.companies[id]!;
  if (inTrust(state, c)) return { management: c.shares, challenger: 0, winner: 'management', loyalty: 1, publicVotes: 0, playerChallenging: false };
  const ban = barred(c);
  // A court order keeps the enjoined holder's shares out of the vote.
  const mine = ban === PLAYER ? 0 : state.holdings[id] ?? 0;
  const publicVotes = publicShares(state, id) * PUBLIC_TURNOUT;
  let loyalty = MANAGEMENT_LOYALTY - (poorResults(c) ? POOR_RESULTS_PENALTY : 0);
  // The Crown votes its shares as Berlin feels about you.
  const royal = c.stakes[CROWN] ?? 0;
  const block = blockHeld(c) - royal - (ban && ban !== PLAYER ? c.stakes[ban] ?? 0 : 0);
  if (c.controller === PLAYER) {
    // You are the management; the old insiders vote against you. A notorious president loses the public.
    loyalty -= loyaltyPenalty(state) - loyaltyTrait(state);
    // Shareholders who watched you lend to the road on your own terms remember it.
    loyalty -= disaffection(c);
    // Nobody trusts a president with no money in the road, still less one whose firms have been bleeding it.
    loyalty -= absenteePenalty(state, id) + lootPenalty(state, id);
    if (c.canvassed) loyalty = Math.min(0.95, loyalty + CANVASS_SWING);
    // A baron's agents have been round the shareholders against you.
    if (c.rivalCanvass) loyalty -= CANVASS_SWING;
    loyalty = Math.max(0.05, Math.min(0.95, loyalty));
    const friendly = royal > 0 && crownBacks(state);
    // Shares left with your house bank are voted by the bank, whatever their owners think of you.
    const bank = depositVotes(state, id);
    const deposited = bank ? publicVotes * bank.part : 0;
    const management = mine + (publicVotes - deposited) * loyalty + (bank?.friendly ? deposited : 0) + (friendly ? royal : 0);
    const challenger = block + (publicVotes - deposited) * (1 - loyalty) + (bank && !bank.friendly ? deposited : 0) + (friendly ? 0 : royal);
    // A road you have just chartered is given time to build and run before its shareholders judge you.
    const grace = founderGrace(state, id);
    return { management, challenger, winner: challenger > management && !grace ? 'challenger' : 'management', loyalty, publicVotes, playerChallenging: false, ...(grace ? { grace } : {}) };
  }
  if (c.canvassed) loyalty -= CANVASS_SWING;
  // The baron in the chair has canvassed to hold it.
  if (c.rivalCanvass && c.rivalCanvass === c.controller) loyalty += CANVASS_SWING;
  loyalty -= smearPenalty(state, c.controller) + dirtPenalty(state, c.controller);
  loyalty += loyaltyPenalty(state) - (c.challenge ? loyaltyTrait(state) : 0);
  loyalty = Math.max(0.1, Math.min(0.95, loyalty));
  const swayed = royal > 0 && c.challenge && crownPrefersYou(state);
  const management = block + publicVotes * loyalty + (swayed ? 0 : royal);
  const challenger = (c.challenge ? mine + publicVotes * (1 - loyalty) : mine) + (swayed ? royal : 0);
  return { management, challenger, winner: challenger > management ? 'challenger' : 'management', loyalty, publicVotes, playerChallenging: true };
}

export function canStand(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  if (!c || c.controller === PLAYER || c.challenge || c.receivership > 0 || state.finished || inTrust(state, c) || partedFrom(state, id, PLAYER)) return false;
  return (state.holdings[id] ?? 0) >= c.shares * MIN_STAKE_TO_STAND && state.cash >= priced(state, STAND_COST);
}

/** The stake a board will hear: the same as the one that lets you put up directors. */
const HEARD_STAKE = 0.05;

export function canvassCost(state: RailGameState, id: string): number {
  return Math.round(publicShares(state, id) * CANVASS_COST_PER_SHARE);
}

export function canCanvass(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  if (!c || c.canvassed || state.finished || c.receivership > 0 || state.cash < canvassCost(state, id)) return false;
  // With a slate standing, at any time; otherwise while the meeting sits, by anyone the board will hear.
  const heard = c.controller === PLAYER || (state.holdings[id] ?? 0) >= c.shares * HEARD_STAKE;
  // Once the shareholders have voted, their proxies are spent.
  if (c.meetingMonth === state.month && c.motions?.year === state.year && c.motions.done.includes('vote')) return false;
  return !!c.challenge || (c.meetingMonth === state.month && heard);
}

export function canTakeControl(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && c.controller !== PLAYER && c.receivership === 0 && !inTrust(state, c) && !partedFrom(state, id, PLAYER) && !state.finished && (state.holdings[id] ?? 0) > c.shares / 2;
}

/** Name of whoever controls a line, for the news. */
export function controllerName(scenario: RailScenario, controller: string | null): string {
  if (controller === PLAYER) return 'you';
  if (!controller || controller === BOARD) return 'its board';
  if (controller === CROWN) return 'the state';
  // A company's name takes a small article inside a sentence.
  return scenario.barons.find((b) => b.id === controller)?.name.replace(/^The /, 'the ') ?? 'its board';
}

/** Railroads you control. */
export function controlledBy(state: RailGameState, who: string): string[] {
  return Object.entries(state.companies).filter(([, c]) => c.controller === who).map(([id]) => id);
}

/** The biggest block of a road in the hands of anyone but the baron who runs it, and whose: yours, or another baron's. */
export function outsideBlock(state: RailGameState, id: string): { shares: number; who: string } {
  const c = state.companies[id]!;
  const rival = Object.entries(c.stakes).filter(([k]) => k !== c.controller && k !== BOARD && k !== CROWN).sort((a, b) => b[1] - a[1])[0];
  const mine = state.holdings[id] ?? 0;
  return mine >= (rival?.[1] ?? 0) ? { shares: mine, who: PLAYER } : { shares: rival![1], who: rival![0] };
}

/** Barons buy shares when you or a rival build a stake in one of their lines. Mutates the state. */
export function defendLines(state: RailGameState, scenario: RailScenario, news: RailNews[], buy?: (id: string, shares: number) => number, review?: StrategicReview): void {
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    const baron = c.controller;
    if (!baron || baron === PLAYER || baron === BOARD || baron === CROWN || c.receivership > 0 || (review && !review.active.has(baron))) continue;
    // The biggest outside holder: you, or another baron.
    const { shares: threat, who } = outsideBlock(state, rr.id);
    if (threat < c.shares * DEFENSE_TRIGGER) continue;
    const held = c.stakes[baron] ?? 0;
    const wanted = threat + c.shares * 0.05 - held;
    if (wanted <= 0) continue;
    const cash = state.baronCash[baron] ?? 0;
    const desired = Math.floor(Math.min(wanted, c.shares * DEFENSE_PACE, publicShares(state, rr.id) * 0.5, cash / (c.price * 1.05)));
    if (desired < 10) continue;
    const shares = review ? strategicBuy(state, review, baron, rr.id, 'defense', desired) : desired;
    if (!shares) continue;
    if (!review) {
      const cost = buy!(rr.id, shares);
      state.baronCash[baron] = cash - cost;
      c.stakes[baron] = held + shares;
    }
    if (!c.defending) {
      c.defending = true;
      const against = who === PLAYER ? 'your raid' : `${controllerName(scenario, who)}`;
      news.push({ kind: 'control', text: `${controllerName(scenario, baron).replace(/^t/, 'T')} is buying ${rr.short} shares to hold off ${against}.` });
    }
  }
}
