import { populationNow } from './growth';
import { PLAYER } from './control';
import { inNation, onEra } from './era';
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

// Works along a line: stations, yards, elevators, docks and housing.
// Each is built in one city the railroad reaches, paid from the treasury over
// a few months, and kept by the railroad whoever runs it after. A work in a
// big city on a small road does more for it than the same work on a trunk line
// that serves a dozen cities. The price is set by the business it will bring,
// so most works pay for themselves in three to five years.

export type WorkKind = 'station' | 'yard' | 'elevator' | 'docks' | 'mills' | 'housing' | 'colliery' | 'furnace' | 'sawmill' | 'oiltanks' | 'saltworks' | 'stockpens';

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
  for (const k of Object.keys(WORKS) as WorkKind[]) Object.assign(WORKS[k], AMERICAN_WORKS[k], inNation(id, {}, BRITISH_WORKS, GERMAN_WORKS)[k] ?? {});
});


/**
 * The works a road may build. Mills and factories are no longer among them: industry in the towns
 * is to be its own venture. Any a road built before still stands and still brings freight.
 */
export const WORK_KINDS = (Object.keys(WORKS) as WorkKind[]).filter((k) => k !== 'mills');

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
}

/** Why a kind of work can't go in a city at all, whoever builds it. */
export function siteProblem(city: City, kind: WorkKind, people = city.population): string | null {
  const needs = WORKS[kind].needs;
  if (needs) return city.industry === needs ? null : NO_RESOURCE[needs];
  if (kind === 'station' && placeKind({ population: people }) !== 'city') return 'Union stations are for cities.';
  if (kind === 'yard' && people < 8_000) return 'Too small a place for yards and shops.';
  if (kind === 'elevator' && !(city.port === 'lake' || city.port === 'river' || (city.ships?.grain ?? 0) > 0 || (city.draws?.grain ?? 0) > 0)) return 'No grain trade here to speak of.';
  if (kind === 'docks' && !city.port) return 'Not on navigable water.';
  if (kind === 'mills') return 'Railroads do not build mills and factories.';
  return null;
}

/** A city's weight among those the road serves: its share of their people, big cities capped. */
export function cityWeight(network: Network, rr: Railroad, cityId: string): number {
  const size = (id: string) => Math.min(network.cities.get(id)?.population ?? 0, 250_000);
  const served = citiesServed(rr);
  const total = served.reduce((s, id) => s + size(id), 0);
  return total > 0 ? size(cityId) / total : 0;
}

/** Facilities a road has, finished. */
export function facilitiesOf(state: RailGameState, railroad: string): Facility[] {
  return (state.facilities ?? []).filter((f) => f.railroad === railroad);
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
    if (c && WORKS[f.kind]) s += workUpkeep(state, f.kind, populationNow(state, c));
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
  const cost = Math.max(info.floor, worksGain(state, railroad, city, kind) * info.payback) * state.costLevel * (state.companies[railroad]?.controller === PLAYER ? difficultyOf(state).build : 1);
  return Math.round(cost / 1000) * 1000;
}

export function workProblem(state: RailGameState, railroad: string, city: string, kind: WorkKind): string | null {
  const { network } = worldOf(state);
  const rr = network.railroads.get(railroad);
  const c = network.cities.get(city);
  if (!rr || !c || !WORKS[kind]) return 'No such place.';
  if (!citiesServed(rr).includes(city)) return 'The road does not reach that city.';
  const site = siteProblem(c, kind, populationNow(state, c));
  if (site) return site;
  const all = [...facilitiesOf(state, railroad), ...(state.works ?? []).filter((w) => w.railroad === railroad)];
  if (all.some((f) => f.city === city && f.kind === kind)) return (state.works ?? []).some((w) => w.railroad === railroad && w.city === city && w.kind === kind) ? 'Already under way.' : 'Already built.';
  const max = WORKS[kind].max;
  if (max && all.filter((f) => f.kind === kind).length >= max) return `A road needs no more than ${max} of these.`;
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
    const cash = paper ? cashDue(terms, spend, state, w.railroad) : spend;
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
      if (paper) payContract(state, w.railroad, terms, spend, true, billing === 'month' ? undefined : w);
      else {
        c.treasury -= spend;
        if (w.markup) takeMarginOn(state, w.railroad, w.markup, spend);
      }
      c.invested += spend;
    }
    if (w.spent >= w.cost && opensNow(billing)) {
      (state.facilities ??= []).push({ railroad: w.railroad, city: w.city, kind: w.kind });
      news.push({ kind: 'building', text: `The ${rr.short} opens its ${label} at ${where}.` });
    } else keep.push(w);
  }
  state.works = keep;
}

/** How often a rival management with money to spare orders a work, a month. */
const RIVAL_WORK_CHANCE = 0.03;

/** Rival managements put up stations, yards and elevators of their own. Mutates the state. */
export function rivalWorks(state: RailGameState, rng: Rng, news: RailNews[]): void {
  const { network } = worldOf(state);
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller === 'player' || c.receivership > 0) continue;
    if ((state.works ?? []).some((w) => w.railroad === id)) continue;
    if (rng.next() > RIVAL_WORK_CHANCE) continue;
    const rr = network.railroads.get(id);
    if (!rr) continue;
    const cities = citiesServed(rr);
    const city = cities[Math.floor(rng.next() * cities.length)];
    const kind = WORK_KINDS[Math.floor(rng.next() * WORK_KINDS.length)]!;
    if (!city || workProblem(state, id, city, kind)) continue;
    if (c.treasury < workCost(state, id, city, kind) * 2) continue;
    orderWork(state, id, city, kind, news);
    state.works!.at(-1)!.owner = c.controller;
  }
}
