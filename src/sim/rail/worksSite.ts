import { chargesFrom, RATE, WAGON_RATE, WATER_RATE, WINDING, waterLinked } from './access';
import { cityNumber, railroadsAt, type Network } from './network';
import { pointMiles } from './towns';
import { coin } from './money';
import { landIndex, RAILROAD_LAND } from './townLots';
import { wageAt } from './regionWages';
import type { RailGameState } from './railGame';
import type { City } from './types';
import type { WorksKind } from './industry';
import { onMapCities } from './edgeTowns';

// What a works costs depends on where it goes up. Its price splits three ways:
// the ground it stands on, the plant (iron, engines, brick and timber) and the
// hands who raise it. Ground is costly in a big city with a railroad and cheap
// out on the prairie. The plant has to be brought from the foundries and the
// machine shops of the big towns, and that is cheap by rail or boat and very
// costly by wagon, so a mill a hundred miles from the nearest railhead costs far
// more than one beside a trunk line. The hands are easy to find in a city;
// in a hamlet or on the frontier they must be fetched and housed.

/** How a works' price divides between land, plant and the hands who build it. */
export interface CostShares { land: number; plant: number; hands: number }

const DEFAULT_SHARES: CostShares = { land: 0.1, plant: 0.55, hands: 0.35 };
/** Kinds whose price is mostly land or mostly heavy plant. */
const SHARES: Partial<Record<WorksKind, CostShares>> = {
  ranch: { land: 0.35, plant: 0.35, hands: 0.3 },
  stockfarm: { land: 0.4, plant: 0.3, hands: 0.3 },
  farm: { land: 0.45, plant: 0.25, hands: 0.3 },
  rollingmill: { land: 0.06, plant: 0.7, hands: 0.24 },
  furnace: { land: 0.06, plant: 0.66, hands: 0.28 },
  refinery: { land: 0.06, plant: 0.66, hands: 0.28 },
  textile: { land: 0.08, plant: 0.65, hands: 0.27 },
  packing: { land: 0.12, plant: 0.55, hands: 0.33 },
  wharves: { land: 0.2, plant: 0.45, hands: 0.35 },
  oilwells: { land: 0.1, plant: 0.5, hands: 0.4 },
  resort: { land: 0.2, plant: 0.45, hands: 0.35 },
  mine: { land: 0.05, plant: 0.5, hands: 0.45 },
};

export function costShares(kind: WorksKind): CostShares {
  return SHARES[kind] ?? DEFAULT_SHARES;
}

/** A town this big holds the foundries and machine shops a works' plant comes from. */
export const FOUNDRY_TOWN = 25_000;
/** Dollars a ton of plant is worth at the opening's prices: the freight on it is reckoned against this. */
const PLANT_VALUE = 25;
/** Ships carry the plant between seaports this many miles apart, along one coast. */
const SEA_REACH = 1500;
/** Dollars a ton of freight every builder pays: a haul up to this adds nothing. */
const FREE_HAUL = 5;
/** The most the plant can cost, against its price at a well-placed town. */
const PLANT_MOST = 3;
/** Machine shops in the town itself, and ore, coal or timber at hand, take this off the plant. */
const SHOPS_AT_HAND = 0.05;
const STUFF_AT_HAND = 0.06;
/** Ground in a town of this many people is the usual price: more costly in bigger towns, cheaper in smaller. */
const USUAL_TOWN = 15_000;
const LAND_GEARING = 0.35;
const LAND_LEAST = 0.35;
const LAND_MOST = 3;
/** Town lots add no more than this many times over: past it a works goes up outside the boom. */
const LOTS_MOST = 4;
/** The hands' extra cost: in a hamlet (fading out by this many people), on the frontier, with no railroad to bring them. */
const HAMLET = 0.25;
const HAMLET_UNTIL = 10_000;
const FRONTIER = 0.2;
/** A western town this big has hands enough of its own. */
const FRONTIER_TOWN = 25_000;
const NO_RAILROAD = 0.15;

