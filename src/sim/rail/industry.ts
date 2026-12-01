import { nextRandom, type Rng } from '../rng';
import { isMania, isPacific } from './era';
import { cityNumber, milesFrom, railroadsAt, type Network } from './network';
import { haulTaper, type Shipment } from './operations';
import { pointMiles } from './towns';
import { BASE_RATE, candidateRoutes, draw, GAUGE_BREAK_COST, INTERCHANGE_COST, shareRoutes, WATER_SHARE, waterOpen, type Rates, type RouteOption } from './traffic';
import type { City, Freight, Route } from './types';
import { PLAYER } from './control';
import type { RailGameState, RailNews, World } from './railGame';

// Industrial works of your own: mines, mills, ranches, refineries and wharves.
//
// A works sits in a town. What it makes goes by rail to the towns that want
// it, by the same pull the traffic model uses, and the works pays the
// railroads' charges to get it there; those tons run over the roads like any
// other freight, so a colliery fills a railroad's coal cars. A town no track
// reaches sells only what the wagons and, in open season, the boats can take.
// Mills and refineries buy their stuff from the nearest town that has it, at
// its price there and the freight on top. Prices follow the times, iron most
// of all, flour hardly at all.
//
// The owner has a few levers: how hard to run it, what to pay the hands, and
// whether its freight goes the cheapest way or over his own roads first.

export type WorksKind =
  | 'colliery' | 'furnace' | 'sawmill' | 'oilwells' | 'saltworks' | 'quarry' | 'ranch' | 'stockfarm' | 'farm' | 'mine'
  | 'flourmill' | 'packing' | 'rollingmill' | 'refinery' | 'textile' | 'distillery' | 'wharves';

export type OutputLevel = 'shut' | 'half' | 'full' | 'push';
export type WageLevel = 'low' | 'fair' | 'high';
export type ShippingRule = 'cheapest' | 'own';

/** Where in the world a game is set, for the industries it can have. */
type Country = 'us' | 'gb';

interface InputSpec {
  /** What it is, in a few words. */
  label: string;
  /** The freight it comes by. */
  freight: Freight;
  /** Tons of it for each ton made. */
  per: number;
  /** Dollars a ton where it is bought, in ordinary times. */
  price: number;
  /** The towns that sell it. */
  from: (c: City) => boolean;
}

export interface WorksSpec {
  label: string;
  /** What it is and what it needs, for the founding list. */
  blurb: string;
  /** What it makes, in a word or two. */
  product: string;
  /** The freight its product goes by. */
  freight: Freight;
  /** Tons a year a small works makes at full work. */
  output: number;
  /** Dollars a ton the product fetches where it is sold, in ordinary times. */
  price: number;
  /** How hard the price follows the times: 0 not at all, 1 as much as trade, 2 twice as hard. */
  swing: number;
  inputs?: InputSpec[];
  /** Dollars a ton made for feed, seed, pit props, powder, barrels and the like, bought locally. */
  supplies: number;
  /** Wages of a small works a year at full work. */
  labor: number;
  /** What a small works costs to found. */
  cost: number;
  /** Months to sink the shafts, raise the buildings or stock the range. */
  months: number;
  /** The first year it can be founded. */
  from?: number;
  /** Share of its yield a mine or well loses each month as the seam or the pool runs out. */
  decline?: number;
  /** How rich a new mine or well may turn out, from worst to best. Everything else is 1. */
  luck?: [number, number];
  /** Where it may stand, and why not when it may not. */
  site: (c: City, country: Country, scenarioId: string) => boolean;
  siteWhy: string;
  countries?: Country[];
  /** Miles its herds can be driven overland to a railhead, where no railroad comes to the town itself. */
  drive?: number;
  /** Worth so much a pound that the stage and the wagons carry it all, where no railroad comes. */
  wagon?: boolean;
  /** Wharves earn on what passes over them rather than on what they make. */
  trade?: boolean;
  /** What the map marks it with, among the marks it already draws. */
  mark: 'oil' | 'coal' | 'iron' | 'lumber' | 'salt' | 'stockyards' | 'manufactures' | 'port' | 'grain' | 'livestock';
}

const PLAINS = new Set(['Kansas', 'Nebraska', 'Texas', 'Colorado', 'Wyoming', 'Dakota', 'Dakota Territory', 'Montana', 'Indian Territory', 'New Mexico']);
const LODES = new Set(['Nevada', 'Colorado', 'California', 'Montana', 'Idaho', 'Utah', 'Arizona']);
const FARMING = new Set(['Indiana', 'Ohio', 'Illinois', 'Iowa', 'Missouri', 'Kentucky', 'Michigan', 'Wisconsin', 'Minnesota', 'Kansas', 'Nebraska', 'Dakota', 'Dakota Territory', 'New York', 'Pennsylvania', 'California', 'Oregon']);

const ships = (c: City, f: Freight, at = 1) => (c.ships?.[f] ?? 0) >= at;
const grainCountry = (c: City) => ships(c, 'grain', 5) || (c.draws?.grain ?? 0) > 0;
const cattleCountry = (c: City) => c.industry === 'stockyards' || ships(c, 'livestock', 5);

