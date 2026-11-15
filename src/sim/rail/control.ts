import { loyaltyTrait } from './traits';
import type { CompanyState, RailGameState, RailNews } from './railGame';
import type { RailScenario } from './types';
import { barred, loyaltyPenalty } from './darkArts';
import { smearPenalty } from './press';

// Who runs each railroad. Shares carry votes; the board is elected at each
// company's annual meeting. The controlling baron (or the sitting board) votes
// its block for the management, and the public shareholders who turn up mostly
// follow the management unless the line is doing badly or a challenger has
// canvassed them. Anyone with a majority of the shares can call a special
// meeting and take the chair at once.

export const PLAYER = 'player';
/** The sitting directors of a line with no baron behind it. */
export const BOARD = 'board';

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
}

/** How a meeting held today would go. */
export function countVotes(state: RailGameState, id: string): VoteCount {
  const c = state.companies[id]!;
  const ban = barred(c);
  // A court order keeps the enjoined holder's shares out of the vote.
  const mine = ban === PLAYER ? 0 : state.holdings[id] ?? 0;
  const publicVotes = publicShares(state, id) * PUBLIC_TURNOUT;
  let loyalty = MANAGEMENT_LOYALTY - (poorResults(c) ? POOR_RESULTS_PENALTY : 0);
  const block = blockHeld(c) - (ban && ban !== PLAYER ? c.stakes[ban] ?? 0 : 0);
  if (c.controller === PLAYER) {
    // You are the management; the old insiders vote against you. A notorious president loses the public.
    loyalty -= loyaltyPenalty(state) - loyaltyTrait(state);
    if (c.canvassed) loyalty = Math.min(0.95, loyalty + CANVASS_SWING);
    // A baron's agents have been round the shareholders against you.
    if (c.rivalCanvass) loyalty = Math.max(0.1, loyalty - CANVASS_SWING);
    const management = mine + publicVotes * loyalty;
    const challenger = block + publicVotes * (1 - loyalty);
    return { management, challenger, winner: challenger > management ? 'challenger' : 'management', loyalty, publicVotes, playerChallenging: false };
  }
  if (c.canvassed) loyalty -= CANVASS_SWING;
  // The baron in the chair has canvassed to hold it.
  if (c.rivalCanvass && c.rivalCanvass === c.controller) loyalty += CANVASS_SWING;
  loyalty -= smearPenalty(state, c.controller);
  loyalty += loyaltyPenalty(state) - (c.challenge ? loyaltyTrait(state) : 0);
  loyalty = Math.max(0.1, Math.min(0.95, loyalty));
  const management = block + publicVotes * loyalty;
  const challenger = c.challenge ? mine + publicVotes * (1 - loyalty) : mine;
  return { management, challenger, winner: challenger > management ? 'challenger' : 'management', loyalty, publicVotes, playerChallenging: true };
}

export function canStand(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  if (!c || c.controller === PLAYER || c.challenge || c.receivership > 0 || state.finished) return false;
  return (state.holdings[id] ?? 0) >= c.shares * MIN_STAKE_TO_STAND && state.cash >= STAND_COST;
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
  return !!c.challenge || (c.meetingMonth === state.month && heard);
}

export function canTakeControl(state: RailGameState, id: string): boolean {
  const c = state.companies[id];
  return !!c && c.controller !== PLAYER && c.receivership === 0 && !state.finished && (state.holdings[id] ?? 0) > c.shares / 2;
}

/** Name of whoever controls a line, for the news. */
export function controllerName(scenario: RailScenario, controller: string | null): string {
  if (controller === PLAYER) return 'you';
  if (!controller || controller === BOARD) return 'its board';
  return scenario.barons.find((b) => b.id === controller)?.name ?? 'its board';
}

/** Railroads you control. */
export function controlledBy(state: RailGameState, who: string): string[] {
  return Object.entries(state.companies).filter(([, c]) => c.controller === who).map(([id]) => id);
}

/** Hold each line's annual meeting in its month. Mutates the state. */
export function holdMeetings(state: RailGameState, scenario: RailScenario, news: RailNews[]): void {
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    // A receiver answers to the court, not the shareholders.
    if (c.meetingMonth !== state.month || c.receivership > 0) continue;
    const votes = countVotes(state, rr.id);
    if (c.controller === PLAYER) {
      if (votes.winner === 'challenger') {
        const biggest = c.rivalCanvass ?? Object.entries(c.stakes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? BOARD;
        c.controller = biggest;
        c.payout = 0.75;
        c.maintenance = 'normal';
        news.push({ pop: 'lost', kind: 'control', text: c.rivalCanvass
          ? `You lose the chair of the ${rr.name}. ${controllerName(scenario, biggest)} brings his proxies to the annual meeting and outvotes you.`
          : `You lose the chair of the ${rr.name}. The old interest, led by ${controllerName(scenario, biggest)}, outvotes you at the annual meeting.` });
      }
      c.canvassed = false;
      delete c.rivalCanvass;
      continue;
    }
    if (!c.challenge) c.canvassed = false;
    delete c.rivalCanvass;
    if (c.challenge) {
      if (votes.winner === 'challenger') {
        const before = controllerName(scenario, c.controller);
        c.controller = PLAYER;
        news.push({ pop: 'won', kind: 'control', text: `Your slate wins the annual meeting of the ${rr.name}, ${Math.round(votes.challenger).toLocaleString('en-US')} votes to ${Math.round(votes.management).toLocaleString('en-US')}. You take the chair from ${before}.` });
      } else {
        news.push({ kind: 'control', text: `Your slate loses at the ${rr.name} meeting, ${Math.round(votes.challenger).toLocaleString('en-US')} votes to ${Math.round(votes.management).toLocaleString('en-US')}. The management stays in.` });
      }
      c.challenge = false;
      c.canvassed = false;
    }
  }
}

/** Barons buy shares when you or a rival build a stake in one of their lines. Mutates the state. */
export function defendLines(state: RailGameState, scenario: RailScenario, news: RailNews[], buy: (id: string, shares: number) => number): void {
  for (const rr of scenario.railroads) {
    const c = state.companies[rr.id]!;
    const baron = c.controller;
    if (!baron || baron === PLAYER || baron === BOARD || c.receivership > 0) continue;
    // The biggest outside holder: you, or another baron.
    const rival = Object.entries(c.stakes).filter(([k]) => k !== baron && k !== BOARD).sort((a, b) => b[1] - a[1])[0];
    const mine = state.holdings[rr.id] ?? 0;
    const threat = Math.max(mine, rival?.[1] ?? 0);
    if (threat < c.shares * DEFENSE_TRIGGER) continue;
    const held = c.stakes[baron] ?? 0;
    const wanted = threat + c.shares * 0.05 - held;
    if (wanted <= 0) continue;
    const cash = state.baronCash[baron] ?? 0;
    const shares = Math.floor(Math.min(wanted, c.shares * DEFENSE_PACE, publicShares(state, rr.id) * 0.5, cash / (c.price * 1.05)));
    if (shares < 10) continue;
    const cost = buy(rr.id, shares);
    state.baronCash[baron] = cash - cost;
    c.stakes[baron] = held + shares;
    if (!c.defending) {
      c.defending = true;
      const against = mine >= (rival?.[1] ?? 0) ? 'your raid' : `${controllerName(scenario, rival![0])}`;
      news.push({ kind: 'control', text: `${controllerName(scenario, baron)} is buying ${rr.short} shares to hold off ${against}.` });
    }
  }
}
