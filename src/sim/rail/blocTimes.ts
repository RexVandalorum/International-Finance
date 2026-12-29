import type { RailGameState } from './railGame';
import { standardRate, worldOf } from './railGame';
import { BLOC_ORDER, BLOCS, blocShares, hasBlocs, statesOf, type BlocId } from './blocs';
import { isBroke } from './budgets';
import { ordinaryPrice, regionOf } from './regionMarkets';
import { outcryIn } from './outcry';

// Votes that follow prosperity (roadmap step 7.5). Each bloc feels the times
// in its own trade: the farmer when grain is low and freights are high, the
// workingman when pay falls or the shops are struck, the merchant when the
// roads leave his goods on the platform, the manufacturer when trade is slack,
// the banker when money is tight and roads fail. The feeling moves how a
// bloc's men lean on the railroads at once, and at the next election an angry
// bloc sends more of its own.

/** Feelings of each bloc in a house, -1 to 1: 0 is an ordinary year. */
export type BlocFeel = Partial<Record<BlocId, number>>;

/** How fast a bloc's temper follows the times, a month. */
export const FEEL_PACE = 0.12;
/** How far it moves the bloc's friendship to the railroads. */
export const FEEL_ON_LEAN = 0.4;
/** How far all the blocs together move where a house's mood settles. */
export const FEEL_ON_MOOD = 0.3;
/** How many more of its own an angry bloc sends at an election, and the share a contented one lets slip. */
export const ANGRY_SEATS = 0.4;
export const CONTENT_SEATS = 0.1;
/** The most any one cause counts. */
const MOST = 0.7;

const cut = (x: number, most = 1) => Math.max(-most, Math.min(most, x));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export type FeelWhy = [text: string, by: number];

export const feelOf = (state: Pick<RailGameState, 'blocFeel'>, body: string, bloc: BlocId): number => state.blocFeel?.[body]?.[bloc] ?? 0;

/** A bloc's friendship to the railroads as the times have left it, -1 to 1. */
export const blocRail = (state: Pick<RailGameState, 'blocFeel'>, body: string, bloc: BlocId): number => cut(BLOCS[bloc].rail + feelOf(state, body, bloc) * FEEL_ON_LEAN);

/** What the blocs' tempers add to where a house's mood settles. */
export function feelOnMood(state: RailGameState, body: string): number {
  const f = state.blocFeel?.[body];
  if (!f) return 0;
  const shares = blocShares(state, body);
  return BLOC_ORDER.reduce((a, b) => a + shares[b] * (f[b] ?? 0), 0) * FEEL_ON_MOOD;
}

export function feelWord(f: number): string {
  if (f <= -0.45) return 'angry';
  if (f <= -0.15) return 'uneasy';
  if (f < 0.15) return 'steady';
  return f < 0.45 ? 'content' : 'prosperous';
}

interface Country { regions: Record<string, string[]>; rates: Record<string, [sum: number, miles: number]>; struck: Record<string, number>; failed: Record<string, number> }

/** What the blocs look at in every state, gathered in one pass. */
function country(state: RailGameState): Country {
  const { network } = worldOf(state);
  const at = (city: string) => network.cities.get(city)?.state ?? '';
  const regions: Record<string, Set<string>> = {};
  for (const c of network.cities.values()) {
    const r = c.edge ? undefined : regionOf(state, c.id, network);
    if (r) (regions[c.state] ??= new Set()).add(r);
  }
  const rates: Country['rates'] = {};
  const struck: Record<string, number> = {};
  const failed: Record<string, number> = {};
  for (const [id, c] of Object.entries(state.companies)) {
    const against = c.rateIndex / Math.max(0.01, standardRate(state, id));
    for (const s of network.railroads.get(id)?.segments ?? []) for (const st of [at(s.from), at(s.to)]) {
      const row = (rates[st] ??= [0, 0]);
      row[0] += (against * s.miles) / 2;
      row[1] += s.miles / 2;
      if ((c.strike ?? 0) > 0) struck[st] = (struck[st] ?? 0) + s.miles / 2;
      if (c.receivership > 0) failed[st] = (failed[st] ?? 0) + s.miles / 2;
    }
  }
  return { regions: Object.fromEntries(Object.entries(regions).map(([k, v]) => [k, [...v]])), rates, struck, failed };
}

