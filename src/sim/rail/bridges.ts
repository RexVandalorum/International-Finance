import { CONTRACTOR_CREDIT, riversToBridge, termsFactor, type ContractTerms, type PayMix } from './building';
import { BRIDGE_TYPES, bridgeTypeOpen, crossingCost, crossingMonths, defaultBridgeType, riverNamed, type BridgeType } from './bridgeTypes';
import { PLAYER } from './control';
import { cashMonths, executive, hash, postFor } from './executives';
import { isInterest } from './era';
import { coin } from './money';
import { routeMiles, type Network } from './network';
import { billDue, billingOf, opensNow, type Billing } from './constructionAccrual';
import { canManage, cashDue, payContract, receivershipLimit, takeUpWork, worldOf, type RailGameState, type RailNews } from './railGame';
import { floodsNow } from './marketShocks';
import { BRIDGE_RULES, bridgeOpens, isMajorRiver, nearRiver } from './rivers';
import type { City, Railroad, Segment } from './types';

// Crossing the great rivers. Where a line meets the Ohio or the Mississippi the
// road chooses how to get over: a car ferry, a wooden trestle, stone arches,
// or, once the mills can roll them, iron and then steel spans. A road may
// bridge a river before anyone historically did, but the price and the time
// grow the further it runs ahead of the art. Floods, ice, fire and steamboats
// take bridges away, the cheap ones far more often, and the chief engineer
// then writes for the money to put them back.

export * from './bridgeTypes';

/** The great rivers a line between two cities must cross. */
export function majorCrossings(a: City, b: City): string[] {
  return riversToBridge(a, b).map((r) => r.name).filter(isMajorRiver);
}

/**
 * The great rivers a line the road began with crosses. The map's rivers are drawn coarsely, so a line from a town on the
 * bank can seem to clip the river where the real one never crossed it: such a line counts only a river it meets at a
 * city on the far bank.
 */
function oldCrossings(a: City, b: City): string[] {
  return majorCrossings(a, b).filter((name) => {
    if ((a.farBank === name || b.farBank === name) && a.state !== b.state) return true;
    const r = riverNamed(name);
    return !!r && !nearRiver([a.lon, a.lat], r) && !nearRiver([b.lon, b.lat], r);
  });
}

/**
 * Lines that go over a great river on the map and never needed a bridge: the Hull and Barnsley kept north of the Humber,
 * and the Great Western went under the Severn.
 */
const NO_BRIDGE = new Set(['barnsley~hull:Humber', 'bristol~newport-wales:Severn Estuary']);
const bridged = (a: City, b: City, rivers: string[]) => rivers.filter((r) => !NO_BRIDGE.has(`${pairOf(a.id, b.id)}:${r}`));

/** A crossing of a great river, as the road has it. */
export interface Crossing {
  railroad: string;
  from: string;
  to: string;
  river: string;
  type: BridgeType;
  /** When it was put in, as a year; with the line when missing. */
  built?: number;
  /** Out of use: how much of it must be rebuilt (1 is all of it), what took it, and the month it went. */
  out?: { damage: number; cause: DisasterCause; turn: number };
}

export type DisasterCause = 'flood' | 'ice' | 'steamboat' | 'fire' | 'gale';

/** A bridge or ferry being put in, rebuilt or repaired. */
export interface BridgeWork {
  id: string;
  railroad: string;
  from: string;
  to: string;
  river: string;
  type: BridgeType;
  cost: number;
  spent: number;
  months: number;
  /** Putting back what is there, not building anew. */
  repair?: boolean;
  contractor?: string;
  markup?: string;
  mix?: PayMix;
  /** Who ordered it, when not you. */
  owner?: string;
  /** What a day's bill leaves over for the next, in dollars and in new stock. */
  workCarry?: number;
  stockCarry?: number;
  stalled?: boolean;
}

