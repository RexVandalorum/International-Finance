import { foundingCostAt, foundWorks } from './industry';
import { INSTRUMENTS, ofScenario, exchangeOf } from './exchange';
import { hash } from './executives';
import { sellAssets } from './legal';
import type { RailGameState, RailNews } from './railGame';
import { coin, localSums } from './money';
import { eraOf, inNation, isGermany, isBritain, isInterest, isSouth, nationOf, onEra, refill, isJapan, isWorldMap } from './era';
import { landIndex, lotRoom } from './townLots';
import { worldOf, PAR } from './railGame';
import { fortuneScale, roundFortune } from './fortune';
import { BACKGROUND_FX, baronFlag, baronFx } from './baronFx';
import { PLAYER } from './control';
import { charterBodies } from './shellFounding';

// Where your money came from. A baron of your own making is an heir, an
// agent for other men's capital, a war contractor, a railroad contractor, an
// inventor living on his patent, a clerk who saved, a curb broker or a
// speculator, and each start brings its own money, its own advantage and its
// own people to answer to. Other men's capital must earn its return every
// quarter and can be called home.

export type BackgroundId = 'heir' | 'consortium' | 'foreign' | 'profiteer' | 'contractor' | 'inventor' | 'clerk' | 'broker' | 'speculator' | 'planter' | 'northerner' | 'rhinelander' | 'berlinBanker' | 'junker' | 'financier' | 'promoter' | 'daimyo' | 'edoMerchant' | 'cottonMan';

export interface Background {
  id: BackgroundId;
  label: string;
  /** Ready money at the start. */
  cash: number;
  /** Of that, what belongs to backers and must be answered for. */
  backed?: number;
  /** What the backers take a year on their capital. */
  rate?: number;
  /** Who the backers are. */
  backers?: string;
  money: string;
  edge: string;
  catch: string;
  cast: string;
}

// The three starts of Japan, in the Tokyo and Osaka of 1881.
const JAPANESE_STARTS = {
  daimyo: {
    id: 'daimyo', label: 'Former Lord', cash: 40_000,
    money: '¥40,000 in hand, and government bonds with a face of ¥400,000, which are what your province was turned into.',
    edge: 'You were a daimyo. You start with standing in society, the governors have not forgotten it, and the Peers\' Bank lends you a third more on your note, a point cheaper.',
    catch: 'Your fortune pays seven percent and cannot be spent. The bonds sell at two thirds of their face, and a lord\'s house costs half as much again to keep.',
    cast: 'A chief steward who has kept the books for three generations, three hundred former retainers who need work, and Prince Iwakura, who has ideas about your bonds.',
  },
  edoMerchant: {
    id: 'edoMerchant', label: 'Nihonbashi Merchant', cash: 260_000,
    money: '¥260,000, from two centuries of cloth, exchange and lending in Nihonbashi.',
    edge: 'You have a house bank and a name that is older than the government. Your roads borrow half a point cheaper, and bankers lend you a third more.',
    catch: 'You paid the shogun\'s bills once, and the men of Satsuma and Choshu remember it. Your lobbyist moves a fifth fewer votes.',
    cast: 'A head clerk who joined the house at eleven, a mother who counts the lamps, and a family rule book that says nothing about railroads.',
  },
  cottonMan: {
    id: 'cottonMan', label: 'Osaka Cotton Man', cash: 160_000,
    money: '¥160,000, and a cotton mill of your own at work in Osaka.',
    edge: 'The mill pays from the first month, and it is a customer for any line that reaches it. The Osaka houses take your shares on your word, and your own shareholders stand by you.',
    catch: 'Tokyo thinks an Osaka man a shopkeeper. Bankers want half a point more on your note, and your lobbyist moves a tenth fewer votes.',
    cast: 'An engineer just back from Manchester, a partner in the yarn trade, and forty girls from the country who have never seen a machine.',
  },
} satisfies Partial<Record<BackgroundId, Background>>;

