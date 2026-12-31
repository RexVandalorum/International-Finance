import { JAPANESE_FAILED } from './japaneseWords';
import { PLAYER } from './control';
import { cautionMonth } from './credit';
import { boomBreaks } from './housePanics';
import { hash } from './executives';
import type { RailGameState, RailNews } from './railGame';
import { founders } from './boom';
import { isBritain, inNation, isGermany, isJapan, worldExchange } from './era';

// The business cycle. Good times breed their own end: when trade is brisk,
// shares are high and every promoter is laying track on borrowed money, the
// money market tightens month by month until something gives. The strain
// shows before it breaks, in more costly call money, gold going out to London, a
// country bank shutting its doors, and the papers counting the new mileage.
// A man who reads the signs can be in cash when the panic comes.
//
// The harvest is the other great chance of the year. The crop reports of
// June and August say roughly what is coming, September tells the truth, and
// the grain trade runs heavy or light on it until the next crop.
//
// Everything here is drawn from the seed and the date, so it disturbs no
// other chance in the game.

export interface Cycle {
  /** How stretched the money market is, 0 to 1. */
  strain: number;
  /** The highest warning the papers have printed in this boom, as an index into SIGNALS. */
  warned: number;
  /** The grain trade against a usual year, from the last crop and what Europe wants of it. */
  grain: number;
  /** The crop now in the ground, against a usual one. */
  crop?: number;
  /** What foreign buyers want of the country's grain this year, against the usual. */
  abroad?: number;
  /** How careful the men who lend to railroads have grown, 0 to 1, where credit follows earnings (credit.ts). */
  caution?: number;
  /** The papers have said that bankers are careful with railroads. */
  careful?: boolean;
  /** Shocks that have already struck, so none comes twice. */
  shocks?: string[];
}

/** Strain at which a panic becomes possible. */
export const PANIC_STRAIN = 0.6;
/** Monthly chance of a panic for each point of strain above that. */
export const PANIC_CHANCE = 0.3;
/** What strain adds to call money at its worst, a year. */
export const STRAIN_RATE = 0.06;
/** Chance in a year of a shock nobody could have seen coming. */
export const SHOCK_CHANCE = 0.09;

export function cycleOf(state: RailGameState): Cycle {
  return state.cycle ?? { strain: 0, warned: -1, grain: 1 };
}

export function strain(state: RailGameState): number {
  return cycleOf(state).strain;
}

/** The grain trade against a usual year. */
export function grainTrade(state: RailGameState): number {
  return cycleOf(state).grain;
}

/** What a stretched money market adds to the price of borrowed money, a year. */
export function strainPremium(state: RailGameState): number {
  return Math.round(strain(state) * STRAIN_RATE * 200) / 200;
}

/** A bell curve from the seed, so the same year always has the same crop. */
export function bell(key: string): number {
  const u = Math.max(1e-9, hash(`${key}|u`));
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * hash(`${key}|v`));
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The year's crop, against a usual one. */
export function cropOf(seed: number, year: number): number {
  return clamp(1 + 0.13 * bell(`${seed}|crop|${year}`), 0.7, 1.3);
}

/** Europe's need of American grain: high when its own harvest fails. */
export function abroadOf(seed: number, year: number): number {
  return clamp(1 + 0.09 * bell(`${seed}|abroad|${year}`), 0.85, 1.25);
}

export function cropWord(crop: number): string {
  return crop >= 1.15 ? 'a bumper crop' : crop >= 1.05 ? 'a good crop' : crop > 0.95 ? 'a fair crop' : crop > 0.85 ? 'a short crop' : 'a failure';
}

/** How the grain trade stands, for the tape and the conditions panel. */
export function grainWord(state: RailGameState): string {
  const g = grainTrade(state);
  return g >= 1.15 ? 'Very heavy' : g >= 1.05 ? 'Heavy' : g > 0.95 ? 'Usual' : g > 0.85 ? 'Light' : 'Very light';
}

/** How the money market stands. */
export function moneyWord(state: RailGameState): string {
  if (state.creditCrunch > 0) return 'Not to be had';
  const s = strain(state);
  return s >= 0.8 ? 'Stringent' : s >= PANIC_STRAIN ? 'Tight' : s >= 0.35 ? 'Firm' : 'Easy';
}

