import { BOARD, CROWN, PLAYER } from './control';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { minded, wantsOf } from './rivalMind';
import { baronActive, competitors, lawfulStandard, relativeRate, WAR_LEVEL } from './rivals';
import type { Baron } from './types';

// What the rivals remember. Each time a man is hurt, by you or by another
// baron, it is written down against whoever did it, and fades over a few
// years as the legislators' memories do (politicalMemory.ts). A proud man
// feels it more. What he does about it is in rivalMind.ts: a fighter opens a
// rate war or goes after the other man's road, a careful one draws in, and
// either may go to law. Kindnesses count too, and fade sooner.

export type HurtKind = 'chair' | 'first' | 'beaten' | 'raid' | 'war' | 'pool' | 'order' | 'papers' | 'bear' | 'refused' | 'freight' | 'sold' | 'settled';

export interface Hurt {
  /** Who did it: you, or a baron. */
  by: string;
  kind: HurtKind;
  /** The month, counted from the year nought. */
  at: number;
  /** The road it was done over, and what it was called then: it may since have gone into another. */
  road?: string;
  name?: string;
}

/** A man's memory, and when the papers last spoke of each score he has to settle. */
export interface Memory { hurts: Hurt[]; told?: Record<string, number> }

/** What was seen last month: who sat in each chair, how much of each of the barons' roads you held when it was last held against you, and what your own roads charged against the standard tariff. */
export interface Watch { chairs: Record<string, string>; blocks: Record<string, number>; rates: Record<string, number> }

/** What each thing weighs when it is fresh, and how it is put after "a score to settle for". */
export const HURTS: Record<HurtKind, { weight: number; text: (road: string) => string }> = {
  chair: { weight: 0.9, text: (r) => `taking the ${r} from him` },
  first: { weight: 0.35, text: (r) => `getting hold of the ${r} before him` },
  beaten: { weight: 0.35, text: (r) => `keeping him out of the ${r}` },
  raid: { weight: 0.35, text: (r) => `buying into his ${r}` },
  war: { weight: 0.45, text: (r) => `cutting rates against his ${r}` },
  pool: { weight: 0.35, text: (r) => `breaking the pool with his ${r}` },
  order: { weight: 0.45, text: (r) => `setting a judge on his ${r} shares` },
  papers: { weight: 0.45, text: () => 'what the papers were paid to say about him' },
  bear: { weight: 0.3, text: (r) => `selling his ${r} short` },
  refused: { weight: 0.15, text: (r) => `refusing him the ${r}` },
  freight: { weight: 0.3, text: (r) => `taking freight from his ${r} with secret rebates` },
  sold: { weight: -0.6, text: (r) => `selling him the ${r}` },
  settled: { weight: -0.2, text: (r) => `making peace with his ${r}` },
};

/** Months for an injury to lose half its weight, and for a kindness. */
export const HALF_LIFE = { bad: 24, good: 18 } as const;
/** At this a man has a score to settle, and will go out of his way to do it. */
export const SORE = 0.45;
/** Injuries kept for each man. */
const KEPT = 14;
/** The same injury over the same road counts once in this many months. */
const AGAIN = 12;
/** Below this an old injury is forgotten. */
const FORGOTTEN = 0.04;
/** Months before the papers speak of the same score again. */
const TOLD_AGAIN = 48;
/** A block of yours this big in a baron's road is held against you, and again for each further tenth. */
const BLOCK = 0.1;
/** A man this ready to fight does not draw in when he loses a road. He looks for a way to get his own back. */
const FIGHTS = 0.5;
/** What a road must be worth to a man for him to mind another getting it first. */
const MINDS = 0.4;
/** Months a careful man draws in after he has been sold out or has lost a road. */
export const DRAWS_IN = 12;

const monthOf = (state: RailGameState) => state.year * 12 + state.month - 1;
const roadShort = (state: RailGameState, id: string) => worldOf(state).network.railroads.get(id)?.short ?? id;
const manOf = (state: RailGameState, id: string) => worldOf(state).scenario.barons.find((b) => b.id === id);

/** Whose name goes in a sentence. */
export const whoName = (state: RailGameState, id: string): string => (id === PLAYER ? 'you' : manOf(state, id)?.name ?? 'the board');

/** How hard a man takes things: a fighter harder than a merchant. */
const pride = (b: Baron) => 0.75 + 0.5 * (b.aims?.aggression ?? 0.5);

const weightNow = (state: RailGameState, h: Hurt): number => {
  const w = HURTS[h.kind].weight;
  return w * 0.5 ** ((monthOf(state) - h.at) / (w > 0 ? HALF_LIFE.bad : HALF_LIFE.good));
};