/** The chief engineer wants a crossing rebuilt, repaired or bridged, and the money is yours to give. */
export interface BridgeAsk {
  railroad: string;
  from: string;
  to: string;
  river: string;
  /** A bridge lost, or a ferry he would replace. */
  reason: 'washout' | 'ferry';
  /** Who asks: an officer's name, or the road's engineers. */
  by: string;
  many?: boolean;
  /** The month they asked in, as year × 12 + month, so the request reaches your desk on the day of its news. */
  made?: number;
}

const turnOf = (s: { year: number; month: number }) => s.year * 12 + s.month;
const pairOf = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);
const samePair = (x: { from: string; to: string }, from: string, to: string) => pairOf(x.from, x.to) === pairOf(from, to);

/** The road a company's track went to, following mergers. */
function heir(state: RailGameState, railroad: string): string {
  let id = railroad;
  for (let i = 0; i < 10 && state.merged?.[id]; i++) id = state.merged[id]!;
  return id;
}

/** What a crossing on an old line was before anyone recorded it: a ferry if the river was not yet bridged, else the bridge of its day. */
function crossingOfOld(state: RailGameState, seg: Segment, river: string): BridgeType {
  const { scenario } = worldOf(state);
  const year = seg.opened ?? scenario.startYear;
  // A line of Britain's calendar opened with a boat where nobody had bridged the water.
  if ((!seg.opened || isInterest(scenario.id)) && bridgeOpens(river, Math.floor(year)) !== null) return 'ferry';
  return defaultBridgeType(Math.floor(year));
}

/** The record for one crossing, or what it would be with none kept. */
export function crossingAt(state: RailGameState, railroad: string, seg: Segment, river: string): Crossing {
  const mine = (from: string, to: string) => state.crossings?.find((x) => x.river === river && samePair(x, from, to) && heir(state, x.railroad) === railroad);
  // A bridge recorded on an old stretch before it was broken at a station is the piece's that crosses the river.
  const kept = mine(seg.from, seg.to) ?? (seg.whole ?? []).reduceRight<Crossing | undefined>((found, [a, b]) => found ?? mine(a, b), undefined);
  return kept ?? { railroad, from: seg.from, to: seg.to, river, type: crossingOfOld(state, seg, river) };
}

/** A crossing as the screens and the month see it: the record, the miles of its line, and what the road began with there. */
export type RoadCrossing = Crossing & { miles: number; origin: BridgeType | null };

/** Every great-river crossing on a road, with what each is now. */
export function crossingsOf(state: RailGameState, railroad: string, network?: Network): RoadCrossing[] {
  const net = network ?? worldOf(state).network;
  const rr = net.railroads.get(railroad);
  if (!rr) return [];
  const out: RoadCrossing[] = [];
  for (const seg of rr.segments) {
    const a = net.cities.get(seg.from);
    const b = net.cities.get(seg.to);
    if (!a || !b) continue;
    const rivers = bridged(a, b, seg.opened ? majorCrossings(a, b) : oldCrossings(a, b));
    for (const river of rivers) out.push({ ...crossingAt(state, railroad, seg, river), miles: seg.miles, origin: seg.opened ? null : crossingOfOld(state, seg, river) });
  }
  return out;
}

/**
 * Whether the road comes into a city only over the water: every line it has there crosses a great river by car
 * ferry, or by a bridge that is down. Its trains stop on the other bank, so it keeps no yards in the town.
 */
export function ferriedTo(state: RailGameState, railroad: string, city: string, network?: Network): boolean {
  const net = network ?? worldOf(state).network;
  const rr = net.railroads.get(railroad);
  const segs = rr?.segments.filter((s) => s.from === city || s.to === city) ?? [];
  if (!segs.length) return false;
  return segs.every((seg) => {
    const a = net.cities.get(seg.from);
    const b = net.cities.get(seg.to);
    if (!a || !b) return false;
    const rivers = bridged(a, b, seg.opened ? majorCrossings(a, b) : oldCrossings(a, b));
    const here = seg.from === city ? a : b;
    const there = seg.from === city ? b : a;
    // The town across the water is the one nearer the river: the line's other end is on the road's own side.
    return rivers.some((river) => {
      const r = riverNamed(river);
      if (r && toRiver(here, r) > toRiver(there, r)) return false;
      const x = crossingAt(state, railroad, seg, river);
      return x.type === 'ferry' || !!x.out;
    });
  });
}