export const WORKS_SPECS: Record<WorksKind, WorksSpec> = {
  colliery: {
    label: 'Colliery', product: 'coal', freight: 'coal', mark: 'coal',
    blurb: 'Shafts and a tipple over a coal seam. Coal is cheap and heavy, so it pays only where a railroad carries it to the cities and the mills.',
    output: 40_000, price: 4.6, swing: 1, supplies: 1.5, labor: 52_000, cost: 130_000, months: 8, luck: [0.8, 1.25],
    site: (c) => c.industry === 'coal' || ships(c, 'coal', 40), siteWhy: 'No coal seam here.',
  },
  furnace: {
    label: 'Iron furnace', product: 'pig iron', freight: 'merchandise', mark: 'iron',
    blurb: 'A blast furnace on the local ore, burning coal. Iron fetches a fine price in good times and nothing in a slump.',
    output: 5_000, price: 36, swing: 1.6, supplies: 2, labor: 70_000, cost: 190_000, months: 10,
    inputs: [{ label: 'Coal', freight: 'coal', per: 2, price: 2.2, from: (c) => c.industry === 'coal' || ships(c, 'coal', 40) }],
    site: (c) => c.industry === 'iron' || (c.industry === 'coal' && !!c.hilly), siteWhy: 'No iron ore here: furnaces go where the ore is, in the iron towns and the hill coal country.',
  },
  sawmill: {
    label: 'Lumber camp and sawmill', product: 'lumber', freight: 'merchandise', mark: 'lumber',
    blurb: 'Loggers in the woods and a steam sawmill. Lumber goes out to the prairie towns, which are built of it.',
    output: 9_000, price: 15, swing: 1.1, supplies: 4, labor: 46_000, cost: 65_000, months: 4,
    site: (c, country) => c.industry === 'lumber' || (country === 'us' && !!c.town && !!c.hilly && c.industry !== 'oil'), siteWhy: 'No standing timber worth the cutting here.',
    countries: ['us'],
  },
  oilwells: {
    label: 'Oil wells', product: 'crude oil', freight: 'merchandise', mark: 'oil',
    blurb: 'Derricks over the oil pool. A rich well pays for itself in a season; they all run dry in time, and the price of crude is wild.',
    output: 6_000, price: 20, swing: 1.4, supplies: 1, labor: 22_000, cost: 70_000, months: 3, from: 1859, decline: 0.012, luck: [0.4, 2.2],
    site: (c) => c.industry === 'oil', siteWhy: 'There is no oil here.', countries: ['us'],
  },
  saltworks: {
    label: 'Salt works', product: 'salt', freight: 'merchandise', mark: 'salt',
    blurb: 'Brine wells and boiling sheds. Salt is wanted everywhere for curing meat, and the price hardly moves.',
    output: 9_000, price: 12.5, swing: 0.4, supplies: 1, labor: 28_000, cost: 65_000, months: 5,
    inputs: [{ label: 'Coal', freight: 'coal', per: 0.5, price: 2.2, from: (c) => c.industry === 'coal' || ships(c, 'coal', 40) }],
    site: (c) => c.industry === 'salt', siteWhy: 'No brine springs here.',
  },
  quarry: {
    label: 'Stone quarry', product: 'building stone', freight: 'coal', mark: 'manufactures',
    blurb: 'Stone for bridges, piers and city fronts. Cheap to open, heavy to carry, and steady while the cities build.',
    output: 18_000, price: 4.4, swing: 1.2, supplies: 1.3, labor: 32_000, cost: 40_000, months: 3,
    site: (c) => !!c.hilly, siteWhy: 'Quarries want hills, and there is no good stone near here.',
  },
  ranch: {
    label: 'Cattle ranch', product: 'cattle', freight: 'livestock', mark: 'livestock',
    blurb: 'Longhorns on the open range, driven to the railhead and shipped east to the packers. Cheap to start; it lives on its railroad.',
    output: 3_000, price: 38, swing: 0.8, supplies: 11, labor: 34_000, cost: 65_000, months: 4, drive: 320,
    site: (c, country) => country === 'us' && !!c.west && (PLAINS.has(c.state) || c.industry === 'stockyards') && c.population < 20_000, siteWhy: 'Ranches belong on the western plains.',
    countries: ['us'],
  },
  stockfarm: {
    label: 'Stock farm', product: 'hogs and cattle', freight: 'livestock', mark: 'livestock',
    blurb: 'Feeding hogs and steers on the corn around a country town, for the packing houses.',
    output: 1_600, price: 52, swing: 0.6, supplies: 24, labor: 26_000, cost: 50_000, months: 6,
    site: (c, country) => c.population < 25_000 && !c.hilly && (country === 'gb' || FARMING.has(c.state)), siteWhy: 'Stock farms want open farming country around a small town.',
  },
  farm: {
    label: 'Grain farm', product: 'wheat and corn', freight: 'grain', mark: 'grain',
    blurb: 'Thousands of acres under the plough with hired gangs and reapers. Grain is the railroads\' greatest freight, and it moves after the harvest.',
    output: 7_000, price: 22, swing: 0.7, supplies: 6.5, labor: 66_000, cost: 90_000, months: 9,
    site: (c, country) => country === 'us' && c.population < 15_000 && !c.hilly && FARMING.has(c.state), siteWhy: 'Grain farms want the open prairie around a small town.',
    countries: ['us'],
  },
  mine: {
    label: 'Silver and gold mine', product: 'ore and bullion', freight: 'merchandise', mark: 'iron',
    blurb: 'A lode in the mountains. Most pay little; one in a few is a bonanza. Every lode gives out in the end.',
    output: 400, price: 300, swing: 0.1, supplies: 80, labor: 80_000, cost: 145_000, months: 8, decline: 0.006, luck: [0.3, 2.6], wagon: true,
    site: (c, country, id) => country === 'us' && isPacific(id) && !!c.hilly && LODES.has(c.state), siteWhy: 'No lode here: try the mountain towns of the West.',
    countries: ['us'],
  },
  flourmill: {
    label: 'Flour mill', product: 'flour', freight: 'grain', mark: 'grain',
    blurb: 'Millstones by the water or under steam, grinding the grain of the country around. The margin is thin and steady.',
    output: 10_000, price: 34, swing: 0.5, supplies: 2.5, labor: 30_000, cost: 90_000, months: 6,
    inputs: [{ label: 'Grain', freight: 'grain', per: 1.25, price: 19, from: grainCountry }],
    site: (c) => !!c.water || !!c.port || c.population >= 8_000, siteWhy: 'A mill wants water power or a town of some size.',
  },
  packing: {
    label: 'Packing house', product: 'barrelled pork and beef', freight: 'merchandise', mark: 'stockyards',
    blurb: 'Killing floors and smoke houses by the stockyards. It buys stock by the trainload and ships meat east.',
    output: 2_400, price: 150, swing: 0.6, supplies: 17, labor: 52_000, cost: 145_000, months: 7,
    inputs: [{ label: 'Livestock', freight: 'livestock', per: 1.8, price: 50, from: cattleCountry }],
    site: (c) => c.industry === 'stockyards' || c.population >= 12_000, siteWhy: 'Packers go to the stockyards or a city of some size.',
  },
  rollingmill: {
    label: 'Rolling mill', product: 'rails and bar iron', freight: 'merchandise', mark: 'iron',
    blurb: 'Puddling furnaces and rolls, turning pig iron into rails, bar and plate. Every new railroad is a customer; every panic empties the order book.',
    output: 3_000, price: 90, swing: 1.6, supplies: 4, labor: 70_000, cost: 255_000, months: 10,
    inputs: [
      { label: 'Pig iron', freight: 'merchandise', per: 1.15, price: 30, from: (c) => c.industry === 'iron' },
      { label: 'Coal', freight: 'coal', per: 2, price: 2.2, from: (c) => c.industry === 'coal' || ships(c, 'coal', 40) },
    ],
    site: (c) => c.industry === 'iron' || c.population >= 25_000, siteWhy: 'A rolling mill wants an iron town or a city.',
  },
  refinery: {
    label: 'Oil refinery', product: 'kerosene', freight: 'merchandise', mark: 'oil',
    blurb: 'Stills turning crude into kerosene for the lamps of the world. It buys crude from the oil country; the nearer and cheaper the railroad, the fatter the margin.',
    output: 5_000, price: 52, swing: 0.9, supplies: 3, labor: 34_000, cost: 110_000, months: 5, from: 1862,
    inputs: [{ label: 'Crude oil', freight: 'merchandise', per: 1.2, price: 20, from: (c) => c.industry === 'oil' }],
    site: (c) => c.industry === 'oil' || c.population >= 25_000, siteWhy: 'A refinery wants the oil country or a city.', countries: ['us'],
  },
  textile: {
    label: 'Cotton mill', product: 'cloth', freight: 'merchandise', mark: 'manufactures',
    blurb: 'Spindles and power looms. Raw cotton comes in from the ports and cloth goes out to every town.',
    output: 1_500, price: 240, swing: 0.8, supplies: 2, labor: 90_000, cost: 190_000, months: 9,
    inputs: [{ label: 'Raw cotton', freight: 'merchandise', per: 1.1, price: 130, from: (c) => c.port === 'sea' }],
    site: (c, country) => c.population >= 8_000 && (country === 'gb' || (!c.west && (!!c.water || !!c.port))), siteWhy: 'A mill wants a manufacturing town with water power, in the East or in Britain.',
  },
  distillery: {
    label: 'Distillery', product: 'whiskey', freight: 'merchandise', mark: 'manufactures',
    blurb: 'Mash tubs and stills, turning the farmers\' corn into whiskey, which pays its way to market where the grain would not.',
    output: 1_800, price: 120, swing: 0.4, supplies: 39, labor: 30_000, cost: 80_000, months: 5,
    inputs: [{ label: 'Grain', freight: 'grain', per: 2.4, price: 19, from: grainCountry }],
    site: (c) => c.population >= 1_500 && c.population < 120_000, siteWhy: 'A distillery wants a country town.',
  },
  wharves: {
    label: 'Wharves and warehouses', product: 'tons handled', freight: 'merchandise', mark: 'port',
    blurb: 'Piers, sheds and an elevator where the railroads meet the boats. It earns on every ton that changes hands here, more for every railroad that reaches the water.',
    output: 60_000, price: 0.5, swing: 0.9, supplies: 0, labor: 24_000, cost: 110_000, months: 6, trade: true,
    site: (c) => !!c.port, siteWhy: 'Wharves need a harbour or a landing.',
  },
};

