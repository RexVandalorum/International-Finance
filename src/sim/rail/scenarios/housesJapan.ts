import type { BankHouse, HouseMarket } from '../bankHouses';

// The banking houses of Japan, for Rails of the Rising Sun: the national banks
// of the eighties, the banks of the great houses, Mitsui, Mitsubishi, Sumitomo
// and Yasuda, which had most of the country's money by the end, and the banks
// that shut in 1901, 1904, 1920 and 1927. What the spring of 1927 does to your
// own account is in bankPanic.ts.

const ym = (year: number, month: number) => year * 12 + month - 1;

/** In yen, at the size of 1882. */
const HOUSES: readonly BankHouse[] = [
  {
    id: 'jp-fifteenth-bank', name: 'Fifteenth National Bank', said: 'the Fifteenth Bank', city: 'Tokyo', capital: 2_600_000, deposits: 4_600_000, till: 0.26, sells: true,
    saved: 'The Bank of Japan advances what it needs, and the Palace keeps its account there.',
    blurb: 'Four hundred and eighty-four lords put their pensions into it in one morning. It is the largest bank in Japan, and the directors are asked to sit in the order of their old incomes in rice.',
    ventures: [{
      name: 'the shipyard and the companies of its president\'s brother', from: ym(1917, 1), until: ym(1927, 2), part: 0.55, play: 0.2,
      worth: [[ym(1917, 1), 1], [ym(1920, 6), 0.75], [ym(1927, 4), 0.4], [ym(1932, 1), 0.5]],
    }],
  },
  {
    id: 'jp-first', name: 'First National Bank', said: 'the First Bank', city: 'Tokyo', capital: 650_000, deposits: 3_200_000, till: 0.27, sells: true,
    blurb: 'Mr. Shibusawa\'s, in a wooden castle by the Kabuto Bridge. He gives the same advice to a borrower of a million yen and of ten, and it is about Confucius.',
  },
  {
    id: 'jp-mitsui', name: 'Mitsui Bank', said: 'the Mitsui Bank', city: 'Tokyo', capital: 1_100_000, deposits: 5_800_000, till: 0.28, sells: true,
    blurb: 'Eleven families and one purse, by a rule that an ancestor wrote down in 1722. The clerks have begun to wear trousers.',
  },
  {
    id: 'jp-third', name: 'Third National Bank', said: 'Mr. Yasuda\'s bank', city: 'Tokyo', capital: 300_000, deposits: 1_400_000, till: 0.31, sells: true, partner: 'yasuda',
    blurb: 'Yasuda Zenjiro takes up banks that have fallen down, as other men take up stray dogs, and has never had one bite him.',
  },
  {
    id: 'jp-130', name: 'Hundred and Thirtieth National Bank', said: 'the Hundred and Thirtieth Bank', city: 'Osaka', capital: 200_000, deposits: 950_000, till: 0.14, sells: true, partner: 'matsumoto',
    saved: 'The government puts in six million yen and Mr. Yasuda takes the bank.',
    blurb: 'Matsumoto Jutaro is its president, and president of most of those who owe it money. The meetings are short.',
    ventures: [{
      name: 'the companies its own president is president of', from: ym(1894, 1), until: ym(1904, 4), part: 0.63, play: 0.22,
      worth: [[ym(1894, 1), 0.98], [ym(1900, 1), 0.86], [ym(1904, 5), 0.72], [ym(1904, 6), 0.27], [ym(1907, 1), 0.65]],
    }],
  },
  {
    id: 'jp-thirteenth', name: 'Thirteenth National Bank', said: 'the Konoike bank', city: 'Osaka', capital: 260_000, deposits: 1_000_000, till: 0.33, sells: true,
    blurb: 'The Konoike made sake, and then lent to daimyo. It is the daimyo who taught them to ask for security.',
  },
  {
    id: 'jp-mitsubishi', name: 'Mitsubishi Bank', said: 'the Mitsubishi Bank', city: 'Tokyo', capital: 650_000, deposits: 2_400_000, till: 0.3, from: ym(1895, 10),
    blurb: 'The Iwasaki keep it for their own ships, mines and docks, at the edge of a field in Marunouchi that they are said to have paid too much for.',
  },
  {
    id: 'jp-sumitomo', name: 'Sumitomo Bank', said: 'the Sumitomo Bank', city: 'Osaka', capital: 360_000, deposits: 2_000_000, till: 0.27, from: ym(1895, 11),
    blurb: 'Three hundred years of copper stand behind it. The rule of the house is that it shall not run after easy gains, and it is read out every New Year.',
  },
  {
    id: 'jp-79', name: 'Seventy-Ninth National Bank', said: 'the Seventy-Ninth Bank', city: 'Osaka', capital: 130_000, deposits: 600_000, till: 0.14, ends: true,
    blurb: 'It pays a sen more on deposits than its neighbors do. Nobody at Osaka has asked how, though it is the sort of thing that Osaka asks.',
    ventures: [{
      name: 'shares with the calls still to pay', from: ym(1895, 6), until: ym(1901, 2), part: 0.55, play: 0.22,
      worth: [[ym(1895, 6), 1], [ym(1898, 1), 0.9], [ym(1901, 3), 0.72], [ym(1901, 4), 0.35], [ym(1904, 1), 0.45]],
    }],
  },
  {
    id: 'jp-watanabe', name: 'Watanabe Bank', said: 'the Watanabe Bank', city: 'Tokyo', capital: 80_000, deposits: 460_000, till: 0.15, ends: true,
    blurb: 'A family bank with a great deal of land in the low town. The family has a great many companies, and all of them bank here.',
    ventures: [{
      name: 'the companies of the family', from: ym(1918, 1), until: ym(1927, 1), part: 0.56, play: 0.2,
      worth: [[ym(1918, 1), 1], [ym(1920, 6), 0.85], [ym(1927, 2), 0.74], [ym(1927, 3), 0.35], [ym(1930, 1), 0.3]],
    }],
  },
  {
    id: 'jp-taiwan', name: 'Bank of Taiwan', said: 'the Bank of Taiwan', city: 'Taipei and Tokyo', capital: 500_000, deposits: 2_600_000, till: 0.15, from: ym(1899, 9),
    saved: 'The Diet votes the Bank of Japan two hundred million yen to put it on its feet.',
    blurb: 'It prints the money of the colony, and was to lend it on sugar and camphor. It has lent it to one man\'s clerk at Kobe instead.',
    ventures: [{
      name: 'Suzuki and Company of Kobe', from: ym(1915, 1), until: ym(1927, 2), part: 0.55, play: 0.2,
      worth: [[ym(1915, 1), 1], [ym(1920, 6), 0.88], [ym(1927, 3), 0.75], [ym(1927, 4), 0.35], [ym(1932, 1), 0.5]],
    }],
  },
  {
    id: 'jp-masuda', name: 'Masuda Bill Broker Bank', said: 'the Masuda bank', city: 'Osaka', capital: 130_000, deposits: 700_000, till: 0.13, broker: true, from: ym(1907, 1), ends: true,
    blurb: 'The bank to the other banks. It takes in what they have over at noon and has it all lent out by three.',
    ventures: [{
      name: 'cotton, silk and shares at the top of the market', from: ym(1916, 1), until: ym(1920, 2), part: 0.6, play: 0.22,
      worth: [[ym(1916, 1), 1], [ym(1920, 2), 0.9], [ym(1920, 3), 0.3], [ym(1921, 1), 0.4]],
    }],
  },
  {
    id: 'komuro', name: 'Komuro & Co.', said: 'Komuro and Company', city: 'Kabutocho', capital: 30_000, deposits: 230_000, till: 0.32, broker: true,
    blurb: 'Pension bonds, bought politely. Mr. Komuro has a small opinion of shares, and lends on them with a face like a man eating medicine.',
  },
  {
    id: 'sakai', name: 'Sakai Benzo', said: 'the house of Sakai', city: 'Kabutocho', capital: 24_000, deposits: 210_000, till: 0.17, broker: true,
    blurb: 'It lends on whatever the Finance Ministry is about to be pleased with.',
  },
  {
    id: 'awajiya', name: 'Awajiya', said: 'the Awajiya', city: 'Kitahama', capital: 36_000, deposits: 250_000, till: 0.27, broker: true,
    blurb: 'Rice at Dojima for five generations, and shares at Kitahama for one. The old abacus is still used on the day the books are closed.',
  },
];

