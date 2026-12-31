import { BOAT_COST, isBoats } from './lakeFerries';
import { citiesServed, type Network } from './network';
import { inLondon, LONDON_WORKING, londonTraffic, type LondonPower } from './underground';
import { isBritain, isGermany, isInterest, isJapan } from './era';
import { BASE_COST, BASE_RATE, FREIGHTS, routeCost, SEASON, shareRoutes, WATER_SHARE, riversOpen, waterOpen, type Flow, type Rates, type RouteOption } from './traffic';
import { TOWNS_LOCAL } from './building';
import { isBulk, loadBulk, type BulkInput, type BulkLot, type BulkMonth } from './bulkFreight';
import { HAMLET_UPKEEP, hamletsLocal, townsLocal } from './towns';
import { BOATS_ANSWER, costLeft, effortFor, LANE_ANSWER, LOCAL_ANSWER, MARKET_ANSWER, nameFactor, STANDING_COST, tradeLeft, type ShipperTerms, type TradeAnswer } from './shipperRules';
import { RANGE_COST } from './technology';
import type { Freight, Railroad, Route, RouteLeg, Segment } from './types';

// Turns a month of traffic into each railroad's earnings and costs.

/** Yearly growth of traffic from a city, for games saved before cities grew one by one (see growth.ts). */
export const GROWTH = { west: 0.07, east: 0.035 };
/** Interest on bonded debt, a year. */
export const BOND_INTEREST = 0.07;
/** Track upkeep in dollars per mile a year, with extra for a second track. */
export const UPKEEP_PER_MILE = 900;
export const UPKEEP_DOUBLE = 500;
/**
 * Share of the cost of working the trains that is really wear on the track:
 * rails worn and battered, ties crushed, ballast churned. It is booked under
 * upkeep, as the roads booked it under maintenance of way, so the track's
 * share of the expenses comes out near the quarter or more the annual reports
 * showed. Moving it changes no total.
 */
export const TRACK_WEAR = 0.22;
/** Steel rails last three times as long as iron, so renewals cost far less. */
export const STEEL_UPKEEP = 0.6;
/** Local traffic between the small towns along a line, in dollars per mile a year. */
const LOCAL_BASE = 3500;
const LOCAL_PER_ROOT_POP = 14;
/** Share of local revenue eaten by running costs on a typical line. */
const LOCAL_COST_RATIO = 0.62;
/** A new line's country takes years to fill up: the share of its local business it has on opening, and the years to the rest. */
export const NEW_LINE_LOCAL = 0.3;
export const NEW_LINE_YEARS = 6;

/** How much of its eventual local business a stretch of track has by now. */
export function settled(seg: Segment, now: number): number {
  if (seg.opened === undefined) return 1;
  return Math.min(1, NEW_LINE_LOCAL + ((1 - NEW_LINE_LOCAL) * Math.max(0, now - seg.opened)) / NEW_LINE_YEARS);
}

export type RevenueSource = Freight | 'local';

/** A month's receipts by source. Iron is there only where it goes as its own freight. */
export type Revenue = Record<Exclude<RevenueSource, 'iron'>, number> & { iron?: number };

export interface MonthResult {
  year: number;
  month: number;
  revenue: Revenue;
  gross: number;
  runningCost: number;
  upkeep: number;
  /** Of the upkeep, what went on new engines, cars and shops above ordinary renewals, or was saved by making do. Missing in old saves. */
  renewal?: number;
  /** Of the renewal, the shops and stations. */
  renewalWorks?: number;
  expenses: number;
  interest: number;
  /** Net earnings after interest. */
  net: number;
  /** Through freight carried, in ton-miles. */
  tonMiles: number;
  passengerMiles: number;
}

export interface CarriedFlow {
  from: string;
  to: string;
  freight: Freight;
  /** Tons (or passengers) carried this month. */
  volume: number;
  revenue: number;
  /** What hauling it cost, trains and track wear together. Only where every shipment was asked for. */
  cost?: number;
}

/** Freight sent this month by a shipper outside the cities' own trade, such as your works, with its routes already chosen. */
export interface Shipment {
  from: string;
  to: string;
  freight: Freight;
  /** Tons this month. */
  volume: number;
  options: RouteOption[];
  /** The works it belongs to, once any works ships on private terms (freightTerms.ts). */
  by?: number;
}

/** A secret rate agreement between a road and a big shipper: see rebates.ts. */
export interface RebateDeal {
  railroad: string;
  /** The shipper's town and the freight he sends from it. */
  city: string;
  freight: Freight;
  /** Share of the shipper's charges on this road paid back to him. */
  cut: number;
  /** Share of the town's freight of this kind the shipper controls. Ignored for your works, whose freight comes as shipments. */
  share: number;
  /** The shipper is your works: its shipments from the town carry the rebate. */
  works?: boolean;
  /** Share of everyone else's charges on the same freight from the town, on this road, also paid to the shipper. */
  drawback?: number;
  /** The works whose own shipments go on these terms, in and out, by their numbers (freightTerms.ts). */
  by?: number[];
  /** Those shipments make full trains. */
  steady?: boolean;
  /** The share goes by this road by agreement, though nothing is paid back on it. */
  even?: boolean;
}

/** A great shipper under contract sends full trainloads every day, and they cost this much less to work than odd cars. */
export const STEADY_COST = 0.8;
/** He keeps his side of a deal so long as the road's way, at his rebated price, is no more costly than this multiple of the cheapest. */
export const SHIPPER_LOYALTY = 1.25;