/** Write down what was done to a baron. Counts once a year for the same thing over the same road. Mutates the state. */
export function hurt(state: RailGameState, id: string, by: string, kind: HurtKind, road?: string): void {
  if (!minded(state) || id === by || by === BOARD || by === CROWN) return;
  const b = manOf(state, id);
  if (!b?.aims || !baronActive(state, b) || (by !== PLAYER && !manOf(state, by))) return;
  const m = ((state.baronGrudges ??= {})[id] ??= { hurts: [] });
  if (m.hurts.some((h) => h.by === by && h.kind === kind && h.road === road && monthOf(state) - h.at < AGAIN)) return;
  m.hurts = [...m.hurts, { by, kind, at: monthOf(state), ...(road ? { road, name: roadShort(state, road) } : {}) }].slice(-KEPT);
}

/** What a baron has against another man, or you: 0 for nothing, 1 for as much as he can hold, a little under 0 for good will. */
export function grudge(state: RailGameState, b: Baron, who: string): number {
  const sum = (state.baronGrudges?.[b.id]?.hurts ?? []).filter((h) => h.by === who).reduce((s, h) => s + weightNow(state, h), 0);
  return Math.max(-0.5, Math.min(1, sum > 0 ? sum * pride(b) : sum));
}

/** The injury that weighs most with him now, as it is put after "for". */
export function overWhat(state: RailGameState, b: Baron, who: string): string {
  const worst = (state.baronGrudges?.[b.id]?.hurts ?? []).filter((h) => h.by === who && HURTS[h.kind].weight > 0).sort((x, y) => weightNow(state, y) - weightNow(state, x))[0];
  return worst ? HURTS[worst.kind].text(worst.name ?? 'road') : 'an old quarrel';
}

/** Everyone he has something against, the worst first. */
export function scoresOf(state: RailGameState, b: Baron, least = 0.15): { who: string; score: number; over: string }[] {
  const men = [...new Set((state.baronGrudges?.[b.id]?.hurts ?? []).map((h) => h.by))].filter((id) => id === PLAYER || baronActive(state, manOf(state, id)!));
  return men.map((who) => ({ who, score: grudge(state, b, who), over: overWhat(state, b, who) })).filter((x) => x.score >= least).sort((x, y) => y.score - x.score);
}

/** Why he moves against a man he has a score to settle with. */
export const revengeWhy = (state: RailGameState, b: Baron, who: string): string => `He has a score to settle with ${whoName(state, who)} for ${overWhat(state, b, who)}.`;

/** The man among these with the worst score to settle with another of them, and with whom. */
export function unforgiven(state: RailGameState, men: string[]): { b: Baron; who: string } | undefined {
  return men.flatMap((id) => {
    const b = manOf(state, id);
    return b?.aims ? men.filter((who) => who !== id).map((who) => ({ b, who, score: grudge(state, b, who) })) : [];
  }).filter((x) => x.score >= SORE).sort((x, y) => y.score - x.score)[0];
}

/** Whether a setback has him drawing in, and what it was: his broker sold him out, or a careful man lost a road. */
export function drawsIn(state: RailGameState, b: Baron): string | undefined {
  if (!minded(state)) return undefined;
  const now = monthOf(state);
  const called = state.baronPurse?.[b.id]?.called;
  if (called !== undefined && now - called < DRAWS_IN) return 'the margin call';
  if ((b.aims?.aggression ?? 1) >= FIGHTS) return undefined;
  const lost = (state.baronGrudges?.[b.id]?.hurts ?? []).filter((h) => h.kind === 'chair' && now - h.at < DRAWS_IN).at(-1);
  return lost ? `the loss of the ${lost.name ?? 'road'}` : undefined;
}

/** Everyone who ran a road in a pool when it was made has something to thank the others for. Mutates the state. */
export function settled(state: RailGameState, roads: string[]): void {
  for (const a of roads) for (const z of roads) hurt(state, state.companies[a]!.controller, state.companies[z]!.controller, 'settled', a);
}

/** The men in a pool hold it against the one whose road broke it. Mutates the state. */
export function poolBroken(state: RailGameState, roads: string[], breaker: string): void {
  const by = state.companies[breaker]!.controller;
  for (const id of roads) if (id !== breaker) hurt(state, state.companies[id]!.controller, by, 'pool', id);
}

