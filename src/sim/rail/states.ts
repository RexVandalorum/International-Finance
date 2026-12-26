import { japanBody } from './japanesePolitics';
import { routeMiles } from './network';
import { isGateway, isBritain, isPacific, isSouth, onEra, refill, isGermany, stageOf, isJapan } from './era';
import { worldMap } from './worldMaps';
import { worldFacts } from './worldMaps/build';
import { SOUTH_FACTS } from './south';
import { WEST_FACTS } from './west';
import { germanFacts } from './germanPolitics';
import { worldOf, type RailGameState } from './railGame';
import { control, houseOf, PARTIES } from './parties';
import { setLeanSource } from './partyLean';

// What a railroad man would know of each state before he sent a lobbyist
// there: how many people, how many of them in towns and how many born abroad,
// what the place lives by, and which party holds the legislature. The census
// figures are rounded from the counts of 1860, 1870 and 1880 (1861, 1871 and
// 1881 for Canada). The party in control comes from the seats (parties.ts);
// a state's lean only matters for a house with no record.

export interface StateFacts {
  /** Thousands of people at the three censuses. */
  people: [number, number, number];
  /** And at the ones after them, where the game runs on so far. */
  later?: number[];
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
  'New Jersey': { people: [672, 906, 1131], foreign: 21, towns: 44, trades: 'The Camden and Amboy, Newark leather and jewelry, Paterson silk and locomotives, truck farms', lean: -0.08 },
  Delaware: { people: [112, 125, 147], foreign: 7, towns: 32, trades: 'Du Pont powder on the Brandywine, Wilmington ships and cars, peaches and grain', lean: -0.3 },
  'West Virginia': { people: [377, 442, 618], foreign: 4, towns: 8, trades: 'Coal, salt, timber and hill farms', lean: -0.07 },
  Ohio: { people: [2340, 2665, 3198], foreign: 14, towns: 26, trades: 'Corn, wheat, wool, pork, coal and iron', lean: 0.08 },
  Indiana: { people: [1350, 1681, 1978], foreign: 8, towns: 15, trades: 'Corn, hogs, wheat and timber', lean: -0.02 },
  Michigan: { people: [749, 1184, 1637], foreign: 23, towns: 20, trades: 'Lumber, copper, iron ore and wheat', lean: 0.3 },
  Illinois: { people: [1712, 2540, 3078], foreign: 20, towns: 24, trades: 'Corn, wheat, cattle, packing and the Chicago trade', lean: 0.12 },
  Missouri: { people: [1182, 1721, 2168], foreign: 13, towns: 25, trades: 'Corn, hogs, lead, hemp and the river trade', lean: -0.08 },
  Massachusetts: { people: [1231, 1457, 1783], foreign: 24, towns: 67, trades: 'Cotton and woolen mills, boots and shoes, shipping', lean: 0.4 },
  Connecticut: { people: [460, 537, 623], foreign: 21, towns: 33, trades: 'Brass, clocks, firearms, hardware and insurance', lean: 0.02 },
  'Rhode Island': { people: [175, 217, 277], foreign: 25, towns: 75, trades: 'Cotton and woolen mills, jewelry and machinery', lean: 0.35 },
  'New Hampshire': { people: [326, 318, 347], foreign: 9, towns: 26, trades: 'Cotton mills, lumber and granite', lean: 0.15 },
  Maine: { people: [628, 627, 649], foreign: 8, towns: 21, trades: 'Lumber, shipbuilding, fisheries and ice', lean: 0.35 },
  Vermont: { people: [315, 331, 332], foreign: 14, towns: 7, trades: 'Dairying, wool, marble and granite', lean: 0.5 },
  Virginia: { people: [1220, 1225, 1513], foreign: 1, towns: 12, trades: 'Tobacco, wheat, coal and the Richmond mills', lean: -0.3, opposition: 'Conservative' },
  Kentucky: { people: [1156, 1321, 1649], foreign: 5, towns: 15, trades: 'Tobacco, hemp, whiskey, horses and hogs', lean: -0.4 },
  Wisconsin: { people: [776, 1055, 1315], foreign: 35, towns: 20, trades: 'Wheat, lumber, lead and dairying', lean: 0.15 },
  Canada: { people: [2508, 2813, 3286], foreign: 17, towns: 19, trades: 'Timber, wheat, shipping on the St. Lawrence and the lakes', lean: 0 },
  Congress: { people: [31443, 38558, 50156], foreign: 14, towns: 26, trades: 'The whole country', lean: 0.1 },
};

const AMERICA = { ...STATE_FACTS };

/** Great Britain at the censuses of 1841, 1851 and 1861. Born abroad counts the Irish-born. */
const BRITAIN: Record<string, StateFacts> = {
  England: { people: [14995, 16739, 18779], later: [21299, 24403, 27230, 30514, 33650], foreign: 3, towns: 50, trades: 'Cotton, wool, iron, coal, shipping, and the money of the City', lean: 0, census: 1841 },
  Wales: { people: [1046, 1163, 1286], later: [1413, 1572, 1771, 2013, 2421], foreign: 2, towns: 20, trades: 'Iron, coal, slate, copper and hill farms', lean: 0, census: 1841 },
  Scotland: { people: [2620, 2889, 3062], later: [3360, 3736, 4026, 4472, 4761], foreign: 5, towns: 35, trades: 'Cotton, iron, shipbuilding on the Clyde, linen and cattle', lean: 0, census: 1841 },
  Parliament: { people: [18661, 20791, 23128], later: [26072, 29710, 33029, 36999, 40831], foreign: 3, towns: 45, trades: 'The whole of Great Britain', lean: 0, census: 1841 },
};

