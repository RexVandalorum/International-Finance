import type { Baron, Railroad, RailScenario } from '../types';
import { japan } from '../worldMaps/japan';
import { japanWaters } from '../worldMaps/japanWaters';
import { worldScenario } from '../worldMaps/build';
import { edgeLinesOf, edgeTownsOf } from './edgeTowns';

// Rails of the Rising Sun: Japan from November 1881.
//
// Japan has ninety-odd miles of railroad and the government owns every one.
// It has spent its money putting down a rebellion, and the lords who were
// paid off for their provinces have theirs in bonds that lose a little more
// every month. Prince Iwakura has put the two together. This is the story up
// to August 1945: Matsukata's deflation, the boom that followed it, the
// crash of 1890, the first Diet, and the companies that built two thirds of
// the country's railroads while the government built the rest. Then the law of
// 1892, two wars fought by timetable, and the act of 1906 that took seventeen
// companies for the state, the last of them on the first of October 1907. The
// men who were paid out put the money into wires, and the years after it are
// those of the electric roads, the light railways, Manchuria, a war fought by
// other people, and what the war did to the price of rice. At noon on the first
// of September 1923 the ground moves. After it come the suburbs, the buses, the
// bank panic of 1927, and gold, which the country went back to in the month
// that everybody else was finding out what it cost. In September 1931 there is
// a small bang on a railroad outside Mukden, and fourteen years later, at noon
// on the fifteenth of August 1945, it is over. Between the two the state takes
// everything in hand, joins what it likes, buys what it needs, and loses it.
//
// Money is in yen, a silver dollar more or less. Mileages are close to the
// lines as they ran. Capital is approximate, chosen to show each company's
// size against the others. The lines and companies still to come are in
// japaneseCalendar.ts. Names of people go family name first.

const M = 1_000_000;

const railroads: Railroad[] = [
  {
    id: 'jp-state', name: 'Imperial Government Railways', short: 'Imperial', gauge: 'standard', chartered: 1870, crown: 'Japan',
    control: 'Inoue Masaru, chief of the Railway Bureau', stock: 9 * M, bonds: 0, insiders: 1, condition: 0.9,
    segments: [
      { from: 'jp-tokyo', to: 'jp-yokohama', miles: 18, double: true, stops: ['Shinagawa', 'Omori', 'Kawasaki', 'Tsurumi', 'Kanagawa'] },
      { from: 'jp-kobe', to: 'jp-osaka', miles: 20 }, { from: 'jp-osaka', to: 'jp-kyoto', miles: 27 }, { from: 'jp-kyoto', to: 'jp-otsu', miles: 11 },
    ],
    blurb: 'Eighteen miles at Tokyo and fifty-eight behind Kobe, built by Englishmen with money from London, on a gauge of three feet six that somebody chose one afternoon. Its chief learned mining in London, carries a brandy flask, and believes that no private man should own a railroad.',
  },
  {
    id: 'jp-horonai', name: 'Horonai Railway', short: 'Horonai', gauge: 'standard', chartered: 1879, crown: 'Japan',
    control: 'The Hokkaido Colonization Office', stock: 1.2 * M, bonds: 0, insiders: 1, condition: 0.75,
    segments: [{ from: 'jp-otaru', to: 'jp-sapporo', miles: 22 }],
    blurb: 'An American colonel built it with American engines, so it has bells, cowcatchers and a stove in every car. It is going to the coal at Horonai.',
  },
  {
    id: 'jp-nippon', name: 'Nippon Railway', short: 'Nippon', gauge: 'standard', chartered: 1881,
    control: 'Yoshii Tomizane, for Prince Iwakura and the peers', stock: 20 * M, bonds: 0, insiders: 0.12, condition: 1, segments: [],
    blurb: 'Tokyo to Aomori, five hundred miles, with the money of four hundred and sixty lords. The government builds it, runs it, gives it the land and makes the dividend up to eight percent. All the company has to do is own it.',
  },
];

