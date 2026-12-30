import type { LaneKey } from './carriage';
import type { Department } from './costs';
import type { StretchKey } from './operations';
import { MONTH_NAMES } from './railGame';
import type { Good } from './regionMarkets';
import type { Freight } from './types';
import type { PartId } from './worthBook';

// What a page of the Statistician's Office is: a place on a path, a period, a
// way of splitting it, and what comes of those. statistician.ts fills in the
// pages of the roads, yours and other people's, officeFortune.ts those of your
// own money, officeBarons.ts the barons' and officeCountry.ts the markets' and
// the towns'.

/** What gained or lost for you, as officeFortune.ts groups what you own with the cash it brings and takes. */
export type VentureId = 'paper' | 'works' | 'shipping' | 'abroad' | 'lots' | 'pools' | 'things' | 'lent' | 'broker' | 'shell' | 'banker' | 'backers';
/** One head of the accounts of a works, a company or a shipping line. */
export type EntryId =
  | 'sales' | 'costs' | 'inputs' | 'carriage' | 'wages' | 'upkeep' | 'coupons' | 'office' | 'forfeits' | 'notes'
  | 'freight' | 'fares' | 'crew' | 'fuel' | 'port' | 'repairs' | 'insurance' | 'agents' | 'losses';

export type Step =
  // Your fortune.
  | { k: 'worth' }
  | { k: 'part'; id: PartId }
  /** One thing you own, by its key in the worth book. */
  | { k: 'item'; id: string }
  /** What moved your cash, by the cash book's name for it. */
  | { k: 'flow'; id: string }
  /** Who paid you, or whom you paid. */
  | { k: 'payer'; id: string }
  | { k: 'gain'; id: VentureId }
  /** The books of a works ("works:1"), a company ("company:2") or a shipping line ("line:3"). */
  | { k: 'firm'; id: string }
  | { k: 'entry'; id: EntryId }
  // Your roads.
  | { k: 'road'; id: string }
  | { k: 'gross' }
  | { k: 'expenses' }
  | { k: 'interest' }
  | { k: 'freight'; id: Freight }
  | { k: 'local' }
  | { k: 'stretch'; id: StretchKey }
  | { k: 'from'; id: string }
  | { k: 'to'; id: string }
  | { k: 'lane'; id: LaneKey }
  /** Keeping up the line itself, which belongs to no lane. */
  | { k: 'standing' }
  /** What contracts with the works came to after the month was closed. */
  | { k: 'settled' }
  | { k: 'dept'; id: Department }
  | { k: 'cost'; id: string }
  // The world outside.
  /** The roads other people run. */
  | { k: 'rivals' }
  /** The roads in one pair of hands, by whoever holds the chair: a baron, a board or the state. */
  | { k: 'run'; id: string }
  /** The barons, and you among them. */
  | { k: 'barons' }
  | { k: 'baron'; id: string }
  /** One kind of thing a baron owns. */
  | { k: 'stake'; id: StakeId }
  | { k: 'markets' }
  | { k: 'good'; id: Good | 'wages' }
  | { k: 'region'; id: string }
  /** What is in store of a good, and what the month did to it. */
  | { k: 'store' }
  | { k: 'towns' }
  | { k: 'state'; id: string }
  | { k: 'town'; id: string }
  /** The pages you have kept, all on one. */
  | { k: 'plates' };

/** What a baron's fortune is in. */
export type StakeId = 'cash' | 'shares' | 'bonds' | 'firms' | 'owed';

export type SplitId =
  | 'kind' | 'item' | 'moved' | 'holding' | 'payer' | 'works' | 'buyer'
  | 'run' | 'baron' | 'good' | 'region' | 'state' | 'town'
  | 'road' | 'account' | 'goods' | 'lane' | 'from' | 'to' | 'stretch' | 'traffic' | 'dept' | 'cost' | 'craft' | 'time';

/** A month, the last three or twelve to a month, every year there is a book for, or one year of those. Without an end it runs to the last month closed. */
export type Period =
  | { unit: 'month' | 'quarter' | 'year'; end?: number }
  | { unit: 'all' }
  | { unit: 'one'; year: number };

/** What a page is set beside: the period before, the same months a year before, or over the same months another road, the roads in one pair of hands, another baron or another region. */
export type Beside = 'before' | 'lastYear' | 'none' | { road: string } | { run: string } | { baron: string } | { region: string };

export interface OfficeView {
  path: Step[];
  split?: SplitId;
  period: Period;
  beside: Beside;
  /** The map or the ranks, where you have asked for one and not the other. */
  picture?: 'map' | 'ranks';
}

/** The first page: what you are worth. An empty path is all your roads together. */
export const OPENING_VIEW: OfficeView = { path: [{ k: 'worth' }], period: { unit: 'year' }, beside: 'before' };

// ---- Months, counted from the year nought ----

export const LONG: Record<'month' | 'quarter' | 'year', number> = { month: 1, quarter: 3, year: 12 };
export const at = (d: { year: number; month: number }): number => d.year * 12 + d.month - 1;
export const yearAt = (i: number): number => Math.floor(i / 12);
export const monthAt = (i: number): number => (i % 12) + 1;
export const monthLabel = (i: number): string => `${MONTH_NAMES[monthAt(i) - 1]} ${yearAt(i)}`;
/** From one month to another in words, with the year once where it is the same. */
export const monthsLabel = (a: number, b: number): string =>
  a === b ? monthLabel(b) : yearAt(a) === yearAt(b) ? `${MONTH_NAMES[monthAt(a) - 1]} to ${monthLabel(b)}` : `${monthLabel(a)} to ${monthLabel(b)}`;

