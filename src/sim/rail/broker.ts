import { defaulted, exchangeOf, INSTRUMENTS, listed, trueValue, type AssetKind, type Instrument } from './exchange';
import type { RailGameState, RailNews } from './railGame';
import { coin } from './money';
import { marketOf, nationOf } from './era';
import { houseShut, partSaid } from './bankBooks';
import { dayDue } from './houseDays';
import { panic1873Due } from './housePanics';
import { WORLD_BROKERS, type WorldBrokerId } from './worldMaps/banking';

// A broker you hire to manage money for you. You give him a sum to begin
// with and, if you like, so much a month; you tell him how bold to be, on a
// scale from government bonds to speculation in stocks and the commodity
// pits. He buys and sells on the Exchange for your account, takes his fee
// and his commissions, and pays the coupons and dividends into it. Each
// house has a strength and a failing, and some of them do not survive the
// panics.

export type BrokerId = 'fisk' | 'clews' | 'sage' | 'lockwood' | 'drexel' | 'pettibone' | 'mullens' | 'foster' | 'capel' | 'hobbs' | 'pike'
  | 'clark-dodge' | 'vermilye' | 'little' | 'jerome' | 'coddington'
  | 'prime' | 'in-corcoran' | 'in-lanier' | 'groesbeck' | 'shaver'
  | 'mendelssohn' | 'warschauer' | 'erlanger' | 'haber' | 'krause'
  | 'komuro' | 'itohei' | 'sakai' | 'awajiya' | 'hachiya'
  | WorldBrokerId;
export type GoodTrait = 'governments' | 'connected' | 'shrewd' | 'bold' | 'cheap';
export type BadTrait = 'timid' | 'churner' | 'miser' | 'plunger' | 'slow' | 'leaky';

export interface BrokerHouse {
  /** The scenario whose market the house deals in; the trunk line wars when missing. */
  scenario?: string;
  id: BrokerId;
  name: string;
  blurb: string;
  good: GoodTrait;
  bad: BadTrait;
  /** A year's fee, as a share of the account. */
  fee: number;
  /** Commission on each purchase or sale, as a share of it. */
  commission: number;
  /** The least he will take to open an account. */
  minimum: number;
  /** The year, by the scenario's clock, he opens for business. */
  from?: number;
  /** When the house fails, by the scenario's clock, and what its customers get back on the dollar. */
  fails?: { year: number; month: number; recovers: number; text: string };
}

export const GOOD_TRAITS: Record<GoodTrait, { label: string; text: string }> = {
  governments: { label: 'Knows the bond market', text: 'Buys the bonds that pay best for their safety, and sells any issue he hears is in trouble two years before it stops paying.' },
  connected: { label: 'Hears things first', text: 'Sells an issue a year before it defaults, and gets out of stocks the month before a panic he can see coming.' },
  shrewd: { label: 'A sharp eye for value', text: 'Buys what sells below its worth and lightens what sells above it.' },
  bold: { label: 'Rides a rising market', text: 'Puts more into the stocks and commodities that have risen most this year.' },
  cheap: { label: 'Cheap', text: 'Charges half the usual fee and commission.' },
};

export const BAD_TRAITS: Record<BadTrait, { label: string; text: string }> = {
  timid: { label: 'Timid', text: 'Will not go past a balanced account, whatever you tell him.' },
  churner: { label: 'Churns the account', text: 'Trades more than he needs to, for three times the commissions.' },
  miser: { label: 'Costly', text: 'Charges twice the usual fee.' },
  plunger: { label: 'A plunger', text: 'Runs the account a step bolder than you told him.' },
  slow: { label: 'Slow', text: 'Looks at your account only once a quarter.' },
  leaky: { label: 'Loose with money', text: 'Now and then a little of the account goes missing.' },
};

