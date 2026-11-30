import { normalizeStops, stopsSurvey, type StopLevel, type StopsSurvey } from './towns';
import { eraOf, isMania, onEra } from './era';
import type { Network } from './network';
import { bridgeBarred, bridgeFactor, bridgeOpens, isMajorRiver, RIVERS, riversCrossed, type River } from './rivers';
import type { City, Railroad } from './types';
import { BRIDGE_TYPES, bridgeTypeOpen, chosenType, crossingCost, crossingMonths, type BridgeType, type CrossingSurvey } from './bridgeTypes';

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
export const CONSTRUCTION_BOND_SHARE = 0.6;
/** Bankers keep this share of a bond issue as their commission. */
export const BOND_COMMISSION = 0.02;
/** Most new stock a company can sell at once, as a share of what it has. */
export const MAX_STOCK_ISSUE = 0.5;
/** The smallest company you can charter. */
export const MIN_FOUNDING_CAPITAL = 100_000;
/** Reorganised floating debt becomes bonds at this rate. */
export const REORGANISATION_RATE = 0.06;

/** Steel rails are rolled in America from this year. */
export const STEEL_YEAR = 1867;
/** Rails are about this share of what a mile of railroad costs. */
const RAIL_SHARE = 0.25;
/** A second track costs this much more than the first: the grading is shared. */
export const DOUBLE_EXTRA = 0.6;
/** Laying two tracks slows the gangs by this factor. */
const DOUBLE_PACE = 1 / 1.3;
/** Running through the towns: longer, but richer in local business. */
export const TOWNS_MILES = 1.12;
export const TOWNS_LOCAL = 1.4;
/** Contractors charge more when paid in paper: bonds at par, or stock at a discount. */
export const PAYMENT_PREMIUM = { cash: 1, bonds: 1.06, stock: 1.12 } as const;
/** Contractors' bonds pay this interest. */
export const CONTRACTOR_BOND_RATE = 0.08;
/** Contractors take stock at this share of the market price. */
export const CONTRACTOR_STOCK_PRICE = 0.75;

export type Payment = keyof typeof PAYMENT_PREMIUM;

/** How a contract is paid: shares of it in treasury cash, in the company's bonds and in its new stock. They add to 1. */
export interface PayMix {
  cash: number;
  bonds: number;
  stock: number;
}

/** The mix a contract is paid in: its own, or the one way of paying older saves named. */
export function payMix(spec: { payment?: Payment; mix?: PayMix } | undefined): PayMix {
  const m = spec?.mix;
  if (m) {
    const c = Math.max(0, Number(m.cash) || 0);
    const b = Math.max(0, Number(m.bonds) || 0);
    const k = Math.max(0, Number(m.stock) || 0);
    const sum = c + b + k;
    if (sum > 0) return { cash: c / sum, bonds: b / sum, stock: k / sum };
  }
  const p = spec?.payment ?? 'cash';
  return { cash: p === 'cash' ? 1 : 0, bonds: p === 'bonds' ? 1 : 0, stock: p === 'stock' ? 1 : 0 };
}

/** What the contractors add for being paid in paper, over the mix. */
export function payPremium(mix: PayMix): number {
  return mix.cash * PAYMENT_PREMIUM.cash + mix.bonds * PAYMENT_PREMIUM.bonds + mix.stock * PAYMENT_PREMIUM.stock;
}
export type RailKind = 'iron' | 'steel';
export type BuildQuality = 'cheap' | 'standard' | 'first-class';

export const QUALITY: Record<BuildQuality, { label: string; cost: number; condition: number; text: string }> = {
  cheap: { label: 'Cheap and quick', cost: 0.75, condition: 0.45, text: 'Light rail on unballasted dirt, with wooden trestles. It wears out fast and wrecks trains.' },
  standard: { label: 'Standard', cost: 1, condition: 0.7, get text() { return isMania(eraOf()) ? 'A sound English line: well ballasted, with stone bridges and work left for later.' : 'The usual American road: sound enough, with work left for later.'; } },
  'first-class': { label: 'First class', cost: 1.3, condition: 0.92, text: 'Stone ballast, heavy rail and iron bridges, built to the English standard.' },
};

