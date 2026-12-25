import type { DatedCalendar, DatedMerger, Founding, Opening } from '../datedHistory';

// The railroad calendar of Japan, 1881 to 1892: the day each line opened and
// the companies founded after the game begins. Opening dates follow the
// companies' and the Railway Bureau's own lists. Where a line opened in short
// pieces, the date is the last of them. A few of the shorter lines are dated
// from memory to the month.

const M = 1_000_000;

export const JAPANESE_OPENINGS: readonly Opening[] = [
  // The government's lines, first toward the mountains and then along the sea.
  ['jp-horonai', 'jp-sapporo', 'jp-iwamizawa', 25, 1882, 11],
  ['jp-state', 'jp-tsuruga', 'jp-nagahama', 26, 1884, 4],
  ['jp-state', 'jp-nagahama', 'jp-ogaki', 26, 1884, 5],
  ['jp-state', 'jp-takasaki', 'jp-yokokawa', 18, 1885, 10],
  ['jp-state', 'jp-handa', 'jp-nagoya', 24, 1886, 5],
  ['jp-state', 'jp-nagoya', 'jp-gifu', 19, 1887, 4],
  ['jp-state', 'jp-gifu', 'jp-ogaki', 9, 1887, 4],
  ['jp-state', 'jp-yokohama', 'jp-odawara', 32, 1887, 7],
  ['jp-state', 'jp-naoetsu', 'jp-nagano', 46, 1888, 5],
  ['jp-state', 'jp-nagano', 'jp-ueda', 21, 1888, 8],
  ['jp-state', 'jp-hamamatsu', 'jp-toyohashi', 23, 1888, 9],
  ['jp-state', 'jp-toyohashi', 'jp-okazaki', 20, 1888, 9],
  ['jp-state', 'jp-okazaki', 'jp-nagoya', 25, 1888, 9],
  ['jp-state', 'jp-ueda', 'jp-karuizawa', 25, 1888, 12],
  ['jp-state', 'jp-odawara', 'jp-numazu', 36, 1889, 2],
  ['jp-state', 'jp-numazu', 'jp-shizuoka', 34, 1889, 2],
  ['jp-state', 'jp-shizuoka', 'jp-hamamatsu', 48, 1889, 4],
  ['jp-state', 'jp-yokohama', 'jp-yokosuka', 14, 1889, 6],
  ['jp-state', 'jp-nagahama', 'jp-hikone', 8, 1889, 7],
  ['jp-state', 'jp-hikone', 'jp-kusatsu', 28, 1889, 7],
  ['jp-state', 'jp-kusatsu', 'jp-otsu', 6, 1889, 7],
  // The Nippon Railway, north from Ueno.
  ['jp-nippon', 'jp-tokyo', 'jp-omiya', 17, 1883, 7],
  ['jp-nippon', 'jp-omiya', 'jp-kumagaya', 21, 1883, 7],
  ['jp-nippon', 'jp-kumagaya', 'jp-takasaki', 25, 1884, 5],
  ['jp-nippon', 'jp-takasaki', 'jp-maebashi', 6, 1884, 8],
  ['jp-nippon', 'jp-omiya', 'jp-oyama', 31, 1885, 7],
  ['jp-nippon', 'jp-oyama', 'jp-utsunomiya', 18, 1885, 7],
  ['jp-nippon', 'jp-utsunomiya', 'jp-shirakawa', 50, 1887, 7],
  ['jp-nippon', 'jp-shirakawa', 'jp-koriyama', 23, 1887, 7],
  ['jp-nippon', 'jp-koriyama', 'jp-fukushima', 29, 1887, 12],
  ['jp-nippon', 'jp-fukushima', 'jp-sendai', 49, 1887, 12],
  ['jp-nippon', 'jp-sendai', 'jp-shiogama', 10, 1887, 12],
  ['jp-nippon', 'jp-sendai', 'jp-ichinoseki', 58, 1890, 4],
  ['jp-nippon', 'jp-utsunomiya', 'jp-nikko', 25, 1890, 8],
  ['jp-nippon', 'jp-ichinoseki', 'jp-morioka', 56, 1890, 11],
  ['jp-nippon', 'jp-morioka', 'jp-hachinohe', 66, 1891, 9],
  ['jp-nippon', 'jp-hachinohe', 'jp-aomori', 60, 1891, 9],
  // Its neighbors.
  ['jp-ryomo', 'jp-oyama', 'jp-ashikaga', 24, 1888, 5],
  ['jp-ryomo', 'jp-ashikaga', 'jp-kiryu', 9, 1888, 11],
  ['jp-ryomo', 'jp-kiryu', 'jp-maebashi', 19, 1889, 11],
  ['jp-mito-railway', 'jp-oyama', 'jp-mito', 42, 1889, 1],
  ['jp-kobu', 'jp-tokyo', 'jp-hachioji', 27, 1889, 8],
  // Around Osaka.
  ['jp-hankai', 'jp-osaka', 'jp-sakai', 6, 1885, 12],
  ['jp-osaka-railway', 'jp-oji', 'jp-nara', 10, 1890, 12],
  ['jp-osaka-railway', 'jp-osaka', 'jp-oji', 16, 1891, 2],
  ['jp-osaka-railway', 'jp-oji', 'jp-takada', 7, 1891, 3],
  ['jp-kansai', 'jp-kusatsu', 'jp-tsuge', 23, 1890, 2],
  ['jp-kansai', 'jp-tsuge', 'jp-kameyama', 13, 1890, 12],
  ['jp-kansai', 'jp-kameyama', 'jp-yokkaichi', 13, 1890, 12],
  ['jp-kansai', 'jp-kameyama', 'jp-tsu', 10, 1891, 11],
  // The west and the islands.
  ['jp-sanyo', 'jp-kobe', 'jp-himeji', 34, 1888, 12],
  ['jp-sanyo', 'jp-himeji', 'jp-okayama', 55, 1891, 3],
  ['jp-sanyo', 'jp-okayama', 'jp-kurashiki', 10, 1891, 4],
  ['jp-sanyo', 'jp-kurashiki', 'jp-fukuyama', 27, 1891, 9],
  ['jp-sanyo', 'jp-fukuyama', 'jp-onomichi', 13, 1891, 11],
  ['jp-sanuki', 'jp-marugame', 'jp-kotohira', 9, 1889, 5],
  ['jp-kyushu', 'jp-fukuoka', 'jp-tosu', 18, 1889, 12],
  ['jp-kyushu', 'jp-tosu', 'jp-kurume', 5, 1890, 3],
  ['jp-kyushu', 'jp-fukuoka', 'jp-yahata', 33, 1891, 4],
  ['jp-kyushu', 'jp-yahata', 'jp-kokura', 6, 1891, 4],
  ['jp-kyushu', 'jp-kokura', 'jp-moji', 7, 1891, 4],
  ['jp-kyushu', 'jp-kurume', 'jp-omuta', 21, 1891, 4],
  ['jp-kyushu', 'jp-omuta', 'jp-kumamoto', 31, 1891, 7],
  ['jp-kyushu', 'jp-tosu', 'jp-saga', 16, 1891, 8],
  ['jp-chikuho', 'jp-yahata', 'jp-nogata', 15, 1891, 8],
  ['jp-chikuho', 'jp-nogata', 'jp-iizuka', 9, 1892, 10],
  ['jp-horonai', 'jp-iwamizawa', 'jp-utashinai', 30, 1891, 7],
  ['jp-horonai', 'jp-iwamizawa', 'jp-muroran', 83, 1892, 8],
  ['jp-horonai', 'jp-iwamizawa', 'jp-yubari', 27, 1892, 11],
];