export interface SiteHaul {
  /** Dollars a ton to bring the plant, at the opening's prices. */
  perTon: number;
  /** Where it comes from, and how. */
  from: string | null;
  how: 'here' | 'rail' | 'wagon' | 'water' | 'wagon+rail';
  /** Wagon miles, where any part goes by wagon, and the railhead it leaves the cars at. */
  wagonMiles?: number;
  railhead?: string;
}

export interface SiteCostLine {
  key: keyof CostShares;
  label: string;
  /** What this part costs at a well-placed town. */
  usual: number;
  factor: number;
  amount: number;
  /** Why it costs what it does here, a sentence each. */
  why: string[];
}

export interface SiteCost {
  /** What a small works costs at a well-placed town. */
  usual: number;
  total: number;
  /** total against usual. */
  factor: number;
  lines: SiteCostLine[];
}

function peopleNow(state: Pick<RailGameState, 'cityGrowth'>, c: City): number {
  return c.population * (state.cityGrowth?.index[c.id] ?? 1);
}

function railRates(state: Pick<RailGameState, 'companies'>): Record<string, number> {
  const rates: Record<string, number> = {};
  for (const [id, c] of Object.entries(state.companies)) rates[id] = c.rateIndex;
  return rates;
}

const foundryCache = new WeakMap<Network, Map<string, FoundryTable>>();
interface FoundryTable { foundries: City[]; rail: Float64Array; source: (string | null)[] }

/** The towns the plant can come from, and the cheapest charge a ton by rail from any of them to every city. */
function foundryTable(state: Pick<RailGameState, 'cityGrowth' | 'companies'>, network: Network): FoundryTable {
  const rates = railRates(state);
  let foundries = network.scenario.cities.filter((c) => peopleNow(state, c) >= FOUNDRY_TOWN || c.industry === 'iron');
  if (!foundries.length) {
    const biggest = [...network.scenario.cities].sort((a, b) => peopleNow(state, b) - peopleNow(state, a))[0];
    foundries = biggest ? [biggest] : [];
  }
  const key = `${foundries.map((c) => c.id).join(',')}|${Object.entries(rates).map(([k, v]) => `${k}:${v.toFixed(3)}`).join(',')}`;
  let byNet = foundryCache.get(network);
  if (!byNet) foundryCache.set(network, (byNet = new Map()));
  const hit = byNet.get(key);
  if (hit) return hit;
  const rail = new Float64Array(network.cities.size).fill(Infinity);
  const source: (string | null)[] = new Array(network.cities.size).fill(null);
  for (const f of foundries) {
    const from = chargesFrom(network, f.id, rates);
    for (let i = 0; i < rail.length; i++) if (from[i]! < rail[i]!) { rail[i] = from[i]!; source[i] = f.id; }
  }
  const out = { foundries, rail, source };
  if (byNet.size > 8) byNet.clear();
  byNet.set(key, out);
  return out;
}