export const WORKS_KINDS = Object.keys(WORKS_SPECS) as WorksKind[];

/** The four sizes a works grows through, and what each makes against a small one. */
export const SIZES = [
  { label: 'Small', scale: 1 },
  { label: 'Middling', scale: 2.2 },
  { label: 'Large', scale: 4.8 },
  { label: 'Great', scale: 10 },
] as const;

/** Months to put up the new plant when a works is enlarged. It runs at its old size meanwhile. */
export const EXPAND_MONTHS = 5;

export const OUTPUT_LEVELS: Record<OutputLevel, { label: string; output: number; wages: number; tip: string }> = {
  shut: { label: 'Shut', output: 0, wages: 0.12, tip: 'Stop work and keep only the watchmen. Nothing made, almost nothing paid.' },
  half: { label: 'Half time', output: 0.5, wages: 0.56, tip: 'Half the hands, half the output. For a slump, when the price is poor.' },
  full: { label: 'Full time', output: 1, wages: 1, tip: 'Every hand at work.' },
  push: { label: 'Push it', output: 1.25, wages: 1.45, tip: 'Night shifts and overtime: a quarter more output for nearly half again the wages. For a boom.' },
};

export const WAGE_LEVELS: Record<WageLevel, { label: string; cost: number; output: number; strike: number; tip: string }> = {
  low: { label: 'Low', cost: 0.82, output: 0.93, strike: 0.035, tip: 'Pay a fifth less. The hands work slower, and they may walk out.' },
  fair: { label: 'Going rate', cost: 1, output: 1, strike: 0.006, tip: 'Pay what the trade pays.' },
  high: { label: 'High', cost: 1.18, output: 1.06, strike: 0, tip: 'Pay above the trade: you get the best hands, and they work harder and stay.' },
};

export const SHIPPING_RULES: Record<ShippingRule, { label: string; tip: string }> = {
  cheapest: { label: 'Cheapest way', tip: 'Ship by whichever road charges least. The works keeps the most.' },
  own: { label: 'Our roads first', tip: 'Route the freight over the railroads you run wherever they offer a way, even at a dearer rate. The works pays more; your roads earn it.' },
};

