import type { Rng } from '../rng';
import { worldOf, type RailGameState, type RailNews } from './railGame';

// The state legislatures and Congress. Each has a price and a mood toward
// the railroads. Mood sets the odds of a charter, whether the towns vote aid
// bonds for new track, and in the Granger states whether the farmers get a
// law capping rates. You can keep lobbyists on retainer, or buy a
// legislature outright for a session. Congress sets the iron tariff.

export interface LegislatureInfo {
  name: string;
  /** What it costs to own the legislature for a session. */
  price: number;
  /** Where the mood settles when no one is pushing it, from -1 hostile to 1 friendly. */
  base: number;
  /** Aid bonds voted by the towns, dollars a mile of new track. */
  aid?: number;
  /** The year the Granger movement reaches the state. */
  granger?: number;
}

export const CONGRESS = 'Congress';

export const LEGISLATURES: Record<string, LegislatureInfo> = {
  'New York': { name: 'The Albany legislature', price: 120_000, base: 0.1 },
  Pennsylvania: { name: 'The Pennsylvania legislature', price: 90_000, base: 0.4 },
  Maryland: { name: 'The Maryland assembly', price: 50_000, base: 0.3 },
  'West Virginia': { name: 'The West Virginia legislature', price: 30_000, base: 0.2 },
  Ohio: { name: 'The Ohio general assembly', price: 60_000, base: 0.2, aid: 3000 },
  Indiana: { name: 'The Indiana general assembly', price: 40_000, base: 0.3, aid: 4000 },
  Michigan: { name: 'The Michigan legislature', price: 40_000, base: 0.2, aid: 3000 },
  Illinois: { name: 'The Illinois general assembly', price: 60_000, base: 0.2, aid: 4000, granger: 1871 },
  Missouri: { name: 'The Missouri general assembly', price: 40_000, base: 0.3, aid: 3000, granger: 1874 },
  [CONGRESS]: { name: 'Congress', price: 250_000, base: 0.3 },
};

export interface Legislature {
  mood: number;
  /** Months left of your lobbyists' retainer. */
  lobbied: number;
  /** Months left of a session you have bought. */
  bought: number;
  /** A Granger law caps railroad rates in the state. */
  granger?: boolean;
  /** Months your lobbyist keeps a Granger bill buried in committee. */
  stalled?: number;
}

/** Lobbyists on retainer for a year cost this share of the price. */
export const LOBBY_SHARE = 0.25;
export const LOBBY_MONTHS = 12;
export const LOBBY_LIFT = 0.4;
export const SESSION_MONTHS = 12;
export const BUY_NOTORIETY = 8;
/** A Granger law holds rates to this share of the tariff. */
export const GRANGER_CAP = 0.9;
/** The war tariff on iron, against a reduced one, in what track costs. */
export const TARIFF_FACTOR = { war: 1, reduced: 0.93 } as const;
export type Tariff = keyof typeof TARIFF_FACTOR;
export const TARIFF_LOBBY_COST = 150_000;
export const TARIFF_LOBBY_ODDS = 0.5;

export function newLegislatures(): Record<string, Legislature> {
  return Object.fromEntries(Object.entries(LEGISLATURES).map(([k, v]) => [k, { mood: v.base, lobbied: 0, bought: 0 }]));
}

/** Mood after your lobbyists and purchases. */
export function effectiveMood(state: RailGameState, name: string): number {
  const l = state.legislatures?.[name];
  if (!l) return 0;
  if (l.bought > 0) return 1;
  return Math.max(-1, Math.min(1, l.mood + (l.lobbied > 0 ? LOBBY_LIFT : 0)));
}

export function moodWord(m: number): string {
  if (m >= 0.9) return 'in your pocket';
  if (m >= 0.4) return 'friendly';
  if (m >= 0.1) return 'open to persuasion';
  if (m >= -0.2) return 'suspicious';
  return 'hostile';
}

export function stateOf(state: RailGameState, cityId: string): string {
  return worldOf(state).network.cities.get(cityId)?.state ?? '';
}

/** How the legislature where a line starts shifts its charter odds. */
export function charterMoodBonus(state: RailGameState, cityId: string): number {
  return effectiveMood(state, stateOf(state, cityId)) * 0.25;
}

/** You own this legislature for the session. */
export function owned(state: RailGameState, cityId: string): boolean {
  return (state.legislatures?.[stateOf(state, cityId)]?.bought ?? 0) > 0;
}

/** States whose Granger law covers a railroad's track. */
export function grangerStates(state: RailGameState, railroad: string): string[] {
  const rr = worldOf(state).network.railroads.get(railroad);
  if (!rr) return [];
  const states = new Set(rr.segments.flatMap((s) => [stateOf(state, s.from), stateOf(state, s.to)]));
  return [...states].filter((s) => state.legislatures?.[s]?.granger);
}

/** Highest rate a railroad may charge under the laws where it runs. */
export function rateCap(state: RailGameState, railroad: string): number {
  return grangerStates(state, railroad).length ? GRANGER_CAP : Infinity;
}

