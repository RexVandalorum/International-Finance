// What sort of man a plunger is. The style says what game he plays; the temper
// says how he plays it: how much he stakes, how soon he takes a profit or cuts
// a loss, how often he gets up an operation, whether he is found out, whether he
// sells his partners out, what he spends, whether he forgets a wrong, and how
// often the papers hear from him. The men of history have the tempers, the
// sayings and the quirks the Street knew them by.

import { JAPANESE_ORIGINS } from './japaneseWords';
import { type Nation } from './era';
import type { SpecStyle } from './speculators';

export type Temper = 'bold' | 'cautious' | 'stubborn' | 'flash' | 'silent' | 'braggart' | 'vengeful' | 'pious' | 'nervous';

export interface TemperSpec {
  label: string;
  /** What it does, for the tooltip. */
  tip: string;
  /** How much of his cash he puts into one thing, against the ordinary man. */
  budget: number;
  /** How far a profit must run before he takes it. */
  profit: number;
  /** How far a loss may run before he cuts it. */
  stop: number;
  /** How often he starts an operation. */
  ops: number;
  /** How likely the papers are to find him out. */
  exposed: number;
  /** How likely he is to sell out ahead of his partners. */
  betray: number;
  /** What he spends of his cash each month, on living. */
  spend: number;
  /** How often the papers hear from him. */
  talk: number;
}

export const TEMPERS: Record<Temper, TemperSpec> = {
  bold: { label: 'Bold', tip: 'Stakes half again what other men do and gets up operations often. His swings are bigger both ways.', budget: 1.6, profit: 1.3, stop: 1.2, ops: 1.5, exposed: 1.2, betray: 1, spend: 0, talk: 1 },
  cautious: { label: 'Cautious', tip: 'Stakes little, takes a profit early and cuts a loss quickly. Seldom found out, seldom ruined.', budget: 0.6, profit: 0.6, stop: 0.6, ops: 0.7, exposed: 0.7, betray: 0.6, spend: 0, talk: 0.7 },
  stubborn: { label: 'Stubborn', tip: 'Will not sell at a loss, and rides a turn in the market rather than admit it.', budget: 1, profit: 1.2, stop: 2, ops: 1, exposed: 1, betray: 1, spend: 0, talk: 1 },
  flash: { label: 'Flash', tip: 'Lives high on horses, yachts, balls and the opera. Spends a little of his stake every month and plays big.', budget: 1.3, profit: 1.1, stop: 1, ops: 1.2, exposed: 1, betray: 1, spend: 0.006, talk: 1.6 },
  silent: { label: 'Silent', tip: 'Says nothing to anybody. Hard for the papers to find out, and seldom in the news.', budget: 1, profit: 1, stop: 1, ops: 1, exposed: 0.35, betray: 1, spend: 0, talk: 0.2 },
  braggart: { label: 'Talker', tip: 'Tells anyone who will listen what he holds. Often in the papers, and easily found out.', budget: 1.1, profit: 1, stop: 1, ops: 1.1, exposed: 2, betray: 1, spend: 0.002, talk: 3 },
  vengeful: { label: 'Vengeful', tip: 'Never forgets a man who costs him money. Cross him and he goes after what you hold, and will not ask you into a pool.', budget: 1.1, profit: 1, stop: 1, ops: 1.2, exposed: 1, betray: 1.3, spend: 0, talk: 1 },
  pious: { label: 'Pious', tip: 'Prays on Sunday and sells his partners out on Monday. Twice as likely to sell a pool out from under you.', budget: 1, profit: 0.9, stop: 1, ops: 1, exposed: 0.8, betray: 2, spend: 0, talk: 1.2 },
  nervous: { label: 'Nervous', tip: 'Sells at the first bad rumor. Quick out of a falling market, and seldom in a corner.', budget: 0.8, profit: 0.7, stop: 0.45, ops: 0.6, exposed: 1, betray: 1, spend: 0, talk: 0.8 },
};

export const TEMPER_LIST = Object.keys(TEMPERS) as Temper[];