/** How a great shipper under contract to a road divides a flow: over that road wherever it offers a fair way, at his rebated price; by price alone where it does not. */
export function shipperShares(network: Network, routes: Route[], freight: Freight, rates: Rates, railroad: string, cut: number): RouteOption[] {
  const rebated = { ...rates, [railroad]: (rates[railroad] ?? network.railroads.get(railroad)?.rateIndex ?? 1) * (1 - cut) };
  const ours = routes.filter((r) => r.legs.some((l) => l.railroad === railroad));
  if (ours.length) {
    const cheapest = Math.min(...routes.map((r) => routeCost(network, r, freight, rebated)));
    const fair = ours.filter((r) => routeCost(network, r, freight, rebated) <= cheapest * SHIPPER_LOYALTY);
    if (fair.length) return shareRoutes(network, fair, freight, rebated);
  }
  return shareRoutes(network, routes, freight, rebated);
}

/** What a rebate deal came to in a month. */
export interface RebateMonth {
  /** Paid back to the shipper, rebate and drawback together. */
  paid: number;
  /** What the road kept of the shipper's own freight after the rebate. */
  kept: number;
}

export interface MonthTraffic {
  results: Record<string, MonthResult>;
  /** Each rebate deal's month, in the order given. */
  rebates?: RebateMonth[];
  /** The largest flows each railroad carried, for its detail panel. */
  topFlows: Record<string, CarriedFlow[]>;
  /** Every shipment carried by each road asked for in `detail`. */
  flows?: Record<string, CarriedFlow[]>;
  /** Where along each of those roads its local business was done. */
  stretches?: Record<string, LocalStretches>;
  /** Tons (and passengers) over each segment this month, keyed railroad|from~to. */
  density: Record<string, number>;
  /** On maps with far ends off the edge: what each road earned on traffic to and from them, by the road that carries it over the edge. */
  through?: Record<string, Record<string, number>>;
  /** And what the road that carried it over the edge earned on the same traffic, by the road that handed it on. */
  handed?: Record<string, Record<string, number>>;
  /** Where one company runs over another's rails: what it paid for them, by tollKey. */
  tolls?: Record<string, number>;
  /** On maps with regional markets: the grain, coal and iron wanted, carried and left waiting. */
  bulk?: BulkMonth;
}

export function growthFactor(west: boolean | undefined, years: number): number {
  return Math.pow(1 + (west ? GROWTH.west : GROWTH.east), years);
}

/**
 * Long hauls are charged less per mile than short ones, as on the real
 * through-rate tariffs. Each company on a route takes its miles' share of the
 * tapered through rate.
 */
export function haulTaper(routeMiles: number): number {
  return Math.min(1, Math.pow(150 / Math.max(routeMiles, 150), 0.3));
}

const pairKey = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);

// Track capacity. A single track works trains both ways through passing
// sidings; past a point the trains queue for the sidings, freight is late and
// shippers go elsewhere. A second track roughly triples what a division can
// carry and ends the meets that cause head-on collisions.

/** Tons and passengers a month a single-track division carries before trains start waiting, with the engines and cars of 1865. Older plant carries less, newer more: see capacityFactor. */
export const SINGLE_CAPACITY = 150_000;
/** The same for double track. */
export const DOUBLE_CAPACITY = 450_000;
/** Load, against capacity, where delays begin. */
const DELAY_FROM = 0.85;
/** How fast delays grow past that, and the most they reach. */
const DELAY_SLOPE = 1.5;
const DELAY_MAX = 0.6;

/** What a division carries a month, with the road's plant at this share of the 1865 standard. */
export function trackCapacity(seg: Segment, plant = 1): number {
  return (seg.double ? DOUBLE_CAPACITY : SINGLE_CAPACITY) * plant;
}

/** A division's traffic against what its track and trains can carry. */
export function segmentLoad(density: Record<string, number>, railroad: string, seg: Segment, plant = 1): number {
  return segmentDensity(density, railroad, seg) / trackCapacity(seg, plant);
}

/** Traffic over a division a month; a spur carries what goes both ways from its junction. */
export function segmentDensity(density: Record<string, number>, railroad: string, seg: Pick<Segment, 'from' | 'to' | 'junction'>): number {
  const ends = seg.junction ? seg.junction.on.filter((e) => e !== seg.to) : [seg.from];
  return ends.reduce((s, e) => s + (density[densityKey(railroad, e, seg.to)] ?? 0), 0);
}

/** How much slower trains run over a division at this load: 0 is on time, 0.6 the worst. */
export function delayAt(load: number): number {
  return Math.min(DELAY_MAX, Math.max(0, load - DELAY_FROM) * DELAY_SLOPE);
}

/** A road's delays, mile-weighted over its divisions, to the nearest 2%. */
export function roadDelay(density: Record<string, number>, rr: Railroad, plant = 1): number {
  let miles = 0;
  let late = 0;
  for (const s of rr.segments) {
    miles += s.miles;
    late += s.miles * delayAt(segmentLoad(density, rr.id, s, plant));
  }
  return miles ? Math.round((late / miles) * 50) / 50 : 0;
}

/** Share of a road's miles where trains are over capacity, for collisions. */
export function overloadShare(density: Record<string, number>, rr: Railroad, plant = 1): number {
  let miles = 0;
  let over = 0;
  for (const s of rr.segments) {
    miles += s.miles;
    if (!s.double) over += s.miles * Math.min(1, Math.max(0, segmentLoad(density, rr.id, s, plant) - 1));
  }
  return miles ? over / miles : 0;
}

