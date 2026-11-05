import type { Network } from './network';
import type { City, Railroad } from './types';

// Building new track and paying for it. A president surveys a route, buys a
// charter from the state legislature, then lays track month by month out of
// the company's treasury. When the treasury runs dry the company borrows on
// floating debt at a stiff rate, and a line that cannot carry its debts goes
// to a receiver.

/** Lawyers, lobbyists and legislators for a charter. */
export const CHARTER_COST = 25_000;
/** Months the legislature takes to vote. */
export const CHARTER_MONTHS = 2;
/** Chance a charter passes. */
export const CHARTER_ODDS = 0.75;
/** Construction cost per mile on easy ground, with equipment. */
export const COST_PER_MILE = 32_000;
/** Hill country at both ends of a line costs this much more. */
export const HILL_FACTOR = 1.7;
/** Miles of track laid in a month. */
export const BUILD_PACE = 10;
/** Track wanders: miles of road per mile on the map. */
export const ROUTE_FACTOR = 1.25;
/** Longest line that can be chartered in one go. */
export const MAX_SURVEY_MILES = 400;
/** Interest on floating debt, a year. */
export const FLOATING_RATE = 0.1;
/** A company goes to a receiver when its floating debt passes this share of its capital. */
export const RECEIVERSHIP_LIMIT = 0.12;
/** Contractors stop work when floating debt would pass this share of the receivership limit. */
export const CONTRACTOR_CREDIT = 0.75;
/** Months a receiver runs a line before it is reorganised. */
export const RECEIVERSHIP_MONTHS = 12;
/** New shares sell at this share of the market price. */
export const STOCK_ISSUE_DISCOUNT = 0.9;
/** Construction bonds can be sold up to this share of the work still to do. */
export const CONSTRUCTION_BOND_SHARE = 0.8;
/** Bankers keep this share of a bond issue as their commission. */
export const BOND_COMMISSION = 0.02;
/** Most new stock a company can sell at once, as a share of what it has. */
export const MAX_STOCK_ISSUE = 0.25;
/** The smallest company you can charter. */
export const MIN_FOUNDING_CAPITAL = 100_000;
/** Reorganised floating debt becomes bonds at this rate. */
export const REORGANISATION_RATE = 0.06;

export interface Project {
  id: string;
  railroad: string;
  /** Who started it: 'player' or a baron. Work stops if they lose the line. Defaults to you. */
  owner?: string;
  from: string;
  to: string;
  miles: number;
  cost: number;
  spent: number;
  stage: 'charter' | 'building';
  /** Months until the legislature votes, while chartering. */
  monthsLeft: number;
  /** The contractors have stopped for want of money. */
  stalled?: boolean;
  /** Someone has paid the legislature to pass or refuse the charter. */
  bribed?: 'pass' | 'block';
  /** A baron's lobbyists are working against it; false once checked and left alone. */
  contested?: boolean;
}

export interface Survey {
  miles: number;
  cost: number;
  months: number;
  hilly: boolean;
}

function haversineMiles(a: City, b: City): number {
  const R = 3959;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function survey(network: Network, from: string, to: string): Survey | null {
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b || a.id === b.id) return null;
  const miles = Math.round(haversineMiles(a, b) * ROUTE_FACTOR);
  // Hill country at both ends costs the full premium; at one end, half of it.
  const hillEnds = (a.hilly ? 1 : 0) + (b.hilly ? 1 : 0);
  const hilly = hillEnds > 0;
  const cost = Math.round((miles * COST_PER_MILE * (1 + ((HILL_FACTOR - 1) * hillEnds) / 2)) / 1000) * 1000;
  return { miles, cost, months: Math.ceil(miles / BUILD_PACE), hilly };
}

const samePair = (a1: string, b1: string, a2: string, b2: string) => (a1 === a2 && b1 === b2) || (a1 === b2 && b1 === a2);

/** Why a line can't be surveyed for this railroad, or null if it can. */
export function surveyProblem(network: Network, railroad: Railroad, projects: Project[], from: string, to: string): string | null {
  if (!from || !to) return 'Choose both ends.';
  if (from === to) return 'Choose two different cities.';
  const s = survey(network, from, to);
  if (!s) return 'Unknown city.';
  if (s.miles > MAX_SURVEY_MILES) return `That is ${s.miles} miles; charters run to ${MAX_SURVEY_MILES} at most.`;
  if (railroad.segments.some((seg) => samePair(seg.from, seg.to, from, to))) return 'The line already runs there.';
  if (projects.some((p) => p.railroad === railroad.id && samePair(p.from, p.to, from, to))) return 'That line is already under way.';
  if (railroad.segments.length > 0) {
    const served = new Set(railroad.segments.flatMap((seg) => [seg.from, seg.to]));
    const pending = new Set(projects.filter((p) => p.railroad === railroad.id).flatMap((p) => [p.from, p.to]));
    if (!served.has(from) && !served.has(to) && !pending.has(from) && !pending.has(to)) return 'A new line must start from a city the railroad already reaches.';
  }
  return null;
}

export interface BondOffer {
  rate: number;
  /** Secured on the company's earnings, or on the line being built. */
  security: 'earnings' | 'construction';
}

/**
 * What the market would ask for a bond issue, or null if it won't take it.
 * Bankers lend on earnings that cover the interest with room to spare; a
 * line with thin earnings can still sell construction bonds secured on the
 * track it is laying, at a higher rate.
 */
export function bondOffer(opts: {
  operatingIncome: number; bondInterest: number; amount: number; market: number; buildingLeft: number; constructionBonds: number;
  /** After a panic: lenders want more cover and won't fund construction. */
  crunch?: boolean;
  /** Extra interest a notorious borrower pays. */
  premium?: number;
}): BondOffer | null {
  const { operatingIncome, bondInterest, amount, market, buildingLeft } = opts;
  if (amount <= 0) return null;
  const premium = (market < 0.95 ? 0.01 : 0) + (opts.premium ?? 0);
  const tighten = opts.crunch ? 1.5 : 1;
  for (const [rate, cover] of [[0.06, 2.5], [0.07, 1.8], [0.08, 1.3]] as const) {
    const r = rate + premium;
    if (operatingIncome > 0 && operatingIncome / (bondInterest + amount * r) >= cover * tighten) return { rate: r, security: 'earnings' };
  }
  if (opts.crunch) return null;
  if (buildingLeft > 0 && opts.constructionBonds + amount <= buildingLeft * CONSTRUCTION_BOND_SHARE + Math.max(0, operatingIncome) * 5) {
    return { rate: 0.09 + premium, security: 'construction' };
  }
  return null;
}
