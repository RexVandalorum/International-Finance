import { stageOf } from './era';
import type { BillId, BillSpec, FederalMove, MoveSpec } from './federal';
import type { Lobbyist, LobbyistId, LobbyPreset, ProjectKind } from './lobbyist';
import type { Office, Temper } from './charters';
import type { LegislatureInfo } from './politics';
import type { StateFacts } from './states';
import { ANNEXED, REICHSLAND } from './scenarios/germanBorders';

// Germany's governments. There is no nation to lobby, only thirty-nine
// sovereigns, and each of them grants a railroad its concession, or refuses
// it, or builds the line himself. What they have in common is the Customs
// Union, whose governments meet once a year and must all agree.
//
// Prussia gets a parliament with parties in it from 1849. The others are drawn
// as one minister and his officials apiece, which is near enough to what a
// railroad man met with. The officials' names are invented.

/** The one body the German governments share before there is a Germany. */
export const CUSTOMS_UNION = 'the Customs Union';

/** What took its place: the parliament of the North German Confederation in 1867, and of all Germany from 1871. */
export const REICHSTAG = 'the Reichstag';

/** The body that speaks for Germany as a whole at each stage of its map (scenarios/germanBorders.ts). */
export const nationalBody = (stage: number) => (stage >= 1 ? REICHSTAG : CUSTOMS_UNION);

/** People in thousands in 1840, 1850 and 1860, rounded from the Customs Union's counts. */
export const GERMAN_FACTS: Record<string, StateFacts> = {
  Prussia: { people: [14929, 16608, 18265], foreign: 1, towns: 28, trades: 'Rye and wheat in the east, coal, iron and cloth on the Rhine and in Silesia', lean: 0, census: 1840 },
  Saxony: { people: [1706, 1894, 2225], foreign: 1, towns: 36, trades: 'Cotton and woolen mills, machines, silver, books and the Leipzig fair', lean: 0, census: 1840 },
  'Thuringian states': { people: [950, 1000, 1070], foreign: 1, towns: 25, trades: 'Toys, porcelain, small ironware and forests, under eight dukes and princes', lean: 0, census: 1840 },
  Anhalt: { people: [150, 165, 181], foreign: 1, towns: 35, trades: 'Sugar beets, sheep and salt', lean: 0, census: 1840 },
  Brunswick: { people: [260, 270, 282], foreign: 1, towns: 27, trades: 'Sugar beets, sausages and the Harz mines', lean: 0, census: 1840 },
  Hanover: { people: [1720, 1797, 1888], foreign: 1, towns: 17, trades: 'Heath sheep, horses, rye and the trade of the Weser and the Ems', lean: 0, census: 1840 },
  Oldenburg: { people: [265, 283, 295], foreign: 1, towns: 12, trades: 'Cattle, horses and peat', lean: 0, census: 1840 },
  Bremen: { people: [72, 86, 98], foreign: 3, towns: 85, trades: 'Tobacco, cotton, and emigrants for America', lean: 0, census: 1840 },
  Hamburg: { people: [190, 210, 230], foreign: 4, towns: 90, trades: 'Shipping, sugar, coffee, bills of exchange and English goods', lean: 0, census: 1840 },
  Lübeck: { people: [46, 48, 49], foreign: 2, towns: 60, trades: 'Timber, wine and the Baltic trade', lean: 0, census: 1840 },
  Holstein: { people: [820, 890, 960], foreign: 3, towns: 22, trades: 'Butter, cattle and shipping, under the King of Denmark', lean: 0, census: 1840 },
  Mecklenburg: { people: [590, 640, 647], foreign: 1, towns: 22, trades: 'Wheat, wool and the great estates of the knights', lean: 0, census: 1840 },
  'Hesse-Kassel': { people: [705, 740, 738], foreign: 1, towns: 22, trades: 'Small farms, linen, and Hanau jewelry', lean: 0, census: 1840 },
  Frankfurt: { people: [66, 74, 87], foreign: 9, towns: 87, trades: 'Money. The loans of half the crowned heads of Europe are placed here', lean: 0, census: 1840 },
  'Hesse-Darmstadt': { people: [812, 853, 857], foreign: 1, towns: 24, trades: 'Wine, leather and grain', lean: 0, census: 1840 },
  Nassau: { people: [398, 425, 457], foreign: 1, towns: 15, trades: 'Wine, mineral water, iron ore and the tables at Wiesbaden', lean: 0, census: 1840 },
  Bavaria: { people: [4371, 4520, 4690], foreign: 1, towns: 15, trades: 'Barley, hops, beer, timber, and the workshops of Nuremberg and Augsburg', lean: 0, census: 1840 },
  Württemberg: { people: [1646, 1745, 1721], foreign: 1, towns: 20, trades: 'Small farms, vineyards and a hundred small workshops', lean: 0, census: 1840 },
  Baden: { people: [1296, 1357, 1369], foreign: 1, towns: 21, trades: 'Wine, tobacco, clocks from the Black Forest and the Rhine trade', lean: 0, census: 1840 },
  France: { people: [34230, 35783, 37386], foreign: 2, towns: 26, trades: 'Another country, with its own ideas about railroads', lean: 0, census: 1840 },
  'Alsace-Lorraine': { people: [1450, 1480, 1550], foreign: 3, towns: 26, trades: 'Cotton prints at Mulhouse, wine, iron ore, and two great fortresses that were French last year', lean: 0, census: 1840 },
  [REICHSTAG]: { people: [32800, 35400, 37750], foreign: 1, towns: 28, trades: 'Every state of the new union, under one tariff and one commercial code', lean: 0, census: 1840 },
  [CUSTOMS_UNION]: { people: [27142, 29800, 33500], foreign: 1, towns: 26, trades: 'Every member government but Austria, the ports and the northwest', lean: 0, census: 1840 },
};

