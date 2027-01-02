import type { Good } from '../regionMarkets';
import type { City } from '../types';
import { FOREIGN_MAPS } from './foreignMarkets';
import { WORLD_MARKETS } from './worldMarkets';

// The trade centers each map's goods are priced at. Every town, edge towns
// too, trades at the center nearest to it. A scenario with no entry here has
// no regional markets yet, and plays as it always has.

/** A figure that goes with the country's growth, or its course by the record, drawn straight between the years given. */
export type Course = number | [year: number, value: number][];

export interface MarketCenter {
  /** The city the region's prices are quoted at. */
  id: string;
  /** Where its railroads end, when they stop across the river from it. */
  rail?: string;
  /** Thousands of tons of grain a year that go down the river from here to the South and New Orleans, off the map. The war stops them. */
  downriver?: number;
  /** Thousands of tons a year of any good that leave the map from here another way, by the lakes to the East or by wagon to the mines. */
  outward?: Partial<Record<Good, Course>>;
  /** Goods that come in here from beyond the map in an ordinary year, by boat for the most part: thousands of tons, and what they cost landed against the ordinary price. */
  inward?: Partial<Record<Good, [tons: Course, price: Course]>>;
}

/** Centers that trade with one another by water. */
export interface Waters {
  centers: string[];
  /** The ice stops the boats in the winter. */
  ice?: boolean;
  /** What the boats charge against the river steamers. Canals with many locks and tolls charge more. */
  toll?: number;
}

/** Coal towns whose miners go out together. */
export interface CoalField {
  id: string;
  /** As the papers name it, after "the". */
  name: string;
  towns: string[];
  /** The strikes the record tells of, from one month to another. A field with none here strikes by the dice. */
  strikes?: [from: [year: number, month: number], to: [year: number, month: number]][];
}

/** A river that comes over the railroads on its banks. */
export interface FloodRiver {
  /** As the bridges name it. */
  name: string;
  towns: string[];
  /** The floods the record tells of. A river with none here floods by the dice. */
  floods?: [year: number, month: number][];
}

export interface MarketMap {
  /** The year the map opens. From the year after it, old plant in the works begins to fall behind (worksPlant.ts). */
  opens: number;
  centers: MarketCenter[];
  /** Which centers the boats join. Without this it goes by the waters the towns themselves are on. */
  waters?: Waters[];
  /** What comes in from beyond the map and leaves it crosses the sea or a border, and is counted as foreign trade. */
  foreign?: boolean;
  /** What the country uses keeps pace with what it makes and what comes in, as it does over a long game. Without this it goes with the growth of the towns. */
  paced?: boolean;
  /** The part of a year's landings the seaports keep in store for the country behind them. Without this they keep what their own towns use. */
  stores?: number;
  /** What the map's farms grow against their crop at its opening, apart from the growth of its towns. Without this they grow with the towns, as new country does. */
  farms?: [year: number, crop: number][];
  /** What good railroad bonds pay here against America's, by the year. */
  interest?: [year: number, level: number][];
  /** Grain sent abroad in a year, in thousands of tons drawn straight between the years given, and each port's part of it. Without this it is the whole country's, shared by the ports' own trade. */
  exports?: { tons: [year: number, tons: number][]; ports: Record<string, number> };
  /** The part of the iron in new track that is made or landed at the map's own markets. The rest comes to the railhead as rails from beyond it. All of it, when missing. */
  railsHere?: number;
  /** Roads whose new lines the government stands behind with its bonds or its land, and what men ask on their bonds for a line not yet built. */
  backed?: Record<string, number>;
  /** The centers whose schooners and steamers trade along the coast all the year round. */
  coast?: string[];
  /** Thousands of tons of pig iron a year from each town's furnaces, and those of the country around it, at the opening. */
  iron: Record<string, number>;
  /** Thousands of tons of coal a year from pits that sell beside the shaft, and send none by the railroads. */
  pits?: Record<string, number>;
  /**
   * How fast the country's trade in each good grew a year beyond the growth of
   * its towns, as coal took over from wood and iron from both.
   */
  spread: Record<Good, number>;
  fields: CoalField[];
  rivers: FloodRiver[];
  /** Chance of a flood on a river with no record, by the month, where the rains or the snow come at other times than America's. */
  floodMonths?: number[];
  /** The commodities on the Exchange that follow a good's price at one of the centers. */
  exchange: Record<string, { good: Good; at: string }>;
}

