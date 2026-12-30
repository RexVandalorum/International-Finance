import type { RailGameState } from './railGame';

// The houses that hold the country's ready money on the trunk lines' map: who
// they are, how big, how bold, whose bonds they sell, who borrows from them
// and what each has staked itself on. bankBooks.ts keeps their books.
// The figures are the size of the real houses, rounded, at the prices of 1865.

const ym = (year: number, month: number) => year * 12 + month - 1;

/** What a house has sunk its depositors' money in. It cannot be called back in a week. */
export interface Venture {
  name: string;
  /** Months, counted from the year nought, from its first money to its last. */
  from: number;
  until: number;
  /** The part of its deposits gone into it by the end, and how far that may run over or under. */
  part: number;
  play: number;
  /** What it would fetch, as a part of its cost, month by month. */
  worth: readonly (readonly [at: number, worth: number])[];
  /** What it is worth at least while the house itself stands behind it and buys what is offered. */
  holds?: number;
  /** Another house, whose failure leaves nothing of it. */
  with?: string;
}

export interface BankHouse {
  /** The same as its id among the bond houses (banks.ts) or the brokers (broker.ts), where it is one of them. */
  id: string;
  name: string;
  /** Its name inside a sentence. */
  said: string;
  city: string;
  blurb: string;
  /** The partners' own money, and what others keep with it, in an ordinary year at the opening. */
  capital: number;
  deposits: number;
  /** The part of its deposits it keeps in the till. */
  till: number;
  /** Months in business, counted from the year nought. */
  from?: number;
  /** Deals on the Exchange for others, and feels a broken market first. */
  broker?: boolean;
  /** Sells railroad bonds. */
  sells?: boolean;
  /** Across the ocean. Its fall is felt here by cable and by the gold that goes out. */
  abroad?: boolean;
  /** The baron whose money is in it, and who goes down with it in part. */
  partner?: string;
  /** Opens its doors again however badly it is caught, and why. */
  saved?: string;
  ventures?: readonly Venture[];
}