/** The months whose close brings each crop report: the news is read at the opening of the next. */
const JUNE_REPORT = 5;
const AUGUST_REPORT = 7;
const HARVEST_HOME = 8;

function harvest(state: RailGameState, c: Cycle, news: RailNews[]): void {
  const year = state.year;
  if (state.month === JUNE_REPORT) {
    c.crop = cropOf(state.seed, year);
    c.abroad = abroadOf(state.seed, year);
    // The June report is a guess from the look of the fields.
    const guess = c.crop + 0.07 * bell(`${state.seed}|june|${year}`);
    news.push({
      kind: 'market',
      text: isGermany(state.scenarioId) ? (guess >= 1.08 ? 'The rye stands as high as a man in Pomerania and Posen, the wheat is thick in the Börde, and the Stettin dealers expect a fall.'
        : guess > 0.94 ? 'The June reports find the rye and wheat fair from the Rhine to the Vistula, neither better nor worse than usual.'
        : 'The June reports are poor. A cold wet spring has left the rye thin, there is blight in the potatoes, and the grain dealers are buying.')
        : isBritain(state.scenarioId) ? (guess >= 1.08 ? 'The crop reports from the eastern counties are the best in years. The wheat stands thick in Norfolk and the Lothians, and Mark Lane expects a fall.'
        : guess > 0.94 ? 'The June reports find the wheat fair across England and Scotland, neither better nor worse than usual.'
        : 'The June reports are poor. A cold wet spring has left the wheat thin, there is blight in the potatoes, and the corn dealers are buying.')
        : isJapan(state.scenarioId) ? (guess >= 1.08 ? 'The rains came on their day, the seedlings are set out from Kyushu to Sendai, and the spring cocoons are heavy. The Dojima brokers expect cheap rice.'
        : guess > 0.94 ? 'The rice is planted and the paddies are full. The prefectures report the fields fair, neither better nor worse than usual.'
        : 'The rainy season has brought no rain. Villages are fighting over water in the Kinki, frost has taken the mulberry leaves in Joshu, and the rice dealers are buying.')
        : guess >= 1.08 ? 'Crop reports from Illinois and Iowa are the best in years. The wheat stands thick, and the corn is ahead of the season.'
        : guess > 0.94 ? 'The Agricultural Bureau\'s June report finds the wheat in fair condition across the West, neither better nor worse than usual.'
        : 'The June crop reports are poor. There is rust in the Illinois wheat, the chinch bug is in the corn, and the West wants rain.',
    });
  }
  if (state.month === AUGUST_REPORT && c.crop !== undefined && c.abroad !== undefined) {
    // By August the threshers are at work and the guess is a close one.
    const guess = c.crop + 0.03 * bell(`${state.seed}|august|${year}`);
    if (isGermany(state.scenarioId)) news.push({ kind: 'market', text: `The threshers' returns point to ${cropWord(guess)} of rye and wheat.${c.abroad >= 1.1 ? ' England\'s harvest is spoiled by rain, and Danzig and Stettin are bidding for every load the country can send.' : c.abroad <= 0.93 ? ' England has full barns of its own this year, and the Baltic shippers expect little.' : ''}` });
    else if (isBritain(state.scenarioId)) news.push({ kind: 'market', text: `The harvest returns point to ${cropWord(guess)} of wheat.${c.abroad >= 1.1 ? ' The Baltic and Odessa have little to send this year, and Mark Lane is bidding for every cargo afloat.' : c.abroad <= 0.93 ? ' The foreign ports are full of corn, and prices will be low whatever the English crop.' : ''}` });
    else if (isJapan(state.scenarioId)) news.push({ kind: 'market', text: `The two hundred and tenth day has passed, when the typhoons come, and the prefectures look for ${cropWord(guess)} of rice.${c.abroad >= 1.1 ? ' Bengal and Saigon are short, and there are foreign buyers for Japanese rice at Kobe.' : c.abroad <= 0.93 ? ' Saigon rice is offered at Yokohama for less than it costs to grow at home.' : ''}` });
    else news.push({ kind: 'market', text: `Threshing returns from the West point to ${cropWord(guess)} of wheat.${c.abroad >= 1.1 ? ' Mark Lane reports the English harvest ruined by rain, and Liverpool is bidding for every cargo America can send.' : c.abroad <= 0.93 ? ' England and France have full barns of their own this year, and the export houses expect little.' : ''}` });
  }
  if (state.month === HARVEST_HOME && c.crop !== undefined) {
    const before = c.grain;
    c.grain = clamp(c.crop * (c.abroad ?? 1), 0.65, 1.4);
    // Farmers with money to spend buy goods, and the reverse.
    state.economy = clamp(state.economy + (c.crop - 1) * 0.12, 0.72, 1.15);
    const word = cropWord(c.crop);
    news.push({
      kind: 'market',
      text: isGermany(state.scenarioId) ? (c.grain >= 1.1 ? `The harvest is in, ${word}. The granaries at Stettin, Danzig and Magdeburg are full, the grain wagons will run heavy until the ice goes, and bread is cheap.`
        : c.grain > 0.92 ? `The harvest is in, ${word}. The grain trade will be about what it was${Math.abs(c.grain - before) > 0.12 ? ', which is a change from last year' : ''}.`
        : `The harvest is in, ${word}. Bread is dear, the towns are uneasy, and grain wagons will stand empty this winter.`)
        : isBritain(state.scenarioId) ? (c.grain >= 1.1 ? `The harvest is in, ${word}. The barns are full from Kent to the Carse of Gowrie, the corn trains will run heavy all winter, and bread is cheap.`
        : c.grain > 0.92 ? `The harvest is in, ${word}. The corn trade will be about what it was${Math.abs(c.grain - before) > 0.12 ? ', which is a change from last year' : ''}.`
        : `The harvest is in, ${word}. Bread is costly, the mills will buy abroad, and the trade of the country will be the poorer for it.`)
        : isJapan(state.scenarioId) ? (c.grain >= 1.1 ? `The rice harvest is certain now, ${word}. The storehouses at Osaka and Fukagawa will be full, the rice wagons will run heavy until spring, and rice is cheap.`
        : c.grain > 0.92 ? `The rice harvest is certain now, ${word}. The rice trade will be about what it was${Math.abs(c.grain - before) > 0.12 ? ', which is a change from last year' : ''}.`
        : `The rice harvest is certain now, ${word}. Rice will be costly, the farmers will have nothing to spend, and wagons will stand empty this winter.`)
        : c.grain >= 1.1 ? `The harvest is in, ${word}${(c.abroad ?? 1) >= 1.1 ? ', and Europe is short' : ''}. The elevators at Chicago and Milwaukee are full, and the roads east will want every car they own until the spring.`
        : c.grain > 0.92 ? `The harvest is in, ${word}. The grain trade will be about what it was${Math.abs(c.grain - before) > 0.12 ? ', which is a change from last year' : ''}.`
        : `The harvest is in, ${word}${(c.abroad ?? 1) <= 0.93 ? ', and Europe does not want it' : ''}. Grain cars will stand empty this winter, and the country merchants will be slow to pay.`,
    });
    delete c.crop;
    delete c.abroad;
  }
}

