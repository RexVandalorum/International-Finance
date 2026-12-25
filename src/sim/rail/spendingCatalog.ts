import { JAPANESE_CHARITIES, JAPANESE_TRIPS, JAPANESE_VARIANTS } from './japaneseLife';
import { onEra, refill, inNation } from './era';
import { GERMAN_CHARITIES, GERMAN_TRIPS, GERMAN_VARIANTS } from './germanLife';

// The choices behind each thing a rich man can spend on: which resort his
// summer cottage stands in, how large a yacht, which theatre, how grand a
// church. Every choice has its own price, upkeep and standing. Old Masters
// are bought one at a time from what the dealers have this season.

export interface Variant {
  /** Key within its kind, stored in the save. */
  id: string;
  /** Shown in the dropdown and as the tile's subtitle. */
  name: string;
  blurb: string;
  cost: number;
  /** Dollars a month to keep up. */
  upkeep: number;
  /** Social standing while you own it, or for ever once given. */
  standing: number;
  /** Share of the cost it would fetch if sold: 0 for gifts. */
  resale: number;
  /** Notoriety it washes away when given. */
  absolves?: number;
  /** First and last year it can be had. */
  from?: number;
  to?: number;
}

/** The kinds that come in several choices. Homes are their own kinds. */
export type VariantKind = 'newport' | 'yacht' | 'railcar' | 'opera' | 'trotters' | 'church' | 'university';

/** Which choice a game from before choices were kept owned. */
export const LEGACY_VARIANT: Record<VariantKind, string> = {
  newport: 'newport', yacht: 'coastal', railcar: 'palace', opera: 'academy', trotters: 'stable', church: 'brownstone', university: 'university',
};

export const VARIANTS: Record<VariantKind, Variant[]> = {} as Record<VariantKind, Variant[]>;

