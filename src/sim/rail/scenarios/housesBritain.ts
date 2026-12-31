import type { BankHouse, HouseMarket } from '../bankHouses';

// The banking houses of Britain, for the Railway Mania and the Railway
// Interest: the private bankers of Lombard Street and the City, the
// joint-stock banks that are growing up around them, and the great banks of
// Liverpool and Glasgow that went down and took their towns with them.

const ym = (year: number, month: number) => year * 12 + month - 1;

/** In pounds, at the size of 1845. */
const HOUSES: readonly BankHouse[] = [
  {
    id: 'glyn-mills', name: 'Glyn, Halifax, Mills & Co.', said: 'Glyn, Halifax, Mills and Company', city: 'Lombard Street', capital: 400_000, deposits: 3_000_000, till: 0.26, sells: true, partner: 'glyn',
    blurb: 'The railway bankers. The Clearing House was thought of here, and the companies\' balances are settled over its counter.',
  },
  {
    id: 'barings', name: 'Baring Brothers & Co.', said: 'Baring Brothers', city: 'Bishopsgate', capital: 900_000, deposits: 4_200_000, till: 0.15, sells: true,
    saved: 'The Bank of England and the other houses of the City guarantee everything it owes, and it is made over into a company.',
    blurb: 'It lent France the money to pay for losing at Waterloo. A minister is changed more easily than a partner.',
    ventures: [{
      name: 'the waterworks and drains of Buenos Ayres', from: ym(1886, 1), until: ym(1890, 10), part: 0.63, play: 0.25,
      worth: [[ym(1886, 1), 0.98], [ym(1889, 6), 0.8], [ym(1890, 10), 0.68], [ym(1890, 11), 0.3], [ym(1894, 1), 0.7]],
    }],
  },
  {
    id: 'rothschild', name: 'N. M. Rothschild & Sons', said: 'N. M. Rothschild and Sons', city: 'New Court', capital: 2_000_000, deposits: 4_600_000, till: 0.34, sells: true,
    blurb: 'Baron Lionel has a cousin in every capital and hears from all of them before breakfast. He does not explain himself.',
  },
  {
    id: 'london-westminster', name: 'London and Westminster Bank', said: 'the London and Westminster Bank', city: 'Lothbury', capital: 450_000, deposits: 3_400_000, till: 0.25, sells: true,
    blurb: 'The first joint-stock bank in London. The private bankers would not let it into the Clearing House, and it has more deposits than any of them.',
  },
  {
    id: 'overend', name: 'Overend, Gurney & Co.', said: 'Overend, Gurney and Company', city: 'Lombard Street', capital: 1_300_000, deposits: 7_600_000, till: 0.12, sells: true, ends: true,
    blurb: 'The bankers\' bank. Mr. Samuel Gurney is called the bankers\' banker, and when he is gone there will be younger partners who like ships.',
    ventures: [{
      name: 'ships, ironworks and contractors\' railways', from: ym(1860, 1), until: ym(1866, 4), part: 0.555, play: 0.25,
      worth: [[ym(1860, 1), 0.95], [ym(1865, 7), 0.75], [ym(1866, 4), 0.68], [ym(1866, 5), 0.28], [ym(1870, 1), 0.35]],
    }],
  },
  {
    id: 'royal-liverpool', name: 'Royal Bank of Liverpool', said: 'the Royal Bank of Liverpool', city: 'Liverpool', capital: 420_000, deposits: 1_700_000, till: 0.14, sells: true,
    blurb: 'It has a very handsome building in Dale Street. It has lent a great deal to one firm of West India merchants, whose senior partner is well spoken of.',
    ventures: [{
      name: 'one firm in the Barbados sugar trade', from: ym(1844, 6), until: ym(1847, 8), part: 0.58, play: 0.25,
      worth: [[ym(1844, 6), 0.98], [ym(1847, 6), 0.8], [ym(1847, 9), 0.7], [ym(1847, 10), 0.35], [ym(1848, 4), 0.55], [ym(1849, 1), 0.9]],
    }],
  },
  {
    id: 'liverpool-borough', name: 'Liverpool Borough Bank', said: 'the Liverpool Borough Bank', city: 'Liverpool', capital: 400_000, deposits: 1_600_000, till: 0.14, ends: true,
    blurb: 'It lends to the houses that trade with America, and sends their bills to London to be discounted with its own name on the back.',
    ventures: [{
      name: 'the bills of the American houses', from: ym(1852, 1), until: ym(1857, 9), part: 0.6, play: 0.25,
      worth: [[ym(1852, 1), 0.98], [ym(1857, 6), 0.8], [ym(1857, 10), 0.66], [ym(1857, 11), 0.22], [ym(1860, 1), 0.5]],
    }],
  },
  {
    id: 'western-scotland', name: 'Western Bank of Scotland', said: 'the Western Bank of Scotland', city: 'Glasgow', capital: 900_000, deposits: 4_200_000, till: 0.13, unlimited: true,
    blurb: 'A branch in every town in the west of Scotland. Edinburgh has warned it to keep more in the till, and it has thanked Edinburgh for its interest.',
    ventures: [{
      name: 'three or four Glasgow houses', from: ym(1849, 1), until: ym(1857, 9), part: 0.58, play: 0.25,
      worth: [[ym(1849, 1), 0.98], [ym(1857, 6), 0.76], [ym(1857, 10), 0.66], [ym(1857, 11), 0.25], [ym(1861, 1), 0.4]],
    }],
  },
  {
    id: 'city-glasgow', name: 'City of Glasgow Bank', said: 'the City of Glasgow Bank', city: 'Glasgow', capital: 700_000, deposits: 4_000_000, till: 0.15, unlimited: true,
    blurb: 'The working man\'s bank, open in the evenings for his savings. The directors are elders of the kirk, and will not have business talked on the Sabbath.',
    ventures: [{
      name: 'four Eastern houses and land in New Zealand', from: ym(1866, 1), until: ym(1878, 8), part: 0.59, play: 0.25,
      worth: [[ym(1866, 1), 0.98], [ym(1875, 1), 0.8], [ym(1878, 9), 0.68], [ym(1878, 10), 0.24], [ym(1882, 1), 0.35]],
    }],
  },
  {
    id: 'london-county', name: 'London and County Bank', said: 'the London and County Bank', city: 'Lombard Street', capital: 220_000, deposits: 2_200_000, till: 0.23,
    blurb: 'A branch in every market town of the home counties, where the farmers leave their money after the harvest and ask for it back before the next.',
  },
  {
    id: 'backhouse', name: 'Jonathan Backhouse & Co.', said: 'Backhouse of Darlington', city: 'Darlington', capital: 170_000, deposits: 850_000, till: 0.3,
    blurb: 'Quakers, and bankers to the Stockton and Darlington before it had a rail. Old Jonathan once fetched gold from London by road to meet a run, and it is told in the town that he came in on three wheels.',
  },
  {
    id: 'york-union', name: 'York Union Bank', said: 'the York Union Bank', city: 'York', capital: 70_000, deposits: 740_000, till: 0.21,
    blurb: 'George Hudson helped to found it, and keeps his railways\' money there. The other directors have never quite liked to ask him about it.',
  },
  {
    id: 'mullens', name: 'Mullens, Marshall & Co.', said: 'Mullens, Marshall and Company', city: 'Capel Court', capital: 60_000, deposits: 400_000, till: 0.34, broker: true,
    blurb: 'The Government broker, in a silk hat, with Consols and nothing else on the shelf.',
  },
  {
    id: 'foster', name: 'Foster & Braithwaite', said: 'Foster and Braithwaite', city: 'Capel Court', capital: 50_000, deposits: 360_000, till: 0.26, broker: true,
    blurb: 'Quakers in the House. They do not raise their voices, even on settling day.',
  },
  {
    id: 'capel', name: 'James Capel & Co.', said: 'James Capel and Company', city: 'Capel Court', capital: 38_000, deposits: 350_000, till: 0.22, broker: true,
    blurb: 'An old house with a brass plate worn too smooth to read. Its customers know where it is.',
  },
  {
    id: 'hobbs', name: 'Hobbs & Rennard', said: 'Hobbs and Rennard', city: 'Liverpool', capital: 50_000, deposits: 260_000, till: 0.14, broker: true,
    blurb: 'Scrip from breakfast to midnight. Everyone in the office has a new hat.',
    ventures: [{
      name: 'scrip with the calls still to pay', from: ym(1844, 6), until: ym(1847, 8), part: 0.6, play: 0.25,
      worth: [[ym(1844, 6), 1], [ym(1845, 9), 0.98], [ym(1847, 6), 0.72], [ym(1847, 9), 0.65], [ym(1847, 10), 0.3]],
    }],
  },
];

