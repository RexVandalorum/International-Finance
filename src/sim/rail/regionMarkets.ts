import { WAGON_RATE, WINDING } from './access';
import { cropOf, CROPS, cropYear, exportTrend, harvest, harvestPriceFactor } from './economy';
import { trafficGrowth } from './growth';
import { addedPart, SIZES, WORKS_SPECS, type WorksKind } from './industry';
import type { Network } from './network';
import { monthlyBill, roadDelays, startYearOf, worldOf, type RailGameState, type RailNews } from './railGame';
import { marketMapOf, type Course, type MarketMap } from './scenarios/marketRegions';
import { pointMiles } from './towns';
import { BASE_RATE, NORTH_COAL_SEASON, SEASON, candidateRoutes, draw, routeCost, type Rates } from './traffic';
import type { City, Freight, Route } from './types';
import { coalStrikes, cutAt, floodsNow, listed, regionCrops } from './marketShocks';
import { onRecord, openShare, usualOpen } from './winter';
import { isWorldMap, isSouth, nationOf } from './era';
import { cottonTown } from './cotton';
import { spending } from './regionWages';

// The regional markets. Each region of the map trades grain, coal and iron at
// its center, and keeps a ledger of each: what its farms, mines and furnaces
// made this month, what it used, what came in and went out, and what is left
// in the elevators and the yards. The price is how those stores stand against
// what the region likes to keep. Merchants carry a good to wherever it
// fetches more than it costs at home and the freight there.
//
// The railroads' grain, coal and iron answer to it. Each region's crop and mines,
// its wants, the prices before the merchants ship and the freight between two
// markets set how much goes that way against the usual (lanePulls), and what
// the roads could not move (bulkFreight.ts) stays in store where it is, so the
// buyers go short and the price climbs. It draws on no random stream.
//
// The goods hang together. A furnace burns two tons of coal for each of iron,
// so when coal is costly less iron is made and its price climbs, and the
// price of rails climbs after it (railPrice.ts). The works men found sell at
// these prices and buy at them (industry.ts).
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
  /** Sold to another region, and left waiting here for want of room on the railroads. */
  held?: number;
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
  /** How each region usually stands to send and to take in each month of the year, January first. Shippers' habits: they follow the times slowly. */
  usual?: Record<string, { send: number[]; take: number[] }>;
  /** The usual railroad charge between two regions, against the ordinary price, keyed "from>to". */
  charge?: Record<string, number>;
  /** Share of the freight between two regions the railroads could not move this month. */
  waiting?: Record<string, number>;
  /** What the railroads left behind last month, against an ordinary month's freight between the two regions. Some of it is offered again. */
  late?: Record<string, number>;
  /** Each region's usual price in each month of the year, January first, against the ordinary price. */
  norm?: Record<string, number[]>;
  /** Thousands of tons the merchants sent between regions this month that the railroads' share of each lane comes to. */
  byRail?: number;
  /** Thousands of tons the railroads did carry between regions this month. With byRail it shows whether the freight and price books stay in step (booksInStep). */
  railed?: number;
  /** Coal only: the year of burning its usual year was learned on, where it is not the northern one. */
  season?: number[];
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
  grain: { freight: 'grain', kind: 'farm', cover: 2.5, bite: 0.7, thrift: 0.25, push: 0.25, home: 0.85, times: 0.2 },
  coal: { freight: 'coal', kind: 'colliery', cover: 2, bite: 0.7, thrift: 0.35, push: 0.4, home: 0.95, times: 0.8 },
  iron: { freight: 'iron', kind: 'furnace', cover: 2, bite: 0.6, thrift: 0.5, push: 0.4, home: 0.9, times: 1.8 },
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
const ABROAD_PRICE = 1.45;
const ABROAD_PULL = 2;
/** What grain fetches for the boats down the river, which have the haul to New Orleans before them. */
const DOWNRIVER_PRICE = 0.75;
/** How fast the lower river's wants grow a year. */
const DOWNRIVER_GROWTH = 0.03;
/** The stores a port will hold of foreign goods, a part of them on the way to other markets, against what it keeps for its own use. */
const TRANSIT = 1.5;
/** What British iron costs landed at a seaport, against the ordinary price, under each tariff. */
const LANDED: Record<RailGameState['tariff'], number> = { war: 1.2, reduced: 1.1 };
/** The least of what a country makes that its own people use, however much the record sends abroad. */
const LEFT_HOME = 0.3;
/** Tons of pig iron a mile of new track takes in rails, chairs and spikes, and a mile of old track each year. */
const IRON_PER_MILE = 105;
const IRON_RENEWAL = 7;
/** Tons of pig iron each person's trade takes a year, before the ledger's scale. */
const IRON_PER_HEAD = 0.05;

/** Tons of coal a furnace burns for each ton of iron. */
export const COAL_PER_IRON = 2;
/** The least and the most of its usual work a furnace does for the price of its coal. */
const FURNACE_RANGE: [number, number] = [0.4, 1.15];

/** How hard the freight a region sends or takes answers to its price before the merchants ship. */
const PRICE_PULL = 0.3;
/** And to how much it makes and wants. */
const TRADE_PULL = 0.65;
/** And to the railroads' charge, for each ordinary price of a ton. */
const CHARGE_PULL = 0.8;
/** Share of what waited last month that is offered again in this. The rest finds a buyer nearer home. */
const AGAIN = 0.6;
/** Share of a lane's freight left behind at which the merchants give the railroads up for the month. */
const CHOKED = 0.9;
/** The least and the most a lane carries against the usual, and the most with what waited. */
const PULL_RANGE: [number, number] = [0.4, 1.8];
const MOST_PULL = 2.5;
/** How closely the commodity pits follow the regional markets, and how far those can carry them. */
const FOLLOWS = 0.6;
const FOLLOW_RANGE: [number, number] = [0.55, 1.8];
/** How far shippers' habits move to the new state of things each time a month comes round, and each month for the charges. */
const HABIT = 0.2;
const CHARGE_HABIT = HABIT / 12;

/** The part of what the cotton country's depots send that is corn. The rest is cotton, which goes by its own season (cotton.ts). */
const CORN_PART = 0.25;
/** The Mississippi was shut below Cairo from the spring of 1861 until Vicksburg fell. */
const RIVER_SHUT = [1861 * 12 + 4, 1863 * 12 + 6] as const;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;
/** Stores and shipments are kept to the ton, so the books balance to the ton. */
const tons = (x: number) => round(x, 3);

/** A figure for a year from a short table, drawn straight between the years and held flat past its ends. */
function alongYears(table: [year: number, value: number][], year: number): number {
  const k = table.findIndex(([y]) => y > year);
  if (k === 0) return table[0]![1];
  if (k < 0) return table.at(-1)![1];
  const [y0, v0] = table[k - 1]!;
  const [y1, v1] = table[k]!;
  return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
}