/** What the papers print as the money market tightens, each once in a boom. */
const SIGNALS: { at: number; text: (state: RailGameState, rate: number) => string }[] = [
  { at: 0.3, text: (_s, rate) => `Money is in good demand. Call loans are made at ${rate} percent, and the banks are lending freely on railroad shares.` },
  { at: 0.45, text: () => 'Gold is going out. The Liverpool steamers took two millions in specie this week, and the bank statement shows reserves lower than a year ago.' },
  { at: 0.58, text: (_s, rate) => `Money is tight at ${rate} percent. The Chronicle counts the miles of new road built on bonds this year and asks who is to ride on them.` },
  { at: 0.7, text: () => 'A country bank in Ohio shuts its doors, and a trust company in New York is said to be carrying more railroad paper than it can sell. The Clearing House sees no cause for alarm.' },
  { at: 0.85, text: (_s, rate) => `Call money touches ${rate} percent. Foreign houses are sending American bonds home, two brokers have failed to meet their contracts, and prudent men are selling.` },
];

/** The same signs in the City. */
const CITY_SIGNALS: typeof SIGNALS = [
  { at: 0.3, text: (_s, rate) => `Money is in good demand. Bills are discounted at ${rate} percent in Lombard Street, and the banks are lending freely on railway scrip.` },
  { at: 0.45, text: () => 'Gold is leaving the Bank. The bullion office paid out half a million this week, and the reserve is lower than a year ago.' },
  { at: 0.58, text: (_s, rate) => `Money is tight at ${rate} percent. The Economist counts the calls that will fall due on the lines now building and asks where the money is to come from.` },
  { at: 0.7, text: () => 'A country bank in Cornwall stops payment, and a great house in Mark Lane is said to be carrying more bills than it can meet. The Bank sees no cause for alarm.' },
  { at: 0.85, text: (_s, rate) => `Bills are refused at ${rate} percent. The Bank will discount nothing beyond a month, two share brokers have failed to settle on the account day, and prudent men are selling.` },
];