/** A month of one works' accounts. */
export interface WorksMonth {
  year: number;
  month: number;
  /** Tons made and sold. */
  tons: number;
  revenue: number;
  /** Paid to the railroads and the boats for carrying it, and for bringing in its stuff. */
  freight: number;
  /** Paid for coal, grain, stock and the rest at the towns that sell them. */
  inputs: number;
  wages: number;
  upkeep: number;
  net: number;
}

export interface Works {
  id: number;
  kind: WorksKind;
  city: string;
  name: string;
  /** 0 to 3: small, middling, large, great. */
  size: number;
  /** Months until it opens. */
  building: number;
  /** Months until enlarged plant is ready. */
  expanding?: number;
  output: OutputLevel;
  wages: WageLevel;
  shipping: ShippingRule;
  /** How rich the seam, the pool or the lode, against the usual. */
  yield: number;
  /** Months the hands stay out. */
  strike?: number;
  /** Everything spent founding and enlarging it. */
  invested: number;
  /** Year and month it was founded. */
  founded: [number, number];
  /** Its last two years of accounts, oldest first. */
  books: WorksMonth[];
  /** Paid out to you, all told. */
  paid: number;
}

const BOOK_MONTHS = 24;
/** Yearly upkeep of buildings and plant, against what they cost. */
const UPKEEP = 0.05;
/** Share of output a works can sell in its own town and by wagon, before the town's size is counted. */
const LOCAL_SALES = 0.15;
/** A big town takes more of what is made in it: the share added for each hundred thousand people, and the most. */
const LOCAL_PER_100K = 0.12;
const LOCAL_MAX = 0.55;
/** A market is not worth shipping to when the freight takes more than this share of the price. */
const FREIGHT_CEILING = 0.45;
/** Stuff is not worth bringing in when the freight costs more than this share of its price. */
const INPUT_CEILING = 1;
/** Dollars a ton for each mile a herd is driven overland, with what it loses on the trail. */
const DRIVE_COST = 0.012;
/** What the stage and the wagons take of the price of a precious cargo. */
const WAGON_COST = 0.1;
/** Local sales fetch less than the city markets. */
const LOCAL_PRICE = 0.85;
/** A notional haul by boat, in miles, and its charge against the railroads'. */
const WATER_HAUL = 200;
const WATER_RATE = 0.35;
/** Each other works of the same kind you run takes this much off the price, from flooding the market. */
const GLUT = 0.025;
/** Wages paid at a works with nothing to sell, against full work: the hands are laid off, not the foremen. */
const IDLE_WAGES = 0.4;

export function countryOf(scenarioId: string): Country {
  return isMania(scenarioId) ? 'gb' : 'us';
}

/** The year steel replaces iron in the rolling mills. */
export function steelYear(scenarioId: string): number {
  return isMania(scenarioId) ? 1860 : 1867;
}

/** What a works is called in this year and country. */
export function worksLabel(kind: WorksKind, year: number, scenarioId: string): string {
  if (kind === 'rollingmill' && year >= steelYear(scenarioId)) return 'Bessemer steel works';
  if (kind === 'textile' && countryOf(scenarioId) === 'us') return 'Woollen and cotton mill';
  if (kind === 'stockfarm' && countryOf(scenarioId) === 'gb') return 'Grazing farm';
  if (kind === 'distillery' && countryOf(scenarioId) === 'gb') return 'Distillery and maltings';
  return WORKS_SPECS[kind].label;
}

/** Steel fetches more than iron. */
function priceFactor(kind: WorksKind, year: number, scenarioId: string): number {
  return kind === 'rollingmill' && year >= steelYear(scenarioId) ? 1.25 : 1;
}

/** Whether a game of this scenario, in this year, can have this kind of works anywhere. */
export function kindOpen(kind: WorksKind, scenarioId: string, year: number): boolean {
  const s = WORKS_SPECS[kind];
  if (s.countries && !s.countries.includes(countryOf(scenarioId))) return false;
  if (s.from && year < s.from) return false;
  return true;
}

/** The kinds of works this game can have now, somewhere on its map. */
export function kindsOnMap(state: Pick<RailGameState, 'scenarioId' | 'year'>, network: Network): WorksKind[] {
  const country = countryOf(state.scenarioId);
  return WORKS_KINDS.filter((k) => kindOpen(k, state.scenarioId, state.year) && network.scenario.cities.some((c) => WORKS_SPECS[k].site(c, country, state.scenarioId)));
}

/** Why this kind of works cannot go in this city now, or null if it can. */
export function siteProblemFor(state: Pick<RailGameState, 'scenarioId' | 'year'>, network: Network, kind: WorksKind, cityId: string): string | null {
  const s = WORKS_SPECS[kind];
  const city = network.cities.get(cityId);
  if (!city) return 'No such place.';
  if (!kindOpen(kind, state.scenarioId, state.year)) return s.from && state.year < s.from ? `Not before ${s.from}.` : 'Not in this country.';
  if (!s.site(city, countryOf(state.scenarioId), state.scenarioId)) return s.siteWhy;
  for (const input of s.inputs ?? []) {
    if (!supplierFor(network, cityId, input)) return `No ${input.label.toLowerCase()} to be had here, nor by rail from anywhere that sells it.`;
  }
  return null;
}

/** The works you run, open or building. */
export function worksOf(state: Pick<RailGameState, 'industries'>): Works[] {
  return state.industries ?? [];
}

/** What it costs to found a small works of this kind now. */
export function foundingCost(state: Pick<RailGameState, 'costLevel'>, kind: WorksKind): number {
  return Math.round((WORKS_SPECS[kind].cost * state.costLevel) / 1000) * 1000;
}

/** What it costs to enlarge a works to the next size, or null at the largest. */
export function expandCost(state: Pick<RailGameState, 'costLevel'>, w: Works): number | null {
  if (w.size >= SIZES.length - 1) return null;
  return Math.round((WORKS_SPECS[w.kind].cost * state.costLevel * (SIZES[w.size + 1]!.scale - SIZES[w.size]!.scale) * 0.9) / 1000) * 1000;
}