export const BACKGROUNDS: Record<BackgroundId, Background> = {
  ...JAPANESE_STARTS,
  heir: {
    id: 'heir', label: 'Old Money Heir', cash: 1_500_000,
    money: '$1,500,000 of your own, and $4,000 a month from the family trust.',
    edge: 'An old name. You start with standing in society, and bankers lend you more, a point cheaper.',
    catch: 'The family objects to scandal. A bad name stops the trust, and a worse one costs you your standing.',
    cast: 'Your widowed mother, a cousin who sits on boards, and the family lawyer.',
  },
  consortium: {
    id: 'consortium', label: 'Consortium Agent', cash: 4_000_000, backed: 3_600_000, rate: 0.07, backers: 'the syndicate',
    money: '$4,000,000 in hand, of which $3,600,000 belongs to four backers.',
    edge: 'Big purchases from the first day.',
    catch: 'The backers take 7% a year, paid each quarter. Miss two payments and they call their capital and sell you up to get it.',
    cast: 'Four backers, each with his own stake, and one who thinks he could do your work better.',
  },
  foreign: {
    id: 'foreign', label: 'Foreign Banker\'s Agent', cash: 2_500_000, backed: 2_200_000, rate: 0.05, backers: 'the London house',
    money: '$2,500,000 in hand, of which $2,200,000 is the London house\'s.',
    edge: 'European buyers for your bonds. Your roads borrow three quarters of a point cheaper.',
    catch: 'London takes 5% a year and wants no scandal. A bad name and the house calls its money home. Congress and the press distrust foreign gold, so your lobbyist moves fewer votes.',
    cast: 'The London house and its New York partner.',
  },
  profiteer: {
    id: 'profiteer', label: 'War Profiteer', cash: 800_000,
    money: '$800,000, made on army contracts.',
    edge: 'Friends in Washington and the state capitals. Your lobbyist moves a quarter more votes.',
    catch: 'The shoddy blankets are remembered. You start talked about, and your name never quite comes clean.',
    cast: 'A quartermaster who knows what you sold, and a senator who knows what you paid.',
  },
  contractor: {
    id: 'contractor', label: 'Railroad Contractor', cash: 600_000,
    money: '$600,000, made grading and laying track for other men\'s railroads.',
    edge: 'Your old crews and suppliers build for you. New track and line upgrades cost 10% less.',
    catch: 'The padded estimates are remembered. You start a little talked about, and shareholders watch you at the annual meetings.',
    cast: 'Your old foreman, an iron dealer who gives you credit, and a road whose directors say you robbed them.',
  },
  inventor: {
    id: 'inventor', label: 'Inventor', cash: 200_000,
    money: '$200,000 from selling rights to your patent, and $5,000 a month in royalties.',
    edge: 'Royalties on your patent. $5,000 a month, every month, until it runs out after seventeen years.',
    catch: 'Bankers lend on property, not on ideas. Half as much on your note.',
    cast: 'Your patent lawyer, the shop that makes your invention, and a rival who swears he thought of it first.',
  },
  clerk: {
    id: 'clerk', label: 'Self-Made Clerk', cash: 150_000,
    money: '$150,000. Your savings, and $50,000 of it lent by your old employer, who will not call it.',
    edge: 'You know where a railroad wastes money. Running costs on your roads 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth $500,000.',
    cast: 'Your old employer, a banker who likes you, and a rival clerk who does not.',
  },
  broker: {
    id: 'broker', label: 'Curb Broker', cash: 350_000,
    money: '$350,000, made buying and selling for other men on the curb and keeping a little of every trade for yourself.',
    edge: 'You know the Street. Every purchase and sale of shares goes a quarter point better for you, and your broker lends on 15% down instead of a fifth.',
    catch: 'Bankers take you for a gambler\'s clerk. They lend a fifth less on your note, and a point more costly.',
    cast: 'Your old partner on the curb, and a customer who lost money on your advice.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 700_000,
    money: '$700,000, won on the gold room floor.',
    edge: 'You trade at the inside price. Every purchase and sale of shares goes half a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly. Less on your note, and two points more costly.',
    cast: 'Your broker, and the men you took the money from.',
  },
  // The two starts of the Reconstruction South, offered only there.
  planter: {
    id: 'planter', label: 'Planter-Promoter', cash: 100_000,
    money: '$100,000 in cash, and town lots worth about $250,000 in and around your home town.',
    edge: 'Your county knows you. Your lobbyist moves a fifth more votes, and your land rises when the railroad comes.',
    catch: 'Land is not money, and no Northern banker lends much on a rebel\'s note. Half as much, and a point more costly.',
    cast: 'Your mother on what is left of the place, the cotton factor who carried you through the war, and the freedmen who work your land on shares and mean to be paid.',
  },
  northerner: {
    id: 'northerner', label: 'Northern Capitalist', cash: 1_200_000,
    money: '$1,200,000 of your own, made in Boston and New York in the war years.',
    edge: 'Northern buyers know your name. Your roads sell bonds half a point cheaper.',
    catch: 'A carpetbagger to every Conservative in the South. Your lobbyist moves a fifth fewer votes.',
    cast: 'A Boston partner who wants his ten percent, a Union general who knows the governor, and a Southern lawyer who knows everyone else.',
  },
  // The three starts of the German states, offered only there. The sums are written in marks, and the books kept in thalers of three.
  rhinelander: {
    id: 'rhinelander', label: 'Rhineland Merchant', cash: 300_000,
    money: 'ℳ900,000 of your own, made in coffee, sugar and cotton on the quay at Cologne.',
    edge: 'You have dined with every banker from Aachen to Elberfeld. Your roads sell bonds half a point cheaper.',
    catch: 'Berlin takes a Rhinelander for a liberal, and is usually right. Your lobbyist moves a fifth fewer votes.',
    cast: 'Your brother at the counting-house, the president of the Cologne chamber of commerce, and a shipper on the Rhine who says you will ruin him.',
  },
  berlinBanker: {
    id: 'berlinBanker', label: 'Berlin Banker', cash: 700_000, backed: 500_000, rate: 0.045, backers: 'the Frankfurt partners',
    money: 'ℳ2,100,000 in hand, of which ℳ1,500,000 belongs to your partners in Frankfurt.',
    edge: 'Your word is good. A banker lends you half as much again on your note, a point cheaper, and your correspondents write you of great events a month before the papers have them.',
    catch: 'Frankfurt takes 4.5% a year, paid each quarter, and wants no scandal. A bad name and the partners call their money home.',
    cast: 'Three partners in Frankfurt, a privy counselor who asks what one ought to buy, and a clerk who has been with the house longer than you have.',
  },
  // The Railway Interest's own two; their words are in INTEREST_BACKGROUNDS.
  financier: { id: 'financier', label: 'City Financier', cash: 450_000, money: '', edge: '', catch: '', cast: '' },
  promoter: { id: 'promoter', label: 'Provincial Promoter', cash: 120_000, money: '', edge: '', catch: '', cast: '' },
  junker: {
    id: 'junker', label: 'Junker', cash: 70_000,
    money: 'ℳ210,000 in cash, and land worth about ℳ600,000 in and around your home town.',
    edge: 'You were at school with half the ministry and you sit with your own kind in the provincial estates, and will in the upper house when there is one. Your lobbyist moves a quarter more votes, your name opens doors, and your land rises when the railroad comes.',
    catch: 'Rye is not money, and the estate is pledged to the land bank already. Half as much on your note, and a point more costly.',
    cast: 'Your mother, who thinks railroads bring strangers, a bailiff who wants a new roof, and six cousins in the Guards.',
  },
};

