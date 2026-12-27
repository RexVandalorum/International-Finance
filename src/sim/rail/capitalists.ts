import { inNation } from './era';
import type { Rng } from '../rng';
import { railroadsAt } from './network';
import { pointMiles } from './towns';
import { coin } from './money';
import type { Shipment } from './operations';
import {
  addedPart, addedShipments, foundingCostAt, handsOf, improveCost, plantCost, siteCostOf, kindOpen, PEOPLE_PER_HAND, planContext, planWorks, siteProblemFor, SIZES, ownerProblem, takeIn, worksLabel, worksOf, WORKS_SPECS,
  monthIndex, renewBond, type Ownership, type PlanContext, type Works, type WorksBond, type WorksKind, type WorksMonth, type WorksPlan,
} from './industry';
import { anyCompany, asWorks, companyOf, fundsFor, FORCED_MONTHS, hasCompanies, logCompany, shortOf } from './worksCompany';
import { corpOpen, corpPayroll, headSaving, stretchOf } from './corpOfficers';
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
  /** What it turned out last month, in its own measure. Before its first month at work it is counted at its plant's size. */
  made?: number;
  /** The improvements its owners have fitted. */
  plant?: string[];
  /** The company it belongs to, where its owners have one: see otherCosOf. */
  co?: number;
  /** One of a town's own works. The town's trade and its people already have it in them, so its freight and its hands are not counted again. */
  local?: boolean;
  /** Its hands who lived in the town before the works was counted apart from it. */
  localHands?: number;
  /** A company's works keeps accounts, and may have bonds. */
  books?: WorksMonth[];
  bonds?: WorksBond[];
  /** Months until the plant being added is at work. */
  expanding?: number;
  /** Whoever has it will sell at this price until this month: the creditors of a company that failed, or owners who have given it up. */
  sale?: { price: number; until: number };
  /** Its owners have tried to sell it already. */
  tried?: boolean;
}

/** Monthly odds a company of capitalists founds works somewhere, in ordinary times. */
const FOUND_ODDS = 0.22;
/** How much faster they come in a boom, where works are companies and it is easy to find the money. */
const BOOM_PACE = 5;
/** Towns looked over each time a company goes looking. */
const LOOKS = 8;
/** The least a year's earnings must return on the cost for them to found it. */
const HURDLE = 0.12;
/** At most this many works of others on a map, one for so many of its towns. */
const TOWNS_PER_WORKS = 10;
const MOST = 16;
/** The most where works are companies. There it is the market that thins them out, and this only keeps a map from filling up. */
const MOST_COMPANIES = 40;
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
/** What owners who give a works up will take for it, against its worth. */
const GIVE_UP_PRICE = 0.6;
/** What you must pay the owners over its value to buy them out. */
export const BUYOUT_PREMIUM = 1.2;
/** A strike draws the capitalists: a town with a new strike is this much likelier to be looked over. */
const STRIKE_PULL = 4;

export function rivalWorksOf(state: Pick<RailGameState, 'rivalWorks'>): RivalWorks[] {
  return state.rivalWorks ?? [];
}

/** Whether there is room on the map for another works of theirs. */
export function roomForWorks(state: RailGameState): boolean {
  const towns = worldOf(state).network.scenario.cities.length;
  return newcomers(state).length < (hasCompanies(state.scenarioId) ? MOST_COMPANIES : Math.min(MOST, Math.max(3, Math.floor(towns / TOWNS_PER_WORKS))));
}

/** Works that came to a town besides its own: all but the towns' own that have been made companies. */
export function newcomers(state: Pick<RailGameState, 'rivalWorks'>): RivalWorks[] {
  return rivalWorksOf(state).filter((r) => !r.local);
}

/** The markets as other men see them: no road is theirs, and they know nothing of your secret strikes. */
export function theirContext(state: RailGameState, world: Pick<World, 'network'>): PlanContext {
  return { ...planContext(state, world), mine: () => false, captiveIn: undefined, captiveOut: undefined };
}