/** How far a town lies from a river's drawn course, in degrees. */
function toRiver(c: City, r: { points: [number, number][] }): number {
  let best = Infinity;
  for (let i = 1; i < r.points.length; i++) {
    const [x1, y1] = r.points[i - 1]!, [x2, y2] = r.points[i]!;
    const dx = x2 - x1, dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((c.lon - x1) * dx + (c.lat - y1) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(c.lon - (x1 + t * dx), c.lat - (y1 + t * dy)));
  }
  return best;
}

/** Keep a record of a crossing, replacing any it had. Mutates the state. */
export function setCrossing(state: RailGameState, x: Crossing): void {
  const rest = (state.crossings ?? []).filter((k) => !(k.river === x.river && samePair(k, x.from, x.to) && heir(state, k.railroad) === x.railroad));
  state.crossings = [...rest, x];
}

/** Record the crossings of a line just opened, as its contract chose them. Mutates the state. */
export function recordCrossings(state: RailGameState, railroad: string, from: string, to: string, chosen: Record<string, BridgeType> | undefined, junction?: [number, number]): void {
  const { network } = worldOf(state);
  const station = network.cities.get(from);
  // A spur crosses only what lies between its junction and its town.
  const a = station && junction ? { ...station, lon: junction[0], lat: junction[1], farBank: undefined } : station;
  const b = network.cities.get(to);
  if (!a || !b) return;
  for (const river of bridged(a, b, majorCrossings(a, b))) {
    const pick = chosen?.[river];
    const type = pick && bridgeTypeOpen(pick, state.year) ? pick : defaultBridgeType(state.year);
    setCrossing(state, { railroad, from, to, river, type, built: state.year });
  }
}

// What a ferry and a lost bridge do to a road's business. The trains that use
// the crossing lose time to the boat; with the bridge gone, freight goes over
// in hired boats, and much of it to other roads.
/** Business lost to a ferry, for a crossing that carries the whole road. */
export const FERRY_DRAG = 0.06;
/** Business lost with a bridge down, for a crossing that carries the whole road. */
export const OUT_DRAG = 0.3;

/** A crossing's weight on its road: through traffic uses it however short the stretch. */
export function crossingWeight(miles: number, all: number): number {
  return Math.min(1, 0.4 + (all > 0 ? miles / all : 1));
}

/** The road's business against the usual, from its ferries and lost bridges. */
export function crossingService(state: RailGameState, railroad: string, network?: Network): number {
  if (!state.crossings?.length) return 1;
  const net = network ?? worldOf(state).network;
  const rr = net.railroads.get(railroad);
  if (!rr) return 1;
  const all = routeMiles(rr);
  let f = 1;
  for (const x of crossingsOf(state, railroad, net)) {
    const w = crossingWeight(x.miles, all);
    if (x.out) f *= 1 - OUT_DRAG * w;
    // A ferry the road began with is in the business it began with; bridging it wins the through trade it lost.
    else if (x.origin === 'ferry') f *= x.type === 'ferry' ? 1 : 1 + FERRY_DRAG * w;
    else if (x.type === 'ferry') f *= 1 - FERRY_DRAG * w;
  }
  return Math.max(0.4, f);
}

/** The part of that put down to lost bridges alone. */
export function lostBridges(state: RailGameState, railroad: string, network: Network): number {
  const lost = state.crossings?.length ? crossingsOf(state, railroad, network).filter((x) => x.out) : [];
  const all = lost.length ? routeMiles(network.railroads.get(railroad)!) : 0;
  return lost.reduce((f, x) => f * (1 - OUT_DRAG * crossingWeight(x.miles, all)), 1);
}

