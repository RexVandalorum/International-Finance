import { routeMiles } from './network';
import { CONGRESS } from './politics';
import { isGateway, isMania, isPacific, isSouth, onEra, refill } from './era';
import { SOUTH_FACTS } from './south';
import { WEST_FACTS } from './west';
import { worldOf, type RailGameState } from './railGame';

// What a railroad man would know of each state before he sent a lobbyist
// there: how many people, how many of them in towns and how many born abroad,
// what the place lives by, and which party holds the legislature. The census
// figures are rounded from the counts of 1860, 1870 and 1880 (1861, 1871 and
// 1881 for Canada). The party in control is the game's own: each state leans
// one way, the national tide runs with the Republicans after the war and
// against them in 1874, and each game adds a little chance of its own.

export interface StateFacts {
  /** Thousands of people at the three censuses. */
  people: [number, number, number];
  /** Per cent born abroad, about 1870. */
  foreign: number;
  /** Per cent living in towns of 2,500 and over, about 1870. */
  towns: number;
  /** What the state lives by. */
  trades: string;
  /** How far it leans Republican (above 0) or Democratic (below). */
  lean: number;
  /** What the party opposed to the Republicans calls itself here. */
  opposition?: string;
  /** The year of the first of the three censuses: 1860 when missing. */
  census?: number;
}

export const STATE_FACTS: Record<string, StateFacts> = {
  'New York': { people: [3881, 4383, 5083], foreign: 26, towns: 50, trades: 'Commerce, the port, the canal, dairying and manufactures', lean: -0.02 },
  Pennsylvania: { people: [2906, 3522, 4283], foreign: 15, towns: 37, trades: 'Coal, iron, oil and manufactures', lean: 0.15 },
  Maryland: { people: [687, 781, 935], foreign: 11, towns: 38, trades: 'The port of Baltimore, tobacco, wheat and coal', lean: -0.2 },
  'New Jersey': { people: [672, 906, 1131], foreign: 21, towns: 44, trades: 'The Camden and Amboy, Newark leather and jewellery, Paterson silk and locomotives, truck farms', lean: -0.08 },
  Delaware: { people: [112, 125, 147], foreign: 7, towns: 32, trades: 'Du Pont powder on the Brandywine, Wilmington ships and cars, peaches and grain', lean: -0.3 },
  'West Virginia': { people: [377, 442, 618], foreign: 4, towns: 8, trades: 'Coal, salt, timber and hill farms', lean: -0.07 },
  Ohio: { people: [2340, 2665, 3198], foreign: 14, towns: 26, trades: 'Corn, wheat, wool, pork, coal and iron', lean: 0.08 },
  Indiana: { people: [1350, 1681, 1978], foreign: 8, towns: 15, trades: 'Corn, hogs, wheat and timber', lean: -0.02 },
  Michigan: { people: [749, 1184, 1637], foreign: 23, towns: 20, trades: 'Lumber, copper, iron ore and wheat', lean: 0.3 },
  Illinois: { people: [1712, 2540, 3078], foreign: 20, towns: 24, trades: 'Corn, wheat, cattle, packing and the Chicago trade', lean: 0.12 },
  Missouri: { people: [1182, 1721, 2168], foreign: 13, towns: 25, trades: 'Corn, hogs, lead, hemp and the river trade', lean: -0.08 },
  Massachusetts: { people: [1231, 1457, 1783], foreign: 24, towns: 67, trades: 'Cotton and woollen mills, boots and shoes, shipping', lean: 0.4 },
  Connecticut: { people: [460, 537, 623], foreign: 21, towns: 33, trades: 'Brass, clocks, firearms, hardware and insurance', lean: 0.02 },
  'Rhode Island': { people: [175, 217, 277], foreign: 25, towns: 75, trades: 'Cotton and woollen mills, jewellery and machinery', lean: 0.35 },
  'New Hampshire': { people: [326, 318, 347], foreign: 9, towns: 26, trades: 'Cotton mills, lumber and granite', lean: 0.15 },
  Maine: { people: [628, 627, 649], foreign: 8, towns: 21, trades: 'Lumber, shipbuilding, fisheries and ice', lean: 0.35 },
  Vermont: { people: [315, 331, 332], foreign: 14, towns: 7, trades: 'Dairying, wool, marble and granite', lean: 0.5 },
  Virginia: { people: [1220, 1225, 1513], foreign: 1, towns: 12, trades: 'Tobacco, wheat, coal and the Richmond mills', lean: -0.3, opposition: 'Conservative' },
  Kentucky: { people: [1156, 1321, 1649], foreign: 5, towns: 15, trades: 'Tobacco, hemp, whiskey, horses and hogs', lean: -0.4 },
  Wisconsin: { people: [776, 1055, 1315], foreign: 35, towns: 20, trades: 'Wheat, lumber, lead and dairying', lean: 0.15 },
  Canada: { people: [2508, 2813, 3286], foreign: 17, towns: 19, trades: 'Timber, wheat, shipping on the St. Lawrence and the lakes', lean: 0 },
  [CONGRESS]: { people: [31443, 38558, 50156], foreign: 14, towns: 26, trades: 'The whole country', lean: 0.1 },
};

