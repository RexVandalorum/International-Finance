import type { BankHouse, HouseMarket } from '../bankHouses';

// The banking houses of Germany, for Iron and Empire: the private bankers of
// Cologne, Frankfurt, Berlin and Hamburg, the great joint-stock banks that
// came after them (greatBanks.ts is what those ask of your roads from 1890),
// and the ones that went down, in Karlsruhe, Cologne, Hamburg, Berlin and
// Leipzig.

const ym = (year: number, month: number) => year * 12 + month - 1;

/** In thalers, at the size of 1845. */
const HOUSES: readonly BankHouse[] = [
  {
    id: 'de-oppenheim', name: 'Sal. Oppenheim jr. & Co.', said: 'the house of Oppenheim', city: 'Cologne', capital: 560_000, deposits: 2_500_000, till: 0.25, sells: true,
    blurb: 'Abraham Oppenheim and his brother have been in railroads since the first shovel, and in steamers and insurance besides. They like to know the engineer.',
  },
  {
    id: 'de-schaaffhausen', name: 'A. Schaaffhausen', said: 'the Schaaffhausen bank', city: 'Cologne', capital: 950_000, deposits: 5_000_000, till: 0.14, sells: true, until: ym(1848, 9), heir: 'de-schaaffhausen-bank',
    passes: 'The old house of Schaaffhausen is made over into a joint-stock bank, with its creditors for shareholders. The ministry has never allowed one in Prussia before. Mr. Mevissen is to run it.',
    blurb: 'A hundred and seventy firms on the Rhine live on its credit. A quarter of what it has out is in building lots inside the walls of Cologne.',
    ventures: [{
      name: 'building lots in Cologne', from: ym(1838, 1), until: ym(1847, 12), part: 0.42, play: 0.22,
      worth: [[ym(1838, 1), 0.98], [ym(1847, 6), 0.94], [ym(1848, 2), 0.9], [ym(1848, 3), 0.22], [ym(1852, 1), 0.55]],
    }],
  },
  {
    id: 'de-schaaffhausen-bank', name: 'A. Schaaffhausen\'scher Bankverein', said: 'the Schaaffhausen Bankverein', city: 'Cologne', capital: 1_000_000, deposits: 3_200_000, till: 0.24, sells: true, from: ym(1848, 9),
    blurb: 'The first joint-stock bank in Prussia, which the state allowed because the old one had failed. It has mines, mills and a seat on every board on the Rhine.',
  },
  {
    id: 'de-rothschild', name: 'M. A. Rothschild & Sons', said: 'the Rothschilds of Frankfurt', city: 'Frankfurt', capital: 4_500_000, deposits: 6_000_000, till: 0.38, sells: true, until: ym(1901, 7),
    passes: 'The Rothschilds of Frankfurt have closed the house in which the family began. Baron Wilhelm Karl has died and left daughters. Everyone is paid. The Disconto-Gesellschaft takes some of the clerks, and the desk is to go to a museum.',
    blurb: 'The house the other four came out of. It has lent to every prince in Germany, and has the letters.',
  },
  {
    id: 'de-bleichroder', name: 'S. Bleichröder', said: 'the house of Bleichröder', city: 'Berlin', capital: 380_000, deposits: 2_200_000, till: 0.26, sells: true, partner: 'bleichroder',
    blurb: 'It writes to the Rothschilds every day, and has the best news in Berlin. In time it will have the best customer.',
  },
  {
    id: 'de-seehandlung', name: 'The Seehandlung', said: 'the Seehandlung', city: 'Berlin', capital: 2_500_000, deposits: 6_000_000, till: 0.3, sells: true,
    saved: 'It is the King\'s, and the Treasury pays whoever asks.',
    blurb: 'The King\'s own bank and trading house, founded by the great Frederick to sell salt. It answers to nobody, and to the ministry on Thursdays.',
  },
  {
    id: 'de-berenberg', name: 'Joh. Berenberg, Gossler & Co.', said: 'Berenberg, Gossler and Company', city: 'Hamburg', capital: 420_000, deposits: 1_500_000, till: 0.3, sells: true,
    blurb: 'Merchants of Hamburg since 1590. They have a pew, a warehouse and a rule against lending to relations.',
  },
  {
    id: 'de-darmstadt', name: 'Bank of Commerce and Industry', said: 'the Darmstadt bank', city: 'Darmstadt', capital: 800_000, deposits: 3_200_000, till: 0.17, sells: true, from: ym(1853, 4),
    blurb: 'Frankfurt would not have it, so it opened down the road. It founds a company as another bank opens an account.',
  },
  {
    id: 'de-disconto', name: 'Disconto-Gesellschaft', said: 'the Disconto-Gesellschaft', city: 'Berlin', capital: 1_200_000, deposits: 4_200_000, till: 0.21, sells: true, from: ym(1856, 1),
    blurb: 'David Hansemann founded it when he was done with being a minister. His son Adolph runs it from 1864, and nobody has seen him laugh.',
  },
  {
    id: 'de-handels', name: 'Berliner Handels-Gesellschaft', said: 'the Berliner Handels-Gesellschaft', city: 'Berlin', capital: 420_000, deposits: 2_200_000, till: 0.17, sells: true, from: ym(1856, 7),
    blurb: 'It nearly died of the founding years. Mr. Fürstenberg took it in 1883 and gave up small customers, who he said were a noise.',
  },
  {
    id: 'de-deutsche', name: 'Deutsche Bank', said: 'the Deutsche Bank', city: 'Berlin', capital: 900_000, deposits: 5_000_000, till: 0.25, sells: true, from: ym(1870, 3),
    blurb: 'Founded to take the bills of German trade away from London. It takes a cook\'s savings over the counter, and has more money than anyone.',
  },
  {
    id: 'de-dresdner', name: 'Dresdner Bank', said: 'the Dresdner Bank', city: 'Dresden and Berlin', capital: 480_000, deposits: 3_600_000, till: 0.16, from: ym(1872, 12),
    blurb: 'Mr. Gutmann brought it up from Saxony. It opens branches as other banks open umbrellas.',
  },
  {
    id: 'mendelssohn', name: 'Mendelssohn & Co.', said: 'Mendelssohn and Company', city: 'Berlin', capital: 620_000, deposits: 2_200_000, till: 0.33, broker: true,
    blurb: 'Bankers to the Tsar, from a quiet house in the Jägerstrasse with two grand pianos in it.',
  },
  {
    id: 'warschauer', name: 'Robert Warschauer & Co.', said: 'Robert Warschauer and Company', city: 'Berlin', capital: 190_000, deposits: 1_300_000, till: 0.26, broker: true, from: ym(1849, 1),
    blurb: 'Mr. Warschauer married a Mendelssohn, and learned from the family not to hurry.',
  },
  {
    id: 'erlanger', name: 'Raphael Erlanger', said: 'the house of Erlanger', city: 'Frankfurt', capital: 170_000, deposits: 1_400_000, till: 0.19, broker: true,
    blurb: 'It will lend to anyone the Rothschilds have refused, and is getting rich on the list.',
  },
  {
    id: 'haber', name: 'S. von Haber & Sons', said: 'the house of Haber', city: 'Karlsruhe', capital: 400_000, deposits: 1_700_000, till: 0.14, broker: true,
    blurb: 'Bankers to the court of Baden, and owners of most of what smokes in the duchy.',
    ventures: [{
      name: 'the three great factories of Baden', from: ym(1837, 1), until: ym(1847, 9), part: 0.57, play: 0.25,
      worth: [[ym(1837, 1), 0.98], [ym(1847, 6), 0.78], [ym(1847, 11), 0.68], [ym(1847, 12), 0.35], [ym(1850, 1), 0.5]],
    }],
  },
  {
    id: 'de-ullberg', name: 'Ullberg & Cramer', said: 'Ullberg and Cramer', city: 'Hamburg', capital: 420_000, deposits: 2_300_000, till: 0.12, ends: true,
    blurb: 'It puts its name to bills on Stockholm, for a commission, with very little behind them. The Exchange at Hamburg takes them because it took the last ones.',
    ventures: [{
      name: 'bills drawn on Stockholm', from: ym(1853, 6), until: ym(1857, 10), part: 0.55, play: 0.22,
      worth: [[ym(1853, 6), 0.98], [ym(1857, 6), 0.85], [ym(1857, 10), 0.72], [ym(1857, 11), 0.35], [ym(1859, 1), 0.45]],
    }],
  },
  {
    id: 'de-quistorp', name: 'Vereinsbank Quistorp & Co.', said: 'the Quistorp bank', city: 'Berlin', capital: 480_000, deposits: 1_900_000, till: 0.13, from: ym(1870, 7), ends: true,
    blurb: 'Heinrich Quistorp is laying out a suburb called Westend, and founds a company for each thing it will want, from the bricks to the beer.',
    ventures: [{
      name: 'Westend and the companies that belong to it', from: ym(1870, 10), until: ym(1873, 9), part: 0.64, play: 0.2,
      worth: [[ym(1870, 10), 1], [ym(1873, 5), 0.88], [ym(1873, 9), 0.72], [ym(1873, 10), 0.35], [ym(1875, 6), 0.12]],
    }],
  },
  {
    id: 'de-leipziger', name: 'Leipziger Bank', said: 'the Leipziger Bank', city: 'Leipzig', capital: 330_000, deposits: 1_800_000, till: 0.2, ends: true,
    blurb: 'The bank of the fair and the book trade, since 1839. The first families of Leipzig sit on its board, and leave the business to the manager.',
    ventures: [{
      name: 'a company at Kassel that dries brewers\' grain', from: ym(1895, 1), until: ym(1901, 5), part: 0.59, play: 0.2,
      worth: [[ym(1895, 1), 0.98], [ym(1900, 6), 0.85], [ym(1901, 5), 0.74], [ym(1901, 6), 0.2], [ym(1904, 1), 0.1]],
    }],
  },
];