/** Why a crossing can't be put in with this kind of bridge, or null. */
export function crossingProblem(state: RailGameState, railroad: string, from: string, to: string, river: string, type: BridgeType, repair = false): string | null {
  if (!canManage(state, railroad)) return 'You do not run this road.';
  if (!(type in BRIDGE_TYPES)) return 'No such kind of crossing.';
  const { network } = worldOf(state);
  const seg = network.railroads.get(railroad)?.segments.find((s) => samePair(s, from, to));
  if (!seg) return 'The road has no such line.';
  const a = network.cities.get(seg.from)!;
  const b = network.cities.get(seg.to)!;
  if (!majorCrossings(a, b).includes(river)) return 'The line does not cross that river.';
  if ((state.bridgeWorks ?? []).some((w) => w.river === river && samePair(w, from, to) && w.railroad === railroad)) return 'Work is already under way there.';
  const now = crossingAt(state, railroad, seg, river);
  if (repair) {
    if (!now.out || now.out.damage >= 1) return 'There is nothing left to repair.';
    if (type !== now.type) return 'A repair puts back what was there.';
    return null;
  }
  if (!bridgeTypeOpen(type, state.year)) return `No one can build ${BRIDGE_TYPES[type].label.toLowerCase()} until about ${BRIDGE_TYPES[type].from}.`;
  if (!now.out && now.type === type) return 'That is what the road has there now.';
  return null;
}

/** What the work would cost and take, before any premium of the contractor's: a repair is a share of the whole. */
export function crossingQuote(state: RailGameState, river: string, type: BridgeType, damage = 1, terms?: ContractTerms): { cost: number; months: number } {
  const plain = crossingCost(river, type, state.year) * state.costLevel;
  const months = crossingMonths(river, type, state.year, terms?.contractor);
  return {
    cost: Math.round((plain * damage * termsFactor(terms)) / 1000) * 1000,
    months: Math.max(1, Math.round(months * (damage < 1 ? Math.max(0.3, damage) : 1))),
  };
}

/** The terms a crossing is built on, reading what was saved. */
export function bridgeTerms(w: BridgeWork): ContractTerms {
  return { contractor: w.contractor ?? (w.markup ? 'shell' : 'local'), ...(w.markup ? { markup: w.markup } : {}), ...(w.mix ? { mix: w.mix } : {}) };
}

const money = (n: number) => `${coin(Math.round(n / 1000) * 1000)}`;
const lower = (t: BridgeType) => BRIDGE_TYPES[t].label.toLowerCase();

/** The road's stretch of track between two towns, or the stretch it has become since it was broken at a station. */
function stretchOf(state: RailGameState, railroad: string, from: string, to: string): Segment | undefined {
  const segs = worldOf(state).network.railroads.get(railroad)?.segments ?? [];
  return segs.find((s) => samePair(s, from, to)) ?? segs.find((s) => (s.whole ?? []).some(([a, b]) => samePair({ from: a, to: b }, from, to)));
}

