import type { Biography } from './biographies';
import type { Episode, RailHistory } from './history';

// The History pages of Japan: the lives of the men who built its railroads.
// Dates before 1873 are given in the Western calendar.

const S = 'japan-1881';

export const JAPANESE_BIOGRAPHIES: Biography[] = [
  {
    id: 'shibusawa', scenario: S,
    born: '16 March 1840, Chiaraijima, now in Fukaya, Saitama', died: '11 November 1931, Tokyo',
    roads: ['Nippon', 'Ryomo', 'Kansai', 'Hokkaido Colliery'],
    paragraphs: [
      'The son of a farmer who made indigo, Shibusawa planned at twenty-three to seize a castle and burn the foreigners out of Yokohama. A cousin talked him out of it. Within a year he was in the service of the shogun\'s family, and in 1867 he went with the shogun\'s brother to the Paris Exposition, where he saw a banker and a colonel talk as equals.',
      'He wrote the national bank law at the Finance Ministry, resigned in 1873, and ran the First National Bank for forty years. He had a hand in some five hundred companies, among them the Nippon Railway, and held control of almost none. He believed that a company should belong to many people and that a merchant should read Confucius.',
      'He gave his last thirty years to schools, hospitals and peace with America. His face has been on the ten thousand yen note since 2024.',
    ],
    accomplishments: ['Founded the First National Bank in 1873', 'Helped to found some five hundred companies, about forty-five of them railroads', 'Gave his name and time to some six hundred schools and charities'],
    scandals: ['He kept more than one household, and his wife remarked that he had been wise to choose Confucius, since the Bible is strict about such things', 'His railroads in Korea were laid under the guns of the Japanese army'],
  },
  {
    id: 'iwasaki', scenario: S,
    born: '9 January 1835, Inokuchi, in Tosa', died: '7 February 1885, Tokyo',
    roads: ['Nippon'],
    paragraphs: [
      'Iwasaki came of a family so poor that it had sold its samurai rank. At twenty he was jailed for writing on the wall of the magistrate\'s office that its judgments were for sale. A merchant in the same cell taught him arithmetic.',
      'He ran the Tosa domain\'s trading house, kept its ships when the domain was abolished, and called the company Mitsubishi in 1873. He carried the army to Taiwan in 1874 and to Kyushu in 1877, and was paid in steamers. By 1880 most of what moved round the coast of Japan by steam moved under his flag.',
      'In 1882 his enemies in the government set up a rival line. The two raced each other along the same coast at fares that did not pay for coal. He died in the middle of it, of cancer of the stomach, and the two companies were joined eight months later.',
    ],
    accomplishments: ['Founded Mitsubishi', 'Drove the American and British lines off the coast of Japan by 1876', 'Bought the Takashima coal mine in 1881'],
    scandals: ['The newspapers called him a sea monster and burned one in straw', 'The miners of Takashima worked under guard in the company\'s barracks, and a magazine told the country about it in 1888'],
  },
  {
    id: 'yanosuke', scenario: S,
    born: '8 February 1851, Inokuchi, in Tosa', died: '25 March 1908, Tokyo',
    roads: ['Sanyo', 'Kyushu', 'Chikuho'],
    paragraphs: [
      'Yataro\'s brother was sixteen years younger. He spent a year at a boys\' school in Ellington, Connecticut, came home when their father died, and married the daughter of Goto Shojiro.',
      'He took over in the worst month of the shipping war, gave up the ships, and put the money into coal, copper, the Nagasaki shipyard and railroad shares. In 1890 he paid the army more than a million yen for its old parade ground in front of the palace. Asked what he would do with it, he said that he might plant bamboo and keep tigers.',
      'He handed Mitsubishi to his brother\'s son Hisaya in 1893, as he had promised, and was governor of the Bank of Japan from 1896 to 1898.',
    ],
    accomplishments: ['Turned a shipping line into a house of mines, yards and land', 'Bought Marunouchi, now the business center of Tokyo', 'Governor of the Bank of Japan while the yen went onto gold'],
    scandals: ['The other bidders for government property said that Mitsubishi seldom had any'],
  },
  {
    id: 'yasuda', scenario: S,
    born: '25 November 1838, Toyama', died: '28 September 1921, Oiso',
    roads: ['Kobu', 'Ryomo'],
    paragraphs: [
      'The son of a foot soldier in the Toyama domain who also farmed, Yasuda ran away to Edo, worked in a money changer\'s, and set up his own shop in Nihonbashi selling dried bonito and changing coin. He bought the new government\'s paper when it stood at less than half, and it came back to par.',
      'He founded the Third National Bank in 1876 and the Yasuda Bank in 1880, and made a trade of putting broken banks on their feet and keeping them. In 1892 he built a railroad to a sulphur mine in the far east of Hokkaido.',
      'A young man who had been refused a gift stabbed him to death at his seaside villa. It came out afterward that he had promised the Imperial University its great hall and asked that nobody be told.',
    ],
    accomplishments: ['Built the largest bank in Japan', 'Rescued some seventy banks', 'Gave the Yasuda Hall to the University of Tokyo'],
    scandals: ['Convicts dug the sulphur at his Hokkaido mine, and many went blind or died before he stopped it'],
  },
  {
    id: 'fujita', scenario: S,
    born: '3 July 1841, Hagi', died: '30 March 1912, Osaka',
    roads: ['Hankai', 'Sanyo'],
    paragraphs: [
      'A sake brewer\'s son from Hagi, in the domain that made the revolution, Fujita went to Osaka and sold the new army its boots. He made a fortune in the Satsuma war of 1877.',
      'In September 1879 the police took him and seven others to Tokyo on a charge of having banknotes forged in Germany. They let him go in December for want of evidence, and in 1882 the notes were found on another man.',
      'His firm dug tunnels and built bridges for the government, and he was among the founders of the Hankai, the Osaka spinning mill and the Sanyo. In 1884 he bought the Kosaka mine in Akita. When its silver ran thin his engineers learned to smelt the black ore round it, and it became one of the great copper mines of Japan.',
    ],
    accomplishments: ['Built tunnels and bridges for the government\'s first railroads', 'Helped to found the Hankai and the Osaka spinning mill', 'Made Kosaka one of the great mines of Japan'],
    scandals: ['Arrested for forged banknotes in 1879, and cleared', 'It was said that the generals from Choshu never asked for a second price'],
  },
  {
    id: 'matsumoto', scenario: S,
    born: '14 November 1844, Maniwa, in Tango', died: '20 June 1913',
    roads: ['Hankai', 'Sanyo', 'Naniwa'],
    paragraphs: [
      'Matsumoto left a farm on the Japan Sea at ten to be a shop boy in Kyoto and then Osaka, and grew rich on foreign cloth. In 1878 he and his friends turned it into the Hundred and Thirtieth National Bank.',
      'He built the Hankai with Fujita, the first railroad in Japan that asked the government for nothing, and it paid from its first year. He founded a brewery, a sugar works, spinning mills and railroads, and became president of the Sanyo in 1892 when its money had run out. Osaka called him the Shibusawa of the west.',
      'His bank had lent to all of it. It shut its doors in June 1904. He gave up his house, his land and his collection to the creditors, and lived the rest of his life in a rented one.',
    ],
    accomplishments: ['Founded the Hankai Railway in 1884', 'Took the Sanyo to Hiroshima in time for the war of 1894', 'Founded or helped to found the Nankai, a brewery and a string of mills'],
    scandals: ['His bank failed in 1904 on loans to his own companies, and Yasuda Zenjiro was called in to clear it up'],
  },
  {
    id: 'amamiya', scenario: S,
    born: '24 October 1846, Ushioku, in Kai', died: '20 January 1911, Atami',
    roads: ['Kobu', 'Hokkaido Colliery', 'Kawagoe'],
    paragraphs: [
      'Amamiya came down from the hills of Kai to Yokohama with silkworm eggs to sell, and won and lost several fortunes there in silk and silver. He set up a steam flour mill in 1879, and it grew into the largest in the country.',
      'In 1888 he ran up the shares of the Kobu, sold, bought them back when they fell, and ended as a director. He went into the Kawagoe, the Hokkaido Colliery and a railroad at Atami whose carriages were pushed by men.',
      'He planted seven million larches on the bare plain of Karuizawa. In his last years he joined eight small steam tramways into one company, from Fukushima to Kumamoto.',
    ],
    accomplishments: ['Founded what became Nippon Flour Mills', 'Built up the Kobu, now the Chuo line through Tokyo', 'Planted the woods of Karuizawa'],
    scandals: ['The papers called him the demon king of speculation', 'His ironworks was late with the water pipes of Tokyo in the 1890s, and he was taken to court over it'],
  },
  {
    id: 'imamura', scenario: S,
    born: '26 March 1849, Idehara, in Shinano', died: '26 September 1902',
    roads: ['Ryomo', 'Kansai', 'Kyushu', 'Sanyo'],
    paragraphs: [
      'Imamura kept a stall and a drinking shop at Yokohama before he went into foreign money. He was one of the first brokers on the Tokyo Exchange and made his name in the lords\' pension bonds.',
      'He traveled in America and Europe for nearly two years in the 1880s with the statesman Mutsu Munemitsu and came home with one idea, which was railroads. He took shares in the Ryomo, the Kyushu, the Kansai, the Sangu and the Sanyo, sat on their boards, and told anyone who would listen that Japan had too many small companies.',
    ],
    accomplishments: ['Founded the Imamura Bank in 1888', 'A founder or backer of five railroads', 'Argued for joining the companies together ten years before anyone did it'],
    scandals: ['His friends on the boards often learned what he thought of a company from its price'],
  },
  {
    id: 'nakamigawa', scenario: S,
    born: '4 October 1854, Nakatsu', died: '7 October 1901, Tokyo',
    roads: ['Sanyo'],
    paragraphs: [
      'The nephew of Fukuzawa Yukichi, Nakamigawa studied at his uncle\'s school and then in London from 1874 to 1877. He went into the Foreign Ministry, came out again in the political crisis of 1881, and was president of his uncle\'s newspaper.',
      'He was president of the Sanyo from 1887. He would have no grade steeper than one in a hundred, so that his trains could race the steamers of the Inland Sea, and his own men called him Mr. Hundredth. He bought land for a second track and brakes that worked on every carriage. After the crash of 1890 the shareholders wanted dividends, and in 1891 he left.',
      'The Mitsui Bank took him at once. He made a temple and a future prime minister pay what they owed it, and bought paper mills, cotton mills and an engine works.',
    ],
    accomplishments: ['Built the Sanyo from Kobe to Onomichi, to the best standard in Japan', 'Saved the Mitsui Bank', 'Put the house of Mitsui into industry'],
    scandals: ['The shareholders of the Sanyo thought they had paid for an English railroad and got a Japanese dividend'],
  },
  {
    id: 'nezu', scenario: S,
    born: '1 August 1860, Yamanashi, in Kai', died: '4 January 1940, Tokyo',
    roads: ['Tobu'],
    paragraphs: [
      'The second son of a rich farmer who also sold oil and lent money, Nezu came to Tokyo in his thirties and lost much of what he had brought in the market after the war with China. He took up with Amamiya and Wakao, two other men of Kai, and learned to buy companies when nobody wanted them.',
      'He became president of the Tobu in 1905. It ran from a suburb to a river it could not afford to cross. He cut everything, borrowed for the bridge, reached the weaving towns in 1907, and went on until it was the longest private railroad in the east of Japan. Beer, flour, insurance and more than a dozen other railroads followed.',
      'He spent the money on old tea things and Chinese bronzes, and once paid so much for a dish that the newspapers followed him about.',
    ],
    accomplishments: ['Made the Tobu', 'Founded the school that is now Musashi University', 'Left the Nezu Museum in Tokyo'],
    scandals: ['Called the scrap merchant of the business world', 'Tried in the railroad bribery cases of 1929 and in the Teijin affair of 1934, and not convicted'],
  },
  {
    id: 'kobayashi', scenario: S,
    born: '3 January 1873, Nirasaki, in Kai', died: '25 January 1957, Ikeda',
    roads: ['Minoo Arima, later Hankyu'],
    paragraphs: [
      'Kobayashi was born to a rich merchant house in Kai on the third day of the first month, and was named for it. His mother died that summer. He wanted to be a novelist, had a serial in a newspaper at seventeen, and went into the Mitsui Bank because his friends had found him a place there. He was fourteen years in it and was not thought much of.',
      'In 1907 he came to Osaka for a job that the crash took away before he had begun it. What was left was an electric road with no subscribers. He took it on his own guarantee, sold houses along it on installments, and gave it a hot spring, an opera of young girls and at last a department store. People said that no one could do that with a railroad, and then every railroad in Japan did it.',
      'He founded the Toho film and theater company in 1932, was minister of commerce in 1940 and quarreled with his own deputy, and wrote plays for Takarazuka most of his life.',
    ],
    accomplishments: ['Built the Hankyu, and the towns along it', 'Founded the Takarazuka opera in 1914', 'Opened the first department store in a railroad terminus in 1929'],
    scandals: ['The prosecutors held him in the Teijin affair of 1934, and the court found that there had been no affair'],
  },
  {
    id: 'momosuke', scenario: S,
    born: '13 August 1868, Yoshimi, in Saitama', died: '15 February 1938, Tokyo',
    roads: ['Aichi Electric'],
    paragraphs: [
      'The clever son of a poor family, Momosuke was seen running at a school sports day by the wife of Fukuzawa Yukichi, who liked the lion painted on his shirt. He was adopted, sent to work on the Pennsylvania Railroad, and married to the daughter. He worked for the Hokkaido Colliery until his lungs gave out, and learned to speculate in the hospital.',
      'He made a great fortune in the boom after the war with Russia and sold out before the crash. Then he turned to water power. He was president of the Nagoya power company, built seven stations on the Kiso River, and put up the dam at Oi in 1924 with bonds sold in New York when the earthquake had shut every bank in Tokyo.',
      'He lived openly with the actress Sadayakko, and she crossed the gorge at Oi in a bucket on a wire to encourage the workmen.',
    ],
    accomplishments: ['Built the first high dam in Japan, at Oi', 'First president of the Aichi Electric Railway'],
    scandals: ['The great Fukuzawa thought speculation shameful, and his son-in-law did it under his name'],
  },
  {
    id: 'koyata', scenario: S,
    born: '3 August 1879, Tokyo', died: '2 December 1945, Tokyo',
    roads: ['Shares in many'],
    paragraphs: [
      'The eldest son of Yanosuke read history at Pembroke College, Cambridge, and came back in 1906 with some socialist opinions. His cousin Hisaya handed Mitsubishi over to him in 1916. He was a man of enormous size.',
      'He cut the house up into companies, shipbuilding, mining, trading, banking and aircraft, sold some of their shares to the public, and ran them all from Marunouchi. He paid for Japan\'s first orchestra and finished his father\'s library.',
      'When the war came he told his managers that they were not to forget their English and American friends. Mitsubishi built the navy\'s fighter all the same. In 1945 the occupation ordered the great houses to dissolve themselves of their own free will. He said that he had done nothing to be ashamed of and would not say otherwise, and died in the hospital while they waited.',
    ],
    accomplishments: ['Made Mitsubishi a group of companies', 'Built the Seikado library, now a museum'],
    scandals: ['Prisoners of war and conscripted Koreans and Chinese were worked in Mitsubishi\'s mines and yards while he was president'],
  },
  {
    id: 'tsutsumi', scenario: S,
    born: '7 March 1889, Yagiso, in Omi', died: '26 April 1964, Tokyo',
    roads: ['Musashino, later Seibu'],
    paragraphs: [
      'Tsutsumi was brought up by his grandparents on a farm by Lake Biwa. He sold the land to go to Waseda, where he edited a magazine for Count Okuma and lost money on a post office, an iron works and a pearl farm.',
      'He began to buy mountain at Karuizawa in 1917 and at Hakone in 1920. He built hotels, roads and a college town, and bought the houses of ruined peers for less than the trees were worth. In the slump he gathered up the Musashino railroad, and joined it to its rival in 1945.',
      'He was in the lower house for most of forty years and its speaker in 1953. For thirty years his buses fought those of Goto Keita over the road to Lake Ashi, with ticket clerks, barriers and lawyers, and novels were written about it.',
    ],
    accomplishments: ['Made Karuizawa and Hakone what they are', 'Founded the Seibu'],
    scandals: ['He carried the night soil of Tokyo out along his line in the war, in tank wagons, and boasted of it', 'He had many children by several women, and brought the lady he lived with to the palace in place of his wife'],
  },
  {
    id: 'goto', scenario: S,
    born: '18 April 1882, Aoki, in Shinano', died: '14 August 1959, Tokyo',
    roads: ['Meguro Kamata, later Tokyu'],
    paragraphs: [
      'The second son of a farmer who prayed a great deal, Goto taught in a village school, came late to the Imperial University, and went into the Railway Agency at twenty-nine. He was acting head of a section for so long that he wrote the word acting on every paper he stamped, until his chief gave in.',
      'He left in 1920 for a private railroad that existed only on paper. Kobayashi recommended him to the garden city of the Shibusawas. The earthquake of 1923 emptied half of Tokyo out along his line, and he used the money to buy his neighbors one after another. The newspapers made a pun on his name, and called him Robber Keita.',
      'By 1944 he had every private line in the southwest of the city in one company. He was minister of transport that year. The occupation barred him from public life until 1951, and he came back and went on.',
    ],
    accomplishments: ['Built the Tokyu and the suburbs along it', 'Gave land to universities so that the students would take the train'],
    scandals: ['Jailed for six months in 1933 and 1934 over a gift to a candidate for mayor, and cleared', 'Tried to buy the Mitsukoshi store and the subway, and got the subway'],
  },
  {
    id: 'sengoku', scenario: S,
    born: '22 July 1857, in Tosa', died: '30 October 1931',
    roads: ['Chikuho', 'Kyushu'],
    paragraphs: [
      'Sengoku learned engineering at the government\'s college in Tokyo, and built railroads in the northeast and at the Railway Bureau. In 1896 the owners of the Chikuho made him its president, and when it joined the Kyushu the next year he went with it and had the whole.',
      'He laid heavy rail and bought engines, and in 1899 shareholders who wanted dividends rose against him. Count Inoue was brought in to judge, and found mostly for Sengoku. He held the chair until the state bought the road in 1907.',
      'He sat in the Diet afterward, was twice minister of railways in the 1920s, and ended as president of the South Manchuria Railway. The newspapers called him the Thunderer.',
    ],
    accomplishments: ['Joined the railroads of Kyushu into one', 'Minister of railways from 1924 to 1926'],
    scandals: ['His manners were a matter of public record'],
  },
];

