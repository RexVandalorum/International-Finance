import { WAGON_RATE, WINDING } from './access';
import { CROPS, cropYear, exportTrend, harvest } from './economy';
import { trafficGrowth } from './growth';
import { SIZES, WORKS_SPECS, type WorksKind } from './industry';
import type { Network } from './network';
import { worldOf, type RailGameState } from './railGame';
import { marketMapOf, type MarketMap } from './scenarios/marketRegions';
import { pointMiles } from './towns';
import { BASE_RATE, SEASON, candidateRoutes, draw, routeCost, type Rates } from './traffic';
import type { City, Freight, Route } from './types';
import { openShare } from './winter';

// The regional markets. Each region of the map trades grain, coal and iron at
// its center, and keeps a ledger of each: what its farms, mines and furnaces
// made this month, what it used, what came in and went out, and what is left
// in the elevators and the yards. The price is how those stores stand against
// what the region likes to keep. Merchants carry a good to wherever it
// fetches more than it costs at home and the freight there.
//
// So far this only watches. It reads the railroads, the works and the crops,
// and nothing else in the game reads it: the freight still moves by the size
// of the towns (traffic.ts), and works sell at the country's price
// (industry.ts). It draws on no random stream.
//
// Quantities are in thousands of tons, and prices in dollars a ton.

export type Good = 'grain' | 'coal' | 'iron';
export const GOODS: Good[] = ['grain', 'coal', 'iron'];
export const GOOD_LABEL: Record<Good, string> = { grain: 'Grain', coal: 'Coal', iron: 'Pig Iron' };

/** A region's month in one good. */
export interface GoodsRow {
  price: number;
  /** In store at the month's end. */
  stock: number;
  /** In store when the month began. */
  opening: number;
  made: number;
  used: number;
  /** Brought from other regions, and sent to them. */
  inward: number;
  outward: number;
  /** Shipped off the map, abroad or down the river to the South, and landed from abroad. */
  exported: number;
  landed: number;
  /** Wanted at the price, and not to be had. */
  short: number;
  /** The mines, furnaces and acres in work against what the towns' growth alone would give. Good years bring more, poor ones fewer. */
  plant: number;
  /** What its makers count a fair price, against the ordinary price: the region's own average when the ledger opened. */
  fair: number;
}

/** One region's shipments to another in the month: from, to, thousands of tons. */
export type GoodsTrade = [string, string, number];

export interface GoodsBook {
  /** What sets the country's wants against its output when the ledger opens, so an ordinary year clears. */
  scale: number;
  rows: Record<string, GoodsRow>;
  trades: GoodsTrade[];
  /** Each region's price at the end of each month, oldest first. */
  history: Record<string, number[]>;
}

export interface RegionMarkets {
  /** The month the ledger last closed. */
  year: number;
  month: number;
  goods: Record<Good, GoodsBook>;
}

const HISTORY = 24;
/** Months of ordinary weather and trade the ledger runs before it opens, to find its level. */
const WARM_UP = 72;

interface GoodSpec {
  freight: Freight;
  /** The works whose product it is, for the price the country counts ordinary. */
  kind: WorksKind;
  /** Months of its use a region likes to keep in store. */
  cover: number;
  /** How hard the price answers to short or heavy stores. */
  bite: number;
  /** How much buyers cut back when it is dear. */
  thrift: number;
  /** How much makers push when it is dear. Farmers feed more of a cheap crop to their hogs. */
  push: number;
  /** What the makers' own price settles at when the ledger opens, against the ordinary price where the goods are sold. */
  home: number;
  /** How much of what is wanted follows the times. */
  times: number;
}

const SPECS: Record<Good, GoodSpec> = {
  grain: { freight: 'grain', kind: 'farm', cover: 2.5, bite: 0.7, thrift: 0.25, push: 0.25, home: 0.6, times: 0.2 },
  coal: { freight: 'coal', kind: 'colliery', cover: 2, bite: 0.7, thrift: 0.35, push: 0.4, home: 0.6, times: 0.8 },
  iron: { freight: 'merchandise', kind: 'furnace', cover: 2, bite: 0.6, thrift: 0.5, push: 0.4, home: 0.9, times: 1.8 },
};