export const BROKERS: Record<BrokerId, BrokerHouse> = {
  fisk: {
    id: 'fisk', name: 'Fisk and Hatch', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 25_000,
    blurb: 'Harvey Fisk and Alfrederick Hatch sold the war loans for Jay Cooke and deal in little else but governments and the best railroad bonds.',
    fails: { year: 1873, month: 9, recovers: 1, text: 'Fisk and Hatch suspend, caught with the Central Pacific bonds nobody will buy. They promise to pay every customer in full, and in six months they do.' },
  },
  clews: {
    id: 'clews', name: 'Henry Clews and Company', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 25_000,
    blurb: 'An Englishman who made his name selling government bonds and knows every man worth knowing on the Street, and how much each of them owes.',
    fails: { year: 1873, month: 9, recovers: 0.7, text: 'Henry Clews and Company fail in the panic, with the Southern railroad bonds they backed worth nothing. Customers will get about seventy cents on the dollar, in six months.' },
  },
  sage: {
    id: 'sage', name: 'Russell Sage', good: 'shrewd', bad: 'miser', fee: 0.01, commission: 0.0025, minimum: 50_000,
    blurb: 'A Troy grocer who became the richest money lender in New York. He buys what nobody wants, waits, and charges for his patience.',
  },
  lockwood: {
    id: 'lockwood', name: 'Lockwood and Company', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 10_000,
    blurb: 'LeGrand Lockwood\'s house runs with the market and runs ahead of it. It has made a great deal of money for its customers so far.',
    fails: { year: 1869, month: 9, recovers: 0.5, text: 'Lockwood and Company fail on Black Friday, ruined by the gold corner and the Lake Shore shares they carried. Customers will get about half their money back, in six months.' },
  },
  drexel: {
    id: 'drexel', name: 'Drexel, Morgan and Company', good: 'connected', bad: 'slow', fee: 0.0075, commission: 0.00125, minimum: 100_000, from: 1871,
    blurb: 'The Philadelphia Drexels and young J. Pierpont Morgan, with the London house behind them. They take only large accounts and look at them only when they must.',
  },
  pettibone: {
    id: 'pettibone', name: 'Ezra Pettibone, curb broker', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 1_000,
    blurb: 'Deals on the sidewalk in Broad Street for anyone with money in his hand. He is cheap, and he is usually honest.',
  },
  // Capel Court, in the years of the Mania.
  mullens: {
    scenario: 'railway-mania-1844', id: 'mullens', name: 'Mullens, Marshall and Company', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'The Government broker, who buys Consols for the Commissioners of the National Debt. He thinks railway scrip a thing for clerks and curates.',
  },
  foster: {
    scenario: 'railway-mania-1844', id: 'foster', name: 'Foster and Braithwaite', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Quaker brokers who were dealing in railway shares before anyone else in the House would touch them. Careful, sound, and in no hurry.',
  },
  capel: {
    scenario: 'railway-mania-1844', id: 'capel', name: 'James Capel and Company', good: 'connected', bad: 'miser', fee: 0.01, commission: 0.0025, minimum: 10_000,
    blurb: 'An old house with friends at the Bank and in the great banking parlors. It hears things a week before the newspapers, and charges as if it knew it.',
  },
  hobbs: {
    scenario: 'railway-mania-1844', id: 'hobbs', name: 'Hobbs and Rennard, of Liverpool', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 2_000,
    blurb: 'Brokers on the Liverpool share market, where they deal in scrip from breakfast to midnight. Their customers have done very well so far.',
    fails: { year: 1847, month: 10, recovers: 0.35, text: 'Hobbs and Rennard of Liverpool stop payment, carrying scrip on which every call has fallen due at once. Customers will get about seven shillings in the pound, in six months.' },
  },
  pike: {
    scenario: 'railway-mania-1844', id: 'pike', name: 'Jonas Pike, outside broker', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 200,
    blurb: 'Not a member of the House. He deals in the alley behind it, in Exchange Alley, for anyone with a sovereign in his hand, and keeps a little of most of them.',
  },
  // Third Street, Cincinnati, and Wall Street by letter, in the railroad fever years.
  prime: {
    scenario: 'indiana-1840', id: 'prime', name: 'Prime, Ward and King', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'The first house in Wall Street, agents of the Barings, who sold the state bonds of the West to London and have regretted it ever since. They will not touch a railroad.',
    fails: { year: 1847, month: 4, recovers: 0.6, text: 'Prime, Ward and Company fail, holding Western state bonds they could never sell. Customers will get about sixty cents on the dollar, in six months.' },
  },
  'in-corcoran': {
    scenario: 'indiana-1840', id: 'in-corcoran', name: 'Corcoran and Riggs', good: 'connected', bad: 'miser', fee: 0.01, commission: 0.0025, minimum: 10_000, from: 1840,
    blurb: 'Washington bankers who sold the Mexican War loan in London and dine with every Secretary of the Treasury. They know what Congress means to do before Congress does.',
  },
  'in-lanier': {
    scenario: 'indiana-1840', id: 'in-lanier', name: 'Winslow, Lanier and Company', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 5_000, from: 1849,
    blurb: 'Mr. Lanier left Madison for Wall Street to sell Western railroad bonds, and knows which Western roads are worth having. He writes once a quarter, at length.',
  },
  groesbeck: {
    scenario: 'indiana-1840', id: 'groesbeck', name: 'Groesbeck and Company, Third Street', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 1_000,
    blurb: 'Cincinnati brokers who deal in everything the city deals in, from pork, flour and bank notes to and the stock of every railroad chartered in three states. Their customers have done very well in the good years.',
    fails: { year: 1857, month: 8, recovers: 0.3, text: 'Groesbeck and Company of Cincinnati stop payment the week the Ohio Life closes, with their customers\' money in its stock and in railroad bonds nobody will buy. They will pay about thirty cents on the dollar, in six months.' },
  },
  shaver: {
    scenario: 'indiana-1840', id: 'shaver', name: 'Abner Tuttle, note shaver', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 200,
    blurb: 'Buys bank notes at a discount in the back of a dry-goods store on Washington Street, Indianapolis, and will buy or sell anything else for a little. He keeps a copy of the Bank Note Detector, and a little of most accounts.',
  },
  // The Burgstrasse in Berlin and the Exchange at Frankfurt.
  mendelssohn: {
    scenario: 'germany-1844', id: 'mendelssohn', name: 'Mendelssohn and Company', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 10_000,
    blurb: 'The philosopher\'s family, and the composer\'s, who have sold Russian and Prussian loans in the Jägerstrasse since 1815. They would rather play a quartet than a rising market.',
  },
  warschauer: {
    scenario: 'germany-1844', id: 'warschauer', name: 'Robert Warschauer and Company', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 10_000, from: 1849,
    blurb: 'Came to Berlin from Königsberg with an eye for what a thing is worth. He looks at an account once a quarter and is usually right about it.',
  },
  erlanger: {
    scenario: 'germany-1844', id: 'erlanger', name: 'Raphael Erlanger, of Frankfurt', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 10_000,
    blurb: 'Learned his trade at the Rothschilds\' and left to compete with them. He dines with envoys to the Diet and trades on what they say over the fish.',
  },
  haber: {
    scenario: 'germany-1844', id: 'haber', name: 'S. von Haber and Sons, of Karlsruhe', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Bankers to the court of Baden, with the three biggest factories in the duchy on their books. Their customers have done very well so far.',
    fails: { year: 1847, month: 12, recovers: 0.4, text: 'S. von Haber and Sons of Karlsruhe stop payment, and the three great factories of Baden with them. Customers will get about forty in the hundred, in six months.' },
  },
  krause: {
    scenario: 'germany-1844', id: 'krause', name: 'August Krause, corner broker', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 500,
    blurb: 'Not sworn, and not admitted to the floor. He deals in a coffee-house under the Stechbahn arcade for clerks, coachmen and lieutenants, and keeps a little of most of them.',
  },
  // Kabutocho in Tokyo and Kitahama in Osaka.
  komuro: {
    scenario: 'japan-1881', id: 'komuro', name: 'Komuro and Company, of Kabutocho', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 5_000,
    blurb: 'He began by buying pension bonds from samurai at their back doors, politely, and knows the price of every one there is. He does not hold with shares.',
  },
  itohei: {
    scenario: 'japan-1881', id: 'itohei', name: 'Tanaka Heihachi, called Itohei', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Silk, silver, rice, shares, and a bank to pay for them. He signs himself Itohei of All Under Heaven. He has been ruined three times and recommends it.',
    fails: { year: 1884, month: 6, recovers: 1, text: 'Tanaka Heihachi, who called himself Itohei of All Under Heaven, has died of his lungs at fifty. His books are found to balance, which astonishes everyone, and his customers will be paid in full in six months.' },
  },
  sakai: {
    scenario: 'japan-1881', id: 'sakai', name: 'Sakai Benzo', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'His cousin is a secretary in the Finance Ministry and his wife\'s brother is another. He dines with them on Tuesdays and trades on Wednesdays, and on the other days too.',
  },
  awajiya: {
    scenario: 'japan-1881', id: 'awajiya', name: 'Awajiya, of Kitahama', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'Five generations in rice at Osaka, with an abacus that belonged to the first of them. He looks at an account once a quarter and is usually right about it.',
  },
  hachiya: {
    scenario: 'japan-1881', id: 'hachiya', name: 'Hachiya, on the corner', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 200,
    blurb: 'He deals from a noodle shop opposite the Exchange for apprentices, geisha and off-duty policemen, and keeps a little of most of them.',
  },
  // Wall Street, in the years of the Central.
  'clark-dodge': {
    scenario: 'ny-central-1853', id: 'clark-dodge', name: 'Clark, Dodge and Company', good: 'governments', bad: 'timid', fee: 0.005, commission: 0.00125, minimum: 10_000,
    blurb: 'Enoch Clark\'s old house, which sold the Mexican War loan and deals in governments, state bonds and very little else.',
  },
  vermilye: {
    scenario: 'ny-central-1853', id: 'vermilye', name: 'Vermilye and Company', good: 'shrewd', bad: 'slow', fee: 0.0075, commission: 0.0025, minimum: 10_000,
    blurb: 'A careful Wall Street house that buys what is cheap and waits for it. It looks at an account when the partners have the time.',
  },
  little: {
    scenario: 'ny-central-1853', id: 'little', name: 'Jacob Little and Company', good: 'bold', bad: 'plunger', fee: 0.0075, commission: 0.0025, minimum: 5_000,
    blurb: 'The Great Bear of Wall Street, who has failed before and paid everyone back. He runs with the market, and usually ahead of it.',
    fails: { year: 1857, month: 10, recovers: 0.5, text: 'Jacob Little and Company fail for the fourth time, caught short of Erie in a rising market and then long of everything in the panic. Customers will get about half their money back, in six months.' },
  },
  jerome: {
    scenario: 'ny-central-1853', id: 'jerome', name: 'Leonard Jerome and Company', good: 'connected', bad: 'churner', fee: 0.0075, commission: 0.0025, minimum: 25_000, from: 1858,
    blurb: 'A Rochester newspaperman turned stock operator, who keeps a yacht and a box at the opera and knows every man on the Street. He trades the account hard.',
  },
  coddington: {
    scenario: 'ny-central-1853', id: 'coddington', name: 'Hiram Coddington, curb broker', good: 'cheap', bad: 'leaky', fee: 0.0025, commission: 0.001, minimum: 500,
    blurb: 'Deals on the sidewalk outside the Board for anyone with money in his hand. He is cheap, and he is usually honest.',
  },
  ...WORLD_BROKERS,
};