/** The same signs in Berlin and Frankfurt. */
const BERLIN_SIGNALS: typeof SIGNALS = [
  { at: 0.3, text: (_s, rate) => `Money is in good demand. Good bills are discounted at ${rate} percent in Berlin, and the banks are lending freely on railroad shares.` },
  { at: 0.45, text: () => 'Silver is going out. The Hamburg houses are drawing on Berlin, and the vaults of the Royal Bank hold less than a year ago.' },
  { at: 0.58, text: (_s, rate) => `Money is tight at ${rate} percent. The Cologne Gazette counts the installments that fall due on railroad shares this year and asks where the money is to come from.` },
  { at: 0.7, text: () => 'A private bank in Breslau shuts its doors, and a great Cologne house is said to be carrying more railroad receipts than it can sell. The ministry sees no cause for alarm.' },
  { at: 0.85, text: (_s, rate) => `Bills are refused at ${rate} percent. The Royal Bank will discount nothing beyond a month, two brokers have failed to settle on the Berlin Exchange, and prudent men are selling.` },
];

const BERLIN_FAILED = ['the house of Haber in Karlsruhe', 'Ullberg and Cramer of Hamburg', 'the Elberfeld Merchants\' Bank', 'the Silesian Discount Company', 'Winterhoff and Piper of Hamburg', 'the Dessau Credit Bank', 'the Magdeburg Private Bank'];

const CITY_FAILED = ['Gower, Nephews and Company', 'Sanderson and Company', 'the Newcastle Union Bank', 'Reid, Irving and Company', 'the North and South Wales Bank', 'Cockburn and Company', 'the Liverpool Borough Bank'];

const FAILED = ['Fisk and Hatch', 'Henry Clews and Company', 'the Union Trust Company', 'Kenyon, Cox and Company', 'the Ohio Life and Trust', 'Howes and Macy', 'the Bank of the Commonwealth'];

/** The money market of each map of the wider world: its city, its paper, its great bank and the houses that might go. */
const WORLD_MONEY: Record<string, { city: string; paper: string; bank: string; failed: string[] }> = {
  'world-south-america': { city: 'Buenos Aires', paper: 'La Nación', bank: 'the national bank', failed: ['the Banco de la Provincia', 'Samuel Hale and Company', 'the Banco Constructor de La Plata', 'Murrieta and Company', 'the Banco de Crédito Real', 'the Banco Comercial of São Paulo'] },
  'world-europe': { city: 'Paris', paper: 'the Journal des Débats', bank: 'the Bank of France', failed: ['the Banque de Lyon et de la Loire', 'the Société des Dépôts', 'Mirès and Company', 'the Crédit Viager', 'the Banque Parisienne', 'the house of Philippart in Brussels'] },
  'world-russia': { city: 'St. Petersburg', paper: 'the Exchange Gazette', bank: 'the State Bank', failed: ['the Kronstadt Merchants Bank', 'the Skopin Public Bank', 'the Kiev Private Bank', 'the Kharkov Land Bank', 'the Odessa Discount Bank', 'the house of Rafalovich'] },
  'world-india': { city: 'Bombay', paper: 'the Times of India', bank: 'the Presidency Bank', failed: ['the Bank of Upper India', 'the New Oriental Bank', 'the Commercial Bank of India', 'the Agra Bank', 'the Bank of Hindustan', 'the Bombay Banking Company'] },
  'world-china': { city: 'Shanghai', paper: 'the North-China Herald', bank: 'the Hongkong and Shanghai Bank', failed: ['the Ningpo Commercial Bank', 'the Ta Ching Bank', 'the Sino-Belgian Bank', 'a great native bank of the Bund', 'the Chinese Industrial Bank', 'a Shansi remittance house'] },
};