/** Boats carry the bulk goods at this share of the railroads' standard rate. */
const BOAT = 0.35;
/** How much longer the way round the capes is than the road between two seaports. */
const COASTING = 1.5;
/** Dollars a ton to load and unload, whatever the haul. */
const HANDLING = 0.5;
/** No price goes below or above these shares of the ordinary one. */
export const PRICE_FLOOR = 0.2;
export const PRICE_CEILING = 4;
/** How fast the mines, furnaces and acres in work follow the price, a month, and how far they can go. */
const PLANT_PACE = 0.03;
const PLANT_RANGE: [number, number] = [0.1, 3];
/** The least a maker works for as the ledger finds its level, against the usual price of makers. Where a good cannot fetch that, less of it is made. */
const LEAST = 0.7;
/** Share of a seaport's special draw of grain that is for the ships. */
const EXPORT_SHARE = 0.6;
/** What grain fetches at the ports for shipment abroad, against the ordinary price, and how hard the shippers answer to it. */
const ABROAD_PRICE = 1.2;
const ABROAD_PULL = 2;
/** What grain fetches for the boats down the river, which have the haul to New Orleans before them. */
const DOWNRIVER_PRICE = 0.5;
/** How fast the lower river's wants grow a year. */
const DOWNRIVER_GROWTH = 0.03;
/** What British iron costs landed at a seaport, against the ordinary price, under each tariff. */
const LANDED: Record<RailGameState['tariff'], number> = { war: 1.2, reduced: 1.1 };
/** Tons of pig iron a mile of new track takes in rails, chairs and spikes, and a mile of old track each year. */
const IRON_PER_MILE = 105;
const IRON_RENEWAL = 7;
/** Tons of pig iron each person's trade takes a year, before the ledger's scale. */
const IRON_PER_HEAD = 0.05;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;
/** Stores and shipments are kept to the ton, so the books balance to the ton. */
const tons = (x: number) => round(x, 3);

/** Whether this game keeps regional markets. */
export const hasRegionMarkets = (state: Pick<RailGameState, 'scenarioId'>): boolean => !!marketMapOf(state.scenarioId);

/** The price a ton of a good fetches in ordinary times: the one the country's works count on. */
export function ordinaryPrice(state: Pick<RailGameState, 'costLevel'>, good: Good): number {
  return WORKS_SPECS[SPECS[good].kind].price * state.costLevel;
}

/** What the map gives the markets: whose region each town is in, and the ways between the centers. */
interface RegionPlan {
  ids: string[];
  of: Map<string, string>;
  routes: Map<string, Route[]>;
}

const plans = new WeakMap<Network, RegionPlan>();

function planOf(network: Network, map: MarketMap): RegionPlan {
  const known = plans.get(network);
  if (known) return known;
  const centers = map.centers.filter((c) => network.cities.has(c.id));
  const of = new Map<string, string>();
  for (const [id, c] of network.cities) {
    let near = Infinity;
    for (const m of centers) {
      const at = network.cities.get(m.id)!;
      const d = pointMiles([c.lon, c.lat], [at.lon, at.lat]);
      if (d < near) { near = d; of.set(id, m.id); }
    }
  }
  const routes = new Map<string, Route[]>();
  const rail = (id: string) => { const r = centers.find((c) => c.id === id)?.rail; return r && network.cities.has(r) ? r : id; };
  for (const a of centers) for (const b of centers) if (a !== b) routes.set(`${a.id}>${b.id}`, candidateRoutes(network, rail(a.id), rail(b.id)));
  const plan = { ids: centers.map((c) => c.id), of, routes };
  plans.set(network, plan);
  return plan;
}

/** The region each town trades in, by the city at its center. */
export function regionOf(state: RailGameState, city: string): string | undefined {
  const map = marketMapOf(state.scenarioId);
  return map && planOf(worldOf(state).network, map).of.get(city);
}