const AMERICA = { ...STATE_FACTS };

/** Great Britain at the censuses of 1841, 1851 and 1861. Born abroad counts the Irish-born. */
const BRITAIN: Record<string, StateFacts> = {
  England: { people: [14995, 16739, 18779], foreign: 3, towns: 50, trades: 'Cotton, wool, iron, coal, shipping, and the money of the City', lean: 0, census: 1841 },
  Wales: { people: [1046, 1163, 1286], foreign: 2, towns: 20, trades: 'Iron, coal, slate, copper and hill farms', lean: 0, census: 1841 },
  Scotland: { people: [2620, 2889, 3062], foreign: 5, towns: 35, trades: 'Cotton, iron, shipbuilding on the Clyde, linen and cattle', lean: 0, census: 1841 },
  Parliament: { people: [18661, 20791, 23128], foreign: 3, towns: 45, trades: 'The whole of Great Britain', lean: 0, census: 1841 },
};

/** The West: the western states and territories, the three old states on the river, and the country at large. */
const WEST: Record<string, StateFacts> = { Illinois: AMERICA.Illinois!, Wisconsin: AMERICA.Wisconsin!, Missouri: AMERICA.Missouri!, ...WEST_FACTS, [CONGRESS]: AMERICA[CONGRESS]! };

const GATEWAY: Record<string, StateFacts> = { ...AMERICA, Iowa: WEST_FACTS.Iowa! };

/** The Reconstruction South: the old states, with the Confederacy and Texas. */
const SOUTH: Record<string, StateFacts> = { ...AMERICA, ...SOUTH_FACTS };

onEra((id) => refill(STATE_FACTS, isMania(id) ? BRITAIN : isPacific(id) ? WEST : isGateway(id) ? GATEWAY : isSouth(id) ? SOUTH : AMERICA));

/** The government of the day, for Parliament and every committee of it. */
function ministry(year: number): Control {
  if (year >= 1852 + 11 / 12) return { party: 'Peelite and Whig, under Aberdeen and his successors', since: 1852, hold: 'narrow' };
  if (year >= 1847.6) return { party: 'Whig, under Lord John Russell, re-elected', since: 1847, hold: 'narrow' };
  if (year >= 1846.5) return { party: 'Whig, under Lord John Russell', since: 1846, hold: 'narrow' };
  return { party: 'Conservative, under Sir Robert Peel', since: 1841, hold: 'safe' };
}

/** How the country at large voted in each legislature year, toward the Republicans. */
const TIDE: Record<number, number> = { 1864: 0.15, 1866: 0.2, 1868: 0.1, 1870: 0, 1872: 0.1, 1874: -0.25, 1876: -0.1, 1878: -0.05, 1880: 0.05 };