/** Two steps that lead to the same place. */
export const sameStep = (a: Step | undefined, b: Step | undefined): boolean => a?.k === b?.k && (a as { id?: string } | undefined)?.id === (b as { id?: string } | undefined)?.id;

// ---- The page ----

/** What a figure is counted in. A usual is a part of what is usual, 1 being just that. */
export type Unit = 'money' | 'price' | 'tons' | 'count' | 'usual' | 'share';

/** A column of a page's own beside the figure. */
export interface Extra {
  id: string;
  label: string;
  tip: string;
  as: Unit;
  /** It can be more or less than nothing, and is written with its sign. Where less is worse, that is in the ink of losses. */
  tone?: 'down' | 'sign';
  /** Its lines add up to something worth a sum. */
  sums?: boolean;
}

/** What one place on the path comes to. */
export interface Figures {
  /** The figure the page is about: net earnings, dollars earned, or dollars spent. */
  main: number;
  /** For traffic: what it paid, what hauling it cost and what was left, where the costs were kept. */
  earned?: number;
  cost?: number;
  cleared?: number;
  /** Tons carried, and passengers. */
  tons?: number;
  riders?: number;
}

export interface Part extends Figures {
  key: string;
  label: string;
  tip?: string;
  /** A word more beside the name: the count and the price of a trade. */
  note?: string;
  /** Where it leads, if it opens. */
  step?: Step;
  /** The period it leads to, for a month or a year of the page. */
  period?: Period;
  /** A page about the same thing that counts something else, for a line that has no page of its own. */
  view?: Pick<OfficeView, 'path' | 'split'>;
  /** The same part over what the page is set beside. */
  beside?: number;
  /** Money going out, on a page of what came in less what went out: its own page counts it the other way up. */
  out?: boolean;
  /** Not one thing but what is left over. */
  rest?: boolean;
  /** Where a page of changes begins: it stands first and is no change itself. */
  start?: boolean;
  /** How many are held, the price of one, and what they paid you over the period. */
  count?: number;
  price?: number;
  paid?: number;
  /** Its figures for the page's own columns. */
  more?: Record<string, number>;
  /** Its months, for a page that is a plate of small pictures. */
  trend?: TrendPoint[];
}

/** A point of the line that runs under a page's figure. */
export interface TrendPoint {
  month: number;
  label: string;
  value: number;
  within: boolean;
  /** The day the game began or the month in hand, which has no page of its own. */
  shut?: boolean;
}

/** A figure beside the page's own. */
export interface Fact {
  label: string;
  value: number | string;
  /** Dollars, a count, a price as the tape prints it, a price to the cent or a part of the whole. Words are printed as they are. */
  as?: 'money' | 'count' | 'price' | 'cents' | 'share';
  sub?: string;
  tip?: string;
  tone?: 'up' | 'down';
  /** The page it opens. */
  to?: OfficeView;
}

export interface OfficePage extends Figures {
  view: OfficeView;
  /** Each step of the path with its name, the first page first. */
  crumbs: { label: string; path: Step[] }[];
  title: string;
  /** What the figure is: net earnings, earned, cost to haul and so on. */
  measure: string;
  /** What it is counted in, where that is not money. */
  unit?: Unit;
  /** A list of several things, with no one figure over them. Each has a small picture of its months. */
  bare?: boolean;
  /** Costs are what the page counts, so more is worse. */
  spending: boolean;
  /** The page is about traffic, so what it paid and what it cost stand side by side. */
  traffic: boolean;
  /** The page is about traffic that can be drawn along the lines of the map, as its first picture or as well as another. */
  map?: 'first' | 'also';
  /** The road whose books these are. */
  road?: string;
  period: string;
  /** The figure stands at a day rather than runs over a period: how to say which. */
  asOf?: string;
  /** Months the books hold of the period. */
  months: number;
  /** The period one length earlier or later, where there is one in the books. */
  earlier?: Period;
  later?: Period;
  besideLabel?: string;
  /** What the change is counted from, in a few words. */
  since?: string;
  /** The same figure over what it is set beside. */
  beside?: number;
  splits: SplitId[];
  split?: SplitId;
  /** The split it is in, called something else on this page. */
  splitName?: string;
  /** Any of its splits called something else on this page. */
  splitNames?: Partial<Record<SplitId, string>>;
  parts: Part[];
  /** The parts do not add up to the page: each month's balance by itself. */
  apart?: boolean;
  /** The page is the average of its parts and not their sum. */
  average?: boolean;
  /** What the parts count, where that is not what the page does. */
  partMeasure?: string;
  /** The time the parts are of, where that is not the page's. */
  partWhen?: string;
  /** Columns of the page's own. */
  extras?: Extra[];
  /** What the count column counts. */
  counts?: string;
  /** The page month by month over all the months kept. */
  trend: TrendPoint[];
  /** The trend goes by the year. */
  yearly?: boolean;
  facts: Fact[];
  /** What else the page can be set beside than an earlier time, in groups. */
  besides?: { group: string; label: string; to: Beside }[];
  /** The earlier times it can be set beside, where not both. */
  times?: ('before' | 'lastYear')[];
  /** The periods it can be asked for, where they are not the usual four. A page of one day only has none. */
  periods?: { unit: Period['unit']; label: string; tip: string }[];
  /** Other books that belong to the thing on the page. */
  doors: { label: string; tip?: string; to: OfficeView }[];
  /** Lanes by name on the page that cost more to haul than they pay, and what they lost. */
  losing?: { lanes: number; of: number; lost: number };
  /** The first month whose hauling costs were kept, when the period starts before it. */
  costsFrom?: string;
  /** The figures are shared out of a lump sum rather than booked one by one. */
  shared?: string;
}
