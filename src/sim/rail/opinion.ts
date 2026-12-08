import { PLAYER } from './control';
import { LEGISLATURES } from './politics';
import { milesInState } from './stateBills';
import { standardRate, worldOf, type RailGameState, type RailNews } from './railGame';

// Public opinion. In every state where your roads run, the people judge you
// by what you charge them, the trains you wreck, the strikes that stop the
// line and what the papers say of you. The members read their mail: the
// legislature's feeling for the railroads leans toward the public's.

/** Where opinion settles with fair rates, no wrecks or strikes and a clean name. */
export const OPINION_BASE = 0.1;
/** How fast opinion moves toward where it is going, a month. */
export const OPINION_PACE = 0.12;
/** A wreck on your road, at once, in each state it runs in. */
export const WRECK_SHOCK = 0.15;
/** A strike starting on your road. */
export const STRIKE_SHOCK = 0.1;
/** A flattering profile in the papers, everywhere. */
export const PUFF_LIFT = 0.08;
/** How far opinion leans the legislature's settling point. */
export const OPINION_WEIGHT = 0.3;

export interface OpinionWhy {
  rates: number;
  name: number;
  strikes: number;
}

/** The public's feeling for you in a state, -1 to 1: 0 where you run no track. */
export function opinionIn(state: Pick<RailGameState, 'opinion'>, st: string): number {
  return state.opinion?.[st] ?? 0;
}

export function opinionWord(o: number): string {
  if (o >= 0.4) return 'grateful';
  if (o >= 0.1) return 'content';
  if (o >= -0.15) return 'grumbling';
  if (o >= -0.45) return 'angry';
  return 'furious';
}

/** Your roads in a state, by miles there. */
function roadsIn(state: RailGameState, st: string): { id: string; miles: number }[] {
  return Object.entries(state.companies)
    .filter(([, c]) => c.controller === PLAYER)
    .map(([id]) => ({ id, miles: milesInState(state, id, st) }))
    .filter((x) => x.miles > 0);
}

/** Where opinion is heading in a state, and why. */
export function opinionTarget(state: RailGameState, st: string): { target: number; why: OpinionWhy } | null {
  const roads = roadsIn(state, st);
  if (!roads.length) return null;
  const miles = roads.reduce((a, r) => a + r.miles, 0);
  // Rates against the tariff, by miles: charge 20% over and the farmers feel it.
  const ratio = roads.reduce((a, r) => a + (state.companies[r.id]!.rateIndex / Math.max(0.01, standardRate(state, r.id))) * r.miles, 0) / miles;
  const rates = -Math.max(-0.3, Math.min(0.6, (ratio - 1) * 1.5));
  const name = -state.notoriety / 200;
  const strikes = roads.some((r) => (state.companies[r.id]!.strike ?? 0) > 0) ? -0.2 : 0;
  return { target: OPINION_BASE + rates + name + strikes, why: { rates, name, strikes } };
}

/**
 * Opinion moves toward its mark in each state where you run, and jumps at a
 * wreck, a strike or a puff piece in this month's news. Mutates the state.
 */
export function opinionMonth(state: RailGameState, news: RailNews[]): void {
  const op = (state.opinion ??= {});
  const states = Object.keys(LEGISLATURES).filter((st) => roadsIn(state, st).length);
  for (const st of Object.keys(op)) if (!states.includes(st)) delete op[st];
  const { network } = worldOf(state);
  const statesOf = (id: string) => states.filter((st) => milesInState(state, id, st) > 0);
  const mine = Object.entries(state.companies).filter(([, c]) => c.controller === PLAYER).map(([id]) => id);
  const shocks: Record<string, number> = {};
  for (const n of news) {
    const hit = n.pop === 'wreck' ? WRECK_SHOCK : n.pop === 'strike' ? STRIKE_SHOCK : 0;
    if (!hit) continue;
    // A wreck names its road, or else lies on one of yours somewhere.
    const roads = n.railroad && mine.includes(n.railroad) ? [n.railroad] : mine.filter((id) => network.railroads.get(id) && n.text.includes(network.railroads.get(id)!.short));
    for (const st of new Set(roads.flatMap(statesOf))) shocks[st] = (shocks[st] ?? 0) + hit;
  }
  for (const st of states) {
    const t = opinionTarget(state, st)!;
    const now = op[st] ?? t.target;
    op[st] = Math.round(Math.max(-1, Math.min(1, now + (t.target - now) * OPINION_PACE - (shocks[st] ?? 0))) * 1000) / 1000;
  }
}

/** A flattering profile lifts you in every state you run in. Mutates the state. */
export function puffOpinion(state: RailGameState): void {
  for (const st of Object.keys(state.opinion ?? {})) state.opinion![st] = Math.min(1, state.opinion![st]! + PUFF_LIFT);
}