/** Each leg's density keys, worked out once. */
const legKeys = new WeakMap<RouteLeg, string[]>();
function keysOf(leg: RouteLeg): string[] {
  let keys = legKeys.get(leg);
  if (!keys) {
    keys = [];
    for (let i = 1; i < leg.cities.length; i++) {
      const [a, b] = [leg.cities[i - 1]!, leg.cities[i]!];
      // Trains with running powers crowd the line they run on, not their own company's.
      const over = leg.over?.find((o) => (o.from === a && o.to === b) || (o.from === b && o.to === a));
      keys.push(densityKey(over?.road ?? leg.railroad, a, b));
    }
    legKeys.set(leg, keys);
  }
  return keys;
}

/** What a ton over a route costs to work, against the usual. */
type Effort = (route: Route) => number;

/** A flow's split across its routes, kept while the rates stay the same. A month may ask at the rates charged and at the standard ones. */
interface ShareCache { rates: string; byRoutes: WeakMap<Route[], Partial<Record<Freight, RouteOption[]>>> }
const shareCaches: ShareCache[] = [];
function sharesFor(network: Network, routes: Route[], freight: Freight, rates: Rates, ratesKey: string): RouteOption[] {
  let shareCache = shareCaches.find((c) => c.rates === ratesKey);
  if (!shareCache) {
    shareCaches.unshift((shareCache = { rates: ratesKey, byRoutes: new WeakMap() }));
    if (shareCaches.length > 2) shareCaches.pop();
  }
  let byFreight = shareCache.byRoutes.get(routes);
  if (!byFreight) shareCache.byRoutes.set(routes, (byFreight = {}));
  return (byFreight[freight] ??= shareRoutes(network, routes, freight, rates));
}

/** Select the six highest reported receipts in original arrival order on
 * ties. The old stable sort allocated and sorted a copy of every carried
 * flow, although only six per railroad are ever returned. Keep the exact
 * adjusted revenue and never mutate the underlying accumulation rows. */
export function largestCarriedFlows(flows: Iterable<CarriedFlow>, factor: (freight: Freight) => number): CarriedFlow[] {
  const best: CarriedFlow[] = [];
  for (const flow of flows) {
    if (!(flow.volume > 0)) continue;
    const revenue = flow.revenue * factor(flow.freight);
    if (best.length === 6 && revenue <= best[5]!.revenue) continue;
    // Insert after equal revenues, preserving the stable sort's tie order.
    let at = best.length;
    while (at > 0 && revenue > best[at - 1]!.revenue) at--;
    best.splice(at, 0, { from: flow.from, to: flow.to, freight: flow.freight, volume: flow.volume, revenue });
    if (best.length > 6) best.pop();
  }
  return best;
}

/** The key of one company's running powers over another's rails. */
export const tollKey = (road: string, over: string): string => `${road}>${over}`;
/** What is paid for another company's rails when nothing has been agreed. */
export const TOLL_USUAL = 0.5;

export function densityKey(railroad: string, a: string, b: string): string {
  return `${railroad}|${pairKey(a, b)}`;
}

function emptyRevenue(): Revenue {
  return { grain: 0, livestock: 0, coal: 0, merchandise: 0, passengers: 0, local: 0 };
}

/** Local revenue a year: denser where the line serves bigger cities. */
export function localRevenuePerMile(network: Network, rr: Railroad): number {
  // A big terminal city adds less local business than its size suggests.
  const served = citiesServed(rr).reduce((s, id) => s + Math.min(network.cities.get(id)!.population, 250_000), 0);
  return (LOCAL_BASE + LOCAL_PER_ROOT_POP * Math.sqrt(served)) * (rr.localFactor ?? 1);
}

/** Each freight's wobble. Iron shares the merchandise's unless it has its own. */
export type FreightNoise = Record<Exclude<Freight, 'iron'>, number> & { iron?: number };

export interface OperateInput {
  /** What shippers make of the roads that are off the standard tariff, or were. */
  shippers?: Record<string, ShipperTerms>;
  network: Network;
  flows: Flow[];
  rates: Rates;
  year: number;
  month: number;
  /** Years since the scenario began, for growth. */
  years: number;
  /** Business conditions: 1 is normal, 0.8 is a slump. */
  economy: number;
  /** Month-to-month wobble in each freight, around 1. */
  noise: FreightNoise;
  /** Wages, coal and iron against 1865 prices. */
  costLevel: number;
  /** The general level of tariffs against 1865, for local business. 1 when missing. */
  rateLevel?: number;
  /** Extra running cost for each railroad, from the state of its track. */
  costMultiplier?: Record<string, number>;
  /** Track upkeep spending for each railroad against the usual. */
  upkeepMultiplier?: Record<string, number>;
  /** Upkeep of each road's stations, yards and other works, this month. */
  worksUpkeep?: Record<string, number>;
  /** Interest owed this month by each railroad, when it differs from 7% on its bonds. */
  interest?: Record<string, number>;
  /** Share of a normal month each railroad works, below 1 during a strike. */
  disruption?: Record<string, number>;
  /** Revenue against the usual for each railroad, from its management and rolling stock. */
  service?: Record<string, number>;
  /** Revenue against the usual by source for each railroad, from its stations, elevators and other works. */
  boost?: Record<string, Partial<Record<RevenueSource, number>>>;
  /** How late each railroad's trains run on crowded track; shippers count it as a more costly rate. */
  delay?: Record<string, number>;
  /** How shippers rate each railroad's engines and cars, as a factor on its rate when they choose a route: above 1 for old plant. */
  appeal?: Record<string, number>;
  /** Miles each railroad's engines run before they must be changed; hauls beyond it cost more to work. */
  range?: Record<string, number>;
  /** Dollars a month each railroad spends on new plant above ordinary renewals, or saves by making do. */
  renewal?: Record<string, number>;
  /** The size of the country's trade against the scenario's own year, for a moved calendar. 1 when missing. */
  scale?: number;
  /** What each city sends and buys against the opening, from its people and their trade. By the old even rates when missing. */
  growth?: Record<string, number>;
  /** What each city sends of each freight against what its size alone would make: a mill town sends more merchandise. 1 when missing. */
  mix?: Record<string, Partial<Record<Freight, number>>>;
  /** Freight from your works, already routed. */
  shipments?: Shipment[];
  /** Secret rebates to big shippers. */
  rebates?: RebateDeal[];
  /** The main lines' termini at each stop in London, which feed the lines under it. */
  termini?: Record<string, number>;
  /** Which companies have done away with steam under London, and who has the omnibuses. */
  power?: LondonPower;
  /** What the docks a company owns leave it in a year, in pounds. */
  dues?: Record<string, number>;
  /** The share of the month the boats run on the lakes and canals, 0 to 1. By the fixed season when missing. */
  water?: number;
  /** Roads whose every shipment is wanted, not only the largest. */
  detail?: ReadonlySet<string>;
  /** Of what a company earns over another's rails, the part it pays for them, by tollKey. */
  tolls?: Record<string, number>;
  /** On maps with regional markets, how grain, coal and iron answer to them and to the room on the track. */
  bulk?: BulkInput;
}