export const BRITISH_HOUSES: HouseMarket = {
  money: 0.58, fresh: true, base: 1845, growth: 1.026, span: [0.5, 7],
  houses: HOUSES,
  agents: {
    'london-birmingham': 'glyn-mills', 'london-north-western': 'glyn-mills', midland: 'glyn-mills', 'south-western': 'glyn-mills', 'great-western': 'london-westminster', 'eastern-counties': 'london-westminster',
    'grand-junction': 'liverpool-borough', 'liverpool-manchester': 'royal-liverpool', 'chester-birkenhead': 'royal-liverpool', 'birkenhead-lancashire': 'royal-liverpool',
    'stockton-darlington': 'backhouse', 'york-north-midland': 'york-union', 'edinburgh-glasgow': 'western-scotland', 'glasgow-ayr': 'western-scotland', caledonian: 'city-glasgow', 'north-british': 'city-glasgow',
    'london-chatham': 'overend',
  },
  carriers: {
    hudson: 'york-union', glyn: 'glyn-mills', pease: 'backhouse', dale: 'backhouse', moss: 'royal-liverpool', peto: 'overend', brassey: 'glyn-mills', watkin: 'overend', huish: 'glyn-mills', moon: 'glyn-mills',
    hodgson: 'city-glasgow', stirling: 'western-scotland', speyer: 'rothschild',
  },
  lead: ['london-westminster', 'glyn-mills'], great: ['glyn-mills', 'london-westminster'], greatFrom: 1_000_000,
  fell: {
    'royal-liverpool': { at: ym(1847, 10), pays: 1, back: ym(1847, 12) }, hobbs: { at: ym(1847, 10), pays: 0.35 }, 'liverpool-borough': { at: ym(1857, 10), pays: 0.7 }, 'western-scotland': { at: ym(1857, 11), pays: 1 },
    overend: { at: ym(1866, 5), pays: 0.7 }, 'city-glasgow': { at: ym(1878, 10), pays: 1 }, barings: { at: ym(1890, 11), pays: 1, back: ym(1891, 1) },
  },
  wild: ['a railway across a bog', 'a silver mine in Peru', 'land along a line not yet built', 'an atmospheric railway', 'the bonds of a South American republic'],
};