/** What a ton of a good costs to carry between every two centers this month, by the cheapest way open. */
function carriage(state: RailGameState, network: Network, plan: RegionPlan, map: MarketMap, good: Good): number[][] {
  const freight = SPECS[good].freight;
  const rates: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) rates[id] = c.rateIndex;
  const boats = openShare(state);
  return plan.ids.map((a) => plan.ids.map((b) => {
    if (a === b) return 0;
    const from = network.cities.get(a)!;
    const to = network.cities.get(b)!;
    const miles = pointMiles([from.lon, from.lat], [to.lon, to.lat]) * WINDING;
    const land = Math.min(miles * WAGON_RATE, ...plan.routes.get(`${a}>${b}`)!.map((r) => routeCost(network, r, freight, rates)));
    const sea = map.coast?.includes(a) && map.coast.includes(b) ? (miles * COASTING * BASE_RATE[freight] * BOAT) / 100 : Infinity;
    const water = boats > 0 && waterLinked(from, to) ? Math.min(land, (miles * BASE_RATE[freight] * BOAT) / 100) : land;
    return HANDLING + Math.min(sea, boats * water + (1 - boats) * land);
  }));
}

/** Both on the lakes, the Erie Canal and the Hudson, or both on the Ohio and the Mississippi. */
function waterLinked(a: City, b: City): boolean {
  return !!a.water && !!b.water && (a.water === 'ohio') === (b.water === 'ohio');
}

/** What each region makes and wants in a year, at ordinary prices and in ordinary times. */
interface Yearly {
  made: Record<string, number>;
  wants: Record<string, number>;
  /** Thousands of tons the ships would take, and the boats down the river. */
  abroad: Record<string, number>;
  downriver: Record<string, number>;
  /** Wanted whatever the scale: the railroads' iron, and what the works buy. */
  fixed: Record<string, number>;
}

function yearly(state: RailGameState, network: Network, plan: RegionPlan, map: MarketMap, good: Good): Yearly {
  const none = () => Object.fromEntries(plan.ids.map((id) => [id, 0])) as Record<string, number>;
  const y: Yearly = { made: none(), wants: none(), abroad: none(), downriver: none(), fixed: none() };
  const growth = trafficGrowth(state);
  const hands = state.cityGrowth?.hands ?? {};
  const years = state.year - worldOf(state).scenario.startYear + (state.month - 1) / 12;
  const spread = Math.pow(1 + map.spread[good], years);
  for (const [id, city] of network.cities) {
    const r = plan.of.get(id)!;
    // The works count what they make and use themselves, so their people are left out of the town's own output.
    const now = growth?.[id] ?? 1;
    const index = state.cityGrowth?.index[id] ?? 1;
    const own = now * Math.max(0, 1 - (hands[id] ?? 0) / Math.max(1, city.population * index));
    if (good === 'iron') {
      y.made[r]! += (map.iron[id] ?? 0) * own * spread;
      y.wants[r]! += (city.population / 1000) * IRON_PER_HEAD * now * spread;
    } else {
      y.made[r]! += (city.ships?.[good] ?? 0) * own * spread;
      const special = city.draws?.[good] ?? 0;
      const away = good === 'grain' && city.port === 'sea' ? special * EXPORT_SHARE : 0;
      y.wants[r]! += (draw(city, good) - away) * now * spread;
      y.abroad[r]! += away;
    }
  }
  if (good === 'grain') {
    for (const c of map.centers) if (c.downriver && plan.of.has(c.id)) y.downriver[c.id] = c.downriver * Math.pow(1 + DOWNRIVER_GROWTH, years);
    // The country's exports by the record, shared among the ports by their trade.
    const ports = sum(y.abroad);
    const all = exportTrend(state) / 1000;
    if (ports > 0) for (const id of plan.ids) y.abroad[id]! *= all / ports;
  }
  if (good === 'iron') {
    for (const rr of network.railroads.values()) {
      if (!state.companies[rr.id]) continue;
      for (const s of rr.segments) {
        const each = (s.miles * (s.double ? 2 : 1) * IRON_RENEWAL) / 2000;
        for (const end of [s.from, s.to]) { const r = plan.of.get(end); if (r) y.fixed[r]! += each; }
      }
    }
    for (const p of state.projects) {
      const r = plan.of.get(p.from);
      if (!r || p.stage !== 'building' || !(p.cost > 0)) continue;
      const left = p.miles * Math.max(0, 1 - p.spent / p.cost);
      y.fixed[r]! += ((left * IRON_PER_MILE) / 1000) * (12 / Math.max(1, p.monthsLeft));
    }
  }
  addWorks(state, plan, good, y);
  return y;
}

