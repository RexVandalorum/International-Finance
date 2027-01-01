import { JAPANESE_WORKS } from './japaneseWords';
import { populationNow } from './growth';
import { PLAYER } from './control';
import { eraOf, inNation, isInterest, onEra } from './era';
import { difficultyOf } from './difficulty';
import { placeKind } from './towns';
import { contractorById, CONTRACTOR_CREDIT, termsFactor, type ContractTerms, type PayMix } from './building';
import { takeMarginOn } from './shell';
import { citiesServed } from './network';
import { TRACK_WEAR, type RevenueSource } from './operations';
import type { Rng } from '../rng';
import { billDue, billingOf, opensNow, type Billing } from './constructionAccrual';
import { cashDue, payContract, receivershipLimit, takeUpWork, worldOf, type RailGameState, type RailNews } from './railGame';
import type { Network } from './network';
import type { City, Industry, Railroad } from './types';
import { coin } from './money';
import { ferriedTo } from './bridges';
import { carFerryFactor, CAR_FERRY_YEAR, crossingFrom, isFerryKind } from './lakeFerries';

// Works along a line: stations, yards, elevators, docks and housing.
// Each is built in one city the railroad reaches, paid from the treasury over
// a few months, and kept by the railroad whoever runs it after. A work in a
// big city on a small road does more for it than the same work on a trunk line
// that serves a dozen cities. The price is set by the business it will bring,
// so most works pay for themselves in three to five years.

export type WorkKind = 'station' | 'yard' | 'elevator' | 'docks' | 'mills' | 'housing' | 'colliery' | 'furnace' | 'sawmill' | 'oiltanks' | 'saltworks' | 'stockpens' | 'ferry' | 'carferry';

export interface WorkInfo {
  label: string;
  blurb: string;
  months: number;
  /** Smallest price, for a work on a road with little business yet. */
  floor: number;
  /** Revenue gained, by source, in a city that is all the road serves. */
  boost?: Partial<Record<RevenueSource, number>>;
  /** Running cost saved across the whole road. */
  saving?: number;
  /** Years of the gain the price works out to. */
  payback: number;
  /** At most this many of the kind on one road. */
  max?: number;
  /** Only where the country yields this. */
  needs?: Industry;
}