const MAPS: Record<string, MarketMap> = {
  ...FOREIGN_MAPS,
  ...WORLD_MARKETS,
  'trunk-lines-1865': {
    opens: 1865,
    centers: [
      { id: 'boston' }, { id: 'new-york' }, { id: 'philadelphia' }, { id: 'baltimore' }, { id: 'richmond-va' }, { id: 'buffalo' }, { id: 'montreal' },
      { id: 'pittsburgh' }, { id: 'cleveland' }, { id: 'cincinnati', downriver: 150 }, { id: 'chicago' }, { id: 'st-louis', rail: 'east-st-louis', downriver: 500 },
    ],
    coast: ['boston', 'new-york', 'philadelphia', 'baltimore', 'richmond-va'],
    // About 830,000 tons were made in 1865. The Lehigh and the Schuylkill made
    // the most, on anthracite, then the Shenango and the Mahoning. The split
    // among the towns is approximate.
    iron: { reading: 190, philadelphia: 90, scranton: 75, harrisburg: 80, altoona: 40, johnstown: 50, pittsburgh: 60, youngstown: 95, cleveland: 15, cincinnati: 45, baltimore: 35, 'richmond-va': 15, 'new-york': 15, albany: 20, 'st-louis': 10 },
    // The Belleville pits in the bluffs over the river warmed St. Louis. The figure is approximate.
    pits: { 'east-st-louis': 120 },
    spread: { grain: 0, coal: 0.02, iron: 0.045 },
    // The anthracite strikes follow the histories of the miners' union. The
    // suspension of 1869 ended field by field. In 1875 the Scranton men took
    // the cut and worked on, and in 1877 they were out alone.
    fields: [
      { id: 'schuylkill', name: 'Schuylkill', towns: ['pottsville', 'reading'], strikes: [[[1868, 7], [1868, 8]], [[1869, 5], [1869, 6]], [[1870, 4], [1870, 7]], [[1871, 1], [1871, 5]], [[1875, 1], [1875, 6]]] },
      { id: 'lehigh', name: 'Lehigh', towns: ['mauch-chunk'], strikes: [[[1869, 5], [1869, 6]], [[1871, 1], [1871, 5]], [[1875, 1], [1875, 6]]] },
      { id: 'wyoming', name: 'Wyoming Valley', towns: ['wilkes-barre'], strikes: [[[1869, 5], [1869, 8]], [[1871, 1], [1871, 4]], [[1875, 2], [1875, 6]]] },
      { id: 'lackawanna', name: 'Lackawanna', towns: ['scranton', 'binghamton'], strikes: [[[1869, 5], [1869, 8]], [[1870, 12], [1871, 5]], [[1877, 8], [1877, 10]]] },
      { id: 'blossburg', name: 'Blossburg', towns: ['elmira'] },
      { id: 'cumberland', name: 'Cumberland', towns: ['cumberland'] },
      { id: 'pittsburgh', name: 'Pittsburgh', towns: ['pittsburgh', 'steubenville', 'wheeling'] },
    ],
    // The dated floods are the Weather Service's for the middle states.
    rivers: [
      { name: 'Susquehanna River', towns: ['harrisburg', 'williamsport', 'wilkes-barre', 'binghamton'], floods: [[1865, 3], [1868, 3], [1875, 3]] },
      { name: 'Schuylkill River', towns: ['reading', 'pottsville'], floods: [[1869, 10], [1877, 10]] },
      { name: 'Potomac River', towns: ['cumberland', 'martinsburg', 'hagerstown'], floods: [[1870, 10], [1877, 11]] },
      { name: 'James River', towns: ['lynchburg', 'charlottesville', 'staunton'], floods: [[1869, 11], [1870, 10], [1877, 11]] },
      { name: 'Ohio River', towns: ['wheeling', 'steubenville', 'parkersburg', 'madison-in', 'louisville', 'evansville'] },
      { name: 'Mohawk River', towns: ['schenectady', 'utica'] },
      { name: 'Mississippi River', towns: ['east-st-louis', 'st-louis', 'alton'] },
    ],
    exchange: { wheat: { good: 'grain', at: 'chicago' }, corn: { good: 'grain', at: 'chicago' }, 'pig-iron': { good: 'iron', at: 'philadelphia' } },
  },
  // The iron of the other maps is by town about 1850 to 1865, from the
  // ironmasters' lists, rounded. Railroad Fever and the Gateway to Chicago
  // count every town's freight small, and their iron, coal and boats are set
  // to the same measure. What comes in by boat is approximate everywhere.
  'ny-central-1853': {
    opens: 1853,
    centers: [
      { id: 'boston', inward: { coal: [50, 1.3] } }, { id: 'new-york' }, { id: 'easton' }, { id: 'scranton' }, { id: 'albany' }, { id: 'syracuse' }, { id: 'buffalo' }, { id: 'toronto' }, { id: 'cleveland' }, { id: 'pittsburgh', outward: { coal: 250, iron: 20 } },
    ],
    coast: ['boston', 'new-york'],
    // The Erie Canal and the lakes, the colliers from the Delaware that work the coast all winter, the Delaware and Hudson, and the canal from the Beaver to Akron and the lake.
    waters: [
      { centers: ['new-york', 'albany', 'syracuse', 'buffalo', 'toronto', 'cleveland'], ice: true }, { centers: ['easton', 'new-york', 'boston'] }, { centers: ['new-york', 'scranton', 'albany'], ice: true },
      { centers: ['pittsburgh', 'cleveland'], ice: true },
    ],
    exports: { tons: [[1853, 350], [1854, 500], [1856, 520], [1858, 420], [1860, 330], [1862, 900], [1863, 850], [1865, 400], [1869, 650]], ports: { 'new-york': 0.88, boston: 0.12 } },
    railsHere: 0.6,
    iron: {
      'edge-philadelphia': 80, allentown: 70, pottsville: 25, scranton: 25, pittsburgh: 40, youngstown: 15, 'new-castle': 10, bellefonte: 15, altoona: 15, troy: 10, albany: 10, paterson: 5, poughkeepsie: 10,
      'new-york': 10, carthage: 3, plattsburgh: 8, taunton: 4, pittsfield: 8, erie: 6, buffalo: 5, cleveland: 5,
    },
    spread: { grain: 0, coal: 0.035, iron: 0.03 },
    // John Bates's union led the Schuylkill men out in 1849, before the map opens. The strike of 1858 was put down by the militia.
    fields: [
      { id: 'schuylkill', name: 'Schuylkill', towns: ['pottsville'], strikes: [[[1858, 5], [1858, 6]], [[1868, 7], [1868, 8]], [[1869, 5], [1869, 6]]] },
      { id: 'lehigh', name: 'Lehigh', towns: ['mauch-chunk'], strikes: [[[1869, 5], [1869, 6]]] },
      { id: 'wyoming', name: 'Wyoming Valley', towns: ['wilkes-barre'], strikes: [[[1869, 5], [1869, 8]]] },
      { id: 'lackawanna', name: 'Lackawanna', towns: ['scranton', 'carbondale'], strikes: [[[1869, 5], [1869, 8]]] },
      { id: 'blossburg', name: 'Blossburg', towns: ['corning', 'elmira'] },
      { id: 'pittsburgh', name: 'Pittsburgh', towns: ['pittsburgh', 'steubenville'] },
    ],
    rivers: [
      { name: 'Hudson River', towns: ['albany', 'troy'], floods: [[1857, 2]] },
      { name: 'Connecticut River', towns: ['hartford', 'springfield-ma', 'northampton-ma', 'middletown-ct'], floods: [[1854, 5], [1862, 4]] },
      { name: 'Genesee River', towns: ['rochester', 'geneseo'], floods: [[1865, 3]] },
      { name: 'Susquehanna River', towns: ['williamsport', 'binghamton', 'wilkes-barre', 'towanda'], floods: [[1865, 3], [1868, 3]] },
      { name: 'Delaware River', towns: ['easton', 'port-jervis'], floods: [[1862, 6]] },
      { name: 'Lehigh River', towns: ['mauch-chunk', 'allentown'], floods: [[1862, 6]] },
      { name: 'Mohawk River', towns: ['schenectady', 'utica'] },
      { name: 'Ohio River', towns: ['pittsburgh', 'steubenville'], floods: [[1862, 1], [1865, 3]] },
    ],
    exchange: { 'ny53-wheat': { good: 'grain', at: 'new-york' }, 'ny53-flour': { good: 'grain', at: 'new-york' }, 'ny53-pig-iron': { good: 'iron', at: 'easton' } },
  },
  'indiana-1840': {
    opens: 1840,
    centers: [
      { id: 'chicago', outward: { grain: 70 }, inward: { iron: [4, 1.1], coal: [6, 1.4] } }, { id: 'detroit', outward: { grain: 60 }, inward: { iron: [2, 1.1], coal: [4, 1.3] } }, { id: 'toledo', outward: { grain: 130 }, inward: { iron: [8, 1.05], coal: [20, 1.2] } },
      { id: 'lafayette' }, { id: 'indianapolis', downriver: 8 }, { id: 'cincinnati', downriver: 90, inward: { iron: [16, 0.95], coal: [60, 0.95] } }, { id: 'columbus-oh' }, { id: 'louisville', downriver: 50, inward: { iron: [5, 1], coal: [14, 1] } }, { id: 'evansville', downriver: 60 },
    ],
    waters: [{ centers: ['chicago', 'detroit', 'toledo'], ice: true }, { centers: ['toledo', 'lafayette'], ice: true }, { centers: ['cincinnati', 'toledo'], ice: true }, { centers: ['cincinnati', 'louisville', 'evansville'] }],
    railsHere: 0.2,
    iron: { 'portsmouth-oh': 14, 'grayson-ky': 7, cincinnati: 2 },
    // The Hocking Canal brought Nelsonville coal to Columbus.
    pits: { 'columbus-oh': 8 },
    spread: { grain: 0, coal: 0.04, iron: 0.03 },
    fields: [{ id: 'wabash', name: 'Wabash', towns: ['brazil-in', 'terre-haute', 'clinton-in'] }],
    // Cincinnati's own record has the Ohio at its highest of these years in December 1847.
    rivers: [
      { name: 'Ohio River', towns: ['madison', 'lawrenceburg', 'new-albany', 'jeffersonville', 'evansville'], floods: [[1847, 12], [1862, 1], [1865, 3], [1867, 3]] },
      { name: 'White River', towns: ['indianapolis', 'martinsville', 'anderson'], floods: [[1847, 1]] },
      { name: 'Miami River', towns: ['dayton', 'hamilton-oh', 'troy-oh', 'piqua'], floods: [[1847, 1], [1866, 9]] },
      { name: 'Wabash River', towns: ['lafayette', 'terre-haute', 'vincennes', 'logansport'] },
    ],
    exchange: { 'in-corn': { good: 'grain', at: 'cincinnati' }, 'in-flour': { good: 'grain', at: 'cincinnati' }, 'in-coal': { good: 'coal', at: 'cincinnati' } },
  },
  'gateway-1847': {
    opens: 1847,
    centers: [
      { id: 'chicago' }, { id: 'milwaukee', inward: { coal: [8, 1.25], iron: [2, 1.1] } }, { id: 'detroit' }, { id: 'toledo' }, { id: 'cleveland' }, { id: 'buffalo', inward: { iron: [12, 1], coal: [10, 1.2] } }, { id: 'pittsburgh' }, { id: 'columbus-oh' },
      { id: 'cincinnati', downriver: 70 }, { id: 'indianapolis', downriver: 10 }, { id: 'louisville', downriver: 40 }, { id: 'st-louis', downriver: 130, inward: { iron: [8, 1.05] } }, { id: 'davenport' },
    ],
    waters: [{ centers: ['chicago', 'milwaukee', 'detroit', 'toledo', 'cleveland', 'buffalo'], ice: true }, { centers: ['pittsburgh', 'cincinnati', 'louisville', 'st-louis', 'davenport'] }],
    railsHere: 0.25,
    iron: { pittsburgh: 45, youngstown: 8, wheeling: 8, cincinnati: 12, cleveland: 4, detroit: 3, 'st-louis': 6, massillon: 3, zanesville: 4, 'east-pennsylvania': 45, 'east-erie': 10 },
    // The Belleville pits across the river from St. Louis, and the coal that came down the canals to Cleveland and Columbus.
    pits: { 'east-st-louis': 30, akron: 35, massillon: 10, 'lancaster-oh': 8, zanesville: 8 },
    spread: { grain: 0, coal: 0.04, iron: 0.035 },
    fields: [
      { id: 'pittsburgh', name: 'Pittsburgh', towns: ['pittsburgh', 'steubenville', 'wheeling'] },
      { id: 'mahoning', name: 'Mahoning', towns: ['youngstown', 'massillon'], strikes: [[[1873, 1], [1873, 5]]] },
    ],
    rivers: [
      { name: 'Ohio River', towns: ['madison', 'lawrenceburg', 'new-albany', 'wheeling', 'marietta', 'evansville'], floods: [[1847, 12], [1862, 1], [1865, 3], [1867, 3]] },
      { name: 'Mississippi River', towns: ['east-st-louis', 'alton', 'quincy', 'keokuk', 'burlington', 'rock-island'], floods: [[1851, 6], [1858, 6]] },
      { name: 'Miami River', towns: ['dayton', 'hamilton-oh', 'piqua'], floods: [[1866, 9]] },
      { name: 'Wabash River', towns: ['lafayette', 'terre-haute', 'vincennes', 'logansport'] },
    ],
    exchange: { 'in-corn': { good: 'grain', at: 'cincinnati' }, 'in-flour': { good: 'grain', at: 'cincinnati' }, 'in-coal': { good: 'coal', at: 'cincinnati' } },
  },
  'pacific-race-1864': {
    opens: 1864,
    centers: [
      { id: 'chicago', outward: { grain: 900 }, inward: { iron: [70, 1], coal: [450, 1.05] } }, { id: 'milwaukee', outward: { grain: 480 }, inward: { iron: [15, 1.05], coal: [75, 1.15] } }, { id: 'st-paul', inward: { coal: [25, 1.4] } }, { id: 'davenport' },
      { id: 'st-louis', downriver: 450, inward: { iron: [25, 1.05] } }, { id: 'omaha' }, { id: 'kansas-city' }, { id: 'denver', inward: { grain: [1.2, 3], iron: [1.6, 3.1] } }, { id: 'salt-lake-city', outward: { grain: 3, coal: 3 }, inward: { iron: [1.2, 3.3] } },
      { id: 'san-francisco', inward: { iron: [10, 1.3], coal: [190, 1.8] } }, { id: 'portland', inward: { iron: [1, 1.5], coal: [5, 1.7] } },
    ],
    coast: ['san-francisco', 'portland'],
    waters: [{ centers: ['chicago', 'milwaukee'], ice: true }, { centers: ['st-louis', 'davenport', 'st-paul'], ice: true }, { centers: ['st-louis', 'kansas-city', 'omaha'], ice: true }],
    exports: { tons: [[1864, 40], [1868, 120], [1872, 170], [1880, 300]], ports: { 'san-francisco': 0.88, portland: 0.12 } },
    railsHere: 0.1,
    // The Pacific Railroad Acts lent government bonds by the mile to the first four. The rest had land from Congress for every mile they laid.
    backed: {
      'union-pacific': 0.075, 'central-pacific': 0.075, 'kansas-pacific': 0.075, 'central-branch': 0.075,
      'cedar-rapids-missouri': 0.083, 'burlington-missouri': 0.083, 'rock-island': 0.083, 'hannibal-st-joseph': 0.083, 'dubuque-sioux-city': 0.083, 'milwaukee-st-paul': 0.083, 'atchison-topeka-santa-fe': 0.083, 'northern-pacific': 0.083,
    },
    iron: { 'st-louis': 20, chicago: 6, milwaukee: 4 },
    // Belleville coal warmed St. Louis. The pits near Golden, Coalville and Mount Diablo sold beside the shaft.
    pits: { 'st-louis': 250, denver: 8, 'salt-lake-city': 8, 'san-francisco': 40 },
    spread: { grain: 0, coal: 0.05, iron: 0.05 },
    fields: [
      { id: 'des-moines', name: 'Des Moines', towns: ['des-moines', 'boone', 'ottumwa'] },
      { id: 'wyoming', name: 'Wyoming', towns: ['green-river', 'rawlins'], strikes: [[[1871, 11], [1871, 12]], [[1875, 11], [1875, 12]]] },
    ],
    rivers: [
      { name: 'Missouri River', towns: ['council-bluffs', 'omaha', 'plattsmouth', 'st-joseph', 'atchison', 'kansas-city'] },
      { name: 'Mississippi River', towns: ['dubuque', 'davenport', 'burlington', 'quincy', 'hannibal'] },
      { name: 'Sacramento River', towns: ['sacramento', 'marysville'], floods: [[1867, 12], [1875, 1], [1878, 2]] },
      { name: 'South Platte River', towns: ['denver', 'julesburg'], floods: [[1864, 5], [1876, 5]] },
    ],
    exchange: { wheat: { good: 'grain', at: 'chicago' }, corn: { good: 'grain', at: 'chicago' } },
  },
  'south-1865': {
    opens: 1865,
    centers: [
      { id: 'baltimore', inward: { coal: [220, 0.95] } }, { id: 'richmond-va' }, { id: 'charleston' }, { id: 'savannah' }, { id: 'atlanta' }, { id: 'birmingham' }, { id: 'chattanooga' }, { id: 'nashville' },
      { id: 'louisville', inward: { coal: [50, 1] } }, { id: 'cincinnati', inward: { iron: [8, 1], coal: [90, 0.95] } }, { id: 'st-louis', inward: { iron: [10, 1.05] } }, { id: 'memphis' }, { id: 'mobile' },
      { id: 'new-orleans', inward: { coal: [70, 1.3] } }, { id: 'galveston' },
    ],
    coast: ['baltimore', 'richmond-va', 'charleston', 'savannah', 'mobile', 'new-orleans', 'galveston'],
    waters: [{ centers: ['cincinnati', 'louisville', 'st-louis', 'nashville', 'memphis', 'new-orleans'] }],
    exports: { tons: [[1865, 40], [1870, 120], [1874, 250], [1880, 650], [1885, 420], [1894, 600]], ports: { baltimore: 0.55, 'new-orleans': 0.4, 'richmond-va': 0.05 } },
    railsHere: 0.35,
    // The furnaces the armies left, and Birmingham's, which grow with the town.
    iron: { baltimore: 35, 'edge-philadelphia': 90, 'richmond-va': 12, lynchburg: 5, chattanooga: 5, selma: 5, birmingham: 2, ashland: 25, cincinnati: 30, 'st-louis': 10, louisville: 12, clarksville: 8 },
    // Belleville for St. Louis, the old Chesterfield pits above Richmond, and the Warrior coal that went down the river from Tuscaloosa.
    pits: { 'st-louis': 120, birmingham: 1.5, tuscaloosa: 10, nashville: 10, 'richmond-va': 40 },
    spread: { grain: 0, coal: 0.035, iron: 0.03 },
    fields: [
      { id: 'kanawha', name: 'Kanawha', towns: ['charleston-wv'] },
      { id: 'chattanooga', name: 'Chattanooga', towns: ['chattanooga'] },
      { id: 'warrior', name: 'Warrior', towns: ['birmingham'], strikes: [[[1890, 12], [1891, 1]], [[1894, 4], [1894, 8]]] },
    ],
    rivers: [
      { name: 'Mississippi River', towns: ['vicksburg', 'greenville-ms', 'helena', 'natchez', 'memphis'], floods: [[1867, 4], [1874, 4], [1882, 3], [1883, 3], [1884, 3], [1890, 3], [1892, 5], [1893, 5]] },
      { name: 'Tennessee River', towns: ['chattanooga', 'decatur', 'knoxville'], floods: [[1867, 3], [1875, 3], [1886, 4]] },
      { name: 'Ohio River', towns: ['louisville', 'paducah', 'cincinnati', 'henderson-ky'], floods: [[1867, 3], [1883, 2], [1884, 2]] },
      { name: 'Alabama River', towns: ['montgomery', 'selma'], floods: [[1886, 4]] },
      { name: 'Savannah River', towns: ['augusta'], floods: [[1888, 9]] },
      { name: 'James River', towns: ['richmond-va', 'lynchburg'], floods: [[1870, 10], [1877, 11]] },
      { name: 'Potomac River', towns: ['alexandria-va', 'washington'], floods: [[1870, 10], [1877, 11], [1889, 6]] },
    ],
    exchange: { wheat: { good: 'grain', at: 'st-louis' }, corn: { good: 'grain', at: 'st-louis' } },
  },
};