/** The starts on offer: the South adds its own two. */
const COMMON_IDS: BackgroundId[] = ['heir', 'consortium', 'foreign', 'profiteer', 'contractor', 'inventor', 'clerk', 'broker', 'speculator'];
export const BACKGROUND_IDS: BackgroundId[] = [...COMMON_IDS];
/** What the planter's land is worth at the start, in the backgrounds' own money. */
export const PLANTER_LAND = 250_000;
/** What the Junker's is worth, in thalers. */
export const JUNKER_LAND = 200_000;

// The same starts in the London of 1844, in pounds.
const BRITISH_BACKGROUNDS: Record<BackgroundId, Background> = {
  heir: {
    id: 'heir', label: 'Old Money Heir', cash: 400_000,
    money: '£400,000 of your own, and £1,000 a month from the settlement.',
    edge: 'An old name. You start with standing in society, and bankers lend you more, a point cheaper.',
    catch: 'The family objects to trade, and to scandal more. A bad name stops the settlement, and a worse one costs you your standing.',
    cast: 'Your widowed mother, a cousin who sits on four provisional committees, and the family solicitor.',
  },  consortium: {
    id: 'consortium', label: 'Syndicate Agent', cash: 1_000_000, backed: 900_000, rate: 0.05, backers: 'the syndicate',
    money: '£1,000,000 in hand, of which £900,000 belongs to four backers.',
    edge: 'Big purchases from the first day.',
    catch: 'The backers take 5% a year, paid each quarter. Miss two payments and they call their capital and sell you up to get it.',
    cast: 'Four backers, each with his own stake, and one who thinks he could do your work better.',
  },  foreign: {
    id: 'foreign', label: 'Foreign Banker\'s Agent', cash: 600_000, backed: 530_000, rate: 0.04, backers: 'the Paris house',
    money: '£600,000 in hand, of which £530,000 is the Paris house\'s.',
    edge: 'Buyers on the Bourse for your debentures. Your lines borrow three quarters of a point cheaper.',
    catch: 'Paris takes 4% a year and wants no scandal. A bad name and the house calls its money home. Parliament and the press distrust foreign gold, so your agent moves fewer votes.',
    cast: 'The Paris house and its London partner.',
  },  profiteer: {
    id: 'profiteer', label: 'War Contractor', cash: 200_000,
    money: '£200,000, made on commissariat contracts in the China war.',
    edge: 'Friends at the Horse Guards and in the House. Your agent moves a quarter more votes.',
    catch: 'The rotten biscuit is remembered. You start talked about, and your name never quite comes clean.',
    cast: 'A commissary officer who knows what you sold, and a member who knows what you paid.',
  },  contractor: {
    id: 'contractor', label: 'Railway Contractor', cash: 150_000,
    money: '£150,000, made cutting and embanking other men\'s railways with your gangs of navvies.',
    edge: 'Your old gangs and ironmasters build for you. New lines and improvements cost 10% less.',
    catch: 'The padded estimates are remembered. You start a little talked about, and proprietors watch you at the half-yearly meetings.',
    cast: 'Your old ganger, an ironmaster who gives you credit, and a company whose directors say you robbed them.',
  },
  inventor: {
    id: 'inventor', label: 'Inventor', cash: 50_000,
    money: '£50,000 from selling rights to your patent, and £1,200 a month in royalties.',
    edge: 'Royalties on your patent. £1,200 a month, every month, until it runs out after fourteen years.',
    catch: 'Bankers lend on property, not on ideas. Half as much on your note.',
    cast: 'Your patent agent, the works that makes your invention, and a rival who swears he thought of it first.',
  },
  clerk: {
    id: 'clerk', label: 'Self-Made Clerk', cash: 40_000,
    money: '£40,000. Your savings, and £12,000 of it lent by your old employer in Lothbury, who will not call it.',
    edge: 'You know where a railway wastes money. Running costs on your lines 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth £125,000.',
    cast: 'Your old employer, a banker who likes you, and a rival clerk who does not.',
  },  broker: {
    id: 'broker', label: 'Share Broker', cash: 90_000,
    money: '£90,000, made dealing for other men in Capel Court and keeping a little of every bargain for yourself.',
    edge: 'You know the House. Every purchase and sale of shares goes a quarter point better for you, and your broker lends on 15% down instead of a fifth.',
    catch: 'Bankers take you for a jobber\'s clerk. They lend a fifth less on your note, and a point more costly.',
    cast: 'Your old partner in the House, and a client who lost money on your advice.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 180_000,
    money: '£180,000, won in Spanish and Mexican bonds in Capel Court.',
    edge: 'You deal at the jobber\'s price. Every purchase and sale of shares goes half a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly. Less on your note, and two points more costly.',
    cast: 'Your broker, and the men you took the money from.',
  },} as Record<BackgroundId, Background>;