export const WORKS: Record<WorkKind, WorkInfo> = {
  station: { label: 'Union station', blurb: 'A grand depot with a train shed draws passengers and the express trade.', months: 8, floor: 40_000, boost: { passengers: 0.2, local: 0.12 }, payback: 4.5 },
  yard: { label: 'Rail yard and shops', blurb: 'Room to sort cars and repair engines, for lower running costs and track kept in better order.', months: 6, floor: 60_000, saving: 0.03, payback: 3.5, max: 3 },
  elevator: { label: 'Grain elevators', blurb: 'Steam elevators load a car in minutes. Grain shippers come to the road that has them.', months: 5, floor: 40_000, boost: { grain: 0.25 }, payback: 4 },
  docks: { label: 'Docks and wharves', blurb: 'Your own piers, so cargo moves straight from ship to car.', months: 7, floor: 50_000, boost: { merchandise: 0.15, coal: 0.15, iron: 0.15 }, payback: 4 },
  mills: { label: 'Mills and factories', blurb: 'Land and cheap rates for a rolling mill or a factory on your sidings. Industry brings freight.', months: 10, floor: 60_000, boost: { merchandise: 0.1, local: 0.12, coal: 0.05, iron: 0.1 }, payback: 5 },
  colliery: { label: 'Coal mine and breaker', needs: 'coal', blurb: 'Sink a shaft of the company\'s own and put up a breaker beside the track. Every ton it raises rides your cars, and your engines burn it at cost.', months: 9, floor: 70_000, boost: { coal: 0.35 }, saving: 0.01, payback: 4.5 },
  furnace: { label: 'Blast furnace and rail mill', needs: 'iron', blurb: 'A furnace on your sidings takes ore and coke in and sends pig iron and rails out, all of it over your line.', months: 12, floor: 90_000, boost: { merchandise: 0.18, coal: 0.12, iron: 0.35 }, payback: 5 },
  sawmill: { label: 'Lumber mill and yards', needs: 'lumber', blurb: 'Steam saws and drying yards at the railhead. The pineries ship boards by the trainload, and your tie contractor is next door.', months: 5, floor: 35_000, boost: { merchandise: 0.15, local: 0.1 }, payback: 4 },
  oiltanks: { label: 'Oil tanks and loading racks', needs: 'oil', blurb: 'Iron storage tanks and a rack to fill tank cars. The refiners ship by the road that can take their oil the day it is pumped.', months: 6, floor: 50_000, boost: { merchandise: 0.25 }, payback: 3.5 },
  saltworks: { label: 'Salt works', needs: 'salt', blurb: 'Evaporating blocks and a cooperage on your own ground. Salt goes west by the carload to every packing house.', months: 6, floor: 35_000, boost: { merchandise: 0.12, local: 0.06 }, payback: 4 },
  stockpens: { label: 'Stock pens and packing house', needs: 'stockyards', blurb: 'Pens, chutes and a packing house on the line. Drovers bring their cattle to the road that can feed, water and sell them.', months: 7, floor: 50_000, boost: { livestock: 0.35 }, payback: 4 },
  housing: { label: 'Worker housing', blurb: 'Company cottages near the shops. The men stay on, work steadier, and are slower to strike.', months: 4, floor: 30_000, saving: 0.01, payback: 3, max: 2 },
  // Boats across a lake to a port on the far shore (lakeFerries.ts). They join the road to it as a line of its own would.
  ferry: { label: 'Lake steamers', blurb: 'Two propellers and a dock at each end, to carry the road\'s freight and passengers across the lake. Every car is unloaded at one shore and loaded again at the other.', months: 6, floor: 150_000, payback: 5 },
  carferry: { label: 'Car ferry', blurb: 'A great steel boat with rails on her deck and a slip at each shore. Whole trains of cars go over the lake without breaking bulk, winter and summer.', months: 12, floor: 400_000, payback: 5 },
};
// The same works as the forties built and named them.
const AMERICAN_WORKS = Object.fromEntries(Object.entries(WORKS).map(([k, v]) => [k, { label: v.label, blurb: v.blurb }])) as Record<WorkKind, { label: string; blurb: string }>;
const BRITISH_WORKS: Partial<Record<WorkKind, { label: string; blurb: string }>> = {
  station: { label: 'Grand terminus', blurb: 'An arch, a portico and a train shed of iron and glass draw the first-class passengers and the parcels trade.' },
  yard: { label: 'Engine works and sheds', blurb: 'Room to marshal wagons and repair engines, for lower running costs and the road kept in better order.' },
  elevator: { label: 'Corn warehouses', blurb: 'Warehouses and hoists beside the line. The corn factors send by the company that has them.' },
  docks: { label: 'Docks and staithes', blurb: 'Your own quays and coal staithes, so cargo moves straight from ship to wagon.' },
  colliery: { label: 'A colliery', blurb: 'Sink a pit of the company\'s own beside the line. Every ton it raises rides your wagons.' },
  furnace: { label: 'Ironworks and rail mill', blurb: 'Furnaces on your sidings take ore and coke in and send pig iron and rails out, all of it over your line.' },
  stockpens: { label: 'Cattle pens and a market', blurb: 'Pens and a cattle dock on the line. The drovers bring their beasts to the company that can take them.' },
  housing: { label: 'Company cottages', blurb: 'Cottages for the men near the works. They stay on, work steadier, and are slower to strike.' },
};
const GERMAN_WORKS: typeof BRITISH_WORKS = {
  station: { label: 'Grand station', blurb: 'Round arches, two towers and a hall of iron and glass, with a waiting room for princes. It draws the first class and the express trade.' },
  yard: { label: 'Goods yard and workshops', blurb: 'Room to sort wagons and mend engines, for lower running costs and the road kept in better order.' },
  elevator: { label: 'Granaries', blurb: 'Brick granaries with hoists beside the line. The grain dealers send by the road that has them.' },
  docks: { label: 'Harbor and coal quays', blurb: 'Your own basin and quays, so cargo moves straight from barge to wagon.' },
  colliery: { label: 'Coal mine', blurb: 'Sink a shaft of the company\'s own beside the line, and leave the mines office its tithe. Every ton it raises rides your wagons.' },
  furnace: { label: 'Coke furnace and rail mill', blurb: 'A furnace on your sidings takes ore and coke in and sends pig iron and rails out, all of it over your line.' },
  sawmill: { label: 'Sawmill and timber yard', blurb: 'Steam saws at the foot of the forest. The boards go by rail and no longer by raft, and your sleeper contractor is next door.' },
  saltworks: { label: 'Salt works', blurb: 'Pans and graduation houses on your own ground. The state buys every sack, sets the price, and ships it by your road.' },
  stockpens: { label: 'Cattle yard and market hall', blurb: 'Pens and a covered market on the line. The Holstein and Pomeranian drovers bring their beasts to the road that can take them.' },
  housing: { label: 'Workers\' colony', blurb: 'Company cottages, each with a garden and a pig. The men stay on, work steadier, and are slower to strike.' },
};
onEra((id) => {
  for (const k of Object.keys(WORKS) as WorkKind[]) Object.assign(WORKS[k], AMERICAN_WORKS[k], inNation(id, {}, BRITISH_WORKS, GERMAN_WORKS, JAPANESE_WORKS)[k] ?? {});
});