export const JAPANESE_FOUNDINGS: readonly Founding[] = [
  {
    id: 'jp-hankai', name: 'Hankai Railway', short: 'Hankai', at: [1884, 6], stock: 0.25 * M, control: 'Matsumoto Jutaro, Fujita Denzaburo and a table of Osaka merchants', insiders: 0.4, baron: 'matsumoto', gauge: 'broad',
    blurb: 'Six miles from Namba to Sakai on the light gauge, on rails and engines bought cheap from a government iron mine that failed. It asked for no help and got none, and it is the first railroad in Japan that is nobody\'s business but its shareholders\'.',
    news: 'A company of Osaka merchants may build a light railroad to Sakai. They have bought the rails and three engines of the government\'s dead iron mine at Kamaishi, and will ask the state for nothing.',
  },
  {
    id: 'jp-ryomo', name: 'Ryomo Railway', short: 'Ryomo', at: [1887, 5], stock: 1.5 * M, control: 'Taguchi Ukichi, who edits the Tokyo Economist', insiders: 0.15,
    blurb: 'Through the weaving towns, from Oyama on the Nippon\'s northern line to Maebashi on its western one. Its president writes every week that the state should leave business alone, and has asked it for nothing.',
    news: 'The weavers of Ashikaga and Kiryu are to have their railroad. Mr. Taguchi, whose Economist preaches free trade every Saturday, will be its president and see how he likes it.',
  },
  {
    id: 'jp-mito-railway', name: 'Mito Railway', short: 'Mito', at: [1887, 5], stock: 1.2 * M, control: 'Kawasaki Hachiemon and the bankers of Mito', insiders: 0.25,
    blurb: 'Oyama to Mito, across the tobacco country. The Nippon will run its trains for it from the first day, and expects to be asked to run everything else.',
    news: 'Mito, which once would not have a foreigner in the province, has a charter for forty miles of railroad.',
  },
  {
    id: 'jp-sanyo', name: 'Sanyo Railway', short: 'Sanyo', at: [1888, 1], stock: 13 * M, control: 'Nakamigawa Hikojiro, with Mitsubishi and the Kobe merchants behind him', insiders: 0.2, baron: 'nakamigawa',
    blurb: 'Kobe to Shimonoseki along the Inland Sea, with the steamers in sight all the way. The president will have no grade over one in a hundred, to the despair of his shareholders, and will put vacuum brakes on every car.',
    news: 'The Sanyo Railway has its charter from Kobe to Shimonoseki. The government will give it two thousand yen for each mile, and has made it promise to go the whole way.',
  },
  {
    id: 'jp-sanuki', name: 'Sanuki Railway', short: 'Sanuki', at: [1888, 2], stock: 0.3 * M, control: 'Shipowners of Tadotsu and the friends of the Kotohira shrine', insiders: 0.35,
    blurb: 'Nine miles from the harbor to the shrine of the sailors\' god. Every fishing village in Japan sends somebody once in his life.',
    news: 'Shikoku is to have a pilgrims\' railroad, from the harbor at Marugame to the steps of Kotohira. There are one thousand three hundred and sixty-eight steps, and it stops at the first.',
  },
  {
    id: 'jp-kobu', name: 'Kobu Railway', short: 'Kobu', at: [1888, 3], stock: 0.9 * M, control: 'Amamiya Keijiro and his friends', insiders: 0.45, baron: 'amamiya',
    blurb: 'Tokyo to Hachioji, where the silk of the hills comes down. It began as a horse tramway beside the Tama canal. An engineer drew a ruler across the map from Nakano to Tachikawa, and it runs along the line he drew.',
    news: 'The Kobu Railway may build with steam from Shinjuku to Hachioji. Mr. Amamiya, who did not think much of it at fifty yen a share, turns out to have bought most of it.',
  },
  {
    id: 'jp-osaka-railway', name: 'Osaka Railway', short: 'Osaka', at: [1888, 3], stock: 1.8 * M, control: 'Landowners of Yamato and merchants of Osaka', insiders: 0.25,
    blurb: 'From Minatomachi over the Yamato River gorge to Nara and Takada. The ground in the gorge moves, and has been moving since the gods.',
    news: 'The Osaka Railway has its charter to Nara. The deer have not been consulted.',
  },
  {
    id: 'jp-kansai', name: 'Kansai Railway', short: 'Kansai', at: [1888, 3], stock: 3 * M, control: 'Maejima Hisoka, who gave Japan its postage stamps', insiders: 0.15,
    blurb: 'The government\'s new line follows the coast, and the old highway through Yokkaichi and Kusatsu was left without one. Its innkeepers have got up a railroad of their own. It means to reach Nagoya at one end and Osaka at the other.',
    news: 'The towns of the old Tokaido, which the new railroad has missed, will build one for themselves. The Kansai Railway is chartered from Kusatsu to Yokkaichi, without a sen from the government.',
  },
  {
    id: 'jp-kyushu', name: 'Kyushu Railway', short: 'Kyushu', at: [1888, 8], stock: 7.5 * M, control: 'Takahashi Shinkichi, lately of the Finance Ministry', insiders: 0.15,
    blurb: 'Moji to Kumamoto, with a branch to Saga that means to be a main line to Nagasaki. Its engineer is Herr Rumschöttel of Berlin, and so are its rails, its engines and the caps of its stationmasters.',
    news: 'The four northern prefectures of Kyushu have their railroad company, on the same terms as the Sanyo. It has sent to Berlin and not to London for its engineer, and the British consul has noticed.',
  },
  {
    id: 'jp-chikuho', name: 'Chikuho Mining Railway', short: 'Chikuho', at: [1889, 7], stock: 1 * M, control: 'The coalowners of the Onga valley, with money from Mitsubishi', insiders: 0.4, baron: 'yanosuke',
    blurb: 'Pithead to harbor, down the Onga River to Wakamatsu. Seven thousand boatmen do the work now, and know what it means.',
    news: 'The coalowners of the Onga valley are chartered to build a railroad down to Wakamatsu. The boatmen of the river have asked the governor what they are to do, and he has told them that boats will always be wanted.',
  },
];

export const JAPANESE_MERGERS: readonly DatedMerger[] = [
  { buyer: 'jp-nippon', target: 'jp-mito-railway', at: [1892, 3] },
];

export const JAPANESE_CALENDAR: DatedCalendar = {
  openings: JAPANESE_OPENINGS, foundings: JAPANESE_FOUNDINGS, mergers: JAPANESE_MERGERS,
  // A mile of narrow road with its stations and engines, in yen. The companies sold shares and hardly any bonds.
  mileCost: 34_000, paidDown: 0.2, asBonds: 0.35, bondRate: 0.07,
};
