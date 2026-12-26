import type { DatedMerger, Founding, Opening } from '../datedHistory';
import { CRISIS_NAMES, CRISIS_WIRES } from './japaneseCrisis';
import { WAR_NAMES, WAR_PURCHASES, WAR_WIRES } from './japaneseWar';

// The railroad calendar of Japan, 1907 to August 1923, joined to the earlier
// one in japaneseCalendar.ts. The state finishes the Central and Hokuriku
// lines and goes round the back of the country. Private capital, bought out of
// steam, goes into electric roads between the great cities, on the wide gauge
// that a streetcar may use and a railroad may not. Dates follow the companies'
// and the Imperial Government Railways' own lists, rounded to the month in
// which the last piece opened. The capital is what was signed for at first,
// in round figures.

const M = 1_000_000;

export const LATER_OPENINGS: readonly Opening[] = [
  // The state's trunk lines, finished.
  ['jp-state', 'jp-nakatsugawa', 'jp-matsumoto', 67, 1911, 5],
  ['jp-state', 'jp-toyama', 'jp-naoetsu', 74, 1913, 4],
  ['jp-state', 'jp-yatsushiro', 'jp-kokubu', 77, 1909, 11],
  // Round the back of the country.
  ['jp-state', 'jp-tottori', 'jp-yonago', 58, 1908, 4],
  ['jp-state', 'jp-yonago', 'jp-matsue', 18, 1908, 11],
  ['jp-state', 'jp-ikuno', 'jp-toyooka', 33, 1909, 7],
  ['jp-state', 'jp-sonobe', 'jp-fukuchiyama', 34, 1910, 8],
  ['jp-state', 'jp-fukuchiyama', 'jp-toyooka', 38, 1911, 10],
  ['jp-state', 'jp-toyooka', 'jp-tottori', 51, 1912, 3],
  ['jp-state', 'jp-matsue', 'jp-hamada', 77, 1921, 9],
  ['jp-state', 'jp-tsuruga', 'jp-maizuru', 53, 1922, 12],
  ['jp-state', 'jp-wakamatsu', 'jp-niigata', 78, 1914, 11],
  ['jp-state', 'jp-shinjo', 'jp-sakata', 34, 1914, 12],
  // Across it, and to the towns the trunk lines missed.
  ['jp-state', 'jp-taira', 'jp-koriyama', 53, 1917, 10],
  ['jp-state', 'jp-sendai', 'jp-shinjo', 72, 1917, 11],
  ['jp-state', 'jp-tokuyama', 'jp-yamaguchi', 33, 1913, 2],
  ['jp-state', 'jp-chiba', 'jp-tateyama', 57, 1919, 5],
  ['jp-state', 'jp-kotohira', 'jp-niihama', 57, 1921, 6],
  ['jp-state', 'jp-nakatsu', 'jp-oita', 51, 1911, 11],
  ['jp-state', 'jp-kagoshima', 'jp-sendai-satsuma', 30, 1914, 6],
  ['jp-state', 'jp-kokubu', 'jp-miyazaki', 75, 1916, 10],
  ['jp-state', 'jp-miyazaki', 'jp-nobeoka', 52, 1922, 5],
  ['jp-hokkaido-state', 'jp-asahikawa', 'jp-rumoi', 49, 1910, 11],
  ['jp-hokkaido-state', 'jp-obihiro', 'jp-abashiri', 135, 1912, 10],
  ['jp-hokkaido-state', 'jp-kushiro', 'jp-nemuro', 84, 1921, 8],
  ['jp-hokkaido-state', 'jp-asahikawa', 'jp-wakkanai', 161, 1922, 11],
  // The electric roads.
  ['jp-hanshin', 'jp-osaka', 'jp-kobe', 19, 1905, 4],
  ['jp-keihin', 'jp-tokyo', 'jp-yokohama', 17, 1905, 12],
  ['jp-minoo', 'jp-osaka', 'jp-takarazuka', 15, 1910, 3],
  ['jp-minoo', 'jp-osaka', 'jp-kobe', 19, 1920, 7],
  ['jp-keihan', 'jp-osaka', 'jp-kyoto', 29, 1910, 4],
  ['jp-keishin', 'jp-kyoto', 'jp-otsu', 6, 1912, 8],
  ['jp-daiki', 'jp-osaka', 'jp-nara', 19, 1914, 4],
  ['jp-daiki', 'jp-nara', 'jp-takada', 16, 1923, 3],
  ['jp-hyogo', 'jp-kobe', 'jp-akashi', 12, 1917, 4],
  ['jp-kobe-himeji', 'jp-akashi', 'jp-himeji', 23, 1923, 8],
  ['jp-keisei', 'jp-tokyo', 'jp-chiba', 22, 1921, 7],
  ['jp-aichi', 'jp-nagoya', 'jp-tokoname', 20, 1913, 8],
  ['jp-aichi', 'jp-nagoya', 'jp-okazaki', 22, 1923, 8],
  ['jp-ina-electric', 'jp-suwa', 'jp-ina', 20, 1912, 5],
  ['jp-ina-electric', 'jp-ina', 'jp-iida', 29, 1923, 8],
  ['jp-meguro', 'jp-tokyo', 'jp-tamagawa', 6, 1923, 3],
  // Steam still, under the law for light railways or the old one.
  ['jp-yokohama-railway', 'jp-yokohama', 'jp-hachioji', 26, 1908, 9],
  ['jp-tojo', 'jp-tokyo', 'jp-kawagoe', 20, 1914, 5],
  ['jp-musashino', 'jp-tokyo', 'jp-hanno', 27, 1915, 4],
  ['jp-geibi', 'jp-hiroshima', 'jp-miyoshi', 43, 1915, 6],
];