/**
 * The works a road may build. Mills, collieries and blast furnaces are no longer among them: they are
 * founded as industries in the Industry drawer. Any a road built before still stands and still brings freight.
 */
const INDUSTRY_KINDS: WorkKind[] = ['mills', 'colliery', 'furnace'];
export const WORK_KINDS = (Object.keys(WORKS) as WorkKind[]).filter((k) => !INDUSTRY_KINDS.includes(k));

const NO_RESOURCE: Record<Industry, string> = {
  coal: 'There is no coal under this country.',
  iron: 'No ore or iron trade here.',
  lumber: 'No timber here worth a mill.',
  oil: 'No oil hereabouts.',
  salt: 'No brine wells here.',
  stockyards: 'No cattle market here.',
  phosphate: 'No phosphate here.',
  tobacco: 'No tobacco trade here.',
  mills: 'No mills here.',
  resort: 'No one comes here for their health.',
};

export interface Facility {
  railroad: string;
  city: string;
  kind: WorkKind;
  /** A union station shared between roads: what each road has paid in, the builder too. Missing when one road owns it all. */
  members?: Record<string, number>;
}

export interface WorkOrder extends Facility {
  id: string;
  cost: number;
  spent: number;
  /** What a day's bill leaves over for the next, in dollars and in new stock. */
  workCarry?: number;
  stockCarry?: number;
  stalled?: boolean;
  /** Your own construction company holds the contract, at this markup. */
  markup?: string;
  /** Who holds the contract, when not local men or your company. */
  contractor?: string;
  /** How it is paid; cash when missing. */
  mix?: PayMix;
  /** Who ordered it, when not you. */
  owner?: string;
  /** Let by your officer on his own budget. */
  auto?: boolean;
  /** Other roads building a union station with this one, each paying an equal part of the bills. */
  partners?: string[];
  /** What each partner has paid in so far. The builder's part is the rest of what is spent. */
  paid?: Record<string, number>;
}

/** Why a kind of work can't go in a city at all, whoever builds it. */
export function siteProblem(city: City, kind: WorkKind, people = city.population): string | null {
  const needs = WORKS[kind].needs;
  if (needs) return city.industry === needs ? null : NO_RESOURCE[needs];
  if (kind === 'station' && city.id === 'london' && isInterest(eraOf())) return 'Each company builds its own terminus in London. See the page of London itself.';
  if (kind === 'station' && placeKind({ population: people }) !== 'city') return 'Union stations are for cities.';
  if (kind === 'yard' && people < 8_000) return 'Too small a place for yards and shops.';
  if (kind === 'elevator' && !(city.port === 'lake' || city.port === 'river' || (city.ships?.grain ?? 0) > 0 || (city.draws?.grain ?? 0) > 0)) return 'No grain trade here to speak of.';
  if (kind === 'docks' && !city.port) return 'Not on navigable water.';
  if (kind === 'mills') return 'Railroads do not build mills and factories.';
  if (isFerryKind(kind) && !crossingFrom(eraOf(), city.id)) return city.port === 'lake' ? 'No run across the lake from here.' : 'Not on a lake.';
  return null;
}