const barons: Baron[] = [
  {
    id: 'shibusawa', name: 'Shibusawa Eiichi', born: 1840, color: '#1747a6', cash: 380_000, leaves: 1916, leavesMonth: 7,
    leavesText: 'Shibusawa Eiichi is seventy-six and has given up the First Bank, his last company. He left sixty others in one letter when he was sixty-nine. He says that he will now give his time to orphans, America and Confucius, and he still sees everyone who calls before breakfast.',
    blurb: 'A farmer\'s son who set out to burn Yokohama, served the last shogun instead, saw Paris, and wrote the new government\'s banking law. He is president of the First National Bank and carries the Analects in his sleeve. He will have a hand in five hundred companies and control of almost none.',
    aims: {
      aggression: 0.2, raiding: 0.2, building: 0.75, pooling: 0.9,
      targets: ['jp-nippon', 'jp-ryomo', 'jp-kansai'],
      summary: 'Wants a joint stock company for everything the country needs, and other people\'s names on the door.',
    },
  },
  {
    id: 'iwasaki', name: 'Iwasaki Yataro', born: 1835, color: '#8c1d2a', cash: 900_000, leaves: 1885, leavesMonth: 2, heir: 'yanosuke',
    leavesText: 'Iwasaki Yataro of Mitsubishi is dead at fifty of a cancer of the stomach. He told his brother from the bed that he had done a third of what he meant to do. Thirty thousand people were given lunch at the funeral. The brother, Yanosuke, has the company.',
    blurb: 'A country samurai from Tosa so poor that the family had sold its rank. He has the government\'s ships, the army\'s freight and thirty-odd steamers with three red diamonds on them. He does not hold with shareholders, and tells his staff to pour the soy sauce from a small dish.',
    aims: {
      aggression: 0.95, raiding: 0.75, building: 0.5, pooling: 0.1,
      targets: ['jp-nippon'],
      summary: 'Wants the coast, the coal and the harbors for Mitsubishi, and nobody beside him at the table.',
    },
  },
  {
    id: 'yanosuke', name: 'Iwasaki Yanosuke', born: 1851, color: '#8c1d2a', cash: 300_000, heirOf: 'iwasaki', arrives: 1885, arrivesMonth: 2, leaves: 1908, leavesMonth: 3, heir: 'koyata',
    leavesText: 'Iwasaki Yanosuke is dead at fifty-seven of a cancer of the jaw. He leaves two hundred thousand Chinese books, a field in front of the palace with London going up on it, and a son who has just come down from Cambridge.',
    blurb: 'Yataro\'s brother, sixteen years younger, with a year of school in Connecticut. He gave the ships away to make peace and kept the shares, and is buying mines, a shipyard and an empty parade ground in front of the palace.',
    aims: {
      aggression: 0.45, raiding: 0.8, building: 0.55, pooling: 0.5,
      targets: ['jp-sanyo', 'jp-kyushu', 'jp-chikuho', 'jp-nippon'],
      summary: 'Wants the roads that carry Mitsubishi\'s coal, and buys them quietly.',
    },
  },
  {
    id: 'yasuda', name: 'Yasuda Zenjiro', born: 1838, color: '#21862f', cash: 450_000, leaves: 1921, leavesMonth: 9,
    leavesText: 'Yasuda Zenjiro is dead at eighty-two. A young man called at his villa at Oiso to ask for money for a workers\' hotel, was refused, and killed him with a knife and then himself. It is found that he had just given the university a great hall, and had asked that nobody be told, in case it brought callers.',
    blurb: 'He walked to Edo from Toyama at twenty, sold dried fish, changed money in the street, and bought the new government\'s paper when nobody else would. He lives on rice and pickles, inspects every branch himself, and is the richest man in Japan who takes the omnibus.',
    aims: {
      aggression: 0.3, raiding: 0.7, building: 0.4, pooling: 0.6,
      targets: ['jp-kobu', 'jp-mito-railway', 'jp-ryomo'],
      summary: 'Wants whatever other men have borrowed on and cannot keep.',
    },
  },
  {
    id: 'fujita', name: 'Fujita Denzaburo', born: 1841, color: '#d08a00', cash: 330_000, leaves: 1912, leavesMonth: 3,
    leavesText: 'Baron Fujita Denzaburo is dead at seventy. He had waited years for an incense box in the shape of a turtle to come up for sale, and bought it ten days ago for ninety thousand yen. His sons have the mines, and do not care for railroads.',
    blurb: 'A sake brewer\'s son from Choshu who made the army\'s boots in the rebellion and was arrested in 1879 for forging banknotes, and let go. His friends say it was politics. He builds tunnels and bridges for the government, and has his eye on a silver mine.',
    aims: {
      aggression: 0.6, raiding: 0.55, building: 0.8, pooling: 0.4,
      targets: ['jp-hankai', 'jp-osaka-railway', 'jp-sanyo'],
      summary: 'Wants the contract, the mine at the end of the line, and an apology from the police.',
    },
  },
  {
    id: 'matsumoto', name: 'Matsumoto Jutaro', born: 1844, color: '#7a3fa0', cash: 300_000, leaves: 1904, leavesMonth: 6,
    broke: {
      house: 'jp-130',
      spared: 'Matsumoto Jutaro has carried the Hundred and Thirtieth Bank through the month, and tells the reporters that he was never worried. His clerks say that he has not been home since the third.',
      dies: 1913, month: 6, text: 'Matsumoto Jutaro is dead in Osaka at sixty-eight. He had founded so many companies that the wreaths filled a freight car, and one of the companies had built it.',
    },
    leavesText: 'The Hundred and Thirtieth National Bank has shut its doors, and Matsumoto Jutaro with it. He had lent to every company he was president of, and he was president of nearly all of them. He has given the creditors his house, his pictures and the clothes he was not wearing.',
    blurb: 'He came to Osaka from a poor village on the Japan Sea and guessed right about cloth when the samurai cut their hair. He has the Hundred and Thirtieth National Bank, and is president of whatever will be founded next. He says he has never looked back, and his auditors say so too.',
    aims: {
      aggression: 0.5, raiding: 0.6, building: 0.95, pooling: 0.4,
      targets: ['jp-hankai', 'jp-osaka-railway', 'jp-kansai', 'jp-sanyo'],
      summary: 'Wants Osaka to have a railroad in every direction, all of them out of his own bank.',
    },
  },
  {
    id: 'amamiya', name: 'Amamiya Keijiro', born: 1846, color: '#0e7c86', cash: 170_000, arrives: 1883, arrivesMonth: 4, leaves: 1911, leavesMonth: 1,
    leavesText: 'Amamiya Keijiro is dead at sixty-four at Atami. The lungs that were to have killed him at thirty-seven took their time. He leaves seven million larch trees and eight steam tramways in one company, which nobody else can tell apart.',
    arrivesText: 'Amamiya Keijiro is back from Europe, coughing blood, with a steam flour mill to sell to the navy. He has been rich and ruined twice in silk and silver. He tells Kabutocho that in the next country he comes to he will build railroads.',
    blurb: 'He peddled silkworm eggs out of Kai with a pole on his shoulder, and has made and lost two fortunes at Yokohama. He has weak lungs and no fear of anything. What he buys goes up, and he is usually gone by the time it comes down.',
    aims: {
      aggression: 0.7, raiding: 0.95, building: 0.6, pooling: 0.3,
      targets: ['jp-kobu', 'jp-horonai', 'jp-ryomo', 'jp-kansai'],
      plans: [['jp-kobu', 'jp-hachioji', 'jp-kofu']],
      summary: 'Wants the Kobu, the silk of Kai at the end of it, and a rise in the shares on the way.',
    },
  },
  {
    id: 'imamura', name: 'Imamura Seinosuke', born: 1849, color: '#a0522d', cash: 260_000, arrives: 1886, arrivesMonth: 9, leaves: 1902, leavesMonth: 9,
    leavesText: 'Imamura Seinosuke is dead at fifty-three. He had told every board he sat on that there were too many boards, and three of them have joined together since.',
    arrivesText: 'Imamura Seinosuke, whose exchange house in Kabutocho has done well out of pension bonds, has read an English book about railroad shares. He says that nobody in Japan understands what they are, and that he intends to buy some before anyone does.',
    blurb: 'He sold noodles and matches in the streets of Yokohama, then currency, then bonds. He has been to New York to see how it is done, and come back to tell the companies to join together while they are cheap.',
    aims: {
      aggression: 0.35, raiding: 0.9, building: 0.4, pooling: 0.8,
      targets: ['jp-ryomo', 'jp-kansai', 'jp-kyushu', 'jp-nippon'],
      summary: 'Wants fewer and larger companies, and a seat on the board of each.',
    },
  },
  {
    id: 'nakamigawa', name: 'Nakamigawa Hikojiro', born: 1854, color: '#3d4d5c', cash: 150_000, arrives: 1887, arrivesMonth: 4, leaves: 1901, leavesMonth: 10,
    leavesText: 'Nakamigawa Hikojiro is dead at forty-seven, of the kidneys and of ten years at the Mitsui Bank. He leaves the best track in Japan, a bank that is owed very little, and a great many people who used to owe it more.',
    arrivesText: 'Nakamigawa Hikojiro gives up his newspaper to build a railroad. He is Fukuzawa Yukichi\'s nephew, has read every report of the Pennsylvania, and has told the merchants of Kobe that he will do it properly or not at all.',
    blurb: 'Editor, diplomat and nephew of the great Fukuzawa. He builds for fifty years ahead with money raised for five, quarrels with his directors, and has the best road in Japan to show for it.',
    aims: {
      aggression: 0.6, raiding: 0.3, building: 1, pooling: 0.4,
      targets: ['jp-sanyo'],
      plans: [['jp-sanyo', 'jp-onomichi', 'jp-hiroshima'], ['jp-sanyo', 'jp-hiroshima', 'jp-tokuyama'], ['jp-sanyo', 'jp-tokuyama', 'jp-shimonoseki']],
      summary: 'Wants a trunk line down the Inland Sea as good as anything in England, and will not have it cheapened.',
    },
  },
  {
    id: 'nezu', name: 'Nezu Kaichiro', born: 1860, color: '#5b7f1f', cash: 420_000, arrives: 1896, arrivesMonth: 6, leaves: 1940, leavesMonth: 1,
    leavesText: 'Nezu Kaichiro is dead at seventy-nine. He bought some two dozen sick railroads in his life and put them on their feet. The tea bowls go to a museum, and his son has been told what each of them cost.',
    arrivesText: 'Nezu Kaichiro has come up to Tokyo from Kai with his father\'s money, which was made in sake, land and pawned kimono. He asks the brokers of Kabutocho which companies are in the worst trouble, and writes the names down.',
    blurb: 'He buys companies that are being buried, sends away the president, sells the carriage, counts the pencils, and pays a dividend. He is tight with everyone but dealers in old tea bowls. The papers call him the scrap merchant of companies, and mean it as an insult.',
    aims: {
      aggression: 0.65, raiding: 0.9, building: 0.6, pooling: 0.35,
      targets: ['jp-tobu', 'jp-kobu', 'jp-boso', 'jp-ryomo', 'jp-ganetsu'],
      plans: [['jp-tobu', 'jp-kuki', 'jp-ashikaga']],
      summary: 'Wants a road that everybody else has given up on, cheap.',
    },
  },
  {
    id: 'sengoku', name: 'Sengoku Mitsugu', born: 1857, color: '#b8543a', cash: 220_000, arrives: 1896, arrivesMonth: 9, leaves: 1914, leavesMonth: 4,
    leavesText: 'Sengoku Mitsugu gives up business to be Count Okuma\'s president of railroads. He tells his first caller, a member of the Diet with a branch line in his pocket, to go home.',
    arrivesText: 'Sengoku Mitsugu has thrown in his place in the government service to run the Chikuho for its coalowners. Mitsubishi has asked for him by name. He is the only engineer in Japan whom people cross the street to avoid.',
    blurb: 'An engineer from Tosa with a voice like a foundry. He calls ministers fools to their faces and is usually right. He would have one railroad in Kyushu, laid with heavy rail, and says that dividends are for people who have finished building.',
    aims: {
      aggression: 0.55, raiding: 0.35, building: 0.95, pooling: 0.5,
      targets: ['jp-kyushu', 'jp-chikuho', 'jp-hoshu', 'jp-sanyo'],
      summary: 'Wants all of Kyushu under one timetable, and an end to arguments about the dividend.',
    },
  },
  {
    id: 'koyata', name: 'Iwasaki Koyata', born: 1879, color: '#8c1d2a', cash: 400_000, heirOf: 'yanosuke', arrives: 1908, arrivesMonth: 3,
    blurb: 'Yanosuke\'s son, a very large man in an English suit. He read history at Cambridge and came home with ideas about labor and a cello. He is founding an orchestra. The coal is still sold by the ton.',
    aims: {
      aggression: 0.35, raiding: 0.5, building: 0.55, pooling: 0.6,
      targets: ['jp-keihan', 'jp-keihin', 'jp-hanshin'],
      summary: 'Wants order in the family\'s accounts, and good companies held for thirty years.',
    },
  },
  {
    id: 'kobayashi', name: 'Kobayashi Ichizo', born: 1873, color: '#6d1f3f', cash: 260_000, arrives: 1907, arrivesMonth: 10,
    arrivesText: 'Kobayashi Ichizo has left the Mitsui Bank, where he was thought to read too many novels, and come to Osaka to work in a securities house. It failed before he had unpacked. He has been left with an electric road that has no money, no track and a good deal of cabbage on each side of it.',
    blurb: 'A bank clerk who wanted to write. He had a story in the papers at seventeen. He looks at an empty field and sees eight thousand people who will have to buy a ticket, and asks what they would like at the end of the line.',
    aims: {
      aggression: 0.45, raiding: 0.35, building: 0.95, pooling: 0.4,
      targets: ['jp-minoo', 'jp-hanshin', 'jp-keihan'],
      plans: [['jp-minoo', 'jp-osaka', 'jp-kobe']],
      summary: 'Wants the passengers first, and then the railroad to put them on.',
    },
  },
  {
    id: 'momosuke', name: 'Fukuzawa Momosuke', born: 1868, color: '#2c6e8f', cash: 700_000, arrives: 1908, arrivesMonth: 2, leaves: 1938, leavesMonth: 2,
    leavesText: 'Fukuzawa Momosuke has died. He dammed the Kiso in seven places and sold the light to Osaka. He said that the only thing he had ever been good at was stopping, and that he had learned it in January 1907.',
    arrivesText: 'Fukuzawa Momosuke sold every share he had in the last week of 1906 and has been resting. He began to speculate in a hospital bed, with his wages from the railroad in Hokkaido. He married the great Fukuzawa\'s daughter, who does not speak to him, and he means to dam the Kiso River.',
    blurb: 'He made two million yen in the boom and was out before it broke, which in Kabutocho is held to be bad manners. He is seen everywhere with the actress Sadayakko. He has walked up the Kiso in straw sandals to look at the waterfalls.',
    aims: {
      aggression: 0.5, raiding: 0.85, building: 0.7, pooling: 0.45,
      targets: ['jp-aichi', 'jp-keihin', 'jp-ina-electric'],
      plans: [['jp-aichi', 'jp-nagoya', 'jp-okazaki']],
      summary: 'Wants falling water, and somebody at the bottom of the hill to buy the current.',
    },
  },
  {
    id: 'tsutsumi', name: 'Tsutsumi Yasujiro', born: 1889, color: '#7d6a2c', cash: 500_000, arrives: 1920, arrivesMonth: 3,
    arrivesText: 'Tsutsumi Yasujiro has founded a land company to buy Hakone. He bought Karuizawa three years ago, by the hillside, from villagers who asked to see the money, and he had it brought up in a cart.',
    blurb: 'A farm boy from Lake Biwa who took a degree at Waseda and lost money at everything until he tried land. He buys what is cheap because it cannot be got to, and then sees about getting there.',
    aims: {
      aggression: 0.85, raiding: 0.75, building: 0.6, pooling: 0.1,
      targets: ['jp-musashino', 'jp-tojo'],
      summary: 'Wants the hill, the hotel on it, and the only road up.',
    },
  },
  {
    id: 'goto', name: 'Goto Keita', born: 1882, color: '#3c3c78', cash: 450_000, arrives: 1922, arrivesMonth: 5,
    arrivesText: 'Goto Keita was nine years in the Railway Ministry, where he wrote provisionally at the head of every paper his chief had to sign, because the chief had asked him who was responsible. He has left it to run a railroad for some gentlemen with a garden city.',
    blurb: 'A schoolmaster from the hills of Shinano who got to the university at twenty-five. When he wants a railroad he does not argue with its president. He buys the shares, and then he talks to the president.',
    aims: {
      aggression: 0.9, raiding: 1, building: 0.75, pooling: 0.15,
      targets: ['jp-meguro', 'jp-keihin'],
      summary: 'Wants every line that leaves Tokyo to the southwest, including the ones that belong to other people.',
    },
  },
  {
    id: 'ayukawa', name: 'Ayukawa Yoshisuke', born: 1880, color: '#7a2f5c', cash: 6_000_000, arrives: 1933, arrivesMonth: 3, leaves: 1937, leavesMonth: 12,
    arrivesText: 'Ayukawa Yoshisuke of Nippon Sangyo has more money than he can count, and it belongs to fifty thousand people he has never met. He is putting it into fish, phonographs and motor cars. He says that he will look at a railroad if there is a factory at the end of it.',
    leavesText: 'Ayukawa Yoshisuke has gone to Manchuria, and has taken Nissan with him, in a special train. The army asked him how to run a country like a company, and he told them. He has sold what railroad shares he had.',
    blurb: 'An engineer who told nobody that he had a degree and went to work at a foundry in Buffalo for five dollars a week. He sells shares to schoolteachers and barbers, which the old houses think is like letting them into the bath.',
    aims: {
      aggression: 0.6, raiding: 0.8, building: 0.5, pooling: 0.3,
      targets: ['jp-keihin', 'jp-hyogo', 'jp-keisei'],
      summary: 'Wants a factory at each end of the line, and the public to pay for all three.',
    },
  },
  // The companies that hold other companies, which sit in a road's chair as a baron does (holding.ts).
  {
    id: 'toho', name: 'Toho Electric Power', born: 1922, color: '#2f6f73', cash: 0, arrives: 1924, arrivesMonth: 11,
    arrivesText: 'Matsunaga Yasuzaemon of Toho Electric Power has money that he borrowed in America and more current than he can sell. He says that the best customer for electricity is a railroad, and that the best sort of railroad to sell it to is one\'s own.',
    blurb: 'One of the five great light companies, which between them have half the lamps in Japan. Matsunaga Yasuzaemon runs it. He is an old friend and partner of Fukuzawa Momosuke. He buys small electric roads for the sake of the wires.',
    firm: {
      short: 'Toho', sponsors: ['momosuke'],
      calls: [
        { at: [1924, 11], amount: 5 * M },
        { at: [1928, 5], amount: 4 * M, text: 'Toho Electric Power sells another loan abroad. Mr. Matsunaga has been telling the bankers how many bicycles there are in Nagoya, and they are impressed.' },
      ],
      targets: ['jp-kyushu-electric', 'jp-ina-electric', 'jp-aichi', 'jp-nara-electric', 'jp-ise-electric'],
      dated: [{ railroad: 'jp-kyushu-electric', at: [1925, 1] }],
      borrows: 0.3, least: 15,
      until: [1930, 6],
      stopText: 'Toho Electric Power stops buying. The dollars it borrowed must be paid back in gold, and five companies are cutting each other\'s prices on every street in Nagoya.',
      discount: 0.25,
    },
  },
  {
    id: 'hozensha', name: 'The Yasuda Hozensha', born: 1912, color: '#1f5f3a', cash: 0, arrives: 1927, arrivesMonth: 8,
    arrivesText: 'The Yasuda had eleven banks and made them one in 1923. Since the panic everybody\'s money has gone to five banks, and theirs is the largest. The family\'s holding company has been left shares by a great many people who cannot pay. It has begun to take an interest in them.',
    blurb: 'The house that old Zenjiro made to hold his banks, so that his sons could not lose them. It lends to railroads, and when they cannot pay it sits down in the president\'s chair, turns off the lamps in the corridor and asks to see the receipts.',
    firm: {
      short: 'Yasuda', sponsors: ['yasuda'],
      calls: [
        { at: [1927, 8], amount: 9 * M },
        { at: [1930, 10], amount: 6 * M, text: 'The Yasuda house has six million yen for shares, at the prices of October 1930. It is the only buyer in Kabutocho. The brokers stand up when its man comes in.' },
      ],
      targets: ['jp-shonan', 'jp-keihin', 'jp-ise-electric', 'jp-keisei', 'jp-odakyu', 'jp-musashino', 'jp-hanwa', 'jp-nankai'],
      borrows: 0.4, least: 15,
      until: [1945, 8],
      stopText: 'The Yasuda house stops buying.',
      discount: 0.25,
    },
  },
];