/** What has been done to whom since last month. Mutates the state. */
export function grudgesMonth(state: RailGameState, news: RailNews[]): void {
  if (!minded(state)) return;
  const { scenario } = worldOf(state);
  const before = state.baronWatch;
  const watch: Watch = { chairs: {}, blocks: {}, rates: {} };
  // Roads of yours that have cut their rates since, and stand well under the standard with no law to make them.
  const cuts = new Set<string>();
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER) continue;
    watch.rates[id] = relativeRate(state, id);
    const was = before?.rates[id];
    if (was !== undefined && watch.rates[id]! < was * 0.98 && c.rateIndex < lawfulStandard(state, id) * WAR_LEVEL) cuts.add(id);
  }
  // A dead man's scores go to his heir, half forgotten, and so do the scores against him.
  for (const b of scenario.barons) {
    const heir = b.heir ? manOf(state, b.heir) : undefined;
    if (baronActive(state, b) || !heir || !baronActive(state, heir) || !state.baronGrudges) continue;
    const left = state.baronGrudges[b.id];
    if (left) {
      const m = (state.baronGrudges[heir.id] ??= { hurts: [] });
      m.hurts = [...left.hurts.filter((h) => h.by !== heir.id).map((h) => ({ ...h, at: h.at - HALF_LIFE.bad })), ...m.hurts].slice(-KEPT);
      delete state.baronGrudges[b.id];
    }
    for (const [id, m] of Object.entries(state.baronGrudges)) if (id !== heir.id) m.hurts = m.hurts.map((h) => (h.by === b.id ? { ...h, by: heir.id, at: h.at - HALF_LIFE.bad } : h));
  }
  for (const [id, c] of Object.entries(state.companies)) {
    watch.chairs[id] = c.controller;
    const was = before?.chairs[id];
    if (was && was !== c.controller && !c.lease) {
      const heir = manOf(state, was)?.heir;
      if (heir !== c.controller) {
        hurt(state, was, c.controller, 'chair', id);
        // And the men who wanted it for themselves.
        for (const b of scenario.barons) if (b.id !== was && b.id !== c.controller && b.aims && !b.firm && baronActive(state, b) && (state.raids[b.id]?.target === id || (wantsOf(state, b).get(id)?.value ?? 0) >= MINDS)) hurt(state, b.id, c.controller, 'first', id);
      }
    }
    if (c.controller === PLAYER || c.controller === BOARD || c.controller === CROWN) continue;
    // Your block in his road, once when it is a tenth and again for each tenth more.
    const mine = (state.holdings[id] ?? 0) / Math.max(1, c.shares);
    const told = before?.blocks[id] ?? 0;
    if (mine >= BLOCK) {
      if (before && mine >= told + BLOCK) hurt(state, c.controller, PLAYER, 'raid', id);
      watch.blocks[id] = mine >= told + BLOCK ? Math.floor(mine * 10) / 10 : told;
    }
    if (c.injunction?.byPlayer && c.injunction.months > 0 && c.injunction.against !== BOARD) hurt(state, c.injunction.against, PLAYER, 'order', id);
    // Your cut rates, unless his own were down first.
    if (cuts.size && !(c.warHold ?? 0) && relativeRate(state, id) >= WAR_LEVEL && competitors(state, id).some((k) => cuts.has(k.id))) hurt(state, c.controller, PLAYER, 'war', id);
  }
  for (const [id, months] of Object.entries(state.press?.smears ?? {})) if (months > 0) hurt(state, id, PLAYER, 'papers');
  // The men you pay to sell his road down are known for yours soon enough.
  for (const s of state.schemes ?? []) if (s.kind === 'raid' && s.market === 'rail' && state.companies[s.asset]) hurt(state, state.companies[s.asset]!.controller, PLAYER, 'bear', s.asset);
  state.baronWatch = watch;

  for (const [id, m] of Object.entries(state.baronGrudges ?? {})) {
    m.hurts = m.hurts.filter((h) => Math.abs(weightNow(state, h)) >= FORGOTTEN);
    const b = manOf(state, id);
    if (!m.hurts.length || !b) { delete state.baronGrudges![id]; continue; }
    if (!baronActive(state, b)) continue;
    for (const s of scoresOf(state, b, SORE)) {
      const last = m.told?.[s.who];
      if (last !== undefined && monthOf(state) - last < TOLD_AGAIN) continue;
      (m.told ??= {})[s.who] = monthOf(state);
      news.push({ kind: 'rivals', barons: [b.id, ...(s.who === PLAYER ? [] : [s.who])], text: `${b.name} has a score to settle with ${whoName(state, s.who)} for ${s.over}.` });
    }
  }
}
