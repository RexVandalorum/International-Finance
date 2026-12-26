import type { DatedCalendar, DatedMerger, Founding, Opening } from '../datedHistory';
import { CRISIS_DEAR, CRISIS_FOUNDINGS, CRISIS_MERGERS, CRISIS_OPENINGS } from './japaneseCrisis';
import { DEAR_LINES, LATER_FOUNDINGS, LATER_MERGERS, LATER_OPENINGS } from './japaneseElectric';
import { WAR_DEAR, WAR_FOUNDINGS, WAR_MERGERS, WAR_OPENINGS } from './japaneseWar';

// The railroad calendar of Japan, 1881 to 1907: the day each line opened and
// the companies founded after the game begins. Opening dates follow the
// companies' and the Railway Bureau's own lists. Where a line opened in short
// pieces, the date is the last of them. A few of the shorter lines, and some
// of the foundings, are dated from memory to the month. The Nishinari, four
// miles of Osaka docks and one of the seventeen roads bought in 1906, is too
// short for the map, and so are most of the fifteen the Peers struck out. The
// electric roads, and everything after 1907, are in japaneseElectric.ts, and
// what followed the earthquake of 1923 is in japaneseCrisis.ts, and what
// followed Mukden is in japaneseWar.ts.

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
  // From 1893, by the construction law: the state's lines over the mountains and up the back of the country.
  ['jp-state', 'jp-yokokawa', 'jp-karuizawa', 7, 1893, 4],
  ['jp-state', 'jp-aomori', 'jp-hirosaki', 23, 1894, 12],
  ['jp-state', 'jp-tsuruga', 'jp-fukui', 34, 1896, 7],
  ['jp-state', 'jp-fukui', 'jp-kanazawa', 48, 1898, 4],
  ['jp-state', 'jp-kanazawa', 'jp-takaoka', 25, 1898, 11],
  ['jp-state', 'jp-takaoka', 'jp-toyama', 12, 1899, 3],
  ['jp-state', 'jp-fukushima', 'jp-yonezawa', 27, 1899, 5],
  ['jp-state', 'jp-hirosaki', 'jp-odate', 27, 1899, 11],
  ['jp-state', 'jp-yonezawa', 'jp-yamagata', 29, 1901, 4],
  ['jp-state', 'jp-kagoshima', 'jp-kokubu', 20, 1901, 6],
  ['jp-state', 'jp-nagano', 'jp-matsumoto', 39, 1902, 6],
  ['jp-state', 'jp-odate', 'jp-akita', 65, 1902, 10],
  ['jp-state', 'jp-nagoya', 'jp-nakatsugawa', 50, 1902, 12],
  ['jp-state', 'jp-yamagata', 'jp-shinjo', 38, 1903, 6],
  ['jp-state', 'jp-hachioji', 'jp-kofu', 54, 1903, 6],
  ['jp-state', 'jp-hiroshima', 'jp-kure', 16, 1903, 12],
  ['jp-state', 'jp-akita', 'jp-yokote', 44, 1905, 6],
  ['jp-state', 'jp-shinjo', 'jp-yokote', 49, 1905, 9],
  ['jp-state', 'jp-kofu', 'jp-suwa', 44, 1905, 11],
  ['jp-state', 'jp-suwa', 'jp-matsumoto', 24, 1906, 6],
  ['jp-hokkaido-state', 'jp-utashinai', 'jp-asahikawa', 38, 1898, 7],
  ['jp-hokkaido-state', 'jp-kushiro', 'jp-obihiro', 80, 1905, 10],
  ['jp-hokkaido-state', 'jp-asahikawa', 'jp-obihiro', 112, 1907, 9],
  ['jp-hokkaido-railway', 'jp-hakodate', 'jp-yakumo', 50, 1903, 11],
  ['jp-hokkaido-railway', 'jp-yakumo', 'jp-oshamambe', 20, 1903, 11],
  ['jp-hokkaido-railway', 'jp-oshamambe', 'jp-kutchan', 48, 1904, 10],
  ['jp-hokkaido-railway', 'jp-kutchan', 'jp-otaru', 42, 1904, 10],
  // The Nippon by the coast, and its neighbors.
  ['jp-nippon', 'jp-mito', 'jp-tsuchiura', 30, 1895, 11],
  ['jp-nippon', 'jp-tsuchiura', 'jp-tokyo', 41, 1896, 12],
  ['jp-nippon', 'jp-mito', 'jp-taira', 58, 1897, 2],
  ['jp-nippon', 'jp-taira', 'jp-sendai', 94, 1898, 8],
  ['jp-sobu', 'jp-chiba', 'jp-sakura', 10, 1894, 7],
  ['jp-sobu', 'jp-tokyo', 'jp-chiba', 23, 1894, 12],
  ['jp-sobu', 'jp-sakura', 'jp-choshi', 40, 1897, 6],
  ['jp-narita', 'jp-sakura', 'jp-narita', 8, 1897, 1],
  ['jp-boso', 'jp-chiba', 'jp-ohara', 36, 1899, 12],
  ['jp-ganetsu', 'jp-koriyama', 'jp-wakamatsu', 40, 1899, 7],
  ['jp-tobu', 'jp-tokyo', 'jp-kuki', 25, 1899, 8],
  ['jp-tobu', 'jp-kuki', 'jp-ashikaga', 26, 1907, 8],
  ['jp-hokuetsu', 'jp-nagaoka', 'jp-niigata', 38, 1898, 6],
  ['jp-hokuetsu', 'jp-naoetsu', 'jp-nagaoka', 45, 1898, 12],
  ['jp-nanao', 'jp-kanazawa', 'jp-nanao', 41, 1898, 4],
  // Around Osaka, Kyoto and Nara.
  ['jp-sangu', 'jp-tsu', 'jp-ise', 24, 1893, 12],
  ['jp-kansai', 'jp-yokkaichi', 'jp-nagoya', 23, 1895, 11],
  ['jp-kansai', 'jp-tsuge', 'jp-nara', 39, 1898, 11],
  ['jp-nara-railway', 'jp-kyoto', 'jp-nara', 26, 1896, 4],
  ['jp-nanwa', 'jp-takada', 'jp-gojo', 14, 1896, 10],
  ['jp-kiwa', 'jp-gojo', 'jp-wakayama', 33, 1900, 11],
  ['jp-nankai', 'jp-sakai', 'jp-wakayama', 34, 1898, 10],
  ['jp-kyoto-railway', 'jp-kyoto', 'jp-sonobe', 21, 1899, 8],
  ['jp-hankaku', 'jp-osaka', 'jp-fukuchiyama', 70, 1899, 7],
  ['jp-hankaku', 'jp-fukuchiyama', 'jp-maizuru', 23, 1904, 11],
  ['jp-bantan', 'jp-himeji', 'jp-ikuno', 27, 1895, 1],
  // The west and the islands.
  ['jp-sanyo', 'jp-onomichi', 'jp-hiroshima', 51, 1894, 6],
  ['jp-sanyo', 'jp-hiroshima', 'jp-tokuyama', 72, 1897, 9],
  ['jp-sanyo', 'jp-tokuyama', 'jp-shimonoseki', 67, 1901, 5],
  ['jp-chugoku', 'jp-okayama', 'jp-tsuyama', 35, 1898, 12],
  ['jp-sanuki', 'jp-marugame', 'jp-takamatsu', 18, 1897, 2],
  ['jp-tokushima-railway', 'jp-tokushima', 'jp-waki', 24, 1900, 8],
  ['jp-kyushu', 'jp-kokura', 'jp-yukuhashi', 15, 1895, 4],
  ['jp-kyushu', 'jp-kumamoto', 'jp-yatsushiro', 22, 1896, 11],
  ['jp-kyushu', 'jp-saga', 'jp-sasebo', 43, 1898, 1],
  ['jp-kyushu', 'jp-sasebo', 'jp-nagasaki', 45, 1898, 11],
  ['jp-kyushu', 'jp-saga', 'jp-karatsu', 26, 1903, 12],
  ['jp-hoshu', 'jp-yukuhashi', 'jp-tagawa', 16, 1895, 8],
  ['jp-hoshu', 'jp-yukuhashi', 'jp-nakatsu', 16, 1897, 9],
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
  {
    id: 'jp-sangu', name: 'Sangu Railway', short: 'Sangu', at: [1893, 1], stock: 1.1 * M, control: 'Innkeepers of Ise and shareholders of the Kansai', insiders: 0.25,
    blurb: 'Tsu to Ise, for the pilgrims. A man who has not been to the Great Shrine once is not thought to have lived, and he is thought to have lived better if he went third class.',
    news: 'The Sangu Railway begins work on its line to Ise. A pilgrim from Tokyo used to need twelve days and a good pair of legs. The shrine has not been asked what it thinks.',
  },
  {
    id: 'jp-sobu', name: 'Sobu Railway', short: 'Sobu', at: [1893, 2], stock: 2.4 * M, control: 'Landowners of Shimosa and the soy brewers of Choshi', insiders: 0.2,
    blurb: 'Tokyo to Choshi across the flat country behind the bay. The army has barracks at every other station, and the soy brewers send their barrels by the Tone and will have to be persuaded.',
    news: 'The Sobu Railway begins work east from the Sumida. For five years the canal boatmen of the Tone had the governor\'s ear, and the army has now had it instead.',
  },
  {
    id: 'jp-bantan', name: 'Bantan Railway', short: 'Bantan', at: [1893, 6], stock: 1 * M, control: 'Naito Rihachi and landowners of Harima', insiders: 0.3,
    blurb: 'Himeji to the silver mine at Ikuno, up a valley that the French laid a macadam road through twenty years ago. It means to reach the Japan Sea, and has the money to reach Ikuno.',
    news: 'A company of Harima landowners will build from Himeji to the Emperor\'s silver mine at Ikuno.',
  },
  {
    id: 'jp-hoshu', name: 'Hoshu Railway', short: 'Hoshu', at: [1893, 9], stock: 2 * M, control: 'Matsumoto Jutaro and coalowners of Tagawa', insiders: 0.3, baron: 'matsumoto',
    blurb: 'From the Tagawa pits down to Yukuhashi, and along the coast toward Usa. Coal one way and pilgrims the other.',
    news: 'The coal of Tagawa is to have a railroad of its own. The Hoshu will carry it to the Kyushu\'s line at Yukuhashi, and would sooner carry it to a harbor.',
  },
  {
    id: 'jp-nara-railway', name: 'Nara Railway', short: 'Nara', at: [1893, 10], stock: 1.9 * M, control: 'Merchants of Kyoto and tea growers of Uji', insiders: 0.25,
    blurb: 'Kyoto to Nara, past the tea at Uji. It joins two old capitals, and most of what it carries is schoolboys going to look at them.',
    news: 'The Nara Railway has its charter from Kyoto. The tea growers of Uji want to be told about the smoke.',
  },
  {
    id: 'jp-nanwa', name: 'Nanwa Railway', short: 'Nanwa', at: [1893, 12], stock: 0.5 * M, control: 'Timber merchants of Yoshino', insiders: 0.35,
    blurb: 'Takada to Gojo, fourteen miles, to meet the cedar rafts on the Yoshino River.',
    news: 'The timber merchants of Yoshino have a charter for fourteen miles of railroad, from the river to the Osaka Railway at Takada.',
  },
  {
    id: 'jp-boso', name: 'Boso Railway', short: 'Boso', at: [1894, 1], stock: 0.9 * M, control: 'Fish merchants of the Pacific coast of Chiba', insiders: 0.3,
    blurb: 'Chiba over the hill to the long beach and down it to Ohara. Sardines, lobsters, and in August the families of professors.',
    news: 'The fish merchants of Boso will build from Chiba to the Pacific side.',
  },
  {
    id: 'jp-narita', name: 'Narita Railway', short: 'Narita', at: [1894, 8], stock: 0.75 * M, control: 'The abbot of Shinshoji and the innkeepers of Narita', insiders: 0.4,
    blurb: 'A railroad with a temple for its first shareholder. It meets the Sobu at Sakura, and the god of fire at Narita.',
    news: 'The temple at Narita has gone into railroads. The abbot has put his name down first, and the innkeepers have put theirs after it.',
  },
  {
    id: 'jp-nankai', name: 'Nankai Railway', short: 'Nankai', at: [1895, 10], stock: 3 * M, control: 'Matsumoto Jutaro and the directors of the Hankai', insiders: 0.35, baron: 'matsumoto',
    blurb: 'Sakai to Wakayama down the bay. The Hankai\'s owners are behind it, and mean to pull up their light track and lay the common gauge the whole way.',
    news: 'The men of the Hankai have founded a larger company to go on to Wakayama. It is called the Nankai, and its prospectus says that nobody has yet lost money on a railroad to Sakai.',
  },
  {
    id: 'jp-hankaku', name: 'Hankaku Railway', short: 'Hankaku', at: [1895, 11], stock: 4 * M, control: 'Doi Michio and the horse tramway men of Itami', insiders: 0.2,
    blurb: 'Osaka to the new naval port at Maizuru, through the gorge of the Muko. The government will not let it build the last piece, because the navy is at the end of it.',
    news: 'A company at Osaka means to reach the Japan Sea. The Hankaku has bought a horse tramway to begin with, and has a hundred miles of mountains to follow it.',
  },
  {
    id: 'jp-hokuetsu', name: 'Hokuetsu Railway', short: 'Hokuetsu', at: [1895, 12], stock: 3.7 * M, control: 'Shibusawa Eiichi, with the oil men and landlords of Echigo', insiders: 0.2, baron: 'shibusawa',
    blurb: 'Naoetsu to Niigata by the oil wells and the snow. Three thousand men dig it out each January. Niigata wants the station in the town, the company has put it across the river, and somebody has bought dynamite.',
    news: 'The Diet lets a private company build one of the lines the law keeps for the state. The Hokuetsu will go from Naoetsu to Niigata, and Mr. Shibusawa has put his name at the head of it.',
  },
  {
    id: 'jp-kyoto-railway', name: 'Kyoto Railway', short: 'Kyoto', at: [1895, 12], stock: 3.4 * M, control: 'Tanaka Gentaro and the bankers of Kyoto', insiders: 0.25,
    blurb: 'Up the Hozu gorge by eight tunnels and fifty bridges. It is bound for the naval port of Maizuru, and everyone in it has begun to talk about the view.',
    news: 'Kyoto will have its own railroad to the Japan Sea. Osaka has one too, and only one of them can be right.',
  },
  {
    id: 'jp-kiwa', name: 'Kiwa Railway', short: 'Kiwa', at: [1896, 4], stock: 1.5 * M, control: 'Landowners of the Kii River and Osaka shareholders', insiders: 0.25,
    blurb: 'Gojo to Wakayama down the Kii, past the foot of Mount Koya, where the pilgrims get down and begin to climb.',
    news: 'The Kiwa Railway will follow the Kii River to the sea. Every monk on Mount Koya has been written to about shares.',
  },
  {
    id: 'jp-nanao', name: 'Nanao Railway', short: 'Nanao', at: [1896, 5], stock: 0.8 * M, control: 'Shipowners of Noto and the Maeda family\'s men', insiders: 0.3,
    blurb: 'From the state\'s line outside Kanazawa up the sands of Noto to the harbor at Nanao. It is flat, and it is windy, and it may turn out to be nothing else.',
    news: 'The shipowners of Noto have a charter for a railroad to their harbor at Nanao, which they say will be the Yokohama of the Japan Sea.',
  },
  {
    id: 'jp-chugoku', name: 'Chugoku Railway', short: 'Chugoku', at: [1896, 5], stock: 2 * M, control: 'Osaka brokers and the sake brewers of Mimasaka', insiders: 0.25,
    blurb: 'Okayama to Tsuyama, up the Asahi. It holds a paper that says it may go on over the mountains to Yonago, and its engineer has asked not to be shown it.',
    news: 'The Chugoku Railway has a charter from Okayama to the Japan Sea, by way of Tsuyama. It has the money for Tsuyama.',
  },
  {
    id: 'jp-hokkaido-state', name: 'Hokkaido Government Railway', short: 'Hokkaido State', at: [1896, 5], stock: 2 * M, control: 'Tanabe Sakuro, for the Hokkaido Office', insiders: 1, crown: 'Japan',
    blurb: 'The state\'s own line into the middle of the island, laid out by the man who brought the water of Lake Biwa to Kyoto. It goes where nobody lives yet, which is the idea.',
    news: 'A law for Hokkaido lays down a thousand miles of railroad for the island. The Hokkaido Office will build it, and has hired Professor Tanabe to walk the bears off the route.',
  },
  {
    id: 'jp-ganetsu', name: 'Ganetsu Railway', short: 'Ganetsu', at: [1896, 6], stock: 2.4 * M, control: 'Shibusawa Eiichi and the old samurai of Aizu', insiders: 0.2,
    blurb: 'Koriyama to Wakamatsu round the north of the lake, past what is left of Mount Bandai. Aizu backed the wrong side in 1868, and has waited thirty years for anybody to lend it money.',
    news: 'Aizu will have its railroad. The Ganetsu is to go from Koriyama to Wakamatsu and one day to Niigata, and Mr. Shibusawa, who also served the wrong side once, has taken shares.',
  },
  {
    id: 'jp-tokushima-railway', name: 'Tokushima Railway', short: 'Tokushima', at: [1897, 1], stock: 0.8 * M, control: 'Indigo merchants of Awa', insiders: 0.3,
    blurb: 'Up the Yoshino valley with the indigo in the fields on both sides. The Germans have just learned to make indigo out of coal tar, and the shareholders have not been told.',
    news: 'The indigo merchants of Tokushima will build a railroad up their river.',
  },
  {
    id: 'jp-tobu', name: 'Tobu Railway', short: 'Tobu', at: [1897, 11], stock: 1.6 * M, control: 'Suenobu Michinari and cotton weavers of Ashikaga', insiders: 0.2,
    blurb: 'North from Senju through the dullest rice in Japan to the Tone, which it has not the money to cross. On the other side are the weaving towns.',
    news: 'The Tobu Railway is founded, to run from Tokyo straight up the plain to Ashikaga. The Nippon already goes there by way of Oyama, and does not see the need.',
  },
  {
    id: 'jp-hokkaido-railway', name: 'Hokkaido Railway', short: 'Hokkaido', at: [1899, 10], stock: 6.5 * M, control: 'Kitagaki Kunimichi, once governor of Kyoto and of Hokkaido', insiders: 0.2,
    blurb: 'Hakodate to Otaru round the back of Mount Yotei. The army wants it, the snow does not, and a man will no longer have to take a steamer from one end of Hokkaido to the other.',
    news: 'The Hokkaido Railway will join Hakodate to Otaru. The Diet has promised it a little more than a million yen toward the work, and Baron Kitagaki has promised the Diet that this will be enough.',
  },
];

