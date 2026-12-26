import type { Office } from './charters';
import { stageOf } from './era';
import type { BillId, BillSpec, FederalMove, MoveSpec } from './federal';
import type { Lobbyist, LobbyistId, LobbyPreset, ProjectKind } from './lobbyist';
import type { LegislatureInfo } from './politics';

// Japan's government. A railroad needs the governor of each prefecture it
// crosses, who is sent from Tokyo and answers to the Home Minister, and the
// Railway Bureau, whose chief would rather build everything himself. Above
// them sits the Cabinet, half of it from Satsuma and half from Choshu, and
// from November 1890 a Diet that can talk, and refuse a budget, but cannot
// choose a minister.

export const CABINET = 'the Cabinet';
export const DIET = 'the Diet';
/** The national body, by the stage of the country's government (era.ts). */
export const japanBody = (stage: number) => (stage >= 1 ? DIET : CABINET);
/** What its votes cost, and how it feels about railroads. */
export const JAPAN_NATIONAL: Record<string, LegislatureInfo> = {
  [CABINET]: { name: 'The Cabinet', price: 60_000, base: 0.35 },
  [DIET]: { name: 'The Diet', price: 75_000, base: 0.3 },
};
/** The month the first Diet met. */
export const DIET_OPENS: readonly [number, number] = [1890, 11];

export const JAPANESE_TITLES: Record<Office, string> = {
  governor: 'Governor',
  speaker: 'Chairman of the assembly',
  chairman: 'Engineer of the Railway Bureau',
};

/** What comes before the ministers, and before the Diet once there is one. */
export const japaneseBills = (): Record<BillId, BillSpec> => ({
  tariff: {
    title: 'Rails and engines free of duty',
    blurb: 'The treaties hold the customs duty at five percent, and the Finance Ministry collects it on every English rail and engine. The companies ask to be let off, as the state\'s own lines are.',
    ifPassed: 'New track costs 7% less.',
    from: 1884, good: true, start: -0.1,
    lobby: [{ who: 'The Finance Ministry', push: -0.025 }, { who: 'The railroad companies', push: 0.02 }],
  },
  landGrants: {
    title: 'The Hokkaido railroad land bill',
    blurb: 'Forest and plain along every new line in the north, for the company that will bring settlers to it. The Hokkaido Office is in favor. The newspapers remember the last time it gave things away.',
    ifPassed: 'Your roads get ¥1,500 for every mile they run in Hokkaido.',
    from: 1886, good: true, start: 0.05,
    lobby: [{ who: 'The Tokyo newspapers', push: -0.02 }, { who: 'The Hokkaido Office', push: 0.025 }],
  },
  mail: {
    title: 'Fair pay for carrying the mails',
    blurb: 'A private railroad must carry the mails, the police and the army at whatever the government chooses to pay. The companies want paying by the mile.',
    ifPassed: 'The Ministry of Communications pays each of your roads ¥10 a mile a month.',
    from: 1887, good: true, start: -0.05,
    lobby: [{ who: 'The Ministry of Communications', push: -0.015 }, { who: 'The railroad companies', push: 0.02 }],
  },
  resumption: {
    title: 'A yen of gold',
    blurb: 'The yen is silver, and silver falls every year against gold. On gold, Japan could borrow in London like a grown nation. The spinners like a cheap yen as it is.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1893, good: true, start: -0.1,
    lobby: [{ who: 'The cotton spinners and the silk exporters', push: -0.02 }, { who: 'The Finance Ministry', push: 0.025 }],
  },
  safety: {
    title: 'The Private Railroad Regulations',
    blurb: 'One gauge, one rule book, the Bureau\'s inspectors on every line, and the state free to buy any road after twenty-five years. Inoue Masaru drew them up, and he thinks they are too kind.',
    ifPassed: 'Running costs rise 3% on every road.',
    from: 1887, good: false, start: 0.05,
    lobby: [{ who: 'The Railway Bureau', push: 0.025 }, { who: 'The railroad presidents', push: -0.02 }],
  },
  interstate: {
    title: 'A ceiling on fares and freights',
    blurb: stageOf() ? 'Members from the farming districts say the companies charge what they like for rice. They would have the Bureau set every rate in the country.' : 'The ministers hear that the companies charge what they like for rice and silk, and the Bureau would be glad to set every rate in the country.',
    ifPassed: 'No road may charge more than 95% of the tariff, anywhere.',
    from: 1889, good: false, start: -0.05,
    lobby: [{ who: 'The landowners and the rice dealers', push: 0.025 }, { who: 'The railroad companies', push: -0.02 }],
  },
});

