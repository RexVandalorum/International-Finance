import { inNation } from './era';
import type { Rng } from '../rng';
import { railroadsAt } from './network';
import { pointMiles } from './towns';
import { coin } from './money';
import type { Shipment } from './operations';
import {
  foundingCostAt, handsOf, improveCost, plantCost, siteCostOf, kindOpen, PEOPLE_PER_HAND, planContext, planWorks, siteProblemFor, SIZES, ownerProblem, takeIn, worksLabel, worksOf, WORKS_SPECS,
  type Ownership, type PlanContext, type Works, type WorksKind,
} from './industry';
import { companyOf, fundsFor, shortOf } from './worksCompany';
import { worldOf, type RailGameState, type RailNews, type World } from './railGame';
import { onMapCities } from './edgeTowns';
import { hasPlant, improvementOf, ownersPlant, plantShare } from './worksPlant';

// Other men's works. The country does not wait for you to build its mills:
// capitalists from the big cities found collieries, furnaces, sawmills and
// packing houses wherever a railroad and something worth working meet, and
// most of all where a strike has just been made. Their freight runs over the
// roads like any other, they crowd your works' markets, their hands fill the
// towns, and a works that pays can be bought from its owners at a price.

export interface RivalWorks {
  id: number;
  kind: WorksKind;
  city: string;
  name: string;
  /** Who owns it, in words: "Pittsburgh capitalists". */
  owner: string;
  /** 0 to 3, as your own works. Others stop at large. */
  size: number;
  /** Months until it opens. */
  building: number;
  yield: number;
  /** Everything put into it. */
  invested: number;
  founded: [number, number];
  /** What it earns a month, smoothed over the last year or so. */
  earn: number;
  /** The improvements its owners have fitted. */
  plant?: string[];
}

/** Monthly odds a company of capitalists founds works somewhere, in ordinary times. */
const FOUND_ODDS = 0.22;
/** Towns looked over each time a company goes looking. */
const LOOKS = 8;
/** The least a year's earnings must return on the cost for them to found it. */
const HURDLE = 0.12;
/** At most this many works of others on a map, one for so many of its towns. */
const TOWNS_PER_WORKS = 10;
const MOST = 16;
/** What other capitalists put their money into: the works that live on what lies under a town or grows round it, and the heavy trades that follow them. */
const THEIR_KINDS: WorksKind[] = ['colliery', 'furnace', 'sawmill', 'oilwells', 'saltworks', 'quarry', 'mine', 'ranch', 'refinery', 'rollingmill', 'packing', 'phosphate', 'tobacco', 'textile', 'resort'];
/** Largest size others build to. */
const LARGEST = 2;
/** Monthly odds of enlarging a works that pays this well a year on its cost. */
const ENLARGE_ODDS = 0.03;
const ENLARGE_AT = 0.2;
/** Monthly odds of closing a works losing this much a year on its cost, after a year open. */
const CLOSE_ODDS = 0.05;
const CLOSE_AT = -0.04;
/** What you must pay the owners over its value to buy them out. */
export const BUYOUT_PREMIUM = 1.2;
/** A strike draws the capitalists: a town with a new strike is this much likelier to be looked over. */
const STRIKE_PULL = 4;

export function rivalWorksOf(state: Pick<RailGameState, 'rivalWorks'>): RivalWorks[] {
  return state.rivalWorks ?? [];
}

/** Other men's works seen as works: they run full time at the going wage and ship the cheapest way. */
function asWorks(r: RivalWorks): Works {
  return {
    id: -r.id, kind: r.kind, city: r.city, name: r.name, size: r.size, building: r.building, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: r.yield, invested: r.invested, founded: r.founded, books: [], paid: 0, ...(r.plant ? { plant: r.plant } : {}),
  };
}

/** The markets as other men see them: no road is theirs, and they know nothing of your secret strikes. */
export function theirContext(state: RailGameState, world: Pick<World, 'network'>): PlanContext {
  return { ...planContext(state, world), mine: () => false, captiveIn: undefined, captiveOut: undefined };
}

/** Every rail shipment other men's works make this month, for the traffic. */
export function rivalShipments(state: RailGameState, world: Pick<World, 'network'>): Shipment[] {
  const list = rivalWorksOf(state).filter((r) => r.building <= 0);
  if (!list.length) return [];
  const ctx = theirContext(state, world);
  return list.flatMap((r) => planWorks(ctx, asWorks(r)).shipments);
}

/** People in each town who came for its works, yours and others', with their families, at full complement. */
export function townPeopleFromWorks(state: Pick<RailGameState, 'industries' | 'rivalWorks'>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const w of worksOf(state)) {
    // Works bought from a town's own men already had their hands living there.
    const n = handsOf(w) - (w.localHands ?? 0);
    if (n !== 0) out[w.city] = (out[w.city] ?? 0) + n * PEOPLE_PER_HAND;
  }
  for (const r of rivalWorksOf(state)) {
    const n = handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building, plant: r.plant });
    if (n > 0) out[r.city] = (out[r.city] ?? 0) + n * PEOPLE_PER_HAND;
  }
  return out;
}