/** The year by the record, on the calendar the map was made for. */
const recordYear = (state: Pick<RailGameState, 'year' | 'month' | 'sandbox'>): number => state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;

/** A figure's course: by the record where it has one, or else growing with the country. */
const along = (x: Course, year: number, growth = 1): number => (typeof x === 'number' ? x * growth : alongYears(x, year));

/** What good railroad bonds pay in this country now, against America's. */
export function interestLevel(state: Pick<RailGameState, 'scenarioId' | 'year' | 'month' | 'sandbox'>): number {
  const course = marketMapOf(state.scenarioId)?.interest;
  return course ? alongYears(course, recordYear(state)) : 1;
}

/** Whether the war has the river to New Orleans closed. */
function riverShut(state: RailGameState): boolean {
  const now = state.year * 12 + state.month - 1;
  return nationOf(state.scenarioId) === 'us' && !isWorldMap(state.scenarioId) && onRecord(state) && startYearOf(state) <= state.year && now >= RIVER_SHUT[0] && now < RIVER_SHUT[1];
}

/** A town of the South whose grain cars carry cotton. */
export const inCotton = (state: Pick<RailGameState, 'scenarioId'>, c: City | undefined): boolean => isSouth(state.scenarioId) && !!c && cottonTown(c);

/** Whether any of what leaves the map from a region is for Europe. */
export function shipsAbroad(state: Pick<RailGameState, 'scenarioId'>, id: string): boolean {
  const map = marketMapOf(state.scenarioId);
  return !map?.waters || !!map.exports?.ports[id] || (!!map.foreign && !!map.centers.find((c) => c.id === id)?.outward?.grain);
}

/** What a ledger calls the goods that come from off the map and go there, and how they travel: one region's, or the whole country's with none given. */
export function offMap(state: Pick<RailGameState, 'scenarioId'>, good: Good, id?: string): { from: string; fromTip?: string; toTip: string } {
  const map = marketMapOf(state.scenarioId);
  const both = 'Abroad from the seaports, or down the river to the South';
  if (!map?.waters) return { from: 'Landed from abroad', toTip: both };
  const here = map.centers.filter((c) => id === undefined || c.id === id);
  if (map.foreign) return { from: 'Landed from abroad', toTip: 'To foreign buyers' };
  const abroad = good === 'grain' && here.some((c) => shipsAbroad(state, c.id));
  const south = good === 'grain' && here.some((c) => c.downriver);
  return {
    ...(here.some((c) => c.inward?.[good]) ? { from: 'Brought from off the map', fromTip: 'By boat or by wagon, from places the map does not show' } : { from: 'Landed from abroad' }),
    toTip: abroad && south ? both : abroad ? 'Abroad from the seaports' : south ? 'Down the river to the South' : 'By boat or by wagon, to places the map does not show',
  };
}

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
  /** Each region's share of the map's grain. */
  farms: number[];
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
  const ids = centers.map((c) => c.id);
  const grown = ids.map(() => 0);
  for (const [id, c] of network.cities) grown[ids.indexOf(of.get(id)!)]! += c.ships?.grain ?? 0;
  const all = Math.max(1, grown.reduce((a, b) => a + b, 0));
  const plan = { ids, of, routes, farms: grown.map((g) => g / all) };
  plans.set(network, plan);
  return plan;
}

/** The regions this game's markets keep a ledger for, by the city at each one's center. Empty on a map without markets. */
export function marketRegionIds(state: RailGameState, network: Network = worldOf(state).network): string[] {
  const map = marketMapOf(state.scenarioId);
  return map ? planOf(network, map).ids : [];
}

/** The region each town trades in, by the city at its center. */
export function regionOf(state: RailGameState, city: string, network: Network = worldOf(state).network): string | undefined {
  const map = marketMapOf(state.scenarioId);
  return map && planOf(network, map).of.get(city);
}

/** The ways between every two centers this month: what a ton costs by the cheapest, how much of it goes by rail, and what the railroads alone would charge. */
interface Ways {
  cost: number[][];
  rail: number[][];
  charge: number[][];
}

/** The roads' charges as a shipper reckons them, late trains counted. */
function chargesNow(state: RailGameState): Rates {
  const late = roadDelays(state);
  return Object.fromEntries(Object.entries(state.companies).map(([id, c]) => [id, c.rateIndex * (1 + (late[id] ?? 0))]));
}

function carriage(state: RailGameState, network: Network, plan: RegionPlan, map: MarketMap, good: Good, rates: Rates, boats = openShare(state), waiting: Record<string, number> = {}): Ways {
  const freight = SPECS[good].freight;
  const ways: Ways = { cost: [], rail: [], charge: [] };
  plan.ids.forEach((a, i) => plan.ids.forEach((b, j) => {
    const set = (cost: number, rail: number, charge: number) => { (ways.cost[i] ??= [])[j] = cost; (ways.rail[i] ??= [])[j] = rail; (ways.charge[i] ??= [])[j] = charge; };
    if (a === b) return set(0, 0, 0);
    const from = network.cities.get(a)!;
    const to = network.cities.get(b)!;
    const miles = pointMiles([from.lon, from.lat], [to.lon, to.lat]) * WINDING;
    const charge = Math.min(...plan.routes.get(`${a}>${b}`)!.map((r) => routeCost(network, r, freight, rates)));
    // Where the railroads leave nearly all of it behind, the merchants look for another way.
    const choked = (waiting[`${a}>${b}`] ?? 0) >= CHOKED;
    const land = Math.min(miles * WAGON_RATE, choked ? Infinity : charge);
    const sea = map.coast?.includes(a) && map.coast.includes(b) ? (miles * COASTING * BASE_RATE[freight] * BOAT) / 100 : Infinity;
    const way = waterWay(map, from, to);
    const run = way ? (way.ice ? boats : 1) : 0;
    const water = run > 0 ? Math.min(land, (miles * BASE_RATE[freight] * BOAT * (way?.toll ?? 1)) / 100) : land;
    const inland = run * water + (1 - run) * land;
    // A lane the boats work goes by rail only while they are laid up.
    set(HANDLING + Math.min(sea, inland), sea < inland || choked || charge > land ? 0 : water < land ? 1 - run : 1, charge);
  }));
  return ways;
}

/** The water that joins two centers, and whether it freezes. */
function waterWay(map: MarketMap, a: City, b: City): { ice?: boolean; toll?: number } | undefined {
  if (!map.waters) return waterLinked(a, b) ? { ice: true } : undefined;
  return map.waters.find((w) => w.centers.includes(a.id) && w.centers.includes(b.id));
}

/** Both on the lakes, the Erie Canal and the Hudson, or both on the Ohio and the Mississippi. */
function waterLinked(a: City, b: City): boolean {
  return !!a.water && !!b.water && (a.water === 'ohio') === (b.water === 'ohio') && a.waterway === b.waterway;
}