/** Every rail shipment other men's works make this month, for the traffic. */
export function rivalShipments(state: RailGameState, world: Pick<World, 'network'>): Shipment[] {
  const list = newcomers(state).filter((r) => r.building <= 0);
  if (!list.length) return [];
  const ctx = theirContext(state, world);
  return list.flatMap((r) => addedShipments(planWorks(ctx, asWorks(r)).shipments, addedPart(r, state.scenarioId)));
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
    const n = r.local ? 0 : handsOf({ kind: r.kind, size: r.size, output: 'full', building: r.building, plant: r.plant }) - (r.localHands ?? 0);
    if (n !== 0) out[r.city] = (out[r.city] ?? 0) + n * PEOPLE_PER_HAND;
  }
  return out;
}

/** What other men's works are worth on their plant and earnings. */
export function rivalValue(r: RivalWorks): number {
  if (r.building > 0) return Math.round(r.invested * 0.9);
  return Math.round(Math.max(r.invested * 0.4, r.invested * 0.55 + 4 * 12 * r.earn));
}

/** Who sells a works, in a sentence. */
export const sellerOf = (r: RivalWorks): string => `the ${r.owner}`;

/** What the owners would take to sell you their works. */
export function buyOutPrice(r: RivalWorks): number {
  if (r.sale) return r.sale.price;
  return Math.round((rivalValue(r) * BUYOUT_PREMIUM) / 1000) * 1000;
}

export function buyOutProblem(state: RailGameState, id: number, own: Ownership = {}): string | null {
  if (state.finished) return 'The game is over.';
  const r = rivalWorksOf(state).find((x) => x.id === id);
  if (!r) return 'No such works.';
  if (r.co !== undefined) return `It belongs to ${anyCompany(state, r.co)?.name ?? 'a company'}. Whoever has the votes there runs it, so buy the shares.`;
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
  const from = sellerOf(r);
  state.rivalWorks = rivalWorksOf(state).filter((x) => x.id !== id);
  const wid = state.nextWorks ?? 1;
  state.nextWorks = wid + 1;
  takeIn(state, {
    id: wid, kind: r.kind, city: r.city, name: r.name, size: r.size, building: 0, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: r.yield, invested: price, founded: [state.year, state.month], books: [], paid: 0, ...(hasPlant(state.scenarioId) ? { plant: r.plant ?? [] } : {}),
    ...(r.localHands ? { localHands: r.localHands } : {}), ...(r.expanding ? { expanding: r.expanding } : {}),
  }, price, { co: own.co }, `Buys ${r.name} from ${from} for ${coin(price)}.`);
  news.push({ kind: 'personal', tab: 'industry', text: `${buyer ? `${buyer.name} buys` : 'You buy'} ${r.name} from ${from} for ${coin(price)}.` });
  return true;
}

/** The big city nearest a town, whose men put their money into works there. */
export function ownersFor(world: World, cityId: string): string {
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
  return `${best.name} ${inNation(world.scenario.id, 'capitalists', 'men', 'merchants', 'merchants')}`;
}

/** A year of what a small works of this kind would earn here, to other men, on the times as they are. */
export function theirYear(ctx: PlanContext, kind: WorksKind, city: string, cost: number, plant: string[]): number {
  let net = 0;
  for (const month of [3, 9]) net += planWorks({ ...ctx, month }, { kind, city, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: 1, invested: cost, building: 0, plant }).net * 6;
  return net;
}

/** A works' label inside a sentence. */
export const worksName = (label: string) => (label.startsWith('Bessemer') ? label : label.toLowerCase());

/** Other owners fit improvements too, each in his own time, once their works pays. Mutates the works. */
function modernize(state: RailGameState, network: World['network'], r: RivalWorks, news: RailNews[]): void {
  if (r.earn <= 0) return;
  const co = anyCompany(state, r.co);
  for (const id of ownersPlant(r.kind, state.scenarioId, `${r.city}|${r.kind}`, state.year, state.month)) {
    if (r.plant?.includes(id)) continue;
    const i = improvementOf(r.kind, id, state.scenarioId)!;
    const cost = improveCost(state, network, r, i);
    if (co) {
      // A company pays out of its treasury, and waits until it has the money.
      if (co.treasury < cost * SPARE) return;
      co.treasury -= cost;
      logCompany(co, state, `Fits ${i.label.toLowerCase()} at ${r.name} for ${coin(cost)}.`);
    }
    r.invested += cost;
    (r.plant ??= []).push(id);
    if (i.yield) r.yield = Math.round(r.yield * i.yield * 1000) / 1000;
    if (id === 'bessemer') news.push({ kind: 'report', text: `${co ? co.name : `The ${r.owner}`} ${co ? 'puts' : 'put'} Bessemer converters into ${r.name}, and it rolls steel rails from now on.` });
    // One at a time, as money comes in.
    return;
  }
}

