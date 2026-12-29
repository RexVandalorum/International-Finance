import { priced } from './prices';
import { Rng } from '../rng';
import { legalChance } from './difficulty';
import { BILLS } from './federal';
import { offence } from './legal';
import { CONGRESS, LEGISLATURES } from './politics';
import { wantOf } from './stateBills';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { PLAYER } from './control';
import { noteMoney, polKey } from './politicians';
import { BOSS_ORDER, BOSSES, isMine, type BossSpec, type BossTrait } from './bossData';

export * from './bossData';

export interface BossTie {
  since: number;
}

export interface BossState {
  /** Bosses on your retainer. */
  mine: Record<string, BossTie>;
  /**
   * Bosses working for a rival baron, and for how many more months: one who
   * sold you out, or one a rival took on while he was free.
   */
  sold: Record<string, SoldTie>;
  /** Bosses who have fallen, and when. */
  fallen: Record<string, number>;
}

/** A boss working for a rival baron. */
export interface SoldTie {
  baron: string;
  months: number;
  /** Taken on by the rival while he was free, rather than bought away from you. */
  retained?: boolean;
  /** Sold you out: you may bid once to buy him back. */
  defected?: boolean;
  /** You bid for him and he turned you down. */
  tried?: boolean;
}

export const DEFECT_CHANCE = 0.02;
export const FALL_CHANCE = 0.004;
/** In the year the law caught up with him, a month. */
export const FALL_YEAR_CHANCE = 0.25;
export const SOLD_MONTHS = 12;
export const BOSS_MOOD = 0.01;
export const BOSS_PUSH = 0.025;
/** Odds a rich rival with track in a free boss's state takes him on, a month. */
export const RIVAL_RETAIN_CHANCE = 0.008;
/** How long a rival keeps a boss he took on, at the least. */
export const RIVAL_RETAIN_MONTHS = 12;

const has = (b: BossSpec, t: BossTrait) => b.traits.includes(t);

export function bosses(state: RailGameState): BossState {
  return (state.bosses ??= { mine: {}, sold: {}, fallen: {} });
}

/** The bosses at work in this game just now. */
export function bossesNow(state: RailGameState): string[] {
  return BOSS_ORDER.filter((id) => {
    const b = BOSSES[id]!;
    return LEGISLATURES[b.body] && state.legislatures?.[b.body] && state.year >= b.from && state.year <= b.to && !state.bosses?.fallen[id];
  });
}

export function bossPrice(state: RailGameState, id: string): number {
  const b = BOSSES[id]!;
  return priced(state, Math.round((b.price * (has(b, 'grasping') ? 1.5 : 1)) / 100) * 100);
}

export function retainProblem(state: RailGameState, id: string): string | null {
  if (!BOSSES[id] || !bossesNow(state).includes(id)) return 'He is not to be had.';
  if (isMine(state, id)) return 'He is yours already.';
  const sold = state.bosses?.sold[id];
  if (sold) return sold.retained ? `He is on a rival's retainer for ${sold.months} more months.` : `He has sold himself to a rival for ${sold.months} more months.`;
  if (state.cash < bossPrice(state, id) * 3) return 'He wants three months in hand.';
  return null;
}

/** Put a boss on your retainer. Mutates the state. */
export function retainBoss(state: RailGameState, id: string, news: RailNews[]): void {
  bosses(state).mine[id] = { since: state.year };
  const b = BOSSES[id]!;
  news.push({ kind: 'politics', text: `${b.name} of ${b.machine} takes your money, ${coin(bossPrice(state, id))} a month. ${b.body === CONGRESS ? 'His members' : `The ${b.body} members he owns`} are yours to call on.` });
}

export function dropBoss(state: RailGameState, id: string, news: RailNews[]): void {
  if (!state.bosses?.mine[id]) return;
  delete state.bosses.mine[id];
  news.push({ kind: 'politics', text: `You let ${BOSSES[id]!.name} go. He shakes your hand and says he will remember you.` });
}

/**
 * A month of the machines: you pay; your bosses warm their legislature and
 * push its bills your way; one may sell you out to a rival, or fall, and a
 * boss who sold you out works for your rival. Mutates the state.
 */