/** Let the contract for a crossing. Mutates the state; the caller checks crossingProblem first. */
export function orderCrossing(state: RailGameState, railroad: string, from: string, to: string, river: string, type: BridgeType, terms: ContractTerms, news: RailNews[], opts: { repair?: boolean; owner?: string } = {}): void {
  const { network } = worldOf(state);
  const seg = stretchOf(state, railroad, from, to);
  // The line it was on is gone, sold off or pulled up: there is nothing left to put a bridge on.
  if (!seg) return;
  const now = crossingAt(state, railroad, seg, river);
  const damage = opts.repair && now.out ? now.out.damage : 1;
  const q = crossingQuote(state, river, type, damage, terms);
  (state.bridgeWorks ??= []).push({
    id: `b${state.nextId++}`, railroad, from: seg.from, to: seg.to, river, type, cost: q.cost, spent: 0, months: q.months,
    ...(opts.repair ? { repair: true } : {}),
    ...(terms.contractor === 'shell' ? { markup: terms.markup } : terms.contractor !== 'local' ? { contractor: terms.contractor } : {}),
    ...(terms.mix ? { mix: terms.mix } : {}),
    ...(opts.owner && opts.owner !== PLAYER ? { owner: opts.owner } : {}),
  });
  state.bridgeAsks = (state.bridgeAsks ?? []).filter((a) => !(a.railroad === railroad && a.river === river && samePair(a, from, to)));
  const rr = network.railroads.get(railroad)!;
  const where = `${network.cities.get(seg.from)!.name} and ${network.cities.get(seg.to)!.name}`;
  news.push({
    kind: 'building', railroad,
    text: opts.repair
      ? `The ${rr.short} lets contracts to repair its ${river} crossing between ${where}, for ${money(q.cost)} over ${q.months} months.`
      : `The ${rr.short} lets contracts for ${type === 'ferry' ? 'a car ferry' : lower(type)} over the ${river} between ${where}, for ${money(q.cost)} over ${q.months} months.${bridgeOpens(river, state.year) !== null && type !== 'ferry' ? ' No one has yet bridged the river, and the engineers will be learning as they go.' : ''}`,
  });
}

/** Put the engineers' request off. Mutates the state. */
export function deferCrossing(state: RailGameState, railroad: string, from: string, to: string, river: string): void {
  state.bridgeAsks = (state.bridgeAsks ?? []).filter((a) => !(a.railroad === railroad && a.river === river && samePair(a, from, to)));
  (state.worksDeferred ??= {})[`${railroad}:${pairOf(from, to)}:${river}`] = turnOf(state);
}

/** The engineers' request for a crossing, if there is one. */
export function bridgeAskFor(state: RailGameState, railroad: string, from: string, to: string, river: string): BridgeAsk | undefined {
  return (state.bridgeAsks ?? []).find((a) => a.railroad === railroad && a.river === river && samePair(a, from, to));
}

/** Months a request put off waits before it is made again: a lost bridge sooner than a ferry. */
const DEFER_LOST = 6;
const DEFER_FERRY = 24;

/** How much more likely a loss is in each month: the spring freshets, the ice in winter, little in the dry months. */
const SEASON = [1.2, 1.2, 2.4, 2.4, 2, 1.4, 0.4, 0.3, 0.3, 0.4, 0.5, 0.9];
/** How much likelier still when that river is in flood. */
const HIGH_WATER = 4;
/** The months the boats run. */
const NAVIGATION = [0, 0, 0.6, 1.4, 1.5, 1.5, 1.4, 1.4, 1.4, 1.4, 1.2, 0.4];

/** Whose engineers write: the chief engineer by name, or the road's engineers together. */
function engineersOf(state: RailGameState, railroad: string): { by: string; many: boolean } {
  const c = state.companies[railroad]!;
  const e = executive(c, postFor('works'));
  const rr = worldOf(state).network.railroads.get(railroad);
  return e && !e.self ? { by: `${e.name}, chief engineer of the ${rr?.short ?? railroad}`, many: false } : { by: `The engineers of the ${rr?.short ?? railroad}`, many: true };
}

const CAUSE_WORDS: Record<DisasterCause, (river: string, type: BridgeType, where: string, rr: string) => string> = {
  flood: (river, type, where, rr) => type === 'wood'
    ? `The ${river} rises in flood and carries away the ${rr}'s wooden bridge between ${where}, trestles and all.`
    : `The ${river} in flood undermines a pier of the ${rr}'s bridge between ${where}, and a span drops into the river.`,
  ice: (river, type, where, rr) => `The ice goes out of the ${river} in a gorge that piles against the ${rr}'s bridge between ${where} and ${type === 'wood' ? 'sweeps it away' : 'shears off a span'}.`,
  steamboat: (river, type, where, rr) => `A steamboat coming down the ${river} strikes a pier of the ${rr}'s bridge between ${where}${type === 'wood' ? ', takes fire from her stoves, and burns the bridge with her' : ' and knocks a span into the water'}. The river men say the bridge had no business in the channel.`,
  gale: (river, _type, where, rr) => `A gale brings down the ${rr}'s bridge over the ${river} between ${where} in the night.`,
  fire: (river, _type, where, rr) => `Sparks from a passing engine set the ${rr}'s wooden bridge over the ${river} between ${where} alight, and it burns to the waterline.`,
};