/** The same at a stage of the map: a government that is gone leaves its people to Prussia. */
export function germanFacts(stage: number): Record<string, StateFacts> {
  const out = standing(GERMAN_FACTS, stage);
  if (stage < 1) return out;
  const people = [...GERMAN_FACTS.Prussia!.people] as StateFacts['people'];
  for (const gone of Object.keys(ANNEXED)) GERMAN_FACTS[gone]!.people.forEach((n, i) => { people[i]! += n; });
  return { ...out, Prussia: { ...GERMAN_FACTS.Prussia!, people } };
}

/**
 * What it costs to have a government's ear, in thalers, and how it feels about
 * private railroads. A government with a railroad of its own looks coldly on
 * anyone else's (charters.ts takes more off for that).
 */
export const GERMAN_LEGISLATURES: Record<string, LegislatureInfo> = {
  Prussia: { name: 'The Prussian government', price: 110_000, base: 0.3 },
  Saxony: { name: 'The Saxon government', price: 45_000, base: 0.3 },
  'Thuringian states': { name: 'The Thuringian governments', price: 25_000, base: 0.35 },
  Anhalt: { name: 'The Anhalt governments', price: 10_000, base: 0.45 },
  Brunswick: { name: 'The Brunswick government', price: 15_000, base: 0 },
  Hanover: { name: 'The Hanoverian government', price: 40_000, base: -0.1 },
  Oldenburg: { name: 'The Oldenburg government', price: 12_000, base: 0.2 },
  Bremen: { name: 'The Senate of Bremen', price: 25_000, base: 0.35 },
  Hamburg: { name: 'The Senate of Hamburg', price: 45_000, base: 0.3 },
  Lübeck: { name: 'The Senate of Lübeck', price: 12_000, base: 0.45 },
  Holstein: { name: 'The Danish chancellery', price: 30_000, base: 0.1 },
  Mecklenburg: { name: 'The Mecklenburg estates', price: 20_000, base: 0.15 },
  'Hesse-Kassel': { name: 'The Elector\'s government', price: 25_000, base: 0.05 },
  Frankfurt: { name: 'The Senate of Frankfurt', price: 40_000, base: 0.35 },
  'Hesse-Darmstadt': { name: 'The Hessian government', price: 25_000, base: 0.3 },
  Nassau: { name: 'The Duke of Nassau\'s government', price: 18_000, base: 0.1 },
  Bavaria: { name: 'The Bavarian government', price: 60_000, base: 0 },
  Württemberg: { name: 'The Württemberg government', price: 35_000, base: -0.1 },
  Baden: { name: 'The Baden government', price: 35_000, base: -0.1 },
  France: { name: 'The French ministry of works', price: 90_000, base: -0.1 },
  'Alsace-Lorraine': { name: 'The governor in Strasbourg', price: 40_000, base: -0.1 },
  [CUSTOMS_UNION]: { name: 'The Customs Union', price: 150_000, base: 0.2 },
  [REICHSTAG]: { name: 'The Reichstag', price: 220_000, base: 0.2 },
};

