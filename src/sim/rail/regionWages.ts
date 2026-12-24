import { townPeopleFromWorks } from './capitalists';
import { costShares } from './worksSite';
import { SIZES, WORKS_SPECS } from './industry';
import { CRAFTS, WORKDAYS } from './labor';
import type { Network } from './network';
import { worldOf, type RailGameState } from './railGame';
import { hasRegionMarkets, ordinaryPrice, regionOf, type Good } from './regionMarkets';
import { peopleIn, STATE_FACTS } from './states';
import type { WageParts, WageRow } from './wageBook';

// What a day's work fetches in each part of the country. Pay climbs where the
// works want hands, where gangs are grading new railroads and where coal and
// iron sell well, and it follows the times. The roads and works there pay it,
// and new track costs more to lay. Good pay brings people, who want work
// themselves, and so the wage settles back. Every step is held in: a wage
// never strays far from the country's usual, and it falls more slowly than it
// climbs, for no man takes a cut gladly.
//
// It keeps the same regions as the goods (regionMarkets.ts), draws on no
// random stream, and a map without regional markets has none of it.

/** The least and the most a region's wage can be against the country's usual. */
export const WAGE_RANGE: [number, number] = [0.85, 1.2];
/** Share of the gap to where it is heading that a wage moves in a month, up and down. */
const CLIMB = 1 / 9;
const FALL = 1 / 14;
const HISTORY = 24;

/** How hard hands wanted at the works pull on pay, for each of a region's people they and their families would make up. */
const WORKS_PULL = 1.2;
/** Hands already come still count for this much. */
const SETTLED_HANDS = 0.5;
/** How hard the gangs pull, for each of a region's working people. */
const GANGS_PULL = 0.6;
/** Working people among all the people. */
const WORKING = 0.35;
/** The hands' part of what a railroad costs to build. */
const GANG_SHARE = 0.45;
/** How far miners' and furnace men's pay slides with the price, and the most of a region's pay they can be. */
const SLIDE = 0.8;
const MOST_MINERS = 0.3;
/** Tons a man raises or makes in a year, and people for each man. */
const TONS_A_MAN: Record<Exclude<Good, 'grain'>, number> = { coal: 400, iron: 90 };
const FAMILY = 5;
/** How far pay follows the times. */
const TIMES_PULL = 0.2;
/** How hard newcomers who came for the pay bear it down. */
const CROWDING = 1;
/** They are part of the place after some years. */
const SETTLING = 1 / 96;
/** The most any one of these moves a wage. */
const MOST: Record<keyof WageParts, number> = { works: 0.08, building: 0.08, mines: 0.05, times: 0.06, settled: 0.08 };
/** What building and founding come to in an ordinary year, which the country's usual wage already counts. */
const ORDINARY = 0.012;

/** A town full of works pays over its region, by the share of its people who live by them, up to the most. */
const TOWN_PULL = 0.15;
const TOWN_MOST = 0.06;

/** How much more of a year's newcomers a region draws for each part its pay stands over the rest of the country. */
const DRAWN = 4;
const DRAWN_RANGE: [number, number] = [0.6, 1.5];
/** How much more each person buys when pay is up. */
const SPENDING = 0.4;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;
const people = (state: RailGameState, id: string, network: Network) => (network.cities.get(id)?.population ?? 0) * (state.cityGrowth?.index[id] ?? 1);

/** What a laborer earns a day at the country's usual wage: the track gangs' pay. */
export const usualDay = (state: Pick<RailGameState, 'costLevel'>): number => CRAFTS.find((c) => c.id === 'trackmen')!.pay * state.costLevel;

/** The men on the gangs in each region: on new railroads by what is spent on them a month, and on new works. */
function gangs(state: RailGameState, network: Network): Record<string, number> {
  const out: Record<string, number> = {};
  const wage = usualDay(state) * WORKDAYS;
  const add = (city: string, dollars: number) => {
    const r = regionOf(state, city, network);
    if (r && dollars > 0) out[r] = (out[r] ?? 0) + dollars / wage;
  };
  for (const p of state.projects) {
    if (p.stage !== 'building' || p.held || p.stalled || !(p.cost > 0)) continue;
    const month = ((p.cost - p.spent) / Math.max(1, p.monthsLeft)) * GANG_SHARE;
    add(p.from, month / 2);
    add(p.to, month / 2);
  }
  for (const w of [...(state.industries ?? []), ...(state.rivalWorks ?? [])]) {
    if (w.building > 0) add(w.city, (WORKS_SPECS[w.kind].cost * SIZES[w.size]!.scale * state.costLevel * costShares(w.kind).hands) / WORKS_SPECS[w.kind].months);
  }
  return out;
}