const chain = (...ids: string[]): [string, string][] => ids.slice(1).map((id, i) => [`jp-${ids[i]!}`, `jp-${id}`]);
const STATE_1880 = [...chain('tokyo', 'yokohama'), ...chain('kobe', 'osaka', 'kyoto', 'otsu')];
const STATE_1889 = [...STATE_1880, ...chain('yokohama', 'odawara', 'numazu', 'shizuoka', 'hamamatsu', 'toyohashi', 'okazaki', 'nagoya', 'gifu', 'ogaki', 'nagahama', 'hikone', 'kusatsu', 'otsu')];
const NIPPON_1884 = chain('tokyo', 'omiya', 'kumagaya', 'takasaki', 'maebashi');
const NIPPON_1891 = [...NIPPON_1884, ...chain('omiya', 'oyama', 'utsunomiya', 'shirakawa', 'koriyama', 'fukushima', 'sendai', 'ichinoseki', 'morioka', 'hachinohe', 'aomori')];
const SANYO_1891 = chain('kobe', 'himeji', 'okayama', 'kurashiki', 'fukuyama', 'onomichi');
const SANYO_1901 = [...SANYO_1891, ...chain('onomichi', 'hiroshima', 'tokuyama', 'shimonoseki')];

export const JAPANESE_RAIL_HISTORIES: RailHistory[] = [
  {
    id: 'jp-tokaido', scenario: S, name: 'The government\'s Tokaido line', began: '1870, by order of the new government',
    people: ['Inoue Masaru', 'Okuma Shigenobu', 'Edmund Morel'],
    paragraphs: [
      'Half the new government wanted warships in 1870. Okuma and Ito wanted a railroad, borrowed a million pounds in London, and took English advice on the rest. Edmund Morel laid out the line from Shimbashi to Yokohama and died a year before it opened.',
      'Inoue Masaru, who had slipped out of Japan at twenty to study in London while it was still a capital crime, ran the railroads for twenty-two years. He meant to join Tokyo to Kyoto by the mountains, as the army wished. In 1886 he went to the prime minister with the cost of the tunnels, and the line went by the sea instead.',
    ],
    milestones: [['1872', 'Shimbashi to Yokohama'], ['1874', 'Osaka to Kobe'], ['1877', 'Kyoto'], ['1880', 'Over the hill to Otsu, with no foreign engineer'], ['1889', 'Tokyo to Kobe in twenty hours and five minutes']],
    eras: [
      { year: 1880, title: 'Two short lines', note: 'One at each end of the road between the capitals, with three hundred miles of walking in between.', links: STATE_1880 },
      { year: 1889, title: 'The Tokaido', note: 'By the coast and Nagoya to Lake Biwa.', links: STATE_1889 },
    ],
  },
  {
    id: 'jp-nippon-history', scenario: S, name: 'Nippon Railway', began: '1881, under a government charter',
    people: ['Iwakura Tomomi', 'Shibusawa Eiichi', 'Hachisuka Mochiaki'],
    paragraphs: [
      'Prince Iwakura had watched the lords sell their pension bonds and spend the money. He wanted them to own something that would last. The government lent the land, did the surveys, built the line and promised eight percent, so the lords had only to sign.',
      'It ran first to the silk towns, because silk paid, and then five hundred miles north through country where nothing did. By 1906 it was the largest company in Japan.',
    ],
    milestones: [['1883', 'Ueno to Kumagaya'], ['1884', 'The silk towns, Takasaki and Maebashi'], ['1885', 'Joined to the government\'s line at Shinagawa'], ['1887', 'Sendai'], ['1891', 'Aomori'], ['1898', 'The coast line to Sendai, and the enginemen\'s strike'], ['1906', 'Bought by the state']],
    eras: [
      { year: 1884, title: 'The silk line', note: 'Across the plain to Takasaki and Maebashi.', links: NIPPON_1884 },
      { year: 1891, title: 'The north', note: 'Through Utsunomiya, Sendai and Morioka to the end of the main island.', links: NIPPON_1891 },
    ],
  },
  {
    id: 'jp-sanyo-history', scenario: S, name: 'Sanyo Railway', began: '1888, under the Private Railroad Regulations',
    people: ['Nakamigawa Hikojiro', 'Matsumoto Jutaro', 'Iwasaki Hisaya'],
    paragraphs: [
      'It ran beside the best waterway in Asia, so it had to be better than a steamer. Nakamigawa gave it easy grades, wide cuttings and vacuum brakes. The crash of 1890 caught it half built with calls its holders could not meet.',
      'It got to Hiroshima in June 1894, weeks before the war with China, and the whole army went to its ships that way. It ran Japan\'s first dining car in 1899 and its first sleeping car in 1900.',
    ],
    milestones: [['1888', 'Hyogo to Himeji'], ['1891', 'Okayama and Onomichi'], ['1894', 'Hiroshima, and the war with China'], ['1901', 'Shimonoseki'], ['1906', 'Bought by the state']],
    eras: [
      { year: 1891, title: 'As far as the money', note: 'Kobe to Onomichi.', links: SANYO_1891 },
      { year: 1901, title: 'To the straits', note: 'Through Hiroshima to the ferry at Shimonoseki.', links: SANYO_1901 },
    ],
  },
];