export interface Contractor {
  id: string;
  name: string;
  blurb: string;
  /** Price against the usual. */
  price: number;
  /** Speed against the usual 10 miles a month. */
  pace: number;
  /** 1 sends honest bills and lays what was paid for; lower pads both. */
  honesty: number;
  /** Multiplies the hill country premium: below 1 for mountain men. */
  hills: number;
}

export const CONTRACTORS: Contractor[] = [
  { id: 'local', name: 'Local contractors', blurb: 'Whoever the division engineer can hire along the route. Fair prices and steady work.', price: 1, pace: 1, honesty: 0.85, hills: 1 },
  { id: 'casement', name: 'Casement Brothers', blurb: 'Jack and Dan Casement drill their gangs like an army and lay track faster than anyone alive. Flat country suits them best.', price: 1.08, pace: 1.5, honesty: 0.95, hills: 1.15 },
  { id: 'crocker', name: 'Crocker and Company', blurb: 'Charles Crocker\'s men blast through mountains that stop other contractors. They are not cheap, and they keep their own books.', price: 1.15, pace: 1.1, honesty: 0.7, hills: 0.5 },
  { id: 'bascom', name: 'Bascom, Tuttle and Company', blurb: 'The lowest bid in every county. Their bills have a way of growing, and their ties of shrinking.', price: 0.85, pace: 0.9, honesty: 0.35, hills: 1.1 },
];

// The contractors of the Mania, in the same four places on the list.
const AMERICAN_CONTRACTORS = CONTRACTORS.map((c) => ({ ...c }));
const BRITISH_CONTRACTOR_WORDS: Record<string, { name: string; blurb: string }> = {
  local: { name: 'Local contractors', blurb: 'Whoever the resident engineer can let the work to along the route, a few miles at a time. Fair prices and steady work.' },
  casement: { name: 'Thomas Brassey', blurb: 'Mr. Brassey has agents in every county and ten thousand navvies, pays them on the nail and keeps his word. Open country suits him best.' },
  crocker: { name: 'McIntosh and Son', blurb: 'Old canal men who will tunnel through anything the engineer puts in front of them. They are not cheap, and they keep their own books.' },
  bascom: { name: 'Tapley, Rudge and Company', blurb: 'The lowest tender in every county. Their bills have a way of growing, and their ballast of shrinking.' },
};
onEra((id) => {
  CONTRACTORS.forEach((c, i) => Object.assign(c, AMERICAN_CONTRACTORS[i], isMania(id) ? BRITISH_CONTRACTOR_WORDS[c.id] ?? {} : {}));
});

/** Your own construction company: it sublets the work at cost and keeps the markup for you. */
export const SHELL_CONTRACTOR: Contractor = { id: 'shell', name: 'Your construction company', blurb: 'It sublets the work to honest gangs at cost and sends you the difference.', price: 1, pace: 1, honesty: 1, hills: 1 };

export const contractorById = (id: string | undefined): Contractor => (id === 'shell' ? SHELL_CONTRACTOR : CONTRACTORS.find((c) => c.id === id) ?? CONTRACTORS[0]!);

/** Your company's markup on a contract, from its name. */
/** Markups your construction company can bill at, by percent over cost. */
export const SHELL_MARKUPS: Record<string, number> = { '5': 1.05, '10': 1.1, '20': 1.2, '35': 1.35 };

/** How the line is to be built, and by whom. */
export interface BuildSpec {
  contractor: string;
  payment: Payment;
  double: boolean;
  rail: RailKind;
  quality: BuildQuality;
  /** Old saves: bend the line through the towns along the way. */
  towns: boolean;
  /** Where the line stops between its ends: nowhere, at the towns, or at the villages too. */
  stops?: StopLevel;
  /** Your own company's markup, when it holds the contract. */
  markup?: string;
  /** Cash, bonds and stock together; older saves name one way of paying in `payment`. */
  mix?: PayMix;
  /** How each great river on the way is crossed; the engineer's choice for any not named. */
  crossings?: Record<string, BridgeType>;
}