export const BANK_HOUSES: readonly BankHouse[] = [
  {
    id: 'drexel', name: 'Drexel & Co.', said: 'Drexel and Company', city: 'Philadelphia', capital: 2_400_000, deposits: 8_000_000, till: 0.28, sells: true,
    blurb: 'Bankers to the Pennsylvania, with young Mr. Morgan in New York from 1871. It lends on what it can see.',
  },
  {
    id: 'brown', name: 'Brown Brothers & Co.', said: 'Brown Brothers', city: 'New York and London', capital: 3_200_000, deposits: 9_000_000, till: 0.3, sells: true,
    blurb: 'Letters of credit, sterling bills and the Baltimore and Ohio. It has not missed a payment since 1818.',
  },
  {
    id: 'kuhn', name: 'Kuhn, Loeb & Co.', said: 'Kuhn, Loeb and Company', city: 'New York', capital: 450_000, deposits: 1_800_000, till: 0.26, sells: true, from: ym(1867, 2),
    blurb: 'Two Cincinnati clothiers with friends in Frankfurt.',
  },
  {
    id: 'winslow', name: 'Winslow, Lanier & Co.', said: 'Winslow, Lanier and Company', city: 'New York', capital: 700_000, deposits: 2_600_000, till: 0.26, sells: true,
    blurb: 'Bankers to the western roads. Mr. Lanier sits on the board of the Fort Wayne.',
  },
  {
    id: 'fisk', name: 'Fisk & Hatch', said: 'Fisk and Hatch', city: 'New York', capital: 750_000, deposits: 4_600_000, till: 0.22, sells: true, broker: true,
    blurb: 'Dealers in governments, gone into railroads. It has the Chesapeake and Ohio to build.',
    ventures: [{
      name: 'Chesapeake and Ohio bonds', from: ym(1869, 11), until: ym(1873, 8), part: 0.5, play: 0.35, holds: 0.72,
      worth: [[ym(1869, 11), 0.95], [ym(1873, 6), 0.85], [ym(1873, 10), 0.6], [ym(1876, 1), 0.5], [ym(1880, 1), 0.8]],
    }],
  },
  {
    id: 'cooke', name: 'Jay Cooke & Co.', said: 'Jay Cooke and Company', city: 'Philadelphia', capital: 1_700_000, deposits: 7_500_000, till: 0.2, sells: true,
    blurb: 'It sold the war to the North in fifty-dollar bonds, and means to do the same with a road to Puget Sound.',
    ventures: [{
      name: 'the Northern Pacific', from: ym(1870, 3), until: ym(1873, 12), part: 0.78, play: 0.3, holds: 0.65,
      worth: [[ym(1870, 3), 0.95], [ym(1872, 9), 0.85], [ym(1873, 7), 0.75], [ym(1873, 12), 0.35], [ym(1875, 1), 0.15], [ym(1880, 1), 0.3]],
    }],
  },
  {
    id: 'clews', name: 'Henry Clews & Co.', said: 'Henry Clews and Company', city: 'New York', capital: 600_000, deposits: 2_800_000, till: 0.2, broker: true,
    blurb: 'Knows everybody, and has taken the bonds of Georgia and Alabama from the men who run them now.',
    ventures: [{
      name: 'the bonds of Georgia and Alabama', from: ym(1869, 6), until: ym(1872, 6), part: 0.45, play: 0.35,
      worth: [[ym(1869, 6), 0.9], [ym(1872, 1), 0.75], [ym(1873, 8), 0.5], [ym(1875, 1), 0.1]],
    }],
  },
  {
    id: 'lockwood', name: 'Lockwood & Co.', said: 'Lockwood and Company', city: 'New York', capital: 650_000, deposits: 3_000_000, till: 0.2, broker: true, partner: 'lockwood',
    blurb: 'LeGrand Lockwood\'s house. It carries its customers\' shares, and his.',
  },
  {
    id: 'kenyon', name: 'Kenyon, Cox & Co.', said: 'Kenyon, Cox and Company', city: 'New York', capital: 300_000, deposits: 1_700_000, till: 0.2, broker: true, partner: 'drew',
    blurb: 'The house where Daniel Drew keeps his money, and his chair by the stove.',
    ventures: [{
      name: 'the notes of the Canada Southern', from: ym(1871, 9), until: ym(1873, 8), part: 0.6, play: 0.35, holds: 0.7,
      worth: [[ym(1871, 9), 0.95], [ym(1873, 6), 0.8], [ym(1873, 10), 0.55], [ym(1876, 1), 0.6]],
    }],
  },
  {
    id: 'union-trust', name: 'Union Trust Company', said: 'the Union Trust Company', city: 'New York', capital: 800_000, deposits: 5_200_000, till: 0.15,
    blurb: 'Widows, executors and railroads keep their money here, and the Commodore\'s friends sit on the board.',
    ventures: [{
      name: 'a loan to the Lake Shore', from: ym(1872, 9), until: ym(1873, 6), part: 0.3, play: 0.4,
      worth: [[ym(1872, 9), 0.95], [ym(1873, 9), 0.85], [ym(1874, 6), 1]],
    }],
  },
  {
    id: 'fourth', name: 'Fourth National Bank', said: 'the Fourth National Bank', city: 'New York', capital: 3_600_000, deposits: 15_000_000, till: 0.27,
    blurb: 'The brokers\' bank. Half the Street\'s checks are cleared here, and most of its loans are made here before noon.',
  },
  {
    id: 'marine', name: 'Marine National Bank', said: 'the Marine National Bank', city: 'New York', capital: 400_000, deposits: 3_400_000, till: 0.22,
    blurb: 'A merchants\' bank at the foot of Wall Street. Its president likes a sure thing.',
    ventures: [{
      name: 'the account of Grant and Ward', from: ym(1882, 1), until: ym(1884, 4), part: 0.45, play: 0.3, with: 'grant-ward',
      worth: [[ym(1882, 1), 1]],
    }],
  },
  {
    id: 'grant-ward', name: 'Grant & Ward', said: 'Grant and Ward', city: 'New York', capital: 400_000, deposits: 3_000_000, till: 0.12, broker: true, from: ym(1880, 7),
    blurb: 'The General\'s son, the General\'s name, and Mr. Ward, who keeps the books and will show them to nobody.',
    ventures: [{
      name: 'government contracts nobody has seen', from: ym(1881, 6), until: ym(1884, 4), part: 0.85, play: 0.15,
      worth: [[ym(1881, 6), 0.8], [ym(1883, 6), 0.5], [ym(1884, 4), 0.1]],
    }],
  },
  {
    id: 'overend', name: 'Overend, Gurney & Co.', said: 'Overend, Gurney and Company', city: 'London', capital: 7_000_000, deposits: 60_000_000, till: 0.12, abroad: true,
    blurb: 'The bankers\' bank of Lombard Street, a limited company since 1865. The old partners were very willing to sell.',
    ventures: [{
      name: 'ships, wharves and Irish railways', from: ym(1860, 1), until: ym(1866, 4), part: 0.42, play: 0.3,
      worth: [[ym(1860, 1), 0.6], [ym(1865, 7), 0.45], [ym(1866, 5), 0.4], [ym(1870, 1), 0.35]],
    }],
  },
  {
    id: 'baring', name: 'Baring Brothers & Co.', said: 'Baring Brothers', city: 'London', capital: 11_000_000, deposits: 55_000_000, till: 0.2, sells: true, abroad: true,
    saved: 'The Bank of England and the other houses of the City guarantee seventeen million pounds to pay everyone, and it is made over into a company.',
    blurb: 'It has sold American bonds to the English since there were any. Nobody has asked to see its books in a century.',
    ventures: [{
      name: 'the Buenos Ayres waterworks', from: ym(1886, 1), until: ym(1890, 10), part: 0.6, play: 0.3,
      worth: [[ym(1886, 1), 0.95], [ym(1889, 6), 0.8], [ym(1890, 11), 0.5], [ym(1894, 1), 0.7]],
    }],
  },
];