export function foundProblem(state: RailGameState, network: Network, kind: WorksKind, cityId: string): string | null {
  if (state.finished) return 'The game is over.';
  const site = siteProblemFor(state, network, kind, cityId);
  if (site) return site;
  if (worksOf(state).some((w) => w.kind === kind && w.city === cityId)) return 'You already run one here: enlarge it instead.';
  if (foundingCost(state, kind) > state.cash) return 'You have not the cash.';
  return null;
}

export function expandProblem(state: RailGameState, id: number): string | null {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 'No such works.';
  if (w.building > 0) return 'It is not open yet.';
  if (w.expanding) return 'The new plant is still going up.';
  const cost = expandCost(state, w);
  if (cost === null) return 'It is as large as works of its kind get.';
  if (cost > state.cash) return 'You have not the cash.';
  return null;
}

/** A pseudo-random draw from the game's seed and a works' number, so founding stays a pure step. */
function luckDraw(state: RailGameState, id: number): number {
  return nextRandom((state.seed * 7919 + id * 104_729 + state.year * 12 + state.month) >>> 0)[0];
}

/** Found a works. Mutates the state; returns false if it cannot be done. */
export function foundWorks(state: RailGameState, network: Network, kind: WorksKind, cityId: string, name?: string): boolean {
  if (foundProblem(state, network, kind, cityId)) return false;
  const s = WORKS_SPECS[kind];
  const cost = foundingCost(state, kind);
  const id = (state.nextWorks ?? 1);
  state.nextWorks = id + 1;
  const [lo, hi] = s.luck ?? [1, 1];
  const yieldK = lo + (hi - lo) * luckDraw(state, id);
  const city = network.cities.get(cityId)!;
  state.cash -= cost;
  (state.industries ??= []).push({
    id, kind, city: cityId,
    name: (name?.trim() || `${city.name} ${worksLabel(kind, state.year, state.scenarioId)}`).slice(0, 48),
    size: 0, building: s.months, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: Math.round(yieldK * 100) / 100, invested: cost, founded: [state.year, state.month], books: [], paid: 0,
  });
  return true;
}

export function expandWorks(state: RailGameState, id: number): boolean {
  if (expandProblem(state, id)) return false;
  const w = state.industries!.find((x) => x.id === id)!;
  const cost = expandCost(state, w)!;
  state.cash -= cost;
  w.invested += cost;
  w.expanding = EXPAND_MONTHS;
  return true;
}

/** What a works would fetch from a buyer: its plant, and a few years of what it earns. */
export function worksValue(w: Works): number {
  if (w.building > 0) return Math.round(w.invested * 0.85);
  const recent = w.books.slice(-12);
  const yearly = recent.length ? (recent.reduce((s, b) => s + b.net, 0) * 12) / recent.length : 0;
  return Math.round(Math.max(w.invested * 0.35, w.invested * 0.55 + 4 * yearly));
}

/** A buyer pays a little under what it is worth. */
export const SALE_DISCOUNT = 0.9;

export function sellWorks(state: RailGameState, id: number): number {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 0;
  const got = Math.round(worksValue(w) * SALE_DISCOUNT);
  state.cash += got;
  state.industries = state.industries!.filter((x) => x.id !== id);
  return got;
}

export function industriesWorth(state: Pick<RailGameState, 'industries'>): number {
  return worksOf(state).reduce((s, w) => s + worksValue(w), 0);
}

// ---- Markets, suppliers and carriage ----

interface Market {
  to: string;
  weight: number;
  routes: Route[];
}

const marketCache = new WeakMap<Network, Map<string, Market[]>>();
/** How many towns a works sells to. */
const MARKETS = 5;

/** The towns that buy what a works in this city ships, with their share, the nearest and largest first. */
export function marketsFor(network: Network, cityId: string, freight: Freight): Market[] {
  let book = marketCache.get(network);
  if (!book) marketCache.set(network, (book = new Map()));
  const k = `${cityId}|${freight}`;
  const hit = book.get(k);
  if (hit) return hit;
  const out: Market[] = [];
  if (network.edges.get(cityId)?.length) {
    const miles = milesFrom(network, cityId);
    const cand: { to: string; weight: number }[] = [];
    for (const c of network.scenario.cities) {
      if (c.id === cityId) continue;
      const i = cityNumber(network, c.id);
      const m = i === undefined ? Infinity : miles[i]!;
      if (!Number.isFinite(m)) continue;
      const pull = draw(c, freight);
      if (pull > 0) cand.push({ to: c.id, weight: pull * Math.pow(Math.max(m, 40), -0.6) });
    }
    cand.sort((a, b) => b.weight - a.weight);
    for (const c of cand) {
      if (out.length >= MARKETS) break;
      const routes = candidateRoutes(network, cityId, c.to);
      if (routes.length) out.push({ ...c, routes });
    }
    const total = out.reduce((s, m) => s + m.weight, 0);
    for (const m of out) m.weight /= total;
  }
  book.set(k, out);
  return out;
}

/** Where a works puts its product on the cars: its own town, or a railhead its herds can be driven to. */
function railhead(network: Network, cityId: string, drive?: number): { city: string; miles: number } | null {
  if (network.edges.get(cityId)?.length) return { city: cityId, miles: 0 };
  if (!drive) return null;
  const here = network.cities.get(cityId)!;
  let best: { city: string; miles: number } | null = null;
  for (const c of network.scenario.cities) {
    if (!network.edges.get(c.id)?.length) continue;
    const m = pointMiles([here.lon, here.lat], [c.lon, c.lat]) * 1.15;
    if (m <= drive && (!best || m < best.miles)) best = { city: c.id, miles: m };
  }
  return best;
}

interface Supplier {
  city: string;
  routes: Route[];
}

const supplyCache = new WeakMap<Network, Map<string, Supplier | null>>();