/** What a mile of these cost against an ordinary mile: city land and double track, and for the road to Nara two miles of mountain. */
export const DEAR_LINES: Readonly<Record<string, number>> = {
  'jp-hanshin|jp-osaka|jp-kobe': 2, 'jp-keihin|jp-tokyo|jp-yokohama': 2, 'jp-minoo|jp-osaka|jp-takarazuka': 1.8, 'jp-minoo|jp-osaka|jp-kobe': 3,
  'jp-keihan|jp-osaka|jp-kyoto': 2.2, 'jp-keishin|jp-kyoto|jp-otsu': 2.4, 'jp-daiki|jp-osaka|jp-nara': 5, 'jp-daiki|jp-nara|jp-takada': 1.8,
  'jp-hyogo|jp-kobe|jp-akashi': 2, 'jp-kobe-himeji|jp-akashi|jp-himeji': 2.4, 'jp-keisei|jp-tokyo|jp-chiba': 2, 'jp-aichi|jp-nagoya|jp-okazaki': 1.8, 'jp-meguro|jp-tokyo|jp-tamagawa': 2,
};

export const LATER_FOUNDINGS: readonly Founding[] = [
  {
    id: 'jp-hanshin', name: 'Hanshin Electric Railway', short: 'Hanshin', at: [1899, 6], stock: 1.5 * M, control: 'Sake brewers of Nada and merchants of Kobe', insiders: 0.25, gauge: 'broad',
    blurb: 'Osaka to Kobe beside the state\'s own line, stopping at every village. No railroad may be built beside a railroad, so it called itself a streetcar line. The law says that a streetcar runs in the street, and it does, for three miles out of nineteen.',
    news: 'The sake brewers of Nada will build an electric streetcar line from Osaka to Kobe. The Railway Bureau, which has a line there already, says that this is a railroad. The Home Ministry says that it is a streetcar if any part of it is in the street.',
  },
  {
    id: 'jp-keihin', name: 'Keihin Electric Railway', short: 'Keihin', at: [1901, 2], stock: 0.9 * M, control: 'Tachikawa Yujiro, with Amamiya Keijiro\'s money', insiders: 0.3, gauge: 'broad',
    blurb: 'It began with two miles to the temple at Kawasaki, the first electric line in the Kanto, and paid ten percent on pilgrims. Now it is creeping toward Tokyo one way and Yokohama the other.',
    news: 'The electric line that takes pilgrims to the temple at Kawasaki has leave to go on to Tokyo and to Yokohama. It charges less than the government, goes more often, and stops where people live.',
  },
  {
    id: 'jp-yokohama-railway', name: 'Yokohama Railway', short: 'Yokohama', at: [1904, 1], stock: 1.6 * M, control: 'Hara Zenzaburo\'s heirs and the silk merchants of Yokohama', insiders: 0.3,
    blurb: 'Yokohama to Hachioji by the old silk road, so that a bale from the hills need not go round by Tokyo. The state runs it on lease, and likes it.',
    news: 'The silk merchants of Yokohama have leave for a railroad to Hachioji. They asked for it four times in the last ten years, and have been given it now that the silk goes by Tokyo.',
  },
  {
    id: 'jp-keihan', name: 'Keihan Electric Railway', short: 'Keihan', at: [1906, 11], stock: 7 * M, control: 'Watanabe Senjiro, with Shibusawa Eiichi among the founders', insiders: 0.2, gauge: 'broad',
    blurb: 'Osaka to Kyoto by the left bank of the Yodo, through the old post towns. It has every bend the old highway had, and takes an hour and forty minutes.',
    news: 'The Keihan Electric is floated at the top of the boom, to run from Osaka to Kyoto on the side of the river the government did not want. The shares were applied for many times over.',
  },
  {
    id: 'jp-hyogo', name: 'Hyogo Electric Tramway', short: 'Hyogo Electric', at: [1907, 7], stock: 1 * M, control: 'Merchants of Hyogo and boatmen of Suma', insiders: 0.3, gauge: 'broad',
    blurb: 'West from Kobe along the beach at Suma, where Genji was sent to be sorry for himself. It means to get to Akashi before the money runs out.',
    news: 'An electric line is to go west from Kobe along the beaches to Akashi.',
  },
  {
    id: 'jp-ina-electric', name: 'Ina Electric Tramway', short: 'Ina', at: [1907, 9], stock: 0.8 * M, control: 'Ito Daihachi and the silk men of the Ina valley', insiders: 0.35,
    blurb: 'The Central Line was to have come down the Ina valley, and then a member from the next valley spoke to somebody. This is what Ina has built instead, with its own water power.',
    news: 'The Ina valley, which lost the Central Line to the Kiso valley by a few votes, will build an electric road of its own.',
  },
  {
    id: 'jp-minoo', name: 'Minoo Arima Electric Tramway', short: 'Minoo Arima', at: [1907, 10], stock: 5.5 * M, control: 'Kobayashi Ichizo', insiders: 0.3, baron: 'kobayashi', gauge: 'broad',
    blurb: 'From Umeda to a hot spring, a waterfall and a great many vegetable fields. It was floated a week before the crash, and half the subscribers never paid. Its manager walked the route twice, looked at the fields, and saw houses.',
    news: 'The Minoo Arima Electric Tramway is founded in the worst month of the year. Subscribers to fifty-four thousand of its hundred and ten thousand shares have thought better of it. A Mr. Kobayashi, lately of the Mitsui Bank, says he will be answerable for the lot.',
  },
  {
    id: 'jp-keisei', name: 'Keisei Electric Tramway', short: 'Keisei', at: [1909, 6], stock: 1.5 * M, control: 'Honda Teijiro', insiders: 0.25, gauge: 'broad',
    blurb: 'It is for the pilgrims to Shibamata and Narita, and it will take a line pushed by men on foot into the bargain. One day it will get to Narita. It has got to the Edo River.',
    news: 'The Keisei Electric is founded to take Tokyo to the temple at Narita. The temple\'s own railroad has been there twelve years.',
  },
  {
    id: 'jp-keishin', name: 'Keishin Electric Tramway', short: 'Keishin', at: [1910, 3], stock: 1.5 * M, control: 'Merchants of Kyoto and Otsu', insiders: 0.3, gauge: 'broad',
    blurb: 'Over the pass from Kyoto to the lake, on grades that the state\'s trains go twice as far to avoid.',
    news: 'Kyoto and Otsu will have an electric line straight over the hill between them. The government\'s goes round it.',
  },
  {
    id: 'jp-daiki', name: 'Osaka Electric Tramway', short: 'Osaka Electric', at: [1910, 9], stock: 3 * M, control: 'Iwashita Seishu of the Kitahama Bank', insiders: 0.35, gauge: 'broad',
    blurb: 'Osaka to Nara in fifty-five minutes, through Mount Ikoma and not round it. The tunnel is two miles long, on the wide gauge, with double track. No such thing has been tried in Japan. The bank that is paying for it belongs to the president.',
    news: 'An electric road will go from Osaka to Nara straight through Mount Ikoma. The state goes round, and so did the gods. Mr. Iwashita\'s bank will find the money, and he has asked the Obayashi firm to find the other side of the mountain.',
  },
  {
    id: 'jp-aichi', name: 'Aichi Electric Railway', short: 'Aichi', at: [1910, 11], stock: 1 * M, control: 'Fukuzawa Momosuke and landowners of Chita', insiders: 0.25, baron: 'momosuke',
    blurb: 'Down the Chita shore from Nagoya to the kilns at Tokoname. Then it thinks of Okazaki, and of Toyohashi, and lies awake.',
    news: 'The Aichi Electric will run from Nagoya to the drainpipe town of Tokoname.',
  },
  {
    id: 'jp-geibi', name: 'Geibi Railway', short: 'Geibi', at: [1911, 6], stock: 2.2 * M, control: 'Landowners of Hiroshima and Miyoshi', insiders: 0.3,
    blurb: 'Up the river from Hiroshima into the hills, under the law for light railways, with the state promising to make up what it does not earn.',
    news: 'The Geibi Railway will go up into the hills from Hiroshima to Miyoshi. It is one of twenty-three companies to ask leave in the first year of the new law.',
  },
  {
    id: 'jp-tojo', name: 'Tojo Railway', short: 'Tojo', at: [1911, 11], stock: 1.5 * M, control: 'Nezu Kaichiro and the landlords of Kawagoe', insiders: 0.35, baron: 'nezu',
    blurb: 'Tokyo to Kawagoe through the sweet potatoes. It was got up by local gentlemen who ran out of money, and Mr. Nezu has been good enough to help them.',
    news: 'The gentlemen of Kawagoe have a license for a railroad to Tokyo and nothing else. They have been to see Mr. Nezu.',
  },
  {
    id: 'jp-musashino', name: 'Musashino Railway', short: 'Musashino', at: [1912, 5], stock: 1 * M, control: 'Timber merchants of Hanno', insiders: 0.35,
    blurb: 'Out of Ikebukuro, where nobody lives, to Hanno, where there are trees. It carries poles in and night soil out.',
    news: 'The timber merchants of Hanno will build a light railway to Tokyo. It will bring down their cedar, and take back what the farmers use for the radishes.',
  },
  {
    id: 'jp-kobe-himeji', name: 'Kobe and Himeji Electric Railway', short: 'Kobe Himeji', at: [1919, 10], stock: 6 * M, control: 'Ushio Harumasa of the Himeji power company', insiders: 0.3, gauge: 'broad',
    blurb: 'Akashi to Himeji on the straightest track in the west, by a power company with more current than it can sell.',
    news: 'A power company at Himeji has current to spare and will build an electric road to Akashi to use it.',
  },
  {
    id: 'jp-meguro', name: 'Meguro and Kamata Electric Railway', short: 'Meguro Kamata', at: [1922, 9], stock: 3.5 * M, control: 'Goto Keita, for the Garden City Company', insiders: 0.4, baron: 'goto',
    blurb: 'Old Mr. Shibusawa is laying out a garden city beyond the southwestern suburbs, with trees, curves and a circle in the middle. It has everything but a way to get there. A man who has lately left the Railway Ministry has been lent to it.',
    news: 'The garden city that Viscount Shibusawa and his son are laying out by the Tama has a railroad company to go with it, and a Mr. Goto to run it. He was recommended by Mr. Kobayashi, who did not have the time.',
  },
];