export const GERMAN_HOUSES: HouseMarket = {
  money: 0.75, fresh: true, base: 1845, growth: 1.045, span: [0.6, 18],
  houses: HOUSES,
  agents: {
    rhenish: 'de-oppenheim', 'bonn-cologne': 'de-oppenheim', 'dusseldorf-elberfeld': 'de-oppenheim', 'cologne-minden': 'de-bleichroder', 'bergisch-markisch': 'de-schaaffhausen', 'leipzig-dresden': 'de-leipziger', 'magdeburg-leipzig': 'de-leipziger',
    'saxon-bavarian': 'de-leipziger', 'berlin-anhalt': 'mendelssohn', 'berlin-stettin': 'de-seehandlung', 'upper-silesian': 'de-seehandlung', 'lower-silesian': 'de-seehandlung', 'berlin-hamburg': 'de-berenberg', 'altona-kiel': 'de-berenberg',
    taunus: 'de-rothschild', 'palatine-ludwigs': 'de-darmstadt', ludwigs: 'de-darmstadt',
  },
  carriers: {
    hansemann: 'de-disconto', adolph: 'de-disconto', kirdorf: 'de-disconto', mevissen: 'de-schaaffhausen', harkort: 'de-schaaffhausen', thyssen: 'de-schaaffhausen-bank', krupp: 'de-seehandlung', borsig: 'de-seehandlung',
    bleichroder: 'de-bleichroder', strousberg: 'erlanger', siemens: 'de-deutsche', gwinner: 'de-deutsche', stinnes: 'de-dresdner', furstenberg: 'de-handels',
  },
  lead: ['de-bleichroder', 'de-oppenheim'], great: ['de-seehandlung', 'de-oppenheim', 'de-disconto'], greatFrom: 1_500_000,
  fell: {
    haber: { at: ym(1847, 12), pays: 0.4 }, 'de-schaaffhausen': { at: ym(1848, 3), pays: 1, back: ym(1848, 9) }, 'de-ullberg': { at: ym(1857, 11), pays: 0.3 }, 'de-quistorp': { at: ym(1873, 10), pays: 0.25 }, 'de-leipziger': { at: ym(1901, 6), pays: 0.6 },
  },
  wild: ['a sugar works in Silesia', 'a coal mine that has met water', 'building lots outside the walls', 'a railroad for one grand duke', 'the bonds of a Balkan prince'],
};