export function bossesMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const s = bosses(state);
  const { scenario } = worldOf(state);
  for (const [id, sold] of Object.entries(s.sold)) {
    sold.months -= 1;
    // A rival who took a boss on pays him by the month, as you would.
    if (sold.retained) {
      const price = bossPrice(state, id);
      if ((state.baronCash[sold.baron] ?? 0) < price) sold.months = 0;
      else {
        state.baronCash[sold.baron]! -= price;
        noteMoney(state, polKey(id, BOSSES[id]!.name), { what: 'Retainer', amount: price, by: sold.baron }, true);
      }
    }
    if (sold.months <= 0) delete s.sold[id];
  }
  // Drawn from their own stream, so the rest of the month's dice fall as before.
  rivalsRetain(state, new Rng(((state.seed ?? 0) ^ ((state.year * 12 + state.month) * 2654435761)) >>> 0), news);
  for (const id of BOSS_ORDER) {
    const b = BOSSES[id]!;
    if (!LEGISLATURES[b.body] || s.fallen[id] || state.year < b.from) continue;
    // Retired, or caught.
    const fallOdds = state.year === b.fall ? FALL_YEAR_CHANCE : FALL_CHANCE * (has(b, 'reckless') ? 2 : has(b, 'careful') ? 0.5 : 1);
    if (state.year > b.to || (state.year >= b.from && rng.chance(fallOdds))) {
      const yours = !!s.mine[id];
      delete s.mine[id];
      delete s.sold[id];
      if (state.year > b.to) {
        s.fallen[id] = state.year;
        if (yours) news.push({ kind: 'politics', text: `${b.name} gives up ${b.machine}. You will have to find his successor's price.` });
        continue;
      }
      s.fallen[id] = state.year;
      news.push({ ...(yours ? { pop: 'bribery' as const } : {}), kind: 'scandal', text: `${b.name} is indicted. ${b.machine === 'Tammany Hall' ? 'The Ring\'s accounts are in the Times, every forged voucher of them.' : `The books of ${b.machine} are in the papers.`}${yours ? ' Your name is in them.' : ''}` });
      if (yours) {
        state.notoriety = Math.min(100, state.notoriety + 8);
        const l = state.legislatures?.[b.body];
        if (l) l.mood = Math.max(-1, l.mood - 0.15);
        if (rng.chance(legalChance(state, 0.5))) offence(state, rng, news, { states: b.body === CONGRESS ? [] : [b.body], severity: 0.3, cause: `dealings with ${b.machine}` });
      }
      continue;
    }
    if (!s.mine[id]) continue;
    const price = bossPrice(state, id);
    if (state.cash < price) {
      delete s.mine[id];
      news.push({ kind: 'politics', text: `${b.name} goes unpaid and finds other friends.` });
      continue;
    }
    state.cash -= price;
    noteMoney(state, polKey(id, b.name), { what: 'Retainer', amount: price, by: PLAYER }, true);
    // A fickle man listens to a better offer.
    const rival = scenario.barons.filter((x) => !x.firm && (state.baronCash[x.id] ?? 0) > price * 24).sort((a, c) => (state.baronCash[c.id] ?? 0) - (state.baronCash[a.id] ?? 0))[0];
    if (rival && rng.chance(DEFECT_CHANCE * (has(b, 'loyal') ? 0.3 : has(b, 'fickle') ? 2 : 1))) {
      delete s.mine[id];
      s.sold[id] = { baron: rival.id, months: SOLD_MONTHS, defected: true };
      noteMoney(state, polKey(id, b.name), { what: 'To leave you', amount: 0, by: rival.id });
      news.push({ pop: 'defected', boss: id, kind: 'politics', text: `${b.name} has taken ${rival.name}'s money. ${b.machine[0]!.toUpperCase()}${b.machine.slice(1)} works against you now.` });
      continue;
    }
    const l = state.legislatures?.[b.body];
    if (l) l.mood = Math.min(0.8, l.mood + BOSS_MOOD * b.reach * (has(b, 'genial') ? 1.5 : 1));
    const push = BOSS_PUSH * b.reach * (has(b, 'feared') ? 1.5 : 1);
    if (b.body === CONGRESS) {
      for (const x of state.federal?.bills ?? []) x.support = Math.max(-1, Math.min(1, x.support + (BILLS[x.id].good ? 1 : -1) * push));
    } else {
      for (const x of state.stateBills?.open ?? []) if (x.body === b.body) x.support = Math.max(-1, Math.min(1, x.support + wantOf(x) * push));
    }
  }
  // A boss who sold you out pushes your rivals' bills, and against yours.
  for (const [id] of Object.entries(s.sold)) {
    const b = BOSSES[id]!;
    for (const x of state.stateBills?.open ?? []) if (x.body === b.body) x.support = Math.max(-1, Math.min(1, x.support - wantOf(x) * BOSS_PUSH * b.reach));
  }
}

/** The rival barons who run track in a state, or any rival for Congress. */
export function rivalsIn(state: RailGameState, body: string): string[] {
  const { scenario, network } = worldOf(state);
  if (body === CONGRESS) return scenario.barons.filter((b) => !b.firm).map((b) => b.id);
  return scenario.barons.filter((bn) => !bn.firm && Object.entries(state.companies).some(([id, c]) => c.controller === bn.id
    && (network.railroads.get(id)?.segments ?? []).some((sg) => network.cities.get(sg.from)?.state === body || network.cities.get(sg.to)?.state === body))).map((b) => b.id);
}

