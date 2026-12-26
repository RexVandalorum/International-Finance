import type { RoadHistory } from './history';

// The Japanese companies of 1881 to 1931, for the Company History at the head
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
      [1914, 'Tokyo Station opens in front of the palace.'],
      [1919, 'The plan to relay the trunk lines on the wide gauge is given up for good. The first line in Japan at four feet eight and a half that belongs to the state opens in 1964, and goes at a hundred and thirty miles an hour.'],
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
      [1907, 'Runs electric cars from Namba to Hamadera, and to Wakayama by 1911.'],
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
  // The electric roads and the local lines.
  'jp-hanshin': {
    founders: 'Sake brewers of Nada and merchants of Kobe, with the engineer Mizaki Shozo, who had seen the interurbans of America.',
    milestones: [
      [1899, 'Founded in June under the law for streetcars. The law says that a streetcar runs in the street. It is agreed that some of it will.'],
      [1905, 'Opens from Osaka to Kobe on the twelfth of April, on the wide gauge, the first electric road of its kind in Japan. It runs every twelve minutes.'],
      [1924, 'Opens the ball ground at Koshien, for fifty thousand people.'],
      [2006, 'Joined to the Hankyu under one holding company, after a hundred years of looking at each other across a mile of fields.'],
    ],
  },
  'jp-keihin': {
    founders: 'Tachikawa Yujiro, who had pulled rickshaws and prospected for coal, with Amamiya Keijiro and Yasuda Zenjiro behind him.',
    milestones: [
      [1899, 'Opens a mile and a quarter of electric line to the temple at Kawasaki in January.'],
      [1905, 'Runs through from Shinagawa to Kanagawa in December, against the state\'s trains, at a lower fare.'],
      [1906, 'Lays out a picnic ground and beach at Haneda, which has another use now.'],
      [1948, 'Founded again after the war as Keikyu, which is still running.'],
    ],
  },
  'jp-yokohama-railway': {
    founders: 'Hara Zenzaburo and the silk merchants of Yokohama and Hachioji.',
    milestones: [
      [1908, 'Opens from Higashi-Kanagawa to Hachioji in September.'],
      [1910, 'Leased to the state.'],
      [1917, 'Bought by the state in October. A stretch of it is laid with three rails and then four, to try the wide gauge.'],
    ],
  },
  'jp-keihan': {
    founders: 'Shibusawa Eiichi, Watanabe Senjiro, Matsumoto Jutaro and others of Tokyo and Osaka.',
    milestones: [
      [1910, 'Opens from Temmabashi in Osaka to Gojo in Kyoto on the fifteenth of April. The first cars break down in front of the guests.'],
      [1912, 'Its chrysanthemum dolls at Hirakata become a yearly event, and go on for most of a century.'],
      [1914, 'Runs the first electric express in Japan, in the middle of the night.'],
      [1930, 'Its second line, on the other bank of the Yodo, is finished. The Hankyu ends up with it.'],
    ],
  },
  'jp-hyogo': {
    founders: 'Merchants of Hyogo and the villages along the beach.',
    milestones: [
      [1910, 'Opens from Hyogo to Suma.'],
      [1917, 'Reaches Akashi in April.'],
      [1927, 'Joined through another company to the line from Akashi to Himeji. It is the Sanyo Electric now.'],
    ],
  },
  'jp-ina-electric': {
    founders: 'Ito Daihachi, member for the Ina valley, which had lost the Central Line.',
    milestones: [
      [1909, 'Opens from Tatsuno, a mile or two at a time.'],
      [1912, 'Reaches Ina-machi.'],
      [1923, 'Reaches Iida in August.'],
      [1943, 'Bought by the state in the war, with three others end to end. The trains still take six hours over it.'],
    ],
  },
  'jp-minoo': {
    founders: 'The directors of the old Hankaku Railway, and Kobayashi Ichizo.',
    milestones: [
      [1907, 'Founded in October. Half the shares find no takers.'],
      [1910, 'Opens from Umeda to Takarazuka and Minoo in March, and sells houses at Ikeda in June.'],
      [1914, 'The girls\' opera gives its first performance at Takarazuka on the first of April. It is still giving them.'],
      [1918, 'Named the Hanshin Kyuko Electric Railway.'],
      [1920, 'Opens its express line from Osaka to Kobe in July, with an advertisement to say that it is new, fast, empty and has a fine view.'],
      [1929, 'Opens the first department store in the world to be run by a railroad in its own terminus.'],
    ],
  },
  'jp-keisei': {
    founders: 'Honda Teijiro and other Tokyo businessmen.',
    milestones: [
      [1909, 'Founded in June.'],
      [1912, 'Opens from Oshiage to the Edo River and to Shibamata, where there had been a line pushed by men.'],
      [1921, 'Reaches Chiba in July.'],
      [1926, 'Reaches Narita in December, seventeen years after it set out.'],
    ],
  },
  'jp-keishin': {
    founders: 'Merchants of Kyoto and Otsu.',
    milestones: [
      [1912, 'Opens from Sanjo in Kyoto over the pass to Otsu in August.'],
      [1925, 'Joined to the Keihan.'],
    ],
  },
  'jp-daiki': {
    founders: 'Iwashita Seishu of the Kitahama Bank and Hirooka Keizo.',
    milestones: [
      [1910, 'Founded in September as the Nara Tramway, and renamed the next month.'],
      [1913, 'The tunnel under Ikoma falls in on a hundred and fifty-two men in January. Nineteen of them die.'],
      [1914, 'Opens from Osaka to Nara on the thirtieth of April. In its first years it is so poor that it borrows the temple\'s money to pay the men.'],
      [1923, 'Opens to Yagi in March, on its way to Ise.'],
      [1944, 'Becomes the Kinki Nippon, the longest private railroad in Japan.'],
    ],
  },
  'jp-aichi': {
    founders: 'Landowners of Chita and merchants of Nagoya, with Fukuzawa Momosuke for its first president.',
    milestones: [
      [1912, 'Opens from Nagoya down the Chita shore.'],
      [1913, 'Reaches Tokoname.'],
      [1923, 'Reaches Okazaki in August, and Toyohashi four years later.'],
      [1935, 'Joined to its rival on the other side of the city as the Nagoya Railroad.'],
    ],
  },
  'jp-geibi': {
    founders: 'Landowners and merchants of Hiroshima and Miyoshi.',
    milestones: [
      [1915, 'Opens from Higashi-Hiroshima to Miyoshi in stages, the last in June.'],
      [1937, 'Bought by the state.'],
    ],
  },
  'jp-tojo': {
    founders: 'Uchida Saburo and Hoshino Senzo of the Shingashi River, with Nezu Kaichiro for president.',
    milestones: [
      [1914, 'Opens from Ikebukuro to a point near Kawagoe on the first of May.'],
      [1916, 'Reaches Kawagoe and goes on to Sakado.'],
      [1920, 'Joined to the Tobu, which had the same president.'],
    ],
  },
  'jp-musashino': {
    founders: 'Hiranuma Senzo and the timber merchants of Hanno.',
    milestones: [
      [1915, 'Opens from Ikebukuro to Hanno in April, with secondhand engines.'],
      [1922, 'Puts up wires as far as Tokorozawa in November.'],
      [1932, 'Tsutsumi Yasujiro has the shares. In 1946 it becomes the Seibu.'],
    ],
  },
  'jp-kobe-himeji': {
    founders: 'Ushio Harumasa, whose power company had current to spare.',
    milestones: [
      [1923, 'Opens from Akashi to Himeji in August.'],
      [1927, 'Bought by a power company, which owns the line from Kobe to Akashi too.'],
      [1933, 'Set free as the Sanyo Electric Railway, and still running.'],
    ],
  },
  'jp-meguro': {
    founders: 'The Garden City Company of Shibusawa Eiichi and his son Hideo, with Goto Keita.',
    milestones: [
      [1922, 'Founded in September.'],
      [1923, 'Opens from Meguro to Maruko in March.'],
      [1923, 'Is opened to Kamata on the first of November. By then half of Tokyo is looking for a house outside it.'],
      [1939, 'Becomes the Tokyo Yokohama Electric, and is the Tokyu now.'],
    ],
  },
  'jp-shin-keihan': {
    founders: 'Ota Mitsuhiro of the Keihan, which owned it.',
    milestones: [
      [1928, 'Runs through to a station at the west side of Kyoto in November, in time for the enthronement.'],
      [1930, 'Taken into the Keihan in September, with its debts.'],
      [1931, 'Goes under the streets of Kyoto to Omiya in March, by the first tunnel for passengers in western Japan.'],
      [1943, 'The Keihan is made to join the Hankyu. When they part in 1949 the Hankyu keeps this line, and has it now.'],
    ],
  },
  'jp-miyagi': {
    founders: 'Yamamoto Toyoji, with the current left over from a zinc works.',
    milestones: [
      [1925, 'Opens from Sendai to Shiogama in June. The station at Sendai is under the ground, two years before the subway in Tokyo.'],
      [1927, 'Reaches the pine islands of Matsushima.'],
      [1928, 'Reaches Ishinomaki in November.'],
      [1944, 'Bought by the state for the war. It is the Senseki line now.'],
    ],
  },
  'jp-kyushu-electric': {
    founders: 'Men of the electric light company at Fukuoka.',
    milestones: [
      [1924, 'Opens from Fukuoka to Kurume in April.'],
      [1939, 'Reaches Omuta.'],
      [1942, 'Joined with four others in one company, the Nishi-Nippon Railroad, which also runs more buses than anybody.'],
    ],
  },
  'jp-keio': {
    founders: 'The Keio Electric Tramway and the gentlemen of Hachioji.',
    milestones: [
      [1925, 'The Gyokunan opens from Fuchu to Hachioji in March, on a different gauge from the Keio at the other end of the platform.'],
      [1926, 'Taken into the Keio in December.'],
      [1928, 'The gauge is changed, and the cars run through from Shinjuku.'],
      [1944, 'Joined to the Tokyu, and set free in 1948.'],
    ],
  },
  'jp-odakyu': {
    founders: 'Toshimitsu Tsurumatsu, a lawyer who had gone into water power.',
    milestones: [
      [1927, 'Opens from Shinjuku to Odawara on the first of April, all fifty-one miles on one day. The gravel has not settled and there are not enough cars.'],
      [1929, 'Opens a branch to the beach at Enoshima, with double track the whole way and very few people on it.'],
      [1941, 'Toshimitsu, whose mines in China have ruined him, gives it up to Goto Keita.'],
      [1948, 'Set free again.'],
    ],
  },
  'jp-toyoko': {
    founders: 'Goto Keita, out of the Musashi Electric, which had a license and no railroad.',
    milestones: [
      [1926, 'Opens from Maruko to Kanagawa in February.'],
      [1927, 'Reaches Shibuya in August.'],
      [1932, 'Runs into the middle of Yokohama.'],
      [1934, 'Opens a store over the station at Shibuya.'],
      [1939, 'Joined to the Meguro Kamata, and in 1942 to most of its neighbors, as the Tokyu.'],
    ],
  },
  'jp-nara-electric': {
    founders: 'Merchants of Fushimi, with help from the Keihan and the Osaka Electric.',
    milestones: [
      [1928, 'Opens all the way from Kyoto to Nara in November, in time for the enthronement. Its bridge over the Uji has one span of five hundred and forty feet, because the army practiced in the river.'],
      [1963, 'Joined to the Kinki Nippon.'],
    ],
  },
  'jp-shonan': {
    founders: 'Nomura Ryutaro, with the Keihin among the holders.',
    milestones: [
      [1930, 'Opens from Yokohama to Uraga in April, with a branch to Zushi.'],
      [1931, 'Meets the Keihin at Hinodecho in December.'],
      [1933, 'The cars run through from Tokyo in April, when the Keihin has changed its gauge to suit.'],
      [1941, 'Taken into the Keihin.'],
    ],
  },
  'jp-hanwa': {
    founders: 'Cotton spinners of Senshu, with a power company.',
    milestones: [
      [1929, 'Opens the first part in July.'],
      [1930, 'Reaches Wakayama in June.'],
      [1933, 'Its best train takes forty-five minutes, and is the fastest in Japan until the end of the 1950s.'],
      [1940, 'Joined to the Nankai, which it was built to beat.'],
      [1944, 'Bought by the state, which has it still.'],
    ],
  },
  'jp-jomo': {
    founders: 'The villages below Mount Akagi.',
    milestones: [
      [1928, 'Opens from Maebashi to Kiryu in November.'],
      [1932, 'The Tobu comes in to one of its stations. The rest of what was planned is never built.'],
      [2005, 'Still running, and carries bicycles for nothing.'],
    ],
  },
  'jp-sanshin': {
    founders: 'The Toyokawa Railway, and the companies that wanted dams on the Tenryu.',
    milestones: [
      [1927, 'Founded in December.'],
      [1929, 'Kawamura Kaneto, an Ainu surveyor from Hokkaido, takes the line through the gorge with a party of his own people. He goes on to run the building of part of it.'],
      [1930, 'Korean laborers strike in the summer, because they have not been paid. The police break it up with several hundred men.'],
      [1937, 'Finished in August, with a hundred and seventy-one tunnels in the middle section alone.'],
      [1943, 'Bought by the state in August, with the Ina and the lines at either end of them. They are the Iida Line today.'],
    ],
  },
  'jp-ise-electric': {
    founders: 'As the Ise Railway, landowners round Tsu. As the Ise Electric, the banker Kumazawa Kazue.',
    milestones: [
      [1911, 'Founded in November.'],
      [1922, 'Reaches Tsu from Yokkaichi, by steam.'],
      [1926, 'Changes its name in September, and puts up wires.'],
      [1930, 'Reaches the Grand Shrines on Christmas Day, eight days after the Sangu Express.'],
      [1936, 'Taken into the Sangu Express in September, and most of the line to the Shrines is torn up in the war.'],
    ],
  },
  'jp-daitetsu': {
    founders: 'Landowners of Kawachi, who called it the Kayo.',
    milestones: [
      [1898, 'Opens up the valley of the Ishikawa, with steam.'],
      [1923, 'Comes up to Abeno at the south side of Osaka in April. It is the first in the country to run on fifteen hundred volts.'],
      [1929, 'Is through to Yoshino by way of Takada, for the cherry blossom.'],
      [1943, 'Joined to the Kansai Express, which is the Kinki Nippon from the next year.'],
    ],
  },
  'jp-sangu-express': {
    founders: 'Kanamori Mataichiro and the Osaka Electric.',
    milestones: [
      [1927, 'Founded in September.'],
      [1930, 'Opens over the Aoyama Pass to the Grand Shrines in December, with a tunnel of two miles.'],
      [1932, 'Its express gets there from Osaka in two hours.'],
      [1941, 'Joined to its parent as the Kansai Express.'],
    ],
  },
};