export const BROKER_ORDER = Object.keys(BROKERS) as BrokerId[];

/** How bold you tell him to be. */
export const RISK_LEVELS: { label: string; text: string; mix: Record<AssetKind, number> }[] = [
  { label: 'Safe', text: 'Government bonds, with a few of the soundest railroad bonds.', mix: { government: 0.85, corporate: 0.15, stock: 0, commodity: 0 } },
  { label: 'Cautious', text: 'Mostly bonds, with a little in the best stocks.', mix: { government: 0.55, corporate: 0.35, stock: 0.1, commodity: 0 } },
  { label: 'Balanced', text: 'Bonds and stocks in about equal measure.', mix: { government: 0.3, corporate: 0.3, stock: 0.35, commodity: 0.05 } },
  { label: 'Growth', text: 'Mostly stocks, with railroad bonds and a share in the commodity pits.', mix: { government: 0.1, corporate: 0.25, stock: 0.5, commodity: 0.15 } },
  { label: 'Speculative', text: 'Stocks and commodity futures, for the big gains and the big losses.', mix: { government: 0, corporate: 0.1, stock: 0.5, commodity: 0.4 } },
];

/** What he keeps in cash, against fees and withdrawals. */
const CASH_RESERVE = 0.03;

export interface BrokerAccount {
  house: BrokerId;
  /** Cash in the account. */
  cash: number;
  /** Lots held for you, by instrument. */
  held: Record<string, number>;
  /** 1 (safe) to 5 (speculative). */
  risk: number;
  /** Paid in from your cash each month. */
  monthly: number;
  /** All you have paid in and taken out. */
  paidIn: number;
  takenOut: number;
  /** Fees and commissions paid. */
  fees: number;
  /** When the house has failed: months until the receiver pays, and what he will pay. */
  frozen?: { months: number; pays: number };
}