/** A man of the period, in the years he worked the Street. */
export interface Figure {
  /** A short id: his photograph, when there is one, is plungers/<key>.jpg. */
  key: string;
  name: string;
  style: SpecStyle;
  temper: Temper;
  from: number;
  to: number;
  cash: number;
  note: string;
  /** When history says he fails, or leaves the Street. */
  fails?: [number, number];
  /** What the papers say when he does. */
  failText?: string;
  /** Carried out before his time, he comes back after this many months, his debts paid. */
  comeback?: number;
  /** What the papers say when he is back. */
  backText?: string;
  /** A man he would gladly ruin, if he is on the Street. */
  rival?: string;
  /** Once, when a squeeze has him, he delivers in converted bonds instead of buying. */
  converts?: boolean;
  /** A photograph of him in the barons' gallery, when one is there already. */
  photo?: string;
  /** What the papers hear from him. */
  sayings: string[];
}

/** Men of the New York Street, in the years they worked it. */
export const NEW_YORK: Figure[] = [
  {
    key: 'jacob-little', name: 'Jacob Little', style: 'bear', temper: 'stubborn', from: 1835, to: 1857, cash: 400_000, fails: [1857, 10], comeback: 18, converts: true,
    note: 'The Great Bear of Wall Street. He sells seller-sixty what he has not got, has failed and paid every debt in full, and once broke a corner in Erie by delivering shares converted from its bonds.',
    backText: 'Jacob Little is back on the Street. He has paid every creditor in full, and his paper is as good as ever.',
    sayings: [
      'Jacob Little sells seller-sixty again, selling shares he has not got, to deliver in sixty days, at prices he means to see lower.',
      'Jacob Little walks the Street alone, thin and stooped, and the brokers stand aside for him.',
      'Jacob Little says a man who will not go short is only half a speculator.',
    ],
  },
  {
    key: 'addison-jerome', name: 'Addison Jerome', style: 'pool', temper: 'bold', from: 1850, to: 1857, cash: 300_000, fails: [1857, 9],
    failText: 'Addison Jerome fails. His pool in the western roads was sold out from under him in the panic, and the Napoleon of the Public Board is a broken man.',
    note: 'The Napoleon of the Public Board, who runs pools in Michigan Southern with half the Board behind him.',
    sayings: [
      'Addison Jerome holds court at the Public Board, where they call him its Napoleon.',
      'Addison Jerome says the western roads will double, and half the Public Board believes him.',
    ],
  },
  {
    key: 'leonard-jerome', name: 'Leonard Jerome', style: 'trend', temper: 'flash', from: 1850, to: 1873, cash: 500_000, comeback: 24,
    note: 'Addison\'s brother, a bull on everything, with a yacht, a racecourse, a box at the opera and a share of the Times. He makes and loses a fortune every few years.',
    backText: 'Leonard Jerome is back on the Street with a new fortune, and the old house on Madison Square is lit again.',
    sayings: [
      'Leonard Jerome gives a ball on Madison Square. The fountains run with champagne and eau de Cologne.',
      'Leonard Jerome\'s horses take the purse, and he buys another four-in-hand on the strength of it.',
      'Leonard Jerome is building a racecourse in Westchester, and asks his brokers to buy him something to pay for it.',
    ],
  },
  {
    key: 'henry-keep', name: 'Henry Keep', style: 'pool', temper: 'silent', from: 1855, to: 1869, cash: 400_000, rival: 'Addison Jerome',
    note: 'Henry Keep the Silent, a poorhouse boy who gets up pools in the western roads and never says what he is doing. He has no love for Addison Jerome.',
    sayings: [
      'Henry Keep says nothing, as usual. The Street watches what he buys instead.',
      'Henry Keep was a poorhouse boy, and it is said he still counts every cent twice.',
    ],
  },
  {
    key: 'william-travers', name: 'William R. Travers', style: 'floor', temper: 'cautious', from: 1853, to: 1880, cash: 150_000,
    note: 'The wit of the Board. He stammers, he founded a racecourse at Saratoga, and he is never wrong for long.',
    sayings: [
      'Asked why he stammers more in New York than in Baltimore, William R. Travers says, "B-b-bigger place."',
      'Shown the brokers\' yachts at Newport, William R. Travers asks, "And wh-where are the customers\' yachts?"',
      'William R. Travers says a plunger is a man who buys what he cannot afford from a man who does not own it.',
    ],
  },
  {
    key: 'anthony-morse', name: 'Anthony W. Morse', style: 'trend', temper: 'bold', from: 1862, to: 1864, cash: 250_000, fails: [1864, 4],
    failText: 'Anthony W. Morse fails. The young Napoleon bought everything on margin, the bull market turned, and his brokers sell him out in an afternoon.',
    note: 'The young Napoleon of the war-time bull market, buying everything on margin with a crowd at his heels.',
    sayings: [
      'Anthony W. Morse buys Fort Wayne on margin, and a crowd of clerks buys it after him.',
      'They call Anthony W. Morse the young Napoleon. He has not yet had a Waterloo.',
    ],
  },
  {
    key: 'daniel-drew', name: 'Daniel Drew', style: 'raider', temper: 'pious', from: 1844, to: 1876, cash: 1_000_000, fails: [1876, 3], photo: 'drew',
    failText: 'Daniel Drew fails, an old man short of everything in a rising market. He says the Lord\'s will be done.',
    note: 'Uncle Daniel, a cattle drover turned broker. He sells short, sings hymns, endows a seminary, and sells his partners out.',
    sayings: [
      '"He that sells what isn\'t his\'n must buy it back or go to prison," says Daniel Drew, and goes on selling.',
      'Daniel Drew, asked about his shorts, answers with a hymn.',
      'Daniel Drew gives another chapel to his seminary, and the Street wonders whose money paid for it.',
    ],
  },
  {
    key: 'addison-cammack', name: 'Addison Cammack', style: 'bear', temper: 'cautious', from: 1866, to: 1900, cash: 350_000,
    note: 'A Kentuckian who made his money running cotton through the blockade. A patient bear who waits for the bulls to tire.',
    sayings: [
      'Addison Cammack waits for the bulls to tire. He never sells into good news, he says, only after it.',
      'Addison Cammack sits in his office with the railroad reports, and sells short whatever he finds in them.',
    ],
  },
  {
    key: 'rufus-hatch', name: 'Rufus Hatch', style: 'trend', temper: 'braggart', from: 1864, to: 1884, cash: 300_000,
    note: 'Uncle Rufus, a Chicago grain man turned bull, whose weekly circular tells the whole country what he thinks.',
    sayings: [
      'Rufus Hatch\'s weekly circular says the bulls have it, and prints which roads he holds.',
      'Rufus Hatch tells a reporter he has never sold the country short and never will.',
    ],
  },
  {
    key: 'charles-woerishoffer', name: 'Charles F. Woerishoffer', style: 'raider', temper: 'vengeful', from: 1876, to: 1886, cash: 500_000, fails: [1886, 5],
    failText: 'Charles F. Woerishoffer dies in his forties, and his brokers close his book. The bulls breathe easier.',
    note: 'A German who came over with nothing and became the greatest bear of his day. He breaks the roads he thinks are rotten, and the men who run them.',
    sayings: [
      'Charles F. Woerishoffer says a rotten road is a short sale waiting to happen.',
      'Charles F. Woerishoffer is selling again, and the bulls of the western roads look over their shoulders.',
    ],
  },
  {
    key: 'james-keene', name: 'James R. Keene', style: 'pool', temper: 'bold', from: 1877, to: 1913, cash: 1_500_000, comeback: 24,
    note: 'The Silver Fox, who made millions in Comstock shares in San Francisco and came east to try the big board. The best manipulator of a stock alive.',
    backText: 'James R. Keene is back on the Street. The Silver Fox has made another fortune.',
    sayings: [
      'James R. Keene says the East is a slow market, and he means to wake it up.',
      'James R. Keene runs a stock up on his own tape and sells it to the men who believe it. They call him the Silver Fox.',
    ],
  },
];

