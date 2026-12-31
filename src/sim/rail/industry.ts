import { nextRandom, type Rng } from '../rng';
import { eraOf, isBritain, isPacific, isSouth, inNation, nationOf, type Nation, isGermany, isWorldMap, isJapan } from './era';
import { cottonTown } from './cotton';
import { noteIncome, noteSales, type Sales } from './yearbook';
import { cityNumber, milesFrom, railroadsAt, roadIn, type Network } from './network';
import { isBeyond, onMapCities } from './edgeTowns';
import { ratesUnder, sharesUnder, termsOf, type ShipTerms } from './freightTerms';
import { haulTaper, type Shipment } from './operations';
import { pointMiles } from './towns';
import { coin } from './money';
import { BASE_RATE, candidateRoutes, draw, GAUGE_BREAK_COST, INTERCHANGE_COST, shareRoutes, WATER_SHARE, riversOpen, waterOpen, type Rates, type RouteOption } from './traffic';
import { wageAt } from './regionWages';
import { openShare } from './winter';
import type { City, Freight, Route } from './types';
import { PLAYER } from './control';
import { markPrice, type RailGameState, type RailNews, type World } from './railGame';
import type { Find } from './resources';
import { siteCost, type SiteCost } from './worksSite';
import { ironFreight, worksMarkets, type Good, type WorksMarkets } from './regionMarkets';
import { railIndex } from './railPrice';
import { corpAccidentFactor, corpClaimFactor, corpCostFactor, corpManagerPay, corpMoraleShift, corpOfficeCost, corpSalesFactor, corpStaffSaving, headPay, refitHeads, staffed, type CorpPost } from './corpOfficers';
import { companiesOf, companyOf, fundsFor, hasCompanies, logCompany, shortOf, spendFor, startCompany, worksIn, yourPart, type IndustryCo, type Shareholding } from './worksCompany';
import type { Executive } from './executives';
import { cartelTerms, newcomerTerms, type CartelId, type CartelTerms } from './syndicate';
import { hasPlant, improvementOf, midLabel, improvementsFor, isOut, plantEffect, plantPrice, plantShare, standardPlant, type Improvement } from './worksPlant';

// Industrial works of your own: mines, mills, ranches, refineries and wharves.
//
// A works sits in a town. What it makes goes by rail to the towns that want
// it, by the same pull the traffic model uses, and the works pays the
// railroads' charges to get it there; those tons run over the roads like any
// other freight, so a colliery fills a railroad's coal cars. A town no track
// reaches sells only what the wagons and, in open season, the boats can take.
// Mills and refineries buy their stuff from the nearest town that has it, at
// its price there and the freight on top. Prices follow the times, iron most
// of all, flour hardly at all. On maps with regional markets grain, coal and
// pig iron fetch what they fetch in the town they are sold in, and a mill pays
// what they cost where it buys them. Flour and whiskey follow the grain of the
// town they are sold in, and rails the country's iron.
//
// The owner has a few levers: how hard to run it, what to pay the hands, and
// whether its freight goes the cheapest way or over his own roads first.
//
// A works is a company in its own right, run the way the railroads were run.
// It can sell mortgage bonds on its plant and must meet the coupons whatever
// the trade does. Its hands have a temper that the hours, the company store,
// the care taken over their lives and the owner's line on their lodge all
// move; a bitter works turns out less, strikes and has its accidents. Works
// of yours that make what another of yours needs can feed it, coal to the
// furnace and pig iron to the rolling mill, an integrated system. And a works
// that makes what a railroad uses, coal for the engines, rails, ties or
// ballast, can sign a contract to supply a road for years at a fixed price.

export type WorksKind =
  | 'colliery' | 'furnace' | 'sawmill' | 'oilwells' | 'saltworks' | 'quarry' | 'ranch' | 'stockfarm' | 'farm' | 'mine'
  | 'flourmill' | 'packing' | 'rollingmill' | 'refinery' | 'textile' | 'distillery' | 'wharves'
  | 'phosphate' | 'tobacco' | 'resort';

export type OutputLevel = 'shut' | 'half' | 'full' | 'push';
export type WageLevel = 'low' | 'fair' | 'high';
export type ShippingRule = 'cheapest' | 'own';
export type HoursRule = 'long' | 'usual' | 'short';
export type SafetyRule = 'skimp' | 'ordinary' | 'careful';
export type UnionStance = 'fight' | 'tolerate' | 'recognize';
/** Where a works buys its stuff: wherever it lands cheapest, from your own works unless they cost a tenth more, or always from your own works. */
export type SupplyRule = 'cheapest' | 'prefer' | 'own';

/** How much more costly, landed, your own works' stuff may be than the cheapest market before a works buys in the market instead. */
export const SUPPLY_MARGIN: Record<SupplyRule, number> = { cheapest: 1, prefer: 1.1, own: Infinity };
/** What a railroad buys that a works can sell it under contract. */
export type ContractGood = 'fuel' | 'rails' | 'ties' | 'ballast';

/** A mortgage bond on a works' plant. */
export interface WorksBond {
  id: number;
  amount: number;
  /** A year. */
  rate: number;
  /** The month it falls due, counted as year * 12 + month - 1. */
  due: number;
  issued: [number, number];
}

/** What each kind of works delivers a railroad under contract. */
export const CONTRACT_GOODS_OF: Partial<Record<WorksKind, ContractGood>> = { colliery: 'fuel', rollingmill: 'rails', sawmill: 'ties', quarry: 'ballast' };

/** A contract to supply a railroad with something it uses, at a fixed price for a term of years. */
export interface SupplyContract {
  id: number;
  railroad: string;
  good: ContractGood;
  /** Tons a year. */
  tons: number;
  /** Dollars a ton, delivered on the road's line. */
  price: number;
  /** The month it runs out, counted as year * 12 + month - 1. */
  until: number;
  signed: [number, number];
}

/** Where in the world a game is set, for the industries it can have. */
type Country = Nation;

interface InputSpec {
  /** What it is, in a few words. */
  label: string;
  /** Kinds of works of yours that make it, and can feed a works that needs it. */
  own?: WorksKind[];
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
  /** What its output is counted in, where that is not tons. */
  unit?: 'guest';
  /** What the map marks it with, among the marks it already draws. */
  mark: 'oil' | 'coal' | 'iron' | 'lumber' | 'salt' | 'stockyards' | 'manufactures' | 'port' | 'grain' | 'livestock' | 'phosphate' | 'tobacco' | 'resort';
}

const PLAINS = new Set(['Kansas', 'Nebraska', 'Texas', 'Colorado', 'Wyoming', 'Dakota', 'Dakota Territory', 'Montana', 'Indian Territory', 'New Mexico']);
const LODES = new Set(['Nevada', 'Colorado', 'California', 'Montana', 'Idaho', 'Utah', 'Arizona']);
const FARMING = new Set(['Indiana', 'Ohio', 'Illinois', 'Iowa', 'Missouri', 'Kentucky', 'Michigan', 'Wisconsin', 'Minnesota', 'Kansas', 'Nebraska', 'Dakota', 'Dakota Territory', 'New York', 'Pennsylvania', 'California', 'Oregon']);
/** Farming country: the farm states, and on a map of the wider world any town that ships grain or stock. */
const farming = (c: City, scenarioId: string) => (isWorldMap(scenarioId) ? !!(c.ships?.grain || c.ships?.livestock) : FARMING.has(c.state));

const ships = (c: City, f: Freight, at = 1) => (c.ships?.[f] ?? 0) >= at;
const grainCountry = (c: City) => ships(c, 'grain', 5) || (c.draws?.grain ?? 0) > 0;
/** Coal at hand. Birmingham alone has the coal and the ore both in sight of its furnaces. */
const coalCountry = (c: City) => c.industry === 'coal' || ships(c, 'coal', 40) || (c.id === 'birmingham' && c.industry === 'iron');
/** Where raw cotton is sold: the ports, and in the South the towns of the cotton country too. */
/** Families come down from the hills to the Southern mills for this share of the Northern wage. */
const MILL_HANDS = 0.7;
const cottonMarket = (c: City) => c.port === 'sea' || (isSouth(eraOf()) && cottonTown(c));
const cattleCountry = (c: City) => c.industry === 'stockyards' || ships(c, 'livestock', 5);