/** What a company wants in its treasury for each dollar it spends on plant. */
const SPARE = 1.3;
const WORKS_BOOKS = 24;

/** A works you have lost, as other men's. What was being fitted is finished, for it is paid for. Mutates the state for its number only. */
export function asTheirs(state: RailGameState, w: Works, owner: string): RivalWorks {
  const id = state.nextRivalWorks ?? 1;
  state.nextRivalWorks = id + 1;
  const last = w.books.slice(-12);
  return {
    id, kind: w.kind, city: w.city, name: w.name, owner, size: w.size, building: w.building, yield: w.yield, invested: w.invested,
    founded: w.founded, ...(w.books.length ? { made: w.books[w.books.length - 1]!.tons } : {}), earn: last.length ? Math.round(last.reduce((s, b) => s + b.net, 0) / last.length) : 0, plant: [...(w.plant ?? []), ...(w.fitting ? [w.fitting.item] : [])], books: w.books,
    ...(w.co !== undefined ? { co: w.co } : {}), ...(w.bonds?.length ? { bonds: w.bonds } : {}), ...(w.localHands ? { localHands: w.localHands } : {}), ...(w.expanding ? { expanding: w.expanding } : {}),
  };
}

/** A works that has not been sold in time: a town's own goes back to the town's men, one its owners gave up is theirs to shut, and the rest go to the capitalists of the nearest city. Mutates the state. */
function saleEnds(state: RailGameState, r: RivalWorks, news: RailNews[]): void {
  const { price } = r.sale!;
  delete r.sale;
  if (r.tried) return;
  if (r.local) {
    state.rivalWorks = rivalWorksOf(state).filter((x) => x !== r);
    return;
  }
  r.owner = ownersFor(worldOf(state), r.city);
  r.invested = price;
  news.push({ kind: 'report', text: `The ${r.owner} buy ${r.name} from its creditors for ${coin(price)}.` });
}

/** The month's accounts of a works, off its plan. */
export function bookOf(p: WorksPlan, year: number, month: number): WorksMonth {
  return {
    year, month, tons: Math.round(p.tons), revenue: Math.round(p.revenue), freight: Math.round(p.freight), inputs: Math.round(p.inputs), wages: Math.round(p.wages),
    upkeep: Math.round(p.upkeep), net: Math.round(p.net), ...(p.interest > 0 ? { interest: Math.round(p.interest) } : {}),
  };
}