/** How much of a bridge a disaster takes: a wooden one goes entirely, a stout one loses a span or a pier. */
function damageOf(type: BridgeType, cause: DisasterCause, roll: number): number {
  if (type === 'wood' || cause === 'fire') return 1;
  if (cause === 'steamboat') return 0.2 + 0.2 * roll;
  return type === 'stone' ? 0.25 + 0.25 * roll : 0.3 + 0.4 * roll;
}

/** A month of floods, fires and steamboats on the great rivers, and of work on the crossings. Mutates the state. */
export function bridgesMonth(state: RailGameState, news: RailNews[]): void {
  workOnCrossings(state, news);
  disasters(state, news);
  engineersAsk(state, news);
}

/** Work on the crossings, billed by the month or by the day. Mutates the state. */
export function workOnCrossings(state: RailGameState, news: RailNews[], billing: Billing = billingOf(state)): void {
  if (!state.bridgeWorks?.length) return;
  const { network } = worldOf(state);
  const keep: BridgeWork[] = [];
  for (const w of state.bridgeWorks) {
    const c = state.companies[w.railroad];
    const rr = network.railroads.get(w.railroad);
    const seg = rr?.segments.find((s) => samePair(s, w.from, w.to));
    if (!c || !rr || !seg) continue;
    const where = `${network.cities.get(w.from)?.name ?? w.from} and ${network.cities.get(w.to)?.name ?? w.to}`;
    // Under a receiver the work stands as it is until the road is reorganised.
    if (c.receivership > 0) {
      keep.push(w);
      continue;
    }
    if (c.controller !== (w.owner ?? PLAYER)) {
      // The new management carries the crossing on: the line is no use without it.
      const mineBefore = (w.owner ?? 'player') === 'player';
      takeUpWork(w, c.controller);
      if (mineBefore || !w.owner) news.push({ kind: 'building', railroad: w.railroad, text: c.controller === PLAYER ? `You take up the ${rr.short}'s ${w.river} crossing between ${where} where the old management left it.` : `The new management of the ${rr.short} carries on with its ${w.river} crossing between ${where}.` });
    }
    const terms = bridgeTerms(w);
    const { spend, carry } = billDue(w, Math.ceil(w.cost / w.months), billing);
    const cash = w.owner ? spend : cashDue(terms, spend, state, w.railroad);
    if (cash > 0 && cash - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
      if (!w.stalled && !w.owner) news.push({ kind: 'building', railroad: w.railroad, text: `Work stops on the ${rr.short}'s ${w.river} crossing between ${where}. The contractors want paying.` });
      w.stalled = true;
      keep.push(w);
      continue;
    }
    if (billing !== 'close') {
      w.stalled = false;
      w.spent += spend;
      w.workCarry = carry;
      if (w.owner) c.treasury -= spend;
      else payContract(state, w.railroad, terms, spend, true, billing === 'month' ? undefined : w);
      c.invested += spend;
    }
    if (w.spent < w.cost || !opensNow(billing)) {
      keep.push(w);
      continue;
    }
    const now = crossingAt(state, w.railroad, seg, w.river);
    setCrossing(state, { railroad: w.railroad, from: seg.from, to: seg.to, river: w.river, type: w.type, built: w.repair ? now.built ?? state.year : state.year });
    const first = bridgeOpens(w.river, state.year) !== null && w.type !== 'ferry';
    news.push({
      kind: 'building', railroad: w.railroad,
      text: w.repair
        ? `The ${rr.short}'s ${w.river} crossing between ${where} is repaired, and the trains run over it again.`
        : w.type === 'ferry'
          ? `The ${rr.short}'s car ferry goes into service over the ${w.river} between ${where}.`
          : `The ${rr.short} opens its ${lower(w.type)} over the ${w.river} between ${where}.${first ? ' It is the first railroad bridge over the river, and the engineers come from all over to see it.' : ''}`,
    });
  }
  state.bridgeWorks = keep;
}