/** Only the inputs needed by local traffic, independent of the route solver. */
export type LocalRateInput = Pick<OperateInput, 'network' | 'year' | 'month' | 'years' | 'economy' | 'costLevel' | 'rateLevel' |
  'costMultiplier' | 'disruption' | 'service' | 'boost' | 'scale' | 'growth' | 'termini' | 'power' | 'dues' | 'shippers'>;

export interface LocalOperatingRate {
  revenue: number;
  /** Running cost after the existing division of working expenses. */
  runningCost: number;
  /** The part of working costs booked as maintenance of way. */
  wear: number;
}

/** How much more trade there is each year for each person in Britain. */
export const BRITISH_TRADE = 0.015;
/** And in Japan, which began with none. */
export const JAPANESE_TRADE = 0.025;

/**
 * How a line's local business has grown over a game of several decades, in
 * which a fishing hamlet becomes Barrow or Barry. Towns count by their people,
 * so a hamlet's hundredfold does not carry the whole line up with it, and
 * business follows the root of the people as it does at the start.
 */
function steadied(network: Network, towns: readonly string[], growth: (id: string) => number, years: number): number {
  let before = 0;
  let now = 0;
  for (const id of towns) {
    const people = network.cities.get(id)?.population ?? 0;
    before += people;
    now += people * growth(id);
  }
  return before > 0 ? Math.sqrt((now / before) * Math.pow(1 + (isJapan(network.scenario.id) ? JAPANESE_TRADE : BRITISH_TRADE), years)) : 1;
}

/** A stretch of a road's line between two of its stations: "from>to". */
export type StretchKey = string;
export const stretchKey = (seg: Pick<Segment, 'from' | 'to'>): StretchKey => `${seg.from}>${seg.to}`;

/** A road's local business along its line. */
export interface LocalStretches {
  /** Each stretch's part of the receipts, which add up to 1. The work of carrying it goes by the same parts. */
  parts: Record<StretchKey, number>;
  /** What working it cost this month, trains and track wear together. */
  cost: number;
}

/** Shared with the full monthly engine; returns the unadjusted local basis, and with `split` how much of it each stretch of line brings in. */
function localBasis(input: LocalRateInput, rr: Railroad, growth: (id: string) => number, split = false): { revenue: number; cost: number; parts?: Record<StretchKey, number> } {
  const dues = input.dues?.[rr.id];
  const lines = linesBasis(input, rr, growth, split);
  const terms = input.shippers?.[rr.id];
  if (terms) {
    // Local people pay the road's own rates, and there are fewer of them the longer it has been dear.
    const kept = tradeLeft(terms.used, LOCAL_ANSWER) * terms.pull;
    lines.revenue *= terms.charge * kept;
    lines.cost *= costLeft(kept);
  }
  // The quay is paid for what goes over it, and its own men are paid out of that first.
  return dues ? { ...lines, revenue: lines.revenue + dues / 12 } : lines;
}

/** The same for a road's lines alone. */
function linesBasis(input: LocalRateInput, rr: Railroad, growth: (id: string) => number, split = false): { revenue: number; cost: number; parts?: Record<StretchKey, number> } {
  if (!rr.segments.some(inLondon)) return countryBasis(input, rr, growth, split);
  // What a road earns under London goes by its passengers, and the rest of its line by the mile.
  const outside = rr.segments.filter((seg) => !inLondon(seg));
  const rest = outside.length ? countryBasis(input, { ...rr, segments: outside }, growth, split) : { revenue: 0, cost: 0, parts: {} };
  const fares = londonTraffic(input.network, input.year, input.termini, input.power).fares[rr.id] ?? {};
  const level = (input.economy * (input.rateLevel ?? 1)) / 12;
  const under = Object.values(fares).reduce((n, x) => n + x, 0) * level;
  const revenue = rest.revenue + under;
  const cost = rest.cost + (under / (input.rateLevel ?? 1)) * LONDON_WORKING * (rr.costFactor ?? 1) * (input.costMultiplier?.[rr.id] ?? 1) * input.costLevel;
  if (!split) return { revenue, cost };
  const parts: Record<StretchKey, number> = {};
  if (revenue > 0) {
    for (const [k, x] of Object.entries(rest.parts ?? {})) parts[k] = (x * rest.revenue) / revenue;
    for (const [k, x] of Object.entries(fares)) parts[k] = (parts[k] ?? 0) + (x * level) / revenue;
  }
  return { revenue, cost, parts };
}