/** Who does a job and how they are paid: new track, a second track or steel, or a change of gauge. */
export interface ContractTerms {
  contractor: string;
  markup?: string;
  payment?: Payment;
  mix?: PayMix;
}

/** What a contractor's terms do to the plain cost of a job: his prices, your company's markup and the premium for paper. */
export function termsFactor(t: ContractTerms | undefined): number {
  if (!t) return 1;
  const k = contractorById(t.contractor);
  const markup = t.contractor === 'shell' ? SHELL_MARKUPS[t.markup ?? ''] ?? 1 : 1;
  return k.price * markup * payPremium(payMix(t));
}

/** Why these terms can't be had, or null. */
export function termsProblem(t: ContractTerms): string | null {
  if (t.contractor === 'shell' ? !(t.markup && t.markup in SHELL_MARKUPS) : !CONTRACTORS.some((c) => c.id === t.contractor)) return 'Unknown contractor.';
  if (t.payment !== undefined && !(t.payment in PAYMENT_PREMIUM)) return 'Unknown payment.';
  if (t.mix && ![t.mix.cash, t.mix.bonds, t.mix.stock].every((n) => Number.isFinite(n) && n >= 0)) return 'Unknown payment.';
  if (t.mix && t.mix.cash + t.mix.bonds + t.mix.stock <= 0) return 'Say how the contract is to be paid.';
  return null;
}

export const DEFAULT_SPEC: BuildSpec = { contractor: 'local', payment: 'cash', double: false, rail: 'iron', quality: 'standard', towns: false, stops: 'villages' };

/** Where a line stops, reading old saves that only said "through the towns". */
export function stopLevel(spec: BuildSpec | undefined): StopLevel {
  return normalizeStops(spec?.stops ?? (spec?.towns ? 'villages' : 'direct'));
}

/** Steel against iron rails, as extra on the whole cost of a line: dear at first, then cheaper every year. */
export function steelPremium(year: number): number {
  // Steel rails cost twice iron in 1867 and about 1.37 times by 1880.
  const t = Math.min(1, Math.max(0, (year - STEEL_YEAR) / (1880 - STEEL_YEAR)));
  return RAIL_SHARE * (2 - 0.63 * t - 1);
}

/** Why this way of building can't be had, or null. */
export function specProblem(spec: BuildSpec, year: number): string | null {
  const t = termsProblem(spec);
  if (t) return t;
  if (!(spec.quality in QUALITY)) return 'Unknown standard.';
  if (spec.rail === 'steel' && year < STEEL_YEAR) return `No American mill rolls Bessemer steel rails until ${STEEL_YEAR}.`;
  for (const [river, type] of Object.entries(spec.crossings ?? {})) {
    if (!(type in BRIDGE_TYPES)) return 'Unknown kind of crossing.';
    if (!bridgeTypeOpen(type, year)) return `No one can build ${BRIDGE_TYPES[type].label.toLowerCase()} over the ${river} until about ${BRIDGE_TYPES[type].from}.`;
  }
  return null;
}

/** Miles laid in a month under this spec. */
export function buildPace(spec: BuildSpec | undefined): number {
  const s = spec ?? DEFAULT_SPEC;
  return BUILD_PACE * contractorById(s.contractor).pace * (s.double ? DOUBLE_PACE : 1);
}

export interface Project {
  id: string;
  railroad: string;
  /** Who started it: 'player' or a baron. Work stops if they lose the line. Defaults to you. */
  owner?: string;
  /** A town along the line has already voted it aid at the president's asking. */
  townAid?: boolean;
  from: string;
  to: string;
  miles: number;
  cost: number;
  spent: number;
  stage: 'charter' | 'building';
  /** Months until the legislature votes, while chartering. */
  monthsLeft: number;
  /** Chartered and surveyed, but the company has not let the contracts: no work until you start it. */
  held?: boolean;
  /** The contractors have stopped for want of money. */
  stalled?: boolean;
  /** Someone has paid the legislature to pass or refuse the charter. */
  bribed?: 'pass' | 'block';
  /** States where your lobbyist bought votes against this rival charter. */
  blocked?: string[];
  /** A baron's lobbyists are working against it; false once checked and left alone. */
  contested?: boolean;
  /** States whose charters this line is waiting on. */
  states?: string[];
  /** Support won from officials and lobbyists, and opposition raised by rivals. */
  support?: number;
  opposition?: number;
  /** Officials already worked on for this charter. */
  worked?: string[];
  /** Held over once for hearings. */
  delayed?: boolean;
  /** How it is being built; the usual way when missing. */
  spec?: BuildSpec;
  /** Extras the contractor has added to the bill. */
  padded?: number;
  /** Work on track the line already has, rather than a new line. */
  upgrade?: Upgrade;
  /** Months the contract runs, when a bridge takes longer than the track; the track's pace when missing. */
  months?: number;
}

