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

export interface MarketMap {
  centers: MarketCenter[];
  /** The centers whose schooners and steamers trade along the coast all the year round. */
  coast?: string[];
  /** Thousands of tons of pig iron a year from each town's furnaces, and those of the country around it, at the opening. */
  iron: Record<string, number>;
  /**
   * How fast the country's trade in each good grew a year beyond the growth of
   * its towns, as coal took over from wood and iron from both.
   */
  spread: Record<Good, number>;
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
    spread: { grain: 0, coal: 0.02, iron: 0.045 },
  },
};

export const marketMapOf = (scenarioId: string): MarketMap | undefined => (Object.hasOwn(MAPS, scenarioId) ? MAPS[scenarioId] : undefined);
