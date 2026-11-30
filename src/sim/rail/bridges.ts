import { contractorById, CONTRACTOR_CREDIT, riversToBridge, termsFactor, type ContractTerms, type PayMix } from './building';
import { PLAYER } from './control';
import { isMania, onEra } from './era';
import { cashMonths, executive, hash, postFor } from './executives';
import { cur } from './money';
import { routeMiles, type Network } from './network';
import { canManage, cashDue, payContract, receivershipLimit, worldOf, type RailGameState, type RailNews } from './railGame';
import { BRIDGE_RULES, bridgeFactor, bridgeOpens, bridgeTimeFactor, isMajorRiver, nearRiver, RIVERS, type River } from './rivers';
import type { City, Railroad, Segment } from './types';

// Crossing the great rivers. Where a line meets the Ohio or the Mississippi the
// road chooses how to get over: a car ferry, a wooden trestle, stone arches,
// or, once the mills can roll them, iron and then steel spans. A road may
// bridge a river before anyone historically did, but the price and the time
// grow the further it runs ahead of the art. Floods, ice, fire and steamboats
// take bridges away, the cheap ones far more often, and the chief engineer
// then writes for the money to put them back.

export type BridgeType = 'ferry' | 'wood' | 'stone' | 'iron' | 'steel';
export const BRIDGE_KINDS: BridgeType[] = ['ferry', 'wood', 'stone', 'iron', 'steel'];

export interface BridgeTypeInfo {
  label: string;
  blurb: string;
  /** Price against the usual bridge over the river, an iron truss on stone piers. */
  cost: number;
  /** Months to build over a river of the usual size, in the year of its first bridge. */
  months: number;
  /** First year the art allows it. */
  from: number;
  /** Chance in a year that a flood or the ice takes it, before the season and the road's upkeep. */
  washout: number;
  /** Chance in a year that a steamboat runs into it, on a river they work. */
  ram: number;
  /** Chance in a year that sparks from an engine set it alight. */
  fire: number;
  /** In a word, how long it stands. */
  durability: string;
}

export const BRIDGE_TYPES: Record<BridgeType, BridgeTypeInfo> = {
  ferry: {
    label: 'Car ferry', durability: 'cannot wash out',
    blurb: 'Inclines on both banks and a steam transfer boat that carries the cars over a few at a time. Cheap and quick to set up, but every train waits on the boat, and through shippers go round by a bridged road if they can.',
    cost: 0.08, months: 3, from: 0, washout: 0, ram: 0, fire: 0,
  },
  wood: {
    label: 'Wooden trestle', durability: 'washes out in a bad flood',
    blurb: 'Howe trusses of timber on timber trestles, low over the water. Quick and cheap, but a spring flood or an ice gorge carries it off, a steamboat can knock it down, and engine sparks set it alight.',
    cost: 0.45, months: 6, from: 0, washout: 0.08, ram: 0.03, fire: 0.015,
  },
  stone: {
    label: 'Stone arches', durability: 'stands a century',
    blurb: 'Masonry piers and arches, built to outlast the company. Floods and ice go round it. Slow to raise and very dear.',
    cost: 1.7, months: 20, from: 0, washout: 0.004, ram: 0.004, fire: 0,
  },
  iron: {
    label: 'Iron truss on stone piers', durability: 'sound, if kept up',
    blurb: 'Wrought iron trusses on masonry piers, with a draw span or high spans for the boats. Stronger and cheaper than stone, though a boat or an ice gorge can still damage a pier.',
    cost: 1, months: 11, from: 1850, washout: 0.012, ram: 0.012, fire: 0,
  },
  steel: {
    label: 'Steel spans', durability: 'the strongest made',
    blurb: 'Bessemer steel spans on piers sunk by caisson to bedrock, as Captain Eads built at St. Louis. Dear at first, cheaper every year.',
    cost: 1.25, months: 14, from: 1874, washout: 0.005, ram: 0.006, fire: 0,
  },
};

// What the forties in Britain called them, and when they could build them.
const AMERICAN_BRIDGES = Object.fromEntries(BRIDGE_KINDS.map((k) => [k, { label: BRIDGE_TYPES[k].label, blurb: BRIDGE_TYPES[k].blurb, from: BRIDGE_TYPES[k].from }])) as Record<BridgeType, Pick<BridgeTypeInfo, 'label' | 'blurb' | 'from'>>;
const BRITISH_BRIDGES: Partial<Record<BridgeType, Partial<BridgeTypeInfo>>> = {
  ferry: { label: 'Train ferry', blurb: 'Slipways on both shores and a steamer that floats the wagons over, as on the Tay and the Forth before the bridges. Cheap, but every train waits on the tide and the boat.' },
  wood: { label: 'Timber viaduct', blurb: 'Timber spans on timber piles, as Mr. Brunel built in Cornwall. Quick and cheap, but a winter gale or a flood can take it, and sparks set it alight.' },
  stone: { label: 'Masonry viaduct', blurb: 'Stone or brick arches on deep piers, built to stand as long as the Roman aqueducts.' },
  iron: { label: 'Iron girder bridge', from: 1846, blurb: 'Wrought iron girders or tubes on masonry piers, as Mr. Stephenson built over the Menai and the Tyne.' },
  steel: { label: 'Steel cantilever', from: 1880, blurb: 'Steel cantilevers on caissons, as Sir John Fowler and Benjamin Baker built over the Forth.' },
};
onEra((id) => {
  for (const k of BRIDGE_KINDS) Object.assign(BRIDGE_TYPES[k], AMERICAN_BRIDGES[k], isMania(id) ? BRITISH_BRIDGES[k] ?? {} : {});
});