/** What other men's works are worth on their plant and earnings. */
export function rivalValue(r: RivalWorks): number {
  if (r.building > 0) return Math.round(r.invested * 0.9);
  return Math.round(Math.max(r.invested * 0.4, r.invested * 0.55 + 4 * 12 * r.earn));
}

/** What the owners would take to sell you their works. */
export function buyOutPrice(r: RivalWorks): number {
  return Math.round((rivalValue(r) * BUYOUT_PREMIUM) / 1000) * 1000;
}

export function buyOutProblem(state: RailGameState, id: number, own: Ownership = {}): string | null {
  if (state.finished) return 'The game is over.';
  const r = rivalWorksOf(state).find((x) => x.id === id);
  if (!r) return 'No such works.';
  if (r.building > 0) return 'It is not open yet, and the owners will not sell before they have seen it work.';
  if (worksOf(state).some((w) => w.kind === r.kind && w.city === r.city)) return 'You already run works of this kind here.';
  if (ownerProblem(state, own)) return ownerProblem(state, own);
  if (fundsFor(state, own) < buyOutPrice(r)) return shortOf(state, own);
  return null;
}

/** Buy other men's works outright, for a company of yours if `own` names one. Mutates the state. */
export function buyOut(state: RailGameState, id: number, news: RailNews[], own: Ownership = {}): boolean {
  if (buyOutProblem(state, id, own)) return false;
  const r = rivalWorksOf(state).find((x) => x.id === id)!;
  const price = buyOutPrice(r);
  const buyer = companyOf(state, own);
  state.rivalWorks = rivalWorksOf(state).filter((x) => x.id !== id);
  const wid = state.nextWorks ?? 1;
  state.nextWorks = wid + 1;
  takeIn(state, {
    id: wid, kind: r.kind, city: r.city, name: r.name, size: r.size, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: r.yield, invested: price, founded: [state.year, state.month], books: [], paid: 0, ...(hasPlant(state.scenarioId) ? { plant: r.plant ?? [] } : {}),
  }, price, { co: own.co }, `Buys ${r.name} from the ${r.owner} for ${coin(price)}.`);
  news.push({ kind: 'personal', tab: 'industry', text: `${buyer ? `${buyer.name} buys` : 'You buy'} ${r.name} from the ${r.owner} for ${coin(price)}.` });
  return true;
}

/** The big city nearest a town, whose men put their money into works there. */
function ownersFor(world: World, cityId: string): string {
  const here = world.network.cities.get(cityId)!;
  const cities = onMapCities(world.scenario.cities);
  const big = cities.filter((c) => c.population >= 100_000);
  const pool = big.length ? big : [...cities].sort((a, b) => b.population - a.population).slice(0, 3);
  let best = pool[0]!;
  let near = Infinity;
  for (const c of pool) {
    const m = pointMiles([here.lon, here.lat], [c.lon, c.lat]);
    if (m < near) { near = m; best = c; }
  }
  return `${best.name} ${inNation(world.scenario.id, 'capitalists', 'men', 'merchants')}`;
}

/** A year of what a small works of this kind would earn here, to other men, on the times as they are. */
function theirYear(ctx: PlanContext, kind: WorksKind, city: string, cost: number, plant: string[]): number {
  let net = 0;
  for (const month of [3, 9]) net += planWorks({ ...ctx, month }, { kind, city, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: cost, building: 0, plant }).net * 6;
  return net;
}

/** A works' label inside a sentence. */
const worksName = (label: string) => (label.startsWith('Bessemer') ? label : label.toLowerCase());

/** Other owners fit improvements too, each in his own time, once their works pays. Mutates the works. */
function modernize(state: RailGameState, network: World['network'], r: RivalWorks, news: RailNews[]): void {
  if (r.earn <= 0) return;
  for (const id of ownersPlant(r.kind, state.scenarioId, `${r.city}|${r.kind}`, state.year, state.month)) {
    if (r.plant?.includes(id)) continue;
    const i = improvementOf(r.kind, id)!;
    r.invested += improveCost(state, network, r, i);
    (r.plant ??= []).push(id);
    if (i.yield) r.yield = Math.round(r.yield * i.yield * 1000) / 1000;
    if (id === 'bessemer') news.push({ kind: 'report', text: `The ${r.owner} put Bessemer converters into ${r.name}, and it rolls steel rails from now on.` });
    // One at a time, as money comes in.
    return;
  }
}