/**
 * Rival barons buy the bosses too. A free boss in a state where a rich rival
 * runs track may go onto his retainer for a year or two, and works against
 * you until the rival stops paying. Mutates the state.
 */
export function rivalsRetain(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const s = bosses(state);
  const { scenario } = worldOf(state);
  for (const id of bossesNow(state)) {
    if (s.mine[id] || s.sold[id]) continue;
    const b = BOSSES[id]!;
    const price = bossPrice(state, id);
    const rich = rivalsIn(state, b.body).filter((x) => (state.baronCash[x] ?? 0) > price * 36);
    if (!rich.length || !rng.chance(RIVAL_RETAIN_CHANCE * (has(b, 'fickle') ? 1.5 : 1))) continue;
    const baron = rich[Math.floor(rng.next() * rich.length)]!;
    s.sold[id] = { baron, months: RIVAL_RETAIN_MONTHS + Math.floor(rng.next() * 13), retained: true };
    const who = scenario.barons.find((x) => x.id === baron)?.name ?? 'A rival';
    news.push({ kind: 'politics', text: `${who} has put ${b.name} of ${b.machine} on his retainer. ${b.body === CONGRESS ? 'His members' : `The ${b.body} members he owns`} will vote against your bills.` });
  }
}

/** The bids you may make to buy back a boss who sold you out: a lump sum of so many months of his price, and the odds he takes it. */
export const BID_TIERS = [
  { id: 'match', label: 'Match', months: 6, odds: 0.35 },
  { id: 'better', label: 'Better', months: 12, odds: 0.6 },
  { id: 'handsome', label: 'Handsome', months: 24, odds: 0.85 },
] as const;
export type BidTier = (typeof BID_TIERS)[number]['id'];
/** What a boss keeps for his trouble when he turns your bid down. */
export const BID_KEEP = 0.25;

export function bidCost(state: RailGameState, id: string, tier: BidTier): number {
  return bossPrice(state, id) * BID_TIERS.find((t) => t.id === tier)!.months;
}

/** The odds a boss who sold you out takes your bid and comes back. */
export function bidOdds(state: RailGameState, id: string, tier: BidTier): number {
  const b = BOSSES[id]!;
  const sold = state.bosses?.sold[id];
  let odds: number = BID_TIERS.find((t) => t.id === tier)!.odds;
  // A fickle man goes to the last bidder; a loyal one half wants to come home; a feared one does not like to be seen to be bought twice.
  if (has(b, 'fickle')) odds += 0.1;
  if (has(b, 'loyal')) odds += 0.1;
  if (has(b, 'feared')) odds -= 0.1;
  // A rival with deep pockets can top you.
  if (sold && (state.baronCash[sold.baron] ?? 0) > bidCost(state, id, tier) * 20) odds -= 0.1;
  return Math.max(0.05, Math.min(0.95, odds));
}

export function bidProblem(state: RailGameState, id: string, tier: BidTier): string | null {
  const sold = state.bosses?.sold[id];
  if (!sold?.defected || !BOSSES[id]) return 'He is not to be bought back.';
  if (sold.tried) return 'He has turned you down once.';
  if (!BID_TIERS.some((t) => t.id === tier)) return 'No such bid.';
  if (state.cash < bidCost(state, id, tier)) return 'You have not the cash.';
  return null;
}

/** Up the ante for a boss who sold you out: he comes back, or keeps a part of it and stays sold. Mutates the state. */
export function bidForBoss(state: RailGameState, id: string, tier: BidTier, rng: Rng, news: RailNews[]): boolean {
  const s = bosses(state);
  const sold = s.sold[id]!;
  const b = BOSSES[id]!;
  const cost = bidCost(state, id, tier);
  const rival = worldOf(state).scenario.barons.find((x) => x.id === sold.baron)?.name ?? 'your rival';
  if (rng.chance(bidOdds(state, id, tier))) {
    state.cash -= cost;
    delete s.sold[id];
    s.mine[id] = { since: state.year };
    noteMoney(state, polKey(id, b.name), { what: 'To come back to you', amount: cost, by: PLAYER });
    news.push({ kind: 'politics', text: `${b.name} takes your ${coin(cost)} and leaves ${rival} in the lurch. ${b.machine[0]!.toUpperCase()}${b.machine.slice(1)} is yours again.` });
    return true;
  }
  const kept = Math.round(cost * BID_KEEP);
  state.cash -= kept;
  sold.tried = true;
  noteMoney(state, polKey(id, b.name), { what: 'Kept from your bid', amount: kept, by: PLAYER });
  news.push({ kind: 'politics', text: `${b.name} keeps ${coin(kept)} for his trouble and stays with ${rival}.` });
  return false;
}