export const WORKS_SPECS: Record<WorksKind, WorksSpec> = {
  colliery: {
    label: 'Colliery', product: 'coal', freight: 'coal', mark: 'coal',
    blurb: 'Shafts and a tipple over a coal seam. Coal is cheap and heavy, so it pays only where a railroad carries it to the cities and the mills.',
    output: 40_000, price: 4.6, swing: 1, supplies: 1.5, labor: 52_000, cost: 130_000, months: 8, luck: [0.8, 1.25],
    site: coalCountry, siteWhy: 'No coal seam here.',
  },
  furnace: {
    label: 'Iron furnace', product: 'pig iron', freight: 'merchandise', mark: 'iron',
    blurb: 'A blast furnace on the local ore, burning coal. Iron fetches a fine price in good times and nothing in a slump.',
    output: 5_000, price: 36, swing: 1.6, supplies: 2, labor: 70_000, cost: 190_000, months: 10,
    inputs: [{ label: 'Coal', own: ['colliery'], freight: 'coal', per: 2, price: 2.2, from: coalCountry }],
    site: (c) => c.industry === 'iron' || (c.industry === 'coal' && !!c.hilly), siteWhy: 'No iron ore here. Furnaces go where the ore is, in the iron towns and the hill coal country.',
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
    blurb: 'Derricks over the oil pool. A rich well pays for itself in a season, but they all run dry in time, and the price of crude is wild.',
    output: 6_000, price: 20, swing: 1.4, supplies: 1, labor: 22_000, cost: 70_000, months: 3, from: 1859, decline: 0.012, luck: [0.4, 2.2],
    site: (c) => c.industry === 'oil', siteWhy: 'There is no oil here.', countries: ['us'],
  },
  saltworks: {
    label: 'Salt works', product: 'salt', freight: 'merchandise', mark: 'salt',
    blurb: 'Brine wells and boiling sheds. Salt is wanted everywhere for curing meat, and the price hardly moves.',
    output: 9_000, price: 12.5, swing: 0.4, supplies: 1, labor: 28_000, cost: 65_000, months: 5,
    inputs: [{ label: 'Coal', own: ['colliery'], freight: 'coal', per: 0.5, price: 2.2, from: coalCountry }],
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
    blurb: 'Longhorns on the open range, driven to the railhead and shipped east to the packers. Cheap to start, it lives on its railroad.',
    output: 3_000, price: 38, swing: 0.8, supplies: 11, labor: 34_000, cost: 65_000, months: 4, drive: 320,
    site: (c, country, id) => country === 'us' && !!c.west && (PLAINS.has(c.state) || (isWorldMap(id) && !!c.ships?.livestock) || c.industry === 'stockyards') && c.population < 20_000, siteWhy: 'Ranches belong on the western plains.',
    countries: ['us'],
  },
  stockfarm: {
    label: 'Stock farm', product: 'hogs and cattle', freight: 'livestock', mark: 'livestock',
    blurb: 'Feeding hogs and steers on the corn around a country town, for the packing houses.',
    output: 1_600, price: 52, swing: 0.6, supplies: 24, labor: 26_000, cost: 50_000, months: 6,
    site: (c, country, id) => c.population < 25_000 && !c.hilly && (country !== 'us' || farming(c, id)), siteWhy: 'Stock farms want open farming country around a small town.',
  },
  farm: {
    label: 'Grain farm', product: 'wheat and corn', freight: 'grain', mark: 'grain',
    blurb: 'Thousands of acres under the plow with hired gangs and reapers. Grain is the railroads\' greatest freight, and it moves after the harvest.',
    output: 7_000, price: 22, swing: 0.7, supplies: 6.5, labor: 66_000, cost: 90_000, months: 9,
    site: (c, country, id) => country === 'us' && c.population < 15_000 && !c.hilly && farming(c, id), siteWhy: 'Grain farms want the open prairie around a small town.',
    countries: ['us'],
  },
  mine: {
    label: 'Silver and gold mine', product: 'ore and bullion', freight: 'merchandise', mark: 'iron',
    blurb: 'A lode in the mountains. Most pay little, but one in a few is a bonanza. Every lode gives out in the end.',
    output: 400, price: 300, swing: 0.1, supplies: 80, labor: 80_000, cost: 145_000, months: 8, decline: 0.006, luck: [0.3, 2.6], wagon: true,
    site: (c, country, id) => country === 'us' && isPacific(id) && !!c.hilly && LODES.has(c.state), siteWhy: 'No lode here. Try the mountain towns of the West.',
    countries: ['us'],
  },
  flourmill: {
    label: 'Flour mill', product: 'flour', freight: 'grain', mark: 'grain',
    blurb: 'Millstones by the water or under steam, grinding the grain of the country around. The margin is thin and steady.',
    output: 10_000, price: 34, swing: 0.5, supplies: 2.5, labor: 30_000, cost: 90_000, months: 6,
    inputs: [{ label: 'Grain', own: ['farm'], freight: 'grain', per: 1.25, price: 19, from: grainCountry }],
    site: (c) => !!c.water || !!c.port || c.population >= 8_000, siteWhy: 'A mill wants water power or a town of some size.',
  },
  packing: {
    label: 'Packing house', product: 'barreled pork and beef', freight: 'merchandise', mark: 'stockyards',
    blurb: 'Killing floors and smoke houses by the stockyards. It buys stock by the trainload and ships meat east.',
    output: 2_400, price: 150, swing: 0.6, supplies: 17, labor: 52_000, cost: 145_000, months: 7,
    inputs: [{ label: 'Livestock', own: ['ranch', 'stockfarm'], freight: 'livestock', per: 1.8, price: 50, from: cattleCountry }],
    site: (c) => c.industry === 'stockyards' || c.population >= 12_000, siteWhy: 'Packers go to the stockyards or a city of some size.',
  },
  rollingmill: {
    label: 'Rolling mill', product: 'rails and bar iron', freight: 'merchandise', mark: 'iron',
    blurb: 'Puddling furnaces and rolls, turning pig iron into rails, bar and plate. Every new railroad is a customer, and every panic empties the order book.',
    output: 3_000, price: 90, swing: 1.6, supplies: 4, labor: 70_000, cost: 255_000, months: 10,
    inputs: [
      { label: 'Pig iron', own: ['furnace'], freight: 'merchandise', per: 1.15, price: 30, from: (c) => c.industry === 'iron' },
      { label: 'Coal', own: ['colliery'], freight: 'coal', per: 2, price: 2.2, from: coalCountry },
    ],
    site: (c) => c.industry === 'iron' || c.population >= 25_000, siteWhy: 'A rolling mill wants an iron town or a city.',
  },
  refinery: {
    label: 'Oil refinery', product: 'kerosene', freight: 'merchandise', mark: 'oil',
    blurb: 'Stills turning crude into kerosene for the lamps of the world. It buys crude from the oil country, and the nearer and cheaper the railroad, the fatter the margin.',
    output: 5_000, price: 52, swing: 0.9, supplies: 3, labor: 34_000, cost: 110_000, months: 5, from: 1862,
    inputs: [{ label: 'Crude oil', own: ['oilwells'], freight: 'merchandise', per: 1.2, price: 20, from: (c) => c.industry === 'oil' }],
    site: (c) => c.industry === 'oil' || c.population >= 25_000, siteWhy: 'A refinery wants the oil country or a city.', countries: ['us'],
  },
  textile: {
    label: 'Cotton mill', product: 'cloth', freight: 'merchandise', mark: 'manufactures',
    blurb: 'Spindles and power looms. Raw cotton comes in from the ports and cloth goes out to every town.',
    output: 1_500, price: 240, swing: 0.8, supplies: 2, labor: 90_000, cost: 190_000, months: 9,
    inputs: [{ label: 'Raw cotton', freight: 'merchandise', per: 1.1, price: 130, from: cottonMarket }],
    site: (c, country) => c.industry === 'mills' || (c.population >= 8_000 && (country !== 'us' || (!c.west && (!!c.water || !!c.port)))), siteWhy: 'A mill wants a manufacturing town with water power, in the East or in Britain.',
  },
  distillery: {
    label: 'Distillery', product: 'whiskey', freight: 'merchandise', mark: 'manufactures',
    blurb: 'Mash tubs and stills, turning the farmers\' corn into whiskey, which pays its way to market where the grain would not.',
    output: 1_800, price: 120, swing: 0.4, supplies: 39, labor: 30_000, cost: 80_000, months: 5,
    inputs: [{ label: 'Grain', own: ['farm'], freight: 'grain', per: 2.4, price: 19, from: grainCountry }],
    site: (c) => c.population >= 1_500 && c.population < 120_000, siteWhy: 'A distillery wants a country town.',
  },
  wharves: {
    label: 'Wharves and warehouses', product: 'tons handled', freight: 'merchandise', mark: 'port',
    blurb: 'Piers, sheds and an elevator where the railroads meet the boats. It earns on every ton that changes hands here, more for every railroad that reaches the water.',
    output: 60_000, price: 0.5, swing: 0.9, supplies: 0, labor: 24_000, cost: 110_000, months: 6, trade: true,
    site: (c) => !!c.port, siteWhy: 'Wharves need a harbor or a landing.',
  },
  phosphate: {
    label: 'Phosphate works', product: 'fertilizer', freight: 'merchandise', mark: 'phosphate',
    blurb: 'Pits or river dredges, a grinding mill and acid chambers. The worn cotton fields take all it can make, and they buy most when cotton is high.',
    output: 6_000, price: 24, swing: 0.7, supplies: 7, labor: 44_000, cost: 90_000, months: 6, from: 1867,
    site: (c) => c.industry === 'phosphate', siteWhy: 'There is no phosphate here.', countries: ['us'],
  },
  tobacco: {
    label: 'Tobacco factory', product: 'plug and smoking tobacco', freight: 'merchandise', mark: 'tobacco',
    blurb: 'Drying lofts, presses and long tables of stemmers and rollers. The bright leaf comes in by wagon from the farms around, and people chew and smoke in good times and bad.',
    output: 700, price: 430, swing: 0.3, supplies: 230, labor: 85_000, cost: 125_000, months: 6,
    site: (c) => c.industry === 'tobacco', siteWhy: 'A tobacco factory wants a tobacco town.', countries: ['us'],
  },
  resort: {
    label: 'Resort hotel', product: 'guests', unit: 'guest', freight: 'passengers', mark: 'resort',
    blurb: 'Three hundred rooms, an orchestra and a string of palms. The guests come from the Northern cities by rail and pay handsomely, until a panic keeps them home. They come only where the cars will bring them.',
    output: 5_000, price: 78, swing: 1.4, supplies: 26, labor: 95_000, cost: 260_000, months: 14,
    site: (c) => c.industry === 'resort', siteWhy: 'No one of fashion comes here yet.', countries: ['us'],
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
  push: { label: 'Push it', output: 1.25, wages: 1.45, tip: 'Night shifts and overtime give a quarter more output for nearly half again the wages. For a boom.' },
};

export const WAGE_LEVELS: Record<WageLevel, { label: string; cost: number; output: number; strike: number; tip: string }> = {
  low: { label: 'Low', cost: 0.82, output: 0.93, strike: 0.035, tip: 'Pay a fifth less. The hands work slower, and they may walk out.' },
  fair: { label: 'Going rate', cost: 1, output: 1, strike: 0.006, tip: 'Pay what the trade pays.' },
  high: { label: 'High', cost: 1.18, output: 1.06, strike: 0, tip: 'Pay above the trade and you get the best hands, and they work harder and stay.' },
};

export const SHIPPING_RULES: Record<ShippingRule, { label: string; tip: string }> = {
  cheapest: { label: 'Cheapest way', tip: 'Ship by whichever road charges least. The works keeps the most.' },
  own: { label: 'Our roads first', tip: 'Route the freight over the railroads you run wherever they offer a way, even at a more costly rate. The works pays more, and your roads earn it.' },
};

// ---- The hands ----

/** A works' hands start content enough, and drift toward what the owner's rules make of them. */
export const MORALE_START = 0.6;
/** The share of the way to where the rules point that the hands' temper moves each month. */
const MORALE_DRIFT = 0.15;
/** Output gained or lost for each point of temper above or below the start. */
const MORALE_OUTPUT = 0.2;

export const HOURS_RULES: Record<HoursRule, { label: string; output: number; morale: number; danger: number; tip: string }> = {
  long: { label: 'Dawn to dark', output: 1.08, morale: -0.14, danger: 1.25, tip: 'Twelve hours and more, six days a week, at the same day\'s pay. More out of every hand, tired men get hurt, and they hate it.' },
  usual: { label: 'The usual day', output: 1, morale: 0, danger: 1, tip: 'The hours the trade works, ten or eleven a day.' },
  short: { label: 'Short hours', output: 0.91, morale: 0.12, danger: 0.85, tip: 'Eight or nine hours for the same day\'s pay, as the labor reformers ask. Less made, but the hands are loyal and careful.' },
};

export const STORE_RULES: Record<'no' | 'yes', { label: string; wages: number; morale: number; tip: string }> = {
  no: { label: 'Cash wages', wages: 1, morale: 0, tip: 'Pay in cash and let the hands live where they like.' },
  yes: { label: 'Company houses and store', wages: 0.94, morale: -0.1, tip: 'Rent them the company\'s houses and pay partly in scrip good only at the company store. Its markup and the rents claw back about a sixteenth of the wage bill. The hands call it the truck system and hate it.' },
};

export const SAFETY_RULES: Record<SafetyRule, { label: string; upkeep: number; danger: number; morale: number; tip: string }> = {
  skimp: { label: 'Skimp', upkeep: 0.85, danger: 2.2, morale: -0.08, tip: 'Cut the timbering, the ventilation and the guards on the machinery. Upkeep falls by a sixth, but accidents come twice as often, and a coroner\'s jury may name you.' },
  ordinary: { label: 'Ordinary care', upkeep: 1, danger: 1, morale: 0, tip: 'What the trade does.' },
  careful: { label: 'Every care', upkeep: 1.2, danger: 0.35, morale: 0.08, tip: 'Safety lamps, fans, fenced shafting and an inspector of your own. A fifth more upkeep, and accidents become rare.' },
};

export const UNION_STANCES: Record<UnionStance, { label: string; tip: string }> = {
  fight: { label: 'Break it', tip: 'Discharge the leaders, blacklist the members and bring in hired guards and strikebreakers when they walk. Strikes are short, but the hands are bitter and the papers notice.' },
  tolerate: { label: 'Ignore it', tip: 'Neither treat with the lodge nor fight it. It calls strikes when it can win them.' },
  recognize: { label: 'Recognize it', tip: 'Treat with the lodge over pay and grievances. A twentieth more on the wage bill, but the hands are content and seldom strike.' },
};
/** What recognising the lodge adds to the wage bill. */
const UNION_WAGES = 1.05;
/** Monthly odds that bitter hands form a lodge, for each point of temper under the line. */
const LODGE_LINE = 0.45;
const LODGE_ODDS = 0.12;
/** How often a works of each kind has an accident in a month, at ordinary care. */
const DANGER: Partial<Record<WorksKind, number>> = {
  colliery: 0.02, mine: 0.02, furnace: 0.012, rollingmill: 0.012, oilwells: 0.01, refinery: 0.01, sawmill: 0.008, quarry: 0.008,
};
const DANGER_ELSE = 0.003;

/** The hands' temper, 0 to 1. */
export function moraleOf(w: Pick<Works, 'morale'>): number {
  return w.morale ?? MORALE_START;
}

/** Where the owner's rules are taking the hands' temper. */
export function moraleTarget(w: Pick<Works, 'wages' | 'hours' | 'store' | 'safety' | 'union' | 'lodge'> & Partial<Pick<Works, 'officers'>>): number {
  const wage = w.wages === 'low' ? -0.15 : w.wages === 'high' ? 0.12 : 0;
  const lodge = !w.lodge ? 0 : w.union === 'recognize' ? 0.12 : w.union === 'fight' ? -0.1 : 0;
  const t = MORALE_START + wage + HOURS_RULES[w.hours ?? 'usual'].morale + STORE_RULES[w.store ? 'yes' : 'no'].morale + SAFETY_RULES[w.safety ?? 'ordinary'].morale + lodge + corpMoraleShift(w);
  return Math.max(0.05, Math.min(0.95, t));
}

/** A few words for the hands' temper. */
export function moraleWord(m: number): string {
  return m >= 0.75 ? 'loyal' : m >= 0.55 ? 'content' : m >= 0.4 ? 'grumbling' : m >= 0.25 ? 'sullen' : 'bitter';
}

/** Monthly odds that the hands walk out. */
export function strikeOdds(w: Pick<Works, 'wages' | 'hours' | 'store' | 'safety' | 'union' | 'lodge' | 'morale' | 'output'>, economy: number): number {
  const m = moraleOf(w);
  let risk = 0.04 * (1 - m) * (1 - m);
  if (w.lodge) risk *= w.union === 'recognize' ? 0.4 : w.union === 'fight' ? 1.3 : 1.5;
  return risk * (w.output === 'push' ? 1.8 : 1) * (economy > 1.02 ? 1.4 : 1);
}

/** Monthly odds of an accident at the works. */
export function accidentOdds(w: Pick<Works, 'kind' | 'safety' | 'hours' | 'output' | 'morale'> & Partial<Pick<Works, 'plant'>>): number {
  const base = DANGER[w.kind] ?? DANGER_ELSE;
  const tired = HOURS_RULES[w.hours ?? 'usual'].danger * (w.output === 'push' ? 1.4 : 1);
  const careless = 1 + Math.max(0, 0.5 - moraleOf(w));
  return base * SAFETY_RULES[w.safety ?? 'ordinary'].danger * tired * careless * plantEffect(w.kind, w.plant).danger;
}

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
  /** Coupons on the works' bonds. */
  interest?: number;
  /** Of the revenue, sold to railroads under contract and to your own works. */
  contracted?: number;
  captive?: number;
  /** Paid to railroads for contract tons not delivered, and for accidents. */
  forfeits?: number;
  accidents?: number;
  /** The treasurer's and counsel's salaries, and what goes astray where an office is empty. */
  office?: number;
  net: number;
}