/** The month at other men's works: building, earning, enlarging and closing, and new ones founded. Mutates the state. */
export function capitalistsMonth(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const world = worldOf(state);
  const { network } = world;
  const list = rivalWorksOf(state);
  const ctx = list.length ? theirContext(state, world) : null;
  const town = (id: string) => network.cities.get(id)?.name ?? id;
  for (const r of [...list]) {
    if (r.building > 0) {
      r.building -= 1;
      if (r.building === 0) news.push({ kind: 'report', text: `The new ${worksName(worksLabel(r.kind, state.year, state.scenarioId, r.plant))} the ${r.owner} put up at ${town(r.city)} begins work.` });
      continue;
    }
    if (!network.cities.has(r.city)) continue;
    modernize(state, network, r, news);
    const p = planWorks(ctx!, asWorks(r));
    r.earn = Math.round(r.earn * 0.85 + p.net * 0.15);
    const yearly = (12 * r.earn) / Math.max(1, r.invested);
    const age = (state.year - r.founded[0]) * 12 + state.month - r.founded[1];
    if (r.size < LARGEST && yearly > ENLARGE_AT && rng.chance(ENLARGE_ODDS)) {
      const cost = siteCostOf(state, network, r.kind, r.city, (SIZES[r.size + 1]!.scale - SIZES[r.size]!.scale) * 0.9).total
        + plantCost(state, network, r.kind, r.city, plantShare(r.kind, r.plant), (SIZES[r.size + 1]!.scale - SIZES[r.size]!.scale) * 0.9);
      r.size += 1;
      r.invested += cost;
      news.push({ kind: 'report', text: `The ${r.owner} enlarge ${r.name}, and it is now a ${SIZES[r.size]!.label.toLowerCase()} works.` });
    } else if (age >= 12 && yearly < CLOSE_AT && rng.chance(CLOSE_ODDS)) {
      state.rivalWorks = rivalWorksOf(state).filter((x) => x.id !== r.id);
      news.push({ kind: 'report', text: `${r.name} at ${town(r.city)} shuts its gates. It never paid its owners, and the hands are let go.` });
    }
  }

  // New works, where a railroad and something worth working meet.
  const most = Math.min(MOST, Math.max(3, Math.floor(network.scenario.cities.length / TOWNS_PER_WORKS)));
  const odds = FOUND_ODDS * (state.economy > 1.03 ? 1.5 : state.economy < 0.92 ? 0.35 : 1);
  if (rivalWorksOf(state).length >= most || !rng.chance(odds)) return;
  // They go where the railroad meets something worth working: a town known for its coal, ore, oil, salt, timber or cattle.
  const served = onMapCities(network.scenario.cities).filter((c) => railroadsAt(network, c.id).length > 0 && (!!c.industry || !!c.hilly || !!c.west));
  if (!served.length) return;
  const fresh = new Set((state.finds ?? []).filter((f) => f.secretUntil === undefined && (state.year - f.year) * 12 + state.month - f.month < 36).map((f) => f.city));
  // Towns with a fresh strike are looked at first.
  const weights = served.map((c) => (fresh.has(c.id) ? STRIKE_PULL : 1));
  const total = weights.reduce((s, w) => s + w, 0);
  const picks = new Set<string>();
  for (let i = 0; i < LOOKS && picks.size < served.length; i++) {
    let u = rng.next() * total;
    let k = 0;
    while (k < served.length - 1 && u >= weights[k]!) { u -= weights[k]!; k++; }
    picks.add(served[k]!.id);
  }
  const look = theirContext(state, world);
  let best: { kind: WorksKind; city: string; roi: number; cost: number; plant: string[] } | null = null;
  for (const city of picks) {
    const here = network.cities.get(city)!;
    for (const kind of THEIR_KINDS) {
      if (!kindOpen(kind, state.scenarioId, state.year)) continue;
      // The mills and refineries follow the iron and the oil, not the big cities: those have their own.
      if ((kind === 'rollingmill' && here.industry !== 'iron') || (kind === 'refinery' && here.industry !== 'oil') || (kind === 'packing' && here.industry !== 'stockyards') || (kind === 'textile' && here.industry !== 'mills')) continue;
      if (siteProblemFor(state, network, kind, city, false)) continue;
      if (worksOf(state).some((w) => w.kind === kind && w.city === city) || rivalWorksOf(state).some((w) => w.kind === kind && w.city === city)) continue;
      // They buy the plant the trade is buying, and pay for it.
      const plant = ownersPlant(kind, state.scenarioId, `${city}|${kind}`, state.year, state.month);
      const cost = foundingCostAt(state, network, kind, city) + plantCost(state, network, kind, city, plantShare(kind, plant), 1);
      const roi = theirYear(look, kind, city, cost, plant) / cost;
      if (roi >= HURDLE && (!best || roi > best.roi)) best = { kind, city, roi, cost, plant };
    }
  }
  if (!best) return;
  const id = state.nextRivalWorks ?? 1;
  state.nextRivalWorks = id + 1;
  const owner = ownersFor(world, best.city);
  const label = worksLabel(best.kind, state.year, state.scenarioId, best.plant);
  const yieldK = Math.round((0.8 + 0.4 * rng.next()) * 100) / 100;
  (state.rivalWorks ??= []).push({
    id, kind: best.kind, city: best.city, name: `${town(best.city)} ${label}`.slice(0, 48), owner, size: 0, building: WORKS_SPECS[best.kind].months,
    yield: yieldK, invested: best.cost, founded: [state.year, state.month], earn: 0, ...(hasPlant(state.scenarioId) ? { plant: best.plant } : {}),
  });
  news.push({ kind: 'report', text: `A company of ${owner} puts up ${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${worksName(label)} at ${town(best.city)}.` });
}