// The three starts of the Railway Interest, and the older ones as they stood in 1848.
const INTEREST_BACKGROUNDS = {
  financier: {
    id: 'financier', label: 'City Financier', cash: 450_000,
    money: '£450,000, from discounting bills in Lombard Street and staying out of scrip in 1845.',
    edge: 'The City knows your name. Bankers lend half as much again on your note, a point cheaper, and your debentures sell a quarter point better.',
    catch: 'The provinces do not. Shareholders at Leeds and Glasgow take you for a London man come to sell them up, and members are cooler to your bills.',
    cast: 'Your partner in Lombard Street, a jobber who tells you what the House is saying, and a country banker who owes you a favor.',
  },
  contractor: {
    id: 'contractor', label: 'Railway Contractor', cash: 110_000,
    money: '£110,000, and a construction company of your own with £15,000 in its chest. The rest of what you are owed is in shares nobody will buy.',
    edge: 'Your gangs of navvies and your plant come with you. New lines and improvements cost 10% less, and your company is ready to take the contract for any line you run.',
    catch: 'The padded estimates are remembered. You start a little talked about, and proprietors watch you at the half-yearly meetings.',
    cast: 'Your old ganger, an ironmaster who gives you credit, and a company whose directors say you robbed them.',
  },
  promoter: {
    id: 'promoter', label: 'Provincial Promoter', cash: 120_000,
    money: '£120,000 from the mill, and £120,000 of land in and around your own town.',
    edge: 'Your county sends you to speak for it. You start with standing in society, members who know you move a fifth more votes your way, and your own people come to your meetings.',
    catch: 'Lombard Street has never heard of you. Bankers lend a third less on your note, and a point more costly.',
    cast: 'Your brother, who runs the mill, a county member who owes you his seat, and the town clerk.',
  },
  heir: {
    ...BRITISH_BACKGROUNDS.heir,
    cast: 'Your widowed mother, a cousin who has not paid the calls on any of his scrip, and the family solicitor.',
  },
} as Partial<Record<BackgroundId, Background>>;
const INTEREST_IDS: BackgroundId[] = ['financier', 'contractor', 'promoter', 'heir', 'foreign', 'broker', 'inventor', 'clerk', 'speculator'];
/** What the promoter's land is worth at the start, and what the contractor's company has in its chest. */
export const PROMOTER_LAND = 120_000;
export const CONTRACTOR_CHEST = 15_000;

// The trades that any country has, in the Germany of 1844.
const GERMAN_BACKGROUNDS = {
  contractor: {
    id: 'contractor', label: 'Railroad Contractor', cash: 150_000,
    money: 'ℳ450,000, made digging cuttings and piling embankments for other men\'s railroads with a thousand barrows.',
    edge: 'Your old gangs and ironmasters build for you. New track and line upgrades cost 10% less.',
    catch: 'The padded estimates are remembered. You start a little talked about, and shareholders watch you at the annual meetings.',
    cast: 'Your old shaft master, an ironmaster who gives you credit, and a road whose directors say you robbed them.',
  },
  inventor: {
    id: 'inventor', label: 'Inventor', cash: 50_000,
    money: 'ℳ150,000 from selling rights to your patent, and ℳ3,600 a month in royalties.',
    edge: 'Royalties on your patent. ℳ3,600 a month, every month, until it runs out after fifteen years.',
    catch: 'Bankers lend on property, not on ideas. Half as much on your note.',
    cast: 'A professor at the Trade Institute, the works that makes your invention, and a rival who holds a patent for the same thing in Saxony.',
  },
  clerk: {
    id: 'clerk', label: 'Self-Made Clerk', cash: 40_000,
    money: 'ℳ120,000. Your savings, and ℳ36,000 of it lent by your old employer, who will not call it.',
    edge: 'You know where a railroad wastes money. Running costs on your roads 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth ℳ375,000.',
    cast: 'Your old employer, a banker who likes you, and a rival clerk who does not.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 180_000,
    money: 'ℳ540,000, won in Spanish bonds and railroad receipts on the Berlin Exchange.',
    edge: 'You trade at the inside price. Every purchase and sale of shares goes half a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly. Less on your note, and two points more costly.',
    cast: 'Your broker, and the men you took the money from.',
  },
} as Partial<Record<BackgroundId, Background>>;
const GERMAN_IDS: BackgroundId[] = ['rhinelander', 'berlinBanker', 'junker', 'contractor', 'inventor', 'clerk', 'speculator'];

// The trades that any country has, in the Tokyo of 1881.
const JAPANESE_BACKGROUNDS = {
  ...JAPANESE_STARTS,
  contractor: {
    id: 'contractor', label: 'Railroad Contractor', cash: 90_000,
    money: '¥90,000, made with pick and basket on the government\'s line over the hill to Otsu.',
    edge: 'Your old gangs and quarrymen build for you. New track and line upgrades cost 10% less.',
    catch: 'The padded estimates are remembered. You start a little talked about, and shareholders watch you at the general meetings.',
    cast: 'Your old gang boss, a brick maker who gives you credit, and an engineer of the Railway Bureau who measured your embankment twice.',
  },
  inventor: {
    id: 'inventor', label: 'Inventor', cash: 50_000,
    money: '¥50,000 from makers who use your spinning frame, and ¥1,500 a month in royalties.',
    edge: 'Royalties on your machine. ¥1,500 a month, every month, until the term runs out after seventeen years.',
    catch: 'Bankers lend on property, not on ideas. Half as much on your note.',
    cast: 'A priest who taught you to spin, the workshop that makes your machine, and forty workshops that copy it.',
  },
  clerk: {
    id: 'clerk', label: 'Self-Made Clerk', cash: 45_000,
    money: '¥45,000. Your savings, and ¥15,000 of it lent by your old master, who will not call it.',
    edge: 'You know where a railroad wastes money. Running costs on your roads 3% lower, and your own household costs half.',
    catch: 'No banker knows your name. None will lend on your note until you are worth ¥150,000.',
    cast: 'Your old master, a banker who likes you, and a rival clerk who does not.',
  },
  speculator: {
    id: 'speculator', label: 'Speculator', cash: 160_000,
    money: '¥160,000, won in silver and rice while the paper yen was falling.',
    edge: 'You trade at the inside price. Every purchase and sale of shares goes half a point better for you.',
    catch: 'Bankers lend to a plunger reluctantly. Less on your note, and two points more costly.',
    cast: 'Your broker in Kabutocho, and the men you took the money from.',
  },
} as Partial<Record<BackgroundId, Background>>;
const JAPANESE_IDS: BackgroundId[] = ['daimyo', 'edoMerchant', 'cottonMan', 'contractor', 'inventor', 'clerk', 'speculator'];
/** The face of the bonds a lord was given for his province, and the instrument they are. */
export const DAIMYO_BONDS = 400_000;
const DAIMYO_BOND = 'jp-pension-7';
const AMERICAN_BACKGROUNDS = Object.fromEntries(Object.entries(BACKGROUNDS).map(([k, v]) => [k, { ...v }])) as Record<BackgroundId, Background>;
onEra((id) => {
  refill(BACKGROUNDS, inNation(id, AMERICAN_BACKGROUNDS, isInterest(id) ? { ...BRITISH_BACKGROUNDS, ...INTEREST_BACKGROUNDS } : BRITISH_BACKGROUNDS, { ...AMERICAN_BACKGROUNDS, ...GERMAN_BACKGROUNDS }, { ...AMERICAN_BACKGROUNDS, ...JAPANESE_BACKGROUNDS }));
  refill(BACKGROUND_IDS, isGermany(id) ? GERMAN_IDS : isJapan(id) ? JAPANESE_IDS : isInterest(id) ? INTEREST_IDS : isSouth(id) ? [...COMMON_IDS, 'planter', 'northerner'] : COMMON_IDS);
  TRUST_INCOME = inNation(id, 4_000, 1_000, 1_000, 1_500);
  CLERK_DEBT = inNation(id, 50_000, 12_000, 12_000, 15_000);
  CLERK_CREDIT = inNation(id, 500_000, 125_000, 125_000, 150_000);
  ROYALTY = inNation(id, 5_000, 1_200, 1_200, 1_500);
  PATENT_YEARS = inNation(id, 17, 14, 15, 17);
});