/** The nearest town that sells an input to a works here: the town itself if it has it. */
function supplierFor(network: Network, cityId: string, input: InputSpec): Supplier | null {
  let book = supplyCache.get(network);
  if (!book) supplyCache.set(network, (book = new Map()));
  const k = `${cityId}|${input.label}`;
  if (book.has(k)) return book.get(k)!;
  let best: Supplier | null = null;
  const here = network.cities.get(cityId);
  if (here && input.from(here)) best = { city: cityId, routes: [] };
  else if (network.edges.get(cityId)?.length) {
    const miles = milesFrom(network, cityId);
    let near = Infinity;
    let at = '';
    for (const c of network.scenario.cities) {
      if (c.id === cityId || !input.from(c)) continue;
      const i = cityNumber(network, c.id);
      const m = i === undefined ? Infinity : miles[i]!;
      if (m < near) { near = m; at = c.id; }
    }
    if (at) {
      const routes = candidateRoutes(network, at, cityId);
      if (routes.length) best = { city: at, routes };
    }
  }
  book.set(k, best);
  return best;
}

/** What a shipper pays a ton over a route: each road's tapered rate for its miles, and the handling between roads. */
export function chargePerTon(network: Network, route: Route, freight: Freight, rates: Rates): number {
  const taper = haulTaper(route.miles);
  let c = 0;
  for (const leg of route.legs) {
    const rr = network.railroads.get(leg.railroad)!;
    c += (leg.miles * BASE_RATE[freight] * (rates[rr.id] ?? rr.rateIndex ?? 1) * taper) / 100;
  }
  return c + route.interchanges.length * INTERCHANGE_COST + route.gaugeBreaks.length * GAUGE_BREAK_COST;
}

/** How a works' freight divides across the routes to one town: by price, or over your own roads first. */
function routeShares(network: Network, routes: Route[], freight: Freight, rates: Rates, rule: ShippingRule, mine: (id: string) => boolean): RouteOption[] {
  if (rule === 'own') {
    const cheapest = Math.min(...routes.map((r) => chargePerTon(network, r, freight, rates)));
    let best: Route | null = null;
    let bestMiles = 0;
    for (const r of routes) {
      if (chargePerTon(network, r, freight, rates) > cheapest * 1.6) continue;
      const own = r.legs.reduce((s, l) => s + (mine(l.railroad) ? l.miles : 0), 0);
      if (own > bestMiles) { bestMiles = own; best = r; }
    }
    if (best) return [{ route: best, share: 1 }];
  }
  return shareRoutes(network, routes, freight, rates);
}

export interface WorksPlan {
  /** Tons it can make this month, and how many it sells. */
  capacity: number;
  tons: number;
  revenue: number;
  freight: number;
  inputs: number;
  wages: number;
  upkeep: number;
  net: number;
  /** Price a ton in the markets now. */
  price: number;
  /** The month's rail shipments, out and in, for the traffic. */
  shipments: Shipment[];
  /** Tons out by each way. */
  byRail: number;
  byWater: number;
  local: number;
  /** Where its product goes, by town, with the average charge a ton. */
  markets: { to: string; share: number; charge: number }[];
  /** Where its stuff comes from. */
  suppliers: { label: string; city: string; charge: number }[];
  /** Railroads that carry for it, by dollars paid this month. */
  carriers: Record<string, number>;
  /** Why it is making nothing, or selling little, if it is. */
  idle?: string;
  /** Where its herds are driven to meet the railroad. */
  drive?: { to: string; miles: number };
}

export interface PlanContext {
  network: Network;
  rates: Rates;
  economy: number;
  costLevel: number;
  year: number;
  month: number;
  scenarioId: string;
  mine: (railroad: string) => boolean;
  /** Other works of each kind you run, for the glut. */
  others: Partial<Record<WorksKind, number>>;
}

export function planContext(state: RailGameState, world: Pick<World, 'network'>): PlanContext {
  const rates: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) rates[id] = c.rateIndex;
  const others: Partial<Record<WorksKind, number>> = {};
  for (const w of worksOf(state)) if (w.building <= 0) others[w.kind] = (others[w.kind] ?? 0) + SIZES[w.size]!.scale;
  return {
    network: world.network, rates, economy: state.economy, costLevel: state.costLevel, year: state.year, month: state.month, scenarioId: state.scenarioId,
    mine: (id) => state.companies[id]?.controller === PLAYER, others,
  };
}

/** The price a ton of a works' product fetches now. */
export function marketPrice(ctx: Pick<PlanContext, 'economy' | 'costLevel' | 'year' | 'scenarioId' | 'others'>, kind: WorksKind, scale = 0): number {
  const s = WORKS_SPECS[kind];
  const glut = Math.max(0, (ctx.others[kind] ?? 0) - scale);
  return s.price * ctx.costLevel * priceFactor(kind, ctx.year, ctx.scenarioId) * Math.max(0.2, 1 + s.swing * (ctx.economy - 1)) * Math.max(0.7, 1 - GLUT * glut);
}

type PlanWorks = Pick<Works, 'kind' | 'city' | 'size' | 'output' | 'wages' | 'shipping' | 'yield' | 'strike' | 'invested' | 'building'>;