export const figureOf = (name: string): Figure | undefined => NEW_YORK.find((f) => f.name === name);

// ---- The invented men ----

const ORIGIN_US = [
  'A Vermont schoolmaster who gave up the slates', 'A Nantucket whaling captain ashore for good', 'A Connecticut clock peddler', 'A Hudson River steamboat clerk',
  'An Ohio pork packer', 'A Kentucky horse trader', 'A Boston lawyer who gave up the law', 'A dry-goods clerk from Pearl Street', 'A Baltimore flour merchant',
  'A minister\'s son from Maine', 'A lottery-office keeper', 'The cashier of a country bank, who left it in a hurry', 'An Erie Canal contractor', 'A Philadelphia auctioneer',
];
const ORIGIN_UK = [
  'A Manchester cotton broker', 'A half-pay officer', 'A Yorkshire wool-stapler', 'A country parson\'s son', 'A Lombard Street bill broker',
  'A retired East India captain', 'A Liverpool corn factor', 'A solicitor from Leeds', 'A Bristol sugar merchant', 'A former actor of Drury Lane',
];
const ORIGIN_DE = [
  'A cashiered hussar', 'A Danzig grain merchant', 'A Bremen tobacco importer', 'A Silesian linen dealer whose looms stopped', 'A pastor\'s son from the Mark',
  'A lottery collector from Magdeburg', 'A privy counselor retired in a hurry', 'A Leipzig bookseller', 'A Pomeranian squire with one estate left', 'A Cologne sugar boiler',
  'An actor from the Royal Theater', 'A Frankfurt money changer', 'A Bavarian brewer', 'A clerk of the Royal Bank, who left it at night',
];