/** A city's weight among those the road serves: its share of their people, big cities capped. */
export function cityWeight(network: Network, rr: Railroad, cityId: string): number {
  const size = (id: string) => Math.min(network.cities.get(id)?.population ?? 0, 250_000);
  const served = citiesServed(rr);
  const total = served.reduce((s, id) => s + size(id), 0);
  return total > 0 ? size(cityId) / total : 0;
}

/** Whether a road uses this work: it built it or has a share in it. */
export function memberOf(f: Facility, railroad: string): boolean {
  return f.railroad === railroad || (!!f.members && Object.hasOwn(f.members, railroad));
}

/** A road's share of a work, by what it paid in. */
export function stakeIn(f: Facility, railroad: string): number {
  if (!f.members) return f.railroad === railroad ? 1 : 0;
  const total = Object.values(f.members).reduce((s, v) => s + v, 0);
  if (total <= 0) return memberOf(f, railroad) ? 1 / Object.keys(f.members).length : 0;
  return (f.members[railroad] ?? 0) / total;
}

/** Facilities a road has, finished, the union stations it shares included. */
export function facilitiesOf(state: RailGameState, railroad: string): Facility[] {
  return (state.facilities ?? []).filter((f) => memberOf(f, railroad));
}

/** The roads that share a work, the builder first. */
export function membersOf(f: Facility): string[] {
  return f.members ? [f.railroad, ...Object.keys(f.members).filter((r) => r !== f.railroad)] : [f.railroad];
}

/** The city's union station, if one stands. A town has only one, though old games may have more. */
export function unionStationAt(state: RailGameState, city: string): Facility | undefined {
  return (state.facilities ?? []).find((f) => f.city === city && f.kind === 'station');
}

/** A union station going up in the city, if one is. */
export function stationOrderAt(state: RailGameState, city: string): WorkOrder | undefined {
  return (state.works ?? []).find((w) => w.city === city && w.kind === 'station');
}

/** Whether a road is building this work, alone or as a partner. */
function buildingIt(w: WorkOrder, railroad: string): boolean {
  return w.railroad === railroad || !!w.partners?.includes(railroad) || (!!w.paid && Object.hasOwn(w.paid, railroad));
}

/** What a road gives to buy an equal share of the city's union station, or to join the building of one. */
export function stationSharePrice(state: RailGameState, city: string): number {
  const hall = unionStationAt(state, city);
  if (hall) {
    const total = hall.members ? Object.values(hall.members).reduce((s, v) => s + v, 0) : workCost(state, hall.railroad, city, 'station');
    return Math.round(total / (membersOf(hall).length + 1) / 1000) * 1000;
  }
  const w = stationOrderAt(state, city);
  if (!w) return 0;
  return Math.round(w.spent / (2 + (w.partners?.length ?? 0)) / 1000) * 1000;
}

/** Why a road can't take a share in the city's union station, or null when it can. */
export function stationShareProblem(state: RailGameState, railroad: string, city: string): string | null {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const c = state.companies[railroad];
  if (!rr || !c) return 'No such road.';
  if (c.receivership > 0) return 'The road is in the hands of a receiver.';
  if (!citiesServed(rr).includes(city)) return 'The road does not reach that city.';
  const hall = unionStationAt(state, city);
  const w = hall ? undefined : stationOrderAt(state, city);
  if (!hall && !w) return 'No union station here to share.';
  if (hall ? memberOf(hall, railroad) : buildingIt(w!, railroad)) return 'The road has its share already.';
  if (facilitiesOf(state, railroad).some((f) => f.city === city && f.kind === 'station')) return 'The road has a station of its own here.';
  if (w && (state.companies[w.railroad]?.receivership ?? 0) > 0) return 'The work stands still under a receiver.';
  const price = stationSharePrice(state, city);
  if (price > 0 && c.treasury < price) return `The treasury cannot meet ${coin(price)}.`;
  return null;
}