export type Upgrade = 'double' | 'steel';

/** Steel rails against iron, by price a ton: twice as dear in 1867, about 1.37 times by 1880. */
export function steelRatio(year: number): number {
  const t = Math.min(1, Math.max(0, (year - STEEL_YEAR) / (1880 - STEEL_YEAR)));
  return 2 - 0.63 * t;
}

/** Iron taken up is sold for scrap at this share of what new rail costs. */
const IRON_SCRAP = 0.3;

/** What it costs to lay a second track, or relay a line with steel, on this many miles. */
export function upgradeCost(miles: number, kind: Upgrade, year: number, hilly = false): number {
  const base = miles * COST_PER_MILE * (hilly ? HILL_FACTOR : 1);
  const cost = kind === 'double' ? base * DOUBLE_EXTRA : base * RAIL_SHARE * (steelRatio(year) - IRON_SCRAP);
  return Math.round(cost / 1000) * 1000;
}

export interface Survey {
  miles: number;
  cost: number;
  months: number;
  hilly: boolean;
  /** Rivers the line must bridge. */
  bridges: string[];
  /** The great rivers on the way, with how each is to be crossed and what that costs and takes. */
  crossings?: CrossingSurvey[];
  /** A great river the line would bridge before anyone has, and the year of the first bridge. */
  early?: { river: string; opens: number };
  /** A river no promoter or baron will try yet, and the year one will. */
  barred?: { river: string; opens: number };
  /** The towns it stops at, and what they add. */
  towns: StopsSurvey;
}

/** Rivers a new line between two cities must bridge, with what each bridge costs. */
export function bridgesFor(a: City, b: City, year?: number): { name: string; cost: number }[] {
  const all = bridgesAnyYear(a, b);
  return year === undefined ? all : all.map((x) => ({ ...x, cost: Math.round(x.cost * bridgeFactor(x.name, year)) }));
}

function bridgesAnyYear(a: City, b: City): { name: string; cost: number }[] {
  return riversToBridge(a, b).map((r) => ({ name: r.name, cost: r.bridge }));
}

/** Rivers that divide states run between a far-bank city and the rest of its own state. */
const BOUNDARY_RIVERS = ['Ohio River', 'Mississippi River'];

/** The rivers a line between two cities must cross. */
export function riversToBridge(a: City, b: City): River[] {
  const crossed = riversCrossed([a.lon, a.lat], [b.lon, b.lat]);
  // A city on the far bank needs a bridge from anywhere east of it, except from its own state across a river that divides states.
  for (const [far, near] of [[a, b], [b, a]] as const) {
    const river = far.farBank ? RIVERS.find((r) => r.name === far.farBank) : undefined;
    if (!river || near.lon <= far.lon || crossed.includes(river)) continue;
    if (BOUNDARY_RIVERS.includes(river.name) && near.state === far.state) continue;
    crossed.push(river);
  }
  return crossed;
}