export interface Works {
  id: number;
  kind: WorksKind;
  city: string;
  name: string;
  /** The company it belongs to, on maps where works are companies. */
  co?: number;
  /** 0 to 3: small, middling, large, great. */
  size: number;
  /** Months until it opens. */
  building: number;
  /** Months until enlarged plant is ready. */
  expanding?: number;
  /** The improvements fitted to its plant, on maps where a works has them. */
  plant?: string[];
  /** The improvement being fitted, and the months it has to go. */
  fitting?: { item: string; months: number };
  /** Improvements its manager has already written to you about. */
  asked?: string[];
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
  /** Cleared since it opened, all told: paid out to you, or to its company where it has one. */
  paid: number;
  hours?: HoursRule;
  /** Company houses and store. */
  store?: boolean;
  safety?: SafetyRule;
  /** Your line on the hands' lodge, when they have one. */
  union?: UnionStance;
  /** Whether the hands have organised. */
  lodge?: boolean;
  /** The hands' temper, 0 to 1; missing means the start. */
  morale?: number;
  /** Accidents since it opened. */
  accidents?: number;
  /** Buy its stuff from your own works first. */
  supply?: SupplyRule;
  bonds?: WorksBond[];
  contracts?: SupplyContract[];
  /** Its treasurer and counsel. */
  officers?: Partial<Record<CorpPost, Executive>>;
  /** Set once its officers' pay is on the company's scale (old saves paid them 40% of a railroad's). */
  officerPay?: number;
  /** Bought from the town's own men: the hands who already lived in the town when it changed hands. */
  localHands?: number;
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
/** Other men's works glut your markets at this share of what yours of the same size would. */
export const RIVAL_GLUT = 0.5;
/** A hand's pay a year, in the money the works' wage bills count in. */
const PAY_A_YEAR = 450;
/** People who come to a town with each hand at its works: his family, and the storekeepers and teamsters who live off the payroll. */
export const PEOPLE_PER_HAND = 5;

/** Hands a works employs, on its size and how hard it runs: none while it is building. */
export function handsOf(w: Pick<Works, 'kind' | 'size' | 'output' | 'building'> & Partial<Pick<Works, 'plant'>>): number {
  if (w.building > 0) return 0;
  return Math.round((WORKS_SPECS[w.kind].labor * SIZES[w.size]!.scale * OUTPUT_LEVELS[w.output].wages * plantEffect(w.kind, w.plant).hands) / PAY_A_YEAR);
}

/**
 * The part of a works its town did not have before, 0 to 1. A works that was
 * the town's own is already in the town's trade and the region's tons, so on
 * maps with regional markets only what has been added to it counts there
 * again, whoever owns it now.
 */
export function addedPart(w: Pick<Works, 'kind' | 'size' | 'localHands'> & Partial<Pick<Works, 'plant'>>, scenarioId: string): number {
  if (!w.localHands || !hasCompanies(scenarioId)) return 1;
  return Math.max(0, 1 - w.localHands / Math.max(1, handsOf({ kind: w.kind, size: w.size, output: 'full', building: 0, plant: w.plant })));
}

/** Shipments cut to the part that is new to the traffic. */
export function addedShipments(list: Shipment[], part: number): Shipment[] {
  return part >= 1 ? list : part <= 0 ? [] : list.map((s) => ({ ...s, volume: s.volume * part }));
}

export function countryOf(scenarioId: string): Country {
  return nationOf(scenarioId);
}

/** The year steel replaces iron in the rolling mills. */
export function steelYear(scenarioId: string): number {
  // Krupp blew the first Bessemer steel in Germany in 1862, and sold rails of it from 1864.
  return inNation(scenarioId, 1867, 1860, 1864, 1901);
}

/** What some of them are called in Japan. */
const JAPANESE_LABELS: Partial<Record<WorksKind, string>> = { distillery: 'Sake brewery', textile: 'Cotton spinning mill', stockfarm: 'Horse and cattle ranch' };

/** What a works is called in this year and country. Where plant is bought piece by piece, a rolling mill makes steel only once it has the converters. */
export function worksLabel(kind: WorksKind, year: number, scenarioId: string, plant?: string[]): string {
  if (kind === 'rollingmill' && (hasPlant(scenarioId) ? plant?.includes('bessemer') : year >= steelYear(scenarioId))) return 'Bessemer steel works';
  if (kind === 'textile' && countryOf(scenarioId) === 'us') return 'Woolen and cotton mill';
  if (kind === 'stockfarm' && countryOf(scenarioId) === 'gb') return 'Grazing farm';
  if (kind === 'distillery' && countryOf(scenarioId) === 'gb') return 'Distillery and maltings';
  if (kind === 'distillery' && countryOf(scenarioId) === 'de') return 'Schnapps distillery';
  if (countryOf(scenarioId) === 'jp' && JAPANESE_LABELS[kind]) return JAPANESE_LABELS[kind]!;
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

/** What the state knows of a town now: its people, and the strikes found there. */
type TownBook = Pick<RailGameState, 'scenarioId' | 'year'> & { cityGrowth?: RailGameState['cityGrowth']; finds?: Find[] };

/**
 * A town as a man founding works sees it now: its people as they are, not as
 * they were when the game opened, and any strike of coal or oil found there,
 * your own secret ones too unless `secrets` is false.
 */
export function cityNow(state: Omit<TownBook, 'scenarioId' | 'year'>, city: City, secrets = true): City {
  const found = state.finds?.find((f) => f.city === city.id && (secrets || f.secretUntil === undefined));
  const i = state.cityGrowth?.index[city.id] ?? 1;
  const people = Math.round(city.population * i);
  if ((!found || city.industry) && people === city.population) return city;
  return { ...city, population: people, ...(found && !city.industry ? { industry: found.industry } : {}) };
}

/** The kinds of works this game can have now, somewhere on its map. */
export function kindsOnMap(state: TownBook, network: Network): WorksKind[] {
  const country = countryOf(state.scenarioId);
  return WORKS_KINDS.filter((k) => kindOpen(k, state.scenarioId, state.year) && network.scenario.cities.some((c) => WORKS_SPECS[k].site(cityNow(state, c), country, state.scenarioId)));
}

/** Why this kind of works cannot go in this city now, or null if it can. Others than you do not know your secret strikes. */
export function siteProblemFor(state: TownBook, network: Network, kind: WorksKind, cityId: string, secrets = true): string | null {
  const s = WORKS_SPECS[kind];
  const at = network.cities.get(cityId);
  if (!at) return 'No such place.';
  const city = cityNow(state, at, secrets);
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

/** What it costs to found a small works of this kind now, at a well-placed town: the site moves it up or down. */
export function foundingCost(state: Pick<RailGameState, 'costLevel'>, kind: WorksKind): number {
  return Math.round((WORKS_SPECS[kind].cost * state.costLevel) / 1000) * 1000;
}

/** What a small works of this kind costs in this town now, part by part, with the reasons. */
export function siteCostOf(state: RailGameState, network: Network, kind: WorksKind, cityId: string, scale = 1): SiteCost {
  return siteCost(state, network, kind, cityId, WORKS_SPECS[kind].cost, scale);
}

/** The plant a works founded here now is built with. */
const plantNow = (state: RailGameState, kind: WorksKind): string[] => standardPlant(kind, state.scenarioId, state.year, state.month);

/** What it costs to found a small works of this kind in this town now, with the plant every new works has or with this. */
export function foundingCostAt(state: RailGameState, network: Network, kind: WorksKind, cityId: string, plant = plantNow(state, kind)): number {
  return siteCostOf(state, network, kind, cityId).total + plantCost(state, network, kind, cityId, plantShare(kind, plant), 1);
}

/** What it costs to enlarge a works to the next size, or null at the largest. The new plant is priced for its town. */
export function expandCost(state: RailGameState, w: Works, network: Network): number | null {
  if (w.size >= SIZES.length - 1) return null;
  const step = (SIZES[w.size + 1]!.scale - SIZES[w.size]!.scale) * 0.9;
  return siteCostOf(state, network, w.kind, w.city, step).total + plantCost(state, network, w.kind, w.city, plantShare(w.kind, w.plant), step);
}

/** What improvements cost here, for this share of the price of the works' plant: the machinery and the hands to set it up, but no ground. */
export function plantCost(state: RailGameState, network: Network, kind: WorksKind, cityId: string, share: number, scale: number): number {
  if (!share) return 0;
  const site = siteCostOf(state, network, kind, cityId, scale);
  const land = site.lines.find((l) => l.key === 'land');
  return Math.round((share * (site.total - (land?.amount ?? 0)) * (site.usual / Math.max(1, site.usual - (land?.usual ?? 0)))) / 1000) * 1000;
}

/** What it costs to fit an improvement to a works of this size here now. Big plant costs a little less for its size. */
export function improveCost(state: RailGameState, network: Network, w: Pick<Works, 'kind' | 'city' | 'size'>, i: Improvement): number {
  return plantCost(state, network, w.kind, w.city, i.share, 1 + (SIZES[w.size]!.scale - 1) * 0.9);
}

export function improveProblem(state: RailGameState, id: number, item: string, network: Network): string | null {
  const w = worksOf(state).find((x) => x.id === id);
  const i = w && improvementsFor(w.kind, state.scenarioId).find((x) => x.id === item);
  if (!w || !i) return 'No such works.';
  if (w.plant?.includes(item)) return 'It has this already.';
  if (!isOut(i, state.year, state.month)) return 'It is not to be had yet.';
  if (w.fitting) return w.fitting.item === item ? 'It is being fitted now.' : 'One improvement is fitted at a time.';
  if (w.expanding) return 'Wait until the works is enlarged.';
  if (improveCost(state, network, w, i) > fundsFor(state, w)) return shortOf(state, w);
  return null;
}

/** Buy an improvement for a works. It keeps working while the new plant goes in. */
export function improveWorks(state: RailGameState, id: number, item: string, network: Network): boolean {
  if (improveProblem(state, id, item, network)) return false;
  const w = state.industries!.find((x) => x.id === id)!;
  const i = improvementOf(w.kind, item, state.scenarioId)!;
  const cost = improveCost(state, network, w, i);
  spendFor(state, w, cost);
  w.invested += cost;
  w.fitting = { item, months: i.months };
  return true;
}

/** A month's work on the improvement being fitted. */
function fitMonth(w: Works, scenarioId: string, news: RailNews[]): void {
  if (!w.fitting) return;
  w.fitting.months -= 1;
  if (w.fitting.months > 0) return;
  const i = improvementOf(w.kind, w.fitting.item, scenarioId);
  delete w.fitting;
  if (!i) return;
  (w.plant ??= []).push(i.id);
  if (i.yield) w.yield = Math.round(w.yield * i.yield * 1000) / 1000;
  news.push({ kind: 'personal', tab: 'industry', text: i.id === 'bessemer' ? `${w.name} blows its first heat of Bessemer steel. Its rails are steel from now on.` : `The new plant at ${w.name} is at work. It now has ${midLabel(i)}.` });
}

/** How a new works is to be owned, on maps where works are companies: by a company you have already, out of its treasury, or by a new one with others taking part of its shares. */
export interface Ownership {
  co?: number;
  /** Your part of a new company's shares, over a half and up to all of them. */
  stake?: number;
}

export function foundProblem(state: RailGameState, network: Network, kind: WorksKind, cityId: string, own: Ownership = {}): string | null {
  if (state.finished) return 'The game is over.';
  const site = siteProblemFor(state, network, kind, cityId);
  if (site) return site;
  if (worksOf(state).some((w) => w.kind === kind && w.city === cityId)) return 'You already run one here. Enlarge it instead.';
  const cost = foundingCostAt(state, network, kind, cityId);
  if (hasCompanies(state.scenarioId) && own.co !== undefined) {
    return ownerProblem(state, own) ?? (cost > fundsFor(state, own) ? shortOf(state, own) : null);
  }
  if (cost * (own.stake ?? 1) > state.cash) return 'You have not the cash.';
  return null;
}

export function expandProblem(state: RailGameState, id: number, network: Network): string | null {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 'No such works.';
  if (w.building > 0) return 'It is not open yet.';
  if (w.expanding) return 'The new plant is still going up.';
  if (w.fitting) return 'Wait until its new plant is fitted.';
  const cost = expandCost(state, w, network);
  if (cost === null) return 'It is as large as works of its kind get.';
  if (cost > fundsFor(state, w)) return shortOf(state, w);
  return null;
}

/** A pseudo-random draw from the game's seed and a works' number, so founding stays a pure step. */
function luckDraw(state: RailGameState, id: number): number {
  return nextRandom((state.seed * 7919 + id * 104_729 + state.year * 12 + state.month) >>> 0)[0];
}

/** Found a works. Mutates the state; returns false if it cannot be done. */
export function foundWorks(state: RailGameState, network: Network, kind: WorksKind, cityId: string, name?: string, own: Ownership = {}): boolean {
  if (foundProblem(state, network, kind, cityId, own)) return false;
  const s = WORKS_SPECS[kind];
  const cost = foundingCostAt(state, network, kind, cityId);
  const id = (state.nextWorks ?? 1);
  state.nextWorks = id + 1;
  const [lo, hi] = s.luck ?? [1, 1];
  const yieldK = lo + (hi - lo) * luckDraw(state, id);
  const city = network.cities.get(cityId)!;
  const called = (name?.trim() || `${city.name} ${worksLabel(kind, state.year, state.scenarioId)}`).slice(0, 48);
  takeIn(state, {
    id, kind, city: cityId, name: called,
    size: 0, building: s.months, output: 'full', wages: 'fair', shipping: 'cheapest',
    yield: Math.round(yieldK * 100) / 100, invested: cost, founded: [state.year, state.month], books: [], paid: 0, ...(hasPlant(state.scenarioId) ? { plant: plantNow(state, kind) } : {}),
  }, cost, own, `Founds ${called} at ${city.name} for ${coin(cost)}.`);
  return true;
}

/** Take a works that is founded or bought, and pay for it: out of the company it joins, or as the capital of a new one. Where works are not companies you pay for it yourself. Mutates the state. */
export function takeIn(state: RailGameState, w: Works, cost: number, own: Ownership, log: string): void {
  const list = (state.industries ??= []);
  if (!hasCompanies(state.scenarioId)) {
    state.cash -= cost;
    list.push(w);
    return;
  }
  let co = companyOf(state, own);
  if (co) {
    co.treasury -= cost;
    const before = headPay(worksIn(state, co.id));
    list.push({ ...w, co: co.id });
    refitHeads(co, before, headPay(worksIn(state, co.id)));
  } else {
    co = startCompany(state, w.name, cost, own.stake ?? 1);
    state.cash -= Math.round(cost * yourPart(co));
    list.push({ ...w, co: co.id });
  }
  logCompany(co, state, log);
}

/** Why a company cannot take on a works, before its price is asked. */
export const ownerProblem = (state: RailGameState, own: Ownership): string | null => (own.co !== undefined && !companyOf(state, own) ? 'No such company.' : null);

export function expandWorks(state: RailGameState, id: number, network: Network): boolean {
  if (expandProblem(state, id, network)) return false;
  const w = state.industries!.find((x) => x.id === id)!;
  const cost = expandCost(state, w, network)!;
  spendFor(state, w, cost);
  w.invested += cost;
  w.expanding = EXPAND_MONTHS;
  return true;
}

/** What a works earns in a year before its coupons, on its last year of books. */
export function earningsBeforeInterest(w: Pick<Works, 'books'>): number {
  const recent = w.books.slice(-12);
  return recent.length ? (recent.reduce((s, b) => s + b.net + (b.interest ?? 0), 0) * 12) / recent.length : 0;
}

/** What a works' earnings must cover of its coupons before the holders renew the bonds it cannot pay, in ordinary times and in a panic. */
const RENEW_COVER = 1.3;
const RENEW_COVER_PANIC = 2;
/** What the holders of bonds past due add to the rate, and how long they renew them for. */
const RENEW_RATE = 0.02;
const RENEW_MONTHS = 60;
/** The part they must have back where the works does not earn enough. */
const RENEW_CALLED = 0.5;
/** Months ahead you are told of bonds the holders would not renew in full. */
const DUE_NOTICE = 12;

/** What the holders of a bond would want in cash if a works could not pay it when it fell due. Only where works belong to companies are they so hard. */
export function calledOf(state: Pick<RailGameState, 'scenarioId' | 'creditCrunch'>, w: Pick<Works, 'books' | 'bonds'>, b: WorksBond): number {
  if (!hasCompanies(state.scenarioId)) return 0;
  const coupons = (w.bonds ?? []).reduce((s, x) => s + x.amount * (x.rate + (x.id === b.id ? RENEW_RATE : 0)), 0);
  return earningsBeforeInterest(w) >= coupons * (state.creditCrunch > 0 ? RENEW_COVER_PANIC : RENEW_COVER) ? 0 : Math.round(b.amount * RENEW_CALLED);
}

/** Renew a bond a works cannot pay, for five years at a stiffer rate, less what the holders will have back now. Mutates the bond; returns that sum, for the caller to pay. */
export function renewBond(state: Pick<RailGameState, 'scenarioId' | 'creditCrunch' | 'year' | 'month'>, w: Pick<Works, 'books' | 'bonds'>, b: WorksBond): number {
  const called = calledOf(state, w, b);
  b.amount -= called;
  b.due = monthIndex(state.year, state.month) + RENEW_MONTHS;
  b.rate = Math.round((b.rate + RENEW_RATE) * 10000) / 10000;
  return called;
}

/** What a works would fetch from a buyer, before its bonds: its plant, and a few years of what it earns. */
export function worksValue(w: Works): number {
  if (w.building > 0) return Math.round(w.invested * 0.85);
  return Math.round(Math.max(w.invested * 0.35, w.invested * 0.55 + 4 * earningsBeforeInterest(w)));
}

/** The works' bonds outstanding. */
export function worksDebt(w: Pick<Works, 'bonds'>): number {
  return (w.bonds ?? []).reduce((s, b) => s + b.amount, 0);
}

/** The coupons on a works' bonds, a month. */
export function worksInterest(w: Pick<Works, 'bonds'>): number {
  return (w.bonds ?? []).reduce((s, b) => s + (b.amount * b.rate) / 12, 0);
}

/** A buyer pays a little under what it is worth. */
export const SALE_DISCOUNT = 0.9;

/** What a buyer pays you: the works, less the bonds he takes over. */
export function salePrice(w: Works): number {
  return Math.round(worksValue(w) * SALE_DISCOUNT - worksDebt(w));
}

/** The company that goes with a works when it is sold: one with no other works. */
export function companySoldWith(state: RailGameState, w: Works): IndustryCo | undefined {
  const co = companyOf(state, w);
  return co && worksIn(state, co.id).length === 1 ? co : undefined;
}

/** What selling a works brings: to its company's treasury if it has others, or to the shareholders, with whatever is in the treasury, if the company goes with it. */
export function saleProceeds(state: RailGameState, w: Works): number {
  return salePrice(w) + (companySoldWith(state, w)?.treasury ?? 0);
}

export function sellProblem(state: RailGameState, id: number): string | null {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return 'No such works.';
  const got = saleProceeds(state, w);
  if (companyOf(state, w) && !companySoldWith(state, w)) return got < 0 && companyOf(state, w)!.treasury < -got ? `Its bonds are more than a buyer would pay, and the treasury has not the ${coin(-got)} to be rid of it.` : null;
  if (got < 0 && state.cash < -got) return `Its bonds are more than a buyer would pay, so you would have to put up ${coin(-got)} to be rid of it.`;
  return null;
}

export function sellWorks(state: RailGameState, id: number): number {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w || sellProblem(state, id)) return 0;
  const got = saleProceeds(state, w);
  const co = companyOf(state, w);
  if (co && !companySoldWith(state, w)) {
    co.treasury += got;
    logCompany(co, state, `Sells ${w.name} for ${coin(got)}.`);
  } else {
    // The other shareholders take their part of what is left, and none of what is owed.
    state.cash += co && got > 0 ? Math.round(got * yourPart(co)) : got;
    if (co) state.industryCos = companiesOf(state).filter((c) => c !== co);
  }
  state.industries = state.industries!.filter((x) => x.id !== id);
  return got;
}

/** What a company is worth to its shareholders: its treasury, and its works at what they would fetch less their bonds. */
export function companyWorth(state: Pick<RailGameState, 'industries' | 'industryCos' | 'rivalWorks'>, co: IndustryCo): number {
  return co.treasury + worksIn(state, co.id).reduce((s, w) => s + worksValue(w) - worksDebt(w), 0);
}

/** What your shares in a firm count for: the price on the Exchange where it is listed, else your part of what it is worth. */
export function stakeWorth(f: Shareholding & { shares?: number; mine?: number }, worth: number): number {
  return f.quote ? (f.mine ?? 0) * markPrice({ shares: f.shares ?? 1, price: f.quote.price, ...(f.quote.tape ? { tape: f.quote.tape } : {}) }) : worth * yourPart(f);
}

/** Your works, at what they would fetch less their bonds: your part of each company, and all of any you own yourself. */
export function industriesWorth(state: Pick<RailGameState, 'industries' | 'industryCos'>): number {
  return worksOf(state).filter((w) => !companyOf(state, w)).reduce((s, w) => s + worksValue(w) - worksDebt(w), 0)
    + companiesOf(state).reduce((s, c) => s + stakeWorth(c, companyWorth(state, c)), 0);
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
  for (const c of onMapCities(network.scenario.cities)) {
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
    const rr = roadIn(network, leg.railroad)!;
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
  /** Coupons on its bonds this month. */
  interest: number;
  /** Paid to railroads for contract tons it could not deliver. */
  forfeits: number;
  net: number;
  /** Price a ton in the markets now. */
  price: number;
  /** The month's rail shipments, out and in, for the traffic. */
  shipments: Shipment[];
  /** Tons out by each way. */
  byRail: number;
  byWater: number;
  local: number;
  /** Where its product goes, by town, with the average charge a ton and what a ton fetches there. */
  markets: { to: string; share: number; charge: number; price: number }[];
  /** Where its stuff comes from: a town's market, or a works of yours. */
  suppliers: { label: string; city: string; charge: number; works?: number; tons?: number; price?: number }[];
  /** Sold to your own works this month. */
  captive: { works: number; label: string; tons: number; revenue: number }[];
  /** Delivered to railroads under contract this month. */
  contracts: { id: number; railroad: string; tons: number; short: number; revenue: number; charge: number; forfeit: number }[];
  /** Railroads that carry for it, by dollars paid this month. */
  carriers: Record<string, number>;
  /** Tons it could have sold this month but for its quota. */
  held?: number;
  /** Why it is making nothing, or selling little, if it is. */
  idle?: string;
  /** Where its herds are driven to meet the railroad. */
  drive?: { to: string; miles: number };
}

/** Stuff one works of yours sends another this month. */
export interface CaptiveSupply {
  /** The works that makes it. */
  from: number;
  city: string;
  label: string;
  tons: number;
  /** Dollars a ton, what the market would charge. */
  price: number;
  routes: Route[];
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
  /** What each works of yours gets from your other works, by its id. */
  captiveIn?: Map<number, CaptiveSupply[]>;
  /** What each works of yours sends your other works, by its id. */
  captiveOut?: Map<number, { works: number; label: string; tons: number; revenue: number }[]>;
  /** A town's people now, when the game keeps its growth; its people at the opening when missing. */
  people?: (city: string) => number;
  /** On maps with regional markets, what grain, coal and iron fetch in each town, and what they usually do for an estimate. */
  goods?: WorksMarkets;
  usualGoods?: WorksMarkets;
  /** What rails cost against the usual, where they follow the price of iron. */
  rails?: number;
  /** The going wage in a town against the country's usual, where the map keeps one. */
  wage?: (city: string) => number;
  /** The share of the month the boats run, 0 to 1. By the fixed season when missing. */
  water?: number;
  /** Germany's coal and steel syndicates: the price each works of yours gets against the open market, and the tons it may sell this month. */
  cartel?: Map<number, CartelTerms>;
  /** What the trusts add to the price of a trade's goods, 0.1 for a tenth (monopolies.ts). */
  lift?: Partial<Record<WorksKind, number>>;
  /** The private terms works ship on, by their numbers (freightTerms.ts). */
  terms?: Map<number, ShipTerms>;
}

/** The regional goods whose price a works lives by: what it makes, then what it buys. */
export function goodsOf(kind: WorksKind): Good[] {
  const made = GOOD_OF[kind];
  return [...new Set([...(made ? [made] : []), ...(WORKS_SPECS[kind].inputs ?? []).flatMap((i) => INPUT_GOOD[i.label] ?? [])])];
}

/** What each works makes that the regional markets trade, and how much of its stuff's price shows in the price of the rest. */
const GOOD_OF: Partial<Record<WorksKind, Good>> = { farm: 'grain', colliery: 'coal', furnace: 'iron' };
const GRAIN_IN: Partial<Record<WorksKind, number>> = { flourmill: 0.7, distillery: 0.4 };
const INPUT_GOOD: Record<string, Good> = { Grain: 'grain', Coal: 'coal', 'Pig iron': 'iron' };

/** The freight a works' product goes by: iron as itself where the map trades it. */
export function worksFreight(kind: WorksKind, scenarioId: string): Freight {
  return kind === 'furnace' || kind === 'rollingmill' ? ironFreight(scenarioId) : WORKS_SPECS[kind].freight;
}
const inputFreight = (input: InputSpec, scenarioId: string): Freight => (input.label === 'Pig iron' ? ironFreight(scenarioId) : input.freight);

/** The month counted from the year nought, for terms and due dates. */
export const monthIndex = (year: number, month: number) => year * 12 + month - 1;

export function planContext(state: RailGameState, world: Pick<World, 'network'>): PlanContext {
  const rates: Rates = {};
  for (const [id, c] of Object.entries(state.companies)) rates[id] = c.rateIndex;
  const others: Partial<Record<WorksKind, number>> = {};
  for (const w of worksOf(state)) if (w.building <= 0) others[w.kind] = (others[w.kind] ?? 0) + SIZES[w.size]!.scale * addedPart(w, state.scenarioId);
  // Other men's works crowd the same markets, though they sell through their own agents.
  for (const w of state.rivalWorks ?? []) if (w.building <= 0 && !w.local) others[w.kind] = (others[w.kind] ?? 0) + SIZES[w.size]!.scale * RIVAL_GLUT * addedPart(w, state.scenarioId);
  const ctx: PlanContext = {
    network: world.network, rates, economy: state.economy, costLevel: state.costLevel, year: state.year, month: state.month, scenarioId: state.scenarioId, water: openShare(state),
    mine: (id) => state.companies[id]?.controller === PLAYER, others,
    people: (id) => {
      const c = world.network.cities.get(id);
      return c ? c.population * (state.cityGrowth?.index[id] ?? 1) : 0;
    },
  };
  const goods = worksMarkets(state, world.network);
  if (goods) Object.assign(ctx, { goods, usualGoods: worksMarkets(state, world.network, true), rails: railIndex(state) });
  if (state.wages) ctx.wage = (city) => wageAt(state, city, world.network);
  const cartel = cartelTerms(state);
  if (cartel) ctx.cartel = cartel;
  if (state.trusts?.length) ctx.lift = trustLift(state);
  const terms = termsOf(state);
  if (terms) ctx.terms = terms;
  integrate(ctx, worksOf(state));
  return ctx;
}

/** What the trusts add to each trade's price. */
const trustLift = (state: Pick<RailGameState, 'trusts'>): Partial<Record<WorksKind, number>> => Object.fromEntries((state.trusts ?? []).map((t) => [t.kind, t.lift]));

/** What sets a works' prices. */
type PriceContext = Pick<PlanContext, 'economy' | 'costLevel' | 'year' | 'scenarioId' | 'goods' | 'rails' | 'lift'>;

/**
 * The price a ton of a works' product fetches now, in a town where one is
 * given. Grain, coal and pig iron fetch the regional market's price there,
 * which has the works' own output in it already, so there is no glut besides.
 */
export function marketPrice(ctx: PriceContext & Pick<PlanContext, 'others'>, kind: WorksKind, scale = 0, city?: string): number {
  const s = WORKS_SPECS[kind];
  const good = GOOD_OF[kind];
  const lift = 1 + (ctx.lift?.[kind] ?? 0);
  if (ctx.goods && good && city) return ctx.goods.price(good, city) * lift;
  const glut = Math.max(0, (ctx.others[kind] ?? 0) - scale);
  // Rails follow the iron market, which has the times in it.
  const times = kind === 'rollingmill' && ctx.rails !== undefined ? ctx.rails : Math.max(0.2, 1 + s.swing * (ctx.economy - 1));
  const grain = ctx.goods && city && GRAIN_IN[kind] ? 1 + GRAIN_IN[kind] * (ctx.goods.against('grain', city) - 1) : 1;
  return s.price * ctx.costLevel * priceFactor(kind, ctx.year, ctx.scenarioId) * times * grain * Math.max(0.7, 1 - GLUT * glut) * lift;
}

/**
 * What a railroad's purchasing agent counts the going price of a works'
 * product, delivered on its line: the city price, without any glut of yours,
 * less the dealer's margin and the haul a road buying in the market would
 * pay. Heavy cheap stuff loses most; rails, worth a great deal a ton, least.
 */
export const CONTRACT_BASIS: Partial<Record<WorksKind, number>> = { colliery: 0.8, quarry: 0.8, sawmill: 0.85, rollingmill: 0.95 };

export function contractMarket(ctx: PriceContext & Pick<PlanContext, 'month'>, kind: WorksKind, w?: Partial<Pick<Works, 'plant'>>): number {
  // Named for one works, it is the going price of what that works' plant can make: iron rails go for less than steel.
  return marketPrice({ ...ctx, others: {} }, kind) * (CONTRACT_BASIS[kind] ?? 1) * (w ? plantPrice(kind, ctx.scenarioId, w.plant, ctx.year, ctx.month) : 1);
}

/** What a ton of rails fetches at the mills now. */
export const railsPrice = (state: RailGameState): number => marketPrice({ economy: state.economy, costLevel: state.costLevel, year: state.year, scenarioId: state.scenarioId, others: {}, rails: railIndex(state), lift: trustLift(state) }, 'rollingmill');

/** What a ton of a works' stuff costs now in the town it is bought in. A mill buys at the pit, the furnace or the farm, for less than the city price. */
function inputPrice(ctx: Pick<PlanContext, 'economy' | 'costLevel' | 'goods' | 'lift'>, input: InputSpec, city: string): number {
  const good = INPUT_GOOD[input.label];
  if (ctx.goods && good) return input.price * ctx.costLevel * ctx.goods.against(good, city) * (1 + (ctx.lift?.[good === 'iron' ? 'furnace' : good === 'coal' ? 'colliery' : 'farm'] ?? 0));
  return input.price * ctx.costLevel * Math.max(0.5, 1 + 0.5 * (ctx.economy - 1));
}

type PlanWorks = Pick<Works, 'kind' | 'city' | 'size' | 'output' | 'wages' | 'shipping' | 'yield' | 'strike' | 'invested' | 'building'>
  & Partial<Pick<Works, 'id' | 'hours' | 'store' | 'safety' | 'union' | 'lodge' | 'morale' | 'bonds' | 'contracts' | 'supply' | 'plant'>>;

/** Tons a works can make this month, on its levers and its hands' temper. */
export function capacityOf(w: PlanWorks): number {
  if (w.building > 0 || (w.strike && w.strike > 0)) return 0;
  const s = WORKS_SPECS[w.kind];
  const temper = 1 + MORALE_OUTPUT * (moraleOf(w) - MORALE_START);
  return (s.output * SIZES[w.size]!.scale * OUTPUT_LEVELS[w.output].output * WAGE_LEVELS[w.wages].output * w.yield * HOURS_RULES[w.hours ?? 'usual'].output * temper * plantEffect(w.kind, w.plant).output) / 12;
}

/** The contracts a works is bound by this month. */
export function liveContracts(w: Pick<Works, 'contracts'>, now: number): SupplyContract[] {
  return (w.contracts ?? []).filter((c) => c.until > now);
}

const linkCache = new WeakMap<Network, Map<string, { miles: number; routes: Route[] } | null>>();

/** How stuff goes from one town to another by rail: no way at all, the same town, or the routes. */
function linkBetween(network: Network, from: string, to: string): { miles: number; routes: Route[] } | null {
  if (from === to) return { miles: 0, routes: [] };
  let book = linkCache.get(network);
  if (!book) linkCache.set(network, (book = new Map()));
  const k = `${from}|${to}`;
  if (book.has(k)) return book.get(k)!;
  const routes = candidateRoutes(network, from, to);
  const out = routes.length ? { miles: Math.min(...routes.map((r) => r.miles)), routes } : null;
  book.set(k, out);
  return out;
}

const roadLinkCache = new WeakMap<Network, Map<string, { to: string; routes: Route[] } | null>>();

/** Where a works hands contract goods to a railroad: at its own town if the road comes there, else the nearest town on the road. */
export function roadLink(network: Network, cityId: string, railroad: string): { to: string; routes: Route[] } | null {
  if (railroadsAt(network, cityId).some((r) => r.id === railroad)) return { to: cityId, routes: [] };
  let book = roadLinkCache.get(network);
  if (!book) roadLinkCache.set(network, (book = new Map()));
  const k = `${cityId}|${railroad}`;
  if (book.has(k)) return book.get(k)!;
  let out: { to: string; routes: Route[] } | null = null;
  if (network.edges.get(cityId)?.length) {
    const miles = milesFrom(network, cityId);
    let near = Infinity;
    let at = '';
    for (const c of network.scenario.cities) {
      if (!railroadsAt(network, c.id).some((r) => r.id === railroad)) continue;
      const i = cityNumber(network, c.id);
      const m = i === undefined ? Infinity : miles[i]!;
      if (m < near) { near = m; at = c.id; }
    }
    if (at) {
      const routes = candidateRoutes(network, cityId, at);
      if (routes.length) out = { to: at, routes };
    }
  }
  book.set(k, out);
  return out;
}

/**
 * The integrated system: a works that needs what another of yours makes takes
 * it from yours, the cheapest landed first, as long as it lands no more costly than
 * its supply rule allows against the cheapest market: no more costly at all, a
 * tenth more costly, or at any price. What your works cannot spare after their
 * railroad contracts it buys in the market.
 */
function integrate(ctx: PlanContext, list: Works[]): void {
  const consumers = list.filter((w) => (WORKS_SPECS[w.kind].inputs ?? []).some((i) => i.own?.length));
  if (!consumers.length) return;
  const now = monthIndex(ctx.year, ctx.month);
  const spare = new Map<number, number>();
  for (const w of list) {
    const cap = w.output === 'shut' ? 0 : capacityOf(w);
    spare.set(w.id, Math.max(0, cap - liveContracts(w, now).reduce((s, c) => s + c.tons / 12, 0)));
  }
  ctx.captiveIn = new Map();
  ctx.captiveOut = new Map();
  for (const w of consumers) {
    const made = w.output === 'shut' ? 0 : capacityOf(w);
    if (made <= 0) continue;
    const uses = plantEffect(w.kind, w.plant).inputs;
    for (const input of WORKS_SPECS[w.kind].inputs ?? []) {
      if (!input.own?.length) continue;
      let need = made * input.per * (uses[input.label] ?? 1);
      const f = inputFreight(input, ctx.scenarioId);
      const landed = (from: string, routes: Route[]) => inputPrice(ctx, input, from) + (routes.length ? routeShares(ctx.network, routes, f, ctx.rates, w.shipping, ctx.mine).reduce((t, o) => t + o.share * chargePerTon(ctx.network, o.route, f, ctx.rates), 0) : 0);
      const seller = supplierFor(ctx.network, w.city, input);
      const price = seller ? inputPrice(ctx, input, seller.city) : 0;
      const marketFreight = seller ? landed(seller.city, seller.routes) - price : Infinity;
      const market = seller && marketFreight <= input.price * ctx.costLevel * INPUT_CEILING ? price + marketFreight : Infinity;
      const limit = market * SUPPLY_MARGIN[w.supply ?? 'cheapest'];
      const sources = list
        .filter((x) => x.id !== w.id && input.own!.includes(x.kind) && (spare.get(x.id) ?? 0) > 0)
        .map((x) => ({ x, link: linkBetween(ctx.network, x.city, w.city) }))
        .filter((c): c is { x: Works; link: { miles: number; routes: Route[] } } => !!c.link)
        .map((c) => ({ ...c, cost: landed(c.x.city, c.link.routes) }))
        .filter((c) => c.cost <= limit + 1e-9)
        .sort((a, b) => a.cost - b.cost);
      for (const { x, link } of sources) {
        if (need <= 0) break;
        const tons = Math.min(need, spare.get(x.id)!);
        spare.set(x.id, spare.get(x.id)! - tons);
        need -= tons;
        const into = ctx.captiveIn.get(w.id) ?? [];
        const price = inputPrice(ctx, input, x.city);
        into.push({ from: x.id, city: x.city, label: input.label, tons, price, routes: link.routes });
        ctx.captiveIn.set(w.id, into);
        const out = ctx.captiveOut.get(x.id) ?? [];
        out.push({ works: w.id, label: input.label, tons, revenue: tons * price });
        ctx.captiveOut.set(x.id, out);
      }
    }
  }
}

/** What a railroad leg of a works' carriage pays each road, into the carriers' book. */
function payCarriers(plan: WorksPlan, ctx: PlanContext, options: RouteOption[], tons: number, freight: Freight): void {
  for (const o of options) {
    for (const leg of o.route.legs) {
      const rr = roadIn(ctx.network, leg.railroad)!;
      // The connecting lines beyond the map are paid off it.
      if (isBeyond(rr.id)) continue;
      plan.carriers[rr.id] = (plan.carriers[rr.id] ?? 0) + (o.share * tons * leg.miles * BASE_RATE[freight] * (ctx.rates[rr.id] ?? rr.rateIndex ?? 1) * haulTaper(o.route.miles)) / 100;
    }
  }
}

/** Share of a contract's price a works pays the road for each ton it fails to deliver. */
export const FORFEIT = 0.25;

/**
 * What a works pays a road for each contract ton it fails to deliver: the road
 * buys the ton in the market instead, and the works makes good what that costs
 * over the contract price, or a quarter of the price, whichever is more.
 */
export function forfeitPerTon(price: number, market: number): number {
  return Math.max(price * FORFEIT, market - price);
}

/** One month of a works: what it makes and sells, what it pays, and the freight it puts on the railroads. */
export function planWorks(base: PlanContext, w: PlanWorks): WorksPlan {
  const s = WORKS_SPECS[w.kind];
  const { network } = base;
  // On private terms it pays less than the tariff, and sends its freight by the road it has promised it to.
  const terms = w.id !== undefined ? base.terms?.get(w.id) : undefined;
  const ctx = terms ? { ...base, rates: ratesUnder(base.rates, terms) } : base;
  const send = (routes: Route[], f: Freight) => (terms ? sharesUnder(network, routes, f, ctx.rates, terms) : routeShares(network, routes, f, ctx.rates, w.shipping, ctx.mine));
  const city = network.cities.get(w.city)!;
  const people = ctx.people?.(w.city) ?? city.population;
  const scale = SIZES[w.size]!.scale;
  const lever = OUTPUT_LEVELS[w.output];
  const pay = WAGE_LEVELS[w.wages];
  const plant = plantEffect(w.kind, w.plant);
  /** What its goods fetch against the trade's, on its own plant. */
  const worth = plantPrice(w.kind, ctx.scenarioId, w.plant, ctx.year, ctx.month);
  // One office sells for all the works in a syndicate, so yours do not bid against each other.
  const cartel = w.id !== undefined ? ctx.cartel?.get(w.id) : undefined;
  const price = marketPrice(cartel?.tons !== undefined ? { ...ctx, others: {} } : ctx, w.kind, scale, w.city) * worth * (cartel?.price ?? 1);
  const freight = worksFreight(w.kind, ctx.scenarioId);
  // Once anybody has terms, every works' freight is known by whose it is: a drawback is paid on other men's.
  const tag = base.terms && w.id !== undefined ? { by: w.id } : {};
  const now = monthIndex(ctx.year, ctx.month);
  const plan: WorksPlan = {
    capacity: 0, tons: 0, revenue: 0, freight: 0, inputs: 0, wages: 0, upkeep: (w.invested * UPKEEP * SAFETY_RULES[w.safety ?? 'ordinary'].upkeep) / 12,
    interest: worksInterest(w), forfeits: 0, net: 0, price, shipments: [], byRail: 0, byWater: 0, local: 0, markets: [], suppliers: [], captive: [], contracts: [], carriers: {},
  };
  const wageBill = pay.cost * STORE_RULES[w.store ? 'yes' : 'no'].wages * (w.lodge && w.union === 'recognize' ? UNION_WAGES : 1);
  const hands = s.labor * (w.kind === 'textile' && city.industry === 'mills' && isSouth(eraOf()) ? MILL_HANDS : 1);
  const fullWages = (hands * plant.hands * scale * ctx.costLevel * wageBill * (ctx.wage?.(w.city) ?? 1)) / 12;
  const contracts = liveContracts(w, now);
  const coverPrice = contracts.length ? contractMarket(ctx, w.kind, w) : 0;
  const captiveOut = w.id !== undefined ? ctx.captiveOut?.get(w.id) ?? [] : [];
  const captiveIn = w.id !== undefined ? ctx.captiveIn?.get(w.id) ?? [] : [];
  /** Contracts with nothing delivered: the works pays the forfeit on every ton. */
  const allShort = () => {
    for (const c of contracts) {
      const short = c.tons / 12;
      const forfeit = short * forfeitPerTon(c.price, coverPrice);
      plan.forfeits += forfeit;
      plan.contracts.push({ id: c.id, railroad: c.railroad, tons: 0, short, revenue: 0, charge: 0, forfeit });
    }
  };
  const close = () => {
    plan.net = plan.revenue - plan.freight - plan.inputs - plan.wages - plan.upkeep - plan.interest - plan.forfeits;
    return plan;
  };
  if (w.building > 0) {
    plan.upkeep = 0;
    plan.idle = `Opens in ${w.building} month${w.building === 1 ? '' : 's'}.`;
    return close();
  }
  if (w.strike && w.strike > 0) {
    plan.wages = fullWages * OUTPUT_LEVELS.shut.wages;
    plan.idle = 'The hands are out on strike.';
    allShort();
    return close();
  }
  const capacity = capacityOf(w);
  plan.capacity = capacity;
  const open = ctx.water ?? (isBritain(ctx.scenarioId) || isJapan(ctx.scenarioId) || (isGermany(ctx.scenarioId) ? riversOpen(ctx.month) : waterOpen(ctx.month)) ? 1 : 0);

  if (s.trade) {
    // Wharves handle what the town's railroads bring to the water, and the boats while they run.
    const roads = railroadsAt(network, w.city).length;
    const boats = open + (1 - open) * (city.port === 'sea' ? 0.8 : 0.15);
    const tons = capacity * Math.sqrt(Math.min(people, 400_000) / 30_000) * (0.4 + 0.6 * Math.min(roads, 4) / 2) * boats * ctx.economy;
    plan.tons = Math.min(tons, capacity * 2);
    plan.local = plan.tons;
    plan.revenue = plan.tons * price;
    plan.wages = fullWages * lever.wages * (IDLE_WAGES + (1 - IDLE_WAGES) * Math.min(1, plan.tons / Math.max(capacity, 1)));
    if (!roads) plan.idle = 'No railroad reaches the wharves yet, so they handle only the river trade.';
    return close();
  }

  // Inputs: from your own works, from the town itself, or by rail from the nearest that sells them.
  const supplies: { input: InputSpec; supplier: Supplier | null; options: RouteOption[]; charge: number; own: CaptiveSupply[] }[] = [];
  for (const input of s.inputs ?? []) {
    const own = captiveIn.filter((c) => c.label === input.label);
    const supplier = supplierFor(network, w.city, input);
    const by = inputFreight(input, ctx.scenarioId);
    const options = supplier?.routes.length ? send(supplier.routes, by) : [];
    const charge = options.reduce((t, o) => t + o.share * chargePerTon(network, o.route, by, ctx.rates), 0);
    const tooDear = !!supplier && charge > input.price * ctx.costLevel * INPUT_CEILING;
    if (!supplier || tooDear) {
      if (own.length) {
        supplies.push({ input, supplier: null, options: [], charge: 0, own });
        continue;
      }
      plan.wages = fullWages * lever.wages * IDLE_WAGES;
      if (supplier) plan.suppliers.push({ label: input.label, city: supplier.city, charge });
      plan.idle = !supplier ? `No ${input.label.toLowerCase()} can be had.` : `${input.label} costs too much to bring from ${network.cities.get(supplier.city)?.name ?? supplier.city}, since the freight is more than the stuff.`;
      allShort();
      return close();
    }
    supplies.push({ input, supplier, options, charge, own });
  }

  // Railroad contracts come first, then your own works, then the market.
  let left = capacity;
  for (const c of contracts) {
    const want = c.tons / 12;
    const tons = Math.min(want, left);
    left -= tons;
    const link = roadLink(network, w.city, c.railroad);
    const options = link?.routes.length ? send(link.routes, freight) : [];
    const charge = options.reduce((t, o) => t + o.share * chargePerTon(network, o.route, freight, ctx.rates), 0);
    const short = want - tons;
    const forfeit = short * forfeitPerTon(c.price, coverPrice);
    plan.forfeits += forfeit;
    plan.revenue += tons * c.price;
    plan.freight += tons * charge;
    plan.tons += tons;
    if (options.length && tons > 0) {
      payCarriers(plan, ctx, options, tons, freight);
      plan.shipments.push({ ...tag, from: w.city, to: link!.to, freight: freight, volume: tons, options });
    }
    plan.contracts.push({ id: c.id, railroad: c.railroad, tons, short, revenue: tons * c.price, charge, forfeit });
  }
  for (const o of captiveOut) {
    // The ctx kept these within what the works has spare after its contracts.
    const tons = Math.min(o.tons, left);
    left -= tons;
    const revenue = o.tons > 0 ? (o.revenue * tons) / o.tons : 0;
    plan.revenue += revenue;
    plan.tons += tons;
    plan.captive.push({ works: o.works, label: o.label, tons, revenue });
  }
  // What goes to your own works is outside the quota, and what a railroad has contracted for is inside it.
  const quota = cartel?.tons === undefined ? Infinity : Math.max(0, cartel.tons - plan.contracts.reduce((t, c) => t + c.tons, 0));
  const free = Math.min(quota, Math.max(0, left));

  if (left - free > 0.5) plan.held = left - free;

  // Sales: the town and its wagons, the boats in open season, and the railroads for the rest.
  // A ranch with no railroad drives its herds to the nearest railhead within reach.
  const head = railhead(network, w.city, s.drive);
  const driveCost = head && head.miles > 0 ? head.miles * DRIVE_COST * ctx.costLevel : 0;
  const markets: { m: Market; options: RouteOption[]; charge: number; weight: number; at: number }[] = [];
  if (head) {
    for (const m of marketsFor(network, head.city, freight)) {
      const options = send(m.routes, freight);
      const charge = options.reduce((t, o) => t + o.share * chargePerTon(network, o.route, freight, ctx.rates), 0) + driveCost;
      // Freight that eats most of the price is not worth sending: the works sells nearer home.
      const at = ctx.goods ? marketPrice(ctx, w.kind, scale, m.to) * worth : price;
      const netback = at - charge;
      if (netback < at * (1 - FREIGHT_CEILING)) continue;
      markets.push({ m, options, charge, weight: m.weight * netback, at });
    }
    const total = markets.reduce((t, x) => t + x.weight, 0);
    for (const x of markets) x.weight /= total;
  }
  const water = (!!city.water || !!city.port) && open ? WATER_SHARE[freight] : 0;
  const localShare = Math.min(LOCAL_MAX, LOCAL_SALES + (LOCAL_PER_100K * people) / 100_000);
  const railShare = markets.length ? (1 - localShare) * (1 - water) : 0;
  const waterShare = (1 - localShare) * water;
  const wagonShare = !markets.length && s.wagon ? 1 - localShare - waterShare : 0;
  const sold = free * Math.min(1, localShare + railShare + waterShare + wagonShare);
  plan.tons += sold;
  plan.local = free * (localShare + wagonShare);
  plan.byWater = free * waterShare;
  plan.byRail = free * railShare;
  if (!markets.length && free > 0) {
    const why = !network.edges.get(w.city)?.length ? (s.drive ? 'No railhead within a drive of the range' : 'No railroad reaches it') : 'No market within reach pays the freight';
    plan.idle = s.wagon ? `${why}, so the stage and the wagons carry it, at a price.` : water ? `${why}, so it sells what the town and the boats can take.` : `${why}, so it sells only what the town and the wagons can take.`;
  }

  // The boats go to the same cities as the cars.
  const away = ctx.goods && markets.length ? markets.reduce((t, x) => t + x.weight * x.at, 0) : price;
  plan.revenue += free * localShare * price * LOCAL_PRICE + free * wagonShare * price * (1 - WAGON_COST) + (plan.byWater + plan.byRail) * away;
  if (away !== price && sold > 0) plan.price = (plan.local * price + (plan.byWater + plan.byRail) * away) / sold;
  // Water carriage, charged on a notional haul.
  const waterCharge = (WATER_HAUL * BASE_RATE[freight] * WATER_RATE) / 100;
  plan.freight += plan.byWater * waterCharge;
  for (const { m, options, charge, weight, at } of markets) {
    const v = plan.byRail * weight;
    payCarriers(plan, ctx, options, v, freight);
    plan.freight += v * charge;
    plan.markets.push({ to: m.to, share: weight, charge, price: at });
    if (v > 0) plan.shipments.push({ ...tag, from: head!.city, to: m.to, freight: freight, volume: v, options });
  }
  if (head && head.city !== w.city) plan.drive = { to: head.city, miles: Math.round(head.miles) };
  const tons = plan.tons;
  plan.inputs += tons * s.supplies * plant.supplies * ctx.costLevel;
  for (const sp of supplies) {
    const by = inputFreight(sp.input, ctx.scenarioId);
    const need = tons * sp.input.per * (plant.inputs[sp.input.label] ?? 1);
    let ownTons = 0;
    for (const o of sp.own) {
      // What a works of yours sends is paid for at the market price, so each keeps honest books; the money stays yours.
      const options = o.routes.length ? send(o.routes, by) : [];
      const charge = options.reduce((t, x) => t + x.share * chargePerTon(network, x.route, by, ctx.rates), 0);
      ownTons += o.tons;
      plan.inputs += o.tons * o.price;
      plan.freight += o.tons * charge;
      payCarriers(plan, ctx, options, o.tons, by);
      if (options.length && o.tons > 0) plan.shipments.push({ ...tag, from: o.city, to: w.city, freight: by, volume: o.tons, options });
      plan.suppliers.push({ label: sp.input.label, city: o.city, charge, works: o.from, tons: o.tons, price: o.price });
    }
    if (!sp.supplier) continue;
    const bought = Math.max(0, need - ownTons);
    if (bought <= 0 && sp.own.length) continue;
    plan.inputs += bought * inputPrice(ctx, sp.input, sp.supplier.city);
    plan.freight += bought * sp.charge;
    payCarriers(plan, ctx, sp.options, bought, by);
    if (sp.options.length && bought > 0) plan.shipments.push({ ...tag, from: sp.supplier.city, to: w.city, freight: by, volume: bought, options: sp.options });
    plan.suppliers.push({ label: sp.input.label, city: sp.supplier.city, charge: sp.charge, price: inputPrice(ctx, sp.input, sp.supplier.city) });
  }
  const used = capacity > 0 ? Math.min(1, tons / capacity) : 0;
  plan.wages = fullWages * lever.wages * (w.output === 'shut' ? 1 : IDLE_WAGES + (1 - IDLE_WAGES) * used);
  return close();
}

/** What a new small works would earn in a year, line by line, and why. */
export interface WorksEstimate {
  net: number;
  revenue: number;
  railShare: number;
  /** What it costs to found here. */
  cost: number;
  site: SiteCost;
  /** A year's figures. */
  tons: number;
  price: number;
  freight: number;
  inputs: number;
  wages: number;
  upkeep: number;
  /** Tons a year by each way out. */
  byRail: number;
  byWater: number;
  local: number;
  /** Where the product goes, by share of what goes by rail, with the charge a ton and what a ton fetches there: the biggest first. */
  markets: { to: string; share: number; charge: number; price: number }[];
  /** Where its stuff comes from, with the charge a ton. */
  suppliers: { label: string; city: string; charge: number }[];
  drive?: { to: string; miles: number };
  idle?: string;
  /** The syndicate it would join, whose price and quota the year goes by. */
  cartel?: CartelId;
}

/** Stands for a works that is not founded yet. */
const NEWCOMER = -1;

/** What a new small works here would earn in a year, at full work, the going wage and the usual prices, with the working. With `today` it goes by this month's prices instead. */
export function estimateYear(state: RailGameState, world: Pick<World, 'network'>, kind: WorksKind, cityId: string, ctx0?: PlanContext, today = false): WorksEstimate {
  const now = ctx0 ?? planContext(state, world);
  // A strike or a short crop this month is no guide to a year, so an estimate goes by the usual prices.
  let ctx = now.usualGoods && !today ? { ...now, goods: now.usualGoods, rails: 1 } : now;
  const site = siteCostOf(state, world.network, kind, cityId);
  const plant = plantNow(state, kind);
  const cost = foundingCostAt(state, world.network, kind, cityId, plant);
  const s = WORKS_SPECS[kind];
  const mid = s.luck ? (s.luck[0] + s.luck[1]) / 2 : 1;
  const e: WorksEstimate = {
    net: 0, revenue: 0, railShare: 0, cost, site, tons: 0, price: 0, freight: 0, inputs: 0, wages: 0, upkeep: 0, byRail: 0, byWater: 0, local: 0, markets: [], suppliers: [],
  };
  const works = { kind, city: cityId, size: 0, output: 'full', wages: 'fair', shipping: 'cheapest', yield: mid, invested: cost, building: 0, ...(plant.length ? { plant } : {}) } as const;
  const joins = newcomerTerms(state, works, capacityOf(works) * 12);
  if (joins) {
    e.cartel = joins.id;
    ctx = { ...ctx, cartel: new Map([[NEWCOMER, joins.terms]]) };
  }
  const markets = new Map<string, { share: number; charge: number; price: number }>();
  // A spring month and a winter one, for the boats.
  for (const month of [3, 7]) {
    const p = planWorks({ ...ctx, month }, joins ? { ...works, id: NEWCOMER } : works);
    e.net += p.net * 6;
    e.revenue += p.revenue * 6;
    e.freight += p.freight * 6;
    e.inputs += p.inputs * 6;
    e.wages += p.wages * 6;
    e.upkeep += p.upkeep * 6;
    e.tons += p.tons * 6;
    e.byRail += p.byRail * 6;
    e.byWater += p.byWater * 6;
    e.local += p.local * 6;
    e.price += p.price / 2;
    for (const m of p.markets) {
      const was = markets.get(m.to) ?? { share: 0, charge: 0, price: m.price };
      markets.set(m.to, { share: was.share + m.share / 2, charge: was.charge + m.charge / 2, price: m.price });
    }
    if (month === 7) {
      e.suppliers = p.suppliers.map(({ label, city, charge }) => ({ label, city, charge }));
      if (p.drive) e.drive = p.drive;
      if (p.idle) e.idle = p.idle;
    }
  }
  e.markets = [...markets].map(([to, m]) => ({ to, ...m })).sort((a, b) => b.share - a.share);
  e.railShare = e.tons ? e.byRail / e.tons : 0;
  for (const k of ['net', 'revenue', 'freight', 'inputs', 'wages', 'upkeep', 'tons', 'byRail', 'byWater', 'local'] as const) e[k] = Math.round(e[k]);
  return e;
}

/** Every rail shipment your works make this month, for the traffic. */
export function industryShipments(state: RailGameState, world: Pick<World, 'network'>): Shipment[] {
  const list = worksOf(state);
  if (!list.length) return [];
  const ctx = planContext(state, world);
  return list.flatMap((w) => addedShipments(planWorks(ctx, w).shipments, addedPart(w, state.scenarioId)));
}

/** What a road gets for contract tons it has no use for, against the going price. */
export const SURPLUS_RESALE = 0.7;

/** One month's contract deliveries to one road, of one good. */
interface Delivered { railroad: string; kind: WorksKind; good: ContractGood; tons: number; paid: number; forfeit: number; market: number }

/**
 * Settle a month's contract deliveries with the railroads. A road's running
 * books already count what it uses at the going price; under contract it pays
 * the contract price instead, so one paying over the market books the
 * difference in its expenses and one paying under saves it. A road pays for
 * every ton it signed for, used or not: tons beyond what it used this month it
 * sells off to the dealers at SURPLUS_RESALE of the going price, and books the
 * loss. A road shorted gets the works' forfeit. Tons it uses beyond its
 * contracts it buys in the market, as it always has.
 */
function settleContracts(state: RailGameState, delivered: Delivered[], use?: (railroad: string, kind: WorksKind) => number): void {
  const groups = new Map<string, Delivered[]>();
  for (const d of delivered) {
    const k = `${d.railroad}|${d.good}`;
    groups.set(k, [...(groups.get(k) ?? []), d]);
  }
  for (const list of groups.values()) {
    const { railroad, kind } = list[0]!;
    const c = state.companies[railroad];
    if (!c) continue;
    const tons = list.reduce((s, d) => s + d.tons, 0);
    const used = use ? use(railroad, kind) : Infinity;
    const surplus = Math.max(0, tons - used);
    const market = list.reduce((s, d) => s + d.market * d.tons, 0) / Math.max(tons, 1e-9);
    const extra = list.reduce((s, d) => s + d.paid - d.tons * d.market - d.forfeit, 0) + surplus * market * (1 - SURPLUS_RESALE);
    if (Math.abs(extra) < 0.5) continue;
    c.treasury -= extra;
    const r = c.results.at(-1);
    if (r && r.year === state.year && r.month === state.month) {
      r.expenses = Math.round(r.expenses + extra);
      r.net = Math.round(r.net - extra);
    }
  }
}

/** Who took a works' goods this month, in tons and dollars that come to what it took in. The boats go to the same towns as the cars, where any cars go. */
function buyersOf(p: WorksPlan, home: string, revenue: number): Sales {
  const out: Sales = {};
  const k = p.revenue ? revenue / p.revenue : 0;
  const add = (who: string, tons: number, dollars: number) => {
    const row = (out[who] ??= [0, 0]);
    row[0] += tons;
    row[1] += dollars * k;
  };
  let left = p.revenue;
  const sell = (who: string, tons: number, dollars: number) => { left -= dollars; add(who, tons, dollars); };
  for (const c of p.contracts) sell(`road:${c.railroad}`, c.tons, c.revenue);
  for (const c of p.captive) sell(`works:${c.works}`, c.tons, c.revenue);
  const away = p.byRail + p.byWater;
  for (const m of p.markets) sell(m.to, away * m.share, away * m.share * m.price);
  if (!p.markets.length && p.byWater > 0) sell('boats', p.byWater, p.byWater * p.price);
  // The town and the wagons take the rest.
  if (p.local > 0) add(home, p.local, left);
  return out;
}

/** The month's work at each of your works: accounts kept, profits paid to you or to its company, strikes, accidents, bonds and contracts falling due. Mutates the state. */
export function industryMonth(state: RailGameState, world: Pick<World, 'network'>, rng: Rng, news: RailNews[], use?: (railroad: string, kind: WorksKind) => number): void {
  const list = worksOf(state);
  if (!list.length) return;
  const ctx = planContext(state, world);
  const now = monthIndex(state.year, state.month);
  const money = (n: number) => `${coin(Math.abs(n))}`;
  const roadName = (id: string) => world.network.railroads.get(id)?.short ?? id;
  const delivered: Delivered[] = [];
  for (const w of list) {
    const label = worksLabel(w.kind, state.year, state.scenarioId, w.plant);
    if (w.building > 0) {
      w.building -= 1;
      fitMonth(w, state.scenarioId, news);
      if (w.building === 0) news.push({ kind: 'personal', tab: 'industry', text: `${w.name} opens for business at ${world.network.cities.get(w.city)?.name ?? w.city}.` });
      continue;
    }
    const p = planWorks(ctx, w);
    const good = p.contracts.length ? CONTRACT_GOODS_OF[w.kind] : undefined;
    if (good) {
      const market = contractMarket(ctx, w.kind, w);
      for (const d of p.contracts) delivered.push({ railroad: d.railroad, kind: w.kind, good, tons: d.tons, paid: d.revenue, forfeit: d.forfeit, market });
    }
    const contracted = p.contracts.reduce((s, c) => s + c.revenue, 0);
    const captive = p.captive.reduce((s, c) => s + c.revenue, 0);
    const book: WorksMonth = {
      year: state.year, month: state.month, tons: Math.round(p.tons), revenue: Math.round(p.revenue), freight: Math.round(p.freight),
      inputs: Math.round(p.inputs), wages: Math.round(p.wages), upkeep: Math.round(p.upkeep), net: Math.round(p.net),
      ...(p.interest > 0 ? { interest: Math.round(p.interest) } : {}),
      ...(contracted > 0 ? { contracted: Math.round(contracted) } : {}),
      ...(captive > 0 ? { captive: Math.round(captive) } : {}),
      ...(p.forfeits > 0 ? { forfeits: Math.round(p.forfeits) } : {}),
    };
    // The president sells more or less of it, and at better or worse prices; the manager runs it cheaper or more costly.
    const men = staffed(state, w);
    const sales = Math.round(book.revenue * (corpSalesFactor(men) - 1));
    if (sales) {
      book.revenue += sales;
      book.net += sales;
    }
    const run = corpCostFactor(men);
    if (run !== 1) {
      for (const k of ['wages', 'upkeep', 'inputs'] as const) {
        const d = Math.round(book[k] * (run - 1));
        book[k] += d;
        book.net -= d;
      }
    }
    // Each officer replaces foremen and clerks on the wage bill.
    const staff = Math.min(book.wages, Math.round(corpStaffSaving(men, state.costLevel)));
    if (staff > 0) {
      book.wages -= staff;
      book.net += staff;
    }
    // The general manager is paid with the hands he runs. The heads are the company's office.
    const manager = Math.round(corpManagerPay(men));
    if (manager > 0) {
      book.wages += manager;
      book.net -= manager;
    }
    const office = Math.round(corpOfficeCost(men, book.revenue, false));
    if (office > 0) {
      book.office = office;
      book.net -= office;
    }
    const short = p.contracts.filter((c) => c.short > 0.5);
    if (short.length && !w.strike) news.push({ kind: 'personal', tab: 'industry', text: `${w.name} falls short on its contract${short.length > 1 ? 's' : ''} with the ${short.map((c) => roadName(c.railroad)).join(' and the ')} and pays ${money(short.reduce((s, c) => s + c.forfeit, 0))} in forfeit.` });

    // The hands: their temper, their lodge, their strikes and their accidents.
    w.morale = Math.round((moraleOf(w) + (moraleTarget(w) - moraleOf(w)) * MORALE_DRIFT) * 1000) / 1000;
    if (w.output !== 'shut' && !w.strike && rng.chance(accidentOdds(w) * corpAccidentFactor(men))) {
      const disaster = (DANGER[w.kind] ?? 0) >= 0.01 && rng.chance(0.2);
      const cost = Math.round(w.invested * (disaster ? 0.08 : 0.02) * (w.safety === 'careful' ? 0.7 : 1) * corpClaimFactor(men));
      book.forfeits = (book.forfeits ?? 0) + cost;
      book.accidents = (book.accidents ?? 0) + 1;
      book.net -= cost;
      w.accidents = (w.accidents ?? 0) + 1;
      w.morale = Math.max(0.05, moraleOf(w) - (disaster ? 0.25 : 0.1));
      const what = w.kind === 'colliery' ? (disaster ? 'An explosion of fire-damp in the workings kills' : 'A fall of roof in the workings kills') : w.kind === 'mine' ? (disaster ? 'A fire in the shaft traps and kills' : 'A cage falls in the shaft and kills') : disaster ? 'A boiler bursts and kills' : 'An accident with the machinery kills';
      const dead = disaster ? 8 + Math.floor(rng.next() * 30) : 1 + Math.floor(rng.next() * 3);
      if (disaster && w.safety === 'skimp') {
        state.notoriety = Math.min(100, state.notoriety + 3);
        news.push({ pop: 'disaster', kind: 'scandal', tab: 'industry', text: `${what} ${dead} men at ${w.name}. The coroner's jury finds the owners saved on ${w.kind === 'colliery' || w.kind === 'mine' ? 'the timbering and the air' : 'the boilers and the guards'}, and the papers print your name. Compensation and repairs cost ${money(cost)}.` });
      } else {
        news.push({ kind: 'personal', tab: 'industry', text: `${what} ${dead} ${dead === 1 ? 'man' : 'men'} at ${w.name}. Compensation and repairs cost ${money(cost)}.` });
      }
    }
    spendFor(state, w, -book.net);
    w.paid += book.net;
    // A works in no company clears straight into your own pocket.
    if (w.co === undefined) noteIncome(state, `works:${w.id}`, book.net);
    w.books.push(book);
    noteSales(state, w.id, buyersOf(p, w.city, book.revenue));
    if (w.books.length > BOOK_MONTHS) w.books.splice(0, w.books.length - BOOK_MONTHS);

    fitMonth(w, state.scenarioId, news);
    if (w.expanding) {
      w.expanding -= 1;
      if (w.expanding <= 0) {
        delete w.expanding;
        w.size = Math.min(SIZES.length - 1, w.size + 1);
        news.push({ kind: 'personal', tab: 'industry', text: `The new plant at ${w.name} is finished, and it is now a ${SIZES[w.size]!.label.toLowerCase()} ${label.toLowerCase()}.` });
      }
    }
    if (!w.lodge && moraleOf(w) < LODGE_LINE && rng.chance((LODGE_LINE - moraleOf(w)) * LODGE_ODDS)) {
      w.lodge = true;
      news.push({ kind: 'personal', tab: 'industry', text: `The hands at ${w.name} have formed a lodge of their own and send a committee to ask for better terms. You may recognize it, ignore it or break it.` });
    }
    if (w.strike && w.strike > 0) {
      w.strike -= 1;
      if (w.strike === 0) {
        delete w.strike;
        news.push({ kind: 'personal', tab: 'industry', text: `The hands at ${w.name} go back to work.` });
      }
    } else if (w.output !== 'shut') {
      const risk = strikeOdds(w, state.economy);
      if (risk > 0 && rng.chance(risk)) {
        if (w.lodge && w.union === 'fight') {
          w.strike = 1;
          w.morale = Math.max(0.05, moraleOf(w) - 0.08);
          state.notoriety = Math.min(100, state.notoriety + 1);
          news.push({ pop: 'strikebreakers', kind: 'personal', tab: 'industry', text: `The lodge at ${w.name} calls the hands out. Your ${inNation(state.scenarioId, 'Pinkertons', 'hired constables', 'hired watchmen', 'hired watchmen')} bring in strikebreakers and the works is going again within the month, but there is blood at the gates and the papers say so.` });
        } else {
          w.strike = 1 + Math.floor(rng.next() * (w.lodge ? 4 : 3));
          news.push({ kind: 'personal', tab: 'industry', text: `The hands at ${w.name} strike for better pay and walk out. ${w.wages === 'low' ? 'Paying the going rate would bring fewer such troubles.' : moraleOf(w) < 0.45 ? 'They are bitter about their hours and their treatment as much as their pay.' : ''}`.trim() });
        }
      }
    }
    const s = WORKS_SPECS[w.kind];
    if (s.decline && w.output !== 'shut') {
      const before = w.yield;
      w.yield = Math.max(0.05, w.yield * (1 - s.decline * OUTPUT_LEVELS[w.output].output));
      if (before >= 0.3 && w.yield < 0.3) news.push({ kind: 'personal', tab: 'industry', text: `${w.name} is giving out. What is left is poor stuff and costly to get. Sell it while it still earns, or shut it.` });
    }

    // Bonds falling due: paid off if there is the money, else renewed at a stiff rate.
    for (const b of [...(w.bonds ?? [])]) {
      if (b.due === now + DUE_NOTICE && fundsFor(state, w) < b.amount && calledOf(state, w, b) > 0) {
        news.push({ kind: 'finance', tab: 'industry', text: `${w.name}'s ${money(b.amount)} of bonds fall due in a year. On what it earns now the holders would renew only half of them, and want the rest in cash.` });
      }
      if (b.due > now) continue;
      if (fundsFor(state, w) >= b.amount) {
        spendFor(state, w, b.amount);
        w.bonds = w.bonds!.filter((x) => x.id !== b.id);
        news.push({ kind: 'finance', tab: 'industry', text: `${w.name}'s ${money(b.amount)} of bonds fall due and are paid off.` });
      } else {
        const owed = b.amount;
        const called = renewBond(state, w, b);
        spendFor(state, w, called);
        news.push({ kind: 'finance', tab: 'industry', text: `${w.name} cannot pay off its ${money(owed)} of bonds as they fall due. The holders ${called > 0 ? `take ${money(called)} of it on the company's notes and renew the rest` : 'renew them'} for five years at ${(b.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%.` });
      }
    }
    // Contracts running out.
    for (const c of w.contracts ?? []) {
      if (c.until === now + 1) news.push({ kind: 'personal', tab: 'industry', text: `${w.name}'s contract to supply the ${roadName(c.railroad)} runs out at the end of the month.` });
    }
    if (w.contracts?.length) w.contracts = w.contracts.filter((c) => c.until > now + 1);
  }
  settleContracts(state, delivered, use);
}

/** Each works' levers, set by the owner. */
export function setLevers(state: RailGameState, id: number, levers: { output?: OutputLevel; wages?: WageLevel; shipping?: ShippingRule; hours?: HoursRule; store?: boolean; safety?: SafetyRule; union?: UnionStance; supply?: SupplyRule }): boolean {
  const w = worksOf(state).find((x) => x.id === id);
  if (!w) return false;
  if (levers.output) w.output = levers.output;
  if (levers.wages) w.wages = levers.wages;
  if (levers.shipping) w.shipping = levers.shipping;
  if (levers.hours) w.hours = levers.hours;
  if (levers.store !== undefined) w.store = levers.store;
  if (levers.safety) w.safety = levers.safety;
  if (levers.union) w.union = levers.union;
  if (levers.supply) w.supply = levers.supply;
  return true;
}