/** The West: the western states and territories, the three old states on the river, and the country at large. */
const WEST: Record<string, StateFacts> = { Illinois: AMERICA.Illinois!, Wisconsin: AMERICA.Wisconsin!, Missouri: AMERICA.Missouri!, ...WEST_FACTS, Congress: AMERICA.Congress! };

const GATEWAY: Record<string, StateFacts> = { ...AMERICA, Iowa: WEST_FACTS.Iowa! };

setLeanSource((n) => STATE_FACTS[n]?.lean);

/** The Reconstruction South: the old states, with the Confederacy and Texas. */
const SOUTH: Record<string, StateFacts> = { ...AMERICA, ...SOUTH_FACTS };

onEra((id) => refill(STATE_FACTS, worldMap(id) ? worldFacts(worldMap(id)!, isJapan(id) ? japanBody(stageOf()) : undefined) : isBritain(id) ? BRITAIN : isGermany(id) ? germanFacts(stageOf()) : isPacific(id) ? WEST : isGateway(id) ? GATEWAY : isSouth(id) ? SOUTH : AMERICA));

/** The governments of Great Britain, each from the day it kissed hands. */
const MINISTRIES: [from: number, party: string, hold: Control['hold']][] = [
  [1841.6, 'Conservative, under Sir Robert Peel', 'safe'],
  [1846.5, 'Whig, under Lord John Russell', 'narrow'],
  [1847.6, 'Whig, under Lord John Russell, re-elected', 'narrow'],
  [1852.15, 'Conservative, under Lord Derby', 'narrow'],
  [1852.96, 'Peelite and Whig, under Lord Aberdeen', 'narrow'],
  [1855.1, 'Liberal, under Lord Palmerston', 'fair'],
  [1858.13, 'Conservative, under Lord Derby', 'narrow'],
  [1859.45, 'Liberal, under Lord Palmerston', 'fair'],
  [1865.83, 'Liberal, under Earl Russell', 'fair'],
  [1866.5, 'Conservative, under Lord Derby and Mr. Disraeli', 'narrow'],
  [1868.93, 'Liberal, under Mr. Gladstone', 'safe'],
  [1874.13, 'Conservative, under Mr. Disraeli', 'fair'],
  [1880.31, 'Liberal, under Mr. Gladstone', 'safe'],
  [1885.48, 'Conservative, under Lord Salisbury', 'narrow'],
  [1886.09, 'Liberal, under Mr. Gladstone', 'narrow'],
  [1886.56, 'Conservative and Liberal Unionist, under Lord Salisbury', 'safe'],
  [1892.62, 'Liberal, under Mr. Gladstone and Lord Rosebery', 'narrow'],
  [1895.48, 'Conservative and Liberal Unionist, under Lord Salisbury', 'safe'],
  [1902.53, 'Conservative and Liberal Unionist, under Mr. Balfour', 'safe'],
  [1905.93, 'Liberal, under Sir Henry Campbell-Bannerman', 'safe'],
  [1908.27, 'Liberal, under Mr. Asquith', 'safe'],
  [1910.08, 'Liberal, under Mr. Asquith, with Irish and Labour votes', 'narrow'],
];

/** The government of the day, for Parliament and every committee of it. */
function ministry(year: number): Control {
  const [from, party, hold] = MINISTRIES.filter(([at]) => at <= year).at(-1) ?? MINISTRIES[0]!;
  return { party, since: Math.floor(from), hold };
}

/** People in a state this year, drawn between the censuses and carried on past the last at the same pace. */
export function peopleIn(name: string, year: number): number {
  const f = STATE_FACTS[name];
  if (!f) return 0;
  const [a, b, c] = f.people;
  const t = (year - (f.census ?? 1860)) / 10;
  if (f.later && t > 2) {
    const all = [c, ...f.later];
    const n = Math.min(all.length - 2, Math.floor(t - 2));
    return Math.round(all[n]! + (all[n + 1]! - all[n]!) * (t - 2 - n)) * 1000;
  }
  const k = t <= 1 ? a + (b - a) * Math.max(0, t) : b + (c - b) * (t - 1);
  return Math.round(k) * 1000;
}

export interface Control {
  /** The party with the majority. */
  party: string;
  /** The year it took its seats. */
  since: number;
  /** How firm its hold is. */
  hold: 'narrow' | 'fair' | 'safe';
}

/** Which party holds a legislature now, and since when: Britain names the ministry; elsewhere the seats decide (parties.ts). */
export function partyControl(state: RailGameState, name: string): Control | null {
  if (!STATE_FACTS[name]) return null;
  if (STATE_FACTS[name]!.census === 1841) return ministry(state.year + (state.month - 1) / 12);
  const h = houseOf(state, name);
  if (!h) return null;
  const c = control(h);
  const p = PARTIES[c.party]?.name ?? c.party;
  return { party: c.plurality ? `No majority, ${p} the largest` : p, since: c.since, hold: c.hold };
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