export const japaneseMoves = (): Record<FederalMove, MoveSpec> => ({
  testify: { label: 'Send in a petition', cost: 0, push: 0.12, notoriety: 0, exposure: 0, once: true, blurb: 'Free, once a session. From a notorious man it does more harm than good.' },
  press: { label: 'Buy space in the newspapers', cost: 7_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Leaders in the Jiji Shimpo and the Tokyo Nichinichi. Slow but safe, unless the Home Ministry suspends the paper.' },
  dinners: { label: 'An evening in Shimbashi', cost: 14_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Geisha, sake and eel for the men who will decide. Your lobbyist\'s friends make it go further.' },
  senator: { label: stageOf() ? 'Put a member on retainer' : 'Put a councilor on retainer', cost: 50_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'Shares at par, and a chair on the board when he retires. For a year he leans every measure your way. If it is revealed, every paper in Tokyo has it.' },
  governor: { label: 'See the governor', cost: 20_000, push: 0, notoriety: 2, exposure: 0.08, needs: 'state', once: true, blurb: 'Ask him to approve it or stop it. A venal man obliges, an ambitious one minds the Home Minister, and a principled one may tell the papers.' },
  callIn: { label: 'Call in a favor', cost: 0, push: 0.15, notoriety: 0, exposure: 0, needs: 'iou', blurb: 'A man who owes you speaks up for you, and brings a friend. Each favor is good once.' },
  campaign: { label: 'Have your paper take it up', cost: 5_500, push: 0.15, notoriety: 1, exposure: 0.05, needs: 'press', blurb: 'Your newspaper man runs leaders and letters for a month, at his price and his risk.' },
  amend: { label: 'Have your attorney draft amendments', cost: 3_500, push: 0.08, notoriety: 0, exposure: 0, needs: 'attorney', once: true, blurb: 'Clauses that blunt it. A bad measure passed with his amendments lapses after two years. A better lawyer moves more votes.' },
  dirt: { label: 'Have your detective find something on the chairman', cost: 8_500, push: 0.25, notoriety: 2, exposure: 0.12, needs: 'detective', once: true, blurb: 'A letter, a debt, a house in Yanagibashi. He speaks as he is told, and if it comes out, it is blackmail.' },
  gallery: { label: stageOf() ? 'Fill the gallery with stout fellows' : 'Fill the street outside', cost: 1_700, push: 0.1, notoriety: 3, exposure: 0.1, needs: 'guards', once: true, blurb: 'Soshi, they are called, young men with loud voices and thick sticks. Everyone notices, and so do the police.' },
});

/** The men who carry a railroad's business to the ministries. */
export const japaneseLobbyists = (): Partial<Record<LobbyistId, Lobbyist>> => ({
  wentzel: {
    id: 'wentzel', name: 'Mr. Kuwabara', title: 'The retired secretary',
    blurb: 'Twelve years in the Ministry of Public Works, until the ministry was abolished under him. He knows which of the Bureau\'s engineers can be reasoned with, and they still stand up when he comes in.',
    salary: 700, agents: 8, network: ['Tokyo', 'Kanagawa', japanBody(stageOf())], reach: 1.1, congress: 1.5, fixer: 1.05, exposure: 0.7,
  },
  brabeck: {
    id: 'brabeck', name: 'Mr. Mitamura', title: 'The man from Choshu',
    blurb: 'He carried a musket beside three men who are now ministers, and reminds them of it at New Year. There is no governor in the west he has not drunk with.',
    salary: 600, agents: 6, network: ['Yamaguchi', 'Hiroshima', 'Okayama', 'Hyogo', 'Fukuoka', 'Kagoshima'], reach: 1.2, congress: 1, fixer: 1.1, exposure: 1,
  },
  haller: {
    id: 'haller', name: 'Mr. Konishi', title: 'The Osaka broker\'s broker',
    blurb: 'His grandfather lent to forty daimyo and was paid by six. He thinks of a governor as a loan, and knows the interest on each.',
    salary: 600, agents: 6, network: ['Osaka', 'Kyoto', 'Nara', 'Shiga', 'Mie', 'Wakayama'], reach: 1.2, congress: 0.9, fixer: 1, exposure: 0.8,
  },
  oehme: {
    id: 'oehme', name: 'Mr. Tachibana', title: 'The honest advocate',
    blurb: 'A Keio man who has read Mill and lectures on him in temples. He persuades rather than pays, with statistics, which is slower but safe.',
    salary: 450, agents: 4, network: ['Saitama', 'Gunma', 'Nagano', japanBody(stageOf())], reach: 0.85, congress: 1.2, fixer: 0.75, exposure: 0.35,
  },
  spatz: {
    id: 'spatz', name: 'Matsuo the Go-Between', title: 'The teahouse man',
    blurb: 'Cheap, willing and not particular. He knows every teahouse from Sendai to Hakata and what was said there, and sometimes gets caught with his hand in the wrong sleeve.',
    salary: 140, agents: 3, network: [], reach: 0.8, congress: 0.5, fixer: 0.95, exposure: 1.8,
  },
});

export const japanesePresets = (): Record<LobbyPreset, { label: string; blurb: string }> => ({
  chartered: { label: 'Where your roads run', blurb: 'the prefectures your roads run through' },
  pending: { label: 'Pending licenses', blurb: 'every governor with a license before him, yours or a rival\'s' },
  expansion: { label: 'Expansion opportunities', blurb: 'the prefectures next door to yours' },
  congress: { label: JAPAN_NATIONAL[japanBody(stageOf())]!.name, blurb: `the measures before ${japanBody(stageOf())}` },
});

/** The errands as they are run in a prefectural office. */
export const japaneseErrands = (): Partial<Record<ProjectKind, { label: string; blurb: string }>> => ({
  passCharter: { label: 'Hurry your license through', blurb: 'The petition goes to the top of the pile, with something in it for each man who sets his seal to it.' },
  blockCharter: { label: 'Lose a rival\'s petition', blurb: 'Doubts are raised, surveys are asked for again, and the rival license is refused.' },
  buyJudges: { label: 'Square the judges', blurb: 'For two years warrants are hard to swear out against you there, and suits go your way.' },
  stallGranger: { label: 'Bury the rates order', blurb: 'The order to cut your fares and rates stays in a drawer for a year.' },
  repealGranger: { label: 'Repeal the rates order', blurb: 'The governor takes back the order on rates. It costs a great deal.' },
  dropWarrant: { label: 'Have the prosecution dropped', blurb: 'The warrant against you there is quietly withdrawn. Contempt of court is beyond him.' },
  aidBonds: { label: 'Win over the landowners', blurb: 'For a year and a half the towns and villages on your new lines there take more of your shares.' },
  aidAct: { label: 'Win a subsidy by the mile', blurb: 'For five years the state backs every new mile built there with money, yours and your rivals\' alike. A friendly governor recommends it more readily.' },
  rightOfWay: { label: 'Speed the purchase of land', blurb: 'For two years the land for new lines into or out of the prefecture costs 8% less.' },
  taxRelief: { label: 'Win relief from the land tax', blurb: 'A year of tax rebates on every mile of your track there.' },
  smearRival: { label: 'Plant stories against your rivals', blurb: 'The papers there turn on your rivals, and their licenses lose ground for a year.' },
  buyVotes: { label: 'Buy votes on a measure', blurb: `He buys ${stageOf() ? 'members' : 'councilors'} to swing a measure before ${japanBody(stageOf())} your way.` },
});

/** The general elections so far, with a word on each. */
export const DIET_ELECTIONS: { year: number; month: number; note: string }[] = [
  { year: 1890, month: 7, note: 'One man in ninety may vote, if he pays ¥15 a year in tax. They put on their crested coats and choose three hundred members, more than half of them enemies of the government.' },
  { year: 1892, month: 2, note: 'The Home Minister has sent the police and hired bullies to help the voters make up their minds. Twenty-five men are dead, and the opposition is back with nearly as many seats as before.' },
  { year: 1894, month: 3, note: 'The Diet was sent home for asking the ministers to be rude to the foreigners. The voters choose another that will ask the same thing.' },
  { year: 1894, month: 9, note: 'The country is at war and nobody makes speeches. The new Diet will meet at Hiroshima, vote a hundred and fifty million yen in five minutes, and cheer.' },
  { year: 1898, month: 3, note: 'Marquis Ito wants a higher land tax to pay for battleships. The voters pay the land tax.' },
  { year: 1898, month: 8, note: 'Count Okuma and Count Itagaki, who have not agreed since 1881, have made one party of their two and been given the government. They hold nearly every seat, and there are ten ministries.' },
  { year: 1902, month: 8, note: 'Men who pay ¥10 may vote now, and in secret, so there are twice as many of them. Marquis Ito has a party of his own, the Seiyukai, and it has half the house. It promises railroads.' },
  { year: 1903, month: 3, note: 'The last Diet would not pay for the navy out of the land tax. The Seiyukai comes back smaller, and Marquis Ito is tired of it.' },
  { year: 1904, month: 3, note: 'The fleet is off Port Arthur, and the voters go to the polls with one eye on the newspaper boards. All parties are for the war. The Seiyukai loses seats to men who are for it more loudly.' },
  { year: 1908, month: 5, note: 'The war is to be paid for with a tax on sake, sugar and oil. Prince Saionji\'s Seiyukai has half the house again all the same. Its candidates brought maps.' },
  { year: 1912, month: 5, note: 'The first election with nothing in particular the matter. The Seiyukai has more than half, and Mr. Hara of the Home Ministry has railroads promised to districts that are at sea.' },
  { year: 1915, month: 3, note: 'Count Okuma, who is seventy-seven, makes speeches to crowds at every station from the platform of his train, with his wooden leg up on a chair. The Seiyukai loses seventy seats to him. The Home Minister has been buying members, and will have to resign.' },
  { year: 1917, month: 4, note: 'Count Terauchi was a general and does not hold with parties. The Seiyukai says that it is not against him, and is the largest again.' },
  { year: 1920, month: 5, note: 'Mr. Hara would not give every man the vote, but he has brought the tax down to three yen, and drawn the districts himself. The Seiyukai has two hundred and seventy-eight seats of four hundred and sixty-four. The crash was in March, and the farmers had not heard.' },
  { year: 1924, month: 5, note: 'Viscount Kiyoura has made a cabinet of peers and nobody else. Three parties that dislike each other have joined to say that this will not do, and have two hundred and eighty seats between them. Viscount Kato of the Kenseikai has the most, and he will be prime minister.' },
  { year: 1928, month: 2, note: 'Every man of twenty-five may vote, for the first time, twelve and a half million of them. General Tanaka\'s Home Minister has moved the governors about to help them. The Seiyukai has two hundred and seventeen seats and the Minseito two hundred and sixteen, and eight are held by men who say they are for the workers.' },
  { year: 1930, month: 2, note: 'Mr. Hamaguchi, whom the papers call the Lion, asks the voters for gold and thrift and is given two hundred and seventy-three seats. They have not had the bill yet. Gold has been leaving for six weeks.' },
  { year: 1932, month: 2, note: 'Mr. Inukai has asked the voters for a majority and has been given three hundred and one seats, more than any party has had. It was a quiet election, apart from the gentleman in charge of the Minseito\'s, who was shot. The silk country voted for whoever was not in when silk fell.' },
  { year: 1936, month: 2, note: 'The Minseito is the largest again, on the twentieth, with two hundred and five seats, and the labor parties have more than twenty. The papers say that the people have spoken for the Diet and against the army. The army has read it.' },
  { year: 1937, month: 4, note: 'General Hayashi sent the Diet home the moment it had passed his budget, which is called eating and running. The voters have sent back the same men, with thirty-seven of the Social Masses Party among them. He will have to resign. It does not make as much difference as it did.' },
  { year: 1942, month: 4, note: 'There is one list. A council of generals and presidents has picked four hundred and sixty-six men as fit to sit in the Diet, and three hundred and eighty-one of them are in, with money from the army\'s secret fund. Eighty-five who were not picked are in as well, with a policeman at every meeting. That could not be helped, and the newspapers have been asked not to count them.' },
];