const PRODUCES: Partial<Record<WorksKind, Good>> = { farm: 'grain', colliery: 'coal', furnace: 'iron' };
const INPUT: Record<string, Good> = { Grain: 'grain', Coal: 'coal', 'Pig iron': 'iron' };

/** What founded works make and buy: yours by last month's books, other men's by the size of their plant. */
function addWorks(state: RailGameState, plan: RegionPlan, good: Good, y: Yearly): void {
  const add = (city: string, kind: WorksKind, made: number) => {
    const r = plan.of.get(city);
    if (!r || !(made > 0)) return;
    if (PRODUCES[kind] === good) y.made[r]! += made;
    for (const i of WORKS_SPECS[kind].inputs ?? []) if (INPUT[i.label] === good) y.fixed[r]! += made * i.per;
  };
  for (const w of state.industries ?? []) if (w.building <= 0) add(w.city, w.kind, ((w.books[w.books.length - 1]?.tons ?? 0) * 12) / 1000);
  for (const w of state.rivalWorks ?? []) if (w.building <= 0) add(w.city, w.kind, (WORKS_SPECS[w.kind].output * SIZES[w.size]!.scale * w.yield) / 1000);
}

/** The harvest a month's grain comes from, against an ordinary one: corn for the most part, and wheat. */
function crop(state: RailGameState): number {
  const y = cropYear(state.year, state.month);
  const of = (id: string) => harvest(state, CROPS.find((c) => c.id === id)!, y);
  return 0.4 * of('wheat') + 0.6 * of('corn');
}

