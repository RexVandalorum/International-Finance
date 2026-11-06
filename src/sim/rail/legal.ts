import { shotTrait } from './traits';
import type { Rng } from '../rng';
import { charteredStates } from './charters';
import { PLAYER } from './control';
import { counselFactor } from './executives';
import { effectiveMood, LEGISLATURES } from './politics';
import { baronActive } from './rivals';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// When a scheme comes out, the law follows. Shareholders sue for what they
// lost; a prosecutor swears out a warrant in any state where you broke the
// law without the political pull to stop him, and sooner if a rival owns the
// judges. A warrant keeps you out of that state's capitol until it is quashed
// or lapses. And a man with enough enemies may one day meet one on the stairs
// of the Grand Central Hotel, as Jim Fisk did.

export interface Suit {
  railroad: string;
  damages: number;
  months: number;
  cause: string;
}

export interface Warrant {
  state: string;
  cause: string;
  /** Months until it lapses on its own. */
  months: number;
}

export interface LegalState {
  suits: Suit[];
  warrants: Warrant[];
  /** Pinkerton men at your side. */
  guards?: boolean;
}

export const SUIT_MONTHS = 6;
export const WARRANT_MONTHS = 24;
export const GUARDS_MONTHLY = 1_500;
export const QUASH_NOTORIETY = 5;

function legal(state: RailGameState): LegalState {
  return (state.legal ??= { suits: [], warrants: [] });
}

export function warrantIn(state: RailGameState, stateName: string): Warrant | undefined {
  return state.legal?.warrants.find((w) => w.state === stateName);
}

/** States where a railroad runs or holds a charter. */
export function statesOf(state: RailGameState, railroad: string): string[] {
  return [...charteredStates(state, railroad)];
}

/** How far your friends in a state can protect you, from 0 to 1. */
export function pullIn(state: RailGameState, stateName: string): number {
  if ((state.legislatures?.[stateName]?.bought ?? 0) > 0 || (state.judges?.[stateName] ?? 0) > 0) return 1;
  return ((effectiveMood(state, stateName) + 1) / 2) * 0.6;
}

/** A rival baron runs lines in the state and keeps its judges. */
export function rivalJudges(state: RailGameState, stateName: string): boolean {
  if ((state.judges?.[stateName] ?? 0) > 0) return false;
  const { scenario, network } = worldOf(state);
  return Object.entries(state.companies).some(([id, c]) => {
    const b = scenario.barons.find((x) => x.id === c.controller);
    if (!b || !baronActive(state, b) || !(b.aims?.aggression ?? 0)) return false;
    return network.railroads.get(id)?.segments.some((s) => network.cities.get(s.from)?.state === stateName || network.cities.get(s.to)?.state === stateName);
  });
}

/** Chance a prosecutor swears out a warrant for an offence of this weight in a state. */
export function warrantChance(state: RailGameState, stateName: string, severity: number): number {
  if (!LEGISLATURES[stateName]) return 0;
  return Math.min(0.95, severity * (1 - pullIn(state, stateName)) * (rivalJudges(state, stateName) ? 1.5 : 1) * counselFactor(state));
}

export function quashCost(stateName: string): number {
  return Math.round(((LEGISLATURES[stateName]?.price ?? 50_000) * 0.5) / 1000) * 1000;
}

/** A scheme has come out: maybe a suit, and maybe warrants in the states where it happened. Mutates the state. */
export function offence(
  state: RailGameState,
  rng: Rng,
  news: RailNews[],
  o: { states: string[]; severity: number; cause: string; suit?: { railroad: string; damages: number } },
): void {
  const l = legal(state);
  if (o.suit && o.suit.damages > 0) {
    l.suits.push({ railroad: o.suit.railroad, damages: Math.round(o.suit.damages / 1000) * 1000, months: SUIT_MONTHS, cause: o.cause });
    const short = worldOf(state).network.railroads.get(o.suit.railroad)?.short ?? o.suit.railroad;
    news.push({ kind: 'scandal', text: `${short} shareholders sue you for $${(Math.round(o.suit.damages / 1000) * 1000).toLocaleString('en-US')} over ${o.cause}. The case comes up in ${SUIT_MONTHS} months.` });
  }
  for (const st of new Set(o.states)) {
    if (warrantIn(state, st) || !rng.chance(warrantChance(state, st, o.severity))) continue;
    l.warrants.push({ state: st, cause: o.cause, months: WARRANT_MONTHS });
    news.push({
      kind: 'scandal',
      text: `A ${st} judge${rivalJudges(state, st) ? ', said to dine with your rivals,' : ''} issues a warrant for your arrest over ${o.cause}. You cannot set foot in the state until it is quashed.`,
    });
  }
}