/** What each region makes and wants in a year, at ordinary prices and in ordinary times. */
interface Yearly {
  made: Record<string, number>;
  wants: Record<string, number>;
  /** Thousands of tons the ships would take, and the boats down the river. */
  abroad: Record<string, number>;
  downriver: Record<string, number>;
  /** Thousands of tons that come in from beyond the map at their landed price, and that price against the ordinary. */
  inward: Record<string, number>;
  landed: Record<string, number>;
  /** Wanted whatever the scale: the railroads' iron, and what the works buy. */
  fixed: Record<string, number>;
  /** Of what is made, what the miners' strikes keep in the ground. */
  struck: Record<string, number>;
}

function yearly(state: RailGameState, network: Network, plan: RegionPlan, map: MarketMap, good: Good): Yearly {
  const none = () => Object.fromEntries(plan.ids.map((id) => [id, 0])) as Record<string, number>;
  const y: Yearly = { made: none(), wants: none(), abroad: none(), downriver: none(), inward: none(), landed: none(), fixed: none(), struck: none() };
  const cut = good === 'coal' ? cutAt(state) : {};
  const growth = trafficGrowth(state);
  const hands = state.cityGrowth?.hands ?? {};
  const years = state.year - worldOf(state).scenario.startYear + (state.month - 1) / 12;
  const spread = Math.pow(1 + map.spread[good], years);
  const when = recordYear(state);
  const crops = good === 'grain' && map.farms ? alongYears(map.farms, when) : undefined;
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
      const cotton = good === 'grain' && inCotton(state, city);
      const made = ((city.ships?.[good] ?? 0) * (cotton ? CORN_PART : 1) + (good === 'coal' ? map.pits?.[id] ?? 0 : 0)) * (crops ?? own * spread);
      y.made[r]! += made;
      y.struck[r]! += made * (cut[id] ?? 0);
      const special = city.draws?.[good] ?? 0;
      // In the South what the ports draw is cotton for the ships. The grain that goes abroad is the record's.
      // So is the coal the docks of Cardiff and the Tyne draw, where the record gives what they ship.
      const away = city.port !== 'sea' ? 0 : good === 'grain' ? special * (isSouth(state.scenarioId) ? 1 : EXPORT_SHARE) : map.foreign && map.centers.find((c) => c.id === r)?.outward?.coal ? special : 0;
      y.wants[r]! += (draw(city, good) - away) * now * spread;
      if (good === 'grain') y.abroad[r]! += away;
    }
  }
  if (good === 'grain') {
    if (!riverShut(state)) for (const c of map.centers) if (c.downriver && plan.of.has(c.id)) y.downriver[c.id] = c.downriver * Math.pow(1 + DOWNRIVER_GROWTH, years);
    // The exports by the record, shared among the ports by their trade.
    if (map.exports) {
      const all = alongYears(map.exports.tons, when);
      for (const id of plan.ids) y.abroad[id] = all * (map.exports.ports[id] ?? 0);
    } else {
      const ports = sum(y.abroad);
      const all = exportTrend(state) / 1000;
      if (ports > 0) for (const id of plan.ids) y.abroad[id]! *= all / ports;
    }
  }
  for (const c of map.centers) if (c.outward?.[good] && plan.of.has(c.id)) y.downriver[c.id] = along(c.outward[good], when, Math.pow(1 + DOWNRIVER_GROWTH, years));
  if (map.centers.some((c) => c.inward?.[good])) {
    // The boats bring more as the country fills.
    const folk = [...network.cities].reduce(([was, is], [id, c]) => [was + c.population, is + c.population * (growth?.[id] ?? 1)] as [number, number], [0, 0] as [number, number]);
    const grown = (folk[0] > 0 ? folk[1] / folk[0] : 1) * spread;
    for (const c of map.centers) {
      const comes = c.inward?.[good];
      if (!comes || !plan.of.has(c.id)) continue;
      y.inward[c.id] = along(comes[0], when, grown);
      y.landed[c.id] = along(comes[1], when);
    }
  }
  if (map.paced) {
    // Over many decades the towns come to use what the mines, the furnaces and the ships can bring them, and no more.
    const made = sum(y.made);
    const left = Math.max(LEFT_HOME * made, made + sum(y.inward) - sum(y.abroad) - sum(y.downriver));
    const all = sum(y.wants);
    if (all > 0) for (const id of plan.ids) y.wants[id]! *= left / all;
  }
  if (good === 'iron') {
    for (const rr of network.railroads.values()) {
      if (!state.companies[rr.id]) continue;
      for (const s of rr.segments) {
        const each = (s.miles * (s.double ? 2 : 1) * IRON_RENEWAL) / 2000;
        for (const end of [s.from, s.to]) { const r = plan.of.get(end); if (r) y.fixed[r]! += each; }
      }
    }
    // Rails go down as the work is paid for, at a year's rate. The month's own record counts once there is one; a game just opened has only its plans.
    const add = (from: string, miles: number) => {
      const r = plan.of.get(from);
      if (r && miles > 0) y.fixed[r]! += ((miles * IRON_PER_MILE * (map.railsHere ?? 1)) / 1000) * 12;
    };
    if (state.railsLaid) for (const [from, miles] of Object.entries(state.railsLaid)) add(from, miles);
    else for (const p of state.projects) {
      if (p.stage !== 'building' || p.held || p.stalled || !(p.cost > 0)) continue;
      add(p.from, p.miles * Math.max(0, Math.min(1 - p.spent / p.cost, monthlyBill(p) / p.cost)));
    }
  }
  // People in good pay buy more, and burn more coal.
  if (good !== 'iron') for (const id of plan.ids) y.wants[id]! *= spending(state, id);
  addWorks(state, plan, good, y);
  return y;
}

const PRODUCES: Partial<Record<WorksKind, Good>> = { farm: 'grain', colliery: 'coal', furnace: 'iron' };
const INPUT: Record<string, Good> = { Grain: 'grain', Coal: 'coal', 'Pig iron': 'iron' };

/** What founded works make and buy, by what each turned out last month. */
function addWorks(state: RailGameState, plan: RegionPlan, good: Good, y: Yearly): void {
  const add = (city: string, kind: WorksKind, made: number) => {
    const r = plan.of.get(city);
    if (!r || !(made > 0)) return;
    if (PRODUCES[kind] === good) y.made[r]! += made;
    for (const i of WORKS_SPECS[kind].inputs ?? []) if (INPUT[i.label] === good) y.fixed[r]! += made * i.per;
  };
  for (const w of state.industries ?? []) if (w.building <= 0) add(w.city, w.kind, (((w.books[w.books.length - 1]?.tons ?? 0) * 12) / 1000) * addedPart(w, state.scenarioId));
  for (const w of state.rivalWorks ?? []) {
    if (w.building > 0 || w.local) continue;
    const year = w.made !== undefined ? w.made * 12 : WORKS_SPECS[w.kind].output * SIZES[w.size]!.scale * w.yield;
    add(w.city, w.kind, (year * addedPart(w, state.scenarioId)) / 1000);
  }
}