/** Settle one good's month in every region: make, use, ship, then price what is left. */
function settle(state: RailGameState, network: Network, plan: RegionPlan, good: Good, book: GoodsBook, y: Yearly, cost: number[][], calm: boolean): void {
  const s = SPECS[good];
  const ref = ordinaryPrice(state, good);
  const n = plan.ids.length;
  const season = SEASON[s.freight][state.month - 1]! / 12;
  const madeShare = good === 'grain' ? season * (calm ? 1 : crop(state)) : 1 / 12;
  const usedShare = good === 'coal' ? season : 1 / 12;
  const times = calm ? 1 : Math.pow(state.economy, s.times);
  const rows = plan.ids.map((id) => book.rows[id]!);
  const target = plan.ids.map((id) => Math.max(0.5, (s.cover * (y.wants[id]! * book.scale + y.fixed[id]! + y.abroad[id]! + y.downriver[id]! + 0.25 * y.made[id]!)) / 12));
  const priceAt = (i: number, stock: number) => ref * clamp(Math.pow(target[i]! / Math.max(0.001, stock), s.bite), PRICE_FLOOR, PRICE_CEILING);
  const stock = new Array<number>(n);

  rows.forEach((r, i) => {
    const id = plan.ids[i]!;
    r.opening = r.stock;
    r.made = tons(y.made[id]! * madeShare * r.plant * Math.pow(clamp(r.price / (ref * r.fair), 0.5, 2), s.push));
    const wanted = tons((y.wants[id]! * book.scale * times * Math.pow(clamp(r.price / ref, 0.25, 4), -s.thrift) + y.fixed[id]!) * usedShare);
    r.used = wanted;
    r.inward = r.outward = r.exported = r.landed = r.short = 0;
    // A region may stand below nothing until the merchants have been.
    stock[i] = tons(r.opening + r.made - wanted);
  });

  const shipped = trade(stock, cost, priceAt, ref);
  book.trades = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = shipped[i]![j]!;
    if (!(q > 0)) continue;
    rows[i]!.outward = tons(rows[i]!.outward + q);
    rows[j]!.inward = tons(rows[j]!.inward + q);
    book.trades.push([plan.ids[i]!, plan.ids[j]!, q]);
  }

  rows.forEach((r, i) => {
    const id = plan.ids[i]!;
    if (stock[i]! < 0) {
      // No one could bring it at a price they would pay, and they went without.
      r.short = tons(-stock[i]!);
      r.used = tons(r.used - r.short);
      stock[i] = 0;
    }
    const p = priceAt(i, stock[i]!);
    if (y.abroad[id]! + y.downriver[id]! > 0) {
      const pull = (fetches: number) => clamp(Math.pow((ref * fetches) / p, ABROAD_PULL), 0.1, 3);
      const ships = y.abroad[id]! * pull(ABROAD_PRICE) * (calm ? 1 : state.cycle?.abroad ?? 1);
      const boats = y.downriver[id]! * pull(DOWNRIVER_PRICE);
      r.exported = Math.min(tons((ships + boats) / 12), tons(stock[i]! * 0.8));
      stock[i] = tons(stock[i]! - r.exported);
    }
    if (good === 'iron' && network.cities.get(id)?.port === 'sea') {
      // British iron comes in at the seaports until the price is down to what it costs landed there.
      const landed = ref * LANDED[state.tariff];
      if (p > landed) {
        r.landed = tons(Math.max(0, target[i]! * Math.pow(ref / landed, 1 / s.bite) - stock[i]!) * 0.5);
        stock[i] = tons(stock[i]! + r.landed);
      }
    }
    r.stock = stock[i]!;
    r.price = round(priceAt(i, r.stock), 2);
    if (!calm) {
      const h = (book.history[id] ??= []);
      h.push(r.price);
      if (h.length > HISTORY) h.splice(0, h.length - HISTORY);
      // Good prices sink new shafts and break new ground, and poor ones let the old go.
      r.plant = round(clamp(r.plant * (1 + PLANT_PACE * clamp(r.price / (ref * r.fair) - 1, -0.5, 0.5)), ...PLANT_RANGE), 5);
    }
  });
}

/**
 * The merchants' month: each good moves from where it is cheap to where it is
 * dear, the best bargain first, until no shipment pays its freight. Mutates
 * the stocks, and gives back what went from each region to each.
 */
export function trade(stock: number[], cost: number[][], priceAt: (region: number, stock: number) => number, ref: number): number[][] {
  const n = stock.length;
  const sent = stock.map(() => new Array<number>(n).fill(0));
  const enough = ref * 0.01;
  for (let round = 0; round < 250; round++) {
    const price = stock.map((s, i) => priceAt(i, s));
    let best = enough;
    let a = -1;
    let b = -1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const gain = price[j]! - price[i]! - cost[i]![j]!;
      if (gain > best && stock[i]! > 0.01) { best = gain; a = i; b = j; }
    }
    if (a < 0) break;
    // Ship until the bargain is gone, or the store is nearly bare.
    let lo = 0;
    let hi = stock[a]! * 0.95;
    if (priceAt(b, stock[b]! + hi) - priceAt(a, stock[a]! - hi) < cost[a]![b]!) {
      for (let k = 0; k < 14; k++) {
        const q = (lo + hi) / 2;
        if (priceAt(b, stock[b]! + q) - priceAt(a, stock[a]! - q) > cost[a]![b]!) lo = q;
        else hi = q;
      }
    } else lo = hi;
    const q = tons(lo);
    if (!(q > 0)) break;
    stock[a] = tons(stock[a]! - q);
    stock[b] = tons(stock[b]! + q);
    // A load turned back on the road never left.
    const back = Math.min(sent[b]![a]!, q);
    sent[b]![a] = tons(sent[b]![a]! - back);
    sent[a]![b] = tons(sent[a]![b]! + q - back);
  }
  return sent;
}