/** People in a state this year, drawn between the censuses and carried on past the last at the same pace. */
export function peopleIn(name: string, year: number): number {
  const f = STATE_FACTS[name];
  if (!f) return 0;
  const [a, b, c] = f.people;
  const t = (year - (f.census ?? 1860)) / 10;
  const k = t <= 1 ? a + (b - a) * Math.max(0, t) : b + (c - b) * (t - 1);
  return Math.round(k) * 1000;
}

function chance(seed: number, name: string, year: number): number {
  let h = (seed ^ (year * 2654435761)) >>> 0;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 2 ** 32;
}

export interface Control {
  /** The party with the majority. */
  party: string;
  /** The year it took its seats. */
  since: number;
  /** How firm its hold is. */
  hold: 'narrow' | 'fair' | 'safe';
}

/** The legislature year whose members are sitting now: elected in November, seated in January. */
function sittingFrom(year: number): number {
  const y = year - 1;
  return y % 2 === 0 ? y : y - 1;
}

function winner(state: RailGameState, name: string, election: number): { party: string; margin: number } {
  const f = STATE_FACTS[name]!;
  const score = f.lean + (TIDE[election] ?? 0) + (chance(state.seed, name, election) - 0.5) * 0.24;
  return { party: score >= 0 ? 'Republican' : f.opposition ?? 'Democratic', margin: Math.abs(score) };
}

/** Which party holds a legislature now, and since when. Congress and Canada follow the record. */
export function partyControl(state: RailGameState, name: string): Control | null {
  if (!STATE_FACTS[name]) return null;
  const year = state.year;
  if (STATE_FACTS[name]!.census === 1841) return ministry(year + (state.month - 1) / 12);
  if (name === CONGRESS) {
    if (year >= 1879) return { party: 'Democratic in both houses', since: 1879, hold: 'narrow' };
    if (year >= 1875) return { party: 'Democratic House, Republican Senate', since: 1875, hold: 'fair' };
    return { party: 'Republican in both houses', since: 1861, hold: 'safe' };
  }
  if (name === 'Canada') {
    if (year >= 1879) return { party: 'Conservative, under Macdonald', since: 1878, hold: 'safe' };
    if (year >= 1874) return { party: 'Liberal, under Mackenzie', since: 1873, hold: 'fair' };
    if (year >= 1867) return { party: 'Conservative, under Macdonald', since: 1867, hold: 'fair' };
    return { party: 'The Great Coalition', since: 1864, hold: 'narrow' };
  }
  const sitting = sittingFrom(year);
  const now = winner(state, name, sitting);
  let since = sitting;
  while (since > 1864 && winner(state, name, since - 2).party === now.party) since -= 2;
  return { party: now.party, since: since + 1, hold: now.margin < 0.08 ? 'narrow' : now.margin < 0.25 ? 'fair' : 'safe' };
}

export interface StateRoad {
  id: string;
  /** Miles of its track inside the state: a stretch crossing the line counts half to each side. */
  miles: number;
}

/** The roads with track in a state, longest first. */
export function roadsIn(state: RailGameState, name: string): StateRoad[] {
  const { network } = worldOf(state);
  const out: StateRoad[] = [];
  for (const rr of network.railroads.values()) {
    let miles = 0;
    for (const s of rr.segments) {
      const a = network.cities.get(s.from)?.state === name;
      const b = network.cities.get(s.to)?.state === name;
      miles += s.miles * ((a ? 0.5 : 0) + (b ? 0.5 : 0));
    }
    if (miles > 0) out.push({ id: rr.id, miles: Math.round(miles) });
  }
  return out.sort((x, y) => y.miles - x.miles);
}

/** Every mile of railroad in the game, for Congress. */
export function milesInAll(state: RailGameState): number {
  let n = 0;
  for (const rr of worldOf(state).network.railroads.values()) n += routeMiles(rr);
  return n;
}
