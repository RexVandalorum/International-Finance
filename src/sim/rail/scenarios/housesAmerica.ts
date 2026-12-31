import type { BankHouse, HouseMarket } from '../bankHouses';

// The banking houses of the American maps. Wall Street and Philadelphia after
// the war serve the Trunk Line Wars, the race to the Pacific and the South,
// Wall Street before it the New York Central, and Cincinnati, Indianapolis and
// Chicago the two maps of the old West.

const ym = (year: number, month: number) => year * 12 + month - 1;

// ─── After the war ───────────────────────────────────────────────

/** At the prices of 1865. */
const TRUNK: readonly BankHouse[] = [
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
    partner: 'cooke',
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

export const TRUNK_HOUSES: HouseMarket = {
  money: 1, base: 1865.25, growth: 1.035, span: [0.3, 6],
  houses: TRUNK,
  agents: {
    'hudson-river': 'union-trust', harlem: 'union-trust', 'ny-central': 'brown', erie: 'kenyon',
    'buffalo-state-line': 'lockwood', cpa: 'lockwood', 'cleveland-toledo': 'lockwood', 'michigan-southern': 'lockwood', 'michigan-central': 'brown',
    'great-western-canada': 'baring', 'grand-trunk': 'baring',
    pennsylvania: 'drexel', 'northern-central': 'drexel', 'camden-amboy': 'drexel', pwb: 'drexel',
    'fort-wayne': 'winslow', 'cleveland-pittsburgh': 'winslow', 'columbus-indianapolis': 'winslow', 'indianapolis-cincinnati': 'winslow', 'terre-haute-alton': 'winslow',
    'baltimore-ohio': 'brown', 'central-ohio': 'brown', 'virginia-central': 'fisk', 'ohio-mississippi': 'clews', 'chicago-alton': 'cooke',
    // The West and the South.
    'central-pacific': 'fisk', 'northern-pacific': 'cooke', 'milwaukee-st-paul': 'winslow', 'brunswick-albany': 'clews', 'alabama-chattanooga': 'clews',
  },
  carriers: {
    vanderbilt: 'union-trust', 'wh-vanderbilt': 'union-trust', drew: 'kenyon', lockwood: 'lockwood', gould: 'clews', fisk: 'clews',
    thomson: 'drexel', scott: 'drexel', garrett: 'brown', forbes: 'brown', richmond: 'fourth',
    cooke: 'cooke', huntington: 'fisk', morgan: 'drexel',
  },
  lead: ['fourth'], great: ['fourth', 'union-trust'], greatFrom: 4_000_000,
  fell: {
    overend: { at: ym(1866, 5), pays: 0.7 }, lockwood: { at: ym(1869, 9), pays: 0.5 }, cooke: { at: ym(1873, 9), pays: 0.35 }, clews: { at: ym(1873, 9), pays: 0.7 },
    fisk: { at: ym(1873, 9), pays: 1, back: ym(1873, 12) }, kenyon: { at: ym(1873, 9), pays: 1, back: ym(1874, 1) }, 'union-trust': { at: ym(1873, 9), pays: 1, back: ym(1873, 12) },
    'grant-ward': { at: ym(1884, 5), pays: 0.2 }, marine: { at: ym(1884, 5), pays: 0.6 },
  },
  wild: ['a railroad through the pine woods', 'a silver mine in the mountains', 'land along a road not yet built', 'a canal nobody has finished', 'the bonds of a western state'],
};

// ─── Wall Street before the war ──────────────────────────────────

/** At the prices of 1853. */
const NEW_YORK: readonly BankHouse[] = [
  {
    id: 'ny53-brown', name: 'Brown Brothers & Co.', said: 'Brown Brothers', city: 'New York and Liverpool', capital: 1_900_000, deposits: 5_800_000, till: 0.3, sells: true,
    blurb: 'Cotton bills, letters of credit and a house at Liverpool. A captain can cash its paper in any port that has a customs shed.',
  },
  {
    id: 'ny53-peabody', name: 'George Peabody & Co.', said: 'George Peabody and Company', city: 'London', capital: 1_500_000, deposits: 8_000_000, till: 0.13, sells: true, abroad: true,
    saved: 'The Bank of England lends it what it needs on the guarantee of its friends.',
    blurb: 'Mr. Peabody of Massachusetts has sold American bonds in London for twenty years. He gives a dinner every Fourth of July, and lunches on an apple.',
    ventures: [{
      name: 'American railroad iron, sold on credit', from: ym(1852, 6), until: ym(1857, 9), part: 0.55, play: 0.25,
      worth: [[ym(1852, 6), 0.98], [ym(1857, 9), 0.78], [ym(1857, 10), 0.7], [ym(1857, 11), 0.42], [ym(1859, 6), 0.8]],
    }],
  },
  {
    id: 'ny53-duncan', name: 'Duncan, Sherman & Co.', said: 'Duncan, Sherman and Company', city: 'New York', capital: 520_000, deposits: 4_000_000, till: 0.21, sells: true,
    blurb: 'Bankers to half the western roads. It has a clerk named Pierpont Morgan from 1857, who asks for nothing and forgets nothing.',
  },
  {
    id: 'ny53-winslow', name: 'Winslow, Lanier & Co.', said: 'Winslow, Lanier and Company', city: 'New York', capital: 260_000, deposits: 1_800_000, till: 0.22, sells: true,
    blurb: 'Mr. Lanier of Madison, Indiana, sells western bonds to men who have never been west of Newark.',
  },
  {
    id: 'ny53-ohio-life', name: 'Ohio Life Insurance & Trust Co.', said: 'the Ohio Life Insurance and Trust Company', city: 'Cincinnati and Wall Street', capital: 1_000_000, deposits: 5_000_000, till: 0.12, sells: true, ends: true,
    blurb: 'It pays the highest interest on deposits in the city. Mr. Ludlow, the cashier in Wall Street, has a free hand, and Cincinnati does not ask what is in it.',
    ventures: [{
      name: 'loans to western railroads', from: ym(1853, 1), until: ym(1857, 7), part: 0.58, play: 0.25,
      worth: [[ym(1853, 1), 0.98], [ym(1856, 6), 0.85], [ym(1857, 7), 0.68], [ym(1857, 8), 0.36], [ym(1860, 1), 0.5]],
    }],
  },
  {
    id: 'ny53-cooke', alias: 'cooke', name: 'Jay Cooke & Co.', said: 'Jay Cooke and Company', city: 'Philadelphia', capital: 700_000, deposits: 3_900_000, till: 0.21, sells: true, from: ym(1861, 1),
    blurb: 'It sells the war to the North in fifty-dollar bonds, with an agent in every county and a notice in every paper.',
    ventures: [{
      name: 'the Northern Pacific', from: ym(1870, 3), until: ym(1873, 12), part: 0.78, play: 0.3, holds: 0.65,
      worth: [[ym(1870, 3), 0.95], [ym(1872, 9), 0.85], [ym(1873, 7), 0.75], [ym(1873, 12), 0.35], [ym(1875, 1), 0.15], [ym(1880, 1), 0.3]],
    }],
  },
  {
    id: 'clark-dodge', name: 'Clark, Dodge & Co.', said: 'Clark, Dodge and Company', city: 'New York', capital: 330_000, deposits: 1_750_000, till: 0.27, broker: true,
    blurb: 'It sold the Mexican War loan and has been careful ever since.',
  },
  {
    id: 'vermilye', name: 'Vermilye & Co.', said: 'Vermilye and Company', city: 'New York', capital: 140_000, deposits: 1_150_000, till: 0.24, broker: true,
    blurb: 'A small careful house in Wall Street, where the partners open the letters themselves.',
  },
  {
    id: 'little', name: 'Jacob Little & Co.', said: 'Jacob Little and Company', city: 'New York', capital: 300_000, deposits: 1_300_000, till: 0.17, broker: true,
    blurb: 'The Great Bear\'s own house. He has failed three times and paid everyone, and the Street has got used to it.',
    ventures: [{
      name: 'Erie shares it has sold and has not got', from: ym(1856, 6), until: ym(1857, 9), part: 0.58, play: 0.25,
      worth: [[ym(1856, 6), 0.98], [ym(1857, 6), 0.85], [ym(1857, 9), 0.72], [ym(1857, 10), 0.36], [ym(1859, 1), 0.6]],
    }],
  },
  {
    id: 'jerome', name: 'Leonard Jerome & Co.', said: 'Leonard Jerome and Company', city: 'New York', capital: 170_000, deposits: 1_350_000, till: 0.17, broker: true, from: ym(1858, 1),
    blurb: 'Mr. Jerome has a yacht, a box at the opera and stables that he built before his house. His customers are asked to all three.',
  },
  {
    id: 'ny-commerce', name: 'Bank of Commerce', said: 'the Bank of Commerce', city: 'New York', capital: 3_200_000, deposits: 6_400_000, till: 0.27,
    blurb: 'The greatest capital of any bank in the country. The other banks look to see what it does before they do anything.',
  },
  {
    id: 'ny-metropolitan', name: 'Metropolitan Bank', said: 'the Metropolitan Bank', city: 'New York', capital: 1_000_000, deposits: 4_500_000, till: 0.21,
    blurb: 'It takes in the notes of every country bank and sends them home to be paid, so it is not loved in the country. The railroads keep their accounts here.',
  },
  {
    id: 'nylife-trust', name: 'New York Life Insurance & Trust Co.', said: 'the New York Life Insurance and Trust Company', city: 'New York', capital: 700_000, deposits: 4_600_000, till: 0.22,
    blurb: 'Widows, orphans and trustees. It lends on farms, houses and the soundest bonds, and counts its money twice.',
  },
  {
    id: 'ny-chemical', name: 'Chemical Bank', said: 'the Chemical Bank', city: 'New York', capital: 700_000, deposits: 1_500_000, till: 0.7,
    blurb: 'It keeps more gold in the vault than it need, and says that it will pay it to anyone who asks, whatever the other banks do.',
  },
];

export const NEW_YORK_HOUSES: HouseMarket = {
  money: 1, base: 1853, growth: 1.04, span: [0.3, 8],
  houses: NEW_YORK,
  agents: {
    erie: 'ny53-duncan', 'hudson-river': 'ny53-brown', western: 'ny53-peabody', harlem: 'nylife-trust', 'new-haven': 'nylife-trust', 'ny-central': 'ny53-brown',
    'buffalo-nyc': 'ny53-winslow', 'buffalo-state-line': 'ny53-winslow', cpa: 'ny53-winslow', 'erie-northeast': 'ny53-winslow',
  },
  carriers: { vanderbilt: 'ny-commerce', corning: 'ny-metropolitan', richmond: 'ny-metropolitan', drew: 'clark-dodge', ramsdell: 'ny53-duncan', gould: 'jerome', schuyler: 'nylife-trust' },
  lead: ['ny-commerce', 'ny-metropolitan'], great: ['ny-commerce', 'ny53-ohio-life'], greatFrom: 2_000_000,
  fell: {
    'ny53-ohio-life': { at: ym(1857, 8), pays: 0.6 }, little: { at: ym(1857, 10), pays: 0.5 }, 'ny53-peabody': { at: ym(1857, 11), pays: 1, back: ym(1857, 12) }, 'ny53-cooke': { at: ym(1873, 9), pays: 0.35 },
  },
  wild: ['a railroad through the pine woods', 'a plank road through a swamp', 'land along a road not yet built', 'a copper mine on Lake Superior', 'the bonds of a western city'],
};

// ─── The old West ────────────────────────────────────────────────

/** At the prices of 1850. A bank's notes in other people's pockets are counted with its deposits. */
const WESTERN: readonly BankHouse[] = [
  {
    id: 'state-bank-indiana', name: 'State Bank of Indiana', said: 'the State Bank of Indiana', city: 'Indianapolis', capital: 1_300_000, deposits: 3_700_000, till: 0.36, sells: true, until: ym(1857, 1), heir: 'bank-of-indiana',
    passes: 'The State Bank of Indiana\'s charter has run out, and it pays everyone and closes its books with a profit for the schools. The Bank of the State of Indiana takes over its branches, its vaults and Mr. McCulloch.',
    blurb: 'Half of it belongs to the state, which has made more out of it than out of all its canals. Each branch answers for the rest.',
  },
  {
    id: 'bank-of-indiana', name: 'Bank of the State of Indiana', said: 'the Bank of the State of Indiana', city: 'Indianapolis', capital: 1_300_000, deposits: 3_500_000, till: 0.4, sells: true, from: ym(1857, 1),
    blurb: 'Hugh McCulloch has it. He sleeps well, he says, because he knows what is in the vault of every branch.',
  },
  {
    id: 'ohio-life', name: 'Ohio Life Insurance & Trust Co.', said: 'the Ohio Life Insurance and Trust Company', city: 'Cincinnati', capital: 850_000, deposits: 4_400_000, till: 0.12, sells: true, ends: true,
    blurb: 'The largest stone front in Cincinnati, and an office in Wall Street whose cashier has a free hand.',
    ventures: [{
      name: 'loans to railroads that are not finished', from: ym(1852, 1), until: ym(1857, 7), part: 0.58, play: 0.25,
      worth: [[ym(1852, 1), 0.98], [ym(1856, 1), 0.85], [ym(1857, 7), 0.68], [ym(1857, 8), 0.36], [ym(1860, 1), 0.5]],
    }],
  },
  {
    id: 'in-winslow', alias: 'in-lanier', name: 'Winslow, Lanier & Co.', said: 'Winslow, Lanier and Company', city: 'New York', capital: 200_000, deposits: 1_500_000, till: 0.21, sells: true, from: ym(1849, 1),
    blurb: 'Mr. Lanier went to London for Indiana in 1847 and talked the holders of its debt into waiting. A western road with his name on its bonds can sell them.',
  },
  {
    id: 'in-corning', name: 'Erastus Corning & Co.', said: 'Erastus Corning and Company', city: 'Albany', capital: 300_000, deposits: 900_000, till: 0.2, sells: true, from: ym(1846, 1),
    blurb: 'Rails, nails and stoves. It is not a bank, but it takes a road\'s bonds for its iron and has a drawer full of them.',
  },
  {
    id: 'in-drexel', name: 'Drexel & Co.', said: 'Drexel and Company', city: 'Philadelphia', capital: 800_000, deposits: 3_400_000, till: 0.28, sells: true, from: ym(1852, 1),
    blurb: 'The old portrait painter who founded it learned to tell a good face from a bad one, and then a good note.',
  },
  {
    id: 'in-brown', name: 'Brown Brothers & Co.', said: 'Brown Brothers', city: 'New York and London', capital: 1_700_000, deposits: 5_400_000, till: 0.3, sells: true, from: ym(1853, 1),
    blurb: 'Cotton bills and sterling. It looks at a western road for a year before it says no.',
  },
  {
    id: 'prime', name: 'Prime, Ward & King', said: 'Prime, Ward and King', city: 'New York', capital: 560_000, deposits: 2_700_000, till: 0.15, broker: true, ends: true,
    blurb: 'Agents of the Barings, and the first house in Wall Street until the states of the West stopped paying.',
    ventures: [{
      name: 'the bonds of states that have stopped paying', from: ym(1838, 1), until: ym(1841, 12), part: 0.65, play: 0.25,
      worth: [[ym(1838, 1), 0.97], [ym(1841, 7), 0.84], [ym(1847, 3), 0.8], [ym(1847, 4), 0.24], [ym(1852, 1), 0.6]],
    }],
  },
  {
    id: 'in-corcoran', name: 'Corcoran & Riggs', said: 'Corcoran and Riggs', city: 'Washington', capital: 230_000, deposits: 1_550_000, till: 0.28, broker: true, from: ym(1840, 1),
    blurb: 'The Treasury\'s own bankers since the old Bank was killed. Mr. Corcoran gives a dinner every week, and the government comes to it.',
  },
  {
    id: 'groesbeck', name: 'Groesbeck & Co.', said: 'Groesbeck and Company', city: 'Cincinnati', capital: 130_000, deposits: 700_000, till: 0.15, broker: true,
    blurb: 'Third Street\'s busiest counter. It has a price for pork, for bank notes and for any railroad that has ever had a prospectus.',
    ventures: [{
      name: 'the stock of the Ohio Life', from: ym(1853, 1), until: ym(1857, 7), part: 0.5, play: 0.25, with: 'ohio-life',
      worth: [[ym(1853, 1), 0.98], [ym(1857, 7), 0.75], [ym(1857, 8), 0.5]],
    }],
  },
  {
    id: 'lafayette-cincinnati', name: 'Lafayette Bank', said: 'the Lafayette Bank', city: 'Cincinnati', capital: 300_000, deposits: 1_700_000, till: 0.23,
    blurb: 'The merchants\' bank on Third Street. It lends on pork from November to March, and on steamboats when they have come back.',
  },
  {
    id: 'george-smith', name: 'Wisconsin Marine & Fire Insurance Co.', said: 'the Wisconsin Marine and Fire Insurance Company', city: 'Milwaukee and Chicago', capital: 330_000, deposits: 1_300_000, till: 0.42,
    blurb: 'Its charter says that it is not a bank, so George Smith of Aberdeen does not call it one. His certificates are the best money in the Northwest, and he pays gold for any that are brought to him.',
  },
  {
    id: 'fletcher-bank', name: 'S. A. Fletcher & Co.', said: 'the Fletcher bank', city: 'Indianapolis', capital: 50_000, deposits: 340_000, till: 0.27,
    blurb: 'Stoughton Fletcher\'s private bank on Washington Street. He knows the farm of every man he lends to, and what it will fetch.',
  },
  {
    id: 'state-stock-indiana', name: 'State Stock Bank of Indiana', said: 'the State Stock Bank of Indiana', city: 'Peru, Indiana', capital: 60_000, deposits: 420_000, till: 0.08, from: ym(1852, 11), ends: true,
    blurb: 'A free bank, with a handsome engraving on its notes and state bonds behind them in the auditor\'s safe. Nobody in Peru can say who owns it.',
    ventures: [{
      name: 'state bonds bought at the top', from: ym(1852, 11), until: ym(1854, 6), part: 0.85, play: 0.1,
      worth: [[ym(1852, 11), 0.98], [ym(1854, 3), 0.9], [ym(1854, 10), 0.72], [ym(1857, 1), 0.85]],
    }],
  },
];

export const WESTERN_HOUSES: HouseMarket = {
  money: 1, base: 1850, growth: 1.045, span: [0.4, 8],
  houses: WESTERN,
  agents: {
    'madison-indianapolis': 'in-winslow', 'lawrenceburg-indianapolis': 'ohio-life', 'little-miami': 'ohio-life', 'mad-river': 'ohio-life', 'ohio-mississippi': 'ohio-life',
    'michigan-central': 'in-corning', 'michigan-southern': 'in-winslow', 'ny-central': 'in-corning', 'baltimore-ohio': 'in-brown', pennsylvania: 'in-drexel', 'galena-chicago': 'george-smith',
  },
  carriers: {
    lanier: 'in-winslow', brough: 'in-winslow', merrill: 'state-bank-indiana', smith: 'state-bank-indiana', fletcher: 'fletcher-bank', forbes: 'in-brown', garrett: 'in-brown', thomson: 'in-drexel',
    corning: 'in-corning', litchfield: 'in-winslow', ogden: 'george-smith',
  },
  lead: ['lafayette-cincinnati', 'state-bank-indiana', 'bank-of-indiana'], great: ['ohio-life', 'in-winslow'], greatFrom: 1_000_000,
  fell: { prime: { at: ym(1847, 4), pays: 0.6 }, 'state-stock-indiana': { at: ym(1854, 10), pays: 0.85 }, 'ohio-life': { at: ym(1857, 8), pays: 0.6 }, groesbeck: { at: ym(1857, 8), pays: 0.3 } },
  wild: ['a railroad through the swamp', 'a plank road to nowhere', 'town lots in a town not yet laid out', 'a canal nobody has finished', 'the notes of banks in the woods'],
};