/** Where each region's wage is heading, part by part. `came` is what the book has of newcomers. */
export function wageParts(state: RailGameState, network: Network = worldOf(state).network): Record<string, WageParts> {
  const m = state.regionMarkets;
  if (!hasRegionMarkets(state) || !m) return {};
  const ids = Object.keys(m.goods.coal.rows);
  const folk = Object.fromEntries(ids.map((id) => [id, 0])) as Record<string, number>;
  const hands = { ...folk };
  const want = townPeopleFromWorks(state);
  const have = state.cityGrowth?.hands ?? {};
  for (const id of network.cities.keys()) {
    const r = regionOf(state, id, network)!;
    folk[r]! += people(state, id, network);
    hands[r]! += Math.max(0, (want[id] ?? 0) - (1 - SETTLED_HANDS) * (have[id] ?? 0));
  }
  const men = gangs(state, network);
  const times = clamp(TIMES_PULL * (state.economy - 1), -MOST.times, MOST.times);
  return Object.fromEntries(ids.map((id) => {
    const n = Math.max(1, folk[id]!);
    let mines = 0;
    for (const good of ['coal', 'iron'] as const) {
      const book = m.goods[good];
      // A year of prices, for a sliding scale is not cut or raised with every cargo.
      const year = (book.history[id] ?? []).slice(-12);
      const usual = book.norm?.[id];
      if (!year.length || !usual) continue;
      const against = year.reduce((a, b) => a + b, 0) / year.length / ordinaryPrice(state, good) / (usual.reduce((a, b) => a + b, 0) / 12);
      const share = Math.min(MOST_MINERS, (book.rows[id]!.made * 12_000 * FAMILY) / TONS_A_MAN[good] / n);
      mines += SLIDE * share * (against - 1);
    }
    return [id, {
      works: round(Math.min(MOST.works, (WORKS_PULL * hands[id]!) / n), 4),
      building: round(Math.min(MOST.building, (GANGS_PULL * (men[id] ?? 0)) / (n * WORKING)) - ORDINARY, 4),
      mines: round(clamp(mines, -MOST.mines, MOST.mines), 4),
      times: round(times, 4),
      settled: round(clamp(-CROWDING * (state.wages?.rows[id]?.came ?? 0), -MOST.settled, MOST.settled), 4),
    }];
  }));
}

/** Where a region's wage is heading. */
export const wageTarget = (p: WageParts): number => clamp(1 + p.works + p.building + p.mines + p.times + p.settled, ...WAGE_RANGE);

/** A month in what a day's work fetches. In January the states' tax rolls are made up. Mutates the state. */
export function wagesMonth(state: RailGameState): void {
  if (!hasRegionMarkets(state) || !state.regionMarkets) return;
  const { network } = worldOf(state);
  const parts = wageParts(state, network);
  const was = state.wages;
  const folk: Record<string, number> = {};
  const drew: Record<string, number> = {};
  for (const id of network.cities.keys()) {
    const r = regionOf(state, id, network)!;
    const n = people(state, id, network);
    folk[r] = (folk[r] ?? 0) + n;
    drew[r] = (drew[r] ?? 0) + (n * (state.cityGrowth?.drawn?.[id] ?? 0)) / 12;
  }
  const rows: Record<string, WageRow> = {};
  const history: Record<string, number[]> = {};
  for (const [id, p] of Object.entries(parts)) {
    const target = wageTarget(p);
    // A game that has kept no wages opens at the usual one.
    const level = was?.rows[id]?.level ?? 1;
    const came = (was?.rows[id]?.came ?? 0) * (1 - SETTLING) + (drew[id] ?? 0) / Math.max(1, folk[id] ?? 0);
    rows[id] = { ...p, level: round(clamp(level + (target - level) * (target > level ? CLIMB : FALL), ...WAGE_RANGE), 5), came: round(came, 6) };
    history[id] = [...(was?.history[id] ?? []), rows[id]!.level].slice(-HISTORY);
  }
  const all = Object.values(folk).reduce((a, b) => a + b, 0);
  const mean = Object.entries(rows).reduce((s, [id, r]) => s + r.level * (folk[id] ?? 0), 0) / Math.max(1, all);
  const roads: Record<string, number> = {};
  for (const rr of network.railroads.values()) {
    if (!state.companies[rr.id]) continue;
    let miles = 0;
    let sum = 0;
    for (const s of rr.segments) for (const end of [s.from, s.to]) {
      const r = regionOf(state, end, network);
      if (!r) continue;
      miles += s.miles;
      sum += s.miles * rows[r]!.level;
    }
    if (miles > 0) roads[rr.id] = round(sum / miles, 4);
  }
  state.wages = { year: state.year, month: state.month, rows, history, mean: round(mean, 5), roads };
  if (state.month === 12 || !state.taxRolls) keepTaxRoll(state, network);
}