/** Where a works' plant comes from to this town, and what a ton costs to bring, the cheapest way. */
export function plantHaul(state: Pick<RailGameState, 'cityGrowth' | 'companies'>, network: Network, cityId: string): SiteHaul {
  const here = network.cities.get(cityId);
  if (!here) return { perTon: 0, from: null, how: 'here' };
  const { foundries, rail, source } = foundryTable(state, network);
  if (foundries.some((f) => f.id === cityId)) return { perTon: 0, from: cityId, how: 'here' };
  const miles = (a: City, b: City) => pointMiles([a.lon, a.lat], [b.lon, b.lat]) * WINDING;
  let best: SiteHaul = { perTon: Infinity, from: null, how: 'wagon' };
  // Straight from a foundry town, by wagon or by boat.
  for (const f of foundries) {
    const m = miles(here, f);
    if (m * WAGON_RATE < best.perTon) best = { perTon: m * WAGON_RATE, from: f.id, how: 'wagon', wagonMiles: Math.round(m) };
    const bySea = here.port === 'sea' && f.port === 'sea' && m <= SEA_REACH;
    if ((waterLinked(here, f) || bySea) && m * RATE * WATER_RATE < best.perTon) best = { perTon: m * RATE * WATER_RATE, from: f.id, how: 'water' };
  }
  const served = railroadsAt(network, cityId).length > 0;
  if (served) {
    const i = cityNumber(network, cityId);
    const c = i === undefined ? Infinity : rail[i]!;
    if (c < best.perTon) best = { perTon: c, from: source[i!] ?? null, how: 'rail' };
  } else {
    // By wagon to the nearest railhead, then by rail.
    let head: City | null = null;
    let headMiles = Infinity;
    for (const c of onMapCities(network.scenario.cities)) {
      if (c.id === cityId || !railroadsAt(network, c.id).length) continue;
      const m = miles(here, c);
      if (m < headMiles) { headMiles = m; head = c; }
    }
    if (head) {
      const j = cityNumber(network, head.id);
      const byRail = j === undefined ? Infinity : rail[j]!;
      const c = headMiles * WAGON_RATE + byRail;
      if (c < best.perTon) best = { perTon: c, from: byRail === 0 ? head.id : source[j!] ?? null, how: 'wagon+rail', wagonMiles: Math.round(headMiles), railhead: head.id };
    }
  }
  if (!Number.isFinite(best.perTon)) best.perTon = 0;
  return best;
}

const round1k = (n: number) => Math.round(n / 1000) * 1000;
const pctWord = (f: number) => `${f >= 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)}%`;

/**
 * What a small works of this kind costs to raise in this town now, part by
 * part, with the reasons. `scale` prices a part of a works, as when one is enlarged.
 */
