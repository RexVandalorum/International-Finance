import type { RoadHistory } from './history';

// The Japanese companies of 1881 to 1907, for the Company History at the head
// of a road's log.

export const JAPANESE_HISTORIES: Record<string, RoadHistory> = {
  'jp-state': {
    founders: 'Okuma Shigenobu and Ito Hirobumi, with a loan raised in London in 1870 and an English engineer, Edmund Morel, who died of the climate before the first train ran.',
    milestones: [
      [1872, 'Opens from Shimbashi to Yokohama in October. The Emperor rides in the third car. Passengers leave their clogs on the platform.'],
      [1874, 'Opens from Kobe to Osaka, and to Kyoto in 1877.'],
      [1880, 'The line to Otsu is finished over Osaka Hill, with a tunnel. It is the first built without foreign engineers.'],
      [1886, 'Gives up the mountain route between Tokyo and Kyoto for the coast.'],
      [1889, 'The Tokaido line is open from Shimbashi to Kobe on the first of July.'],
      [1893, 'Crosses the Usui Pass with a rack.'],
      [1906, 'The Diet votes to buy seventeen private railroads, and the state has nine miles in ten.'],
      [1987, 'Broken up into companies again.'],
    ],
  },
  'jp-horonai': {
    founders: 'The Hokkaido Colonization Office and an American, Colonel Joseph Crawford, to bring out the coal of Horonai.',
    milestones: [
      [1880, 'Opens from Otaru to Sapporo in November, with engines from Pittsburgh named after heroes of the twelfth century.'],
      [1882, 'Reaches the mines at Horonai.'],
      [1889, 'Sold with the mines to the Hokkaido Colliery and Railway for ¥352,318. The company\'s president had been the official in charge of them.'],
      [1892, 'Opens to Muroran, and to the new mines at Yubari.'],
      [1906, 'The railroad is bought by the state. The company puts the money into a steel works at Muroran.'],
    ],
  },
  'jp-nippon': {
    founders: 'Iwakura Tomomi, Hachisuka Mochiaki and some four hundred and sixty peers and samurai, with the Fifteenth National Bank.',
    milestones: [
      [1881, 'Chartered on the eleventh of November to build from Tokyo to Aomori. The state promises eight percent.'],
      [1883, 'The first trains run from Ueno to Kumagaya in July.'],
      [1885, 'A line round the west of Tokyo joins it to the government\'s at Shinagawa. Silk goes to Yokohama without changing cars.'],
      [1887, 'Reaches Sendai in December.'],
      [1891, 'Reaches Aomori on the first of September.'],
      [1898, 'Its enginemen strike, and win. It is the first great railroad strike in Japan.'],
      [1906, 'Bought by the state, the largest of the seventeen.'],
    ],
  },
  'jp-hankai': {
    founders: 'Matsumoto Jutaro, Fujita Denzaburo, Tanaka Ichibei, Toyama Shuzo and other Osaka merchants.',
    milestones: [
      [1885, 'Opens from Namba to the Yamato River in December, on a gauge of two feet nine inches, with rails from the government\'s dead iron mine at Kamaishi.'],
      [1888, 'Reaches Sakai.'],
      [1897, 'Relaid to three feet six.'],
      [1898, 'Joined to the Nankai Railway, which is still running and is the oldest private railroad in Japan.'],
    ],
  },
  'jp-ryomo': {
    founders: 'The silk weavers of Ashikaga and Kiryu, with the economist Taguchi Ukichi for president.',
    milestones: [
      [1888, 'Opens from Oyama to Ashikaga in May and to Kiryu in November.'],
      [1889, 'Reaches Maebashi. Its trains are worked by the Nippon until it has learned to run its own.'],
      [1897, 'Bought by the Nippon.'],
    ],
  },
  'jp-mito-railway': {
    founders: 'Bankers and landowners of Ibaraki and Tochigi.',
    milestones: [
      [1889, 'Opens from Oyama to Mito in January, worked by the Nippon.'],
      [1892, 'Taken over by the Nippon in March.'],
    ],
  },
  'jp-kobu': {
    founders: 'Promoters of a horse tramway along the Tama canal, bought out by Amamiya Keijiro with money from Yasuda Zenjiro.',
    milestones: [
      [1889, 'Opens from Shinjuku to Tachikawa in April and to Hachioji in August. The first trains were timed for the cherry blossom at Koganei.'],
      [1894, 'Pushes into the middle of Tokyo along the castle moat.'],
      [1904, 'Runs electric cars, the first railroad in Japan to do so.'],
      [1906, 'Bought by the state. It is the Chuo Line now.'],
    ],
  },
  'jp-osaka-railway': {
    founders: 'Landowners of Yamato and merchants of Osaka.',
    milestones: [
      [1889, 'Opens from Minatomachi to Kashiwara in May.'],
      [1892, 'Trains run through to Nara, after the hill at Kamenose has moved the tunnel twice.'],
      [1895, 'Opens a line round the east of Osaka to Umeda, the beginning of the Loop Line.'],
      [1900, 'Bought by the Kansai.'],
    ],
  },
  'jp-kansai': {
    founders: 'Innkeepers, tea growers and landowners of Mie and Shiga, with Maejima Hisoka, founder of the post office, as the first president.',
    milestones: [
      [1889, 'Opens from Kusatsu to Mikumo in December.'],
      [1890, 'Reaches Yokkaichi, over the pass at Suzuka.'],
      [1895, 'Reaches Nagoya.'],
      [1898, 'Runs from Nagoya to Osaka and begins a rate war with the state. By 1902 a passenger may travel for less than his lunch costs, and is given the lunch.'],
      [1907, 'Bought by the state, against its will to the last.'],
    ],
  },
  'jp-sanyo': {
    founders: 'Kobe merchants and Mitsubishi, with Nakamigawa Hikojiro for president.',
    milestones: [
      [1888, 'Opens from Hyogo to Akashi in November, and to Himeji the month after.'],
      [1891, 'Nakamigawa, who would not cheapen his line, goes to the Mitsui Bank. The line is at Onomichi and the money has run out.'],
      [1894, 'Reaches Hiroshima in June. In August the army goes to war with China from the end of its platform.'],
      [1899, 'Runs the first dining car in Japan, and in 1900 the first sleeping car.'],
      [1901, 'Reaches Shimonoseki.'],
      [1906, 'Bought by the state.'],
    ],
  },
  'jp-sanuki': {
    founders: 'The shipowners of Tadotsu.',
    milestones: [
      [1889, 'Opens from Marugame to Kotohira in May, nine miles in all.'],
      [1897, 'Reaches Takamatsu.'],
      [1900, 'Puts girls to serve tea in its first-class cars.'],
      [1904, 'Bought by the Sanyo.'],
    ],
  },
  'jp-kyushu': {
    founders: 'Governors and landowners of Fukuoka, Kumamoto, Saga and Nagasaki, with Takahashi Shinkichi for president and Hermann Rumschöttel of the Prussian railways for engineer.',
    milestones: [
      [1889, 'Opens from Hakata to the Chitose River in December, with engines from Munich.'],
      [1891, 'Runs from Moji to Kumamoto in July.'],
      [1897, 'Joins with the Chikuho, and has the coal.'],
      [1898, 'Reaches Nagasaki.'],
      [1899, 'Its shareholders fight over whether it should pay dividends or lay track, and Count Inoue is brought in to judge.'],
      [1907, 'Bought by the state.'],
    ],
  },
  'jp-chikuho': {
    founders: 'The coalowners of the Onga valley, with nearly half the money from Mitsubishi.',
    milestones: [
      [1891, 'Opens from Wakamatsu to Nogata in August.'],
      [1893, 'Reaches the pits at Iizuka and beyond.'],
      [1897, 'Joined to the Kyushu. There were seven thousand coal boats on the river when it opened, and there will be none in 1939.'],
    ],
  },
  'jp-sangu': {
    founders: 'The Kansai\'s shareholders and the innkeepers of Ise.',
    milestones: [
      [1893, 'Opens from Tsu to Miyagawa in December, a ferry short of the shrine.'],
      [1897, 'Crosses the river to Yamada, at the gate.'],
      [1907, 'Bought by the state in October, as a national line. Three quarters of its business came for the New Year.'],
    ],
  },
  'jp-sobu': {
    founders: 'Landowners of Shimosa, after two companies with charters for the same country were told to become one.',
    milestones: [
      [1894, 'Opens from Ichikawa to Sakura in July, and over the Edo River to Honjo in December.'],
      [1897, 'Reaches Choshi in June.'],
      [1904, 'Crosses into Ryogoku on the first elevated railroad in Tokyo.'],
      [1907, 'Bought by the state in September.'],
    ],
  },
  'jp-boso': {
    founders: 'Fish and rice merchants of the Pacific side of Chiba.',
    milestones: [
      [1896, 'Opens from Chiba over the hills to Oami, with a switchback.'],
      [1899, 'Reaches Ohara in December.'],
      [1907, 'Bought by the state in September.'],
    ],
  },
  'jp-narita': {
    founders: 'Miike Shoho, abbot of the Shinshoji temple, and landowners of Narita.',
    milestones: [
      [1897, 'Opens from Sakura to Narita in January.'],
      [1901, 'A second line reaches Abiko and the Nippon.'],
      [1902, 'Runs a tea car with carpets from Ueno, against the Sobu, which has none.'],
      [1906, 'Struck off the list of roads to be bought.'],
      [1920, 'Bought by the state after all.'],
    ],
  },
  'jp-hoshu': {
    founders: 'Coalowners and merchants of Buzen, with Matsumoto Jutaro for president.',
    milestones: [
      [1895, 'Opens from Yukuhashi to Ita in August, down from the pits.'],
      [1897, 'Reaches Usa, for the shrine of Hachiman.'],
      [1901, 'Joined to the Kyushu in September.'],
    ],
  },
  'jp-bantan': {
    founders: 'Naito Rihachi and landowners of Harima, along the old road from the Ikuno silver mine.',
    milestones: [
      [1894, 'Opens from Himeji to Teramae in July.'],
      [1895, 'Reaches Ikuno in January, and Himeji harbor in April.'],
      [1901, 'Reaches Niii, and has no money for the last few miles to the Japan Sea country.'],
      [1903, 'Sold to the Sanyo in June.'],
    ],
  },
  'jp-nara-railway': {
    founders: 'Merchants of Kyoto and Nara.',
    milestones: [
      [1895, 'Opens from Kyoto to Fushimi in September.'],
      [1896, 'Reaches Nara in April.'],
      [1905, 'Sold to the Kansai in February.'],
    ],
  },
  'jp-nanwa': {
    founders: 'Timber merchants of Yoshino and Gojo.',
    milestones: [
      [1896, 'Opens from Takada to Gojo in two pieces, by October.'],
      [1902, 'Joined to the Kiwa at Gojo.'],
      [1904, 'Sold to the Kansai in December.'],
    ],
  },
  'jp-kiwa': {
    founders: 'Landowners along the Kii River.',
    milestones: [
      [1898, 'Opens from Gojo to Hashimoto, and from Wakayama to Funato.'],
      [1900, 'The two ends meet in November.'],
      [1904, 'Sold to the Kansai in August.'],
    ],
  },
  'jp-hokuetsu': {
    founders: 'Shibusawa Eiichi, Maejima Hisoka and the landowners and oil men of Echigo.',
    milestones: [
      [1897, 'Opens its first piece in May. In November, on the day before the station at Nuttari was to open across the river from Niigata, somebody blew up the bridge and the engine shed.'],
      [1898, 'Runs from Naoetsu to Nuttari.'],
      [1904, 'Reaches Niigata itself in May.'],
      [1907, 'Bought by the state in August for ¥7.8 million.'],
    ],
  },
  'jp-hankaku': {
    founders: 'Oba Takenosuke, Doi Michio and other men of Osaka and Itami, out of a horse tramway.',
    milestones: [
      [1897, 'Relays the Settsu tramway to the common gauge.'],
      [1899, 'Reaches Fukuchiyama in July, through the gorge of the Muko.'],
      [1904, 'Runs trains to Maizuru in November, on a line the state has built for the navy and leased to it.'],
      [1907, 'Bought by the state in August. Its directors had already founded an electric railroad, which is the Hankyu now.'],
    ],
  },
  'jp-kyoto-railway': {
    founders: 'Tanaka Gentaro, banker, who was drawn by his own railroad in the end, and died on it.',
    milestones: [
      [1897, 'Opens to Saga in February.'],
      [1899, 'Reaches Sonobe in August, by eight tunnels up the Hozu gorge.'],
      [1907, 'Bought by the state in August, thirty miles short of anywhere the state wanted it to go.'],
    ],
  },
  'jp-nankai': {
    founders: 'Matsumoto Jutaro and the directors of the Hankai.',
    milestones: [
      [1897, 'Opens from Sakai to Ozaki.'],
      [1898, 'Takes over the Hankai in October, and has one gauge from Namba to Wakayama.'],
      [1903, 'Crosses the Kii River into Wakayama.'],
      [1906, 'Struck off the list of roads to be bought.'],
      [1907, 'Runs electric cars from Namba to Hamadera.'],
      [1944, 'Put together with others in the war, and taken apart again in 1947. It is running still.'],
    ],
  },
  'jp-ganetsu': {
    founders: 'Shibusawa Eiichi and the old retainers of Aizu.',
    milestones: [
      [1898, 'Opens from Koriyama to Nakayama, at a grade that wants two engines.'],
      [1899, 'Reaches Wakamatsu in July.'],
      [1904, 'Reaches Kitakata, and stops.'],
      [1906, 'Bought by the state in November, for less than any other road of its length.'],
    ],
  },
  'jp-nanao': {
    founders: 'Shipowners of Noto and landowners of Kaga.',
    milestones: [
      [1898, 'Opens from Tsubata to Nanao in April.'],
      [1907, 'Bought by the state in September.'],
    ],
  },
  'jp-chugoku': {
    founders: 'Osaka brokers and landowners of Mimasaka.',
    milestones: [
      [1898, 'Opens from Okayama to Tsuyama in December.'],
      [1904, 'Builds to Tatai, for the pilgrims to the fox shrine at Inari.'],
      [1906, 'Struck off the list of roads to be bought.'],
      [1944, 'Taken by the state in the war.'],
    ],
  },
  'jp-tobu': {
    founders: 'Suenobu Michinari, Hara Rokuro and other Tokyo capitalists.',
    milestones: [
      [1899, 'Opens from Kita-Senju to Kuki in August.'],
      [1902, 'Reaches Kazo, with the Tone still in front of it.'],
      [1905, 'Nezu Kaichiro becomes president, cuts everything that does not turn, and borrows for the bridge.'],
      [1906, 'Struck off the list of roads to be bought.'],
      [1907, 'Crosses the Tone and reaches Ashikaga in August. It is running still, all the way to Nikko.'],
    ],
  },
  'jp-tokushima-railway': {
    founders: 'Indigo merchants of Awa.',
    milestones: [
      [1899, 'Opens from Tokushima to Kamojima in February.'],
      [1900, 'Reaches Funato in August.'],
      [1907, 'Bought by the state in September, the smallest of the seventeen but one.'],
    ],
  },
  'jp-hokkaido-state': {
    founders: 'The Hokkaido Office, with Tanabe Sakuro for engineer.',
    milestones: [
      [1898, 'Opens from Sorachi to Asahikawa in July, for the new division of the army.'],
      [1903, 'Reaches Nayoro, going north.'],
      [1905, 'Handed to the Railway Bureau in April.'],
      [1907, 'Trains run from Asahikawa over the Karikachi Pass to Kushiro in September.'],
    ],
  },
  'jp-hokkaido-railway': {
    founders: 'Kitagaki Kunimichi, Tsuboi Jiro and merchants of Hakodate, as the Kanson Railway.',
    milestones: [
      [1902, 'Opens from Hakodate to Hongo in December.'],
      [1904, 'Trains run through to Otaru in October, over the pass behind Mount Yotei.'],
      [1907, 'Bought by the state in July.'],
    ],
  },
};