export const JAPANESE_EPISODES: Episode[] = [
  {
    id: 'jp-lords-bonds', scenario: S, title: 'What the lords were paid', years: '1871 to 1881',
    paragraphs: [
      'In 1871 the new government abolished the domains of some two hundred and sixty lords and took their taxes, their debts and their samurai. A lord kept a tenth of his old income. A samurai kept a shrinking stipend in rice, and it cost the treasury a third of everything it had.',
      'In 1876 it stopped paying and gave each man bonds instead, a hundred and seventy-four million yen of them, to over three hundred thousand households. A great lord could live on the interest. A foot soldier got about two weeks\' wages a year. That winter and the next year there were risings, and the last of them, in Satsuma, took the whole army to put down.',
      'The government let holders use the bonds to found banks, and there were soon a hundred and fifty-three. The lords founded the Fifteenth together, the biggest of them all, and in 1881 it became the largest holder in a new railroad to the north.',
    ],
    milestones: [['1871', 'The domains become prefectures'], ['1876', 'Stipends are turned into bonds'], ['1877', 'The Satsuma rising, and the Fifteenth National Bank'], ['1881', 'The Nippon Railway']],
  },
  {
    id: 'jp-matsukata', scenario: S, title: 'The Matsukata deflation', years: '1881 to 1886',
    paragraphs: [
      'The war of 1877 was paid for with printed notes, and by 1881 a silver yen cost a yen and seventy sen in paper. Matsukata Masayoshi took the Finance Ministry in October of that year, raised the taxes on sake and tobacco, sold the government\'s factories, and burned the notes as they came in.',
      'By 1885 paper was as good as silver, and the Bank of Japan began to print notes that anyone could change for coin. The country had sound money for the first time in its history.',
      'The farmers paid for it. The price of rice fell by half, and the land tax did not fall at all. Hundreds of thousands lost their fields for unpaid taxes. In November 1884 some thousands of ruined silk growers in Chichibu took their hunting guns, burned the moneylenders\' books and marched. The army met them with a new rifle. Several leaders were hanged.',
      'Their land went to the men who had lent on it, and many of their daughters went to the new mills. The mills and the railroads of the next boom were built with the one and the other.',
    ],
    milestones: [['October 1881', 'Matsukata becomes finance minister'], ['October 1882', 'The Bank of Japan opens'], ['November 1884', 'The Chichibu rising'], ['May 1885', 'The first notes payable in silver']],
  },
  {
    id: 'jp-fever-1890', scenario: S, title: 'The company fever and the first crash', years: '1886 to 1890',
    paragraphs: [
      'Sound money was cheap money. In 1886 the shares of the Nippon and the Osaka spinning mill stood far above par, and everyone with a seal founded a railroad or a mill. A holder paid a tenth or a quarter down and could borrow that at the bank on the share itself.',
      'The harvest of 1889 failed. Rice went up, silk stopped selling in New York, and in the first months of 1890 dozens of companies called for their next payment all at once. The banks had nothing left to lend. Shares that had been fought over were given away to anyone who would take on the calls.',
      'The Bank of Japan agreed to discount bills backed by the shares of the better railroads, and that stopped it. The habit lasted for decades. Half the companies of the boom were never heard of again, and the rest were the beginning of industrial Japan.',
    ],
    milestones: [['1886', 'The boom begins'], ['May 1887', 'The Private Railroad Regulations'], ['January 1890', 'Money runs out at Osaka and Tokyo'], ['May 1890', 'The Bank of Japan lends on railroad shares']],
  },
  {
    id: 'jp-army-1894', scenario: S, title: 'Two wars by timetable', years: '1894 to 1905',
    paragraphs: [
      'Major Meckel, a Prussian, taught at the staff college in Tokyo from 1885 and asked his pupils how they would get to the ships. In June 1894 the Sanyo reached Hiroshima. In August the war with China began, and everything the army had went down that one track, by a siding to the harbor that was laid in seventeen days.',
      'Against Russia it was done on a scale nobody in Asia had seen. A special timetable came into force in February 1904 on the government\'s lines and on those of the companies, with every train at one speed so that none need overtake another. On the Tokaido there were fourteen military trains each way a day. The companies were paid half fare and often made to unload their own freight to find the cars.',
      'About a million men went over by rail and ship. More than eighty thousand did not come back. The officers who had run it wrote that they had dealt with thirty-odd companies, each with its own cars, brakes and rules, and that they would not do so again.',
    ],
    milestones: [['June 1894', 'The railroad reaches Hiroshima'], ['August 1894', 'War with China'], ['April 1895', 'Peace at Shimonoseki'], ['February 1904', 'War with Russia, and the special timetable'], ['September 1905', 'Peace at Portsmouth, and the riot at Hibiya']],
  },
  {
    id: 'jp-lunch-war', scenario: S, title: 'The war of the boxed lunches', years: '1902 to 1904',
    paragraphs: [
      'From 1898 there were two ways to go by train from Nagoya to Osaka, by the government\'s line through Maibara or by the Kansai through the hills of Iga. They were within a few miles of the same length and charged about the same.',
      'In August 1902 the Kansai cut its return fare to two yen. The government answered with one yen forty-seven, and the Kansai with one yen fifty and a paper fan. The governor and the members of the Diet made a peace in the autumn. In October 1903 it broke, and the Kansai carried people there and back for one yen twenty and gave them lunch. Its men and the government\'s shouted at travelers through megaphones in the square at Nagoya.',
      'The war with Russia stopped it, since neither had cars to spare. The Railway Bureau remembered it as a reason for having one railroad.',
    ],
    milestones: [['November 1898', 'The Kansai runs through to Osaka'], ['August 1902', 'The first cut'], ['October 1903', 'The lunches'], ['1904', 'A truce for the war'], ['October 1907', 'The state buys the Kansai']],
  },
  {
    id: 'jp-purchase-1906', scenario: S, title: 'The purchase of 1906', years: '1891 to 1907',
    paragraphs: [
      'Inoue Masaru of the Railway Bureau had always said that the state should own the railroads. Shareholders agreed with him whenever shares were low. A bill was laid in 1891 and laughed at, the Lower House asked for one in 1899, and the price was always too high.',
      'After the war with Russia the army wanted it, the Finance Ministry wanted something solid to show to foreign lenders, and the new prime minister, Prince Saionji, had the votes of the Seiyukai. Foreign Minister Kato resigned over it. The Lower House passed the bill with thirty-two roads in it, the Peers struck out fifteen, and the last debate ended in a brawl.',
      'The price was twenty times the profit of three fair years. The Nippon had a hundred and forty-two million yen and the Kyushu a hundred and nineteen. It was paid in five percent bonds, which fell when they were all issued at once, and many of the owners sold them and put the money into electricity, city railroads and mills. The state owned nine miles in ten from then until 1987.',
    ],
    milestones: [['December 1891', 'The first purchase bill fails'], ['February 1899', 'The Lower House asks for another'], ['March 27, 1906', 'The act passes'], ['October 1, 1906', 'The first two roads change hands'], ['October 1, 1907', 'The last two']],
  },
  {
    id: 'jp-electric-roads', scenario: S, title: 'The electric roads', years: '1905 to 1929',
    paragraphs: [
      'Nobody could get leave to build a railroad beside the state\'s own. In 1899 the brewers of Nada asked instead for a streetcar line from Osaka to Kobe. The Home Ministry looked after streets and the Ministry of Communications looked after railroads, and they agreed that it was a streetcar if a part of it was in a street. It opened in April 1905 with three miles of nineteen in the road.',
      'Within ten years there were electric roads out of Osaka, Kyoto, Tokyo, Kobe and Nagoya. Most took the wide gauge, since the law for streetcars let them. The owners of the steam railroads had just been paid off in bonds and were looking for something to buy.',
      'Kobayashi Ichizo had the poorest of them, from Osaka to a village with a hot spring. He made it pay by building what people would ride to. The first houses went on sale at Ikeda in June 1910, the bath at Takarazuka opened in 1911, and the girls\' opera in 1914.',
    ],
    milestones: [['April 12, 1905', 'The Hanshin opens'], ['April 15, 1910', 'The Keihan opens from Osaka to Kyoto'], ['June 1910', 'Houses for sale at Ikeda'], ['April 1, 1914', 'The first night at Takarazuka'], ['July 16, 1920', 'The Hankyu runs to Kobe']],
  },
  {
    id: 'jp-wide-gauge', scenario: S, title: 'The wide gauge', years: '1887 to 1919',
    paragraphs: [
      'The army asked for the wide gauge in 1887, and thought better of it when it heard the price. After the purchase of 1906 it was the engineers who wanted it. In 1910 Goto Shinpei had a plan to relay the line from Tokyo to Shimonoseki in thirteen years for two hundred and thirty million yen. The Seiyukai had promised its voters new lines, and early in 1911 the cabinet dropped it to have the party\'s votes for the budget.',
      'In 1917 Goto was back. The engineer Shima Yasujiro laid extra rails on the Yokohama line at Haramachi and showed that the change could be made without stopping the trains. The new plan was to start with the Bantan line in April 1918. The cabinet fell over the price of rice that September, and in February 1919 the railroad minister told the Diet that the matter was closed.',
      'Shima resigned the same year. His son designed the train that opened the first of the state\'s lines on the wide gauge in October 1964.',
    ],
    milestones: [['March 1911', 'The first bill is dropped'], ['May to August 1917', 'The trial at Haramachi'], ['September 29, 1918', 'Hara Takashi comes in'], ['February 1919', 'The plan is given up'], ['October 1, 1964', 'Tokyo to Osaka in four hours']],
  },
  {
    id: 'jp-rice-riots', scenario: S, title: 'The rice riots', years: 'July to September 1918',
    paragraphs: [
      'Prices had doubled in three years of war, and wages had not. In July 1918 dealers bought up rice in the belief that the army would want it for Siberia. On the coast of Toyama the wives of fishermen, who lived by the day, went down to the beach and stopped it from being shipped.',
      'The newspapers carried it to every town. There were riots in Kyoto and Nagoya on August 10, and at Kobe two days later a crowd burned the head office of Suzuki, a trading house that was thought to have cornered the market. Soldiers were sent to more than a hundred places. The coal miners of Kyushu came out as well, and troops shot some of them.',
      'Between one and two million people took part. More than eight thousand were charged. The Emperor gave three million yen, the Mitsui and the Iwasaki a million each, and General Terauchi\'s cabinet resigned in September. Hara Takashi, who followed him, was the first prime minister with a seat in the lower house.',
    ],
    milestones: [['July 23, 1918', 'The women of Uozu'], ['August 12', 'Suzuki burns at Kobe'], ['August 14', 'The papers are told to print nothing'], ['September 29', 'Hara forms a cabinet']],
  },
  {
    id: 'jp-empire-railroads', scenario: S, title: 'Railroads of the empire', years: '1899 to 1945',
    paragraphs: [
      'Japan\'s first railroads abroad were in Korea. The line from Seoul to the port of Inchon was bought from an American in 1899, and the line from Busan to Seoul was hurried through for the war of 1904. The army took the land for the line north to the Yalu as it went. Villagers were made to work on it for little or nothing, and men who tore up the rails were put against a wall. Korea was annexed in August 1910. When a great part of its people marched for independence in the spring of 1919, troops went out to them by train, and thousands were killed.',
      'The South Manchuria Railway was founded in 1906 with two hundred million yen, half of it the state\'s. Goto Shinpei was its first president. It had the railroad from Dalian to Changchun and the coal at Fushun, and it governed the towns along the line. Most of the hard labor was Chinese, and in January 1917 more than nine hundred of the miners at Fushun died in one explosion.',
      'In Taiwan the sugar companies laid more than a thousand miles of narrow track through the cane. All of these railroads paid their shareholders in Tokyo well. In 1945 they passed to the countries they stood in.',
    ],
    milestones: [['September 18, 1899', 'The first trains near Seoul'], ['January 1, 1905', 'Seoul to Busan'], ['November 26, 1906', 'The South Manchuria Railway is founded'], ['August 29, 1910', 'Korea is annexed'], ['March 1, 1919', 'The marches begin']],
  },
  {
    id: 'jp-boom-1920', scenario: S, title: 'The war boom and the crash', years: '1915 to 1920',
    paragraphs: [
      'When the war began in Europe the silk market stopped and Tokyo expected ruin. By the end of 1915 there were orders from Russia for boots and rifles, and from everyone for ships. Exports tripled in four years. The country had owed the world more than a billion yen, and was owed nearly three.',
      'Men with one steamer became millionaires. They were called narikin, after the pawn in chess that turns to gold. Prices rose faster than wages, and most of the country was poorer at the end of the boom than at the start of it.',
      'The boom outlived the war by a year and a half and was wildest at the end. On March 15, 1920 the Exchange broke. It shut for two days, and in April for a month. Silk fell from more than four thousand yen in January to eleven hundred in July. The Bank of Japan lent to everybody, and few of the bad debts were ever written off. They were still there in 1923, and in 1927.',
    ],
    milestones: [['December 1915', 'The boom begins'], ['September 12, 1917', 'Gold may not leave'], ['November 1918', 'The first fall'], ['March 15, 1920', 'The crash'], ['May 24, 1920', 'The Seventy-Fourth Bank at Yokohama shuts']],
  },
];
