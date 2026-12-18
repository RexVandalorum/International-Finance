import { PLAYER } from './control';
import { hash } from './executives';
import { populationNow } from './growth';
import { cur } from './money';
import { worldOf, type RailGameState, type RailNews } from './railGame';
import type { City } from './types';

// Town and county aid in the railroad fever years. Nearly every town a line
// might reach votes it bonds, and it votes them gladly: the railroad is the
// making of a town and the want of one is its death. Paying is another
// matter. The bonds are paid over a year or so, out of taxes the farmers did
// not vote for, and a good many towns pay part and stop, or go to law to have
// the vote set aside, or repudiate the debt outright, above all in hard times.

export interface Pledge {
  railroad: string;
  town: string;
  /** What the town voted. */
  amount: number;
  /** What it has paid so far. */
  paid: number;
  /** Instalments still to come. */
  left: number;
  /** How it will turn out: paid in full, paid in part, or repudiated after some instalments. */
  fate: 'full' | 'part' | 'repudiate';
  /** For a part payment, the share of each instalment that comes in. */
  share?: number;
  /** For a repudiation, the instalment it stops at. */
  stopAt?: number;
}

export interface AidTally {
  voted: number;
  paid: number;
  refused: number;
}

/** Instalments a town pays its bonds in, one a month. */
export const INSTALMENTS = 12;
/** Chance a town votes aid to a line let toward it, in good times and in hard. */
export const VOTE_CHANCE = 0.85;
export const HARD_VOTE_CHANCE = 0.55;
/** Chance a pledge will be repudiated in the end, and paid only in part, before hard times. */
export const REPUDIATE_SHARE = 0.3;
export const PART_SHARE = 0.4;
/** Monthly chance that a town still paying stops altogether in hard times. */
export const HARD_TIMES_STOP = 0.05;

const money = (x: number) => `${cur()}${Math.round(x).toLocaleString('en-US')}`;

function luck(state: RailGameState, what: string): number {
  return hash(`${state.seed}|pledge|${state.year}|${state.month}|${what}`);
}

function hard(state: RailGameState): boolean {
  return state.creditCrunch > 0 || state.economy < 0.94 || (state.indiana?.reckoning ?? 0) > 0;
}

/** What a town of this size votes a railroad, before the act or constitution that changes it. */
export function pledgeSize(people: number): number {
  return Math.round(Math.max(4_000, Math.min(120_000, people * 12)) / 1000) * 1000;
}

/** A town votes bonds to a railroad. The fate of the pledge is settled now, though nobody knows it yet. Mutates the state. */
export function pledge(state: RailGameState, railroad: string, town: string, amount: number): Pledge | null {
  if (amount <= 0 || !state.companies[railroad]) return null;
  const key = `${railroad}|${town}|${state.year}|${state.month}`;
  const r = hash(`${state.seed}|pledge-fate|${key}`);
  const repudiate = REPUDIATE_SHARE + (hard(state) ? 0.15 : 0);
  const p: Pledge = r < repudiate
    ? { railroad, town, amount, paid: 0, left: INSTALMENTS, fate: 'repudiate', stopAt: Math.floor(hash(`${key}|stop`) * 9) }
    : r < repudiate + PART_SHARE
      ? { railroad, town, amount, paid: 0, left: INSTALMENTS, fate: 'part', share: Math.round((0.45 + 0.4 * hash(`${key}|share`)) * 100) / 100 }
      : { railroad, town, amount, paid: 0, left: INSTALMENTS, fate: 'full' };
  (state.pledges ??= []).push(p);
  (state.pledged ??= []).push(`${railroad}|${town}`);
  const t = (state.aidTally ??= { voted: 0, paid: 0, refused: 0 });
  t.voted += amount;
  return p;
}