/** The scenario's own clock, whatever calendar a sandbox runs on. */
function clock(state: RailGameState): number {
  return state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;
}

export function houseOpen(state: RailGameState, h: BrokerHouse): boolean {
  if ((h.scenario ?? 'trunk-lines-1865') !== marketOf(state.scenarioId)) return false;
  const y = clock(state);
  if (h.from !== undefined && y < h.from) return false;
  // Where the houses keep books, it is open while they are good.
  const shut = houseShut(state, h.id);
  if (shut !== undefined) return !shut;
  if (h.fails && historyOn(state) && y >= h.fails.year + (h.fails.month - 1) / 12) return false;
  return true;
}

export function houseOf(state: RailGameState): BrokerHouse | undefined {
  return state.broker ? BROKERS[state.broker.house] : undefined;
}

/** The risk he will actually run, after his failings. */
export function effectiveRisk(a: BrokerAccount): number {
  const h = BROKERS[a.house];
  let r = Math.max(1, Math.min(5, Math.round(a.risk)));
  if (h.bad === 'timid') r = Math.min(3, r);
  if (h.bad === 'plunger') r = Math.min(5, r + 1);
  return r;
}

export function feeRate(h: BrokerHouse): number {
  return h.fee * (h.good === 'cheap' ? 0.5 : 1) * (h.bad === 'miser' ? 2 : 1);
}