function haversineMiles(a: City, b: City): number {
  const R = 3959;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * A line through several cities in order, surveyed leg by leg and let as one contract: the bill is
 * the legs' together, and as gangs work every leg at once, it takes as long as the longest.
 */
export function surveyRoute(network: Network, stops: string[], spec: BuildSpec = DEFAULT_SPEC, year = 1865): { legs: Survey[]; total: Survey } | null {
  if (stops.length < 2) return null;
  const legs: Survey[] = [];
  for (let k = 1; k < stops.length; k++) {
    const leg = survey(network, stops[k - 1]!, stops[k]!, spec, year);
    if (!leg) return null;
    legs.push(leg);
  }
  const total: Survey = {
    ...legs[0]!,
    miles: legs.reduce((t, l) => t + l.miles, 0),
    cost: legs.reduce((t, l) => t + l.cost, 0),
    months: Math.max(...legs.map((l) => l.months)),
    hilly: legs.some((l) => l.hilly),
    bridges: [...new Set(legs.flatMap((l) => l.bridges))],
    crossings: legs.flatMap((l) => l.crossings ?? []),
    ...(legs.find((l) => l.early) ? { early: legs.find((l) => l.early)!.early } : {}),
    ...(legs.find((l) => l.barred) ? { barred: legs.find((l) => l.barred)!.barred } : {}),
  };
  return { legs, total };
}

export function survey(network: Network, from: string, to: string, spec: BuildSpec = DEFAULT_SPEC, year = 1865): Survey | null {
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b || a.id === b.id) return null;
  const k = contractorById(spec.contractor);
  const towns = stopsSurvey(network, from, to, stopLevel(spec));
  const miles = Math.round(haversineMiles(a, b) * ROUTE_FACTOR) + towns.extraMiles;
  // Hill country at both ends costs the full premium; at one end, half of it.
  const hillEnds = (a.hilly ? 1 : 0) + (b.hilly ? 1 : 0);
  const hilly = hillEnds > 0;
  const perMile = COST_PER_MILE * (network.scenario.buildCost ?? 1) * (1 + ((HILL_FACTOR - 1) * hillEnds * k.hills) / 2) * QUALITY[spec.quality].cost
    * (spec.double ? 1 + DOUBLE_EXTRA : 1) * (spec.rail === 'steel' ? 1 + steelPremium(year) : 1);
  const bridges = bridgesFor(a, b, year);
  const crossings: CrossingSurvey[] = bridges.filter((x) => isMajorRiver(x.name)).map((x) => {
    const type = chosenType(spec.crossings, x.name, year);
    const opens = bridgeOpens(x.name, year);
    return { river: x.name, type, cost: crossingCost(x.name, type, year), months: crossingMonths(x.name, type, year, spec.contractor), ...(opens !== null && type !== 'ferry' ? { early: opens } : {}) };
  });
  const bridgeCost = bridges.reduce((s, x) => s + (crossings.find((c) => c.river === x.name)?.cost ?? x.cost), 0) * (spec.double ? 1.3 : 1);
  const cost = Math.round(((miles * perMile + bridgeCost + towns.extraCost) * termsFactor(spec)) / 1000) * 1000;
  const early = crossings.find((x) => x.early !== undefined);
  const shut = bridges.find((x) => bridgeBarred(x.name, year));
  const months = Math.max(Math.ceil(miles / buildPace(spec)), ...crossings.map((x) => x.months));
  return {
    miles, cost, months, hilly, bridges: bridges.map((x) => x.name), towns,
    ...(crossings.length ? { crossings } : {}),
    ...(early ? { early: { river: early.river, opens: early.early! } } : {}),
    ...(shut ? { barred: { river: shut.name, opens: bridgeOpens(shut.name, year)! } } : {}),
  };
}

const samePair = (a1: string, b1: string, a2: string, b2: string) => (a1 === a2 && b1 === b2) || (a1 === b2 && b1 === a2);

/** Why a line can't be surveyed for this railroad, or null if it can. */
export function surveyProblem(network: Network, railroad: Railroad, projects: Project[], from: string, to: string, year?: number): string | null {
  if (!from || !to) return 'Choose both ends.';
  if (from === to) return 'Choose two different cities.';
  const s = survey(network, from, to, DEFAULT_SPEC, year);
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
  /** Bonds the charter still allows: no house takes an issue beyond it. */
  room?: number;
}): BondOffer | null {
  const { operatingIncome, bondInterest, amount, market, buildingLeft } = opts;
  if (amount <= 0) return null;
  if (opts.room !== undefined && amount > opts.room) return null;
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