/** The harvest a month's grain comes from, against an ordinary one: corn for the most part, and wheat. */
function crop(state: RailGameState): number {
  const y = cropYear(state.year, state.month);
  const of = (id: string) => harvest(state, CROPS.find((c) => c.id === id)!, y);
  return 0.4 * of('wheat') + 0.6 * of('corn');
}

/** What each region's farms, mines and furnaces turn out this month against an ordinary one, by its harvest, its strikes and its coal. */
function yields(state: RailGameState, plan: RegionPlan, good: Good, y: Yearly): number[] {
  if (good === 'grain') return regionCrops(state, plan.ids, plan.farms, crop(state));
  if (good === 'iron') return furnaces(state, plan);
  return plan.ids.map((id) => (y.struck[id]! > 0 ? 1 - y.struck[id]! / y.made[id]! : 1));
}

/** Each region's crop now in the elevators, against an ordinary one, and its share of the map's grain. */
export function harvestsNow(state: RailGameState): Record<string, { crop: number; share: number }> {
  const map = marketMapOf(state.scenarioId);
  if (!map) return {};
  const plan = planOf(worldOf(state).network, map);
  const crops = regionCrops(state, plan.ids, plan.farms, crop(state));
  return Object.fromEntries(plan.ids.map((id, i) => [id, { crop: crops[i]!, share: plan.farms[i]! }]));
}

/** How far apart the best and the worst harvests must be for the papers to remark on it, and the least a region must grow to be named. */
const UNEVEN = 0.15;
const NOTED = 0.08;

/** Word of an uneven harvest, in September when it is in. */
export function harvestNews(state: RailGameState): RailNews[] {
  if (state.month !== 9 || !hasRegionMarkets(state)) return [];
  const rows = Object.entries(harvestsNow(state)).filter(([, h]) => h.share >= NOTED).sort((a, b) => b[1].crop - a[1].crop);
  const [best, worst] = [rows[0], rows.at(-1)];
  if (!best || !worst || best[1].crop - worst[1].crop < UNEVEN) return [];
  const name = (id: string) => worldOf(state).network.cities.get(id)?.name ?? id;
  const word = (x: number) => (Math.abs(x - 1) < 0.025 ? 'about the usual crop' : `${Math.round(Math.abs(x - 1) * 20) * 5} percent ${x > 1 ? 'above' : 'below'} a usual crop`);
  return [{ kind: 'market', text: `The harvest is uneven. The country around ${name(best[0])} brings in ${word(best[1].crop)}, and the country around ${name(worst[0])} ${word(worst[1].crop)}.` }];
}

/** What is out of the ordinary in a region's market, for the screen. */
export interface RegionNote { label: string; tip: string }
/** The least a crop must stray to be marked, and the least of the map's grain a region must grow. */
const ODD_CROP = 0.12;
const FARMS = 0.02;

/** The least the price of coal must cut a region's furnaces to be marked, and the least iron it must make. */
const ODD_FURNACES = 0.06;
const FURNACES = 0.5;

/** Strikes, floods, odd harvests and costly coal now at work in each region, for one good. */
export function regionNotes(state: RailGameState, good: Good): Record<string, RegionNote[]> {
  const notes: Record<string, RegionNote[]> = {};
  const { network } = worldOf(state);
  const add = (towns: string[], note: RegionNote) => { for (const r of new Set(towns.filter((t) => network.cities.has(t)).map((t) => regionOf(state, t, network)!))) (notes[r] ??= []).push(note); };
  if (good === 'iron') {
    const plan = planOf(network, marketMapOf(state.scenarioId)!);
    furnaces(state, plan).forEach((k, i) => {
      if (k > 1 - ODD_FURNACES || (state.regionMarkets?.goods.iron.rows[plan.ids[i]!]!.made ?? 0) < FURNACES) return;
      const lack = coalLack(state, plan.ids[i]!) >= ODD_FURNACES / 2;
      add([plan.ids[i]!], lack
        ? { label: 'Short of coal', tip: `The furnaces here make about ${Math.round((1 - k) * 100)}% less, for coal is scarce and dear` }
        : { label: 'Costly coal', tip: `The furnaces here make about ${Math.round((1 - k) * 100)}% less for the price of their coal` });
    });
    return notes;
  }
  if (good === 'coal') {
    // One mark for a region, however many of its fields are out.
    const out: Record<string, string[]> = {};
    for (const { field } of coalStrikes(state)) for (const r of new Set(field.towns.filter((t) => network.cities.has(t)).map((t) => regionOf(state, t, network)!))) (out[r] ??= []).push(field.name);
    for (const [r, names] of Object.entries(out)) add([r], { label: 'Strike', tip: `The miners of the ${listed(names)} ${names.length > 1 ? 'fields' : 'field'} are out` });
  } else for (const [id, { crop, share }] of Object.entries(harvestsNow(state))) {
    if (share >= FARMS && Math.abs(crop - 1) >= ODD_CROP) add([id], { label: crop > 1 ? 'Big crop' : 'Short crop', tip: `The last harvest here was ${Math.round(Math.abs(crop - 1) * 100)}% ${crop > 1 ? 'above' : 'below'} a usual one` });
  }
  for (const r of floodsNow(state)) add(r.towns, { label: 'Flood', tip: `The ${r.name} is in flood this month` });
  return notes;
}

/** The part of a region's coal its buyers went without this month (or last, before the coal market has closed). */
function coalLack(state: RailGameState, id: string): number {
  const r = state.regionMarkets?.goods.coal.rows[id];
  if (!r || !(r.short > 0)) return 0;
  return Math.min(1, r.short / Math.max(0.001, r.used + r.short));
}

/** What coal does to each region's furnaces: they make less iron when it costs them more than it usually does, and none from the coal that could not be had. */
function furnaces(state: RailGameState, plan: RegionPlan): number[] {
  const coal = state.regionMarkets?.goods.coal;
  const coalRef = ordinaryPrice(state, 'coal');
  const ironRef = ordinaryPrice(state, 'iron') * SPECS.iron.home;
  return plan.ids.map((id) => {
    const usual = coal?.norm?.[id]?.[state.month - 1];
    if (!coal || usual === undefined) return 1;
    // The furnaces go without in the same part as the region's other buyers.
    return clamp(1 - (COAL_PER_IRON * (coal.rows[id]!.price - usual * coalRef)) / ironRef, ...FURNACE_RANGE) * (1 - coalLack(state, id));
  });
}

