import { TOKYO_INSTRUMENTS } from './exchangeTokyo';
import { WORLD_INSTRUMENTS, WORLD_SHOCKS } from './worldMaps/exchanges';
import { harvestPriceFactor } from './economy';
import { noteIncome } from './yearbook';
import { regionalFactor } from './regionMarkets';
import { LONDON_INSTRUMENTS } from './exchangeLondon';
import { BERLIN_INSTRUMENTS } from './exchangeBerlin';
import { INDIANA_INSTRUMENTS } from './exchangeIndiana';
import { NEW_YORK_1853_INSTRUMENTS } from './exchangeNewYork1853';
import { closelyHeld, fairPrice, recordDeal, type RailGameState, type RailNews } from './railGame';
import { coin } from './money';
import { holdFloor, noiseScale } from './prospects';
import { marketOf } from './era';
import { houseShut, onDates, shutThisMonth } from './bankBooks';
import { firmsWeek } from './firmMarket';

// The wider market: what a man on Wall Street could buy besides railroad
// shares. Government bonds, the stocks of the telegraph, express, steamship,
// coal and mining companies, and the commodity pits, with the Gold Room first
// among them. Every instrument runs on one price engine: a value it is really
// worth, which follows a path or grows at a rate and leans on business and
// the stock market; a price that is drawn toward that value and thrown about
// by the day's noise; and a depth, which is how much can be traded before
// your own order moves the price. Adding an instrument is adding a row.
//
// The paths are rounded from the record and set down from memory: gold in
// greenbacks from the war premium to resumption in 1879, cotton and oil from
// their war prices down, wheat with the harvests. They want checking.

export type AssetKind = 'government' | 'corporate' | 'stock' | 'commodity';
/** What a commodity is: grown, dug, or drawn from the ground. */
export type Sector = 'agriculture' | 'metals' | 'energy';

export interface Instrument {
  /** The scenario whose market deals in it; the trunk line wars when missing. */
  scenario?: string;
  id: string;
  name: string;
  short: string;
  kind: AssetKind;
  /** What the price is quoted for. */
  unit: string;
  /** Units in one lot, the least that trades. */
  lot: number;
  /** Value in the scenario's first year, where no path is given. */
  base: number;
  /** Value by year, drawn straight between the years given. */
  path?: [number, number][];
  /** Yearly growth of the value where there is no path. */
  drift?: number;
  /** Income a unit a year, paid by halves in June and December. */
  income?: number;
  /** How far a month's noise throws the price, as a share of it. */
  vol: number;
  /** How far the value follows the stock market's mood (1 is all the way). */
  market?: number;
  /** How far it follows the state of business. */
  trade?: number;
  /** Lots that move the price one per cent. */
  depth: number;
  blurb: string;
  /** For a commodity, the pit it trades in. */
  sector?: Sector;
  /** The year, by the scenario's clock, it was first dealt in. */
  from?: number;
  /** The year, by the scenario's clock, it is last dealt in: paid off, bought out or wound up at its price that day. */
  to?: number;
  /** The year, by the scenario's clock, it stopped paying: a default. */
  defaults?: number;
  /** The year, by the scenario's clock, it began paying again after a default. */
  resumes?: number;
  /** A company's books, for the stocks: shares out, earnings a share and bonded debt when the scenario opens, and its margin on revenue. */
  books?: { shares: number; eps: number; debt: number; margin: number };
}