/** Capital that is not yours, and how the men it belongs to feel about you. */
export interface Backers {
  capital: number;
  rate: number;
  /** Quarterly payments missed in a row. */
  missed: number;
}

/** Notoriety at which the family stops the trust, and the London house grows uneasy. */
export const SCANDAL = 30;
/** Notoriety at which the London house calls its money home. */
export const RECALL = 45;
/** The heir's monthly income from the family trust. */
export let TRUST_INCOME = 4_000;
/** What the clerk owes his old employer at the start. */
export let CLERK_DEBT = 50_000;
/** What a clerk must be worth before a banker will know him. */
export let CLERK_CREDIT = 500_000;
/** An inventor's royalties a month, and the years his patent runs. */
export let ROYALTY = 5_000;
export let PATENT_YEARS = 17;
/** Where a railroad contractor's notoriety starts. */
export const CONTRACTOR_START = 10;
/** The lowest a war profiteer's notoriety will fade to, and where it starts. */
export const PROFITEER_FLOOR = 10;
export const PROFITEER_START = 20;
/** Payments the backers will see missed before they act. */
export const MISSED_LIMIT = 2;

/** The year the backgrounds are written for: 1865 in America, 1844 in Germany and the Mania, 1848 after it. */
const baseYear = () => (isInterest(eraOf()) ? 1848 : inNation(eraOf(), 1865, 1844, 1844, 1881));

/** How a fortune of the backgrounds' own year compares with one of this year. */
export const backgroundScale = (year: number) => fortuneScale(baseYear(), year);

/** Every sum of money in a sentence, scaled and put in round figures. */
const rescale = (text: string, k: number) => (isWorldMap(eraOf()) ? localSums(scaled(text, k)) : scaled(text, k));
const scaled = (text: string, k: number) => (k === 1 ? text : text.replace(/([$£ℳ¥])([\d,]+)/g, (_, c: string, n: string) => `${c}${roundFortune(Number(n.replace(/,/g, '')) * k).toLocaleString('en-US')}`));

/** The war a contractor made his money in, and the bonds a speculator won on, in an American year. */
function americanEra(b: Background, year: number): Background {
  if (b.id === 'profiteer' && year < 1861) {
    const mexico = year >= 1849;
    return {
      ...b,
      label: 'Army Contractor',
      money: b.money.replace('made on army contracts', mexico ? 'made supplying the army in Mexico' : 'made supplying the army in the Seminole war and the Indian removals'),
      catch: mexico ? 'The wormy pork sent to Vera Cruz is remembered. You start talked about, and your name never quite comes clean.' : 'The spoiled rations sent to Florida are remembered. You start talked about, and your name never quite comes clean.',
      cast: mexico ? 'A quartermaster who knows what you sold in Mexico, and a senator who knows what you paid.' : 'An Indian agent who knows what you sold, and a congressman who knows what you paid.',
    };
  }
  if (b.id === 'speculator' && year < 1862) {
    return { ...b, money: b.money.replace('won on the gold room floor', year >= 1849 ? 'won in California gold shares and Western land warrants' : 'won in canal stock and state bonds on Wall Street') };
  }
  return b;
}