/** How hard each region's furnaces work for the price of their coal, against their usual work. */
export function furnacesNow(state: RailGameState): Record<string, number> {
  const map = marketMapOf(state.scenarioId);
  if (!map) return {};
  const plan = planOf(worldOf(state).network, map);
  const work = furnaces(state, plan);
  return Object.fromEntries(plan.ids.map((id, i) => [id, work[i]!]));
}

/** One region's month before the merchants ship: what it makes and wants, what it has left, and how the first two stand against its towns' growth alone. */
interface Before { made: number; wanted: number; stock: number; makes: number; wants: number }
interface MonthBefore { priceAt: (region: number, stock: number) => number; target: number[]; before: Before[] }

/** What prices a region's stores, and what each region makes and wants this month. */
function monthBefore(state: RailGameState, plan: RegionPlan, good: Good, book: GoodsBook, y: Yearly, calm: boolean): MonthBefore {
  const s = SPECS[good];
  const ref = ordinaryPrice(state, good);
  const season = SEASON[s.freight][state.month - 1]! / 12;
  const madeShare = good === 'grain' ? season : 1 / 12;
  const out = calm ? plan.ids.map(() => 1) : yields(state, plan, good, y);
  const usedShare = good === 'coal' ? season : 1 / 12;
  const times = calm ? 1 : Math.pow(state.economy, s.times);
  const map = marketMapOf(state.scenarioId);
  const lay = good === 'coal' ? plan.ids.map((id) => {
    const months = layUp(state, id);
    // A place where coal is always dear counts its months at the price it is used to.
    return months && months * Math.pow(clamp(book.rows[id]!.fair, 1, 2.4), 1 / s.bite);
  }) : [];
  const target = plan.ids.map((id, i) => Math.max(0.5, ((lay[i] ?? 0) * (y.wants[id]! * book.scale + y.fixed[id]!) + s.cover * (y.wants[id]! * book.scale + y.fixed[id]! + y.abroad[id]! + y.downriver[id]! + 0.25 * y.made[id]! + (map?.stores ?? 0) * y.inward[id]!)) / 12));
  const priceAt = (i: number, stock: number) => ref * clamp(Math.pow(target[i]! / Math.max(0.001, stock), s.bite), PRICE_FLOOR, PRICE_CEILING);
  const before = plan.ids.map((id, i) => {
    const r = book.rows[id]!;
    const effort = r.plant * Math.pow(clamp(r.price / (ref * r.fair), 0.5, 2), s.push);
    const thrift = Math.pow(clamp(r.price / ref, 0.25, 4), -s.thrift);
    const own = y.wants[id]! * book.scale;
    const made = tons(y.made[id]! * madeShare * out[i]! * effort);
    const wanted = tons((own * times * thrift + y.fixed[id]!) * usedShare);
    const ships = y.abroad[id]!;
    const all = own + y.fixed[id]! + ships;
    return {
      made, wanted, stock: tons(r.stock + made - wanted),
      makes: effort * out[i]!,
      // The times are left out: the railroads count them for themselves.
      wants: all > 0 ? (own * thrift + y.fixed[id]! + ships * (calm ? 1 : state.cycle?.abroad ?? 1)) / all : 1,
    };
  });
  return { priceAt, target, before };
}

/** How each region stands to send a good and to take it in this month. A cheap market with much to sell sends more, and one that wants it badly takes more. */
function stands(good: Good, b: MonthBefore): { send: number; take: number }[] {
  return b.before.map((r, i) => {
    // The price as it stands before the merchants ship. Half the usual store is counted in, so a region that lives from hand to mouth does not swing on a few tons.
    const p = Math.pow((1.5 * b.target[i]!) / Math.max(0.25 * b.target[i]!, r.stock + 0.5 * b.target[i]!), SPECS[good].bite);
    return { send: Math.pow(r.makes, TRADE_PULL) * Math.pow(p, -PRICE_PULL), take: Math.pow(r.wants, TRADE_PULL) * Math.pow(p, PRICE_PULL) };
  });
}

/** Months of its wants a town the ice shuts in keeps in store beyond the usual, by the month: the coal comes up before the boats stop, and is burned down by spring. */
const FOR_WINTER = [2.2, 1.4, 0.6, 0, 0, 0, 0, 0, 1, 2.2, 3.5, 3];
function layUp(state: RailGameState, id: string): number {
  return marketMapOf(state.scenarioId)?.waters?.some((w) => w.ice && w.centers.includes(id)) ? FOR_WINTER[state.month - 1]! : 0;
}