const NEW_YORK: Instrument[] = [
  { id: 'us-520', name: 'United States 6% Five-Twenties', short: 'US 5-20s', kind: 'government', unit: '$100 bond', lot: 10, base: 104, path: [[1865, 104], [1869, 115], [1873, 114], [1876, 118], [1880, 104]], income: 6, vol: 0.008, market: 0.1, depth: 4000, blurb: 'The war loan Jay Cooke sold to the whole North. Interest in gold, and the safest paper on the Street.' },
  { id: 'us-1040', name: 'United States 5% Ten-Forties', short: 'US 10-40s', kind: 'government', unit: '$100 bond', lot: 10, base: 97, path: [[1865, 97], [1869, 106], [1873, 110], [1880, 108]], income: 5, vol: 0.008, market: 0.1, depth: 3000, blurb: 'A longer loan at a lower rate, redeemable after ten years.' },
  { id: 'consols', name: 'British 3% Consols', short: 'Consols', kind: 'government', unit: '£100 stock, in dollars', lot: 10, base: 440, path: [[1865, 440], [1870, 455], [1875, 460], [1880, 480]], income: 14.6, vol: 0.006, depth: 6000, blurb: 'The debt of England, bought through London. It moves little and pays without fail.' },
  { id: 'virginia', name: 'Virginia State 6% Bonds', short: 'Virginia 6s', kind: 'government', unit: '$100 bond', lot: 10, base: 48, path: [[1865, 48], [1868, 56], [1871, 64], [1874, 40], [1880, 32]], income: 3, vol: 0.035, market: 0.3, depth: 600, blurb: 'The debt of a beaten state, paid when it can be. Cheap, and deserves to be.' },
  { id: 'us-81', name: 'United States 6% Bonds of 1881', short: 'US 6s of 1881', kind: 'government', unit: '$100 bond', lot: 10, base: 106, path: [[1865, 106], [1869, 117], [1873, 117], [1877, 112], [1880, 104]], income: 6, vol: 0.008, market: 0.1, depth: 3000, blurb: 'The war loans of 1861 and 1863, due in 1881. A favorite of trustees and savings banks.' },
  { id: 'missouri', name: 'Missouri State 6% Bonds', short: 'Missouri 6s', kind: 'government', unit: '$100 bond', lot: 10, base: 70, path: [[1865, 70], [1868, 90], [1873, 95], [1877, 102], [1880, 105]], income: 6, vol: 0.02, market: 0.2, depth: 700, blurb: 'A border state that kept paying through the war, and is trusted for it.' },
  { id: 'tennessee', name: 'Tennessee State 6% Bonds', short: 'Tennessee 6s', kind: 'government', unit: '$100 bond', lot: 10, base: 72, path: [[1865, 72], [1868, 66], [1870, 60], [1873, 76], [1875, 45], [1880, 35]], income: 3, vol: 0.04, market: 0.3, depth: 500, blurb: 'Sold to build railroads the state now cannot pay for. The coupons come late, and then not at all.', defaults: 1875 },
  { id: 'georgia', name: 'Georgia State 7% Bonds', short: 'Georgia 7s', kind: 'government', unit: '$100 bond', lot: 10, base: 78, path: [[1865, 78], [1868, 88], [1872, 85], [1876, 102], [1880, 108]], income: 7, vol: 0.025, market: 0.2, depth: 500, blurb: 'The state repudiates the carpetbag issues and pays these. Knowing which is which is the trade.' },

  { id: 'cp-6', name: 'Central Pacific 6% First Mortgage Gold Bonds', short: 'Central Pac. 6s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 92, path: [[1865, 92], [1869, 98], [1873, 95], [1876, 106], [1880, 113]], income: 6, vol: 0.015, market: 0.3, depth: 800, blurb: 'Secured on the line over the Sierra. The four Sacramento merchants who own it pay in gold.' },
  { id: 'up-6', name: 'Union Pacific 6% First Mortgage Bonds', short: 'Union Pac. 6s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 95, from: 1867, path: [[1867, 95], [1869, 86], [1872, 90], [1874, 95], [1877, 105], [1880, 113]], income: 6, vol: 0.02, market: 0.4, depth: 700, blurb: 'Ahead of the government\'s own loan on the Pacific road. The Crédit Mobilier scandal shakes them, but the line holds.' },
  { id: 'np-73', name: 'Northern Pacific 7-3/10% Gold Bonds', short: 'Northern Pac. 7.3s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 100, from: 1870, path: [[1870, 100], [1872, 98], [1873.6, 92], [1873.8, 50], [1874, 15], [1876, 12], [1878, 25], [1880, 30]], income: 7.3, vol: 0.03, market: 0.6, depth: 500, blurb: 'Jay Cooke\'s great issue, sold to clerks and parsons by the thousand. A road from Lake Superior to Puget Sound, mostly on paper.', defaults: 1874 },
  { id: 'mkt-7', name: 'Missouri, Kansas & Texas 7% Gold Bonds', short: 'Katy 7s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 85, from: 1871, path: [[1871, 85], [1873, 70], [1874, 40], [1876, 35], [1878, 45], [1880, 70]], income: 7, vol: 0.04, market: 0.6, depth: 300, blurb: 'Sold in Holland and New England on a road racing for the Indian Territory. It stops paying in the panic.', defaults: 1874.5 },
  { id: 'ac-8', name: 'Alabama & Chattanooga 8% Endorsed Bonds', short: 'Ala. & Chatt. 8s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 90, from: 1869, path: [[1869, 90], [1870, 85], [1871, 50], [1872, 25], [1875, 15], [1880, 10]], income: 8, vol: 0.05, market: 0.4, depth: 200, blurb: 'Endorsed by the State of Alabama, which is to say by the men the road bought in Montgomery.', defaults: 1871.5 },
  { id: 'wu-7', name: 'Western Union 7% Bonds', short: 'W. Union 7s', kind: 'corporate', unit: '$100 bond', lot: 10, base: 95, path: [[1865, 95], [1870, 100], [1875, 105], [1880, 112]], income: 7, vol: 0.012, market: 0.3, depth: 400, blurb: 'The telegraph company\'s own debt, paid as regularly as its wires carry the prices.' },

  { id: 'western-union', name: 'Western Union Telegraph', short: 'Western Union', kind: 'stock', unit: 'share', lot: 100, base: 62, drift: 0.035, income: 4, vol: 0.045, market: 0.9, trade: 0.4, depth: 300, blurb: 'The wires, nearly all of them after 1866. A favorite of the bears, and later of Mr. Gould.', books: { shares: 410_000, eps: 5.6, debt: 3_500_000, margin: 0.3 } },
  { id: 'pacific-mail', name: 'Pacific Mail Steamship', short: 'Pacific Mail', kind: 'stock', unit: 'share', lot: 100, base: 190, path: [[1865, 190], [1867, 140], [1869, 85], [1872, 70], [1875, 38], [1880, 45]], income: 5, vol: 0.075, market: 1.1, trade: 0.5, depth: 200, blurb: 'Steamers to Panama and on to San Francisco and the East. The Pacific railroad is coming for its trade.', books: { shares: 200_000, eps: 9, debt: 0, margin: 0.18 } },
  { id: 'adams-express', name: 'Adams Express', short: 'Adams Express', kind: 'stock', unit: 'share', lot: 100, base: 66, drift: 0.03, income: 6, vol: 0.03, market: 0.6, trade: 0.5, depth: 120, blurb: 'Parcels, money and valuables over other men\'s rails, at a fine profit.', books: { shares: 120_000, eps: 8.5, debt: 0, margin: 0.22 } },
  { id: 'delaware-hudson', name: 'Delaware and Hudson Canal', short: 'Del. & Hudson', kind: 'stock', unit: 'share', lot: 100, base: 140, path: [[1865, 140], [1870, 122], [1873, 118], [1877, 55], [1880, 85]], income: 8, vol: 0.04, market: 0.8, trade: 0.8, depth: 150, blurb: 'Anthracite from its own mines, down its own canal. It pays well while coal does.', books: { shares: 200_000, eps: 12, debt: 6_000_000, margin: 0.28 } },
  { id: 'canton', name: 'Canton Company of Baltimore', short: 'Canton', kind: 'stock', unit: 'share', lot: 100, base: 42, drift: 0.02, income: 0, vol: 0.07, market: 1.2, trade: 0.3, depth: 100, blurb: 'Wharves and vacant lots in Baltimore. It has never paid a dividend and is traded for nothing else.', books: { shares: 50_000, eps: 0.6, debt: 400_000, margin: 0.4 } },
  { id: 'quicksilver', name: 'Quicksilver Mining', short: 'Quicksilver', kind: 'stock', unit: 'share', lot: 100, base: 52, path: [[1865, 52], [1868, 25], [1872, 40], [1876, 18], [1880, 14]], income: 0, vol: 0.09, market: 1, depth: 90, blurb: 'The New Almaden mine in California. A lawsuit with a mine attached.', books: { shares: 100_000, eps: 1.2, debt: 1_000_000, margin: 0.2 } },
  { id: 'bank-commerce', name: 'National Bank of Commerce', short: 'Bank of Commerce', kind: 'stock', unit: 'share', lot: 100, base: 108, drift: 0.015, income: 8, vol: 0.02, market: 0.4, trade: 0.3, depth: 80, blurb: 'The largest bank in New York. Dull, and meant to be.', books: { shares: 100_000, eps: 11, debt: 0, margin: 0.45 } },
  { id: 'union-pacific', name: 'Union Pacific Railroad', short: 'Union Pacific', kind: 'stock', unit: 'share', lot: 100, base: 40, from: 1869, path: [[1869, 40], [1870, 30], [1872, 35], [1873, 25], [1875, 75], [1877, 65], [1879, 80], [1880, 90]], income: 2, vol: 0.07, market: 1.1, trade: 0.5, depth: 250, blurb: 'The eastern half of the Pacific road, off the map to the west. Mr. Gould buys in when it is cheap.', books: { shares: 367_000, eps: 3, debt: 54_000_000, margin: 0.4 } },
  { id: 'wells-fargo', name: 'Wells, Fargo and Company', short: 'Wells Fargo', kind: 'stock', unit: 'share', lot: 100, base: 95, path: [[1865, 95], [1868, 70], [1870, 30], [1873, 80], [1877, 90], [1880, 110]], income: 6, vol: 0.06, market: 0.8, trade: 0.4, depth: 120, blurb: 'Express and banking for the gold country. The Central Pacific\'s own express company nearly breaks it in 1869.', books: { shares: 50_000, eps: 9, debt: 0, margin: 0.2 } },
  { id: 'us-express', name: 'United States Express', short: 'U.S. Express', kind: 'stock', unit: 'share', lot: 100, base: 70, path: [[1865, 70], [1870, 45], [1875, 50], [1880, 55]], income: 4, vol: 0.035, market: 0.6, trade: 0.5, depth: 100, blurb: 'The Erie\'s express, and the Erie\'s fortunes with it.', books: { shares: 70_000, eps: 5.5, debt: 0, margin: 0.18 } },
  { id: 'pullman', name: 'Pullman\'s Palace Car Company', short: 'Pullman', kind: 'stock', unit: 'share', lot: 100, base: 100, from: 1867, path: [[1867, 100], [1870, 110], [1873, 120], [1877, 105], [1880, 130]], income: 8, vol: 0.03, market: 0.6, trade: 0.5, depth: 80, blurb: 'Sleeping cars, leased to the roads by the night. Mr. Pullman owns the cars and the roads rent the comfort.', books: { shares: 50_000, eps: 12, debt: 0, margin: 0.35 } },
  { id: 'consolidation-coal', name: 'Consolidation Coal of Maryland', short: 'Consolidation Coal', kind: 'stock', unit: 'share', lot: 100, base: 60, path: [[1865, 60], [1868, 40], [1872, 50], [1876, 30], [1880, 32]], income: 3, vol: 0.05, market: 0.8, trade: 0.8, depth: 90, blurb: 'Cumberland coal for the Baltimore and Ohio\'s engines and the steamers at Baltimore.', books: { shares: 100_000, eps: 3, debt: 2_000_000, margin: 0.2 } },
  { id: 'mariposa', name: 'Mariposa Land and Mining', short: 'Mariposa', kind: 'stock', unit: 'share', lot: 100, base: 18, path: [[1865, 18], [1867, 10], [1870, 6], [1875, 3], [1880, 2]], income: 0, vol: 0.12, market: 1.2, depth: 150, blurb: 'Frémont\'s California estate and its gold mines, floated in New York on great promises. The mines do not keep them.', books: { shares: 100_000, eps: 0.1, debt: 1_000_000, margin: 0.1 } },

  { id: 'gold', name: 'Gold, in the Gold Room', short: 'Gold', kind: 'commodity', sector: 'metals', unit: '$100 in gold coin', lot: 100, base: 150, path: [[1865, 150], [1866, 141], [1867, 138], [1869, 133], [1871, 112], [1873, 114], [1876, 111], [1878, 101], [1879, 100], [1880, 100]], vol: 0.03, depth: 800, blurb: 'What a hundred dollars in coin costs in greenbacks. It rises on every Union doubt and falls as the country nears paying its notes in specie.' },
  { id: 'wheat', name: 'Wheat, No. 2 spring at Chicago', short: 'Wheat', kind: 'commodity', sector: 'agriculture', unit: 'bushel', lot: 5000, base: 1.4, path: [[1865, 1.4], [1867, 2.0], [1869, 1.05], [1872, 1.2], [1874, 0.95], [1877, 1.25], [1880, 1.0]], vol: 0.06, trade: 0.3, depth: 250, blurb: 'The staple of the western roads. It follows the harvest here and the hunger of Europe.' },
  { id: 'cotton', name: 'Cotton, middling uplands', short: 'Cotton', kind: 'commodity', sector: 'agriculture', unit: 'pound', lot: 50000, base: 0.68, path: [[1865, 0.68], [1866, 0.43], [1868, 0.25], [1870, 0.22], [1873, 0.18], [1876, 0.12], [1880, 0.115], [1885, 0.1045], [1887, 0.102], [1890, 0.111], [1891, 0.086], [1892, 0.077], [1893, 0.083], [1894, 0.07]], vol: 0.05, trade: 0.4, depth: 150, blurb: 'A hundred bales to the lot. The war price is going, and the South is planting again.' },
  { id: 'petroleum', name: 'Petroleum, crude at the wells', short: 'Petroleum', kind: 'commodity', sector: 'energy', unit: 'barrel', lot: 1000, base: 6.5, path: [[1865, 6.5], [1867, 2.4], [1869, 5.6], [1871, 4.3], [1873, 1.8], [1876, 2.5], [1878, 1.2], [1880, 0.95]], vol: 0.1, trade: 0.3, depth: 120, blurb: 'Oil Creek, in Pennsylvania. Every new field breaks the price, and one Cleveland refiner is buying the rest.' },
  { id: 'pork', name: 'Mess pork at Chicago', short: 'Pork', kind: 'commodity', sector: 'agriculture', unit: 'barrel', lot: 250, base: 30, path: [[1865, 30], [1867, 21], [1870, 26], [1873, 15], [1876, 19], [1879, 10], [1880, 13]], vol: 0.06, trade: 0.4, depth: 200, blurb: 'The packers\' staple and the favorite of the corner-makers in the provision pit.' },
  { id: 'corn', name: 'Corn, No. 2 mixed at Chicago', short: 'Corn', kind: 'commodity', sector: 'agriculture', unit: 'bushel', lot: 5000, base: 0.85, path: [[1865, 0.85], [1867, 1.0], [1869, 0.7], [1872, 0.35], [1874, 0.6], [1876, 0.45], [1878, 0.35], [1880, 0.38]], vol: 0.07, trade: 0.3, depth: 300, blurb: 'Fed to hogs, shipped to Liverpool, burned for fuel in the bad years on the prairie. The biggest crop in the country.' },
  { id: 'oats', name: 'Oats, No. 2 at Chicago', short: 'Oats', kind: 'commodity', sector: 'agriculture', unit: 'bushel', lot: 5000, base: 0.5, path: [[1865, 0.5], [1867, 0.6], [1870, 0.4], [1872, 0.25], [1874, 0.45], [1877, 0.3], [1880, 0.3]], vol: 0.06, trade: 0.2, depth: 150, blurb: 'Feed for the horses that still pull every cart in every city.' },
  { id: 'coffee', name: 'Coffee, Rio fair at New York', short: 'Coffee', kind: 'commodity', sector: 'agriculture', unit: 'pound', lot: 25000, base: 0.24, path: [[1865, 0.24], [1870, 0.15], [1873, 0.22], [1874, 0.24], [1877, 0.2], [1880, 0.15]], vol: 0.05, trade: 0.3, depth: 150, blurb: 'Imported from Brazil by the shipload. Every cargo that comes in early breaks the price.' },
  { id: 'sugar', name: 'Sugar, fair refining at New York', short: 'Sugar', kind: 'commodity', sector: 'agriculture', unit: 'pound', lot: 50000, base: 0.12, path: [[1865, 0.12], [1870, 0.1], [1875, 0.08], [1880, 0.075]], vol: 0.04, trade: 0.3, depth: 200, blurb: 'Raw sugar from Cuba and Louisiana, for the refiners of Brooklyn.' },
  { id: 'copper', name: 'Copper, Lake Superior ingot', short: 'Copper', kind: 'commodity', sector: 'metals', unit: 'pound', lot: 10000, base: 0.35, path: [[1865, 0.35], [1867, 0.25], [1870, 0.21], [1872, 0.35], [1873, 0.27], [1876, 0.22], [1878, 0.16], [1880, 0.2]], vol: 0.05, trade: 0.5, depth: 120, blurb: 'From the Calumet and Hecla and the Michigan peninsula. Wire for the telegraph and sheathing for ships.' },
  { id: 'pig-iron', name: 'Pig iron, No. 1 foundry at Philadelphia', short: 'Pig iron', kind: 'commodity', sector: 'metals', unit: 'ton', lot: 100, base: 46, path: [[1865, 46], [1866, 46], [1868, 39], [1870, 33], [1872, 48], [1873, 42], [1876, 22], [1878, 17], [1880, 28]], vol: 0.05, trade: 0.8, depth: 150, blurb: 'The furnaces of the Lehigh and the Schuylkill. It rises when the roads are building and falls when they stop.' },
];

/** Every instrument of every scenario; a game deals only in its own (see instrumentsOf). */
export const INSTRUMENTS: Instrument[] = [...NEW_YORK, ...LONDON_INSTRUMENTS, ...NEW_YORK_1853_INSTRUMENTS, ...INDIANA_INSTRUMENTS, ...BERLIN_INSTRUMENTS, ...TOKYO_INSTRUMENTS, ...WORLD_INSTRUMENTS];

const TRUNK = 'trunk-lines-1865';

/** Whether an instrument belongs to the market of the game in hand. */
export const ofScenario = (state: { scenarioId: string }, i: Instrument) => (i.scenario ?? TRUNK) === marketOf(state.scenarioId);

/** The instruments the game in hand deals in. */
export function instrumentsOf(state: { scenarioId: string }): Instrument[] {
  return INSTRUMENTS.filter((i) => ofScenario(state, i));
}

export const KIND_LABEL: Record<AssetKind, string> = { government: 'Government bonds', corporate: 'Corporate bonds', stock: 'Other stocks', commodity: 'Commodities' };
export const KIND_ORDER: AssetKind[] = ['government', 'corporate', 'stock', 'commodity'];
export const SECTOR_LABEL: Record<Sector, string> = { agriculture: 'Agriculture', metals: 'Metals', energy: 'Energy' };

/** The Exchange's groups, as the list shows them: each kind, with the commodity pits by sector. */
export const GROUPS: { id: string; label: string; has: (i: Instrument) => boolean }[] = [
  { id: 'government', label: KIND_LABEL.government, has: (i) => i.kind === 'government' },
  { id: 'corporate', label: KIND_LABEL.corporate, has: (i) => i.kind === 'corporate' },
  { id: 'stock', label: KIND_LABEL.stock, has: (i) => i.kind === 'stock' },
  { id: 'agriculture', label: 'Farm commodities', has: (i) => i.sector === 'agriculture' },
  { id: 'metals', label: 'Metal commodities', has: (i) => i.sector === 'metals' },
  { id: 'energy', label: 'Energy commodities', has: (i) => i.sector === 'energy' },
];

/** Whether an instrument is dealt in yet, by the scenario's own clock. */
export function listed(state: RailGameState, i: Instrument): boolean {
  return ofScenario(state, i) && (i.from === undefined || clockYear(state) >= i.from) && (i.to === undefined || clockYear(state) < i.to);
}

/** While Jay Cooke's house is open it finds the Northern Pacific's interest, and buys what bonds are offered. */
const cookeStands = (state: RailGameState, i: Instrument) => i.id === 'np-73' && houseShut(state, 'cooke') === null && onDates(state);
const COOKE_BUYS = 70;

/** Whether it has stopped paying its coupons or dividends. */
export function defaulted(state: RailGameState, i: Instrument): boolean {
  if (cookeStands(state, i)) return false;
  return i.defaults !== undefined && clockYear(state) >= i.defaults && (i.resumes === undefined || clockYear(state) < i.resumes);
}

export interface Exchange {
  prices: Record<string, number>;
  /** Month-end prices, oldest first, as far back as two years. */
  history: Record<string, number[]>;
  /** Lots you hold. */
  held: Record<string, number>;
  /** What you paid for what you hold, for the profit column. */
  cost: Record<string, number>;
  /** Weeks of this month the commodity pits have already traded. */
  week?: number;
  /** Your own dealing since the prices last moved. */
  tapes?: Record<string, AssetTape>;
  /** What you have sold short, by instrument. */
  short?: Record<string, { lots: number; proceeds: number; deposit: number }>;
  /** A baron's bear raid or corner now running. */
  op?: { baron: string; id: string; kind: 'raid' | 'corner'; left: number; push: number };
  /** Months of quiet before another operation may begin. */
  opRest?: number;
}

/** Weeks in a month, for the commodity pits. */
export const WEEKS = 4;
/** Commodities are priced every week; everything else at the month's end. */
export const weekly = (i: Instrument) => i.kind === 'commodity';
/** The week of the month a day falls in, counting from nothing. */
export const weekOf = (day: number) => Math.min(WEEKS - 1, Math.floor((day - 1) / 7));

export function instrument(id: string): Instrument | undefined {
  return INSTRUMENTS.find((i) => i.id === id);
}

/** The year by the scenario's own clock, whatever calendar a sandbox runs on. */
function clockYear(state: RailGameState): number {
  return state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;
}

/** What an instrument is really worth this month, before the market's mood. */
export function trueValue(state: RailGameState, i: Instrument): number {
  const y = clockYear(state);
  let v = i.base;
  if (i.path) {
    const p = i.path;
    if (y <= p[0]![0]) v = p[0]![1];
    else if (y >= p[p.length - 1]![0]) v = p[p.length - 1]![1];
    else {
      const k = p.findIndex(([year]) => year > y);
      const [y0, v0] = p[k - 1]!;
      const [y1, v1] = p[k]!;
      v = v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
    }
  } else if (i.drift) v = i.base * (1 + i.drift) ** Math.max(0, y - (i.scenario === 'railway-mania-1844' || i.scenario === 'germany-1844' ? 1844 : i.scenario === 'japan-1881' ? 1881 : 1865));
  if (cookeStands(state, i)) v = Math.max(v, COOKE_BUYS);
  // A big harvest cheapens the crop, a short one dears it.
  const market = v * (1 + (i.market ?? 0) * (state.market - 1));
  // Where the goods have markets of their own, the pit follows what they fetch there. The harvest and the state of trade are in that price already.
  const local = regionalFactor(state, i.id);
  return local === undefined ? market * (1 + (i.trade ?? 0) * (state.economy - 1)) * harvestPriceFactor(state, i.id) : market * local;
}

/** A number near a standard normal, fixed for this game, month and instrument, so the railroads' own dice are not disturbed. */
export function chance(state: RailGameState, id: string, week = 0, ym = state.year * 12 + state.month): number {
  let h = (state.seed ^ (ym * 2654435761) ^ (week * 40503)) >>> 0;
  for (let k = 0; k < id.length; k++) h = Math.imul(h ^ id.charCodeAt(k), 16777619) >>> 0;
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489917) >>> 0;
    sum += (h >>> 0) / 2 ** 32;
  }
  return (sum - 2) * Math.sqrt(3);
}

const tick = (i: Instrument, p: number) => (i.base < 10 ? Math.round(p * 1000) / 1000 : Math.round(p * 8) / 8);

/** The exchange as it stands, opened at this month's values when a game has none yet. */
export function exchangeOf(state: RailGameState): Exchange {
  if (state.exchange) return state.exchange;
  const prices: Record<string, number> = {};
  const history: Record<string, number[]> = {};
  for (const i of instrumentsOf(state)) {
    prices[i.id] = tick(i, trueValue(state, i));
    history[i.id] = [prices[i.id]!];
  }
  return { prices, history, held: {}, cost: {} };
}

/** What your lots would fetch, at the quoted prices. */
export function exchangeWorth(state: RailGameState): number {
  const x = state.exchange;
  if (!x) return 0;
  let worth = 0;
  for (const [id, lots] of Object.entries(x.held)) {
    const i = instrument(id);
    if (i) worth += lots * i.lot * (x.prices[id] ?? 0);
  }
  // A short sale counts for the money held against it, less what buying it back would cost.
  for (const [id, p] of Object.entries(x.short ?? {})) {
    const i = instrument(id);
    if (i) worth += p.deposit + p.proceeds - p.lots * i.lot * (x.prices[id] ?? 0);
  }
  return worth;
}

/** What each side of a trade on the Exchange pays in commission and half the dealers' spread, as a share of its money. */
export const EXCHANGE_DEALING = 0.0025;

/**
 * Your own dealing in an instrument since its price last moved, as for railroad
 * shares: the price before you began and the lots bought, less those sold (a
 * short sale counts as a sale). The quotation follows one curve, so a round trip
 * while the clock stands still comes back to where it began.
 */
export interface AssetTape { base: number; net: number }

const impactPerLot = (i: Instrument) => 0.01 / Math.max(1, i.depth);

function assetWalk(state: RailGameState, id: string, lots: number): { gross: number; end: number; tape: AssetTape } {
  const i = instrument(id)!;
  const x = exchangeOf(state);
  const price = x.prices[id] ?? i.base;
  const k = impactPerLot(i);
  const t0 = x.tapes?.[id];
  const t = t0 && tick(i, t0.base * Math.exp(k * t0.net)) === price ? t0 : { base: price, net: 0 };
  const p0 = t.base * Math.exp(k * t.net);
  const end = t.base * Math.exp(k * (t.net + lots));
  const gross = lots === 0 ? 0 : Math.abs(end - p0) / k;
  return { gross, end, tape: { base: t.base, net: t.net + lots } };
}

/** The price a trade of so many lots would average, after its own weight on the market and the dealing cost. Lots above zero buy; below, sell. */
export function assetFill(state: RailGameState, id: string, lots: number): number {
  if (lots === 0) return exchangeOf(state).prices[id] ?? instrument(id)!.base;
  const avg = assetWalk(state, id, lots).gross / Math.abs(lots);
  return avg * (lots > 0 ? 1 + EXCHANGE_DEALING : 1 - EXCHANGE_DEALING);
}

/** Print your trade on the quotation: it moves the whole way the trade took it. Mutates the exchange, which the caller has already copied. */
export function printAsset(state: RailGameState, id: string, lots: number): void {
  const i = instrument(id)!;
  const { end, tape } = assetWalk(state, id, lots);
  const x = state.exchange!;
  x.prices[id] = tick(i, end);
  (x.tapes ??= {})[id] = tape;
}

/** Why you cannot make this trade, or null. Lots above zero buy; below, sell. */
export function assetProblem(state: RailGameState, id: string, lots: number): string | null {
  const i = instrument(id);
  if (!i) return 'Nothing of that name is dealt in.';
  if (!Number.isInteger(lots) || lots === 0) return 'Name a number of lots.';
  if (lots > 0 && !listed(state, i)) return 'Not yet issued.';
  const x = exchangeOf(state);
  if (lots > 0 && x.short?.[id]) return 'You are short of it, so buy in your short first.';
  if (lots < 0 && (x.held[id] ?? 0) < -lots) return 'You do not hold so many.';
  if (Math.abs(lots) > i.depth * 20) return 'The market will not take so much at once.';
  if (lots > 0 && state.cash < assetFill(state, id, lots) * lots * i.lot) return 'You do not have the cash.';
  return null;
}

/** Buy or sell on the exchange. Mutates the state; the caller checks assetProblem first. */
export function tradeAsset(state: RailGameState, id: string, lots: number, news: RailNews[]): void {
  const i = instrument(id)!;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const fill = assetFill(state, id, lots);
  const sum = fill * lots * i.lot;
  const held = x.held[id] ?? 0;
  if (lots > 0) x.cost[id] = (x.cost[id] ?? 0) + sum;
  else x.cost[id] = held > 0 ? (x.cost[id] ?? 0) * ((held + lots) / held) : 0;
  state.cash -= sum;
  recordDeal(state, { side: lots > 0 ? 'buy' : 'sell', id, qty: Math.abs(lots), amount: Math.abs(sum), exchange: true });
  x.held[id] = held + lots;
  if (x.held[id] === 0) {
    delete x.held[id];
    delete x.cost[id];
  }
  // Your order leaves its mark on the quotation.
  printAsset(state, id, lots);
  const n = Math.abs(lots);
  news.push({ kind: 'market', text: `You ${lots > 0 ? 'buy' : 'sell'} ${n.toLocaleString('en-US')} ${n === 1 ? 'lot' : 'lots'} of ${i.short} at ${quote(i, fill)}, ${coin(Math.abs(sum))} in all.` });
}

/** A price as the tape prints it. */
export function quote(i: Instrument, price: number): string {
  return i.base < 10 ? `${coin(price, i.base < 1 ? 3 : 2)}` : `${coin(price, 2)}`;
}

/** What your holding pays in a year. */
export function assetIncome(state: RailGameState): number {
  return assetIncomes(state).reduce((s, [, a]) => s + a, 0);
}

/** The same, paper by paper. */
function assetIncomes(state: RailGameState): [id: string, amount: number][] {
  return Object.entries(state.exchange?.held ?? {}).flatMap(([id, lots]) => {
    const i = instrument(id);
    return !i || defaulted(state, i) ? [] : [[id, lots * i.lot * (i.income ?? 0)] as [string, number]];
  });
}

/** Whether Jay Cooke went down this month, by his books. On a map of another part of the world he always goes on his day. */
const cookeFell = (state: RailGameState) => !onDates(state) || shutThisMonth(state, 'cooke');
/** Whether other houses went down this month in a run that did not take him. */
const othersFell = (state: RailGameState) => !cookeFell(state) && state.bankBooks?.run?.at === state.year * 12 + state.month - 1;

/** Dated shocks, when history is on its own calendar. */
const SHOCKS: { scenario?: string; year: number; month: number; day?: number; id?: string; kind?: AssetKind; by: number; text: string; if?: (state: RailGameState) => boolean }[] = [
  { year: 1869, month: 9, day: 24, id: 'gold', by: 0.2, text: 'Gold is run up to 162 in the Gold Room on Friday the 24th. The Treasury sells four millions at noon and the price breaks thirty points in a quarter of an hour.' },
  { year: 1869, month: 10, id: 'gold', by: -0.17, text: 'The gold corner is over. Half of Broad Street cannot say what it owes.' },
  { year: 1873, month: 9, day: 20, kind: 'stock', by: -0.2, text: 'With Jay Cooke and Company closed, everything on the list is offered and nothing is bid.', if: cookeFell },
  { year: 1873, month: 9, day: 20, kind: 'stock', by: -0.14, text: 'With banking houses shut all along Nassau Street, everything on the list is offered and little is bid.', if: othersFell },
  { year: 1873, month: 9, day: 20, id: 'us-520', by: -0.04, text: 'Even governments are sold to raise money.', if: cookeFell },
  { year: 1879, month: 1, day: 2, id: 'gold', by: 0, text: 'The Treasury pays its notes in coin. Gold stands at par and the Gold Room has nothing left to deal in.' },
  { scenario: 'railway-mania-1844', year: 1845, month: 2, id: 'pennsylvania-5', by: 0.1, text: 'Pennsylvania pays its coupons again. The Reverend Sydney Smith is said to be selling.' },
  { scenario: 'railway-mania-1844', year: 1847, month: 10, day: 25, kind: 'stock', by: -0.12, text: 'The Bank will not discount on Consols. Everything on the list is offered in Capel Court and the jobbers will not make a price.' },
  { scenario: 'railway-mania-1844', year: 1847, month: 10, day: 25, id: 'gb-consols', by: -0.03, text: 'Consols touch seventy-nine. Men are selling the funds to meet their calls.' },
  { scenario: 'railway-mania-1844', year: 1848, month: 3, id: 'french-rentes', by: -0.15, text: 'The King of the French has fled to England as plain Mr. Smith. The Bourse is shut for a week, and the Rentes open at fifty when it is not.' },
  { scenario: 'railway-mania-1844', year: 1896, month: 1, day: 2, id: 'chartered', by: -0.2, text: 'Dr. Jameson has ridden into the Transvaal with five hundred of the Chartered Company\'s police to start a revolution that nobody else had turned up for. He is in jail at Pretoria.' },
  { scenario: 'railway-mania-1844', year: 1896, month: 1, day: 2, id: 'rand-mines', by: -0.12, text: 'Throgmorton Street is full of men selling Kaffirs after the House has shut, by the light of the lamps.' },
  { scenario: 'railway-mania-1844', year: 1907, month: 10, day: 24, id: 'underground-notes', by: -0.1, text: 'New York cannot find money for anybody, and the Underground\'s notes fall due in June. They are offered at forty.' },
  { scenario: 'railway-mania-1844', year: 1910, month: 4, day: 14, id: 'linggi', by: 0.12, text: 'Rubber is at twelve shillings a pound, and forty rubber companies have come out in a month. One of them turned out to have no trees.' },
  { scenario: 'germany-1844', year: 1846, month: 2, id: 'de-polish', by: -0.06, text: 'There is a rising in Cracow, and the peasants of Galicia are killing their landlords. Polish bonds are sold in Berlin and Breslau at whatever they will bring.' },
  { scenario: 'germany-1844', year: 1848, month: 3, day: 18, kind: 'stock', by: -0.15, text: 'With barricades in the Breite Strasse the Berlin Exchange does no business at all. When it opens nobody bids.' },
  { scenario: 'germany-1844', year: 1848, month: 3, day: 18, id: 'de-metalliques', by: -0.25, text: 'Prince Metternich has fled Vienna in a laundry cart. Frankfurt, which holds more Metalliques than anyone, sells them at half what it gave.' },
  { scenario: 'germany-1844', year: 1857, month: 11, day: 23, kind: 'stock', by: -0.12, text: 'Hamburg has stopped paying. In Berlin the new banks\' shares are offered from the opening bell and there are no takers.' },
  { scenario: 'germany-1844', year: 1859, month: 4, day: 29, id: 'de-metalliques', by: -0.25, text: 'The Austrians have crossed into Piedmont and mean to fight France. Metalliques fall to a quarter of their face.' },
  { scenario: 'japan-1881', year: 1881, month: 10, day: 21, id: 'jp-silver', by: 0, text: 'Count Matsukata has the Finance Ministry, and has begun to burn paper money.' },
  { scenario: 'japan-1881', year: 1882, month: 7, day: 23, kind: 'stock', by: -0.05, text: 'The legation in Seoul is burned and the minister has got away in an open boat. Kabutocho sells first and asks afterward.' },
  { scenario: 'japan-1881', year: 1886, month: 1, day: 4, id: 'jp-silver', by: 0, text: 'From today the government\'s paper is paid in silver, yen for yen. Hardly anyone comes to the counter.' },
  { scenario: 'japan-1881', year: 1889, month: 3, day: 11, id: 'jp-copper', by: -0.25, text: 'The copper syndicate has failed in Paris and its bank with it. Osaka hears by cable and stops the furnaces.' },
  { scenario: 'japan-1881', year: 1890, month: 1, day: 20, kind: 'stock', by: -0.06, text: 'The new year brings calls on forty new companies at once. Everything in Kabutocho is offered to pay for something else.' },
  ...WORLD_SHOCKS,
];

const shockKey = (s: typeof SHOCKS[number]) => `exchange-shock:${s.id ?? s.kind}:${s.year}-${s.month}`;
const processedShock = (state: RailGameState, s: typeof SHOCKS[number]) => (s.if && !s.if(state)) || s.day !== undefined && state.events.includes(shockKey(s));
/** Whether the Exchange follows history: always, but in a sandbox played by the dice or on a moved calendar. */
const onHistory = (state: RailGameState) => (!state.sandbox || state.sandbox.history) && !(state.sandbox?.shift ?? 0);

/** The shocks that fall today and have not yet struck. */
export function shocksToday(state: RailGameState): typeof SHOCKS {
  if (!onHistory(state)) return [];
  return SHOCKS.filter((s) => s.year === state.year && s.month === state.month && s.day === state.clock.day &&
    (s.scenario ?? TRUNK) === marketOf(state.scenarioId) && !processedShock(state, s) && instrumentsOf(state).some((i) => (s.id ? s.id === i.id : s.kind === i.kind)));
}

/** Strike today's shocks: the quotations and their bulletins together, booked so the month's end does not strike again. Mutates the state. */
export function datedShocks(state: RailGameState, news: RailNews[]): void {
  const today = shocksToday(state);
  if (!today.length) return;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  delete x.tapes;
  for (const s of today) {
    for (const i of instrumentsOf(state)) {
      if (s.id ? s.id !== i.id : s.kind !== i.kind) continue;
      x.prices[i.id] = Math.max(i.base * 0.02, tick(i, (x.prices[i.id] ?? trueValue(state, i)) * (1 + s.by)));
    }
    state.events.push(shockKey(s));
    news.push({ kind: 'market', text: s.text });
  }
}

/** The Exchange's scheduled shocks not yet committed this month. */
export function shocksDue(state: RailGameState): string[] {
  if (!onHistory(state)) return [];
  return SHOCKS.filter((s) => (s.scenario ?? TRUNK) === marketOf(state.scenarioId) && s.year === state.year && s.month === state.month && s.by !== 0 && !processedShock(state, s)).map((s) => s.text);
}

/** One week's trading in the commodity pits: a quarter of a month's pull toward value, and half its noise. */
function weekStep(state: RailGameState, x: Exchange, i: Instrument, week: number): number {
  const value = trueValue(state, i);
  const p = x.prices[i.id] ?? value;
  const wild = state.sandbox?.volatility ?? 1;
  return Math.max(i.base * 0.02, tick(i, p + 0.085 * (value - p) + p * (i.vol / 2) * wild * chance(state, i.id, week + 1)));
}

/** How far a railroad share moves toward its fair price in a week's trading. */
export const RAIL_WEEK_PULL = 0.07;

/** Bring the pits up to a week of the month (0 to 3). Mutates the state; does nothing if they are there already. */
export function exchangeWeek(state: RailGameState, week: number): void {
  const done = state.exchange?.week ?? 0;
  if (week <= done) return;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  delete x.tapes;
  for (let w = done; w < Math.min(week, WEEKS - 1); w++) {
    for (const i of instrumentsOf(state)) if (weekly(i)) x.prices[i.id] = weekStep(state, x, i, w);
    // Railroad shares trade through the month too; the month's close still sets the chart.
    for (const [id, c] of Object.entries(state.companies)) {
      delete c.tape;
      const p = closelyHeld(state, id) ? fairPrice(c, state.market) : c.price + RAIL_WEEK_PULL * (fairPrice(c, state.market) - c.price) + c.price * 0.0125 * Math.min(1, noiseScale(state, id)) * (state.sandbox?.volatility ?? 1) * chance(state, `rr-${id}`, w + 1);
      c.price = Math.max(2, Math.round(Math.max(p, holdFloor(state, id)) * 8) / 8);
    }
    firmsWeek(state, w + 1);
  }
  x.week = Math.min(week, WEEKS - 1);
}

/** An instrument leaves the list: what you hold is paid at the last price, and what you owe is bought in at it. Mutates the state. */
function windUp(state: RailGameState, x: Exchange, i: Instrument, news: RailNews[]): void {
  const price = x.prices[i.id] ?? trueValue(state, i);
  const lots = x.held[i.id] ?? 0;
  const s = x.short?.[i.id];
  if (lots > 0) {
    const paid = lots * i.lot * price;
    state.cash += paid;
    news.push({ kind: 'market', text: `${i.name} is taken off the list. Your holding is paid out at ${coin(paid)}.` });
  }
  if (s) state.cash += s.deposit + s.proceeds - s.lots * i.lot * price;
  delete x.held[i.id];
  delete x.cost[i.id];
  if (x.short) delete x.short[i.id];
}

/** A month on the exchange: prices move, shocks land, and in June and December the coupons and dividends are paid. Mutates the state. */
export function exchangeMonth(state: RailGameState, news: RailNews[]): void {
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  delete x.tapes;
  const wild = state.sandbox?.volatility ?? 1;
  const history = onHistory(state);
  for (const i of instrumentsOf(state)) if (weekly(i)) for (let w = x.week ?? 0; w < WEEKS - 1; w++) x.prices[i.id] = weekStep(state, x, i, w);
  x.week = 0;
  const here = instrumentsOf(state);
  for (const i of here) {
    const value = trueValue(state, i);
    const p = x.prices[i.id] ?? value;
    let next = weekly(i) ? weekStep(state, x, i, WEEKS - 1) : p + 0.3 * (value - p) + p * i.vol * wild * chance(state, i.id);
    if (history) for (const s of SHOCKS) {
      if (processedShock(state, s) || (s.scenario ?? TRUNK) !== marketOf(state.scenarioId) || s.year !== state.year || s.month !== state.month || (s.id ? s.id !== i.id : s.kind !== i.kind)) continue;
      next *= 1 + s.by;
      if (s.id || i.id === here.find((k) => k.kind === s.kind)!.id) news.push({ kind: 'market', text: s.text });
    }
    x.prices[i.id] = Math.max(i.base * 0.02, tick(i, next));
    const h = [...(x.history[i.id] ?? []), x.prices[i.id]!];
    x.history[i.id] = h.slice(-25);
  }
  for (const i of here) if (i.to !== undefined && clockYear(state) >= i.to) windUp(state, x, i, news);
  if (state.month === 6 || state.month === 12) {
    const paid = assetIncome(state) / 2;
    if (paid > 0) {
      state.cash += paid;
      for (const [id, a] of assetIncomes(state)) noteIncome(state, `asset:${id}`, a / 2);
      news.push({ kind: 'dividend', text: `Coupons and dividends on what you hold outside the railroads come to ${coin(paid)} this half year.` });
    }
  }
}

/** What the papers print about an instrument: the company's books for a stock, and the month's dealings for all. */
export interface Fundamentals {
  /** Gross receipts a year, for a stock. */
  revenue?: number;
  /** Earnings a share in the last year. */
  eps?: number;
  /** Price over earnings, where there are earnings. */
  pe?: number;
  /** Bonded debt. */
  debt?: number;
  /** Shares out times the price. */
  cap?: number;
  /** Units dealt in this month on the Street, the whole market's and not only yours. */
  volume: number;
}

/** Units dealt on the Street in a month, this one or some months back: a few times the depth, more when the price moves. */
export function volumeAt(state: RailGameState, i: Instrument, back: number): number {
  const h = exchangeOf(state).history[i.id] ?? [];
  const at = h.length - 1 - back;
  const price = h[at] ?? exchangeOf(state).prices[i.id] ?? i.base;
  const prev = h[at - 1] ?? price;
  const change = prev > 0 ? Math.abs(price / prev - 1) : 0;
  return Math.round(i.depth * i.lot * 4 * (1 + change * 15) * Math.exp(0.25 * chance(state, `vol-${i.id}`, 0, state.year * 12 + state.month - back)));
}

export function fundamentals(state: RailGameState, i: Instrument): Fundamentals {
  const x = exchangeOf(state);
  const price = x.prices[i.id] ?? i.base;
  const volume = volumeAt(state, i, 0);
  if (!i.books) return { volume };
  // Earnings follow what the company is worth.
  const eps = i.books.eps * (trueValue(state, i) / i.base);
  const revenue = (eps * i.books.shares) / i.books.margin;
  return { volume, eps, revenue, pe: eps > 0.05 ? price / eps : undefined, debt: i.books.debt, cap: price * i.books.shares };
}

/** What one lot is, in words. */
export function lotWords(i: Instrument): string {
  const n = i.lot.toLocaleString('en-US');
  if (i.kind === 'government' || i.kind === 'corporate') return `${n} bonds`;
  if (i.id === 'gold') return `${coin(i.lot * 100)} in coin`;
  return `${n} ${i.unit}s`;
}