/** Take a share in the city's union station, or join the roads building it. Mutates the state; the caller checks first. */
export function shareStation(state: RailGameState, railroad: string, city: string, news: RailNews[]): void {
  const { network } = worldOf(state);
  const price = stationSharePrice(state, city);
  const pay = (to: string, amount: number) => {
    const c = state.companies[to];
    if (!c || amount <= 0) return;
    c.treasury += amount;
    // What it spent before 1865, or on an opening road, was never counted, so the refund cannot take the sum below nothing.
    c.invested = Math.max(0, c.invested - amount);
  };
  const buyer = state.companies[railroad]!;
  buyer.treasury -= price;
  buyer.invested += price;
  const short = (id: string) => network.railroads.get(id)?.short ?? id;
  const where = network.cities.get(city)?.name ?? city;
  const hall = unionStationAt(state, city);
  if (hall) {
    const owners = membersOf(hall);
    if (!hall.members) hall.members = { [hall.railroad]: workCost(state, hall.railroad, city, 'station') };
    const total = Object.values(hall.members).reduce((s, v) => s + v, 0);
    for (const m of owners) {
      const part = total > 0 ? (price * (hall.members[m] ?? 0)) / total : price / owners.length;
      hall.members[m] = (hall.members[m] ?? 0) - part;
      pay(m, part);
    }
    hall.members[railroad] = price;
    news.push({ kind: 'building', railroad, text: `The ${short(railroad)} buys a share of the union station at ${where} for ${coin(price)}, paid to the ${owners.map(short).join(' and the ')}.` });
    return;
  }
  const w = stationOrderAt(state, city)!;
  const paid = (w.paid ??= {});
  const partnerPaid = Object.values(paid).reduce((s, v) => s + v, 0);
  const builderPaid = Math.max(0, w.spent - partnerPaid);
  const sum = builderPaid + partnerPaid;
  if (price > 0) {
    for (const [m, v] of Object.entries(paid)) {
      const part = sum > 0 ? (price * v) / sum : 0;
      paid[m] = v - part;
      pay(m, part);
    }
    pay(w.railroad, sum > 0 ? (price * builderPaid) / sum : price);
  }
  paid[railroad] = price;
  (w.partners ??= []).push(railroad);
  news.push({ kind: 'building', railroad, text: `The ${short(railroad)} joins the ${short(w.railroad)} in building the union station at ${where}${price > 0 ? `, paying ${coin(price)} for its part of the work done` : ''}. The bills are split between the roads from now on.` });
}

/** When one road is merged into another, its shares in union stations pass to the buyer. Mutates the state. */
export function moveStationShares(state: RailGameState, from: string, to: string): void {
  for (const f of state.facilities ?? []) {
    if (!f.members || !Object.hasOwn(f.members, from)) continue;
    f.members[to] = (f.members[to] ?? 0) + f.members[from]!;
    delete f.members[from];
    if (Object.keys(f.members).length === 1) delete f.members;
  }
  for (const w of state.works ?? []) {
    if (w.paid && Object.hasOwn(w.paid, from)) {
      const v = w.paid[from]!;
      delete w.paid[from];
      if (w.railroad !== to) w.paid[to] = (w.paid[to] ?? 0) + v;
    }
    if (w.partners?.includes(from)) w.partners = [...new Set(w.partners.map((p) => (p === from ? to : p)))].filter((p) => p !== w.railroad);
    if (w.paid && Object.hasOwn(w.paid, w.railroad)) delete w.paid[w.railroad];
    if (w.partners && !w.partners.length) delete w.partners;
  }
}

const CAP = 0.3;

/** Revenue against the usual for each source, from the works the road has. */
export function worksBoost(state: RailGameState, network: Network, railroad: string): Partial<Record<RevenueSource, number>> {
  const rr = network.railroads.get(railroad);
  const out: Partial<Record<RevenueSource, number>> = {};
  if (!rr) return out;
  for (const f of facilitiesOf(state, railroad)) {
    const w = cityWeight(network, rr, f.city);
    for (const [src, b] of Object.entries(WORKS[f.kind].boost ?? {}) as [RevenueSource, number][]) out[src] = Math.min(CAP, (out[src] ?? 0) + b * w);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, 1 + v]));
}

/** Running cost against the usual, from yards and housing. */
export function worksCostFactor(state: RailGameState, railroad: string): number {
  let s = 0;
  for (const f of facilitiesOf(state, railroad)) s += WORKS[f.kind]?.saving ?? 0;
  return 1 - Math.min(0.12, s);
}

/** Yards keep the track in better order: extra condition a month. */
export function yardCare(state: RailGameState, railroad: string): number {
  return facilitiesOf(state, railroad).filter((f) => f.kind === 'yard').length * 0.0015;
}