const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

/** A ledger for a game that has none yet, run through ordinary months until its prices settle. */
export function openMarkets(state: RailGameState): RegionMarkets | undefined {
  const map = marketMapOf(state.scenarioId);
  if (!map) return undefined;
  const { network } = worldOf(state);
  const plan = planOf(network, map);
  const goods = {} as Record<Good, GoodsBook>;
  for (const good of GOODS) {
    const y = yearly(state, network, plan, map, good);
    const ref = ordinaryPrice(state, good);
    const scale = round(Math.max(0.05, (sum(y.made) - sum(y.fixed) - sum(y.abroad) - sum(y.downriver)) / Math.max(1, sum(y.wants))), 5);
    const rows = Object.fromEntries(plan.ids.map((id) => {
      const stock = tons((SPECS[good].cover * (y.wants[id]! * scale + y.fixed[id]! + 0.25 * y.made[id]!)) / 12);
      return [id, { price: ref, stock, opening: stock, made: 0, used: 0, inward: 0, outward: 0, exported: 0, landed: 0, short: 0, plant: 1, fair: SPECS[good].home }];
    }));
    const book: GoodsBook = { scale, rows, trades: [], history: {} };
    const ways = new Map<number, number[][]>();
    const average = Object.fromEntries(plan.ids.map((id) => [id, 0])) as Record<string, number>;
    for (let k = WARM_UP; k > 0; k--) {
      const month = ((state.month - 1 - k) % 12 + 12) % 12 + 1;
      const then = { ...state, month };
      const boats = openShare(then);
      if (!ways.has(boats)) ways.set(boats, carriage(then, network, plan, map, good));
      settle(then, network, plan, good, book, y, ways.get(boats)!, true);
      // The wants are set, all alike, by what leaves the makers their usual price.
      const made = plan.ids.reduce((t, id) => t + rows[id]!.made, 0);
      const mean = plan.ids.reduce((t, id) => t + rows[id]!.price * rows[id]!.made, 0) / Math.max(0.001, made);
      if (k > 12) for (const id of plan.ids) {
        const gap = rows[id]!.price / (ref * SPECS[good].home * LEAST) - 1;
        rows[id]!.plant = round(clamp(rows[id]!.plant * (1 + 0.15 * clamp(gap, -0.7, 0.1)), PLANT_RANGE[0], 1), 5);
      }
      if (k > 12) book.scale = round(book.scale * (1 - 0.1 * clamp(mean / (ref * SPECS[good].home) - 1, -0.5, 0.5)), 5);
      else for (const id of plan.ids) average[id]! += rows[id]!.price / 12;
    }
    for (const id of plan.ids) rows[id]!.fair = round(average[id]! / ref, 4);
    for (const id of plan.ids) book.history[id] = [rows[id]!.price];
    goods[good] = book;
  }
  const [year, month] = state.month === 1 ? [state.year - 1, 12] : [state.year, state.month - 1];
  return { year, month, goods };
}

const opened = new WeakMap<RailGameState, RegionMarkets | undefined>();

/** The markets as they stand, for the screen: a game that has not closed a month yet is shown its opening ledger. */
export function marketsNow(state: RailGameState): RegionMarkets | undefined {
  if (state.regionMarkets) return state.regionMarkets;
  if (!opened.has(state)) opened.set(state, openMarkets(state));
  return opened.get(state);
}

/** The markets' month. Mutates the state. */
export function regionMarketsMonth(state: RailGameState): void {
  const map = marketMapOf(state.scenarioId);
  if (!map) return;
  const m = (state.regionMarkets ??= openMarkets(state)!);
  const { network } = worldOf(state);
  const plan = planOf(network, map);
  for (const good of GOODS) settle(state, network, plan, good, m.goods[good], yearly(state, network, plan, map, good), carriage(state, network, plan, map, good), false);
  m.year = state.year;
  m.month = state.month;
}
