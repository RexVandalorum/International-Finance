import type { DatedMerger, Founding, Opening } from '../datedHistory';

// The railroad calendar of Japan, September 1923 to September 1931, joined to
// the earlier ones in japaneseCalendar.ts. The earthquake empties the middle
// of Tokyo into the suburbs, and the companies run electric roads out to meet
// it. Round Osaka they build a second road beside every first one, to Kyoto,
// to Wakayama, to Nara and to Ise, with money borrowed in the easy months
// after the bank panic of 1927, and open most of them in the worst year of
// the century. The state fills in the edges of its map. Dates are the months
// in which the last piece opened, after the companies' own histories. The
// capital is round, and is what was called up in the first years and not the
// larger sum on the certificate.

const M = 1_000_000;

export const CRISIS_OPENINGS: readonly Opening[] = [
  // The state's, round the edges.
  ['jp-state', 'jp-nobeoka', 'jp-oita', 78, 1923, 12],
  ['jp-state', 'jp-akita', 'jp-sakata', 65, 1924, 4],
  ['jp-state', 'jp-sakata', 'jp-niigata', 104, 1924, 7],
  ['jp-state', 'jp-niihama', 'jp-matsuyama', 52, 1927, 4],
  ['jp-state', 'jp-yatsushiro', 'jp-sendai-satsuma', 72, 1927, 10],
  ['jp-state', 'jp-kumamoto', 'jp-oita', 92, 1928, 12],
  ['jp-state', 'jp-tateyama', 'jp-ohara', 45, 1929, 4],
  ['jp-state', 'jp-takasaki', 'jp-nagaoka', 101, 1931, 9],
  ['jp-hokkaido-state', 'jp-kushiro', 'jp-abashiri', 105, 1931, 9],
  // Out of Tokyo.
  ['jp-keio', 'jp-tokyo', 'jp-hachioji', 23, 1925, 3],
  ['jp-toyoko', 'jp-tamagawa', 'jp-yokohama', 10, 1926, 2],
  ['jp-toyoko', 'jp-tokyo', 'jp-tamagawa', 6, 1927, 8],
  ['jp-keisei', 'jp-chiba', 'jp-narita', 21, 1926, 12],
  ['jp-odakyu', 'jp-tokyo', 'jp-odawara', 51, 1927, 4],
  ['jp-jomo', 'jp-maebashi', 'jp-kiryu', 16, 1928, 11],
  ['jp-tobu', 'jp-kuki', 'jp-nikko', 57, 1929, 10],
  ['jp-shonan', 'jp-yokohama', 'jp-yokosuka', 19, 1930, 4],
  // Round Nagoya, and to Ise.
  ['jp-ise-electric', 'jp-yokkaichi', 'jp-tsu', 20, 1926, 12],
  ['jp-ise-electric', 'jp-tsu', 'jp-ise', 25, 1930, 12],
  ['jp-aichi', 'jp-okazaki', 'jp-toyohashi', 20, 1927, 6],
  // Round Osaka.
  ['jp-shin-keihan', 'jp-osaka', 'jp-kyoto', 25, 1928, 11],
  ['jp-nara-electric', 'jp-kyoto', 'jp-nara', 22, 1928, 11],
  ['jp-daitetsu', 'jp-osaka', 'jp-takada', 21, 1929, 3],
  ['jp-hanwa', 'jp-osaka', 'jp-wakayama', 38, 1930, 6],
  ['jp-sangu-express', 'jp-takada', 'jp-ise', 65, 1930, 12],
  // And at the two ends of the country.
  ['jp-kyushu-electric', 'jp-fukuoka', 'jp-kurume', 24, 1924, 4],
  ['jp-miyagi', 'jp-sendai', 'jp-shiogama', 10, 1926, 2],
  ['jp-miyagi', 'jp-shiogama', 'jp-ishinomaki', 21, 1928, 11],
];