/** Strikes are less likely where the men have company housing. */
export function strikeFactor(state: RailGameState, railroad: string): number {
  return 0.5 ** facilitiesOf(state, railroad).filter((f) => f.kind === 'housing').length;
}

/** Upkeep a year, as a share of a work's smallest price: painting, roofs, boilers and the watchman. */
export const WORK_UPKEEP = 0.04;

/** What one work costs to keep up a year at its city: dearer where land and labour are dear. */
export function workUpkeep(state: RailGameState, kind: WorkKind, people: number): number {
  const city = 0.75 + 0.5 * Math.min(1, people / 100_000);
  return WORKS[kind].floor * WORK_UPKEEP * city * state.costLevel;
}

/** What all a road's works cost to keep up, a month. */
export function worksUpkeep(state: RailGameState, network: Network, railroad: string): number {
  let s = 0;
  for (const f of facilitiesOf(state, railroad)) {
    const c = network.cities.get(f.city);
    if (c && WORKS[f.kind]) s += workUpkeep(state, f.kind, populationNow(state, c)) * stakeIn(f, railroad);
  }
  return s / 12;
}

/** What a work in this city would add to the road's revenue or save it, a year. */
export function worksGain(state: RailGameState, railroad: string, city: string, kind: WorkKind): number {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const c = state.companies[railroad];
  if (!rr || !c) return 0;
  const info = WORKS[kind];
  const recent = c.results.slice(-12);
  const scale = recent.length ? 12 / recent.length : 0;
  // The saving falls on the whole cost of working the trains, the track wear booked to upkeep included.
  if (info.saving) return (recent.reduce((s, r) => s + r.runningCost, 0) / (1 - TRACK_WEAR)) * scale * info.saving;
  const w = cityWeight(network, rr, city);
  let gain = 0;
  for (const [src, b] of Object.entries(info.boost ?? {}) as [RevenueSource, number][]) gain += recent.reduce((s, r) => s + (r.revenue[src] ?? 0), 0) * scale * b * w;
  return gain;
}

export function workCost(state: RailGameState, railroad: string, city: string, kind: WorkKind): number {
  const info = WORKS[kind];
  // Boats cost what the yards ask for them, and a car ferry more before anyone has built one.
  const base = isFerryKind(kind) ? info.floor * (kind === 'carferry' ? carFerryFactor(state.year) : 1) : Math.max(info.floor, worksGain(state, railroad, city, kind) * info.payback);
  const cost = base * state.costLevel * (state.companies[railroad]?.controller === PLAYER ? difficultyOf(state).build : 1);
  return Math.round(cost / 1000) * 1000;
}

export function workProblem(state: RailGameState, railroad: string, city: string, kind: WorkKind): string | null {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const c = network.cities.get(city);
  if (!rr || !c || !WORKS[kind]) return 'No such place.';
  if (!citiesServed(rr).includes(city)) return 'The road does not reach that city.';
  if (kind === 'colliery' || kind === 'furnace') return 'Mines and furnaces are founded as industries.';
  const site = siteProblem(c, kind, populationNow(state, c));
  if (site) return site;
  const mine = (state.works ?? []).filter((w) => buildingIt(w, railroad));
  const all = [...facilitiesOf(state, railroad), ...mine];
  if (all.some((f) => f.city === city && f.kind === kind)) return mine.some((w) => w.city === city && w.kind === kind) ? 'Already under way.' : 'Already built.';
  // One union station to a city. The other roads buy a share of it, or join the building.
  if (kind === 'station' && unionStationAt(state, city)) return 'The city has its union station. Buy a share instead.';
  if (kind === 'station' && stationOrderAt(state, city)) return 'Another road is building the union station here. Join it instead.';
  const max = WORKS[kind].max;
  if (max && all.filter((f) => f.kind === kind).length >= max) return `A road needs no more than ${max} of these.`;
  if (kind === 'ferry' && all.some((f) => f.city === city && f.kind === 'carferry')) return 'The car ferry carries it all already.';
  // A yard is where the trains are made up, and they stop on the far bank of the river.
  if (kind === 'yard' && ferriedTo(state, railroad, city, network)) return `The road reaches ${c.name} only by ferry. Its yards belong on its own side of the river.`;
  return null;
}