function disasters(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  const now = turnOf(state);
  const season = SEASON[state.month - 1] ?? 1;
  const boats = NAVIGATION[state.month - 1] ?? 1;
  const high = new Set(floodsNow(state).map((r) => r.name));
  for (const [id, c] of Object.entries(state.companies)) {
    const rr = network.railroads.get(id);
    if (!rr?.segments.length) continue;
    for (const x of crossingsOf(state, id, network)) {
      if (x.out || x.type === 'ferry') continue;
      if ((state.bridgeWorks ?? []).some((w) => w.railroad === id && w.river === x.river && samePair(w, x.from, x.to) && w.type !== 'ferry')) continue;
      const t = BRIDGE_TYPES[x.type];
      // A road let run down loses its bridges sooner; one kept up, later.
      const care = Math.max(0.5, 1.6 - c.condition);
      const roll = hash(`${state.seed}|bridge|${now}|${id}|${pairOf(x.from, x.to)}|${x.river}`);
      const flood = (t.washout * season * (high.has(x.river) ? HIGH_WATER : 1)) / 12;
      const ram = BRIDGE_RULES[x.river]?.navigable ? (t.ram * boats) / 12 : 0;
      const fire = t.fire / 12;
      const odds = [['flood', flood], ['steamboat', ram], ['fire', fire]] as const;
      let left = roll;
      let cause: DisasterCause | null = null;
      for (const [k, p] of odds) {
        const q = p * care;
        if (left < q) {
          cause = k;
          break;
        }
        left -= q;
      }
      if (!cause) continue;
      // Ice takes bridges in the winter months, floods in the rest.
      if (cause === 'flood' && state.month <= 2) cause = 'ice';
      const damage = damageOf(x.type, cause, hash(`${state.seed}|damage|${now}|${id}|${x.river}`));
      setCrossing(state, { railroad: id, from: x.from, to: x.to, river: x.river, type: x.type, ...(x.built ? { built: x.built } : {}), out: { damage, cause, turn: now } });
      const where = `${network.cities.get(x.from)?.name ?? x.from} and ${network.cities.get(x.to)?.name ?? x.to}`;
      const mine = c.controller === PLAYER;
      const train = hash(`${state.seed}|train|${now}|${id}`) < 0.2 ? ' A freight train goes into the river with it, and the crew jump clear.' : '';
      news.push({
        kind: 'event', railroad: id, ...(mine ? { pop: 'wreck' as const } : {}),
        text: `${CAUSE_WORDS[cause](x.river, x.type, where, `${mine ? 'your ' : ''}${rr.short}`)}${train} ${mine ? 'Until it is put back, the road ferries what traffic it can across in hired boats.' : 'The road ferries its traffic over in hired boats.'}`,
      });
      if (mine) askFor(state, id, x, 'washout');
    }
  }
  // Rival managements put their bridges back when the till allows, as they were or better.
  for (const x of state.crossings ?? []) {
    if (!x.out) continue;
    const id = heir(state, x.railroad);
    const c = state.companies[id];
    if (!c || c.controller === PLAYER || c.receivership > 0) continue;
    // The Tay is put back when it was put back (greatWorks.ts).
    if (x.out.cause === 'gale') continue;
    if ((state.bridgeWorks ?? []).some((w) => w.railroad === id && w.river === x.river && samePair(w, x.from, x.to))) continue;
    const type = x.out.damage < 1 ? x.type : x.type === 'wood' && bridgeTypeOpen('iron', state.year) ? 'iron' : x.type;
    const q = crossingQuote(state, x.river, type, x.out.damage < 1 ? x.out.damage : 1);
    if (c.treasury < q.cost * 0.5) continue;
    // Only where the stretch still runs between the same two towns, so the works are found again next month.
    if (!worldOf(state).network.railroads.get(id)?.segments.some((s) => samePair(s, x.from, x.to))) continue;
    orderCrossing(state, id, x.from, x.to, x.river, type, { contractor: 'local' }, [], { repair: x.out.damage < 1 && type === x.type, owner: c.controller });
  }
}