export const GERMAN_NEIGHBORS: Record<string, string[]> = {
  Prussia: ['Saxony', 'Thuringian states', 'Anhalt', 'Brunswick', 'Hanover', 'Hesse-Kassel', 'Hesse-Darmstadt', 'Nassau', 'Mecklenburg'],
  Saxony: ['Prussia', 'Thuringian states', 'Bavaria'],
  'Thuringian states': ['Prussia', 'Saxony', 'Hesse-Kassel', 'Bavaria'],
  Anhalt: ['Prussia', 'Brunswick'],
  Brunswick: ['Prussia', 'Hanover', 'Anhalt'],
  Hanover: ['Prussia', 'Brunswick', 'Oldenburg', 'Bremen', 'Hamburg', 'Hesse-Kassel', 'Mecklenburg'],
  Oldenburg: ['Hanover', 'Bremen'],
  Bremen: ['Hanover', 'Oldenburg'],
  Hamburg: ['Hanover', 'Holstein', 'Mecklenburg'],
  Lübeck: ['Holstein', 'Mecklenburg'],
  Holstein: ['Hamburg', 'Lübeck', 'Hanover', 'Mecklenburg'],
  Mecklenburg: ['Prussia', 'Holstein', 'Lübeck', 'Hamburg', 'Hanover'],
  'Hesse-Kassel': ['Prussia', 'Hanover', 'Thuringian states', 'Bavaria', 'Frankfurt', 'Hesse-Darmstadt'],
  Frankfurt: ['Hesse-Kassel', 'Hesse-Darmstadt', 'Nassau'],
  'Hesse-Darmstadt': ['Frankfurt', 'Hesse-Kassel', 'Nassau', 'Prussia', 'Bavaria', 'Baden'],
  Nassau: ['Prussia', 'Frankfurt', 'Hesse-Darmstadt'],
  Bavaria: ['Saxony', 'Thuringian states', 'Hesse-Kassel', 'Hesse-Darmstadt', 'Württemberg', 'Baden'],
  Württemberg: ['Bavaria', 'Baden'],
  Baden: ['Württemberg', 'Hesse-Darmstadt', 'Bavaria', 'France'],
  France: ['Baden', 'Bavaria', 'Prussia', 'Alsace-Lorraine'],
  'Alsace-Lorraine': ['Baden', 'Bavaria', 'Prussia', 'France'],
};

/** A table of governments, cut to those that still stand at a stage of the map. A list of neighbors follows a fallen state to Prussia. */
export function standing<T>(table: Record<string, T>, stage: number): Record<string, T> {
  return Object.fromEntries(Object.entries(table).filter(([k]) => {
    if (k === CUSTOMS_UNION) return stage < 1;
    if (k === REICHSTAG) return stage >= 1;
    if (k === REICHSLAND) return stage >= 2;
    return stage < 1 || !ANNEXED[k];
  }));
}