/** The towns at each end of a line let toward them vote it aid, if they have not voted this road aid before. Mutates the state. */
export function townsVote(state: RailGameState, news: RailNews[], aidFactor: (city: City) => number): void {
  const { network } = worldOf(state);
  const seen = new Set(state.pledgeVotes ?? []);
  const live = new Set(state.projects.map((p) => p.id));
  for (const p of state.projects) {
    if (seen.has(p.id) || p.upgrade) continue;
    seen.add(p.id);
    const c = state.companies[p.railroad];
    const rr = network.railroads.get(p.railroad);
    if (!c || !rr || c.receivership > 0) continue;
    const mine = c.controller === PLAYER;
    const voted: { name: string; amount: number }[] = [];
    for (const id of [p.to, p.from]) {
      const city = network.cities.get(id);
      if (!city) continue;
      // A town that already has this road, or has voted it bonds, does not vote again.
      if (rr.segments.some((s) => s.from === id || s.to === id)) continue;
      const pair = `${p.railroad}|${city.name}`;
      if ((state.pledged ?? []).includes(pair)) continue;
      if (luck(state, `vote-${p.id}-${id}`) >= (hard(state) ? HARD_VOTE_CHANCE : VOTE_CHANCE)) continue;
      const amount = Math.round((pledgeSize(populationNow(state, city)) * aidFactor(city)) / 1000) * 1000;
      if (pledge(state, p.railroad, city.name, amount)) voted.push({ name: city.name, amount });
    }
    if (voted.length && mine) {
      p.townAid = true;
      const list = voted.map((v) => `${v.name} ${money(v.amount)}`).join(' and ');
      news.push({ kind: 'politics', railroad: p.railroad, text: `The towns vote bonds to bring your ${rr.short} to them, ${list}. They will pay it in over the year, or say they will.` });
    }
  }
  // Remember only the work still going on.
  state.pledgeVotes = [...seen].filter((id) => live.has(id));
}

/** The towns pay their instalments, or part of them, or stop. Mutates the state. */
export function pledgesMonth(state: RailGameState, news: RailNews[]): void {
  const list = state.pledges;
  if (!list?.length) return;
  const { network } = worldOf(state);
  const t = (state.aidTally ??= { voted: 0, paid: 0, refused: 0 });
  const keep: Pledge[] = [];
  for (const p of list) {
    const c = state.companies[p.railroad];
    // The road is gone: the town owes nobody, and says so.
    if (!c) {
      t.refused += p.amount - p.paid;
      continue;
    }
    const mine = c.controller === PLAYER;
    const rr = network.railroads.get(p.railroad);
    const short = (mine ? rr?.short : rr?.name) ?? 'road';
    const step = INSTALMENTS - p.left;
    // In hard times the farmers will not be taxed for a railroad that has not come.
    if (p.fate !== 'repudiate' && hard(state) && luck(state, `stop-${p.railroad}-${p.town}`) < HARD_TIMES_STOP) {
      p.fate = 'repudiate';
      p.stopAt = step;
    }
    if (p.fate === 'repudiate' && step >= (p.stopAt ?? 0)) {
      const lost = p.amount - p.paid;
      t.refused += lost;
      if (mine || lost >= 40_000) {
        news.push({ kind: 'politics', railroad: p.railroad, text: p.paid > 0
          ? `${p.town} stops paying on the ${money(p.amount)} it voted ${mine ? 'your' : 'the'} ${short}, with ${money(p.paid)} paid. The taxpayers have gone to court to have the vote set aside, and the judge is one of them.`
          : `${p.town} repudiates the ${money(p.amount)} in bonds it voted ${mine ? 'your' : 'the'} ${short}. The new board of commissioners says the old one had no right to pledge the county's credit, and will not pay a cent.` });
      }
      continue;
    }
    const due = p.amount / INSTALMENTS;
    const pay = Math.round(p.fate === 'part' ? due * (p.share ?? 0.6) : due);
    c.treasury += pay;
    p.paid += pay;
    t.paid += pay;
    p.left -= 1;
    if (p.left > 0) {
      keep.push(p);
      continue;
    }
    if (p.fate === 'part') {
      t.refused += p.amount - p.paid;
      if (mine) news.push({ kind: 'politics', railroad: p.railroad, text: `${p.town} has paid ${money(p.paid)} of the ${money(p.amount)} it voted your ${short}, and says that is all it owes, since the road did not come by the court house as promised. The rest is for the lawyers.` });
    } else if (mine) {
      news.push({ kind: 'politics', railroad: p.railroad, text: `${p.town} pays the last of the ${money(p.amount)} it voted your ${short}, every dollar of it.` });
    }
  }
  state.pledges = keep;
}

/** What the towns still owe a road on their pledges, if they pay. */
export function pledgedTo(state: RailGameState, railroad: string): number {
  return (state.pledges ?? []).filter((p) => p.railroad === railroad).reduce((s, p) => s + (p.amount - p.paid), 0);
}