/** The signs of a boom running out, in the city of a world map. */
function worldSignals(id: string): typeof SIGNALS {
  const w = WORLD_MONEY[id]!;
  return [
    { at: 0.3, text: (_s, rate) => `Money is in good demand. Good bills are discounted at ${rate} percent in ${w.city}, and the banks are lending freely on railroad shares.` },
    { at: 0.45, text: () => `Gold is going out. The London houses are drawing on ${w.city}, and ${w.bank} holds less than a year ago.` },
    { at: 0.58, text: (_s, rate) => `Money is tight at ${rate} percent. ${w.paper[0]!.toUpperCase()}${w.paper.slice(1)} counts the new lines building on borrowed money and asks who is to ride on them.` },
    { at: 0.7, text: () => `${w.failed[0]!.replace(/^t/, 'T').replace(/^a /, 'A ')} is said to be carrying more railroad paper than it can sell. ${w.bank[0]!.toUpperCase()}${w.bank.slice(1)} sees no cause for alarm.` },
    { at: 0.85, text: (_s, rate) => `Bills are refused at ${rate} percent. Foreign houses are sending the country's bonds home, two brokers have failed to settle on ${worldExchange(id)}, and prudent men are selling.` },
  ];
}

/** A panic born of the boom itself. Mutates the state. */
function panic(state: RailGameState, c: Cycle, news: RailNews[]): void {
  const depth = clamp(c.strain, PANIC_STRAIN, 1);
  const city = isBritain(state.scenarioId);
  const world = WORLD_MONEY[state.scenarioId];
  const failed = world?.failed.slice(1) ?? inNation(state.scenarioId, FAILED, CITY_FAILED, BERLIN_FAILED, JAPANESE_FAILED);
  // It is the weakest of the houses that goes, and whoever cannot stand it goes too.
  const broke = boomBreaks(state, depth);
  const house = broke?.first ?? failed[Math.floor(hash(`${state.seed}|failed|${state.year}|${state.month}`) * failed.length)]!;
  const rest = broke?.rest ? ` ${broke.rest}` : '';
  state.market *= 0.86 - 0.14 * depth;
  state.economy = Math.max(0.72, state.economy - 0.03 - 0.05 * depth);
  state.creditCrunch = Math.max(state.creditCrunch, Math.round(6 + 10 * depth));
  state.trend = { economy: 0.94 - 0.1 * depth, market: 0.93 - 0.1 * depth, months: Math.round(10 + 26 * depth) };
  c.strain = 0.1;
  c.warned = -1;
  // With the freight gone, the other roads cut wages to meet their interest, as they did in 1874.
  for (const co of Object.values(state.companies)) if (co.controller !== PLAYER) co.wages = 'cut';
  if (world) news.push({ pop: 'panic', kind: 'event', text: `Panic in ${world.city}. ${house[0]!.toUpperCase()}${house.slice(1)} stops payment, and the run spreads to every house that lent on railroad shares.${rest} ${world.bank[0]!.toUpperCase()}${world.bank.slice(1)} discounts only the best bills, bonds cannot be placed for any road but the strongest, and the companies cut wages to meet their interest.` });
  else if (isGermany(state.scenarioId)) news.push({ pop: 'panic', kind: 'event', text: `Panic on the Exchanges of Berlin, Frankfurt and Hamburg. ${house[0]!.toUpperCase()}${house.slice(1)} stops payment, and the run spreads to every house that lent on railroad shares.${rest} The Royal Bank discounts only the best bills, priority bonds cannot be placed for any road but the strongest, and the companies cut wages to meet their interest.` });
  else if (isJapan(state.scenarioId)) news.push({ pop: 'panic', kind: 'event', text: `Panic in Tokyo and Osaka. ${house[0]!.toUpperCase()}${house.slice(1)} stops payment, and the run spreads to every bank that lent on railroad shares.${rest} Nobody can pay his next call, bonds cannot be placed for any road but the strongest, and the companies cut wages to meet their interest.` });
  else if (city) news.push({ pop: 'panic', kind: 'event', text: `Panic in the City. ${house[0]!.toUpperCase()}${house.slice(1)} stops payment, and the run spreads to every house that lent on railway scrip.${rest} The Bank will discount nothing, debentures cannot be placed for any line but the strongest, and the companies cut wages to meet their interest.` });
  else news.push({ pop: 'panic', kind: 'event', text: `Panic in Wall Street. ${house[0]!.toUpperCase()}${house.slice(1)} cannot meet its engagements and closes its doors, and the run spreads to every house that lent on railroad paper.${rest} Call money is not to be had at any price, the bond market is shut to all but the strongest roads, and the trunk lines cut wages by a tenth to meet their interest.` });
  if (broke) news.push(...broke.after);
}