const map = worldScenario(japan, japanWaters);

export const japan1881: RailScenario = {
  id: japan.id,
  minFlow: 0.55,
  name: 'Rails of the Rising Sun',
  region: 'Japan',
  startYear: 1881,
  startMonth: 11,
  endYear: 1945,
  endMonth: 8,
  startingCash: 250_000,
  // Mitsubishi's steamers and ten thousand junks have always carried the country's rice, and go on carrying it.
  coasters: { over: 60, share: { grain: 0.8, livestock: 0.6, coal: 0.85, iron: 0.85, merchandise: 0.65, passengers: 0.45 } },
  currency: '¥',
  opening: 'The government has spent its money on a rebellion and has none left for railroads. The lords have theirs in bonds nobody wants. Count Matsukata has just been given the treasury, and means to make money scarce.',
  cities: [...map.cities, ...edgeTownsOf(japan.id)],
  edgeLines: edgeLinesOf(japan.id),
  railroads,
  barons,
  bounds: { west: 128.9, east: 146, south: 30.9, north: 45.6 },
  census: 1881,
  sourceNote: 'Routes, mileages and opening dates follow the lines as they were built. Capital, in yen, is approximate, chosen to show each company\'s size against the others. Populations are rounded from the Home Ministry\'s counts for 1880 and 1890, and a town counts the villages that later joined it. Prefectures have the borders they settled into by 1888.',
};