export function commissionRate(h: BrokerHouse): number {
  return h.commission * (h.good === 'cheap' ? 0.5 : 1) * (h.bad === 'churner' ? 3 : 1);
}

const priceOf = (state: RailGameState, i: Instrument) => exchangeOf(state).prices[i.id] ?? i.base;

/** What the account is worth at the market. */
export function brokerWorth(state: RailGameState): number {
  const a = state.broker;
  if (!a) return 0;
  if (a.frozen) return a.frozen.pays;
  let w = a.cash;
  for (const [id, lots] of Object.entries(a.held)) {
    const i = INSTRUMENTS.find((x) => x.id === id);
    if (i) w += lots * i.lot * priceOf(state, i);
  }
  return w;
}

/** The house has shut: the account waits on its assignees, or on the day it opens again. Returns what it will pay. Mutates the state. */
export function freezeAccount(state: RailGameState, id: string, pays: number, months = 6): number {
  const a = state.broker;
  if (!a || a.house !== id || a.frozen) return 0;
  a.frozen = { months: Math.max(1, months), pays: Math.round(brokerWorth(state) * pays) };
  a.held = {};
  a.cash = 0;
  return a.frozen.pays;
}

/** What the account's holdings pay in a year. */
export function brokerIncome(state: RailGameState): number {
  const a = state.broker;
  if (!a || a.frozen) return 0;
  return Object.entries(a.held).reduce((s, [id, lots]) => {
    const i = INSTRUMENTS.find((x) => x.id === id);
    return !i || defaulted(state, i) ? s : s + lots * i.lot * (i.income ?? 0);
  }, 0);
}

export function hireBrokerProblem(state: RailGameState, id: BrokerId, amount: number): string | null {
  const h = BROKERS[id];
  if (!h) return 'No such house.';
  if (state.finished) return 'The game is over.';
  if (state.broker) return 'You already have a broker. Close that account first.';
  if (!houseOpen(state, h)) return h.from !== undefined && clock(state) < h.from ? `Not in business until ${h.from}.` : 'The house has failed.';
  if (!(amount >= h.minimum)) return `${h.name} will not open an account for less than ${coin(h.minimum)}.`;
  if (state.cash < amount) return 'You do not have the cash.';
  return null;
}