/** The month at a works that belongs to other men's company: what it clears goes to the treasury, which pays off its bonds as they fall due. Mutates the state. */
function companyWorksMonth(state: RailGameState, r: RivalWorks, p: WorksPlan): void {
  const co = anyCompany(state, r.co)!;
  const book = bookOf(p, state.year, state.month);
  // One company's works share one set of heads, as yours do, and one president spread over them all.
  const open = rivalWorksOf(state).filter((x) => x.co === co.id && corpOpen(x));
  if (open.length > 1 && corpOpen(r)) {
    const level = state.costLevel ?? 1;
    const part = corpPayroll(r, level) / Math.max(1, open.reduce((s, x) => s + corpPayroll(x, level), 0));
    const saved = Math.min(book.wages, Math.round((headSaving(open, level) * part) / 12));
    const lost = Math.round(book.revenue * (1 - stretchOf(open.length)));
    book.wages -= saved;
    book.revenue -= lost;
    book.net += saved - lost;
  }
  co.treasury += book.net;
  const books = (r.books ??= []);
  books.push(book);
  if (books.length > WORKS_BOOKS) books.splice(0, books.length - WORKS_BOOKS);
  const now = monthIndex(state.year, state.month);
  for (const b of [...(r.bonds ?? [])]) {
    if (b.due > now) continue;
    if (co.treasury >= b.amount) {
      co.treasury -= b.amount;
      r.bonds = r.bonds!.filter((x) => x.id !== b.id);
      logCompany(co, state, `Pays off ${coin(b.amount)} of bonds as they fall due.`);
    } else {
      const called = renewBond(state, asWorks(r), b);
      co.treasury -= called;
      logCompany(co, state, `Cannot pay off its bonds on ${r.name}. The holders ${called > 0 ? `want ${coin(called)} now and renew the rest` : 'renew them'} at ${(b.rate * 100).toFixed(1)}%.`);
    }
  }
  if (r.bonds && !r.bonds.length) delete r.bonds;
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
      if (r.building === 0) news.push({ kind: 'report', text: `The new ${worksName(worksLabel(r.kind, state.year, state.scenarioId, r.plant))} ${r.co !== undefined ? anyCompany(state, r.co)!.name : `the ${r.owner}`} put up at ${town(r.city)} begins work.` });
      continue;
    }
    if (!network.cities.has(r.city)) continue;
    if (r.expanding && (r.expanding -= 1) <= 0) {
      delete r.expanding;
      r.size += 1;
    }
    if (r.sale && monthIndex(state.year, state.month) >= r.sale.until) {
      saleEnds(state, r, news);
      if (r.local) continue;
    }
    // Its creditors only keep a works going until it is sold.
    if (!r.sale) modernize(state, network, r, news);
    const p = planWorks(ctx!, asWorks(r));
    r.earn = Math.round(r.earn * 0.85 + p.net * 0.15);
    r.made = Math.round(p.tons);
    if (r.co !== undefined) {
      companyWorksMonth(state, r, p);
      continue;
    }
    if (r.sale) continue;
    const yearly = (12 * r.earn) / Math.max(1, r.invested);
    const age = (state.year - r.founded[0]) * 12 + state.month - r.founded[1];
    if (r.size < LARGEST && yearly > ENLARGE_AT && rng.chance(ENLARGE_ODDS)) {
      const cost = siteCostOf(state, network, r.kind, r.city, (SIZES[r.size + 1]!.scale - SIZES[r.size]!.scale) * 0.9).total
        + plantCost(state, network, r.kind, r.city, plantShare(r.kind, r.plant), (SIZES[r.size + 1]!.scale - SIZES[r.size]!.scale) * 0.9);
      r.size += 1;
      r.invested += cost;
      news.push({ kind: 'report', text: `The ${r.owner} enlarge ${r.name}, and it is now a ${SIZES[r.size]!.label.toLowerCase()} works.` });
    } else if (age >= 12 && yearly < CLOSE_AT && rng.chance(CLOSE_ODDS)) {
      if (hasCompanies(state.scenarioId) && !r.tried) {
        // They try to sell it first, for what they can get.
        const price = Math.round((rivalValue(r) * GIVE_UP_PRICE) / 1000) * 1000;
        r.sale = { price, until: monthIndex(state.year, state.month) + FORCED_MONTHS };
        r.tried = true;
        news.push({ kind: 'report', tab: 'industry', text: `${r.name} at ${town(r.city)} has never paid its owners. The ${r.owner} will take ${coin(price)} for it, or shut it.` });
        continue;
      }
      state.rivalWorks = rivalWorksOf(state).filter((x) => x.id !== r.id);
      news.push({ kind: 'report', text: `${r.name} at ${town(r.city)} shuts its gates. It never paid its owners, and the hands are let go.` });
    }
  }

  // New works, where a railroad and something worth working meet.
  const odds = FOUND_ODDS * (state.economy > 1.03 ? (hasCompanies(state.scenarioId) ? BOOM_PACE : 1.5) : state.economy < 0.92 ? 0.35 : 1);
  if (!roomForWorks(state) || !rng.chance(odds)) return;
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
      const cost = foundingCostAt(state, network, kind, city, plant);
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
