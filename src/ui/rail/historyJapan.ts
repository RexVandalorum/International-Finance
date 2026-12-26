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
  {
    id: 'jp-earthquake', scenario: S, title: 'The earthquake', years: 'September 1923',
    paragraphs: [
      'At 11.58 on the morning of Saturday, September 1, 1923 the bed of Sagami Bay moved. Yokohama fell down in half a minute. In Tokyo the charcoal was lit for lunch, a gale was blowing, and there were more than a hundred fires within the hour. They burned until Monday. About a hundred and five thousand people died. Some thirty-eight thousand of them were in one open yard by the Sumida, where they had gone for safety with their bedding, and the bedding caught.',
      'At Nebukawa a hillside swept the station and the train that was standing in it into the sea, with more than a hundred people. The Tokaido line was cut in many places and was whole again on October 28. The railroads carried people out of the city for nothing, on the roofs of the cars.',
      'By that evening there was a rumor that Koreans were burning the city and poisoning the wells. The police repeated it and the Home Ministry sent it to the provinces. Men with clubs, swords and fire hooks stopped people at crossings and stations and killed those who spoke with an accent. Soldiers and police killed some themselves. Koreans who counted afterward found some six thousand dead. The government admitted to a few hundred. Several hundred Chinese were killed as well, and a military police captain strangled the anarchist Osugi Sakae, Ito Noe and a nephew of six. A few of the vigilantes were tried, and most of those were pardoned within the year.',
      'Goto Shinpei asked for four billion yen to build a new capital and got about half a billion. People did not wait for it. They moved out along the railroads, to the west and the south, and did not come back.',
    ],
    milestones: [['11.58, September 1', 'The first shock'], ['September 2', 'Martial law, and the rumor'], ['September 3', 'The fires are out'], ['October 28, 1923', 'The Tokaido line is whole'], ['March 1930', 'The Emperor drives round the finished city']],
  },
  {
    id: 'jp-panic-1927', scenario: S, title: 'The bank panic', years: 'March to May 1927',
    paragraphs: [
      'After the earthquake the Bank of Japan took on bills that could not be paid in the burned districts. More than four hundred million yen of them came in, and a great many had nothing to do with the earthquake. By 1926 half were still there, most of them owed by a few large firms. The largest was Suzuki of Kobe, and behind it was the Bank of Taiwan.',
      'In March 1927 the Diet was asked to turn them into bonds. On the fourteenth the finance minister, Kataoka Naoharu, was handed a note, and told the committee that the Tokyo Watanabe Bank had failed. It had said that it might, and had since found the money. The next day it used what he had said as a reason to close.',
      'The Bank of Taiwan closed on April 18, and the Fifteenth Bank, where the Imperial Household and the peers had their accounts, on April 21. All the banks shut for two days and nobody had to pay a debt for three weeks. The Bank of Japan printed notes with nothing on the back and flew them to the branches. Takahashi Korekiyo came out of retirement at seventy-two to do it, and went home again after forty-two days.',
      'Thirty-seven banks had stopped. A new law shut most of the small ones. The savings of the country went to the Mitsui, the Mitsubishi, the Sumitomo, the Yasuda and the Daiichi, and they lent them to people they knew. Electric railroads and power companies were very well known.',
    ],
    milestones: [['March 14, 1927', 'Mr. Kataoka is mistaken'], ['April 5', 'Suzuki stops'], ['April 18', 'The Bank of Taiwan closes'], ['April 21', 'The Fifteenth Bank closes'], ['May 13', 'Debts may be collected again']],
  },
  {
    id: 'jp-gold-1930', scenario: S, title: 'Gold, and the depression', years: '1930 to 1931',
    paragraphs: [
      'Every other power had gone back to gold after the war. Inoue Junnosuke, the finance minister of the Hamaguchi cabinet, thought that Japanese prices and Japanese firms were fat, and that gold would make them thin. He went about the country in 1929 asking housewives to save. The ban on sending gold abroad was lifted on January 11, 1930, at the old value of the yen, which was more than it was worth.',
      'New York had fallen two and a half months before. In 1930 the price of silk fell by almost half, and rice by a third after the best harvest on record. The railroads built in the easy years opened one after another with nobody to ride on them. Men who had lost their work in the cities walked home along the tracks to villages that could not feed them. The harvest failed in the north in 1931, and the police of Aomori and Akita began to keep count of the girls who had been sold.',
      'Britain left gold on September 21, 1931, three days after the army blew up its own railroad at Mukden. The banks bought dollars. Inoue sold them, and lost some seven hundred million yen of gold before a new cabinet gave it up in December. He was shot in February 1932 and Baron Dan of the Mitsui in March, by young men who had taken the same oath.',
    ],
    milestones: [['January 11, 1930', 'Gold may leave'], ['October 1930', 'The rich harvest'], ['September 18, 1931', 'Mukden'], ['September 21, 1931', 'Britain leaves gold'], ['December 13, 1931', 'Japan does'], ['March 5, 1932', 'Baron Dan is killed at the door of the Mitsui Bank']],
  },
  {
    id: 'jp-zaibatsu', scenario: S, title: 'The family houses', years: '1909 to 1947',
    paragraphs: [
      'In 1909 the eleven families of the Mitsui made themselves a partnership, and it owned the Mitsui Bank and the trading company, which had been made into joint stock companies the same day. The Iwasaki, the Sumitomo and the Yasuda followed. They called the head company by different names, and the newspapers called all of them zaibatsu.',
      'The head company held enough of each company below to choose its directors, and those companies held others. It took a commission, borrowed on the shares, and looked over every appointment and most of the furniture. A family could steer ten times what it owned. Many smaller men copied it, with an electric railroad where the Mitsui had a bank.',
      'The companies that the four greatest houses steered had about a tenth of the paid-up capital of Japan in 1937, and a quarter by the end of the war. The young officers hated them, and in the war the same houses built what the officers asked for. The occupation had their shares taken out of the vaults in 1946, and sold them to the public over the next five years.',
    ],
    milestones: [['October 1909', 'Mitsui Gomei'], ['1912', 'The Yasuda Hozensha becomes a partnership'], ['1917', 'Mitsubishi Goshi begins to set its businesses up as companies'], ['1946', 'The shares are taken away in trucks']],
  },
  {
    id: 'jp-buses', scenario: S, title: 'The bus', years: '1924 to 1933',
    paragraphs: [
      'The earthquake burned most of the streetcars of Tokyo. The city cabled to America for a thousand Ford trucks, was sent eight hundred, and had benches put in them. They began to run on January 18, 1924, and were to be sold when the streetcars were back. People liked them. They were called Entaro, after a comedian who came on to the sound of a horse omnibus horn.',
      'By 1930 there were thousands of bus companies, most with one or two cars. They ran along the highway beside the railroad, stopped wherever a hand was up, and charged less. Railroads that had a car every ten minutes did not suffer much. Little steam roads with six trains a day lost half their passengers. The railroads bought the bus men out where they could and ran buses of their own where they could not.',
      'A law of April 1931, in force from October 1933, made every line of buses ask for a license. It meant to have one company to a highway. For the next fifty years that company was very often the railroad.',
    ],
    milestones: [['January 18, 1924', 'The city of Tokyo\'s Fords'], ['December 1930', 'The state\'s first bus, from Okazaki'], ['April 1931', 'The motor traffic law'], ['October 1, 1933', 'It comes into force']],
  },
  {
    id: 'jp-manchukuo', scenario: S, title: 'Manchukuo and the Asia Express', years: '1931 to 1945',
    paragraphs: [
      'On the night of September 18, 1931 officers of the army that guarded the South Manchuria Railway blew up a few feet of its track near Mukden and blamed the Chinese. By the spring the army had all of Manchuria. On March 1, 1932 it was declared a country, with Puyi, who had been the last Emperor of China as a child, at the head of it, and a Japanese vice minister behind every minister. The League of Nations did not recognize it. Japan left the League.',
      'The South Manchuria Railway was given the running of every railroad in the new country in March 1933. In November 1934 it put on the Asia Express, a blue streamlined train that ran from Dalian to Hsinking, the new capital, at speeds of over eighty miles an hour, with cooled air. In March 1935 the Soviet Union sold its share of the Chinese Eastern Railway, which it had built when it was Russia. More than three thousand miles of new line were laid, most of it for the army, and most of it by Chinese laborers who were badly fed and often not free to go.',
      'Farmers were moved off their land for settlers from Nagano and Yamagata. At Pingfang outside Harbin the army had a laboratory, known as Unit 731, where it killed some thousands of prisoners in experiments. Many of them were brought there by rail.',
      'Nissan moved to Manchuria in 1937 at the army\'s invitation and became Manchuria Heavy Industries. Ayukawa Yoshisuke hoped for American capital and did not get it. On August 9, 1945 the Soviet army crossed the border. The army\'s families had left by special train. The settlers had not been told, and tens of thousands of them died on the way out.',
    ],
    milestones: [['September 18, 1931', 'Mukden'], ['March 1, 1932', 'Manchukuo is declared'], ['November 1, 1934', 'The Asia Express'], ['March 23, 1935', 'The Chinese Eastern is sold'], ['December 1937', 'Manchuria Heavy Industries'], ['August 9, 1945', 'The Soviet army comes in']],
  },
  {
    id: 'jp-mobilized', scenario: S, title: 'Everything in hand', years: '1937 to 1945',
    paragraphs: [
      'The war with China that began in July 1937 was expected to last three months. In April 1938 the National Mobilization Law gave the cabinet power over labor, prices, factories and transport without going to the Diet. Gasoline was rationed that May. In September 1939 all prices, rents and wages were stopped where they were. Dividends were limited, and then the shareholders were told that they had no business giving orders to managers.',
      'Electricity was the first industry to be taken. Nippon Hassoden had the large power stations from April 1, 1939, and nine distribution companies had everything else from April 1, 1942. For the electric railroads it was a hard blow, since many earned as much from light as from fares.',
      'The railroads carried more people every year with fewer cars. The ships that had moved the coal were sunk, so the coal went by train too. From 1943 boys and women did the work of the men who had been called up. The women staff of the state\'s railroads went from about eighteen thousand to more than a hundred thousand. In April 1944 first class, sleeping cars and dining cars were taken off, and a long journey needed a permit from the police.',
    ],
    milestones: [['July 7, 1937', 'The war with China'], ['April 1, 1938', 'The Mobilization Law'], ['September 18, 1939', 'Prices are stopped'], ['December 8, 1941', 'War with America and Britain'], ['April 1, 1942', 'Nine electric companies'], ['April 1, 1944', 'No more dining cars']],
  },
  {
    id: 'jp-one-road', scenario: S, title: 'One road to a district', years: '1938 to 1949',
    paragraphs: [
      'The transport coordination law of 1938 let the Railway Ministry join companies together in any district it named. The first five were Tokyo, Osaka, Toyama, Kagawa and Fukuoka. In Tokyo the subways went to a public authority in July 1941, and the railroads on the surface were to be four.',
      'Goto Keita did not need telling. He had bought the Keihin and the Odakyu before the ministry asked, and on May 1, 1942 he joined them to his own as the Tokyo Kyuko. The Keio was put in two years later. People called it the Great Tokyu. In February 1944 he became minister of transport himself.',
      'In Osaka the Kansai Express was made in March 1941 and swallowed the Osaka Railway in 1943. In June 1944 the Nankai was joined to it as the Kinki Nippon, over a good deal of ill feeling. The Keihan was joined to the Hankyu in October 1943, though its own board would have preferred the other neighbor. Tsutsumi Yasujiro of the Musashino refused to sell to anyone. His road was joined to the Seibu, which he had as well, a month after the war was over.',
      'Most of it came apart again. The Nankai went its own way in 1947, the Odakyu, the Keihin and the Keio in 1948, and the Keihan in 1949. The Kinki Nippon stayed together, and is still the longest private railroad in Japan.',
    ],
    milestones: [['August 1938', 'The law comes into force'], ['March 15, 1941', 'The Kansai Express'], ['May 1, 1942', 'The Tokyu'], ['October 1, 1943', 'The Keihanshin'], ['June 1, 1944', 'The Kinki Nippon'], ['June 1, 1948', 'The Great Tokyu is broken up']],
  },
  {
    id: 'jp-taken-lines', scenario: S, title: 'Lines taken for the war', years: '1943 and 1944',
    paragraphs: [
      'In 1943 and 1944 the state bought twenty-two private lines. They had coal at the end of them, or cement, limestone or a naval base, or they made a second way round a place that might be bombed. The Ina and the Sanshin went in August 1943, the Miyagi and the Nankai\'s hill line in May 1944, and the Chugoku in June.',
      'They were paid for in war bonds which could not be sold. The bonds were still there after the war and the money was not. Prices went up about a hundredfold, and what had bought a railroad bought a bicycle.',
      'The owners had been told that they would have their lines back. They asked for them from 1946 onward and a bill was laid before the Diet. It did not pass. The Miyagi is the Senseki Line today, the Hanwa is the Hanwa Line, and the Ina and the Sanshin are the Iida. One small line at Toyama was given to a local company in 2006, and went to the Toyama railway that had once been its owner in 2020.',
      'Other lines were not bought but torn up. A list was made of railroads that were not needed or not urgent, and the rails went to lines that were, or to the furnaces. Nearly every cable car in the country was taken down. The one to the temple on Mount Koya was left.',
    ],
    milestones: [['August 1, 1943', 'The Ina and the Sanshin'], ['May 1, 1944', 'The Miyagi and the Hanwa'], ['June 1, 1944', 'The Chugoku'], ['2020', 'One of the twenty-two goes home']],
  },
  {
    id: 'jp-forced-labor', scenario: S, title: 'Forced labor', years: '1939 to 1945',
    paragraphs: [
      'As men were called up, others were brought to do their work. From 1939 companies were allowed to recruit in Korea, which Japan had ruled since 1910. At first it was called recruitment, then official mediation, and from September 1944 conscription. Village officials and policemen had numbers to fill, and men were taken from fields and from their beds. Several hundred thousand Koreans were brought to Japan in this way. Most went to coal mines, and many to building sites, dams, tunnels and railroads.',
      'In November 1942 the cabinet decided to bring in Chinese as well. By the count of Japan\'s own Foreign Ministry in 1946, 38,935 men between the ages of eleven and seventy-eight were shipped, many of them prisoners of war and many simply picked up on the road. They were sent to a hundred and thirty-five sites run by thirty-five companies. In less than two years 6,830 of them were dead, more than one in six. At Hanaoka in Akita they rose against their guards on the last night of June 1945. Of the 986 who had been brought there, 418 died.',
      'Outside Japan it was worse. The army built a railroad of two hundred and fifty-eight miles between Thailand and Burma in fifteen months, and finished it in October 1943. It used more than sixty thousand Allied prisoners of war, of whom about twelve thousand died, and perhaps two hundred thousand laborers from Burma, Malaya, Java and Thailand. Nobody counted those. The usual estimate is that some ninety thousand of them died, of hunger, cholera and beatings.',
      'Women were taken too, from Korea, China, the Philippines, the Dutch Indies and elsewhere, and held in brothels run for the army. They traveled on the same ships and trains.',
      'After the war the companies asked the government for compensation for what the Chinese laborers had cost them, and were paid. Of the laborers and their families, few ever had anything. Suits were brought in Japan from the 1990s and in Korea after that, and some companies settled. It is still argued over. In this game nobody can order such labor and nothing in it earns by it. It was there all the same, behind the coal that the trains burned.',
    ],
    milestones: [['July 1939', 'Recruiting in Korea begins'], ['November 27, 1942', 'The cabinet decides on Chinese labor'], ['October 1943', 'The Burma railroad is joined up'], ['September 1944', 'Conscription in Korea'], ['June 30, 1945', 'The rising at Hanaoka']],
  },
  {
    id: 'jp-raids', scenario: S, title: 'The raids and the railroads', years: 'November 1944 to August 1945',
    paragraphs: [
      'The first large raid on Tokyo was on November 24, 1944, against an aircraft engine works. High explosive from high up did not do much. On the night of March 9, 1945 the Americans came low, with fire bombs, over the most crowded part of the city. Some hundred thousand people died before morning. Nagoya, Osaka and Kobe followed within the week. By the end sixty-seven cities had been burned, and Hiroshima and Nagasaki had been destroyed by atomic bombs. The number most often given for all the dead is about three hundred and thirty thousand. There are higher ones.',
      'The railroads were seldom the target, and trains went through the ruins within hours. That changed in the summer. On July 14 and 15 carrier aircraft sank eight of the twelve train ferries between Aomori and Hakodate. Fighters shot at trains. On August 5 they caught one at the Yunohana tunnel near Hachioji, and more than fifty people in it were killed.',
      'At Hiroshima the streetcar company lost about three in ten of its people, killed or hurt. Many of the crews were girls from its own school. On August 9, three days after the bomb, a car ran again between Koi and Nishi-Tenma. Some of those cars were still in service seventy-five years later.',
    ],
    milestones: [['November 24, 1944', 'The first raid from the Marianas'], ['March 10, 1945', 'Tokyo'], ['July 14, 1945', 'The ferries at Aomori'], ['August 6, 1945', 'Hiroshima'], ['August 9, 1945', 'Nagasaki, and a streetcar at Hiroshima']],
  },
  {
    id: 'jp-after-war', scenario: S, title: 'What came after', years: '1945 to 1952',
    paragraphs: [
      'The trains ran on August 15, 1945. Within weeks they were carrying soldiers home, people with rucksacks looking for food, and Americans in cars with a white stripe that nobody else might enter. Windows were boarded because there was no glass. People rode on the couplings.',
      'The occupation meant to break the great houses. The Mitsui, the Iwasaki, the Sumitomo, the Yasuda and others had to hand over the shares of their holding companies, which were carried through Tokyo in boxes on army trucks. Then came a levy on capital, on what each person had on March 3, 1946. It took a quarter of anything over a hundred thousand yen and nine tenths of anything over fifteen million. The ten richest families lost five sixths of what they had. The farmland of the landlords was bought from them at prices that inflation turned into nothing, and was sold to the people who worked it.',
      'The presidents were purged in 1946 and 1947, Goto Keita, Kobayashi Ichizo and Tsutsumi Yasujiro among them. All three were back within five years. The great houses did not come back. The companies they had owned did, without them.',
      'The private railroads were left in private hands, and they still are. They run trains to houses that they built, from stores that they own, on tracks where Mr. Kobayashi had seen a field and thought about it.',
    ],
    milestones: [['August 15, 1945', 'The Emperor speaks'], ['March 3, 1946', 'The levy is reckoned'], ['October 8, 1946', 'The shares are carried away in boxes'], ['June 1, 1949', 'The state\'s railroads become a public corporation'], ['April 28, 1952', 'The occupation ends']],
  },
];
