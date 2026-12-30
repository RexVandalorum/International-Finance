import { departed } from './purse';
import { gaugesMeet } from './network';
import { hurt } from './grudges';
import { notYetArrived } from './arrival';
import { BOARD, PLAYER } from './control';
import { mergersOnDates } from './datedHistory';
import { isFever } from './era';
import { comingFor } from './consolidation';
import { absorb, mergerTerms, mixProblem, type MergerMix } from './merger';
import { coin } from './money';
import { trailing, worldOf, type RailGameState, type RailNews } from './railGame';
import { roll } from './street';
import type { Railroad } from './types';
import { joiningBarred } from './monopolies';
import { minded, wantsOf, whyJoin, type Want } from './rivalMind';

// The barons consolidate. A baron who runs two roads that meet folds the
// smaller into the larger; one whose road meets a weak independent offers its
// board a price; and one whose road meets yours, when the deal would be a good
// one for him, offers to buy yours, and waits on your answer.

/** A baron's offer for a road you run. */
export interface MergerOffer {
  id: number;
  baron: string;
  buyer: string;
  target: string;
  /** Over the market price, a share. */
  premium: number;
  mix: MergerMix;
  /** The month it was made; it lapses if not answered by the next. */
  year: number;
  month: number;
}

/** Monthly chance some baron tries a consolidation. */
const CHANCE = 0.06;
/** Months a baron waits before asking about the same road of yours again. */
const ASK_AGAIN = 24;

const ym = (y: number, m: number) => y * 12 + m - 1;
const money = (n: number) => `${coin(n)}`;

const touches = (a: Railroad, b: Railroad) => {
  const at = new Set(a.segments.flatMap((s) => [s.from, s.to]));
  return b.segments.some((s) => at.has(s.from) || at.has(s.to));
};

const cap = (state: RailGameState, id: string) => {
  const c = state.companies[id]!;
  return c.price * c.shares;
};

/** Offers to buy your roads still waiting on your answer. */
export function mergerOffers(state: Pick<RailGameState, 'mergerOffers'>): MergerOffer[] {
  return state.mergerOffers ?? [];
}

/** How the buyer pays: cash out of a full treasury, otherwise its own stock. */
function payWith(state: RailGameState, buyer: string, target: string, premium: number): MergerMix {
  const cash: MergerMix = { cash: 1, bonds: 0, stock: 0 };
  return !mixProblem(state, buyer, target, cash, premium) ? cash : { cash: 0, bonds: 0, stock: 1 };
}

interface Deal { baron: string; buyer: Railroad; target: Railroad; kind: 'own' | 'board' | 'yours'; score: number }

/** Where the rivals choose their moves, what a road he wants for his objectives adds to a deal for it. */
const WANTED = 1.2;

/** The deals open to the active barons this month, best first. */
function deals(state: RailGameState): Deal[] {
  const { network, scenario } = worldOf(state);
  const active = new Set(scenario.barons.filter((b) => !b.firm && state.playingAs !== b.id && !notYetArrived(b, state.year, state.month) && !departed(state, b)).map((b) => b.id));
  const now = ym(state.year, state.month);
  const ready = (r: Railroad) => {
    const c = state.companies[r.id];
    // A road history already has down for a joining waits for it.
    // A leased line is its lessee's to run, not its board's to sell.
    return !!c && !c.lease && r.segments.length > 0 && c.receivership === 0 && c.price > 0 && !state.projects.some((p) => p.railroad === r.id && p.stage === 'charter') && !comingFor(state, r.id);
  };
  const roads = [...network.railroads.values()].filter(ready);
  const out: Deal[] = [];
  const minds = new Map<string, Map<string, Want>>();
  /** What the road would do for his objectives, 0 to 1. Nothing where the rivals do not choose their moves. */
  const worthTo = (id: string, road: string): number => {
    if (!minded(state)) return 0;
    if (!minds.has(id)) minds.set(id, wantsOf(state, scenario.barons.find((b) => b.id === id)!));
    return minds.get(id)!.get(road)?.value ?? 0;
  };
  for (const a of roads) {
    const b = state.companies[a.id]!;
    if (!active.has(b.controller)) continue;
    for (const z of roads) {
      if (z.id === a.id || !gaugesMeet(z.gauge, a.gauge) || !touches(a, z) || joiningBarred(state, a.id, z.id)) continue;
      const t = state.companies[z.id]!;
      // Only the larger road buys, and only a road it can digest.
      if (cap(state, a.id) < cap(state, z.id) * 1.3) continue;
      const net = trailing(t.results).net;
      if (t.controller === b.controller) {
        out.push({ baron: b.controller, buyer: a, target: z, kind: 'own', score: 2 + roll(state, `bm-${a.id}-${z.id}`) });
      } else if (t.controller === BOARD) {
        // A board sells when the road is weak, or when the price is too good to refuse.
        const weak = t.price < 45 || net <= 0 || !!t.distress;
        const wanted = worthTo(b.controller, z.id);
        // A man who knows what he is after does not take in a road that loses money and leads nowhere he is going.
        if (minded(state) && !wanted && net <= 0) continue;
        out.push({ baron: b.controller, buyer: a, target: z, kind: 'board', score: (weak ? 1.5 : 0.6) + wanted * WANTED + roll(state, `bm-${a.id}-${z.id}`) });
      } else if (t.controller === PLAYER) {
        const asked = state.mergerAsked?.[z.id];
        if (asked !== undefined && now - asked < ASK_AGAIN) continue;
        if (mergerOffers(state).some((o) => o.target === z.id)) continue;
        // He wants a road that earns, or one that gives him a through line.
        const wanted = worthTo(b.controller, z.id);
        if (net <= 0 && !wanted && roll(state, `bm-want-${z.id}`) > 0.3) continue;
        out.push({ baron: b.controller, buyer: a, target: z, kind: 'yours', score: 1 + wanted * WANTED + roll(state, `bm-${a.id}-${z.id}`) });
      }
    }
  }
  return out.sort((x, y) => y.score - x.score);
}