export const bankHouse = (id: string): BankHouse | undefined => BANK_HOUSES.find((h) => h.id === id);

/** The house that has a road's bonds to sell. */
export const AGENTS: Record<string, string> = {
  'hudson-river': 'union-trust', harlem: 'union-trust', 'ny-central': 'brown', erie: 'kenyon',
  'buffalo-state-line': 'lockwood', cpa: 'lockwood', 'cleveland-toledo': 'lockwood', 'michigan-southern': 'lockwood', 'michigan-central': 'brown',
  'great-western-canada': 'baring', 'grand-trunk': 'baring',
  pennsylvania: 'drexel', 'northern-central': 'drexel', 'camden-amboy': 'drexel', pwb: 'drexel',
  'fort-wayne': 'winslow', 'cleveland-pittsburgh': 'winslow', 'columbus-indianapolis': 'winslow', 'indianapolis-cincinnati': 'winslow', 'terre-haute-alton': 'winslow',
  'baltimore-ohio': 'brown', 'central-ohio': 'brown', 'virginia-central': 'fisk', 'ohio-mississippi': 'clews', 'chicago-alton': 'cooke',
};

/** The house a rival goes to first when he borrows on his shares. */
export const CARRIERS: Record<string, string> = {
  vanderbilt: 'union-trust', 'wh-vanderbilt': 'union-trust', drew: 'kenyon', lockwood: 'lockwood', gould: 'clews', fisk: 'clews',
  thomson: 'drexel', scott: 'drexel', garrett: 'brown', forbes: 'brown', richmond: 'fourth',
};

/** Whether the houses keep books here. The Trunk Line Wars try them first. */
export const housesHere = (state: Pick<RailGameState, 'scenarioId'>): boolean => state.scenarioId === 'trunk-lines-1865';