/** Open an account with a house. Mutates the state; the caller checks hireBrokerProblem first. */
export function hireBroker(state: RailGameState, id: BrokerId, amount: number, risk: number, monthly: number, news: RailNews[]): void {
  state.cash -= amount;
  state.broker = { house: id, cash: amount, held: {}, risk: Math.max(1, Math.min(5, Math.round(risk))), monthly: Math.max(0, Math.round(monthly)), paidIn: amount, takenOut: 0, fees: 0 };
  news.push({ kind: 'market', text: `You open an account with ${BROKERS[id].name} for ${coin(amount)}, to be run ${RISK_LEVELS[state.broker.risk - 1]!.label.toLowerCase()}.` });
  rebalance(state, state.broker, true);
}

export function depositProblem(state: RailGameState, amount: number): string | null {
  const a = state.broker;
  if (!a) return 'You have no broker.';
  if (a.frozen) return 'The house has failed, and the receiver has your account.';
  if (!(amount > 0)) return 'Name a sum.';
  if (state.cash < amount) return 'You do not have the cash.';
  return null;
}

export function deposit(state: RailGameState, amount: number): void {
  const a = state.broker!;
  state.cash -= amount;
  a.cash += amount;
  a.paidIn += amount;
  rebalance(state, a, true);
}

export function withdrawProblem(state: RailGameState, amount: number): string | null {
  const a = state.broker;
  if (!a) return 'You have no broker.';
  if (a.frozen) return 'The house has failed, and the receiver has your account.';
  if (!(amount > 0)) return 'Name a sum.';
  if (amount > brokerWorth(state) * 0.999 + 1) return 'The account is not worth so much.';
  return null;
}

/** Sell enough to pay you a sum, a little of everything, and pay it over. Mutates the state. */
export function withdraw(state: RailGameState, amount: number): number {
  const a = state.broker!;
  const h = BROKERS[a.house];
  if (a.cash < amount) {
    const held = brokerWorth(state) - a.cash;
    const share = held > 0 ? Math.min(1, (amount - a.cash) / held) : 0;
    for (const [id, lots] of Object.entries(a.held)) {
      const i = INSTRUMENTS.find((x) => x.id === id)!;
      const n = Math.min(lots, Math.ceil(lots * share));
      trade(state, a, h, i, -n);
    }
  }
  const out = Math.min(amount, a.cash);
  a.cash -= out;
  a.takenOut += out;
  state.cash += out;
  return out;
}

/** Close the account: everything sold and the money paid to you. Mutates the state. */
export function closeBroker(state: RailGameState, news: RailNews[]): number {
  const a = state.broker!;
  const h = BROKERS[a.house];
  if (a.frozen) return 0;
  for (const [id, lots] of Object.entries(a.held)) trade(state, a, h, INSTRUMENTS.find((x) => x.id === id)!, -lots);
  const out = Math.round(a.cash);
  state.cash += out;
  const gain = out + a.takenOut - a.paidIn;
  news.push({ kind: 'market', text: `You close your account with ${h.name} and take ${coin(out)}. All told it has ${gain >= 0 ? 'made' : 'lost'} you ${coin(Math.abs(Math.round(gain)))}.` });
  state.broker = undefined;
  return out;
}

/** Buy or sell for the account at the quoted price, less his commission. Mutates the account. */
function trade(state: RailGameState, a: BrokerAccount, h: BrokerHouse, i: Instrument, lots: number): void {
  if (!lots) return;
  const sum = lots * i.lot * priceOf(state, i);
  const fee = Math.abs(sum) * commissionRate(h);
  a.cash -= sum + fee;
  a.fees += fee;
  a.held[i.id] = (a.held[i.id] ?? 0) + lots;
  if (a.held[i.id]! <= 0) delete a.held[i.id];
}

/** An issue he would not hold: one that has stopped paying, or, if he hears things, one about to. */
function avoid(state: RailGameState, h: BrokerHouse, i: Instrument): boolean {
  if (defaulted(state, i)) return true;
  const warn = h.good === 'connected' ? 1 : h.good === 'governments' && (i.kind === 'government' || i.kind === 'corporate') ? 2 : 0;
  return warn > 0 && i.defaults !== undefined && clock(state) >= i.defaults - warn && (i.resumes === undefined || clock(state) < i.resumes);
}

