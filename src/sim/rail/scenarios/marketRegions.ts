import type { Good } from '../regionMarkets';

// The trade centers each map's goods are priced at. Every town, edge towns
// too, trades at the center nearest to it. A scenario with no entry here has
// no regional markets yet, and plays as it always has.

export interface MarketCenter {
  /** The city the region's prices are quoted at. */
  id: string;
  /** Where its railroads end, when they stop across the river from it. */
  rail?: string;
  /** Thousands of tons of grain a year that go down the river from here to the South and New Orleans, off the map. */
  downriver?: number;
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
  centers: MarketCenter[];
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
  /** The commodities on the Exchange that follow a good's price at one of the centers. */
  exchange: Record<string, { good: Good; at: string }>;
}

const MAPS: Record<string, MarketMap> = {
  'trunk-lines-1865': {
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
      { name: 'Mississippi River', towns: ['east-st-louis', 'st-louis', 'alton', 'quincy'] },
    ],
    exchange: { wheat: { good: 'grain', at: 'chicago' }, corn: { good: 'grain', at: 'chicago' }, 'pig-iron': { good: 'iron', at: 'philadelphia' } },
  },
};

export const marketMapOf = (scenarioId: string): MarketMap | undefined => (Object.hasOwn(MAPS, scenarioId) ? MAPS[scenarioId] : undefined);