export function siteCost(state: RailGameState, network: Network, kind: WorksKind, cityId: string, usualCost: number, scale = 1): SiteCost {
  const usual = usualCost * state.costLevel * scale;
  const shares = costShares(kind);
  const here = network.cities.get(cityId);
  const name = (id: string | null | undefined) => (id ? network.cities.get(id)?.name ?? id : 'somewhere');
  if (!here) {
    const lines: SiteCostLine[] = (['land', 'plant', 'hands'] as const).map((k) => ({ key: k, label: LABEL[k], usual: usual * shares[k], factor: 1, amount: usual * shares[k], why: [] }));
    return { usual: round1k(usual), total: round1k(usual), factor: 1, lines };
  }
  const people = peopleNow(state, here);
  const served = railroadsAt(network, cityId).length > 0;

  // The ground.
  const size = Math.min(LAND_MOST, Math.max(LAND_LEAST, Math.pow(people / USUAL_TOWN, LAND_GEARING)));
  const lots = Math.min(LOTS_MOST, landIndex(state, cityId) / RAILROAD_LAND);
  const land = size * lots;
  const landWhy = [
    `${Math.round(people / 100) * 100 >= 1000 ? `${(Math.round(people / 1000) * 1000).toLocaleString('en-US')} people` : `A few hundred people`}, with ground ${size >= 1.05 ? `more costly than in a town of ${USUAL_TOWN.toLocaleString('en-US')}` : size <= 0.95 ? `cheaper than in a town of ${USUAL_TOWN.toLocaleString('en-US')}` : 'at the usual price'} (×${size.toFixed(2)}).`,
    `Town lots stand at ×${lots.toFixed(2)} the usual for a railroad town${served ? '' : ', with no railroad yet'}.`,
  ];

  // The plant.
  const haul = plantHaul(state, network, cityId);
  const freight = Math.max(0, haul.perTon - FREE_HAUL) / PLANT_VALUE;
  const shops = haul.how === 'here' ? SHOPS_AT_HAND : 0;
  const stuff = here.industry === 'iron' || here.industry === 'coal' || here.industry === 'lumber' ? STUFF_AT_HAND : 0;
  const plantRaw = 1 + freight - shops - stuff;
  const plant = Math.min(PLANT_MOST, Math.max(0.8, plantRaw));
  const plantWhy: string[] = [];
  if (haul.how === 'here') plantWhy.push(`The foundries and machine shops are in the town (${pctWord(1 - shops)}).`);
  else if (haul.how === 'rail') plantWhy.push(`Iron, engines and brick come by rail from ${name(haul.from)}, at ${haul.perTon < 10 ? `${coin(haul.perTon, 2)}` : `${coin(haul.perTon)}`} a ton.`);
  else if (haul.how === 'water') plantWhy.push(`Iron, engines and brick come by boat from ${name(haul.from)}, at ${coin(haul.perTon, 2)} a ton.`);
  else if (haul.how === 'wagon') plantWhy.push(`No railroad near, so iron, engines and brick are hauled ${haul.wagonMiles} miles by wagon from ${name(haul.from)}, at ${coin(haul.perTon)} a ton.`);
  else plantWhy.push(`No railroad here, so the plant leaves the cars at ${name(haul.railhead)} and is hauled ${haul.wagonMiles} miles by wagon, ${coin(haul.perTon)} a ton from ${name(haul.from)} in all.`);
  if (freight > 0) plantWhy.push(`Freight over ${coin(FREE_HAUL)} a ton adds ${Math.round(freight * 100)}% to the plant.`);
  else if (haul.how !== 'here') plantWhy.push('A short haul, no more than any builder pays.');
  if (plantRaw > PLANT_MOST) plantWhy.push(`No builder would pay more than ×${PLANT_MOST}. Past that they burn the brick, cut the timber and forge what they can on the spot.`);
  if (stuff) plantWhy.push(`${here.industry === 'lumber' ? 'Timber' : here.industry === 'iron' ? 'Ore and iron' : 'Coal'} at hand (${pctWord(1 - stuff)}).`);

  // The hands.
  const hamlet = HAMLET * Math.max(0, Math.min(1, 1 - people / HAMLET_UNTIL));
  const frontier = here.west && people < FRONTIER_TOWN ? FRONTIER : 0;
  const cut = served ? 0 : NO_RAILROAD;
  const pay = wageAt(state, cityId, network);
  const hands = (1 + hamlet + frontier + cut) * pay;
  const handsWhy: string[] = [];
  if (hamlet > 0.005) handsWhy.push(`A small place, so masons and carpenters must be brought in and housed (${pctWord(1 + hamlet)}).`);
  if (frontier) handsWhy.push(`On the frontier, where hands are scarce and costly (${pctWord(1 + frontier)}).`);
  if (cut) handsWhy.push(`No railroad to bring the gangs and their keep (${pctWord(1 + cut)}).`);
  if (Math.abs(pay - 1) >= 0.01) handsWhy.push(`The going wage here is ${pay > 1 ? 'above' : 'below'} the country's usual (${pctWord(pay)}).`);
  if (!handsWhy.length) handsWhy.push('Hands enough in the town at the going wage.');

  const factors: CostShares = { land, plant, hands };
  const why: Record<keyof CostShares, string[]> = { land: landWhy, plant: plantWhy, hands: handsWhy };
  const lines: SiteCostLine[] = (['land', 'plant', 'hands'] as const).map((k) => ({
    key: k, label: LABEL[k], usual: usual * shares[k], factor: factors[k], amount: usual * shares[k] * factors[k], why: why[k],
  }));
  const total = round1k(lines.reduce((s, l) => s + l.amount, 0));
  return { usual: round1k(usual), total, factor: usual > 0 ? total / usual : 1, lines };
}

const LABEL: Record<keyof CostShares, string> = { land: 'Land', plant: 'Plant and materials', hands: 'Building hands' };