/** Whether the art allows this kind of crossing yet. */
export function bridgeTypeOpen(type: BridgeType, year: number): boolean {
  const t = BRIDGE_TYPES[type];
  return !!t && year >= t.from;
}

/** The crossings a road can choose this year. */
export function bridgeTypesOpen(year: number): BridgeType[] {
  return BRIDGE_KINDS.filter((k) => bridgeTypeOpen(k, year));
}

/** The crossing an engineer builds when no one says otherwise: iron once it can be had, timber before. */
export function defaultBridgeType(year: number): BridgeType {
  return bridgeTypeOpen('steel', year) && steelBridgeFactor(year) <= 1.05 ? 'steel' : bridgeTypeOpen('iron', year) ? 'iron' : 'wood';
}

/** Steel spans against iron: dear when Eads used them, about the same a dozen years on. */
function steelBridgeFactor(year: number): number {
  const t = Math.min(1, Math.max(0, (year - BRIDGE_TYPES.steel.from) / 12));
  return BRIDGE_TYPES.steel.cost - (BRIDGE_TYPES.steel.cost - 1) * t;
}

const riverNamed = (name: string): River | undefined => RIVERS.find((r) => r.name === name);

/** What a crossing of this kind costs over the river in this year, before the contractor's terms. A ferry is old art and pays no premium. */
export function crossingCost(river: string, type: BridgeType, year: number): number {
  const base = riverNamed(river)?.bridge ?? 0;
  if (type === 'ferry') return Math.round((base * BRIDGE_TYPES.ferry.cost) / 1000) * 1000;
  const k = type === 'steel' ? steelBridgeFactor(year) : BRIDGE_TYPES[type].cost;
  return Math.round((base * k * bridgeFactor(river, year)) / 1000) * 1000;
}

/** Months to build it: longer over a wide river, and longer ahead of the art. */
export function crossingMonths(river: string, type: BridgeType, year: number, contractor?: string): number {
  const base = riverNamed(river)?.bridge ?? 0;
  const t = BRIDGE_TYPES[type];
  if (type === 'ferry') return t.months;
  const size = Math.min(2.5, 0.7 + (0.3 * base) / 1_000_000);
  const pace = contractor ? Math.max(0.8, Math.min(1.25, contractorById(contractor).pace)) : 1;
  return Math.max(2, Math.round((t.months * size * bridgeTimeFactor(river, year)) / pace));
}

/** Chance in a year that the crossing is lost, all causes, on a road kept in the usual order. */
export function yearlyRisk(river: string, type: BridgeType): number {
  const t = BRIDGE_TYPES[type];
  return t.washout + t.fire + (BRIDGE_RULES[river]?.navigable ? t.ram : 0);
}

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

export type DisasterCause = 'flood' | 'ice' | 'steamboat' | 'fire';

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
  if (!seg.opened && bridgeOpens(river, year) !== null) return 'ferry';
  return defaultBridgeType(Math.floor(year));
}

/** The record for one crossing, or what it would be with none kept. */
export function crossingAt(state: RailGameState, railroad: string, seg: Segment, river: string): Crossing {
  const kept = state.crossings?.find((x) => x.river === river && samePair(x, seg.from, seg.to) && heir(state, x.railroad) === railroad);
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
    const rivers = seg.opened ? majorCrossings(a, b) : oldCrossings(a, b);
    for (const river of rivers) out.push({ ...crossingAt(state, railroad, seg, river), miles: seg.miles, origin: seg.opened ? null : crossingOfOld(state, seg, river) });
  }
  return out;
}

/** Keep a record of a crossing, replacing any it had. Mutates the state. */
export function setCrossing(state: RailGameState, x: Crossing): void {
  const rest = (state.crossings ?? []).filter((k) => !(k.river === x.river && samePair(k, x.from, x.to) && heir(state, k.railroad) === x.railroad));
  state.crossings = [...rest, x];
}