/** Why each bloc in a house feels as it does: causes with what each counts, largest first. */
export function feelCauses(state: RailGameState, body: string, now: Country = country(state)): Record<BlocId, FeelWhy[]> {
  const states = statesOf(state, body);
  const regions = [...new Set(states.flatMap((s) => now.regions[s] ?? []))];
  const m = state.regionMarkets;
  // Half a year of prices against each region's usual for the season.
  const price = (good: 'grain' | 'iron') => {
    const book = m?.goods[good];
    if (!m || !book?.norm) return 0;
    const ref = ordinaryPrice(state, good);
    return mean(regions.map((r) => {
      const h = (book.history[r] ?? []).slice(-6);
      const usual = book.norm![r];
      if (!h.length || !usual) return 0;
      return mean(h.map((p, i) => p / ref / Math.max(0.01, usual[(m.month - h.length + i + 24) % 12]!) - 1));
    }));
  };
  const share = (x: Record<string, number>) => {
    const miles = states.reduce((a, s) => a + (now.rates[s]?.[1] ?? 0), 0);
    return miles ? states.reduce((a, s) => a + (x[s] ?? 0), 0) / miles : 0;
  };
  const miles = states.reduce((a, s) => a + (now.rates[s]?.[1] ?? 0), 0);
  const charged = miles ? states.reduce((a, s) => a + (now.rates[s]?.[0] ?? 0), 0) / miles - 1 : 0;
  const pay = mean(regions.map((r) => {
    const h = state.wages?.history[r] ?? [];
    return h.length > 6 ? h.at(-1)! / h[Math.max(0, h.length - 13)]! - 1 : 0;
  }));
  // The freight offered between these markets and the rest that the roads left behind.
  const lanes = m ? (['grain', 'coal', 'iron'] as const).flatMap((g) => Object.entries(m.goods[g].waiting ?? {}).filter(([k]) => k.split('>').some((r) => regions.includes(r))).map(([, x]) => x)) : [];
  const waiting = lanes.reduce((a, b) => a + b, 0) / Math.max(1, regions.length * 6);
  const slack = state.economy - 1;
  const grain = price('grain');
  const iron = price('iron');
  const struck = share(now.struck);
  const failed = share(now.failed);
  const crunch = state.creditCrunch > 0;
  const broke = states.length === 1 && isBroke(state, states[0]!);
  // Most of a state's freight in one hand, and people minding it.
  const held = mean(states.map((s) => outcryIn(state, s)?.heat ?? 0));
  const say = (up: string, down: string, by: number): FeelWhy => [by > 0 ? up : down, cut(by, MOST)];
  const all: Record<BlocId, FeelWhy[]> = {
    farm: [say('Grain is high', 'Grain is low', grain * 2), say('Freights are low', 'Freights are high', -charged * 2), say('', 'One hand carries the freight', -held * 0.5)],
    works: [say('Trade is brisk', 'Trade is slack', slack * 2.5), say('Iron sells well', 'Iron is low', iron * 0.5)],
    labor: [say('Pay is rising', 'Pay is falling', pay * 8), say('There is work', 'Men are out of work', slack * 1.5), say('', 'A strike on the railroads', -struck)],
    trade: [say('', 'Freight is left on the platforms', -waiting), say('Trade is brisk', 'Trade is slack', slack * 1.5), say('Freights are low', 'Freights are high', -charged), say('', 'One hand carries the freight', -held * 0.4)],
    money: [say('', 'Money is tight', crunch ? -0.4 : 0), say('', 'Railroads have failed', -failed), say('', 'The state does not pay its bonds', broke ? -0.3 : 0)],
    reform: [],
    rail: [],
  };
  for (const b of BLOC_ORDER) all[b] = all[b].filter(([, by]) => Math.abs(by) >= 0.05).sort((a, b2) => Math.abs(b2[1]) - Math.abs(a[1]));
  return all;
}

/** The blocs' tempers follow the times. Mutates the state. */
export function blocTimesMonth(state: RailGameState): void {
  if (!hasBlocs(state) || !state.regionMarkets) return;
  const now = country(state);
  const feel = (state.blocFeel ??= {});
  for (const body of Object.keys(state.legislatures)) {
    const why = feelCauses(state, body, now);
    const f = (feel[body] ??= {});
    for (const b of BLOC_ORDER) {
      if (!why[b].length && !f[b]) continue;
      const target = cut(why[b].reduce((a, [, by]) => a + by, 0));
      const next = Math.round(((f[b] ?? 0) + (target - (f[b] ?? 0)) * FEEL_PACE) * 1000) / 1000;
      if (Math.abs(next) < 0.005 && !target) delete f[b];
      else f[b] = next;
    }
  }
}

/** An election: each bloc's seats are set by its temper on the day. Mutates the state. */
export function blocsVote(state: RailGameState, body: string): void {
  const f = state.blocFeel?.[body];
  if (!f) return;
  const seats: BlocFeel = {};
  for (const b of BLOC_ORDER) {
    const x = f[b] ?? 0;
    const k = 1 + (x < 0 ? -x * ANGRY_SEATS : -x * CONTENT_SEATS);
    if (Math.abs(k - 1) >= 0.01) seats[b] = Math.round(k * 1000) / 1000;
  }
  (state.blocSeats ??= {})[body] = seats;
}