export const marketMapOf = (scenarioId: string): MarketMap | undefined => (Object.hasOwn(MAPS, scenarioId) ? MAPS[scenarioId] : undefined);

/** What a town's furnaces send away as freight, against what they make, and how much of its merchandise was that iron all along. */
const IRON_SENT = 0.7;
const WAS_MERCHANDISE = 0.6;
/** Thousands of tons a year of furnace work that draws as much ore as a hundred thousand people draw iron. */
const ORE_DRAWN = 150;

/**
 * The scenario's towns with their iron as a freight of its own, where the map
 * has regional markets and the towns' own tables do not give it. Before this it
 * went as merchandise, so that much is taken off the merchandise.
 */
export function withIron<T extends { id: string; cities: City[] }>(scenario: T): T {
  const map = marketMapOf(scenario.id);
  if (!map || scenario.cities.some((c) => c.ships?.iron)) return scenario;
  return { ...scenario, cities: scenario.cities.map((c) => {
    const made = map.iron[c.id];
    if (!made) return c;
    const iron = Math.round(made * IRON_SENT * 10) / 10;
    const goods = c.ships?.merchandise ?? 0;
    return {
      ...c,
      ships: { ...c.ships, iron, ...(goods ? { merchandise: Math.round(Math.max(goods * 0.5, goods - iron * WAS_MERCHANDISE) * 10) / 10 } : {}) },
      draws: { ...c.draws, iron: Math.round((made / ORE_DRAWN) * 100) / 100 },
    };
  }) };
}