/** A month of the barons' consolidations. Mutates the state. */
export function baronMergersMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  // An offer not answered lapses.
  if (state.mergerOffers?.length) {
    const now = ym(state.year, state.month);
    for (const o of state.mergerOffers.filter((x) => now - ym(x.year, x.month) >= 1)) {
      news.push({ kind: 'control', railroad: o.target, text: `${baronName(state, o.baron)} hears nothing from you and withdraws his offer for the ${short(state, o.target)}.` });
    }
    state.mergerOffers = state.mergerOffers.filter((x) => now - ym(x.year, x.month) < 1 && state.companies[x.target]?.controller === PLAYER && state.companies[x.buyer]);
  }
  // The barons take the measure of the field for a year before they start buying it up.
  if (state.worthHistory.length < 12 || roll(state, 'baron-merger') >= CHANCE) return;
  // Railroad Fever has consolidations of its own among the rival roads, and in Germany and the Britain of the Railway Interest the ministries and
  // Parliament let two roads join only when history did (germanCalendar.ts, britishCalendar.ts); there the barons only come for yours.
  const kept = isFever(state.scenarioId) || mergersOnDates(state);
  const list = deals(state).filter((d) => !kept || d.kind === 'yours');
  const d = list[0];
  if (!d) return;
  const reason = whyJoin(state, worldOf(state).scenario.barons.find((b) => b.id === d.baron)!, d.buyer.id, d.target.id, d.kind === 'own');
  const why = reason ? `${reason} ` : '';
  if (d.kind === 'yours') {
    const premium = Math.round((0.2 + 0.2 * roll(state, `bm-prem-${d.target.id}`)) * 100) / 100;
    const id = state.nextMergerOffer ?? 1;
    state.nextMergerOffer = id + 1;
    (state.mergerOffers ??= []).push({ id, baron: d.baron, buyer: d.buyer.id, target: d.target.id, premium, mix: payWith(state, d.buyer.id, d.target.id, premium), year: state.year, month: state.month });
    (state.mergerAsked ??= {})[d.target.id] = ym(state.year, state.month);
    news.push({ kind: 'control', railroad: d.target.id, text: `${baronName(state, d.baron)} offers to buy the ${d.target.short} into his ${d.buyer.short}, at ${Math.round(premium * 100)}% over the market. ${why}He wants your answer this month.` });
    return;
  }
  const premium = d.kind === 'own' ? 0 : 0.15;
  const pre: RailNews[] = [];
  const held = state.holdings[d.target.id] ?? 0;
  absorb(state, d.buyer.id, d.target.id, d.kind === 'own' ? { cash: 0, bonds: 0, stock: 1 } : payWith(state, d.buyer.id, d.target.id, premium), pre, undefined, undefined, premium);
  const lead = d.kind === 'own' ? `${baronName(state, d.baron)} consolidates two of his roads.` : `${baronName(state, d.baron)} buys out the board of the ${d.target.short}.`;
  news.push({ kind: 'control', railroad: d.buyer.id, text: `${lead} ${why}${pre.map((n) => n.text).join(' ')}${held ? ' Your shares are exchanged or paid for with the rest.' : ''}` });
}

function baronName(state: RailGameState, id: string): string {
  return worldOf(state).scenario.barons.find((b) => b.id === id)?.name ?? 'A baron';
}

function short(state: RailGameState, id: string): string {
  return worldOf(state).network.railroads.get(id)?.short ?? id;
}

/** What you would get for your road if you took the offer. */
export function offerTerms(state: RailGameState, o: MergerOffer) {
  return mergerTerms(state, o.buyer, o.target, o.mix, o.premium);
}

export function offerProblem(state: RailGameState, id: number): string | null {
  if (state.finished) return 'The game is over.';
  const o = mergerOffers(state).find((x) => x.id === id);
  if (!o) return 'The offer is withdrawn.';
  if (state.companies[o.target]?.controller !== PLAYER) return 'You no longer run that road.';
  if (!state.companies[o.buyer]) return 'The buyer is gone.';
  return null;
}

/** Your answer to a baron's offer. Mutates the state; the caller checks offerProblem first. */
export function answerOffer(state: RailGameState, id: number, accept: boolean, news: RailNews[]): void {
  const o = mergerOffers(state).find((x) => x.id === id)!;
  state.mergerOffers = mergerOffers(state).filter((x) => x.id !== id);
  if (!accept) {
    news.push({ kind: 'control', railroad: o.target, text: `You refuse ${baronName(state, o.baron)}'s offer for the ${short(state, o.target)}. He says he can wait.` });
    hurt(state, o.baron, PLAYER, 'refused', o.target);
    return;
  }
  // Paying cash he may no longer have: then in stock.
  const mix = mixProblem(state, o.buyer, o.target, o.mix, o.premium) ? { cash: 0, bonds: 0, stock: 1 } : o.mix;
  const t = mergerTerms(state, o.buyer, o.target, mix, o.premium)!;
  const pre: RailNews[] = [];
  hurt(state, o.baron, PLAYER, 'sold', o.target);
  absorb(state, o.buyer, o.target, mix, pre, undefined, undefined, o.premium);
  news.push({ kind: 'control', railroad: o.buyer, text: `You sell the ${short(state, o.target)} to ${baronName(state, o.baron)} for ${money(t.price)}. ${pre.map((n) => n.text).join(' ')}` });
}