export const LATER_MERGERS: readonly DatedMerger[] = [
  { buyer: 'jp-tobu', target: 'jp-tojo', at: [1920, 7] },
];

/** The electric roads, and the months their wires went up. A road with no month here had them from its first day. */
export const HISTORIC_WIRES: Readonly<Record<string, readonly [number, number] | null>> = {
  'jp-hanshin': null, 'jp-keihin': null, 'jp-minoo': null, 'jp-keihan': null, 'jp-keishin': null, 'jp-daiki': null, 'jp-hyogo': null, 'jp-kobe-himeji': null, 'jp-keisei': null,
  'jp-aichi': null, 'jp-ina-electric': null, 'jp-meguro': null, 'jp-nankai': [1907, 8], 'jp-musashino': [1922, 11],
  ...CRISIS_WIRES, ...WAR_WIRES,
};

/** Private roads the state went on buying after 1907, on their dates, and what each ¥100 of their shares had in bonds. Those it took for the war are marked. */
export const LATER_PURCHASES: readonly { id: string; at: readonly [number, number]; pct: number; war?: true }[] = [
  { id: 'jp-yokohama-railway', at: [1917, 10], pct: 1.25 },
  { id: 'jp-narita', at: [1920, 9], pct: 1.6 },
  ...WAR_PURCHASES,
];

/** Roads that changed their names, and those that did it again. */
export const LATER_NAMES: readonly { id: string; at: readonly [number, number]; name: string; short: string; text: string; again?: true }[] = [
  { id: 'jp-minoo', at: [1918, 2], name: 'Hanshin Kyuko Electric Railway', short: 'Hankyu', text: 'The Minoo Arima Electric Tramway is to be the Hanshin Kyuko Electric Railway, which means that it is fast and that it is going to Kobe. The Hanshin Electric has been going to Kobe for thirteen years and is not pleased about the name. Everyone calls it Hankyu.' },
  ...CRISIS_NAMES, ...WAR_NAMES,
];