/** How he spreads a group's share among its issues: evenly, or as his strength leads him. */
function weights(state: RailGameState, h: BrokerHouse, items: Instrument[]): number[] {
  const x = exchangeOf(state);
  return items.map((i) => {
    const p = priceOf(state, i);
    if (h.good === 'shrewd') return Math.max(0.2, Math.min(3, (trueValue(state, i) / p) ** 4));
    if (h.good === 'governments' && i.income) return Math.max(0.2, (i.income / p) * 20);
    if (h.good === 'bold' && (i.kind === 'stock' || i.kind === 'commodity')) {
      const hist = x.history[i.id] ?? [];
      const then = hist.length > 12 ? hist[hist.length - 13]! : hist[0] ?? p;
      return Math.max(0.2, Math.min(3, (p / then) ** 3));
    }
    return 1;
  });
}

/** The account as he would like it: lots of each issue. */
export function targetLots(state: RailGameState, a: BrokerAccount): Record<string, number> {
  const h = BROKERS[a.house];
  const worth = brokerWorth(state) * (1 - CASH_RESERVE);
  const mix = { ...RISK_LEVELS[effectiveRisk(a) - 1]!.mix };
  // He sees a panic coming and goes to governments for the month.
  if (h.good === 'connected' && panicNext(state)) {
    mix.government += mix.stock + mix.commodity;
    mix.stock = 0;
    mix.commodity = 0;
  }
  const out: Record<string, number> = {};
  for (const kind of Object.keys(mix) as AssetKind[]) {
    const share = mix[kind];
    if (share <= 0) continue;
    const items = INSTRUMENTS.filter((i) => i.kind === kind && listed(state, i) && !avoid(state, h, i));
    if (!items.length) continue;
    // A small account cannot hold a lot of everything: he takes the issues he likes best, as many as the money will buy a lot of each.
    const w = weights(state, h, items);
    const ranked = items.map((i, k) => ({ i, w: w[k]! })).sort((p, q) => q.w - p.w);
    const budget = worth * share;
    let pick = ranked;
    while (pick.length > 1) {
      const total = pick.reduce((s, x) => s + x.w, 0);
      if (pick.every((x) => (budget * x.w) / total >= x.i.lot * priceOf(state, x.i))) break;
      pick = pick.slice(0, -1);
    }
    const total = pick.reduce((s, x) => s + x.w, 0);
    for (const { i, w: wt } of pick) {
      const lots = Math.floor((budget * (wt / total)) / (i.lot * priceOf(state, i)));
      if (lots > 0) out[i.id] = lots;
    }
  }
  return out;
}

/** Whether history runs on its own dates in this game. */
function historyOn(state: RailGameState): boolean {
  return (!state.sandbox || state.sandbox.history) && !(state.sandbox?.shift ?? 0);
}

/** Whether a panic is due next month, by the scenario's calendar: what a man who hears things would hear. */
export function panicNext(state: RailGameState): boolean {
  const m = state.month + 1;
  return m > 12 ? panicIn(state, state.year + 1, 1) : panicIn(state, state.year, m);
}

/** Whether history brings a panic in this month of the calendar. */
export function panicIn(state: RailGameState, year: number, month: number): boolean {
  const y = year - (state.sandbox?.shift ?? 0);
  if (!historyOn(state)) return false;
  if (y === 1873 && month === 9 && nationOf(state.scenarioId) === 'us') return panic1873Due(state);
  return dayDue(state, y, month) || (y === 1869 && month === 9);
}