const HABIT: Record<Temper, string> = {
  bold: 'who plays for the whole pot',
  cautious: 'who counts his profit before he takes it, and takes it early',
  stubborn: 'who has never in his life sold at a loss',
  flash: 'with a coach and four and a taste for champagne',
  silent: 'who says nothing to anybody',
  braggart: 'who tells every room what he holds',
  vengeful: 'who keeps a list of the men who have crossed him',
  pious: 'who teaches Sunday school',
  nervous: 'who sleeps badly and sells at a rumor',
};

const HABIT_JP: Partial<Record<Temper, string>> = { flash: 'with a rickshaw man in livery and a taste for champagne', pious: 'who goes to the temple before the Exchange opens' };

/** A line on where an invented man comes from and what he is like. */
export function inventedBio(temper: Temper, draw: number, nation: Nation): string {
  const list = nation === 'gb' ? ORIGIN_UK : nation === 'de' ? ORIGIN_DE : nation === 'jp' ? JAPANESE_ORIGINS : ORIGIN_US;
  return `${list[Math.floor(draw * list.length) % list.length]!}, ${(nation === 'jp' && HABIT_JP[temper]) || HABIT[temper]}.`;
}

/** What the papers hear from an invented man, by his temper. {n} is his name. */
const TALK: Record<Temper, string[]> = {
  bold: ['{n} says a man who waits for a sure thing dies poor.', '{n} doubles his line and tells his broker to keep buying.'],
  cautious: ['{n} takes his profit early again. Nobody ever went broke doing it, he says.', '{n} sits out the week. He does not like the look of the market.'],
  stubborn: ['{n} will not sell at a loss. The market will come round to him, he says.', '{n} has been wrong for a month and means to go on being wrong until he is right.'],
  flash: ['{n} buys a pair of trotters and a box at the opera.', '{n} gives a supper for two hundred at {club}, and the Street wonders who is paying.'],
  silent: ['{n} is seen at the Exchange every day and heard by no one.', 'Nobody knows what {n} holds. Nobody has ever known.'],
  braggart: ['{n} tells the whole of {club} what he is buying and why.', '{n} gives a reporter the names of three roads that will double by spring.'],
  vengeful: ['{n} has not forgotten a man who sold him a bad stock ten years ago.', '{n} says he settles every account in the end.'],
  pious: ['{n} gives a new organ to his church, and sells short on Monday morning.', '{n} quotes Scripture on the floor of the Exchange.'],
  nervous: ['{n} sold everything on a rumor yesterday, and is buying it back today.', '{n} has heard something, and will not say what, and is selling.'],
};

const TALK_JP: Partial<Record<Temper, string[]>> = {
  flash: ['{n} buys a wrestler a new apron, with his own name on it in gold.', '{n} gives a supper for two hundred at {club}, and Kabutocho wonders who is paying.'],
  pious: ['{n} gives a stone lantern to the Toranomon shrine, and sells short the next morning.', '{n} has had his fortune told at Asakusa, and is buying.'],
};

/** What a vengeful man says when you are on his list. */
export const GRUDGE_TALK = ['{n} has not forgotten what you cost him, and is selling whatever you hold.', '{n} tells his friends he will see you broken.'];

export function talkLine(temper: Temper, draw: number, name: string, nation: Nation, grudge = false): string {
  const list = grudge ? GRUDGE_TALK : (nation === 'jp' && TALK_JP[temper]) || TALK[temper];
  return list[Math.floor(draw * list.length) % list.length]!
    .replace('{n}', name)
    .replace('{club}', nation === 'gb' ? 'the coffee-houses of Capel Court' : nation === 'de' ? 'Kranzler\'s on the Linden' : nation === 'jp' ? 'the Yaozen' : 'Delmonico\'s');
}