export const JAPANESE_HOUSES: HouseMarket = {
  money: 1.25, fresh: true, base: 1882, growth: 1.09, span: [0.8, 60],
  houses: HOUSES,
  agents: {
    'jp-nippon': 'jp-fifteenth-bank', 'jp-sanyo': 'jp-mitsui', 'jp-kyushu': 'jp-mitsubishi', 'jp-kansai': 'jp-first', 'jp-osaka-railway': 'jp-130', 'jp-hankai': 'jp-130', 'jp-nankai': 'jp-130', 'jp-hankaku': 'jp-130',
    'jp-kobu': 'jp-third', 'jp-tobu': 'jp-third', 'jp-minoo': 'jp-mitsui', 'jp-keihan': 'jp-first', 'jp-hanshin': 'jp-sumitomo',
  },
  carriers: {
    shibusawa: 'jp-first', iwasaki: 'jp-first', yanosuke: 'jp-mitsubishi', koyata: 'jp-mitsubishi', yasuda: 'jp-third', matsumoto: 'jp-130', fujita: 'jp-thirteenth', nakamigawa: 'jp-mitsui', kobayashi: 'jp-mitsui',
    imamura: 'jp-first', nezu: 'jp-third', amamiya: 'jp-third', momosuke: 'jp-mitsui',
  },
  lead: ['jp-first', 'jp-mitsui'], great: ['jp-first', 'jp-fifteenth-bank', 'jp-mitsui'], greatFrom: 1_000_000,
  fell: {
    'jp-79': { at: ym(1901, 4), pays: 0.6 }, 'jp-130': { at: ym(1904, 6), pays: 1, back: ym(1904, 9) }, 'jp-masuda': { at: ym(1920, 4), pays: 0.6 }, 'jp-watanabe': { at: ym(1927, 3), pays: 0.4 },
    'jp-taiwan': { at: ym(1927, 4), pays: 1, back: ym(1927, 5) }, 'jp-fifteenth-bank': { at: ym(1927, 4), pays: 1, back: ym(1928, 4) },
  },
  wild: ['a copper mine nobody has seen', 'a railroad up a mountain', 'land in Hokkaido', 'silk bought at the top', 'a steamer line with one steamer'],
};