/** What a town pays over its region, for the works that fill it. */
function townExtra(state: RailGameState, city: string, network: Network): number {
  const hands = state.cityGrowth?.hands?.[city] ?? 0;
  return hands > 0 ? Math.min(TOWN_MOST, (TOWN_PULL * hands) / Math.max(1, people(state, city, network))) : 0;
}

/** The going wage in a town against the country's usual: 1 where the game keeps none. */
export function wageAt(state: RailGameState, city: string, network: Network = worldOf(state).network): number {
  if (!state.wages) return 1;
  const r = regionOf(state, city, network);
  return ((r && state.wages.rows[r]?.level) || 1) * (1 + townExtra(state, city, network));
}

/** The going wage on a line between towns, for the gangs that build it. */
export function lineWage(state: RailGameState, towns: string[]): number {
  if (!state.wages || !towns.length) return 1;
  const { network } = worldOf(state);
  return towns.reduce((s, t) => s + (state.wages!.rows[regionOf(state, t, network) ?? '']?.level ?? 1), 0) / towns.length;
}

/** How a region's pay against the rest of the country's moves the newcomers a town there draws. */
export function wageDraw(state: RailGameState, city: string, network: Network): number {
  const w = state.wages;
  const r = w && regionOf(state, city, network);
  if (!w || !r) return 1;
  return clamp(1 + DRAWN * ((w.rows[r]?.level ?? 1) / w.mean - 1), ...DRAWN_RANGE);
}

/** What each person of a region buys against the usual, by what they earn. */
export const spending = (state: Pick<RailGameState, 'wages'>, region: string): number => 1 + SPENDING * ((state.wages?.rows[region]?.level ?? 1) - 1);

// What each state could tax, for the politics to come: its people's property,
// town and country, its railroads and its works. The figures a head are set so
// the larger states come near what the assessors found in 1870.

/** Assessed property for each person in the towns of the map, and for each in the rest of the state. */
const TOWN_PROPERTY = 600;
const COUNTRY_PROPERTY = 300;
/** A mile of railroad on the rolls, and works against what was put into them. */
const TRACK_PROPERTY = 10_000;
const WORKS_PROPERTY = 0.5;
const ROLLS = 20;

/** What the assessors of each state could find to tax this year. */
export function taxable(state: RailGameState, network: Network = worldOf(state).network): Record<string, number> {
  const out: Record<string, number> = {};
  const town: Record<string, number> = {};
  const add = (city: string, dollars: number) => {
    const s = network.cities.get(city)?.state;
    if (s && s in STATE_FACTS) out[s] = (out[s] ?? 0) + dollars;
  };
  for (const [id, c] of network.cities) {
    const n = people(state, id, network);
    town[c.state] = (town[c.state] ?? 0) + n;
    add(id, n * TOWN_PROPERTY * wageAt(state, id, network) * state.costLevel);
  }
  for (const s of Object.keys(out)) out[s]! += Math.max(0, peopleIn(s, state.year) - town[s]!) * COUNTRY_PROPERTY * state.costLevel;
  for (const rr of network.railroads.values()) for (const s of rr.segments) for (const end of [s.from, s.to]) add(end, (s.miles / 2) * TRACK_PROPERTY * state.costLevel);
  for (const w of [...(state.industries ?? []), ...(state.rivalWorks ?? [])]) add(w.city, w.invested * WORKS_PROPERTY);
  return Object.fromEntries(Object.entries(out).map(([s, v]) => [s, Math.round(v / 1e5) * 1e5]));
}

function keepTaxRoll(state: RailGameState, network: Network): void {
  state.taxRolls = [...(state.taxRolls ?? []).filter((r) => r.year !== state.year), { year: state.year, states: taxable(state, network) }].slice(-ROLLS);
}