/** What a mile of these cost against an ordinary mile. The Shin-Keihan and the Hanwa were laid for trains of the size and speed of the state's best, and better. */
export const CRISIS_DEAR: Readonly<Record<string, number>> = {
  'jp-state|jp-takasaki|jp-nagaoka': 3,
  'jp-keio|jp-tokyo|jp-hachioji': 1.8, 'jp-toyoko|jp-tamagawa|jp-yokohama': 2.4, 'jp-toyoko|jp-tokyo|jp-tamagawa': 3, 'jp-keisei|jp-chiba|jp-narita': 1.8,
  'jp-odakyu|jp-tokyo|jp-odawara': 2.4, 'jp-tobu|jp-kuki|jp-nikko': 1.8, 'jp-shonan|jp-yokohama|jp-yokosuka': 3,
  'jp-ise-electric|jp-yokkaichi|jp-tsu': 1.4, 'jp-ise-electric|jp-tsu|jp-ise': 2, 'jp-aichi|jp-okazaki|jp-toyohashi': 1.8,
  'jp-shin-keihan|jp-osaka|jp-kyoto': 4, 'jp-nara-electric|jp-kyoto|jp-nara': 2, 'jp-daitetsu|jp-osaka|jp-takada': 1.8, 'jp-hanwa|jp-osaka|jp-wakayama': 2.8,
  'jp-sangu-express|jp-takada|jp-ise': 2.6, 'jp-kyushu-electric|jp-fukuoka|jp-kurume': 1.6, 'jp-miyagi|jp-sendai|jp-shiogama': 1.6,
};