/** The terms a work is built on, reading what was saved. */
export function workTerms(w: WorkOrder): ContractTerms {
  return { contractor: w.contractor ?? (w.markup ? 'shell' : 'local'), ...(w.markup ? { markup: w.markup } : {}), ...(w.mix ? { mix: w.mix } : {}) };
}

/** Months a work takes with this contractor: a fast gang finishes sooner. */
export function workMonths(kind: WorkKind, contractor?: string): number {
  const m = WORKS[kind].months;
  return contractor ? Math.max(2, Math.round(m / contractorById(contractor).pace)) : m;
}

/** What a work costs on these terms: the contractor's prices, your company's markup and the premium for paper. */
export function workQuote(state: RailGameState, railroad: string, city: string, kind: WorkKind, terms?: ContractTerms): number {
  return Math.round((workCost(state, railroad, city, kind) * termsFactor(terms)) / 1000) * 1000;
}

/** Order a work. Mutates the state; the caller checks workProblem first. Older callers pass only your company's markup. */
export function orderWork(state: RailGameState, railroad: string, city: string, kind: WorkKind, news: RailNews[], terms?: ContractTerms | string): void {
  const t: ContractTerms | undefined = typeof terms === 'object' ? terms : terms ? { contractor: 'shell', markup: terms } : undefined;
  const cost = t ? workQuote(state, railroad, city, kind, t) : workCost(state, railroad, city, kind);
  (state.works ??= []).push({
    id: `w${state.nextId++}`, railroad, city, kind, cost, spent: 0,
    ...(t?.contractor === 'shell' ? { markup: t.markup } : t && t.contractor !== 'local' ? { contractor: t.contractor } : {}),
    ...(t?.mix ? { mix: t.mix } : {}),
  });
  const { network } = worldOf(state);
  news.push({ kind: 'building', text: `The ${network.railroads.get(railroad)!.short} lets contracts for ${WORKS[kind].label.toLowerCase()} at ${network.cities.get(city)!.name}, for ${coin(cost)} over ${workMonths(kind, t?.contractor)} months.` });
}

/** Work on the works, billed by the month or by the day. Mutates the state. */
export function worksMonth(state: RailGameState, news: RailNews[], billing: Billing = billingOf(state)): void {
  if (!state.works?.length) return;
  const { network } = worldOf(state);
  const keep: WorkOrder[] = [];
  for (const w of state.works) {
    const c = state.companies[w.railroad]!;
    const rr = network.railroads.get(w.railroad)!;
    const where = network.cities.get(w.city)!.name;
    const label = WORKS[w.kind].label.toLowerCase();
    // Under a receiver the work stands as it is until the road is reorganised.
    if (c.receivership > 0) {
      keep.push(w);
      continue;
    }
    if (c.controller !== (w.owner ?? 'player')) {
      // The new management carries the work on where it stands.
      const mineBefore = (w.owner ?? 'player') === 'player';
      takeUpWork(w, c.controller);
      if (mineBefore || !w.owner) news.push({ kind: 'building', railroad: w.railroad, text: c.controller === 'player' ? `You take up the ${rr.short}'s ${label} at ${where} where the old management left it.` : `The new management of the ${rr.short} carries on with its ${label} at ${where}.` });
    }
    const terms = workTerms(w);
    const paper = !w.owner && (w.mix || (w.contractor && w.contractor !== 'local'));
    const { spend, carry } = billDue(w, Math.ceil(w.cost / workMonths(w.kind, w.contractor)), billing);
    // Partners in a union station pay an equal part of each bill in cash. One that can't drops out and keeps the share it paid for.
    for (const p of w.partners ?? []) {
      const pc = state.companies[p];
      const due = Math.floor(spend / (1 + w.partners!.length));
      if (pc && pc.receivership === 0 && pc.treasury >= due) continue;
      w.partners = w.partners!.filter((x) => x !== p);
      news.push({ kind: 'building', railroad: p, text: `The ${network.railroads.get(p)?.short ?? p} can no longer pay its part of the union station at ${where} and leaves the rest to the ${rr.short}.` });
    }
    if (w.partners && !w.partners.length) delete w.partners;
    const part = w.partners ? Math.floor(spend / (1 + w.partners.length)) : 0;
    const own = spend - part * (w.partners?.length ?? 0);
    const cash = paper ? cashDue(terms, own, state, w.railroad) : own;
    if (cash > 0 && cash - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
      if (!w.stalled) news.push({ kind: 'building', text: `Work stops on the ${rr.short}'s ${label} at ${where}. The builders want paying.` });
      w.stalled = true;
      keep.push(w);
      continue;
    }
    if (billing !== 'close') {
      w.stalled = false;
      w.spent += spend;
      w.workCarry = carry;
      for (const p of w.partners ?? []) {
        const pc = state.companies[p]!;
        pc.treasury -= part;
        pc.invested += part;
        (w.paid ??= {})[p] = (w.paid[p] ?? 0) + part;
      }
      if (paper) payContract(state, w.railroad, terms, own, true, billing === 'month' ? undefined : w);
      else {
        c.treasury -= own;
        if (w.markup) takeMarginOn(state, w.railroad, w.markup, own);
      }
      c.invested += own;
    }
    if (w.spent >= w.cost && opensNow(billing)) {
      const paid = Object.entries(w.paid ?? {});
      const members = paid.length ? { [w.railroad]: Math.max(0, w.spent - paid.reduce((s, [, v]) => s + v, 0)), ...Object.fromEntries(paid) } : undefined;
      (state.facilities ??= []).push({ railroad: w.railroad, city: w.city, kind: w.kind, ...(members ? { members } : {}) });
      news.push({ kind: 'building', text: `The ${rr.short} opens its ${label.replace(/^an? /, '')} at ${where}.` });
    } else keep.push(w);
  }
  state.works = keep;
}