/** Monthly chance an enemy shoots you, as Edward Stokes shot Jim Fisk. */
export function shotChance(state: RailGameState): number {
  if (state.notoriety < 60) return 0;
  const base = ((state.notoriety - 60) / 40) * 0.006 + (state.legal?.warrants.length ?? 0) * 0.001;
  return (state.legal?.guards ? base / 3 : base) * shotTrait(state);
}

/** Suits come to trial, warrants lapse, the guards are paid, and an enemy may be waiting. Mutates the state. */
export function legalMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const l = state.legal;
  if (!l) return;
  const { network } = worldOf(state);
  for (const s of l.suits) {
    s.months -= 1;
    if (s.months > 0) continue;
    const short = network.railroads.get(s.railroad)?.short ?? s.railroad;
    const friendly = statesOf(state, s.railroad).some((st) => pullIn(state, st) >= 1);
    const win = Math.min(0.9, 0.25 + (1 - counselFactor(state)) * 0.8 + (friendly ? 0.35 : 0));
    if (rng.chance(win)) {
      news.push({ kind: 'scandal', text: `The court throws out the ${short} shareholders' suit. Your lawyers earn their fees.` });
    } else {
      const paid = Math.min(s.damages, Math.max(0, state.cash));
      state.cash -= paid;
      const c = state.companies[s.railroad];
      if (c) c.treasury += paid;
      news.push({ kind: 'scandal', text: `The jury finds for the ${short} shareholders. You pay $${paid.toLocaleString('en-US')}${paid < s.damages ? ', all you have,' : ''} in damages.` });
    }
  }
  l.suits = l.suits.filter((s) => s.months > 0);
  for (const w of l.warrants) {
    w.months -= 1;
    if (w.months === 0) news.push({ kind: 'politics', text: `The ${w.state} warrant lapses. You can go back to the capitol.` });
  }
  l.warrants = l.warrants.filter((w) => w.months > 0);
  if (l.guards) {
    if (state.cash >= GUARDS_MONTHLY) state.cash -= GUARDS_MONTHLY;
    else l.guards = false;
  }
  if (!state.finished && rng.chance(shotChance(state))) {
    state.finished = true;
    state.shot = true;
    news.push({ kind: 'scandal', text: 'You are shot on the stairs of the Grand Central Hotel by a man you ruined. You die the next morning. The papers that hounded you print your fortune to the dollar, and your heirs settle the estate.' });
  }
}

/** Problems with quashing a warrant, or null. */
export function quashProblem(state: RailGameState, stateName: string): string | null {
  if (!warrantIn(state, stateName)) return 'There is no warrant there.';
  if (state.cash < quashCost(stateName)) return 'You do not have the cash.';
  return null;
}

/** Pay a judge to quash a warrant. Mutates the state. */
export function quash(state: RailGameState, stateName: string, news: RailNews[]): void {
  state.cash -= quashCost(stateName);
  state.notoriety = Math.min(100, state.notoriety + QUASH_NOTORIETY);
  state.legal!.warrants = state.legal!.warrants.filter((w) => w.state !== stateName);
  news.push({ kind: 'scandal', text: `A ${stateName} judge finds a flaw in the warrant and quashes it. Nobody asks how.` });
}

/** States where you run a line, for offences committed across your whole empire. */
export function yourStates(state: RailGameState): string[] {
  const out = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) if (c.controller === PLAYER) for (const s of statesOf(state, id)) out.add(s);
  return [...out];
}