interface Shock {
  id: string;
  run: (state: RailGameState, c: Cycle, news: RailNews[]) => void;
}

/** Things no reading of the money article would have told you. */
const SHOCKS: Shock[] = [
  {
    id: 'epizootic',
    run: (s, _c, news) => {
      s.economy = Math.max(0.72, s.economy - 0.05);
      news.push({ kind: 'event', text: 'The horse distemper has reached the seaboard. Nine horses in ten are down in New York and Philadelphia, the street cars have stopped, and freight piles up at every depot for want of teams to cart it away.' });
    },
  },
  {
    id: 'war-scare',
    run: (s, c, news) => {
      s.market *= 0.91;
      c.strain = clamp(c.strain + 0.08, 0, 1);
      news.push({ kind: 'event', text: 'A war scare. The cable from London reports the Continental powers arming, consols fall, and foreign holders throw American railroad bonds on the market.' });
    },
  },
  {
    id: 'defalcation',
    run: (s, c, news) => {
      s.market *= 0.93;
      c.strain = clamp(c.strain + 0.1, 0, 1);
      news.push({ kind: 'event', text: 'The cashier of a great New York bank is found to have lent its funds on worthless certificates and is gone to Canada. Depositors crowd the doors of banks that had nothing to do with it.' });
    },
  },
  {
    id: 'foreign-money',
    run: (s, c, news) => {
      s.market *= 1.07;
      c.strain = clamp(c.strain - 0.12, 0, 1);
      news.push({ kind: 'event', text: 'Money is cheap in London and Frankfort, and the foreign bankers are buyers of American railroad bonds again. Gold comes in by every steamer.' });
    },
  },
  {
    id: 'grasshoppers',
    run: (_s, c, news) => {
      c.grain = clamp(c.grain * 0.85, 0.65, 1.4);
      news.push({ kind: 'event', text: 'Locusts have come down on the prairies west of the Mississippi in clouds that darken the sun. They have eaten the standing crop to the ground, and the grain trade will be the poorer for it.' });
    },
  },
];

/** The same surprises, in Britain. */
const BRITISH_SHOCKS: Shock[] = [
  {
    id: 'epizootic',
    run: (s, _c, news) => {
      s.economy = Math.max(0.72, s.economy - 0.05);
      news.push({ kind: 'event', text: 'Cholera has come back from the Continent. It is in the courts of Glasgow, Leeds and Bermondsey, the excursion trains are canceled, and trade goes quiet while it lasts.' });
    },
  },
  {
    id: 'war-scare',
    run: (s, c, news) => {
      s.market *= 0.91;
      c.strain = clamp(c.strain + 0.08, 0, 1);
      news.push({ kind: 'event', text: 'A war scare. The French are building steam warships at Cherbourg, the generals write to the papers about the undefended coast, and Consols fall.' });
    },
  },
  {
    id: 'defalcation',
    run: (s, c, news) => {
      s.market *= 0.93;
      c.strain = clamp(c.strain + 0.1, 0, 1);
      news.push({ kind: 'event', text: 'The secretary of a railway company is found to have sold forged shares by the thousand and has fled to Boulogne. Holders of every line look hard at their certificates.' });
    },
  },
  {
    id: 'foreign-money',
    run: (s, c, news) => {
      s.market *= 1.07;
      c.strain = clamp(c.strain - 0.12, 0, 1);
      news.push({ kind: 'event', text: 'Money is cheap in Amsterdam and Paris, and the Dutch are buyers of English railway debentures. Gold comes back to the Bank by every packet.' });
    },
  },
  {
    id: 'grasshoppers',
    run: (_s, c, news) => {
      c.grain = clamp(c.grain * 0.85, 0.65, 1.4);
      news.push({ kind: 'event', text: 'Rain through all of July. The wheat is laid flat from Kent to the Lothians, and what is cut sprouts in the stook.' });
    },
  },
];