/** How often a rival management with money to spare orders a work, a month. */
const RIVAL_WORK_CHANCE = 0.03;

/** How often a rival management looks to share a union station in a city it reaches, a month. */
const RIVAL_SHARE_CHANCE = 0.08;

/** A rival road takes a share of a union station that would pay it back in time. Mutates the state. */
function rivalShares(state: RailGameState, rng: Rng, news: RailNews[], id: string, rr: Railroad): void {
  if (rng.next() > RIVAL_SHARE_CHANCE) return;
  const c = state.companies[id]!;
  for (const city of citiesServed(rr)) {
    if (!unionStationAt(state, city) && !stationOrderAt(state, city)) continue;
    if (stationShareProblem(state, id, city)) continue;
    const price = stationSharePrice(state, city);
    const w = unionStationAt(state, city) ? undefined : stationOrderAt(state, city);
    // What it will pay in all, the bills still to come included, against what the station brings it.
    const left = w ? (w.cost - w.spent) / (2 + (w.partners?.length ?? 0)) : 0;
    const gain = worksGain(state, id, city, 'station');
    if (gain <= 0 || (price + left) > gain * WORKS.station.payback * 1.2 || c.treasury < (price + left) * 1.5) continue;
    shareStation(state, id, city, news);
    return;
  }
}

/** Rival managements put up stations, yards and elevators of their own, and take shares in union stations. Mutates the state. */
export function rivalWorks(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === 'player' || c.receivership > 0) continue;
    const road = network.railroads.get(id);
    if (road && (state.facilities?.some((f) => f.kind === 'station') || state.works?.some((w) => w.kind === 'station'))) rivalShares(state, rng, news, id, road);
    if ((state.works ?? []).some((w) => w.railroad === id)) continue;
    if (rng.next() > RIVAL_WORK_CHANCE) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;
    const cities = citiesServed(rr);
    const city = cities[Math.floor(rng.next() * cities.length)];
    const kind = WORK_KINDS[Math.floor(rng.next() * WORK_KINDS.length)]!;
    if (!city || workProblem(state, id, city, kind)) continue;
    // No board tries a car ferry before the first one has crossed.
    if (kind === 'carferry' && state.year < CAR_FERRY_YEAR) continue;
    if (c.treasury < workCost(state, id, city, kind) * 2) continue;
    orderWork(state, id, city, kind, news);
    state.works!.at(-1)!.owner = c.controller;
    if (kind === 'station' && [...network.railroads.values()].some((r) => state.companies[r.id]?.controller === PLAYER && citiesServed(r).includes(city))) {
      news.push({ kind: 'building', text: `The ${rr.short} asks the other roads at ${network.cities.get(city)!.name} to share the cost of its union station.` });
    }
  }
}