const AMERICAN_VARIANTS: Record<VariantKind, Variant[]> = {
  newport: [
    { id: 'longbranch', name: 'Long Branch', blurb: 'A cottage on the Jersey shore, where the President summers and the sporting men follow. Lively, and not quite respectable.', cost: 50_000, upkeep: 600, standing: 7, resale: 0.6 },
    { id: 'saratoga', name: 'Saratoga Springs', blurb: 'A cottage near the springs and the racecourse. The whole country comes in August, which is the trouble with it.', cost: 80_000, upkeep: 900, standing: 9, resale: 0.6 },
    { id: 'lenox', name: 'Lenox', blurb: 'A great house in the Berkshire hills, among the Boston families and the New York ones who would rather not be at Newport.', cost: 120_000, upkeep: 1_200, standing: 11, resale: 0.6, from: 1870 },
    { id: 'barharbor', name: 'Bar Harbor', blurb: 'Shingle and granite on Mount Desert Island, cool when the cities swelter, and quieter than Newport.', cost: 150_000, upkeep: 1_400, standing: 12, resale: 0.6, from: 1875 },
    { id: 'newport', name: 'Newport', blurb: 'Forty rooms on the cliffs. Society spends July and August there, and so must you.', cost: 250_000, upkeep: 2_000, standing: 15, resale: 0.6 },
  ],
  yacht: [
    { id: 'launch', name: 'A Steam Launch', blurb: 'A fast launch of sixty feet with a brass funnel, for the Hudson and the Sound. It takes you to the office from your country place.', cost: 25_000, upkeep: 300, standing: 4, resale: 0.5 },
    { id: 'coastal', name: 'A Coastal Steam Yacht', blurb: 'A hundred and fifty feet, teak decks and a crew of twenty, for the cup races and for entertaining senators.', cost: 150_000, upkeep: 1_500, standing: 10, resale: 0.5 },
    { id: 'ocean', name: 'An Ocean-Going Steam Yacht', blurb: 'Two hundred and fifty feet and a crew of sixty, fit to cross to Cowes and Monte Carlo, as Gould\'s Atalanta and Morgan\'s Corsair did.', cost: 500_000, upkeep: 4_000, standing: 18, resale: 0.5 },
  ],
  railcar: [
    { id: 'business', name: 'A Business Car', blurb: 'An office, a berth and a galley on wheels, such as a superintendent rides in. Useful, not admired.', cost: 15_000, upkeep: 150, standing: 3, resale: 0.5 },
    { id: 'palace', name: 'A Palace Car', blurb: 'Walnut paneling, a parlor and a cook. You arrive everywhere rested.', cost: 30_000, upkeep: 300, standing: 5, resale: 0.5 },
    { id: 'hotel', name: 'A Hotel on Wheels', blurb: 'Two cars, a drawing room with a piano and an observation platform, and a dining car with a French chef and a wine cellar.', cost: 80_000, upkeep: 800, standing: 9, resale: 0.5 },
  ],
  opera: [
    { id: 'park', name: 'The Park Theatre', blurb: 'The old playhouse on Park Row, where Kean and Kemble played.', cost: 6_000, upkeep: 150, standing: 3, resale: 0, to: 1848 },
    { id: 'astor', name: 'Astor Place Opera House', blurb: 'The opera house the best families built for themselves, kid gloves required.', cost: 15_000, upkeep: 400, standing: 6, resale: 0, from: 1847, to: 1853 },
    { id: 'wallack', name: 'Wallack\'s Theatre', blurb: 'The finest stock company in the city, in comedies of manners.', cost: 8_000, upkeep: 200, standing: 3, resale: 0, from: 1852 },
    { id: 'philadelphia', name: 'Academy of Music, Philadelphia', blurb: 'The grand opera house on Broad Street, where the Philadelphia families sit.', cost: 12_000, upkeep: 300, standing: 4, resale: 0, from: 1857 },
    { id: 'booth', name: 'Booth\'s Theatre', blurb: 'Edwin Booth\'s granite playhouse on Twenty-Third Street, with the finest Shakespeare in America.', cost: 12_000, upkeep: 300, standing: 4, resale: 0, from: 1869, to: 1883 },
    { id: 'academy', name: 'Academy of Music, New York', blurb: 'Where the old families can see you, and you them. Boxes are almost never to be had.', cost: 20_000, upkeep: 500, standing: 6, resale: 0, from: 1854 },
    { id: 'met', name: 'Metropolitan Opera', blurb: 'A box in the Diamond Horseshoe of the new opera house, built by the new money the Academy would not seat.', cost: 60_000, upkeep: 1_200, standing: 10, resale: 0, from: 1883 },
  ],
  trotters: [
    { id: 'saddle', name: 'A Saddle Horse', blurb: 'A good riding horse for the park in the mornings.', cost: 2_000, upkeep: 30, standing: 1, resale: 0.5 },
    { id: 'pair', name: 'A Pair of Fast Trotters', blurb: 'A matched pair and a light road wagon, for the drive out of town on a fine afternoon.', cost: 20_000, upkeep: 300, standing: 4, resale: 0.5 },
    { id: 'stable', name: 'A Racing Stable', blurb: 'A string of trotters and a trainer. The Commodore races his up Harlem Lane. So can you.', cost: 60_000, upkeep: 800, standing: 7, resale: 0.5 },
  ],
  church: [
    { id: 'parsonage', name: 'A Parsonage', blurb: 'A house for the minister of a poor parish. He remembers you in his prayers.', cost: 10_000, upkeep: 0, standing: 1, resale: 0, absolves: 1 },
    { id: 'chapel', name: 'A Country Chapel', blurb: 'A white wooden chapel for a railroad town on your line.', cost: 30_000, upkeep: 0, standing: 2, resale: 0, absolves: 3 },
    { id: 'brownstone', name: 'A Brownstone Church', blurb: 'A brownstone church with your name on the cornerstone. The pious forgive a great deal.', cost: 100_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
    { id: 'cathedral', name: 'A Grand Cathedral', blurb: 'Marble spires on the avenue, as St. Patrick\'s rose. Bishops dine with you.', cost: 1_000_000, upkeep: 0, standing: 15, resale: 0, absolves: 14 },
  ],
  university: [
    { id: 'womens', name: 'A Women\'s College', blurb: 'A college for young women, as Matthew Vassar founded at Poughkeepsie. The reformers think better of you.', cost: 300_000, upkeep: 0, standing: 8, resale: 0, absolves: 5 },
    { id: 'institute', name: 'An Institute of Technology', blurb: 'Engineers and chemists for the railroads and the mills, as Stevens endowed at Hoboken.', cost: 600_000, upkeep: 0, standing: 14, resale: 0, absolves: 9 },
    { id: 'university', name: 'A University in Your Name', blurb: 'A university that bears your name for ever, as Vanderbilt, Cornell and Drew did.', cost: 1_000_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
    { id: 'ivy', name: 'A Great Endowment to Yale or Harvard', blurb: 'A hall, a library and professors\' chairs at the oldest colleges. The old families\' sons will owe you their educations.', cost: 3_000_000, upkeep: 0, standing: 35, resale: 0, absolves: 20 },
  ],
};

const BRITISH_VARIANTS: Record<VariantKind, Variant[]> = {
  newport: [
    { id: 'brighton', name: 'A Villa at Brighton', blurb: 'A stucco villa on the front at Brighton, an hour from town by the new line.', cost: 25_000, upkeep: 200, standing: 7, resale: 0.7 },
    { id: 'highlands', name: 'A Highland Shooting Lodge', blurb: 'Grouse moor and a deer forest in the Highlands, for August.', cost: 50_000, upkeep: 300, standing: 11, resale: 0.7 },
    { id: 'newport', name: 'An Estate in the Shires', blurb: 'A great house and five thousand acres. Society goes to the country in August, and a gentleman has land.', cost: 120_000, upkeep: 600, standing: 18, resale: 0.7 },
  ],
  yacht: [
    { id: 'launch', name: 'A Cutter on the Solent', blurb: 'A smart racing cutter of forty tons.', cost: 5_000, upkeep: 80, standing: 4, resale: 0.5 },
    { id: 'coastal', name: 'A Schooner at Cowes', blurb: 'A schooner of two hundred tons, and the Royal Yacht Squadron to sail her with, if they will have you.', cost: 30_000, upkeep: 400, standing: 10, resale: 0.5 },
    { id: 'ocean', name: 'A Steam Yacht', blurb: 'A screw steam yacht of four hundred tons, fit for the Mediterranean in winter.', cost: 100_000, upkeep: 1_000, standing: 16, resale: 0.5 },
  ],
  railcar: [
    { id: 'business', name: 'A Directors\' Saloon', blurb: 'The company\'s inspection saloon, at your call.', cost: 2_500, upkeep: 40, standing: 3, resale: 0.5 },
    { id: 'palace', name: 'A Saloon Carriage', blurb: 'Your own carriage, coupled to any express. You arrive everywhere rested.', cost: 5_000, upkeep: 75, standing: 5, resale: 0.5 },
    { id: 'hotel', name: 'A Family Saloon with Berths', blurb: 'A twelve-wheeled saloon with a sitting room, beds and a pantry, for the Highlands and the Continent.', cost: 15_000, upkeep: 200, standing: 9, resale: 0.5 },
  ],
  opera: [
    { id: 'drury', name: 'Drury Lane', blurb: 'The old Theatre Royal, for Shakespeare and the pantomime.', cost: 3_000, upkeep: 80, standing: 3, resale: 0 },
    { id: 'covent', name: 'Covent Garden', blurb: 'The Royal Italian Opera, newly opened, where the fashion follows.', cost: 4_000, upkeep: 100, standing: 5, resale: 0 },
    { id: 'academy', name: 'Her Majesty\'s Theatre', blurb: 'In the Haymarket, where the old families can see you, and you them.', cost: 5_000, upkeep: 125, standing: 6, resale: 0 },
  ],
  trotters: [
    { id: 'saddle', name: 'A Hack for Rotten Row', blurb: 'A handsome hack to ride in the Park in the Season.', cost: 500, upkeep: 8, standing: 1, resale: 0.5 },
    { id: 'pair', name: 'A Pair of Carriage Horses', blurb: 'A matched pair of bays and a barouche, for the Drive.', cost: 4_000, upkeep: 60, standing: 4, resale: 0.5 },
    { id: 'stable', name: 'A Stud at Newmarket', blurb: 'A string at Newmarket and hunters at Melton Mowbray. Lords will talk to a man about horses who will talk to him of nothing else.', cost: 15_000, upkeep: 200, standing: 7, resale: 0.5 },
  ],
  church: [
    { id: 'parsonage', name: 'A Parsonage', blurb: 'A house for a poor curate. He remembers you in his prayers.', cost: 2_500, upkeep: 0, standing: 1, resale: 0, absolves: 1 },
    { id: 'chapel', name: 'A Chapel of Ease', blurb: 'A plain chapel for a new railway town.', cost: 8_000, upkeep: 0, standing: 2, resale: 0, absolves: 3 },
    { id: 'brownstone', name: 'A Gothic Church', blurb: 'A Gothic church with your name on the foundation stone. The pious forgive a great deal.', cost: 25_000, upkeep: 0, standing: 5, resale: 0, absolves: 6 },
    { id: 'cathedral', name: 'A Minster', blurb: 'A great church in the new manner of Mr. Pugin, for a manufacturing town without one.', cost: 250_000, upkeep: 0, standing: 15, resale: 0, absolves: 14 },
  ],
  university: [
    { id: 'institute', name: 'A Mechanics\' Institute', blurb: 'Reading rooms and lectures for working men in every town on your line.', cost: 50_000, upkeep: 0, standing: 6, resale: 0, absolves: 4 },
    { id: 'womens', name: 'A Ladies\' College', blurb: 'A college for young women, as Queen\'s College was founded in Harley Street.', cost: 75_000, upkeep: 0, standing: 8, resale: 0, absolves: 5 },
    { id: 'university', name: 'A College at Oxford or Cambridge', blurb: 'A college that bears your name for ever.', cost: 250_000, upkeep: 0, standing: 25, resale: 0, absolves: 15 },
  ],
};

// Gifts to charity: once a year, whatever the size.
export interface Charity { id: string; name: string; blurb: string; cost: number; standing: number; absolves: number }
export const CHARITIES: Charity[] = [];
const AMERICAN_CHARITIES: Charity[] = [
  { id: 'alms', name: 'Alms for the Poor', blurb: 'Coal and bread for the poor of the parish at Christmas.', cost: 5_000, standing: 1, absolves: 0 },
  { id: 'hospital', name: 'A Hospital Ward', blurb: 'A ward at the hospital with your name over the door.', cost: 50_000, standing: 3, absolves: 4 },
  { id: 'asylum', name: 'An Orphan Asylum', blurb: 'An orphanage for the children of men killed on the railroads.', cost: 250_000, standing: 6, absolves: 10 },
];
const BRITISH_CHARITIES: Charity[] = [
  { id: 'alms', name: 'Alms for the Parish', blurb: 'Coals and blankets for the poor of the parish at Christmas.', cost: 1_200, standing: 1, absolves: 0 },
  { id: 'hospital', name: 'A Hospital Ward', blurb: 'A ward at the infirmary with your name over the door.', cost: 12_000, standing: 3, absolves: 4 },
  { id: 'asylum', name: 'An Orphan Asylum', blurb: 'An orphanage for the children of navvies killed on the lines.', cost: 60_000, standing: 6, absolves: 10 },
];

// A season away: once a year.
export interface Trip { id: string; name: string; blurb: string; cost: number; standing: number; absolves?: number; /** Old Masters this much cheaper for twelve months. */ artDiscount?: number; from?: number }
export const TRIPS: Trip[] = [];
const AMERICAN_TRIPS: Trip[] = [
  { id: 'saratoga', name: 'A Season at Saratoga', blurb: 'The United States Hotel, the springs and the races in August.', cost: 10_000, standing: 2 },
  { id: 'europe', name: 'An Art-Buying Tour of Europe', blurb: 'Paris, Rome and London with your agents and a dealer, as Morgan went every spring. The dealers know you after it.', cost: 75_000, standing: 4, artDiscount: 0.2 },
  { id: 'nile', name: 'A Voyage up the Nile', blurb: 'A chartered dahabeah from Cairo to the First Cataract, and a mummy for the library.', cost: 120_000, standing: 5 },
  { id: 'alaska', name: 'An Expedition to Alaska', blurb: 'A chartered steamer up the coast with naturalists, painters and photographers, as Harriman went in 1899. The scientists write it up for years.', cost: 250_000, standing: 6, absolves: 3, from: 1868 },
];
const BRITISH_TRIPS: Trip[] = [
  { id: 'saratoga', name: 'A Season at Bath', blurb: 'The Pump Room, the Assembly Rooms and the waters.', cost: 2_500, standing: 2 },
  { id: 'europe', name: 'A Grand Tour of Italy', blurb: 'Florence, Rome and Naples with a dealer at your elbow. The dealers know you after it.', cost: 20_000, standing: 4, artDiscount: 0.2 },
  { id: 'nile', name: 'A Voyage up the Nile', blurb: 'A dahabeah from Cairo to the First Cataract, and a mummy for the library.', cost: 30_000, standing: 5 },
];

// Old Masters on the market. Prices are what the great American collectors
// paid, in dollars; the Mania's are a quarter, in pounds.
export interface Painting { id: string; title: string; artist: string; painted: string; cost: number; standing: number }
export const PAINTINGS: Painting[] = [
  { id: 'mill', title: 'The Mill', artist: 'Rembrandt', painted: 'c. 1645', cost: 500_000, standing: 6 },
  { id: 'aristotle', title: 'Aristotle with a Bust of Homer', artist: 'Rembrandt', painted: '1653', cost: 300_000, standing: 5 },
  { id: 'selfportrait', title: 'Self-Portrait', artist: 'Rembrandt', painted: '1658', cost: 225_000, standing: 5 },
  { id: 'pitcher', title: 'Young Woman with a Water Pitcher', artist: 'Vermeer', painted: 'c. 1662', cost: 40_000, standing: 3 },
  { id: 'europa', title: 'The Rape of Europa', artist: 'Titian', painted: '1562', cost: 100_000, standing: 4 },
  { id: 'halsman', title: 'Portrait of a Man', artist: 'Frans Hals', painted: 'c. 1650', cost: 50_000, standing: 2 },
  { id: 'grimaldi', title: 'Marchesa Elena Grimaldi', artist: 'Van Dyck', painted: '1623', cost: 250_000, standing: 5 },
  { id: 'blueboy', title: 'The Blue Boy', artist: 'Gainsborough', painted: 'c. 1770', cost: 700_000, standing: 7 },
  { id: 'holyfamily', title: 'The Holy Family', artist: 'Rubens', painted: 'c. 1630', cost: 120_000, standing: 4 },
  { id: 'philip', title: 'King Philip IV of Spain', artist: 'Velázquez', painted: '1644', cost: 300_000, standing: 5 },
  { id: 'colonna', title: 'The Colonna Madonna', artist: 'Raphael', painted: 'c. 1505', cost: 400_000, standing: 6 },
  { id: 'more', title: 'Sir Thomas More', artist: 'Holbein', painted: '1527', cost: 200_000, standing: 5 },
  { id: 'slaveship', title: 'The Slave Ship', artist: 'Turner', painted: '1840', cost: 60_000, standing: 3 },
  { id: 'wheat', title: 'Wheat Fields', artist: 'Ruisdael', painted: 'c. 1670', cost: 25_000, standing: 2 },
  { id: 'pastoral', title: 'Pastoral Landscape', artist: 'Claude Lorrain', painted: 'c. 1645', cost: 60_000, standing: 2 },
  { id: 'eucharist', title: 'Madonna of the Eucharist', artist: 'Botticelli', painted: 'c. 1472', cost: 80_000, standing: 3 },
  { id: 'immaculate', title: 'The Immaculate Conception', artist: 'Murillo', painted: 'c. 1678', cost: 150_000, standing: 4 },
  { id: 'cavalier', title: 'The Laughing Cavalier', artist: 'Frans Hals', painted: '1624', cost: 90_000, standing: 3 },
];

/** Prices on this side of the water: pounds in the Mania, thalers in Germany. */
export let PRICE_SCALE = 1;

refill(VARIANTS, AMERICAN_VARIANTS);
refill(CHARITIES, AMERICAN_CHARITIES);
refill(TRIPS, AMERICAN_TRIPS);
onEra((id) => {
  refill(VARIANTS, inNation(id, AMERICAN_VARIANTS, BRITISH_VARIANTS, GERMAN_VARIANTS, JAPANESE_VARIANTS));
  refill(CHARITIES, inNation(id, AMERICAN_CHARITIES, BRITISH_CHARITIES, GERMAN_CHARITIES, JAPANESE_CHARITIES));
  refill(TRIPS, inNation(id, AMERICAN_TRIPS, BRITISH_TRIPS, GERMAN_TRIPS, JAPANESE_TRIPS));
  PRICE_SCALE = inNation(id, 1, 0.25, 0.5, 0.5);
});

/** Whether a choice can be had in this year. */
export const inYear = (v: { from?: number; to?: number }, year: number) => (v.from === undefined || year >= v.from) && (v.to === undefined || year <= v.to);