export const JAPANESE_MERGERS: readonly DatedMerger[] = [
  { buyer: 'jp-nippon', target: 'jp-mito-railway', at: [1892, 3] },
  { buyer: 'jp-nippon', target: 'jp-ryomo', at: [1897, 1] },
  { buyer: 'jp-kyushu', target: 'jp-chikuho', at: [1897, 10] },
  { buyer: 'jp-nankai', target: 'jp-hankai', at: [1898, 10] },
  { buyer: 'jp-kansai', target: 'jp-osaka-railway', at: [1900, 6] },
  { buyer: 'jp-kyushu', target: 'jp-hoshu', at: [1901, 9] },
  { buyer: 'jp-sanyo', target: 'jp-bantan', at: [1903, 6] },
  { buyer: 'jp-kansai', target: 'jp-kiwa', at: [1904, 8] },
  { buyer: 'jp-kansai', target: 'jp-nanwa', at: [1904, 12] },
  { buyer: 'jp-sanyo', target: 'jp-sanuki', at: [1904, 12] },
  { buyer: 'jp-kansai', target: 'jp-nara-railway', at: [1905, 2] },
];

export const JAPANESE_CALENDAR: DatedCalendar = {
  openings: [...JAPANESE_OPENINGS, ...LATER_OPENINGS, ...CRISIS_OPENINGS, ...WAR_OPENINGS], foundings: [...JAPANESE_FOUNDINGS, ...LATER_FOUNDINGS, ...CRISIS_FOUNDINGS, ...WAR_FOUNDINGS], mergers: [...JAPANESE_MERGERS, ...LATER_MERGERS, ...CRISIS_MERGERS, ...WAR_MERGERS],
  // A mile of narrow road with its stations and engines, in yen. The companies sold shares and hardly any bonds.
  mileCost: 34_000, dear: { ...DEAR_LINES, ...CRISIS_DEAR, ...WAR_DEAR }, paidDown: 0.2, asBonds: 0.35, bondRate: 0.07,
};