/** The same surprises, in Germany. */
const GERMAN_SHOCKS: Shock[] = [
  {
    id: 'epizootic',
    run: (s, _c, news) => {
      s.economy = Math.max(0.72, s.economy - 0.05);
      news.push({ kind: 'event', text: 'Cholera has come over the Russian border and up the Oder. The fairs at Frankfurt and Breslau are put off, travelers stay at home, and trade goes quiet while it lasts.' });
    },
  },
  {
    id: 'war-scare',
    run: (s, c, news) => {
      s.market *= 0.91;
      c.strain = clamp(c.strain + 0.08, 0, 1);
      news.push({ kind: 'event', text: 'A war scare. The Paris papers talk of the Rhine as the frontier of France, the garrisons at Mainz and Coblenz are doubled, and government paper falls on every German exchange.' });
    },
  },
  {
    id: 'defalcation',
    run: (s, c, news) => {
      s.market *= 0.93;
      c.strain = clamp(c.strain + 0.1, 0, 1);
      news.push({ kind: 'event', text: 'The director of a Hamburg discount bank is found to have accepted bills for twenty times its capital and has gone to London. Holders of bills on every house look hard at the names on them.' });
    },
  },
  {
    id: 'foreign-money',
    run: (s, c, news) => {
      s.market *= 1.07;
      c.strain = clamp(c.strain - 0.12, 0, 1);
      news.push({ kind: 'event', text: 'Money is cheap in Paris and Amsterdam, and the French and Dutch are buyers of German railroad shares. Silver comes up the Rhine by every steamer.' });
    },
  },
  {
    id: 'grasshoppers',
    run: (_s, c, news) => {
      c.grain = clamp(c.grain * 0.85, 0.65, 1.4);
      news.push({ kind: 'event', text: 'Rain through all of July. The rye is laid flat from Pomerania to Bavaria, what is cut sprouts in the sheaf, and the potatoes are black in the ground.' });
    },
  },
];

/** And in Japan. */
const JAPANESE_SHOCKS: Shock[] = [
  {
    id: 'epizootic',
    run: (s, _c, news) => {
      s.economy = Math.max(0.72, s.economy - 0.05);
      news.push({ kind: 'event', text: 'Cholera has come ashore from the Nagasaki boats and gone up the coast with them. Yellow paper is pasted on the doors, the theaters are shut, travelers are washed in carbolic, and trade goes quiet while it lasts.' });
    },
  },
  {
    id: 'war-scare',
    run: (s, c, news) => {
      s.market *= 0.91;
      c.strain = clamp(c.strain + 0.08, 0, 1);
      news.push({ kind: 'event', text: 'Shots in Seoul. Chinese warships are off Inchon and the papers of Tokyo call for ours. Government bonds fall, and every broker has a map of Korea on his wall.' });
    },
  },
  {
    id: 'defalcation',
    run: (s, c, news) => {
      s.market *= 0.93;
      c.strain = clamp(c.strain + 0.1, 0, 1);
      news.push({ kind: 'event', text: 'The manager of a national bank in Osaka is found to have lent its notes to himself. He has gone to a temple on Mount Koya and shaved his head. Depositors stand in the street outside banks that have nothing the matter with them.' });
    },
  },
  {
    id: 'foreign-money',
    run: (s, c, news) => {
      s.market *= 1.07;
      c.strain = clamp(c.strain - 0.12, 0, 1);
      news.push({ kind: 'event', text: 'Lyon is short of silk and New York wants all it can get. Raw silk is up a third at Yokohama, the silver comes in by every mail steamer, and the silk country has money to put into shares.' });
    },
  },
  {
    id: 'grasshoppers',
    run: (_s, c, news) => {
      c.grain = clamp(c.grain * 0.85, 0.65, 1.4);
      news.push({ kind: 'event', text: 'The rain has not stopped for twenty days. Rivers are over their banks from the Kiso to the Kitakami, and seedlings that took a village a week to plant are lying on the road.' });
    },
  },
];

