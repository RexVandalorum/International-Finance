import { JAPANESE_BRIDGES } from './japaneseWords';
import { contractorById } from './building';
import { onEra, inNation } from './era';
import { BRIDGE_RULES, bridgeFactor, bridgeTimeFactor, RIVERS, type River } from './rivers';

// The kinds of crossing a road can put over a great river, what each costs and
// takes, and how long it stands. Kept apart from the month's work on them so
// that the survey can price a crossing without the whole game behind it.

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
    blurb: 'Masonry piers and arches, built to outlast the company. Floods and ice go round it. Slow to raise and very costly.',
    cost: 1.7, months: 20, from: 0, washout: 0.004, ram: 0.004, fire: 0,
  },
  iron: {
    label: 'Iron truss on stone piers', durability: 'sound, if kept up',
    blurb: 'Wrought iron trusses on masonry piers, with a draw span or high spans for the boats. Stronger and cheaper than stone, though a boat or an ice gorge can still damage a pier.',
    cost: 1, months: 11, from: 1850, washout: 0.012, ram: 0.012, fire: 0,
  },
  steel: {
    label: 'Steel spans', durability: 'the strongest made',
    blurb: 'Bessemer steel spans on piers sunk by caisson to bedrock, as Captain Eads built at St. Louis. Costly at first, cheaper every year.',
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
const GERMAN_BRIDGES: Partial<Record<BridgeType, Partial<BridgeTypeInfo>>> = {
  ferry: { label: 'Train ferry', blurb: 'Inclines on both banks and a steamer that carries the wagons over a few at a time, as at Ruhrort and Homberg on the Rhine. Cheap, but every train waits on the boat, and not at all when the ice is running.' },
  wood: { label: 'Timber bridge', blurb: 'Howe trusses of timber on timber piles, as the engineers brought home from America. Quick and cheap, but the spring ice takes it, and sparks set it alight.' },
  stone: { label: 'Masonry viaduct', blurb: 'Brick or stone arches on deep piers, as at the Göltzsch in Saxony. It will stand for centuries, and the generals like its mine chambers.' },
  iron: { label: 'Iron lattice bridge', from: 1850, blurb: 'Wrought iron lattice on masonry piers with towers at the ends that a garrison can hold, as Lentze built over the Vistula at Dirschau.' },
  steel: { label: 'Steel arches', from: 1880, blurb: 'Steel arches from pier to pier, clear of the boats and the ice.' },
};
onEra((id) => {
  for (const k of BRIDGE_KINDS) Object.assign(BRIDGE_TYPES[k], AMERICAN_BRIDGES[k], inNation(id, {}, BRITISH_BRIDGES, GERMAN_BRIDGES, JAPANESE_BRIDGES)[k] ?? {});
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

/** Steel spans against iron: costly when Eads used them, about the same a dozen years on. */
function steelBridgeFactor(year: number): number {
  const t = Math.min(1, Math.max(0, (year - BRIDGE_TYPES.steel.from) / 12));
  return BRIDGE_TYPES.steel.cost - (BRIDGE_TYPES.steel.cost - 1) * t;
}

export const riverNamed = (name: string): River | undefined => RIVERS.find((r) => r.name === name);

/** What a crossing of this kind costs over the river in this year, before the contractor's terms. A ferry is old art and pays no premium. */
export function crossingCost(river: string, type: BridgeType, year: number): number {
  const base = riverNamed(river)?.bridge ?? 0;
  if (type === 'ferry') return Math.round((base * BRIDGE_TYPES.ferry.cost) / 1000) * 1000;
  const k = type === 'steel' ? steelBridgeFactor(year) : BRIDGE_TYPES[type].cost;
  return Math.round((base * k * bridgeFactor(river, year) * (BRIDGE_RULES[river]?.forts?.cost ?? 1)) / 1000) * 1000;
}

/** Months to build it: longer over a wide river, and longer ahead of the art. */
export function crossingMonths(river: string, type: BridgeType, year: number, contractor?: string): number {
  const base = riverNamed(river)?.bridge ?? 0;
  const t = BRIDGE_TYPES[type];
  if (type === 'ferry') return t.months;
  const size = Math.min(2.5, 0.7 + (0.3 * base) / 1_000_000);
  const pace = contractor ? Math.max(0.8, Math.min(1.25, contractorById(contractor).pace)) : 1;
  return Math.max(2, Math.round((t.months * size * bridgeTimeFactor(river, year)) / pace)) + (BRIDGE_RULES[river]?.forts?.months ?? 0);
}

/** Chance in a year that the crossing is lost, all causes, on a road kept in the usual order. */
export function yearlyRisk(river: string, type: BridgeType): number {
  const t = BRIDGE_TYPES[type];
  return t.washout + t.fire + (BRIDGE_RULES[river]?.navigable ? t.ram : 0);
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