/** Aid bonds the towns vote for a new line, in dollars, or 0. */
export function aidFor(state: RailGameState, from: string, to: string, miles: number): number {
  if (state.creditCrunch > 0) return 0;
  const best = [stateOf(state, from), stateOf(state, to)]
    .map((s) => (LEGISLATURES[s]?.aid && effectiveMood(state, s) >= 0 ? LEGISLATURES[s]!.aid! : 0))
    .reduce((a, b) => Math.max(a, b), 0);
  return Math.round((best * miles) / 1000) * 1000;
}

export function lobbyCost(name: string): number {
  return Math.round((LEGISLATURES[name]?.price ?? 0) * LOBBY_SHARE);
}

export function politicsProblem(state: RailGameState, kind: 'lobby' | 'buy' | 'tariff', name: string): string | null {
  const info = LEGISLATURES[name];
  const l = state.legislatures?.[name];
  if (kind === 'tariff') {
    if (state.tariff === 'reduced') return 'The tariff is already reduced.';
    if (state.cash < TARIFF_LOBBY_COST) return 'You do not have the cash.';
    return null;
  }
  if (!info || !l) return 'Unknown legislature.';
  if (l.bought > 0) return 'You already own this session.';
  if (kind === 'lobby' && l.lobbied > 0) return 'Your lobbyists are already on retainer.';
  if (state.legal?.warrants.some((w) => w.state === name)) return `There is a warrant for your arrest in ${name}.`;
  if (state.cash < (kind === 'lobby' ? lobbyCost(name) : info.price)) return 'You do not have the cash.';
  return null;
}

/** Moods drift, retainers and sessions run out, and the Granger states pass or repeal rate laws. Mutates the state. */
export function politicsMonth(state: RailGameState, news: RailNews[]): void {
  if (!state.legislatures) return;
  for (const [name, l] of Object.entries(state.legislatures)) {
    const info = LEGISLATURES[name]!;
    let target = info.base;
    if (info.granger && state.year >= info.granger) target -= 0.5;
    if (state.creditCrunch > 0) target -= 0.15;
    // A legislature is kinder to a magnate who lives in the state.
    if (state.personal && worldOf(state).network.cities.get(state.personal.home)?.state === name) target += 0.1;
    l.mood += (target - l.mood) * 0.05;
    if (l.lobbied > 0) l.lobbied -= 1;
    if (l.bought > 0) {
      l.bought -= 1;
      if (l.bought === 0) news.push({ kind: 'politics', text: `${info.name} adjourns. The members you bought go home, and the next session will want paying again.` });
    }
    if (state.month === 1 && info.granger && state.year >= info.granger) {
      const m = effectiveMood(state, name);
      if (!l.granger && m < 0 && !(l.stalled ?? 0)) {
        l.granger = true;
        news.push({ kind: 'politics', text: `${info.name} passes a Granger law. The farmers' Grange has its way: railroad rates in ${name} are fixed by a commission, and no road may charge more than ${Math.round(GRANGER_CAP * 100)}% of the tariff.` });
      } else if (l.granger && m > 0.3) {
        l.granger = false;
        news.push({ kind: 'politics', text: `${info.name} repeals its Granger law. The railroads may set their own rates in ${name} again.` });
      }
    }
  }
  // The law binds every road with track in the state.
  for (const [id, c] of Object.entries(state.companies)) {
    const cap = rateCap(state, id);
    if (c.rateIndex > cap) c.rateIndex = cap;
  }
}

/** Lobby, buy a session, or work on the tariff. Mutates the state; returns false if refused. */
export function applyPolitics(next: RailGameState, kind: 'lobby' | 'buy' | 'tariff', name: string, rng: Rng): boolean {
  if (politicsProblem(next, kind, name)) return false;
  if (kind === 'tariff') {
    next.cash -= TARIFF_LOBBY_COST;
    next.notoriety = Math.min(100, next.notoriety + 4);
    if (rng.chance(TARIFF_LOBBY_ODDS)) {
      next.tariff = 'reduced';
      next.news.push({ kind: 'politics', text: 'Congress cuts the duty on railroad iron. Rails and spikes from Britain come in cheaper, and new track costs less.' });
    } else {
      next.news.push({ kind: 'politics', text: 'The Pennsylvania ironmasters outbid you in Washington. The duty on railroad iron stands.' });
    }
    return true;
  }
  const info = LEGISLATURES[name]!;
  const l = next.legislatures[name]!;
  if (kind === 'lobby') {
    next.cash -= lobbyCost(name);
    l.lobbied = LOBBY_MONTHS;
  } else {
    next.cash -= info.price;
    l.bought = SESSION_MONTHS;
    next.notoriety = Math.min(100, next.notoriety + BUY_NOTORIETY);
    if (l.granger) {
      l.granger = false;
      next.news.push({ kind: 'politics', text: `${info.name} repeals its Granger law. It was not cheap.` });
    }
  }
  return true;
}