/** The same for a road's line through the country. */
function countryBasis(input: LocalRateInput, rr: Railroad, growth: (id: string) => number, split = false): { revenue: number; cost: number; parts?: Record<StretchKey, number> } {
  const { network, years, year, month, economy, costLevel } = input;
  const now = year + (month - 1) / 12;
  const scale = input.scale ?? 1;
  const served = citiesServed(rr);
  const longRun = isInterest(network.scenario.id) || isJapan(network.scenario.id);
  const avgGrowth = !served.length ? 1 : longRun ? steadied(network, served, growth, years) : served.reduce((s, id) => s + growth(id), 0) / served.length;
  const milesOf = (seg: Segment) => seg.miles * (seg.towns ? TOWNS_LOCAL : 1) * settled(seg, now);
  const localMiles = rr.segments.reduce((s, seg) => s + milesOf(seg), 0);
  // The hamlets of a line fare with their region since it opened: its towns' growth over those years, taken as steady.
  const region = (seg: Segment) => {
    const g = longRun ? steadied(network, [seg.from, seg.to], growth, years) : Math.sqrt(growth(seg.from) * growth(seg.to));
    const age = Math.max(0, now - (seg.opened ?? now));
    return years > 0 ? g ** Math.min(1, age / years) : 1;
  };
  const ends = (seg: Segment): [[number, number], [number, number]] | undefined => {
    const a = network.cities.get(seg.from);
    const b = network.cities.get(seg.to);
    return a && b ? [seg.junction?.at ?? [a.lon, a.lat], [b.lon, b.lat]] : undefined;
  };
  const townsOf = (seg: Segment) => [townsLocal(seg.stops, years, ends(seg)), hamletsLocal(seg, now, region(seg))] as const;
  const towns = rr.segments.reduce((s, seg) => { const [stops, hamlets] = townsOf(seg); return s + stops + hamlets; }, 0);
  const revenue = ((localMiles * localRevenuePerMile(network, rr) * avgGrowth + towns) * economy * scale * (input.rateLevel ?? 1)) / 12;
  // The work of carrying it costs what it costs, whatever the tariff has fallen to.
  const cost = (revenue / (input.rateLevel ?? 1)) * LOCAL_COST_RATIO * (rr.costFactor ?? 1) * (input.costMultiplier?.[rr.id] ?? 1) * costLevel;
  if (!split) return { revenue, cost };
  const perMile = localRevenuePerMile(network, rr) * avgGrowth;
  const whole = localMiles * perMile + towns;
  const parts: Record<StretchKey, number> = {};
  if (whole > 0) for (const seg of rr.segments) {
    const [stops, hamlets] = townsOf(seg);
    parts[stretchKey(seg)] = (parts[stretchKey(seg)] ?? 0) + (milesOf(seg) * perMile + stops + hamlets) / whole;
  }
  return { revenue, cost, parts };
}

/** Monthly-equivalent local receipts and directly attributable working costs.
 * Fixed upkeep, plant renewals and interest are deliberately excluded. */
export function localOperatingRate(input: LocalRateInput, rr: Railroad, revenueLevel = 1): LocalOperatingRate {
  const { revenue, cost } = localBasis(input, rr, id => input.growth?.[id] ?? growthFactor(input.network.cities.get(id)!.west, input.years));
  const d = input.disruption?.[rr.id] ?? 1;
  const working = cost * d;
  const wear = working * TRACK_WEAR;
  let gross = revenue * d * (input.service?.[rr.id] ?? 1) * (input.boost?.[rr.id]?.local ?? 1);
  // Match the difficulty/trait adjustment of monthly reports.
  if (revenueLevel !== 1) gross *= revenueLevel;
  return { revenue: gross, runningCost: working - wear, wear };
}