/** Put the engineers' request in, unless one waits already. */
function askFor(state: RailGameState, railroad: string, x: { from: string; to: string; river: string }, reason: BridgeAsk['reason']): void {
  if (bridgeAskFor(state, railroad, x.from, x.to, x.river)) return;
  const { by, many } = engineersOf(state, railroad);
  (state.bridgeAsks ??= []).push({ railroad, from: x.from, to: x.to, river: x.river, reason, by, ...(many ? { many: true } : {}), made: turnOf(state) });
}

/** Requests lapse when the road is not yours to run, and lost bridges put off are asked for again. A good engineer asks to bridge a busy ferry. */
function engineersAsk(state: RailGameState, news: RailNews[]): void {
  const { network } = worldOf(state);
  const now = turnOf(state);
  const deferred = state.worksDeferred ?? {};
  state.bridgeAsks = (state.bridgeAsks ?? []).filter((a) => {
    const c = state.companies[a.railroad];
    if (!c || c.controller !== PLAYER || c.receivership > 0) return false;
    const seg = network.railroads.get(a.railroad)?.segments.find((s) => samePair(s, a.from, a.to));
    if (!seg) return false;
    const x = crossingAt(state, a.railroad, seg, a.river);
    return a.reason === 'washout' ? !!x.out : x.type === 'ferry' && !x.out;
  });
  for (const [id, c] of Object.entries(state.companies)) {
    if (c.controller !== PLAYER || c.receivership > 0) continue;
    for (const x of crossingsOf(state, id, network)) {
      if ((state.bridgeWorks ?? []).some((w) => w.railroad === id && w.river === x.river && samePair(w, x.from, x.to))) continue;
      if (bridgeAskFor(state, id, x.from, x.to, x.river)) continue;
      const key = `${id}:${pairOf(x.from, x.to)}:${x.river}`;
      const since = now - (deferred[key] ?? -Infinity);
      if (x.out) {
        // A lost bridge put off is asked for again after a while.
        if (since >= DEFER_LOST) askFor(state, id, x, 'washout');
        continue;
      }
      // Once the river has been bridged somewhere, a capable engineer with a busy ferry asks for a bridge, now and then.
      if (x.type !== 'ferry' || bridgeOpens(x.river, state.year) !== null || since < DEFER_FERRY) continue;
      if (state.month % 6 !== 4 || c.results.length < 6 || cashMonths(c) < 2) continue;
      const e = executive(c, postFor('works'));
      if (!e || e.self || e.skill < 0.5) continue;
      askFor(state, id, x, 'ferry');
      const rr = network.railroads.get(id)!;
      const where = `${network.cities.get(x.from)?.name ?? x.from} and ${network.cities.get(x.to)?.name ?? x.to}`;
      const q = crossingQuote(state, x.river, defaultBridgeType(state.year));
      news.push({ kind: 'advice', tab: 'construction', railroad: id, text: `${e.name}, chief engineer of the ${rr.short}, writes that the ferry over the ${x.river} between ${where} holds up every through train. He asks for a bridge, about ${money(q.cost)} for ${lower(defaultBridgeType(state.year))}.` });
    }
  }
}

/** The road a crossing is on, for the screens. */
export function crossingRoad(network: Network, x: { railroad: string }): Railroad | undefined {
  return network.railroads.get(x.railroad);
}