export const CRISIS_FOUNDINGS: readonly Founding[] = [
  {
    id: 'jp-shin-keihan', name: 'Shin-Keihan Electric Railway', short: 'Shin-Keihan', at: [1922, 12], stock: 8 * M, control: 'Ota Mitsuhiro of the Keihan', insiders: 0.5, gauge: 'broad',
    blurb: 'Osaka to Kyoto by the right bank, for the Keihan, which has the left. The state has a line there and Mr. Kobayashi was thinking of one. The rails are the weight of the Pennsylvania\'s, and the cars are to go faster than anything in the country.',
    news: 'The Keihan has founded a second company to build a second line from Osaka to Kyoto, across the river from its first. It is so that nobody else shall.',
  },
  {
    id: 'jp-miyagi', name: 'Miyagi Electric Railway', short: 'Miyagi', at: [1922, 9], stock: 1.5 * M, control: 'Yamamoto Toyoji, whose zinc mine had current left over', insiders: 0.35,
    blurb: 'Sendai to the pine islands at Matsushima and on to Ishinomaki. It means to start from under the ground at Sendai, for no better reason than that it can.',
    news: 'A zinc company with a power house and no more zinc will build an electric road from Sendai to Matsushima.',
  },
  {
    id: 'jp-kyushu-electric', name: 'Kyushu Railway', short: 'Kyushu Electric', at: [1922, 6], stock: 3 * M, control: 'The Tokyo and Osaka men behind Kyushu\'s electric light', insiders: 0.35, gauge: 'broad',
    blurb: 'Fukuoka to Kurume in a dead straight line across the rice, on the wide gauge. It has taken the name of the great railroad that the state bought in 1907, since nobody was using it.',
    news: 'The electric light company at Fukuoka has a railroad called the Kyushu. The last company of that name had four hundred miles. This one has a plan to go to Kurume.',
  },
  {
    id: 'jp-keio', name: 'Gyokunan Electric Railway', short: 'Gyokunan', at: [1922, 7], stock: 2 * M, control: 'Inoue Tokutaro of the Keio Electric Tramway', insiders: 0.4,
    blurb: 'It carries on from where the Keio\'s streetcars stop, along the old Koshu highway to Hachioji. It is on another gauge, in hopes of a subsidy that is not given to streetcars. It has not been given to this either.',
    news: 'The gentlemen of Hachioji and the Keio streetcar company will build a line from Fuchu to Hachioji. Everybody will have to change cars at Fuchu, for reasons that have to do with the Railway Ministry.',
  },
  {
    id: 'jp-odakyu', name: 'Odawara Express Railway', short: 'Odakyu', at: [1923, 5], stock: 8 * M, control: 'Toshimitsu Tsurumatsu of the Kinugawa Water Power', insiders: 0.35,
    blurb: 'Shinjuku to Odawara, fifty-one miles, all double track, and all to be opened on one day. Its president wanted to dig a subway and was told to stay above the ground. He owns a great deal of electricity.',
    news: 'Mr. Toshimitsu, who sells the current from the Kinu River, has founded a railroad from Shinjuku to Odawara. He says that he will build the whole of it in a year and a half, in one piece. Nobody has done such a thing before, and he is asked why.',
  },
  {
    id: 'jp-toyoko', name: 'Tokyo Yokohama Electric Railway', short: 'Toyoko', at: [1924, 10], stock: 5 * M, control: 'Goto Keita', insiders: 0.45, baron: 'goto',
    blurb: 'Shibuya to Yokohama, a third road between two cities that had two. It was the Musashi Electric for fourteen years, and had a license and an office. Mr. Goto bought the shares with the commission on some garden lots.',
    news: 'The Musashi Electric, which has been about to build a railroad to Yokohama since 1910, has a new name and a new president. Mr. Goto was manager of it once and was thought too eager. He has bought it.',
  },
  {
    id: 'jp-nara-electric', name: 'Nara Electric Railway', short: 'Nara Electric', at: [1925, 5], stock: 2.6 * M, control: 'Merchants of Fushimi, with the Keihan and the Osaka Electric behind them', insiders: 0.45, gauge: 'broad',
    blurb: 'Kyoto to Nara over the Uji on one steel span five hundred and forty feet long. The engineers of the Sixteenth Division would not have piers in the river, where they practice.',
    news: 'An electric road is to go from the one old capital to the other. The state has a line there. It is single, and goes when it likes.',
  },
  {
    id: 'jp-shonan', name: 'Shonan Electric Railway', short: 'Shonan', at: [1925, 12], stock: 4 * M, control: 'Nomura Ryutaro, lately of the South Manchuria, and the Keihin', insiders: 0.4, gauge: 'broad',
    blurb: 'Yokohama to the dockyard at Yokosuka and the beaches beyond it, through eleven tunnels and under the eye of the navy, which has asked that the blinds be drawn on one side.',
    news: 'The Shonan Electric will run down the peninsula from Yokohama to Yokosuka and Uraga. The Keihin has a good part of the shares. It has been waiting since before the earthquake for somebody to have money.',
  },
  {
    id: 'jp-hanwa', name: 'Hanwa Electric Railway', short: 'Hanwa', at: [1926, 4], stock: 8 * M, control: 'Cotton spinners of Senshu and the Ujigawa Electric', insiders: 0.35,
    blurb: 'Osaka to Wakayama, straight, a little inland from the Nankai and in every way against it. It means to be the fastest train in Japan. There are orange groves on both sides, and as yet few people.',
    news: 'The Nankai has gone to Wakayama for twenty-three years, and was pleased with how it did it. The cotton spinners inland of it have founded the Hanwa Electric to do it in half the time.',
  },
  {
    id: 'jp-jomo', name: 'Jomo Electric Railway', short: 'Jomo', at: [1926, 5], stock: 0.8 * M, control: 'Silk towns below Mount Akagi', insiders: 0.4,
    blurb: 'Maebashi to Kiryu along the skirts of Mount Akagi, from the people who reel silk to the people who weave it.',
    news: 'The villages under Mount Akagi will have an electric road from Maebashi to Kiryu. They will pay for it in shares, taken house by house.',
  },
  {
    id: 'jp-ise-electric', name: 'Ise Electric Railway', short: 'Ise Electric', at: [1926, 9], stock: 3 * M, control: 'Kumazawa Kazue of the Shigo Bank', insiders: 0.4,
    blurb: 'It ran a few miles of steam north of Tsu for eleven years and paid nothing. Then a banker took it, changed the name and put up wires, and now it is going to the Grand Shrines beside the state\'s line and whoever else is coming.',
    news: 'The little Ise Railway has become the Ise Electric, with the president of the Shigo Bank for its own. He says that it will go to Nagoya, and to the Shrines. The bank is behind him, and he is behind the bank.',
  },
  {
    id: 'jp-daitetsu', name: 'Osaka Railway', short: 'Daitetsu', at: [1923, 4], stock: 3.5 * M, control: 'Landowners of Kawachi', insiders: 0.3,
    blurb: 'As the Kayo Railway it went up and down the Ishikawa valley for twenty-five years with four engines. It has changed its name, come up to Abeno at the edge of Osaka, and put on the first cars in the country to run on fifteen hundred volts. It sees the Osaka Electric across the fields, and does not like it.',
    news: 'The old Kayo Railway has come up to Osaka under the name of the Osaka Railway. The last road called that went to the Kansai in 1900.',
  },
  {
    id: 'jp-sangu-express', name: 'Sangu Express Electric Railway', short: 'Sangu Express', at: [1927, 9], stock: 10 * M, control: 'Kanamori Mataichiro of the Osaka Electric', insiders: 0.5, gauge: 'broad',
    blurb: 'From the end of the Osaka Electric over the Aoyama Pass to the Grand Shrines of Ise. A man will be able to leave Osaka after breakfast, pay his respects to the Sun Goddess and be home for supper. He used to walk for a week.',
    news: 'Five months after the banks shut, the Osaka Electric founds a company to go to Ise, with thirty million yen of capital, a quarter of it paid. There is money about for anything with rails under it. It is what the banks are not lending to anybody else.',
  },
];