/** Each start's edge and catch in a few words, for the New Game tiles. The full lines go in the tip. */
export const BACKGROUND_BRIEF: Record<BackgroundId, [up: string, down: string]> = {
  heir: ['Standing and cheaper credit', 'Scandal stops the money'],
  consortium: ['Big money from day one', 'Backers want their interest'],
  foreign: ['Bonds sell cheaper', 'No scandal, fewer votes'],
  profiteer: ['Lobbyist a quarter stronger', 'Starts talked about'],
  contractor: ['Building 10% cheaper', 'Watched at meetings'],
  inventor: ['Monthly royalties', 'Half the credit on your note'],
  clerk: ['Running costs −3%', 'No credit at first'],
  broker: ['Better share dealing', 'Less credit, and costlier'],
  speculator: ['Inside price on shares', 'Costly credit'],
  planter: ['Lobbyist a fifth stronger', 'Little credit'],
  northerner: ['Bonds sell cheaper', 'Lobbyist a fifth weaker'],
  rhinelander: ['Bonds sell cheaper', 'Lobbyist a fifth weaker'],
  berlinBanker: ['Good credit and early news', 'Partners want their interest'],
  junker: ['Lobbyist a quarter stronger', 'Little credit'],
  financier: ['Good credit, better bond sales', 'The provinces are cool'],
  promoter: ['Standing and votes', 'Less credit, and costlier'],
  daimyo: ['Standing and cheaper credit', 'Fortune locked in bonds'],
  edoMerchant: ['Cheaper borrowing', 'Lobbyist a fifth weaker'],
  cottonMan: ['A mill that pays at once', 'Costlier credit, fewer votes'],
};

/** The starts as they stood in a given year: the sums scaled to its money, and the story to its wars. */
export function backgroundsFor(year: number): Record<BackgroundId, Background> {
  const k = backgroundScale(year);
  const us = nationOf(eraOf()) === 'us';
  const out = {} as Record<BackgroundId, Background>;
  for (const id of BACKGROUND_IDS) {
    const b0 = BACKGROUNDS[id];
    const b = us ? americanEra(b0, year) : b0;
    out[id] = {
      ...b,
      cash: roundFortune(b.cash * k),
      ...(b.backed ? { backed: roundFortune(b.backed * k) } : {}),
      money: rescale(b.money, k),
      edge: rescale(b.edge, k),
      catch: rescale(b.catch, k),
    };
  }
  return out;
}

/** What the trust pays an heir a month, the clerk's debt and the worth that gets him credit, in the money of the year he began. */
const scaleOf = (state: RailGameState) => state.backgroundScale ?? 1;
export const trustIncome = (state: RailGameState) => roundFortune(TRUST_INCOME * scaleOf(state));
export const clerkDebt = (state: RailGameState) => roundFortune(CLERK_DEBT * scaleOf(state));
export const clerkCredit = (state: RailGameState) => roundFortune(CLERK_CREDIT * scaleOf(state));

export function backgroundOf(state: RailGameState): Background | null {
  const id = state.player?.background;
  if (!id) return null;
  return state.backgroundYear ? backgroundsFor(state.backgroundYear)[id] : BACKGROUNDS[id];
}

const is = (state: RailGameState, id: BackgroundId) => state.player?.background === id;

export function backersCapital(state: RailGameState): number {
  return state.backers?.capital ?? 0;
}

/** What the backers are owed each quarter. */
export function backersDue(state: RailGameState): number {
  const b = state.backers;
  return b ? (b.capital * Math.max(0, b.rate + baronFx(state, 'backersRate'))) / 4 : 0;
}

/** Multiplier on what your household costs. */
export const householdBackground = (s: RailGameState) => baronFx(s, 'household');
/** Multiplier on your lobbyist's effect from your background alone. */
export const lobbyBackground = (s: RailGameState) => (s.player?.background ? BACKGROUND_FX[s.player.background]?.lobby ?? 1 : 1);
/** Change in the rate on your own note. */
export const loanRateBackground = (s: RailGameState) => baronFx(s, 'loanRate');
/** Multiplier on what a banker will lend on your note. */
export const loanLimitBackground = (s: RailGameState) => baronFx(s, 'loanLimit');
/** Whether your own letters bring great events a month early, with no man hired to send them. */
export const earlyWordBackground = (s: Pick<RailGameState, 'player'>) => baronFlag(s, 'earlyWord');
/** How much better than the tape your own trades go, as a share of the price. */
export const tradeEdge = (s: RailGameState) => baronFx(s, 'tradeEdge');
/** What an inventor's patent pays a month, in the money of the year he began. */
export const royalty = (state: RailGameState) => roundFortune(ROYALTY * scaleOf(state));
/** The lowest your notoriety can fade to. */
export const notorietyFloor = (s: RailGameState) => (is(s, 'profiteer') ? PROFITEER_FLOOR : 0) + baronFx(s, 'notorietyFloor') + (s.shortFloor ?? 0);
/** The most a bear raid in hard times can leave on your name for good. */
export const SHORT_FLOOR_MAX = 10;

/** What you owe that no banker will call: the clerk's debt to his old employer. */
export const uncalledDebt = (s: RailGameState) => (is(s, 'clerk') ? clerkDebt(s) : 0);

/** Why no banker will lend to you, if your background is the reason. */
export function creditProblem(state: RailGameState, worth: number): string | null {
  if (is(state, 'clerk') && worth < clerkCredit(state)) return `No banker knows your name. Be worth ${coin(clerkCredit(state))} and one will.`;
  return null;
}