/** One month of a works: what it makes and sells, what it pays, and the freight it puts on the railroads. */
export function planWorks(ctx: PlanContext, w: PlanWorks): WorksPlan {
  const s = WORKS_SPECS[w.kind];
  const { network } = ctx;
  const city = network.cities.get(w.city)!;
  const scale = SIZES[w.size]!.scale;
  const lever = OUTPUT_LEVELS[w.output];
  const pay = WAGE_LEVELS[w.wages];
  const price = marketPrice(ctx, w.kind, scale);
  const plan: WorksPlan = { capacity: 0, tons: 0, revenue: 0, freight: 0, inputs: 0, wages: 0, upkeep: (w.invested * UPKEEP) / 12, net: 0, price, shipments: [], byRail: 0, byWater: 0, local: 0, markets: [], suppliers: [], carriers: {} };
  const fullWages = (s.labor * scale * ctx.costLevel * pay.cost) / 12;
  if (w.building > 0) {
    plan.upkeep = 0;
    plan.idle = `Opens in ${w.building} month${w.building === 1 ? '' : 's'}.`;
    return plan;
  }
  if (w.strike && w.strike > 0) {
    plan.wages = fullWages * OUTPUT_LEVELS.shut.wages;
    plan.net = -plan.wages - plan.upkeep;
    plan.idle = 'The hands are out on strike.';
    return plan;
  }
  const capacity = (s.output * scale * lever.output * pay.output * w.yield) / 12;
  plan.capacity = capacity;
  const open = isMania(ctx.scenarioId) || waterOpen(ctx.month);

  if (s.trade) {
    // Wharves handle what the town's railroads bring to the water, and the boats while they run.
    const roads = railroadsAt(network, w.city).length;
    const boats = open ? 1 : city.port === 'sea' ? 0.8 : 0.15;
    const tons = capacity * Math.sqrt(Math.min(city.population, 400_000) / 30_000) * (0.4 + 0.6 * Math.min(roads, 4) / 2) * boats * ctx.economy;
    plan.tons = Math.min(tons, capacity * 2);
    plan.local = plan.tons;
    plan.revenue = plan.tons * price;
    plan.wages = fullWages * lever.wages * (IDLE_WAGES + (1 - IDLE_WAGES) * Math.min(1, plan.tons / Math.max(capacity, 1)));
    plan.net = plan.revenue - plan.wages - plan.upkeep;
    if (!roads) plan.idle = 'No railroad reaches the wharves yet: they handle only the river trade.';
    return plan;
  }

  // Inputs: from the town itself, or by rail from the nearest that sells them.
  const supplies: { input: InputSpec; supplier: Supplier; options: RouteOption[]; charge: number }[] = [];
  for (const input of s.inputs ?? []) {
    const supplier = supplierFor(network, w.city, input);
    if (!supplier) {
      plan.wages = fullWages * lever.wages * IDLE_WAGES;
      plan.net = -plan.wages - plan.upkeep;
      plan.idle = `No ${input.label.toLowerCase()} can be had.`;
      return plan;
    }
    const options = supplier.routes.length ? routeShares(network, supplier.routes, input.freight, ctx.rates, w.shipping, ctx.mine) : [];
    const charge = options.reduce((t, o) => t + o.share * chargePerTon(network, o.route, input.freight, ctx.rates), 0);
    if (charge > input.price * ctx.costLevel * INPUT_CEILING) {
      plan.wages = fullWages * lever.wages * IDLE_WAGES;
      plan.net = -plan.wages - plan.upkeep;
      plan.idle = `${input.label} costs too much to bring from ${network.cities.get(supplier.city)?.name ?? supplier.city}: the freight is more than the stuff.`;
      plan.suppliers.push({ label: input.label, city: supplier.city, charge });
      return plan;
    }
    supplies.push({ input, supplier, options, charge });
    plan.suppliers.push({ label: input.label, city: supplier.city, charge });
  }

  // Sales: the town and its wagons, the boats in open season, and the railroads for the rest.
  // A ranch with no railroad drives its herds to the nearest railhead within reach.
  const head = railhead(network, w.city, s.drive);
  const driveCost = head && head.miles > 0 ? head.miles * DRIVE_COST * ctx.costLevel : 0;
  const markets: { m: Market; options: RouteOption[]; charge: number; weight: number }[] = [];
  if (head) {
    for (const m of marketsFor(network, head.city, s.freight)) {
      const options = routeShares(network, m.routes, s.freight, ctx.rates, w.shipping, ctx.mine);
      const charge = options.reduce((t, o) => t + o.share * chargePerTon(network, o.route, s.freight, ctx.rates), 0) + driveCost;
      // Freight that eats most of the price is not worth sending: the works sells nearer home.
      const netback = price - charge;
      if (netback < price * (1 - FREIGHT_CEILING)) continue;
      markets.push({ m, options, charge, weight: m.weight * netback });
    }
    const total = markets.reduce((t, x) => t + x.weight, 0);
    for (const x of markets) x.weight /= total;
  }
  const water = (!!city.water || !!city.port) && open ? WATER_SHARE[s.freight] : 0;
  const localShare = Math.min(LOCAL_MAX, LOCAL_SALES + (LOCAL_PER_100K * city.population) / 100_000);
  const railShare = markets.length ? (1 - localShare) * (1 - water) : 0;
  const waterShare = (1 - localShare) * water;
  const wagonShare = !markets.length && s.wagon ? 1 - localShare - waterShare : 0;
  const tons = capacity * Math.min(1, localShare + railShare + waterShare + wagonShare);
  plan.tons = tons;
  plan.local = capacity * (localShare + wagonShare);
  plan.byWater = capacity * waterShare;
  plan.byRail = capacity * railShare;
  if (!markets.length) {
    const why = !network.edges.get(w.city)?.length ? (s.drive ? 'No railhead within a drive of the range' : 'No railroad reaches it') : 'No market within reach pays the freight';
    plan.idle = s.wagon ? `${why}: the stage and the wagons carry it, at a price.` : water ? `${why}: it sells what the town and the boats can take.` : `${why}: it sells only what the town and the wagons can take.`;
  }

  plan.revenue = capacity * localShare * price * LOCAL_PRICE + capacity * wagonShare * price * (1 - WAGON_COST) + (plan.byWater + plan.byRail) * price;
  // Water carriage, charged on a notional haul.
  const waterCharge = (WATER_HAUL * BASE_RATE[s.freight] * WATER_RATE) / 100;
  plan.freight += plan.byWater * waterCharge;
  for (const { m, options, charge, weight } of markets) {
    const v = plan.byRail * weight;
    for (const o of options) {
      for (const leg of o.route.legs) {
        const rr = network.railroads.get(leg.railroad)!;
        const part = (o.share * v * leg.miles * BASE_RATE[s.freight] * (ctx.rates[rr.id] ?? rr.rateIndex ?? 1) * haulTaper(o.route.miles)) / 100;
        plan.carriers[rr.id] = (plan.carriers[rr.id] ?? 0) + part;
      }
    }
    plan.freight += v * charge;
    plan.markets.push({ to: m.to, share: weight, charge });
    if (v > 0) plan.shipments.push({ from: head!.city, to: m.to, freight: s.freight, volume: v, options });
  }
  if (head && head.city !== w.city) plan.drive = { to: head.city, miles: Math.round(head.miles) };
  plan.inputs += tons * s.supplies * ctx.costLevel;
  for (const sp of supplies) {
    const need = tons * sp.input.per;
    plan.inputs += need * sp.input.price * ctx.costLevel * Math.max(0.5, 1 + 0.5 * (ctx.economy - 1));
    plan.freight += need * sp.charge;
    for (const o of sp.options) {
      for (const leg of o.route.legs) {
        const rr = network.railroads.get(leg.railroad)!;
        plan.carriers[rr.id] = (plan.carriers[rr.id] ?? 0) + (o.share * need * leg.miles * BASE_RATE[sp.input.freight] * (ctx.rates[rr.id] ?? rr.rateIndex ?? 1) * haulTaper(o.route.miles)) / 100;
      }
    }
    if (sp.options.length && need > 0) plan.shipments.push({ from: sp.supplier.city, to: w.city, freight: sp.input.freight, volume: need, options: sp.options });
  }
  const used = capacity > 0 ? tons / capacity : 0;
  plan.wages = fullWages * lever.wages * (w.output === 'shut' ? 1 : IDLE_WAGES + (1 - IDLE_WAGES) * used);
  plan.net = plan.revenue - plan.freight - plan.inputs - plan.wages - plan.upkeep;
  return plan;
}