/** Who borders whom at a stage of the map. */
export function neighborsAt(stage: number): Record<string, string[]> {
  const now = (s: string) => (stage >= 1 ? ANNEXED[s] ?? s : s);
  const out: Record<string, Set<string>> = {};
  for (const [k, list] of Object.entries(GERMAN_NEIGHBORS)) {
    if (stage < 2 && k === REICHSLAND) continue;
    for (const n of list) {
      if (now(n) === now(k) || (stage < 2 && n === REICHSLAND)) continue;
      (out[now(k)] ??= new Set()).add(now(n));
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
}

/** The men a concession has to get past. Invented, as the American and the British ones are. */
export const GERMAN_OFFICIALS: [string, [string, Temper], [string, Temper], [string, Temper]][] = [
  ['Prussia', ['Count von Wedelstedt', 'principled'], ['Privy Councilor von Rabenau', 'ambitious'], ['Councilor Mellin', 'venal']],
  ['Saxony', ['Baron von Zehren', 'ambitious'], ['Privy Councilor Kunze', 'principled'], ['Councilor Hübner', 'venal']],
  ['Thuringian states', ['Minister von Wangen', 'ambitious'], ['Chamberlain von Witzthal', 'venal'], ['Councilor Trautvetter', 'principled']],
  ['Anhalt', ['Minister von Plötzkau', 'ambitious'], ['Chamber Councilor Sintenis', 'venal'], ['Councilor Behr', 'venal']],
  ['Brunswick', ['Minister von Schleinburg', 'principled'], ['Finance Director Amsberger', 'ambitious'], ['Councilor Uhde', 'venal']],
  ['Hanover', ['Count von Bennigsburg', 'ambitious'], ['Baron von Hammerstedt', 'principled'], ['Councilor Lüderitz', 'venal']],
  ['Oldenburg', ['Minister von Berghorn', 'principled'], ['Councilor Janssen', 'ambitious'], ['Councilor Tappen', 'venal']],
  ['Bremen', ['Burgomaster Meinertz', 'ambitious'], ['Senator Duckstein', 'ambitious'], ['Senator Lahusen', 'venal']],
  ['Hamburg', ['Burgomaster Bartelsen', 'principled'], ['Senator Merkens', 'ambitious'], ['Syndic Kauffmann', 'venal']],
  ['Lübeck', ['Burgomaster Roeck', 'ambitious'], ['Senator Brehmer', 'ambitious'], ['Senator Plitt', 'venal']],
  ['Holstein', ['Count von Reventhal', 'ambitious'], ['Chamberlain Krogh', 'venal'], ['Councilor Paulsen', 'principled']],
  ['Mecklenburg', ['Minister von Lützeburg', 'principled'], ['Land Marshal von Maltzahn-Rohde', 'venal'], ['Burgomaster Floerke', 'ambitious']],
  ['Hesse-Kassel', ['Minister Hassenfeld', 'venal'], ['Baron von Steinrück', 'ambitious'], ['Councilor Wippermann', 'principled']],
  ['Frankfurt', ['Burgomaster von Heydenberg', 'principled'], ['Senator Souchay', 'ambitious'], ['Senator Bernus', 'venal']],
  ['Hesse-Darmstadt', ['Minister du Thill', 'ambitious'], ['Privy Councilor Zimmermann', 'principled'], ['Councilor Eckhardt', 'venal']],
  ['Nassau', ['Minister von Dungern', 'venal'], ['President Vollpracht', 'ambitious'], ['Councilor Magdeburg', 'principled']],
  ['Bavaria', ['Minister von Abelsdorf', 'ambitious'], ['Baron von Giesenau', 'principled'], ['Councilor Schierlinger', 'venal']],
  ['Württemberg', ['Minister von Schlayerbach', 'principled'], ['Finance Councilor Knappen', 'ambitious'], ['Councilor Etzel', 'venal']],
  ['Baden', ['Minister von Blittersheim', 'ambitious'], ['Baron von Boeckh', 'principled'], ['Councilor Nebenius-Roth', 'venal']],
  ['Alsace-Lorraine', ['Governor von Bismarck-Bohlen', 'principled'], ['President von Kühlwetter', 'ambitious'], ['Councilor Mebes', 'principled']],
  ['France', ['The Minister of Public Works', 'ambitious'], ['The Prefect at Strasbourg', 'venal'], ['The Inspector of Bridges', 'principled']],
];

export const GERMAN_TITLES: Record<Office, string> = {
  governor: 'Minister of the crown',
  speaker: 'Finance ministry',
  chairman: 'Railroad commissioner',
};

const NOTHING: BillSpec = { title: 'Land grants', blurb: 'Not in Germany.', ifPassed: 'Nothing.', from: 9999, good: true, start: 0, lobby: [] };

/** What comes before the governments of the Customs Union, and before the railroads' own union that met beside it. */
export const GERMAN_BILLS: Record<BillId, BillSpec> = {
  tariff: {
    title: 'A lower duty on English rails',
    blurb: 'English rails still come in cheaper than German ones, and the Rhenish ironmasters want the duty kept where it is.',
    ifPassed: 'New track costs 7% less.',
    from: 1845, good: true, start: -0.15,
    lobby: [{ who: 'The Rhenish and Silesian ironmasters', push: -0.03 }, { who: 'The Prussian railroad companies', push: 0.02 }],
  },
  landGrants: NOTHING,
  mail: {
    title: 'Fair pay for carrying the mails',
    blurb: 'The Prussian law of 1838 makes a railroad carry the mails for nothing. The companies want paying for more than a sack.',
    ifPassed: 'The post offices pay each of your roads ℳ30 a mile a month.',
    from: 1847, good: true, start: -0.05,
    lobby: [{ who: 'The Prussian Postmaster General', push: -0.02 }, { who: 'The union of railroad companies', push: 0.02 }],
  },
  resumption: {
    title: 'A common silver coinage',
    blurb: 'Thalers in the north, guldens in the south, and a money changer at every frontier. A treaty would tie them together at a fixed rate, and foreign bankers would like it.',
    ifPassed: 'Your bonds sell for a little more, at interest a quarter point lower.',
    from: 1854, good: true, start: 0,
    lobby: [{ who: 'The money changers of Frankfurt', push: -0.015 }, { who: 'The Prussian Bank', push: 0.02 }],
  },
  safety: {
    title: 'Uniform signals and couplings',
    blurb: 'Every company has its own lamps, buffers and rule book, and the wagons run through all of them. The engineers have drawn up one set for the whole of Germany.',
    ifPassed: 'Running costs rise 3% on every road.',
    from: 1850, good: false, start: -0.05,
    lobby: [{ who: 'The railroad engineers', push: 0.025 }, { who: 'The railroad directors', push: -0.02 }],
  },
  interstate: {
    title: 'The one-pfennig coal rate',
    blurb: 'Berlin burns English coal because Silesian coal costs too much to carry. The mines want it hauled at a pfennig the hundredweight for each mile, and the ministers are listening.',
    ifPassed: 'No road may charge more than 95% of the tariff, anywhere.',
    from: 1859, good: false, start: 0,
    lobby: [{ who: 'The Silesian and Westphalian mines', push: 0.03 }, { who: 'The railroad companies', push: -0.02 }],
  },
};

export const GERMAN_MOVES: Record<FederalMove, MoveSpec> = {
  testify: { label: 'Send in a memorandum', cost: 0, push: 0.12, notoriety: 0, exposure: 0, once: true, blurb: 'Free, once a session. From a notorious man it does more harm than good.' },
  press: { label: 'Buy space in the gazettes', cost: 9_000, push: 0.06, notoriety: 0, exposure: 0, blurb: 'Letters and leaders in the Cologne Gazette and the Augsburg Allgemeine. Slow but safe, if the censor is awake.' },
  dinners: { label: 'Dinners for the delegates', cost: 18_000, push: 0.12, notoriety: 1, exposure: 0.03, blurb: 'Rhenish, venison and cigars for the plenipotentiaries. Your agent\'s friends make them go further.' },
  senator: { label: 'Put a councilor on retainer', cost: 65_000, push: 0.3, notoriety: 4, exposure: 0.15, blurb: 'Shares at par and a chair on the board when he retires. For a year he leans every measure your way. If it is revealed, it is a matter for the disciplinary court.' },
  governor: { label: 'See the minister', cost: 25_000, push: 0, notoriety: 2, exposure: 0.08, needs: 'state', once: true, blurb: 'He signs what his sovereign signs.' },
  callIn: { label: 'Call in a favor', cost: 0, push: 0.15, notoriety: 0, exposure: 0, needs: 'iou', blurb: 'A man who owes you speaks up for you, and brings a friend. Each favor is good once.' },
  campaign: { label: 'Have your paper take it up', cost: 7_000, push: 0.15, notoriety: 1, exposure: 0.05, needs: 'press', blurb: 'Your newspaper man runs leaders and letters for a month, at his price and his risk.' },
  amend: { label: 'Have your attorney draft amendments', cost: 4_500, push: 0.08, notoriety: 0, exposure: 0, needs: 'attorney', once: true, blurb: 'Clauses that blunt it. A bad measure passed with his amendments lapses after two years. A better lawyer moves more votes.' },
  dirt: { label: 'Have your detective find something on the chairman', cost: 11_000, push: 0.25, notoriety: 2, exposure: 0.12, needs: 'detective', once: true, blurb: 'A letter, a gaming debt, a dancer in Vienna. He speaks as he is told, and if it comes out, it is blackmail.' },
  gallery: { label: 'Fill the streets outside', cost: 2_200, push: 0.1, notoriety: 3, exposure: 0.1, needs: 'guards', once: true, blurb: 'Your guards and their friends cheer and groan under the windows. The delegates notice, and so do the police.' },
};

/** The men who carry a railroad's business to the ministries. */
export const GERMAN_LOBBYISTS: Partial<Record<LobbyistId, Lobbyist>> = {
  wentzel: {
    id: 'wentzel', name: 'Privy Councilor Wentzel', title: 'The retired councilor',
    blurb: 'Thirty years in the Finance Ministry, and he trained half the men who now sit in it. Papers that he carries in come out again signed.',
    salary: 1_100, agents: 8, network: ['Prussia', CUSTOMS_UNION], reach: 1.1, congress: 1.5, fixer: 1.05, exposure: 0.7,
  },
  brabeck: {
    id: 'brabeck', name: 'Count Brabeck', title: 'The courtier',
    blurb: 'A chamberlain at two courts and a guest at the rest. He hunts with the dukes, owes money to their bankers, and will put in a word for a man who helps with both.',
    salary: 900, agents: 6, network: ['Thuringian states', 'Hanover', 'Brunswick', 'Mecklenburg'], reach: 1.2, congress: 0.9, fixer: 1.1, exposure: 1,
  },
  haller: {
    id: 'haller', name: 'Dr. Haller', title: 'The Frankfurt syndic',
    blurb: 'Counsel to the houses that lend to every throne south of the Main. When he asks a minister for something, the minister thinks of his next loan.',
    salary: 1_000, agents: 6, network: ['Frankfurt', 'Hesse-Darmstadt', 'Hesse-Kassel', 'Nassau', 'Baden', 'Württemberg', 'Bavaria'], reach: 1.2, congress: 0.9, fixer: 1, exposure: 0.8,
  },
  oehme: {
    id: 'oehme', name: 'Professor Oehme', title: 'The honest advocate',
    blurb: 'He sat in the church at Frankfurt in 1848, or means to when there is one. He persuades rather than pays, with statistics, which is slower but safe.',
    salary: 700, agents: 4, network: ['Saxony', CUSTOMS_UNION], reach: 0.85, congress: 1.2, fixer: 0.75, exposure: 0.35,
  },
  spatz: {
    id: 'spatz', name: 'Herr Spatz', title: 'The anteroom man',
    blurb: 'Cheap, willing and not particular. He knows every doorkeeper from Kassel to Schwerin, and sometimes gets caught with his hand in the wrong pocket.',
    salary: 200, agents: 3, network: [], reach: 0.8, congress: 0.5, fixer: 0.95, exposure: 1.8,
  },
};

export const GERMAN_PRESETS: Record<LobbyPreset, { label: string; blurb: string }> = {
  chartered: { label: 'Where your roads run', blurb: 'the governments whose land your roads run through' },
  pending: { label: 'Pending concessions', blurb: 'every government with a concession before it, yours or a rival\'s' },
  expansion: { label: 'Expansion opportunities', blurb: 'the states next door to yours' },
  congress: { get label() { return stageOf() ? 'The Reichstag' : 'The Customs Union'; }, get blurb() { return `the measures before ${nationalBody(stageOf())}`; } },
};

/** The errands as they were run in a ministry's anterooms. */
export const GERMAN_WORDS: Partial<Record<ProjectKind, { label: string; blurb: string }>> = {
  passCharter: { label: 'Hurry your concession through', blurb: 'The file goes to the top of the pile, with something in it for each man who handles it.' },
  blockCharter: { label: 'Lose a rival\'s file', blurb: 'Doubts are raised, opinions are sought, and the rival concession is refused.' },
  buyJudges: { label: 'Square the magistrates', blurb: 'For two years warrants are hard to swear out against you there, and suits go your way.' },
  stallGranger: { label: 'Bury the rates decree', blurb: 'The decree to cut your fares and rates stays in a drawer for a year.' },
  repealGranger: { label: 'Repeal the rates decree', blurb: 'The government takes back the decree on rates. It costs a great deal.' },
  dropWarrant: { label: 'Have the prosecution dropped', blurb: 'The warrant against you there is quietly withdrawn. Contempt of court is beyond him.' },
  aidBonds: { label: 'Win over the towns', blurb: 'For a year and a half the towns on your new lines there take more of your shares.' },
  aidAct: { label: 'Win an interest guarantee', blurb: 'For five years the state backs every new mile built in it with money, yours and your rivals\' alike. A friendly government grants it more readily.' },
  rightOfWay: { label: 'Speed the expropriation', blurb: 'For two years the land for new lines into or out of the state costs 8% less.' },
  taxRelief: { label: 'Win relief from the tax', blurb: 'A year of tax rebates on every mile of your track there.' },
  smearRival: { label: 'Plant stories against your rivals', blurb: 'The papers there turn on your rivals, and their concessions lose ground for a year.' },
  buyVotes: { label: 'Buy votes on a measure', get blurb() { return `He buys ${stageOf() ? 'deputies' : 'delegates'} to swing a measure before ${nationalBody(stageOf())} your way.`; } },
};

/** Whether a government sits without a chamber that elections could change. */
export const noChamber = (body: string, year: number): boolean => body !== REICHSTAG && (body !== 'Prussia' || year < 1849);

/** When the Reichstag was chosen: the North German one twice, and the Empire's first (eventsGermany.ts has the news of them). */
export const REICHSTAG_ELECTIONS: readonly (readonly [number, number])[] = [[1867, 2], [1867, 8], [1871, 3], [1874, 1], [1877, 1], [1878, 7], [1881, 10], [1884, 10], [1887, 2], [1890, 2], [1893, 6], [1898, 6], [1903, 6], [1907, 1], [1912, 1]];

/** When Prussia chose its deputies, with a word on each. */
export const PRUSSIAN_ELECTIONS: { year: number; month: number; note: string }[] = [
  { year: 1849, month: 1, note: 'Every grown man has voted, for the last time in a long while. The right and the left are nearly even.' },
  { year: 1849, month: 7, note: 'The votes are weighted now by the taxes a man pays, so that a landowner counts for as much as a village. The Democrats stay at home.' },
  { year: 1852, month: 10, note: 'The district officials have told the voters what is wanted, and the voters have obliged.' },
  { year: 1855, month: 10, note: 'So many district officials are returned that Berlin calls it the chamber of councilors.' },
  { year: 1858, month: 11, note: 'The Prince Regent talks of moral conquests in Germany, and the liberals come back in strength. The papers call it the New Era.' },
  { year: 1861, month: 12, note: 'A new party that calls itself Progress is the largest in the chamber at its first election, and it does not like the army bill.' },
  { year: 1862, month: 5, note: 'The King dissolved the chamber over the army, and the voters have sent him a worse one.' },
  { year: 1863, month: 10, note: 'Herr von Bismarck governs without a budget, and two members in three are now against him.' },
  { year: 1866, month: 7, note: 'They voted on the day of Königgrätz, before the news of it came in. The Conservatives gain a hundred seats and the Progress men lose half of theirs.' },
  { year: 1867, month: 11, note: 'The provinces taken last year vote for the first time. The National Liberals, who have made their peace with Bismarck, are the party to be seen with.' },
  { year: 1870, month: 11, note: 'Half the voters are in France. The Catholics have formed a party of their own, and call it the Center.' },
  { year: 1873, month: 11, note: 'The Conservatives are cut to pieces over the Church laws, and the National Liberals have nearly half the chamber. The Center gains too. Nobody has campaigned on the price of shares.' },
  { year: 1876, month: 10, note: 'Little changes. The Conservatives have a new party and a new program, and the men of iron and rye are heard talking to each other.' },
  { year: 1879, month: 10, note: 'The National Liberals lose seventy seats, and the Conservatives, who like the tariff and do not mind buying railroads, take most of them.' },
  { year: 1882, month: 10, note: 'The Conservatives gain a little more. The liberals who broke with Bismarck over the tariff sit by themselves now.' },
  { year: 1885, month: 11, note: 'The Conservatives are the largest party by far, and the new Free-minded party, Bismarck\'s least favorite, comes back smaller.' },
  { year: 1888, month: 11, note: 'It is the first election under the young Emperor, and the last for three years. The voters now sit for five years at a time, and little changes.' },
  { year: 1893, month: 11, note: 'The Conservatives come back stronger than ever, angry about cheap Russian rye. The Free-minded party split in the spring, and both halves are smaller for it.' },
  { year: 1898, month: 11, note: 'Hardly a seat changes hands. The Conservatives hold the East, the Center holds the West, and the Emperor holds speeches.' },
  { year: 1903, month: 11, note: 'The Socialists ask for votes for the first time. In some Berlin wards one rich man chooses as many electors as a thousand workmen, and they win nothing.' },
  { year: 1908, month: 6, note: 'Seven Socialists have got in, three-class voting and all. The Conservatives have a hundred and fifty, and find seven too many.' },
  { year: 1913, month: 6, note: 'It is the last Prussian chamber chosen by the taxes a man pays, though nobody knows it. The Conservatives are the largest party, as they have been for thirty years.' },
];