export const CRISIS_MERGERS: readonly DatedMerger[] = [
  { buyer: 'jp-keihan', target: 'jp-keishin', at: [1925, 2] },
  { buyer: 'jp-hyogo', target: 'jp-kobe-himeji', at: [1927, 4] },
  { buyer: 'jp-keihan', target: 'jp-shin-keihan', at: [1930, 9] },
];

/** The electric roads of these years, and the older ones that put up wires. */
export const CRISIS_WIRES: Readonly<Record<string, readonly [number, number] | null>> = {
  'jp-shin-keihan': null, 'jp-miyagi': null, 'jp-kyushu-electric': null, 'jp-keio': null, 'jp-odakyu': null, 'jp-toyoko': null, 'jp-nara-electric': null, 'jp-shonan': null,
  'jp-hanwa': null, 'jp-jomo': null, 'jp-ise-electric': null, 'jp-daitetsu': null, 'jp-sangu-express': null, 'jp-tobu': [1924, 10],
};

/** Roads that changed their names. */
export const CRISIS_NAMES: readonly { id: string; at: readonly [number, number]; name: string; short: string; text: string }[] = [
  { id: 'jp-keio', at: [1926, 12], name: 'Keio Electric Tramway', short: 'Keio', text: 'The Gyokunan is taken into the Keio Electric, which founded it. It is to be put on the Keio\'s gauge, and the passengers for Hachioji may then keep their seats at Fuchu.' },
  { id: 'jp-hyogo', at: [1927, 4], name: 'Ujigawa Electric, Railroad Department', short: 'Ujiden', text: 'The Ujigawa Electric, which sells the water of Lake Biwa to Osaka as light, has bought both of the electric roads west of Kobe to have somebody to sell it to. They are to be one road, called the Ujiden. It will go through from Kobe to Himeji next year.' },
];