/** What a new small works here would earn in a year as things stand, at full work and the going wage. */
export function estimateYear(state: RailGameState, world: Pick<World, 'network'>, kind: WorksKind, cityId: string): { net: number; revenue: number; railShare: number; cost: number } {
  const ctx = planContext(state, world);
  const cost = foundingCost(state, kind);
  const s = WORKS_SPECS[kind];
  const mid = s.luck ? (s.luck[0] + s.luck[1]) / 2 : 1;
  let net = 0;
  let revenue = 0;
  let rail = 0;
  let made = 0;
  // A spring month and a winter one, for the boats.
  for (const month of [3, 7]) {
    const p = planWorks({ ...ctx, month }, { kind, city: cityId, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: mid, invested: cost, building: 0 });
    net += p.net * 6;
    revenue += p.revenue * 6;
    rail += p.byRail;
    made += p.tons;
  }
  return { net: Math.round(net), revenue: Math.round(revenue), railShare: made ? rail / made : 0, cost };
}

/** Every rail shipment your works make this month, for the traffic. */
export function industryShipments(state: RailGameState, world: Pick<World, 'network'>): Shipment[] {
  const list = worksOf(state);
  if (!list.length) return [];
  const ctx = planContext(state, world);
  return list.flatMap((w) => planWorks(ctx, w).shipments);
}

/** The month's work at each of your works: accounts kept, profits paid to you, strikes, exhausted seams. Mutates the state. */
export function industryMonth(state: RailGameState, world: Pick<World, 'network'>, rng: Rng, news: RailNews[]): void {
  const list = worksOf(state);
  if (!list.length) return;
  const ctx = planContext(state, world);
  for (const w of list) {
    const label = worksLabel(w.kind, state.year, state.scenarioId);
    if (w.building > 0) {
      w.building -= 1;
      if (w.building === 0) news.push({ kind: 'personal', tab: 'construction', text: `${w.name} opens for business at ${world.network.cities.get(w.city)?.name ?? w.city}.` });
      continue;
    }
    const p = planWorks(ctx, w);
    const book: WorksMonth = {
      year: state.year, month: state.month, tons: Math.round(p.tons), revenue: Math.round(p.revenue), freight: Math.round(p.freight),
      inputs: Math.round(p.inputs), wages: Math.round(p.wages), upkeep: Math.round(p.upkeep), net: Math.round(p.net),
    };
    w.books.push(book);
    if (w.books.length > BOOK_MONTHS) w.books.splice(0, w.books.length - BOOK_MONTHS);
    state.cash += book.net;
    w.paid += book.net;
    if (w.expanding) {
      w.expanding -= 1;
      if (w.expanding <= 0) {
        delete w.expanding;
        w.size = Math.min(SIZES.length - 1, w.size + 1);
        news.push({ kind: 'personal', tab: 'construction', text: `The new plant at ${w.name} is finished: it is now a ${SIZES[w.size]!.label.toLowerCase()} ${label.toLowerCase()}.` });
      }
    }
    if (w.strike && w.strike > 0) {
      w.strike -= 1;
      if (w.strike === 0) {
        delete w.strike;
        news.push({ kind: 'personal', tab: 'construction', text: `The hands at ${w.name} go back to work.` });
      }
    } else if (w.output !== 'shut') {
      const risk = WAGE_LEVELS[w.wages].strike * (w.output === 'push' ? 1.8 : 1) * (state.economy > 1.02 ? 1.4 : 1);
      if (risk > 0 && rng.chance(risk)) {
        w.strike = 1 + Math.floor(rng.next() * 3);
        news.push({ kind: 'personal', tab: 'construction', text: `The hands at ${w.name} strike for better pay and walk out. ${w.wages === 'low' ? 'Paying the going rate would bring fewer such troubles.' : ''}`.trim() });
      }
    }
    const s = WORKS_SPECS[w.kind];
    if (s.decline && w.output !== 'shut') {
      const before = w.yield;
      w.yield = Math.max(0.05, w.yield * (1 - s.decline * OUTPUT_LEVELS[w.output].output));
      if (before >= 0.3 && w.yield < 0.3) news.push({ kind: 'personal', tab: 'construction', text: `${w.name} is giving out: what is left is poor stuff and costly to get. Sell it while it still earns, or shut it.` });
    }
  }
}

/** Each works' wages and output lever, set by the owner. */
export function setLevers(state: RailGameState, id: number, levers: { output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule }): boolean {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return false;
  if (levers.output) w.output = levers.output;
  if (levers.wages) w.wages = levers.wages;
  if (levers.shipping) w.shipping = levers.shipping;
  return true;
}