/** Set a new game up for a background. Mutates the state. */
export function applyBackground(state: RailGameState, id: BackgroundId, year?: number): void {
  const b = year ? backgroundsFor(year)[id] : BACKGROUNDS[id];
  state.player!.background = id;
  if (year && backgroundScale(year) !== 1) {
    state.backgroundYear = year;
    state.backgroundScale = backgroundScale(year);
  }
  state.cash = b.cash;
  if (b.backed) state.backers = { capital: b.backed, rate: b.rate ?? 0.06, missed: 0 };
  const p = state.personal;
  if (id === 'heir' && p) {
    p.base = 30;
    p.standing = 30;
  }
  if (id === 'clerk') state.personalLoan = clerkDebt(state);
  if (id === 'profiteer') state.notoriety = PROFITEER_START;
  if (id === 'contractor') state.notoriety = CONTRACTOR_START;
  if (id === 'inventor') state.patentEnds = (year ?? state.year) + PATENT_YEARS;
  if (id === 'contractor' && isInterest(state.scenarioId)) {
    const chest = roundFortune(CONTRACTOR_CHEST * (state.backgroundScale ?? 1));
    const surname = state.player!.name.trim().split(/\s+/).at(-1)!;
    state.shell = { name: `${surname} and Company`, founded: year ?? state.year, profits: 0, skimmed: {}, exposure: 0, congress: false, charter: charterBodies(state)[0], treasury: chest, capital: chest };
  }
  if ((id === 'junker' || id === 'promoter' || id === 'daimyo') && p) {
    p.base = 20;
    p.standing = 20;
  }
  if (id === 'daimyo') grantBonds(state, roundFortune(DAIMYO_BONDS * (state.backgroundScale ?? 1)));
  if (id === 'cottonMan') grantMill(state);
  if (id === 'junker') grantPlanterLand(state, roundFortune(JUNKER_LAND * (state.backgroundScale ?? 1)));
  if (id === 'promoter') grantPlanterLand(state, roundFortune(PROMOTER_LAND * (state.backgroundScale ?? 1)));
  if (id === 'planter') grantPlanterLand(state, roundFortune(PLANTER_LAND * (state.backgroundScale ?? 1)));
}

/** The lord's bonds, at what they fetch on the day. Mutates the state. */
function grantBonds(state: RailGameState, face: number): void {
  const i = INSTRUMENTS.find((k) => k.id === DAIMYO_BOND)!;
  if (!ofScenario(state, i)) return;
  const x = (state.exchange = structuredClone(exchangeOf(state)));
  const lots = Math.round(face / (PAR * i.lot));
  x.held = { ...x.held, [i.id]: lots };
  x.cost = { ...x.cost, [i.id]: lots * i.lot * x.prices[i.id]! };
}

/** The cotton man's mill, already at work, in his own town. Mutates the state. */
function grantMill(state: RailGameState): void {
  const { network } = worldOf(state);
  const home = state.personal?.home;
  const city = home && network.cities.has(home) ? home : 'jp-osaka';
  if (!network.cities.has(city)) return;
  const cash = state.cash;
  state.cash += foundingCostAt(state, network, 'textile', city) * 2;
  const n = state.industries?.length ?? 0;
  if (foundWorks(state, network, 'textile', city, `${network.cities.get(city)!.name} Cotton Mill`)) state.industries![n]!.building = 0;
  state.cash = cash;
}

/** The planter's or the squire's land: half in his home town, the rest in the two towns nearest it. Mutates the state. */
function grantPlanterLand(state: RailGameState, worth: number): void {
  const { network } = worldOf(state);
  const home = state.personal?.home;
  if (!home || !network.cities.has(home)) return;
  const at = network.cities.get(home)!;
  const far = (c: { lat: number; lon: number }) => Math.hypot(c.lat - at.lat, (c.lon - at.lon) * Math.cos((at.lat * Math.PI) / 180));
  // Half in his own town if it will hold it, and the rest in the towns nearest, as far as their lots go.
  const near = [...network.cities.values()].filter((c) => c.id !== home && !c.edge).sort((a, b) => far(a) - far(b)).slice(0, 5);
  const lots = (state.lots ??= []);
  let left = worth;
  for (const city of [home, ...near.map((c) => c.id)]) {
    const value = Math.min(city === home ? worth / 2 : left, lotRoom(state, city));
    const k = landIndex(state, city) * state.costLevel;
    if (value < 1_000 || !(k > 0)) continue;
    left -= value;
    lots.push({ city, units: value / k, paid: value, bought: [state.year, state.month], rent: 0 });
  }
  if (!lots.length) delete state.lots;
}

const money = (n: number) => `${coin(n)}`;

export function buyOutProblem(state: RailGameState): string | null {
  if (state.finished) return 'The game is over.';
  if (!state.backers) return 'You answer to no one.';
  if (state.cash < state.backers.capital) return `You need ${money(state.backers.capital)} in cash to pay them off.`;
  return null;
}

/** Pay the backers their capital and be your own man. Mutates the state; the caller checks buyOutProblem first. */
export function buyOut(state: RailGameState, news: RailNews[]): void {
  const b = state.backers!;
  const who = backgroundOf(state)?.backers ?? 'your backers';
  state.cash -= b.capital;
  delete state.backers;
  news.push({ kind: 'personal', text: `You pay ${who} ${money(b.capital)}, every ${inNation(state.scenarioId, 'dollar', 'penny', 'mark', 'yen')} of the capital, and answer to no one now.` });
}

/** The backers take their money home, selling you up if they must. Mutates the state. */
function recall(state: RailGameState, news: RailNews[], why: string): void {
  const b = state.backers!;
  const who = backgroundOf(state)?.backers ?? 'your backers';
  const sold = state.cash < b.capital ? sellAssets(state, b.capital) : [];
  const paid = Math.min(b.capital, Math.max(0, state.cash));
  state.cash -= paid;
  const left = b.capital - paid;
  delete state.backers;
  // What cannot be found is a debt on your own note.
  if (left > 1) state.personalLoan = (state.personalLoan ?? 0) + left;
  if (state.personal) state.personal.standing = Math.max(0, state.personal.standing - 10);
  news.push({ kind: 'personal', text: `${why} ${who[0]!.toUpperCase()}${who.slice(1)} call${who.startsWith('the London') || who.startsWith('the Paris') || who === 'the syndicate' ? 's' : ''} in the capital. ${sold.length ? `You sell ${sold.join(', ')} and pay` : 'You pay'} ${money(paid)}${left > 1 ? `, and ${money(left)} stands against you as a debt` : ''}. The Street knows by noon.` });
}