/** One month of operations across the whole network. */
export function operateMonth(input: OperateInput): MonthTraffic {
  const { network, flows, rates, year, month, years, economy, noise, costLevel } = input;
  const scale = input.scale ?? 1;
  const costMult = (id: string) => input.costMultiplier?.[id] ?? 1;
  const upkeepMult = (id: string) => input.upkeepMultiplier?.[id] ?? 1;
  // Past its engines' range a haul needs fresh engines, crews and coal along the way.
  const beyondRange = (id: string, miles: number) => {
    const r = input.range?.[id];
    return r && miles > r ? 1 + (RANGE_COST * (miles - r)) / miles : 1;
  };
  const results: Record<string, MonthResult> = {};
  const carried: Record<string, Map<string, CarriedFlow>> = {};
  const density: Record<string, number> = {};
  for (const rr of network.scenario.railroads) {
    results[rr.id] = { year, month, revenue: emptyRevenue(), gross: 0, runningCost: 0, upkeep: 0, expenses: 0, interest: 0, net: 0, tonMiles: 0, passengerMiles: 0 };
    carried[rr.id] = new Map();
  }
  // British canals and the coasting trade run all year: there is no freeze-up to wait for.
  const open = input.water ?? (isBritain(network.scenario.id) || isJapan(network.scenario.id) || (isGermany(network.scenario.id) ? riversOpen(month) : waterOpen(month)) ? 1 : 0);
  // Shippers choose routes by price and by how late the trains run.
  const routeRates: Rates = { ...rates };
  for (const [id, d] of Object.entries(input.delay ?? {})) {
    if (d > 0) routeRates[id] = (rates[id] ?? network.railroads.get(id)?.rateIndex ?? 1) * (1 + d);
  }
  for (const [id, a] of Object.entries(input.appeal ?? {})) {
    if (a !== 1) routeRates[id] = (routeRates[id] ?? rates[id] ?? network.railroads.get(id)?.rateIndex ?? 1) * a;
  }
  const terms = input.shippers ?? {};
  // A road with a bad name looks dearer than it is to a shipper with a choice.
  for (const [id, t] of Object.entries(terms)) {
    if (t.name !== 0) routeRates[id] = (routeRates[id] ?? network.railroads.get(id)?.rateIndex ?? 1) * nameFactor(t.name);
  }
  const keyOf = (at: Rates) => `${network.scenario.railroads.length}|${Object.entries(at).map(([k, v]) => `${k}:${v}`).join(',')}`;
  const ratesKey = keyOf(routeRates);
  const growthCache = new Map<string, number>();
  const growth = (cityId: string) => {
    if (!growthCache.has(cityId)) growthCache.set(cityId, input.growth?.[cityId] ?? growthFactor(network.cities.get(cityId)!.west, years));
    return growthCache.get(cityId)!;
  };

  // Rebates and drawbacks, tallied before the month's service and boosts are applied.
  const deals = input.rebates ?? [];
  const rawPaid = deals.map(() => 0);
  const rawKept = deals.map(() => 0);
  /** Who takes a slice of a railroad's charges on a movement: a deal's index and the share. */
  type Slice = { idx: number; cut: number; kept?: boolean; steady?: boolean };
  // Traffic to and from the far ends off the map, by the road that hands it over the edge.
  const edges = network.scenario.cities.some((c) => c.edge);
  const through: Record<string, Record<string, number>> = {};
  const handed: Record<string, Record<string, number>> = {};
  const tolls: Record<string, number> = {};
  const revenueFactor = (road: string, f: Freight) => (input.disruption?.[road] ?? 1) * (input.service?.[road] ?? 1) * (input.boost?.[road]?.[f] ?? 1);
  // Only the current settlement's rates and factors are used. Resolve
  // these once per road instead of looking them up on each route leg.
  const roadWork = new Map(network.scenario.railroads.map(rr => [rr.id, {
    id: rr.id, result: results[rr.id]!, rows: carried[rr.id]!,
    rate: rates[rr.id] ?? rr.rateIndex ?? 1, factor: rr.costFactor ?? 1,
    cost: costMult(rr.id), disruption: input.disruption?.[rr.id] ?? 1, detail: !!input.detail?.has(rr.id),
  }]));
  // A road's boats on the lakes earn for it and cost it, more cheaply a mile than its trains.
  for (const b of network.beyond ?? []) {
    const owner = isBoats(b) ? roadWork.get(b.boatsOf) : undefined;
    if (owner && isBoats(b)) roadWork.set(b.id, { ...owner, factor: owner.factor * BOAT_COST[b.kind] });
  }
  /** What it costs a road to work tons over a leg. */
  const working = (rr: { id: string; factor: number; cost: number }, leg: RouteLeg, f: Freight, tons: number, taper: number): number =>
    (tons * leg.miles * BASE_COST[f] * rr.factor * rr.cost * taper * costLevel * beyondRange(rr.id, leg.miles)) / 100;
  // `loaded` tons are what really moved, a strike already counted. The rest of the month takes the strike off once, so it is put on here.
  const carry = (from: string, to: string, f: Freight, options: RouteOption[], volume: number, slices?: Slice[], loaded?: boolean, effort?: Effort) => {
    const ck = `${from}>${to}>${f}`;
    const edge = !edges ? undefined : network.cities.get(from)?.edge ? from : network.cities.get(to)?.edge ? to : undefined;
    for (const option of options) {
      const moved = volume * option.share;
      const over = edge && option.route.legs.find((l) => l.from === edge || l.to === edge)?.railroad;
      let overRevenue = 0;
      const roadsCarried = new Set<string>();
      const taper = haulTaper(option.route.miles);
      const costTaper = Math.sqrt(taper);
      for (const leg of option.route.legs) {
        const rr = roadWork.get(leg.railroad);
        if (!rr) continue;
        const res = rr.result;
        const v = loaded ? moved / rr.disruption : moved;
        let paidOver = 0;
        let revenue = (v * leg.miles * BASE_RATE[f] * rr.rate * taper) / 100;
        if (slices) for (const sl of slices) {
          if (deals[sl.idx]!.railroad !== rr.id) continue;
          rawPaid[sl.idx]! += revenue * sl.cut;
          revenue *= 1 - sl.cut;
          if (sl.kept) rawKept[sl.idx]! += revenue;
        }
        if (leg.over) for (const o of leg.over) {
          const owner = roadWork.get(o.road);
          if (!owner) continue;
          const k = tollKey(rr.id, o.road);
          const toll = revenue * (o.miles / leg.miles) * (input.tolls?.[k] ?? TOLL_USUAL);
          paidOver += toll;
          owner.result.revenue[f] = (owner.result.revenue[f] ?? 0) + toll;
          tolls[k] = (tolls[k] ?? 0) + toll * rr.disruption;
        }
        revenue -= paidOver;
        res.revenue[f] = (res.revenue[f] ?? 0) + revenue;
        if (over && over !== rr.id) (through[rr.id] ??= {})[over] = (through[rr.id]![over] ?? 0) + revenue * revenueFactor(rr.id, f);
        else if (over) overRevenue += revenue * revenueFactor(rr.id, f);
        const steady = slices?.some((sl) => sl.steady && deals[sl.idx]!.railroad === rr.id) ? STEADY_COST : 1;
        const work = working(rr, leg, f, v, costTaper) * steady * (effort?.(option.route) ?? 1);
        res.runningCost += work;
        // A disruption reduces the work this road actually performs. Keep
        // its reported miles, map traffic and carried flows on that same basis.
        // Service and price boosts change receipts, not physical volume.
        const carriedVolume = v * rr.disruption;
        if (f === 'passengers') res.passengerMiles += carriedVolume * leg.miles;
        else res.tonMiles += carriedVolume * leg.miles;
        for (const k of keysOf(leg)) density[k] = (density[k] ?? 0) + carriedVolume;
        const rows = rr.rows;
        let c = rows.get(ck);
        if (!c) {
          c = { from, to, freight: f, volume: 0, revenue: 0, ...(rr.detail ? { cost: 0 } : {}) };
          rows.set(ck, c);
        }
        if (c.cost !== undefined) c.cost += work;
        if (!roadsCarried.has(rr.id)) {
          c.volume += carriedVolume;
          roadsCarried.add(rr.id);
        }
        c.revenue += revenue;
      }
      if (over && overRevenue > 0) {
        // A route can revisit a road. Attribute the edge road's earnings to
        // each distinct feeding road once, not once per leg.
        for (const feeder of new Set(option.route.legs.map(leg => leg.railroad))) {
          if (feeder !== over) (handed[feeder] ??= {})[over] = (handed[feeder]![over] ?? 0) + overRevenue;
        }
      }
    }
  };
  // What a lane's shippers are used to paying over all its routes against the standard tariff, how the roads look to them, and how the lane would go if every road kept to it.
  const strayed = new Set(Object.entries(terms).filter(([, t]) => t.charge !== 1 || t.used !== 1 || t.name !== 0).map(([id]) => id));
  const fair: Rates = {};
  const paying: Rates = {};
  const looking: Rates = {};
  const usual: Rates = {};
  if (strayed.size) for (const rr of network.scenario.railroads) {
    const t = terms[rr.id];
    const rate = rates[rr.id] ?? rr.rateIndex ?? 1;
    fair[rr.id] = rate / (t?.charge ?? 1);
    paying[rr.id] = fair[rr.id]! * (t?.used ?? 1);
    looking[rr.id] = paying[rr.id]! * nameFactor(t?.name ?? 0);
    usual[rr.id] = (routeRates[rr.id] ?? rate) / ((t?.charge ?? 1) * nameFactor(t?.name ?? 0));
  }
  const usualKey = strayed.size ? keyOf(usual) : '';
  /**
   * How a lane has answered to the rates. It gives what is left of its trade,
   * what a ton over each route costs to work against the usual, and the routes
   * that carry none of it now but once did. Undefined where every road on the
   * lane keeps to the standard tariff.
   */
  const answered = (flow: Flow, f: Freight, boats: number, answer: TradeAnswer): { left: number; effort: Effort; idle: RouteOption[] } | undefined => {
    if (!strayed.size || !flow.routes.some((r) => r.legs.some((l) => strayed.has(l.railroad)))) return undefined;
    const now = sharesFor(network, flow.routes, f, routeRates, ratesKey);
    let [dear, looks, whole] = [0, 0, 0];
    for (const o of now) {
      const cost = routeCost(network, o.route, f, fair);
      dear += (o.share * routeCost(network, o.route, f, paying)) / cost;
      looks += (o.share * routeCost(network, o.route, f, looking)) / cost;
      whole += o.share;
    }
    let left = tradeLeft(dear / whole, answer);
    if (boats > 0) {
      const odds = (WATER_SHARE[f] / (1 - WATER_SHARE[f])) * (looks / whole) ** BOATS_ANSWER;
      left *= (1 - (odds / (1 + odds)) * boats) / (1 - WATER_SHARE[f] * boats);
    }
    const was = new Map(sharesFor(network, flow.routes, f, usual, usualKey).map((o) => [o.route, o.share]));
    const efforts = new Map(now.map((o) => [o.route, effortFor((left * o.share) / (was.get(o.route) ?? 0))]));
    for (const o of now) was.delete(o.route);
    return { left, effort: (route) => efforts.get(route) ?? 1, idle: [...was].map(([route, share]) => ({ route, share: share / left })) };
  };
  /** The part of the work that stays on a route when all its trade has gone elsewhere. */
  const standIdle = (from: string, to: string, f: Freight, routes: RouteOption[], tons: number) => {
    for (const { route, share } of routes) for (const leg of route.legs) {
      const rr = roadWork.get(leg.railroad);
      if (!rr) continue;
      const work = STANDING_COST * working(rr, leg, f, tons * share, Math.sqrt(haulTaper(route.miles)));
      rr.result.runningCost += work;
      if (!rr.detail) continue;
      const ck = `${from}>${to}>${f}`;
      const row = rr.rows.get(ck) ?? { from, to, freight: f, volume: 0, revenue: 0, cost: 0 };
      rr.rows.set(ck, { ...row, cost: (row.cost ?? 0) + work });
    }
  };
  const bulk = input.bulk;
  const efforts = new Map<BulkLot<Slice[]>, Effort>();
  const lots: BulkLot<Slice[]>[] = [];
  for (const flow of flows) {
    const f = flow.freight;
    let volume = (flow.volume * 1000 * scale * SEASON[f][month - 1]! * economy * (noise[f] ?? noise.merchandise) * Math.sqrt(growth(flow.from) * growth(flow.to)) * (input.mix?.[flow.from]?.[f] ?? 1)) / 12;
    const held = bulk && isBulk(f);
    const boats = flow.water && open > 0 ? open : 0;
    if (boats) volume *= 1 - WATER_SHARE[f] * boats;
    const answer = answered(flow, f, boats, held ? MARKET_ANSWER : LANE_ANSWER);
    if (answer) volume *= answer.left;
    if (held) volume *= bulk.pull(flow.from, flow.to, f);
    if (volume <= 0) continue;
    const send = (options: RouteOption[], tons: number, slices?: Slice[]) => {
      if (held) {
        const lot: BulkLot<Slice[]> = { from: flow.from, to: flow.to, freight: f, volume: tons, options, routes: flow.routes, boats: flow.water ? open : 0, ...(slices ? { slices } : {}) };
        lots.push(lot);
        if (answer) efforts.set(lot, answer.effort);
      } else carry(flow.from, flow.to, f, options, tons, slices, false, answer?.effort);
    };
    if (answer?.idle.length) standIdle(flow.from, flow.to, f, answer.idle, volume);
    let rest: Slice[] | undefined;
    if (deals.length && f !== 'passengers') {
      for (let i = 0; i < deals.length; i++) {
        const d = deals[i]!;
        if (d.city !== flow.from || d.freight !== f) continue;
        if (!d.works && d.share > 0 && (d.cut > 0 || d.even)) {
          // The big shipper routes his own freight by the price he really pays, which is the road's tariff less his rebate.
          const his = volume * d.share;
          send(shipperShares(network, flow.routes, f, routeRates, d.railroad, d.cut), his, [{ idx: i, cut: d.cut, kept: true, steady: !d.even }]);
          volume -= his;
        }
        if (d.drawback) (rest ??= []).push({ idx: i, cut: d.drawback });
      }
    }
    send(sharesFor(network, flow.routes, f, routeRates, ratesKey), volume, rest);
  }
  for (const s of input.shipments ?? []) {
    if (s.volume <= 0) continue;
    const slices = deals.flatMap((d, idx) => (d.by
      ? s.by !== undefined && d.by.includes(s.by) ? [{ idx, cut: d.cut, kept: true, ...(d.steady ? { steady: true } : {}) }] : []
      : d.works && d.city === s.from && d.freight === s.freight && d.cut > 0 ? [{ idx, cut: d.cut, kept: true }] : []));
    carry(s.from, s.to, s.freight, s.options, s.volume, slices.length ? slices : undefined);
  }

  // Grain, coal and iron take the room the rest has left.
  const loads = bulk && loadBulk(network, bulk, lots, density, routeRates, (id) => roadWork.get(id)?.disruption ?? 1, keysOf,
    (lot, route, tons) => carry(lot.from, lot.to, lot.freight, [{ route, share: 1 }], tons, lot.slices, true, efforts.get(lot)));

  const topFlows: Record<string, CarriedFlow[]> = {};
  const all: Record<string, CarriedFlow[]> = {};
  const stretches: Record<string, LocalStretches> = {};
  for (const rr of network.scenario.railroads) {
    const res = results[rr.id]!;
    const detail = !!input.detail?.has(rr.id);
    const local = localBasis(input, rr, growth, detail);
    const hamletUpkeep = rr.segments.reduce((s, seg) => s + (seg.hamlets ?? 0) * HAMLET_UPKEEP, 0);
    res.revenue.local = local.revenue;
    res.runningCost += local.cost;
    res.upkeep = (rr.segments.reduce((s, seg) => s + seg.miles * (UPKEEP_PER_MILE + (seg.double ? UPKEEP_DOUBLE : 0)) * (seg.rail === 'steel' ? STEEL_UPKEEP : 1), 0) * costLevel * scale * upkeepMult(rr.id)) / 12
      + (hamletUpkeep * costLevel * scale) / 12
      + (input.renewal?.[rr.id] ?? 0)
      + (input.worksUpkeep?.[rr.id] ?? 0);
    if (input.renewal?.[rr.id]) res.renewal = input.renewal[rr.id];
    const d = input.disruption?.[rr.id] ?? 1;
    if (d !== 1) {
      for (const k of Object.keys(res.revenue) as RevenueSource[]) res.revenue[k]! *= d;
      res.runningCost *= d;
    }
    const sv = input.service?.[rr.id] ?? 1;
    if (sv !== 1) for (const k of Object.keys(res.revenue) as RevenueSource[]) res.revenue[k]! *= sv;
    for (const [k, b] of Object.entries(input.boost?.[rr.id] ?? {}) as [RevenueSource, number][]) if (res.revenue[k] !== undefined) res.revenue[k]! *= b;
    res.gross = FREIGHTS.reduce((s, f) => s + (res.revenue[f] ?? 0), 0) + res.revenue.local;
    const wear = res.runningCost * TRACK_WEAR;
    res.runningCost -= wear;
    res.upkeep += wear;
    res.expenses = res.runningCost + res.upkeep;
    res.interest = input.interest?.[rr.id] ?? (rr.bonds * BOND_INTEREST) / 12;
    res.net = res.gross - res.expenses - res.interest;
    topFlows[rr.id] = largestCarriedFlows(carried[rr.id]!.values(), f => revenueFactor(rr.id, f));
    if (detail) {
      all[rr.id] = [...carried[rr.id]!.values()].map((c) => ({ ...c, revenue: c.revenue * revenueFactor(rr.id, c.freight), cost: c.cost! * d }));
      stretches[rr.id] = { parts: local.parts!, cost: local.cost * d };
    }
  }
  // What the deals came to, after the same strikes, service and boosts as the rest of the road's freight.
  const rebates = deals.length
    ? deals.map((d, i) => {
      const k = (input.disruption?.[d.railroad] ?? 1) * (input.service?.[d.railroad] ?? 1) * (input.boost?.[d.railroad]?.[d.freight] ?? 1);
      return { paid: rawPaid[i]! * k, kept: rawKept[i]! * k };
    })
    : undefined;
  return { results, topFlows, density, ...(input.detail ? { flows: all, stretches } : {}), ...(rebates ? { rebates } : {}), ...(edges ? { through, handed } : {}), ...(Object.keys(tolls).length ? { tolls } : {}), ...(loads ? { bulk: loads } : {}) };
}