/** What a Kabutocho man sees before a crash. */
const KABUTOCHO_SIGNALS: typeof SIGNALS = [
  { at: 0.3, text: (_s, rate) => `Money is in good demand. Good bills are discounted at ${rate} percent in Tokyo, and the banks are lending freely on railroad shares.` },
  { at: 0.45, text: () => 'Silver is going out to pay for rails and spindles. The Bank of Japan holds less than a year ago, and has begun to say so.' },
  { at: 0.58, text: (_s, rate) => `Money is tight at ${rate} percent. The Tokyo Economist counts the calls that fall due on new shares this year and asks where the money is to come from.` },
  { at: 0.7, text: () => 'Subscribers in Osaka are selling old shares to pay the calls on new ones, and some do not come when they are called. The promoters see no cause for alarm.' },
  { at: 0.85, text: (_s, rate) => `Bills are refused at ${rate} percent. The Bank of Japan will discount nothing beyond a month, two brokers have failed to settle in Kabutocho, and prudent men are selling.` },
];

/** One month of the money market and the crops. Mutates the state. */
export function cycleMonth(state: RailGameState, news: RailNews[]): void {
  if (state.finished) return;
  const c = (state.cycle ??= { strain: 0, warned: -1, grain: 1 });
  harvest(state, c, news);

  // A shock, if this is the year and the month for one.
  const year = `${state.seed}|shock|${state.year}`;
  if (hash(year) < SHOCK_CHANCE && state.month === 1 + Math.floor(hash(`${year}|month`) * 12)) {
    const fresh = inNation(state.scenarioId, SHOCKS, BRITISH_SHOCKS, GERMAN_SHOCKS, JAPANESE_SHOCKS).filter((s) => !c.shocks?.includes(s.id) && (s.id !== 'grasshoppers' || (state.month >= 5 && state.month <= 7)));
    const shock = fresh[Math.floor(hash(`${year}|which`) * fresh.length)];
    if (shock) {
      (c.shocks ??= []).push(shock.id);
      shock.run(state, c, news);
    }
  }

  // Good trade, high shares and building on credit all stretch the money market. Hard times slacken it.
  const building = Math.min(0.012, state.projects.length * 0.003);
  const slack = state.creditCrunch > 0 ? -0.05 : 0;
  c.strain = clamp(c.strain + 0.3 * (state.economy - 0.99) + 0.12 * (state.market - 1) + building - 0.008 + slack, 0, 1);
  // And while the railroads earn less than they did, money does not get as easy as it might.
  const least = cautionMonth(state, news);
  if (c.strain < least) c.strain = Math.min(least, c.strain + 0.03);

  if (state.creditCrunch > 0 || (state.trend && state.trend.economy < 0.95)) {
    c.warned = -1;
    return;
  }
  const city = isBritain(state.scenarioId);
  const signals = WORLD_MONEY[state.scenarioId] ? worldSignals(state.scenarioId) : inNation(state.scenarioId, SIGNALS, CITY_SIGNALS, BERLIN_SIGNALS, KABUTOCHO_SIGNALS);
  // Money was cheaper in London in the forties than in New York after the war.
  const rate = Math.round(((city ? 0.035 : isGermany(state.scenarioId) ? 0.045 : isJapan(state.scenarioId) ? 0.09 : 0.07) + strainPremium(state)) * 100);
  const next = signals[c.warned + 1];
  if (next && c.strain >= next.at) {
    c.warned += 1;
    news.push({ kind: 'finance', text: next.text(state, rate) });
  } else if (c.warned >= 0 && c.strain < signals[c.warned]!.at - 0.15) {
    // The strain has passed, and the same warnings can come round again.
    c.warned -= 1;
    if (c.warned < 0) news.push({ kind: 'finance', text: 'Money is easy again. The banks have more than they can lend, and good paper passes at low rates.' });
  }
  // While the founders' fever holds, nobody in Berlin will hear of a panic, and Japan's comes with the calls of January 1890.
  if (c.strain > PANIC_STRAIN && founders(state) < 0.3 && !(isJapan(state.scenarioId) && !state.sandbox && state.year < 1890) && hash(`${state.seed}|panic|${state.year}|${state.month}`) < (c.strain - PANIC_STRAIN) * PANIC_CHANCE) panic(state, c, news);
}