/** Settle one good's month in every region: make, use, ship, then price what is left. */
function settle(state: RailGameState, network: Network, plan: RegionPlan, good: Good, book: GoodsBook, y: Yearly, ways: Ways, calm: boolean): void {
  const s = SPECS[good];
  const map = marketMapOf(state.scenarioId);
  const ref = ordinaryPrice(state, good);
  const n = plan.ids.length;
  const rows = plan.ids.map((id) => book.rows[id]!);
  const { priceAt, target, before } = monthBefore(state, plan, good, book, y, calm);
  // A region may stand below nothing until the merchants have been.
  const stock = before.map((b) => b.stock);
  rows.forEach((r, i) => {
    r.opening = r.stock;
    r.made = before[i]!.made;
    r.used = before[i]!.wanted;
    r.inward = r.outward = r.exported = r.landed = r.short = 0;
    delete r.held;
  });

  const shipped = trade(stock, ways.cost, priceAt, ref, map?.paced);
  if (!calm && book.waiting) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    // What the railroads could not move never left. A region that sent the same goods on cannot give back more than it has and uses.
    const late = (book.waiting[`${plan.ids[i]}>${plan.ids[j]}`] ?? 0) * ways.rail[i]![j]!;
    const wants = shipped[i]![j]! * late;
    // It can wait for half its store. Past that, what was only passing through never went on either.
    const through = shipped[j]!.reduce((t, q, k) => (k === i ? t : t + q), 0);
    const cut = through > 0 ? Math.min(1, Math.max(0, wants - Math.max(0, stock[j]!) / 2) / through) : 0;
    if (cut > 0) for (let k = 0; k < n; k++) {
      const less = k === i ? 0 : tons(Math.max(0, Math.min(shipped[j]![k]! * cut, stock[k]! + rows[k]!.used)));
      if (!(less > 0)) continue;
      shipped[j]![k] = tons(shipped[j]![k]! - less);
      stock[j] = tons(stock[j]! + less);
      stock[k] = tons(stock[k]! - less);
    }
    const back = tons(Math.max(0, Math.min(wants, stock[j]! + rows[j]!.used)));
    if (!(back > 0)) continue;
    shipped[i]![j] = tons(shipped[i]![j]! - back);
    stock[i] = tons(stock[i]! + back);
    stock[j] = tons(stock[j]! - back);
    rows[i]!.held = tons((rows[i]!.held ?? 0) + back);
  }
  book.trades = [];
  let byRail = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = shipped[i]![j]!;
    if (!(q > 0)) continue;
    rows[i]!.outward = tons(rows[i]!.outward + q);
    rows[j]!.inward = tons(rows[j]!.inward + q);
    book.trades.push([plan.ids[i]!, plan.ids[j]!, q]);
    byRail += q * ways.rail[i]![j]!;
  }
  if (!calm) book.byRail = tons(byRail);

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
    if (y.inward[id]! > 0) {
      // Foreign grain costs more when the buyers of other countries are bidding for it too.
      const landed = ref * y.landed[id]! * (good === 'grain' && map?.foreign && !calm ? state.cycle?.abroad ?? 1 : 1);
      const comes = (y.inward[id]! * clamp(Math.pow(p / landed, ABROAD_PULL), 0.05, 4)) / 12;
      // No merchant lands more than the port can hold and sell on for what it cost him.
      const room = map?.foreign ? Math.max(0, target[i]! * TRANSIT * Math.pow(ref / landed, 1 / s.bite) - stock[i]!) : Infinity;
      r.landed = tons(Math.min(comes, room));
      stock[i] = tons(stock[i]! + r.landed);
    } else if (good === 'iron' && !map?.foreign && network.cities.get(id)?.port === 'sea') {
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
 * the stocks, and gives back what went from each region to each. With `recall`
 * a load that a better one has made foolish is called back and its freight
 * saved, so no market sends away what it could have sold as well at home.
 */
export function trade(stock: number[], cost: number[][], priceAt: (region: number, stock: number) => number, ref: number, recall = false): number[][] {
  const n = stock.length;
  const sent = stock.map(() => new Array<number>(n).fill(0));
  const enough = ref * 0.01;
  const freight = (i: number, j: number) => (recall && sent[j]![i]! > 0 ? -cost[j]![i]! : cost[i]![j]!);
  for (let round = 0; round < (recall ? 800 : 250); round++) {
    const price = stock.map((s, i) => priceAt(i, s));
    let best = enough;
    let a = -1;
    let b = -1;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const gain = price[j]! - price[i]! - freight(i, j);
      if (gain > best && stock[i]! > 0.01) { best = gain; a = i; b = j; }
    }
    if (a < 0) break;
    // Ship until the bargain is gone, or the store is nearly bare.
    let lo = 0;
    const worth = freight(a, b);
    let hi = stock[a]! * 0.95;
    if (recall && sent[b]![a]! > 0) hi = Math.min(hi, sent[b]![a]!);
    if (priceAt(b, stock[b]! + hi) - priceAt(a, stock[a]! - hi) < worth) {
      for (let k = 0; k < 14; k++) {
        const q = (lo + hi) / 2;
        if (priceAt(b, stock[b]! + q) - priceAt(a, stock[a]! - q) > worth) lo = q;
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
    const scale = round(Math.max(0.05, (sum(y.made) + sum(y.inward) - sum(y.fixed) - sum(y.abroad) - sum(y.downriver)) / Math.max(1, sum(y.wants))), 5);
    const rows = Object.fromEntries(plan.ids.map((id) => {
      const stock = tons((SPECS[good].cover * (y.wants[id]! * scale + y.fixed[id]! + 0.25 * y.made[id]!)) / 12);
      return [id, { price: ref, stock, opening: stock, made: 0, used: 0, inward: 0, outward: 0, exported: 0, landed: 0, short: 0, plant: 1, fair: SPECS[good].home }];
    }));
    const book: GoodsBook = { scale, rows, trades: [], history: {} };
    const ways = new Map<number, Ways>();
    const rates = chargesNow(state);
    const average = Object.fromEntries(plan.ids.map((id) => [id, 0])) as Record<string, number>;
    const learned = { ...average };
    for (let k = WARM_UP; k > 0; k--) {
      const month = ((state.month - 1 - k) % 12 + 12) % 12 + 1;
      const then = { ...state, month };
      const boats = usualOpen(state.scenarioId, month);
      if (!ways.has(boats)) ways.set(boats, carriage(then, network, plan, map, good, rates, boats));
      settle(then, network, plan, good, book, y, ways.get(boats)!, true);
      // The wants are set, all alike, by what leaves the makers their usual price.
      // What comes in from beyond the map counts with what is made on it.
      const supply = (id: string) => rows[id]!.made + (y.inward[id]! > 0 ? rows[id]!.landed : 0);
      const made = plan.ids.reduce((t, id) => t + supply(id), 0);
      const mean = plan.ids.reduce((t, id) => t + rows[id]!.price * supply(id), 0) / Math.max(0.001, made);
      if (k > 12) for (const id of plan.ids) {
        const gap = rows[id]!.price / (ref * SPECS[good].home * LEAST) - 1;
        rows[id]!.plant = round(clamp(rows[id]!.plant * (1 + 0.15 * clamp(gap, -0.7, 0.1)), PLANT_RANGE[0], 1), 5);
      }
      if (k > 12) book.scale = round(book.scale * (1 - 0.1 * clamp(mean / (ref * SPECS[good].home) - 1, -0.5, 0.5)), 5);
      else for (const id of plan.ids) average[id]! += rows[id]!.price / 12;
      // The ports the ice shuts in learn half way what their coal is worth to them (layUp).
      if (good === 'coal' && map.waters && k > 24 && k <= 36) for (const id of plan.ids) learned[id]! += rows[id]!.price / 12;
      if (good === 'coal' && map.waters && k === 25) for (const id of plan.ids) if (layUp({ ...state, month: 11 }, id)) rows[id]!.fair = round(learned[id]! / ref, 4);
    }
    for (const id of plan.ids) rows[id]!.fair = round(average[id]! / ref, 4);
    for (const id of plan.ids) book.history[id] = [rows[id]!.price];
    learnUsual(state, network, plan, map, good, book);
    goods[good] = book;
  }
  const [year, month] = state.month === 1 ? [state.year - 1, 12] : [state.year, state.month - 1];
  return { year, month, goods };
}


const sameYear = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The usual year of a book that has none: an ordinary one, run on a copy of it. */
function learnUsual(state: RailGameState, network: Network, plan: RegionPlan, map: MarketMap, good: Good, book: GoodsBook): void {
  const y = yearly(state, network, plan, map, good);
  const rates = chargesNow(state);
  const ref = ordinaryPrice(state, good);
  const trial = structuredClone(book);
  const usual = Object.fromEntries(plan.ids.map((id) => [id, { send: new Array<number>(12).fill(1), take: new Array<number>(12).fill(1) }]));
  const norm = Object.fromEntries(plan.ids.map((id) => [id, new Array<number>(12).fill(1)]));
  for (let k = 0; k < 12; k++) {
    const then = { ...state, month: ((state.month - 1 + k) % 12) + 1 };
    stands(good, monthBefore(then, plan, good, trial, y, true)).forEach((s, i) => {
      usual[plan.ids[i]!]!.send[then.month - 1] = round(s.send, 4);
      usual[plan.ids[i]!]!.take[then.month - 1] = round(s.take, 4);
    });
    settle(then, network, plan, good, trial, y, carriage(then, network, plan, map, good, rates, usualOpen(state.scenarioId, then.month)), true);
    for (const id of plan.ids) norm[id]![then.month - 1] = round(trial.rows[id]!.price / ref, 4);
  }
  if (!book.norm && good === 'coal' && !sameYear(SEASON.coal, NORTH_COAL_SEASON)) book.season = [...SEASON.coal];
  book.norm ??= norm;
  if (book.usual) return;
  book.usual = usual;
  book.charge = {};
  const { charge } = carriage(state, network, plan, map, good, rates);
  plan.ids.forEach((a, i) => plan.ids.forEach((b, j) => { if (a !== b && Number.isFinite(charge[i]![j]!)) book.charge![`${a}>${b}`] = round(charge[i]![j]! / ref, 4); }));
}

/**
 * What the railroads' grain, coal and iron between each two regions comes to
 * this month against the usual, keyed "from>to". With `usual` the markets stand
 * as they commonly do, and only the railroads' charges tell.
 */
export function lanePulls(state: RailGameState, network: Network = worldOf(state).network, usual = false): Partial<Record<Freight, Record<string, number>>> {
  const map = marketMapOf(state.scenarioId);
  const markets = marketsNow(state);
  if (!map || !markets) return {};
  const plan = planOf(network, map);
  const rates = chargesNow(state);
  const out: Partial<Record<Freight, Record<string, number>>> = {};
  for (const good of GOODS) {
    const book = markets.goods[good];
    if (!book.usual || !book.charge) continue;
    const ref = ordinaryPrice(state, good);
    const now = usual ? undefined : stands(good, monthBefore(state, plan, good, book, yearly(state, network, plan, map, good), false));
    const { charge } = carriage(state, network, plan, map, good, rates);
    const lanes: Record<string, number> = (out[SPECS[good].freight] = {});
    plan.ids.forEach((a, i) => plan.ids.forEach((b, j) => {
      const m = state.month - 1;
      const was = book.charge![`${a}>${b}`];
      const freight = a === b || was === undefined || !Number.isFinite(charge[i]![j]!) ? 0 : charge[i]![j]! / ref - was;
      const markets = now ? (now[i]!.send / book.usual![a]!.send[m]!) * (now[j]!.take / book.usual![b]!.take[m]!) : 1;
      const pull = clamp(markets * Math.exp(-CHARGE_PULL * freight), ...PULL_RANGE);
      // What the roads left behind last month comes to the depots again.
      const again = usual ? 0 : (AGAIN * (book.late?.[`${a}>${b}`] ?? 0)) / SEASON[SPECS[good].freight][m]!;
      lanes[`${a}>${b}`] = Math.min(Math.max(pull, MOST_PULL), pull + again);
    }));
  }
  return out;
}

/** Note what the railroads left behind between each two regions, from the tons wanted and left and what the lane was to carry against the usual. Mutates the book. */
export function keepLate(state: RailGameState, book: GoodsBook, good: Good, lanes: Record<string, [wanted: number, left: number]>, pulls: Record<string, number>): void {
  const season = SEASON[SPECS[good].freight][state.month - 1]!;
  const late = Object.entries(lanes).filter(([, [want, left]]) => left > 0.001 * want).map(([k, [want, left]]) => [k, round((left / want) * (pulls[k] ?? 1) * season, 4)] as const);
  if (late.length) book.late = Object.fromEntries(late);
  else delete book.late;
}

/** Note the tons the railroads carried between regions this month, from what was wanted on each lane and what was left. Mutates the book. */
export function keepRailed(book: GoodsBook, lanes: Record<string, [wanted: number, left: number]>): void {
  let carried = 0;
  for (const [k, [want, left]] of Object.entries(lanes)) {
    const [a, b] = k.split('>');
    if (a !== b) carried += Math.max(0, want - left);
  }
  book.railed = tons(carried / 1000);
}

/** How the freight books and the price books stand against each other in the month just closed, for each good. */
export interface BooksStep {
  good: Good;
  /** Thousands of tons the regional ledger sent by rail between regions. */
  ledger: number;
  /** Thousands of tons the railroads carried between regions. */
  rail: number;
}

/**
 * The two books are kept apart on purpose: the railroads' traffic is sized by
 * the towns and only pulled by the markets (lanePulls), and the merchants'
 * ledger prices what they ship. Over a year the two should move together.
 * This gives the month's tons of each for a check to compare (see booksDrift).
 */
export function booksInStep(markets: RegionMarkets): BooksStep[] {
  return GOODS.flatMap((good) => {
    const b = markets.goods[good];
    return b.byRail === undefined || b.railed === undefined ? [] : [{ good, ledger: b.byRail, rail: b.railed }];
  });
}

/** The least tons a year, in thousands, a good must move on both books before their drift is judged. */
export const DRIFT_FLOOR = 50;

/**
 * Where the books have drifted apart: for each good, the railroads' tons against
 * the ledger's in each whole year of months given, and how far the latest year
 * has moved from the first. A drift of 1 is none; 2 means the rail tons have
 * doubled or halved against the ledger's.
 */
export function booksDrift(months: BooksStep[][]): { good: Good; ratios: number[]; drift: number }[] {
  const years = Math.floor(months.length / 12);
  return GOODS.flatMap((good) => {
    const ratios: number[] = [];
    for (let y = 0; y < years; y++) {
      let ledger = 0;
      let rail = 0;
      for (const m of months.slice(y * 12, y * 12 + 12)) for (const s of m) if (s.good === good) { ledger += s.ledger; rail += s.rail; }
      if (ledger >= DRIFT_FLOOR && rail >= DRIFT_FLOOR) ratios.push(rail / ledger);
    }
    if (!ratios.length) return [];
    const last = ratios[ratios.length - 1]!;
    return [{ good, ratios, drift: Math.max(last / ratios[0]!, ratios[0]! / last) }];
  });
}

/** The market a commodity on the Exchange follows, if it follows one. */
export function followedMarket(state: Pick<RailGameState, 'scenarioId'>, commodity: string): { good: Good; at: string } | undefined {
  const links = marketMapOf(state.scenarioId)?.exchange;
  return links && Object.hasOwn(links, commodity) ? links[commodity] : undefined;
}

/** What the regional markets make of a commodity's price on the Exchange, against its usual one, or nothing where it does not follow them. */
export function regionalFactor(state: RailGameState, commodity: string): number | undefined {
  const link = followedMarket(state, commodity);
  if (!link) return undefined;
  const book = state.regionMarkets?.goods[link.good];
  const row = book?.rows[link.at];
  // A game that has not closed a month yet opens at the usual price.
  if (!book?.norm || !row) return 1;
  const against = row.price / ordinaryPrice(state, link.good) / book.norm[link.at]![state.regionMarkets!.month - 1]!;
  // Wheat and corn each have some of their own harvest's luck besides the grain market's, where their crops are counted apart.
  const own = link.good === 'grain' && cropOf(commodity) ? harvestPriceFactor(state, commodity) / (1 - 0.5 * (crop(state) - 1)) : 1;
  return clamp(Math.pow(against, FOLLOWS) * own, ...FOLLOW_RANGE);
}

/** Shippers' habits move a little toward the month they have had. */
function keepHabits(state: RailGameState, plan: RegionPlan, good: Good, book: GoodsBook, before: MonthBefore, ways: Ways): void {
  if (!book.usual || !book.charge) return;
  const m = state.month - 1;
  const ref = ordinaryPrice(state, good);
  stands(good, before).forEach((s, i) => {
    const u = book.usual![plan.ids[i]!]!;
    u.send[m] = round(u.send[m]! + HABIT * (s.send - u.send[m]!), 4);
    u.take[m] = round(u.take[m]! + HABIT * (s.take - u.take[m]!), 4);
  });
  plan.ids.forEach((a, i) => plan.ids.forEach((b, j) => {
    if (a === b || !Number.isFinite(ways.charge[i]![j]!)) return;
    const now = ways.charge[i]![j]! / ref;
    const was = book.charge![`${a}>${b}`] ?? now;
    book.charge![`${a}>${b}`] = round(was + CHARGE_HABIT * (now - was), 5);
  }));
}

/** The markets a month's freight is sized by, opened if the game has none, with the usual year of a save made before the railroads read them. Mutates the state. */
export function readyMarkets(state: RailGameState, network: Network = worldOf(state).network): RegionMarkets | undefined {
  const map = marketMapOf(state.scenarioId);
  if (!map) return undefined;
  const m = (state.regionMarkets ??= openMarkets(state)!);
  if (!m.goods.iron.usual) {
    // A save made before works sold at these prices kept its grain and coal at a lower level. Those two open afresh.
    const { grain, coal } = openMarkets(state)!.goods;
    Object.assign(m.goods, { grain, coal });
  }
  // A save from before each map burned coal by its own winter learned its usual year on the northern one, and learns it again.
  const coal = m.goods.coal;
  if (!sameYear(coal.season ?? NORTH_COAL_SEASON, SEASON.coal)) {
    delete coal.norm;
    delete coal.usual;
    delete coal.season;
  }
  for (const good of GOODS) if (!m.goods[good].norm || !m.goods[good].usual) learnUsual(state, network, planOf(network, map), map, good, m.goods[good]);
  return m;
}

const opened = new WeakMap<RailGameState, RegionMarkets | undefined>();

/** The markets as they stand, for the screen: a game that has not closed a month yet is shown its opening ledger. */
export function marketsNow(state: RailGameState): RegionMarkets | undefined {
  const kept = state.regionMarkets;
  if (kept?.goods.iron.usual) return kept;
  if (!opened.has(state)) {
    const fresh = openMarkets(state);
    opened.set(state, fresh && kept ? { ...fresh, goods: { ...fresh.goods, iron: { ...fresh.goods.iron, ...kept.goods.iron } } } : fresh);
  }
  return opened.get(state);
}

/** The markets' month. Mutates the state. */
export function regionMarketsMonth(state: RailGameState): void {
  const map = marketMapOf(state.scenarioId);
  if (!map) {
    delete state.railsLaid;
    return;
  }
  const { network } = worldOf(state);
  const m = readyMarkets(state, network)!;
  const plan = planOf(network, map);
  const rates = chargesNow(state);
  for (const good of GOODS) {
    const book = m.goods[good];
    const y = yearly(state, network, plan, map, good);
    const ways = carriage(state, network, plan, map, good, rates, openShare(state), book.waiting);
    keepHabits(state, plan, good, book, monthBefore(state, plan, good, book, y, false), ways);
    settle(state, network, plan, good, book, y, ways, false);
    const ref = ordinaryPrice(state, good);
    for (const id of plan.ids) {
      const usual = book.norm![id]!;
      usual[state.month - 1] = round(usual[state.month - 1]! + HABIT * (book.rows[id]!.price / ref - usual[state.month - 1]!), 4);
    }
  }
  m.year = state.year;
  m.month = state.month;
  // The month's rails are counted. The record stays, empty, so a month without building counts none.
  state.railsLaid = {};
}

/** Each region's price of a good now against the usual one for the month, weighted by what each makes: how the country stands. */
export function countryIndex(state: RailGameState, good: Good): number {
  const m = state.regionMarkets;
  const book = m?.goods[good];
  if (!m || !book?.norm) return 1;
  const ref = ordinaryPrice(state, good);
  let all = 0;
  let sum = 0;
  for (const [id, r] of Object.entries(book.rows)) {
    const usual = book.norm[id]?.[m.month - 1];
    if (!usual) continue;
    sum += (r.price / ref / usual) * r.made;
    all += r.made;
  }
  return all > 0 ? sum / all : 1;
}

/** Whether iron goes by rail as a freight of its own here, or as part of the merchandise. */
export const ironFreight = (scenarioId: string): Freight => (marketMapOf(scenarioId) ? 'iron' : 'merchandise');

/** The regional markets as a works finds them. */
export interface WorksMarkets {
  /** Dollars a ton the dealers of a town's market pay the makers of a good, and sell it to the mills for. */
  price: (good: Good, city: string) => number;
  /** The same against the country's ordinary price. */
  against: (good: Good, city: string) => number;
}

/** How much of the gap between a region's usual price and the ordinary one the dealers pass on to the works. The rest they keep, or pay out in freight. */
const DEALERS_PASS = 0.35;
/** The least and the most a town's market usually pays, against the ordinary price. */
const DEALERS_RANGE: [number, number] = [0.75, 1.25];

/** What the works of a map with regional markets sell and buy at: this month's prices, or for `steady` what the year usually brings. */
export function worksMarkets(state: RailGameState, network: Network, steady = false): WorksMarkets | undefined {
  const map = marketMapOf(state.scenarioId);
  const markets = marketsNow(state);
  if (!map || !markets) return undefined;
  const plan = planOf(network, map);
  const against = (good: Good, city: string) => {
    const book = markets.goods[good];
    const at = plan.of.get(city) ?? plan.ids[0]!;
    const year = book.norm![at]!;
    const level = clamp(1 + DEALERS_PASS * (year.reduce((a, b) => a + b, 0) / 12 - 1), ...DEALERS_RANGE);
    return steady ? level : (level * book.rows[at]!.price) / ordinaryPrice(state, good) / year[markets.month - 1]!;
  };
  return { against, price: (good, city) => ordinaryPrice(state, good) * against(good, city) };
}
