import { eraOf, GERMANY, INDIANA, JAPAN, MANIA, marketOf } from './era';
import { NEW_YORK_HOUSES, TRUNK_HOUSES, WESTERN_HOUSES } from './scenarios/housesAmerica';
import { BRITISH_HOUSES } from './scenarios/housesBritain';
import { GERMAN_HOUSES } from './scenarios/housesGermany';
import { JAPANESE_HOUSES } from './scenarios/housesJapan';
import { WORLD_HOUSE_MARKETS } from './worldMaps/banking';

// The houses that hold a country's ready money: who they are, how big, how
// bold, whose bonds they sell, who borrows from them and what each has staked
// itself on. bankBooks.ts keeps their books. Every market has its own houses:
// Wall Street after the war and before it, Cincinnati and the West, the City
// of London and the North, the Rhine, Frankfurt and Berlin, and Tokyo and
// Osaka. The figures are the size of the real houses, rounded.

/** What a house has sunk its depositors' money in. It cannot be called back in a week. */
export interface Venture {
  name: string;
  /** Months, counted from the year nought, from its first money to its last. */
  from: number;
  until: number;
  /** The part of its deposits gone into it by the end, and how far that may run over or under. */
  part: number;
  play: number;
  /** What it would fetch, as a part of its cost, month by month. */
  worth: readonly (readonly [at: number, worth: number])[];
  /** What it is worth at least while the house itself stands behind it and buys what is offered. */
  holds?: number;
  /** Another house, whose failure leaves nothing of it. */
  with?: string;
}

export interface BankHouse {
  /** The same as its id among the bond houses (banks.ts) or the brokers (broker.ts), where it is one of them. */
  id: string;
  /** The same firm under another id: its partners deal on the Exchange as well as in bonds. */
  alias?: string;
  name: string;
  /** Its name inside a sentence. */
  said: string;
  city: string;
  blurb: string;
  /** The partners' own money, and what others keep with it, in an ordinary year at the opening. */
  capital: number;
  deposits: number;
  /** The part of its deposits it keeps in the till. */
  till: number;
  /** The month it opens, and the month it is wound up, counted from the year nought. */
  from?: number;
  until?: number;
  /** The house that has its business when it is wound up, and what the papers say that day. */
  heir?: string;
  passes?: string;
  /** Deals on the Exchange for others, and feels a broken market first. */
  broker?: boolean;
  /** Sells railroad bonds. */
  sells?: boolean;
  /** Across the ocean. Its fall is felt here by cable and by the gold that goes out. */
  abroad?: boolean;
  /** The baron whose money is in it, and who goes down with it in part. */
  partner?: string;
  /** Opens its doors again however badly it is caught, and why. */
  saved?: string;
  /** Its shareholders answer for all it owes, so everyone else is paid to the last penny, and it does not open again. */
  unlimited?: boolean;
  /** Is wound up when it shuts, however much it could pay. */
  ends?: boolean;
  ventures?: readonly Venture[];
}

/** A house that went down in history: when, what it paid, and when it opened again, if it did. */
export interface Fall { at: number; pays: number; back?: number }

/** The houses of one market, and who deals with whom. */
export interface HouseMarket {
  /** What money earns there against New York. What the houses pay their depositors and spend on themselves goes by it. */
  money: number;
  /** Shareholders put more into a sound house as the country grows, and do not leave it to what the house earns. */
  fresh?: boolean;
  /** The year the houses' sums are for, how fast all of them grow, and the least and the most they come to. */
  base: number;
  growth: number;
  span: readonly [least: number, most: number];
  houses: readonly BankHouse[];
  /** The house that has a road's bonds to sell. */
  agents: Readonly<Record<string, string>>;
  /** The house a rival goes to first when he borrows on his shares. */
  carriers: Readonly<Record<string, string>>;
  /** Where a man with no house of his own goes, the first of them that is open. */
  lead: readonly string[];
  /** The banks that are left with some of every great road's bonds, and how many bonds make a road great. */
  great: readonly string[];
  greatFrom: number;
  /** When the houses went down in history, for games saved before they kept books, or begun after it. */
  fell: Readonly<Record<string, Fall>>;
  /** What a bold house sinks its money in where history is not on its own dates. */
  wild: readonly string[];
}

const MARKETS: Record<string, HouseMarket> = {
  'trunk-lines-1865': TRUNK_HOUSES, 'ny-central-1853': NEW_YORK_HOUSES, [INDIANA]: WESTERN_HOUSES, [MANIA]: BRITISH_HOUSES, [GERMANY]: GERMAN_HOUSES, [JAPAN]: JAPANESE_HOUSES, ...WORLD_HOUSE_MARKETS,
};

/** The houses a scenario's map deals with. */
export const houseMarket = (scenarioId: string): HouseMarket => MARKETS[marketOf(scenarioId)] ?? TRUNK_HOUSES;

/** Whether a house goes by this id. */
export const isHouse = (h: BankHouse, id: string): boolean => h.id === id || h.alias === id;

/** A house of the country in hand. */
export const bankHouse = (id: string): BankHouse | undefined => houseMarket(eraOf()).houses.find((h) => isHouse(h, id));