/** Record the crossings of a line just opened, as its contract chose them. Mutates the state. */
export function recordCrossings(state: RailGameState, railroad: string, from: string, to: string, chosen: Record<string, BridgeType> | undefined): void {
  const { network } = worldOf(state);
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b) return;
  for (const river of majorCrossings(a, b)) {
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
function crossingWeight(miles: number, all: number): number {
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

const money = (n: number) => `${cur()}${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}`;
const lower = (t: BridgeType) => BRIDGE_TYPES[t].label.toLowerCase();

/** Let the contract for a crossing. Mutates the state; the caller checks crossingProblem first. */
export function orderCrossing(state: RailGameState, railroad: string, from: string, to: string, river: string, type: BridgeType, terms: ContractTerms, news: RailNews[], opts: { repair?: boolean; owner?: string } = {}): void {
  const { network } = worldOf(state);
  const seg = network.railroads.get(railroad)!.segments.find((s) => samePair(s, from, to))!;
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
      ? `The ${rr.short} lets contracts to repair its ${river} crossing between ${where}: ${money(q.cost)}, ${q.months} months.`
      : `The ${rr.short} lets contracts for ${type === 'ferry' ? 'a car ferry' : lower(type)} over the ${river} between ${where}: ${money(q.cost)}, ${q.months} months.${bridgeOpens(river, state.year) !== null && type !== 'ferry' ? ' No one has yet bridged the river, and the engineers will be learning as they go.' : ''}`,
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

function workOnCrossings(state: RailGameState, news: RailNews[]): void {
  if (!state.bridgeWorks?.length) return;
  const { network } = worldOf(state);
  const keep: BridgeWork[] = [];
  for (const w of state.bridgeWorks) {
    const c = state.companies[w.railroad];
    const rr = network.railroads.get(w.railroad);
    const seg = rr?.segments.find((s) => samePair(s, w.from, w.to));
    if (!c || !rr || !seg) continue;
    const where = `${network.cities.get(w.from)?.name ?? w.from} and ${network.cities.get(w.to)?.name ?? w.to}`;
    if (c.controller !== (w.owner ?? PLAYER) || c.receivership > 0) {
      if ((w.owner ?? PLAYER) === PLAYER) news.push({ kind: 'building', railroad: w.railroad, text: `Work stops on the ${rr.short}'s ${w.river} crossing between ${where}. The new management has no use for it.` });
      continue;
    }
    const terms = bridgeTerms(w);
    const spend = Math.min(w.cost - w.spent, Math.ceil(w.cost / w.months));
    const cash = w.owner ? spend : cashDue(terms, spend, state, w.railroad);
    if (cash > 0 && cash - c.treasury > receivershipLimit(c) * CONTRACTOR_CREDIT) {
      if (!w.stalled && !w.owner) news.push({ kind: 'building', railroad: w.railroad, text: `Work stops on the ${rr.short}'s ${w.river} crossing between ${where}. The contractors want paying.` });
      w.stalled = true;
      keep.push(w);
      continue;
    }
    w.stalled = false;
    w.spent += spend;
    if (w.owner) c.treasury -= spend;
    else payContract(state, w.railroad, terms, spend);
    c.invested += spend;
    if (w.spent < w.cost) {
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
      const flood = (t.washout * season) / 12;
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
      const train = hash(`${state.seed}|train|${now}|${id}`) < 0.2 ? ' A freight train goes into the river with it; the crew jump clear.' : '';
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
    if ((state.bridgeWorks ?? []).some((w) => w.railroad === id && w.river === x.river && samePair(w, x.from, x.to))) continue;
    const type = x.out.damage < 1 ? x.type : x.type === 'wood' && bridgeTypeOpen('iron', state.year) ? 'iron' : x.type;
    const q = crossingQuote(state, x.river, type, x.out.damage < 1 ? x.out.damage : 1);
    if (c.treasury < q.cost * 0.5) continue;
    orderCrossing(state, id, x.from, x.to, x.river, type, { contractor: 'local' }, [], { repair: x.out.damage < 1 && type === x.type, owner: c.controller });
  }
}

/** Put the engineers' request in, unless one waits already. */
function askFor(state: RailGameState, railroad: string, x: { from: string; to: string; river: string }, reason: BridgeAsk['reason']): void {
  if (bridgeAskFor(state, railroad, x.from, x.to, x.river)) return;
  const { by, many } = engineersOf(state, railroad);
  (state.bridgeAsks ??= []).push({ railroad, from: x.from, to: x.to, river: x.river, reason, by, ...(many ? { many: true } : {}) });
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

/** The crossings a new line will make, with what each would cost and take as the contract stands. */
export interface CrossingSurvey {
  river: string;
  type: BridgeType;
  cost: number;
  months: number;
  /** The year of the river's first bridge, when this one would come before it. */
  early?: number;
}

/** The kind of crossing a contract asks for over a river, or the engineer's default. */
export function chosenType(chosen: Record<string, BridgeType> | undefined, river: string, year: number): BridgeType {
  const pick = chosen?.[river];
  return pick && bridgeTypeOpen(pick, year) ? pick : defaultBridgeType(year);
}

/** The road a crossing is on, for the screens. */
export function crossingRoad(network: Network, x: { railroad: string }): Railroad | undefined {
  return network.railroads.get(x.railroad);
}