/** Bring the account toward the mix you asked for. A position close to its mark is left alone, unless there is new money. Mutates the account. */
function rebalance(state: RailGameState, a: BrokerAccount, fresh = false): void {
  const h = BROKERS[a.house];
  const want = targetLots(state, a);
  const ids = new Set([...Object.keys(want), ...Object.keys(a.held)]);
  // Sales first, to raise the money for the purchases.
  const order = [...ids].sort((p, q) => ((want[p] ?? 0) - (a.held[p] ?? 0)) - ((want[q] ?? 0) - (a.held[q] ?? 0)));
  for (const id of order) {
    const i = INSTRUMENTS.find((x) => x.id === id);
    if (!i) continue;
    const have = a.held[id] ?? 0;
    const goal = want[id] ?? 0;
    const diff = goal - have;
    if (!diff) continue;
    const near = goal > 0 && Math.abs(diff) / goal < 0.1;
    if (near && !fresh && h.bad !== 'churner') continue;
    if (diff > 0) {
      const afford = Math.floor(a.cash / (i.lot * priceOf(state, i) * (1 + commissionRate(h))));
      trade(state, a, h, i, Math.min(diff, Math.max(0, afford)));
    } else trade(state, a, h, i, diff);
  }
}

export function setBrokerProblem(state: RailGameState, risk: number, monthly: number): string | null {
  if (!state.broker) return 'You have no broker.';
  if (!(risk >= 1 && risk <= 5) || !Number.isInteger(risk)) return 'Choose how bold he is to be.';
  if (!(monthly >= 0)) return 'Name a monthly sum.';
  return null;
}

/** A month on the account: your monthly sum, the coupons and dividends, his fee, his trading, and his failings. Mutates the state. */
export function brokerMonth(state: RailGameState, news: RailNews[], chance: () => number): void {
  const a = state.broker;
  if (!a) return;
  const h = BROKERS[a.house];
  if (a.frozen) {
    a.frozen.months -= 1;
    if (a.frozen.months <= 0) {
      state.cash += a.frozen.pays;
      a.takenOut += a.frozen.pays;
      news.push({ kind: 'market', text: `The receiver of ${h.name} pays you ${coin(a.frozen.pays)} on your account. It is closed.` });
      state.broker = undefined;
    }
    return;
  }
  // The house fails, and the receiver takes the account.
  const shut = houseShut(state, h.id);
  if (shut) {
    freezeAccount(state, h.id, shut.pays);
    news.push({ kind: 'market', text: `${h.name} has shut its doors with your account inside. Customers will get about ${partSaid(state, shut.pays)}, in six months.` });
    return;
  }
  if (shut === undefined && h.fails && historyOn(state)) {
    const y = state.year - (state.sandbox?.shift ?? 0);
    if (y === h.fails.year && state.month === h.fails.month) {
      const pays = Math.round(brokerWorth(state) * h.fails.recovers);
      a.frozen = { months: 6, pays };
      a.held = {};
      a.cash = 0;
      news.push({ kind: 'market', text: h.fails.text });
      return;
    }
  }
  if (a.monthly > 0) {
    if (state.cash >= a.monthly) {
      state.cash -= a.monthly;
      a.cash += a.monthly;
      a.paidIn += a.monthly;
    } else news.push({ kind: 'market', text: `You have not the ${coin(a.monthly)} to send ${h.name} this month.` });
  }
  a.cash += brokerIncome(state) / 12;
  const fee = (brokerWorth(state) * feeRate(h)) / 12;
  a.cash -= fee;
  a.fees += fee;
  if (h.bad === 'leaky' && chance() < 0.02) {
    const lost = Math.round(brokerWorth(state) * (0.02 + chance() * 0.03));
    if (lost > 0) {
      // He sells what he must to cover it.
      if (a.cash < lost) withdraw(state, 0);
      a.cash -= lost;
      news.push({ kind: 'market', text: `Your statement from ${h.name} is ${coin(lost)} short. He calls it an error of the clerks and promises it will not happen again.` });
    }
  }
  if (h.bad !== 'slow' || state.month % 3 === 0 || a.monthly > 0) rebalance(state, a, h.bad === 'slow' ? false : a.cash > brokerWorth(state) * 0.08);
  // An account in debt sells to pay its fees.
  if (a.cash < 0) {
    for (const [id, lots] of Object.entries(a.held)) {
      if (a.cash >= 0) break;
      const i = INSTRUMENTS.find((x) => x.id === id)!;
      const n = Math.min(lots, Math.ceil(-a.cash / (i.lot * priceOf(state, i))));
      trade(state, a, h, i, -n);
    }
  }
}