/** Whether a road of yours has track going down. */
export function buildingNow(state: RailGameState): boolean {
  return state.projects.some((p) => p.stage === 'building' && state.companies[p.railroad]?.controller === PLAYER);
}

/** A payment to the backers missed, and their capital called on the second. Mutates the state. */
export function missPayment(state: RailGameState, news: RailNews[], why: string): void {
  const b = state.backers;
  if (!b) return;
  b.missed += 1;
  if (b.missed >= MISSED_LIMIT) recall(state, news, why);
}

/** One month of answering to your family or your backers. Mutates the state. */
export function backgroundMonth(state: RailGameState, news: RailNews[]): void {
  const bg = backgroundOf(state);
  if (!bg || state.finished) return;
  const flags = (state.backgroundFlags ??= {});

  if (bg.id === 'heir') {
    if (state.notoriety < SCANDAL) {
      state.cash += trustIncome(state);
      if (flags.cutOff) {
        flags.cutOff = false;
        news.push({ kind: 'personal', text: isBritain(state.scenarioId) ? 'The family solicitor writes that your mother is satisfied the talk has died down. The settlement pays again.' : 'The family lawyer writes that your mother is satisfied the talk has died down. The trust pays again.' });
      }
    } else if (!flags.cutOff) {
      flags.cutOff = true;
      news.push({ pop: 'exposed', kind: 'personal', text: `Your mother has read the papers. The family ${isBritain(state.scenarioId) ? 'solicitor' : 'lawyer'} calls to say the trustees will pay you nothing more until your name is out of them.` });
    }
    if (state.notoriety >= 60 && !flags.disowned && state.personal) {
      flags.disowned = true;
      state.personal.base = 0;
      news.push({ kind: 'personal', text: 'Your cousin resigns from two boards rather than be asked about you, and your mother lets it be known she is not at home when you call. The family name no longer opens doors for you.' });
    }
  }

  if (bg.id === 'profiteer') state.notoriety = Math.max(state.notoriety, PROFITEER_FLOOR);

  if (bg.id === 'inventor' && state.patentEnds) {
    if (state.year < state.patentEnds) state.cash += royalty(state);
    else if (!flags.patentRun) {
      flags.patentRun = true;
      news.push({ kind: 'personal', text: 'Your patent has run its term. Every shop in the country may make your invention now, and the royalties stop.' });
    }
  }

  if (state.creditCrunch > 0 && baronFlag(state, 'panicShortFloor') && Object.keys(state.railShorts ?? {}).length && (state.shortFloor ?? 0) < SHORT_FLOOR_MAX) {
    state.shortFloor = (state.shortFloor ?? 0) + 1;
    if (state.shortFloor === 1) news.push({ kind: 'personal', text: 'The papers say a man who made his money off the army is now making it off the panic. They will be saying it for years.' });
  }

  const b = state.backers;
  if (!b) return;
  const who = bg.backers ?? 'your backers';
  if (bg.id === 'foreign' || bg.id === 'berlinBanker') {
    const bear = baronFx(state, 'recall');
    if (state.notoriety >= RECALL + bear) {
      recall(state, news, bg.id === 'berlinBanker' ? 'Frankfurt reads the Berlin papers a day late and believes all of them.' : 'The London house has had the New York papers by the mail steamer, and has read enough.');
      return;
    }
    if (state.notoriety >= SCANDAL + bear && !flags.uneasy) {
      flags.uneasy = true;
      news.push({ kind: 'personal', text: bg.id === 'berlinBanker' ? 'The senior partner comes up from Frankfurt, dines with you, and over the port reads you what the Vossische Zeitung has printed. The partners are uneasy at what they hear, and trust they will hear no more.' : isBritain(state.scenarioId) ? 'The London partner of the Paris house asks you to dine, and over the port reads you a letter from Paris. The house is uneasy at what it hears, and trusts it will hear no more.' : 'The New York partner of the London house asks you to dine, and over the port reads you a cable. The house is uneasy at what it hears, and trusts it will hear no more.' });
    } else if (state.notoriety < SCANDAL + bear - 10) flags.uneasy = false;
  }
  if (state.month % 3 !== 0) return;
  const due = backersDue(state);
  if (state.cash >= due) {
    state.cash -= due;
    if (b.missed > 0) news.push({ kind: 'personal', text: `You pay ${who} the quarter's ${money(due)}. They say nothing of the one you missed, and have not forgotten it.` });
    b.missed = 0;
    return;
  }
  if (baronFlag(state, 'backersWaitBuilding') && buildingNow(state)) {
    if (!flags.waited) news.push({ kind: 'personal', text: `You have not the ${money(due)} due to ${who} this quarter. They have seen the track going down and say they will wait until it is finished.` });
    flags.waited = true;
    return;
  }
  flags.waited = false;
  missPayment(state, news, `A second quarter passes with nothing for ${who}.`);
  if (!state.backers) return;
  const plotter = ['Mr. Aspinwall', 'Mr. Phelps', 'Mr. Dodge', 'Mr. Tracy'][Math.floor(hash(`${state.seed}|plotter`) * 4)]!;
  news.push({ kind: 'personal', text: bg.id === 'consortium'
    ? `You have not the ${money(due)} the syndicate is owed this quarter. Three of the backers will wait. ${plotter} is telling the others that another man could do your work, and one more missed payment will prove him right.`
    : bg.id === 'berlinBanker' ? `You have not the ${money(due)} the Frankfurt partners are owed this quarter. They write that they are sure it is an oversight. Miss another and the capital will be called.`
    : `You have not the ${money(due)} the London house is owed this quarter. The New York partner cables home for instructions. Miss another and the capital will be called.` });
}
