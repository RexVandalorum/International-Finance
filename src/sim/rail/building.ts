import { JAPANESE_CONTRACTORS } from './japaneseWords';
import { buildingCredit, coverOf, coverWanted, creditParts, quoted, usualCoupon, yieldWanted, type RoadCredit } from './creditRule';
import { defaultStops, normalizeStops, pointMiles, STOP_RULES, stopsSurveyBetween, type StopLevel, type StopsSurvey } from './towns';
import { eraOf, isIndiana, isInterest, onEra, inNation } from './era';
import type { Network } from './network';
import { seaBetween, bridgeBarred, bridgeFactor, bridgeOpens, isMajorRiver, RIVERS, riversCrossed, type River } from './rivers';
import type { City, Railroad } from './types';
import { offMapReason } from './edgeTowns';
import { isLondonStop, londonCost, londonMiles, londonMonths, londonStop } from './underground';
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
/** Railroad Fever's lines went up slowly, through the woods with strap iron and unpaid gangs: half as long again as the usual pace. */
export const FEVER_PACE = 1 / 1.5;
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
/** The fewest shares a new company may be chartered with: less could hardly build a line. */
export const MIN_FOUNDING_SHARES = 10_000;
/** The smallest company you can charter: its whole share capital at par ($100 a share). */
export const MIN_FOUNDING_CAPITAL = MIN_FOUNDING_SHARES * 100;
/** The least of a new road's stock you may subscribe for yourself. */
export const MIN_OWNERSHIP = 0.05;
/** The least cash that charters a road of your own: your smallest stake in the smallest company. */
export const MIN_CHARTER_CASH = MIN_FOUNDING_CAPITAL * MIN_OWNERSHIP;
/** Bond issues a house will quote, smallest first; a road is offered only those its charter allows. */
export const BOND_LADDER = [100_000, 250_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000, 20_000_000, 30_000_000, 40_000_000];
/** The issue sizes open to a road with this much bond room left. */
export function bondSizes(room: number): number[] {
  return BOND_LADDER.filter((n) => n <= room);
}
/**
 * Extra interest on bonds beyond the share capital: a road that borrows more
 * than its owners put in pays up to this much more at the charter's limit.
 */
export const LEVERAGE_PREMIUM = 0.015;
/** Reorganised floating debt becomes bonds at this rate. */
export const REORGANISATION_RATE = 0.06;

/** Steel rails are rolled in America from this year. */
export const STEEL_YEAR = 1867;
/** Sheffield rolled them first, for Mr. Webb's experiment at Crewe station. */
export const BRITISH_STEEL_YEAR = 1862;
/** The first year steel rails can be had in the country in hand. */
export const steelYear = () => (isInterest(eraOf()) ? BRITISH_STEEL_YEAR : STEEL_YEAR);
/** Rails are about this share of what a mile of railroad costs. */
export const RAIL_SHARE = 0.25;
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

/** The mix a contract is paid in: its own, or the one way of paying older saves named. A general contractor is paid in shares and nothing else. */
export function payMix(spec: { contractor?: string; payment?: Payment; mix?: PayMix } | undefined): PayMix {
  if (spec?.contractor === GENERAL) return { cash: 0, bonds: 0, stock: 1 };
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
  standard: { label: 'Standard', cost: 1, condition: 0.7, get text() { return inNation(eraOf(), 'The usual American road, sound enough, with work left for later.', 'A sound English line, well ballasted, with stone bridges and work left for later.', 'A sound German line, one track on a bed graded for two, with work left for later.', 'The usual Japanese road, one track on a bed of river gravel, with work left for later.'); } },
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
// German companies mostly built for themselves, letting the work in short lots under their own engineers. All but Strousberg are invented.
const GERMAN_CONTRACTOR_WORDS: Record<string, { name: string; blurb: string }> = {
  local: { name: 'Local contractors', blurb: 'Master masons and carpenters along the route, each with a mile or two to build under your own engineer. Fair prices and steady work.' },
  casement: { name: 'Wiebe and Sons', blurb: 'They march their gangs from line to line with their own barracks, kitchens and paymaster, and grade faster than anyone in Prussia. The northern plain suits them best.' },
  crocker: { name: 'Pfeiffer and Company', blurb: 'Black Forest and Harz men who learned their trade in the mines and will tunnel through anything. They are not cheap, and they keep their own books.' },
  bascom: { name: 'Windig and Partners', blurb: 'The lowest tender in every district. Their bills have a way of growing, and their ballast of shrinking.' },
};
onEra((id) => {
  CONTRACTORS.forEach((c, i) => Object.assign(c, AMERICAN_CONTRACTORS[i], inNation<Record<string, { name: string; blurb: string }>>(id, {}, BRITISH_CONTRACTOR_WORDS, GERMAN_CONTRACTOR_WORDS, JAPANESE_CONTRACTORS)[c.id] ?? {}));
});

/** Your own construction company: it sublets the work at cost and keeps the markup for you. */
export const SHELL_CONTRACTOR: Contractor = { id: 'shell', name: 'Your construction company', blurb: 'It sublets the work to honest gangs at cost and sends you the difference.', price: 1, pace: 1, honesty: 1, hills: 1 };

/** The contractor of the founders' years, who takes a whole line for a round sum in new shares at par (boom.ts). */
export const GENERAL = 'general';
export const GENERAL_CONTRACTOR: Contractor = { id: GENERAL, name: 'A general contractor', blurb: 'Dr. Strousberg\'s way. He takes the whole line for a round sum, all of it in new shares at par, and sells them for what they fetch.', price: 1.6, pace: 1.3, honesty: 0.3, hills: 1 };

const GERMAN_GENERAL = { name: GENERAL_CONTRACTOR.name, blurb: GENERAL_CONTRACTOR.blurb };
const BRITISH_GENERAL = { name: 'Peto, Betts and Crampton', blurb: 'They take the whole line for a round sum, all of it in new shares at par, and borrow on the shares to pay the men.' };
onEra((id) => { Object.assign(GENERAL_CONTRACTOR, isInterest(id) ? BRITISH_GENERAL : GERMAN_GENERAL); });

export const contractorById = (id: string | undefined): Contractor => (id === 'shell' ? SHELL_CONTRACTOR : id === GENERAL ? GENERAL_CONTRACTOR : CONTRACTORS.find((c) => c.id === id) ?? CONTRACTORS[0]!);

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
  /** How closely the line keeps to the settlements on its way, from an air line to every hamlet. The scenario's usual when missing. */
  stops?: StopLevel;
  /** Your own company's markup, when it holds the contract. */
  markup?: string;
  /** Cash, bonds and stock together; older saves name one way of paying in `payment`. */
  mix?: PayMix;
  /** How each great river on the way is crossed; the engineer's choice for any not named. */
  crossings?: Record<string, BridgeType>;
  /** At a great city's terminal (City.terminal): build the road's own way in, the default; rent a place in another road's ('share'); or none needed, as the road is there already ('have'). */
  terminal?: 'own' | 'share' | 'have';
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
  // His round sum has everything in it.
  if (t.contractor === GENERAL) return k.price;
  const markup = t.contractor === 'shell' ? SHELL_MARKUPS[t.markup ?? ''] ?? 1 : 1;
  return k.price * markup * payPremium(payMix(t));
}

/** Why these terms can't be had, or null. */
export function termsProblem(t: ContractTerms): string | null {
  if (t.contractor === 'shell' ? !(t.markup && t.markup in SHELL_MARKUPS) : t.contractor !== GENERAL && !CONTRACTORS.some((c) => c.id === t.contractor)) return 'Unknown contractor.';
  if (t.payment !== undefined && !(t.payment in PAYMENT_PREMIUM)) return 'Unknown payment.';
  if (t.mix && ![t.mix.cash, t.mix.bonds, t.mix.stock].every((n) => Number.isFinite(n) && n >= 0)) return 'Unknown payment.';
  if (t.mix && t.mix.cash + t.mix.bonds + t.mix.stock <= 0) return 'Say how the contract is to be paid.';
  return null;
}

export const DEFAULT_SPEC: BuildSpec = { contractor: 'local', payment: 'cash', double: false, rail: 'iron', quality: 'standard', towns: false };

/** Where a line stops, reading old saves that only said "through the towns". */
export function stopLevel(spec: BuildSpec | undefined): StopLevel {
  if (spec?.stops) return normalizeStops(spec.stops);
  return spec?.towns ? 'villages' : defaultStops(eraOf());
}

/** Steel against iron rails, as extra on the whole cost of a line: costly at first, then cheaper every year. */
export function steelPremium(year: number): number {
  // Steel rails cost twice iron in 1867 and about 1.37 times by 1880.
  const t = Math.min(1, Math.max(0, (year - steelYear()) / (1880 - steelYear())));
  return RAIL_SHARE * (2 - 0.63 * t - 1);
}

/** Why this way of building can't be had, or null. */
export function specProblem(spec: BuildSpec, year: number): string | null {
  const t = termsProblem(spec);
  if (t) return t;
  if (!(spec.quality in QUALITY)) return 'Unknown standard.';
  if (spec.rail === 'steel' && year < steelYear()) return `No mill here rolls Bessemer steel rails until ${steelYear()}.`;
  for (const [river, type] of Object.entries(spec.crossings ?? {})) {
    if (!(type in BRIDGE_TYPES)) return 'Unknown kind of crossing.';
    if (!bridgeTypeOpen(type, year)) return `No one can build ${BRIDGE_TYPES[type].label.toLowerCase()} over the ${river} until about ${BRIDGE_TYPES[type].from}.`;
  }
  return null;
}

/** Miles laid in a month under this spec. */
export function buildPace(spec: BuildSpec | undefined): number {
  const s = spec ?? DEFAULT_SPEC;
  return BUILD_PACE * (isIndiana(eraOf()) ? FEVER_PACE : 1) * contractorById(s.contractor).pace * (s.double ? DOUBLE_PACE : 1) * STOP_RULES[stopLevel(s)].pace;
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
  /** Fraction of a dollar earned but not yet billed, when paid by the day. */
  workCarry?: number;
  /** Dollars of new stock due to the contractors, short of a whole share. */
  stockCarry?: number;
  /** Last month the daily cost-overrun review was made (year × 12 + month). */
  workReview?: number;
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
  /** For a new stop: the village the depot and feeder go to. */
  stop?: string;
  /** Months the contract runs, when a bridge takes longer than the track; the track's pace when missing. */
  months?: number;
  /** A spur: the branch leaves the road's own line here rather than at a station. */
  junction?: Junction;
}

/** Where a spur leaves a line the road already has. */
export interface Junction {
  /** The stations at either end of the line it leaves, as that line names them. */
  on: [string, string];
  /** The junction, as [longitude, latitude]. */
  at: [number, number];
  /** Miles along the line from each of those stations to the junction. */
  along: [number, number];
}

/** Work on a line it already has: a second track, steel rails, or a new stop at a village it passed by. */
export type Upgrade = 'double' | 'steel' | 'stop';

/** Steel rails against iron, by price a ton: twice as costly in 1867, about 1.37 times by 1880. */
export function steelRatio(year: number): number {
  const t = Math.min(1, Math.max(0, (year - steelYear()) / (1880 - steelYear())));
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
  /** The bid split into its parts, each with the contractor's terms; they add up to the cost, give or take rounding. */
  parts?: { track: number; bridges: { name: string; cost: number }[]; stops: number; terminal?: number };
  /** A great city on the line whose entrance must be bought or rented, and what the road's own would cost. */
  terminal?: { city: string; cost: number };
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
/** `price` is the game's price level (state.costLevel): what labour and iron cost against the map's opening year, or what they cost on each leg. */
export function surveyRoute(network: Network, stops: string[], spec: BuildSpec = DEFAULT_SPEC, year = 1865, price: number | ((towns: string[]) => number) = 1): { legs: Survey[]; total: Survey } | null {
  if (stops.length < 2) return null;
  const legs: Survey[] = [];
  for (let k = 1; k < stops.length; k++) {
    const ends = [stops[k - 1]!, stops[k]!] as const;
    const leg = survey(network, ...ends, spec, year, typeof price === 'number' ? price : price([...ends]));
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
    parts: {
      track: legs.reduce((t, l) => t + (l.parts?.track ?? 0), 0),
      bridges: legs.flatMap((l) => l.parts?.bridges ?? []),
      stops: legs.reduce((t, l) => t + (l.parts?.stops ?? 0), 0),
      ...(legs.some((l) => l.parts?.terminal) ? { terminal: legs.reduce((t, l) => t + (l.parts?.terminal ?? 0), 0) } : {}),
    },
    ...(legs.find((l) => l.terminal) ? { terminal: legs.find((l) => l.terminal)!.terminal } : {}),
    ...(legs.find((l) => l.early) ? { early: legs.find((l) => l.early)!.early } : {}),
    ...(legs.find((l) => l.barred) ? { barred: legs.find((l) => l.barred)!.barred } : {}),
  };
  return { legs, total };
}

/** The routes a board weighs before it lets its contracts, as the Build track tiles offer them: Air Line, Villages and Every Hamlet. */
export const RIVAL_ROUTES: StopLevel[] = ['direct', 'villages', 'every'];
/** What a road keeps of a village's or hamlet's trade after the cost of working it. */
export const LOCAL_KEEP = 0.4;
/** What a board reckons each dollar of building costs it a year, in interest on the bonds. */
export const CAPITAL_CHARGE = 0.07;

/** What a route is worth a year to the board building it: the stops' trade it keeps, less the hamlets' upkeep and the interest on its cost. */
export function routeWorth(s: Survey): number {
  return s.towns.business * LOCAL_KEEP - s.towns.hamletUpkeep - s.cost * CAPITAL_CHARGE;
}

/**
 * The route a rival board takes between two places: of the Air Line, Villages and Every Hamlet,
 * the one that pays best in its first year, the cheaper on a tie. Its spec says the route, so the
 * line is laid as it was priced. Null when the line cannot be surveyed.
 */
export function rivalRoute(network: Network, from: string, to: string, base: BuildSpec = DEFAULT_SPEC, year = 1865, price = 1): { spec: BuildSpec; survey: Survey } | null {
  let best: { spec: BuildSpec; survey: Survey; worth: number } | null = null;
  for (const stops of RIVAL_ROUTES) {
    const spec = { ...base, stops };
    const s = survey(network, from, to, spec, year, price);
    if (!s) return null;
    const worth = routeWorth(s);
    if (!best || worth > best.worth + 1 || (Math.abs(worth - best.worth) <= 1 && s.cost < best.survey.cost)) best = { spec, survey: s, worth };
  }
  return best && { spec: best.spec, survey: best.survey };
}

export function survey(network: Network, from: string, to: string, spec: BuildSpec = DEFAULT_SPEC, year = 1865, price = 1): Survey | null {
  const a = network.cities.get(from);
  const b = network.cities.get(to);
  if (!a || !b || a.id === b.id || !!a.inset !== !!b.inset) return null;
  if (a.inset) return londonSurvey(a, b, spec, price, year);
  if (seaBetween(a, b)) return null;
  return surveyBetween(network, a, b, spec, year, price);
}

/** A line under the streets, from one of London's stops to another. It is always double, and there are no villages on it. */
function londonSurvey(a: City, b: City, spec: BuildSpec, price: number, year: number): Survey {
  const exact = londonMiles(a, b);
  const miles = Math.max(1, Math.round(exact));
  const quality = 1 + (QUALITY[spec.quality].cost - 1) / 3;
  const cost = Math.round((londonCost(a.id, b.id, exact, year) * price * quality * termsFactor(spec)) / 1000) * 1000;
  return {
    miles, cost, months: londonMonths(exact), hilly: false, bridges: [],
    towns: { stops: [], extraMiles: 0, extraCost: 0, aidPromised: 0, people: 0, business: 0, hamlets: 0, hamletUpkeep: 0 },
    parts: { track: cost, bridges: [], stops: 0 },
  };
}

/** A line surveyed between two places: two stations, or a junction on the road's own line and a station. */
function surveyBetween(network: Network, a: City, b: City, spec: BuildSpec, year: number, price = 1): Survey {
  const k = contractorById(spec.contractor);
  const towns = stopsSurveyBetween(network, [a.lon, a.lat], [b.lon, b.lat], stopLevel(spec), Math.max(0, year - network.scenario.startYear));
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
    return { river: x.name, type, cost: crossingCost(x.name, type, year) * price, months: crossingMonths(x.name, type, year, spec.contractor), ...(opens !== null && type !== 'ferry' ? { early: opens } : {}) };
  });
  const bridgeCosts = bridges.map((x) => ({ name: x.name, cost: (crossings.find((c) => c.river === x.name)?.cost ?? x.cost * price) * (spec.double ? 1.3 : 1) }));
  const bridgeCost = bridgeCosts.reduce((s, x) => s + x.cost, 0);
  const terms = termsFactor(spec);
  // A great city's entrance: the road's own, unless it rents a place in another's or is there already.
  const great = [b, a].find((x) => x.terminal);
  const entrance = great ? terminalCost(great, year - network.scenario.startYear) * price : 0;
  const terminal = spec.terminal === 'share' || spec.terminal === 'have' ? 0 : entrance;
  // Track and depots cost what labour and iron cost this year; the bridges are priced at it already.
  const cost = Math.round(((miles * perMile * price + bridgeCost + towns.extraCost * price + terminal) * terms) / 1000) * 1000;
  const parts = {
    track: Math.round(miles * perMile * price * terms),
    bridges: bridgeCosts.map((x) => ({ name: x.name, cost: Math.round(x.cost * terms) })),
    stops: Math.round(towns.extraCost * price * terms),
    ...(terminal ? { terminal: Math.round(terminal * terms) } : {}),
  };
  // What each village adds on its own: its bend at the line's rate a mile, and its depot, on the same terms.
  for (const x of towns.stops) x.cost = Math.round(((x.miles * perMile + x.site) * price * terms) / 100) * 100;
  const early = crossings.find((x) => x.early !== undefined);
  const shut = bridges.find((x) => bridgeBarred(x.name, year));
  const months = Math.max(Math.ceil(miles / buildPace(spec)), ...crossings.map((x) => x.months));
  return {
    miles, cost, months, hilly, bridges: bridges.map((x) => x.name), towns, parts,
    ...(great && spec.terminal !== 'have' ? { terminal: { city: great.id, cost: Math.round(entrance * terms) } } : {}),
    ...(crossings.length ? { crossings } : {}),
    ...(early ? { early: { river: early.river, opens: early.early! } } : {}),
    ...(shut ? { barred: { river: shut.name, opens: bridgeOpens(shut.name, year)! } } : {}),
  };
}

/** What a road's own entrance to a great city costs, at the opening's prices, so many years in: it climbs as the city fills up. */
export function terminalCost(city: City, years: number): number {
  return (city.terminal ?? 0) * Math.min(3, 1 + 0.06 * Math.max(0, years));
}

/** A spur reaches at most this far from the line it leaves. */
export const MAX_SPUR_MILES = 120;

/** The point of a road's own track nearest a city, where a spur to it would leave the line. */
export function spurJunction(network: Network, railroad: Railroad, target: string): { junction: Junction; from: string; miles: number } | null {
  const t = network.cities.get(target);
  if (!t) return null;
  const lat0 = t.lat;
  const cos = Math.cos((lat0 * Math.PI) / 180);
  const xy = ([lon, lat]: [number, number]): [number, number] => [lon * cos * 69, lat * 69];
  const [tx, ty] = xy([t.lon, t.lat]);
  let best: { d: number; at: [number, number]; seg: Railroad['segments'][number]; along0: number; total: number } | null = null;
  for (const seg of railroad.segments) {
    const a = network.cities.get(seg.from);
    const b = network.cities.get(seg.to);
    if (!a || !b) continue;
    // A spur already built starts at its own junction, not at the station it is booked to.
    const pts: [number, number][] = [seg.junction?.at ?? [a.lon, a.lat], ...(seg.via ?? []), [b.lon, b.lat]];
    const lens = pts.slice(1).map((p, i) => Math.hypot(xy(p)[0] - xy(pts[i]!)[0], xy(p)[1] - xy(pts[i]!)[1]));
    const total = lens.reduce((x, y) => x + y, 0) || 1;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = xy(pts[i - 1]!);
      const [qx, qy] = xy(pts[i]!);
      const dx = qx - px, dy = qy - py;
      const l2 = dx * dx + dy * dy || 1;
      const f = Math.min(1, Math.max(0, ((tx - px) * dx + (ty - py) * dy) / l2));
      const d = Math.hypot(px + f * dx - tx, py + f * dy - ty);
      if (!best || d < best.d) {
        const [lon0, la0] = pts[i - 1]!;
        const [lon1, la1] = pts[i]!;
        best = { d, at: [Math.round((lon0 + f * (lon1 - lon0)) * 1000) / 1000, Math.round((la0 + f * (la1 - la0)) * 1000) / 1000], seg, along0: run + f * lens[i - 1]!, total };
      }
      run += lens[i - 1]!;
    }
  }
  if (!best) return null;
  const { seg } = best;
  const share = best.along0 / best.total;
  // Track miles along the line, with what a spur it sits on adds to reach its station.
  const before = seg.junction ? Math.min(...seg.junction.along) : 0;
  const along: [number, number] = [Math.round(seg.miles * share + before), Math.round(seg.miles * (1 - share))];
  const from = along[0] <= along[1] ? seg.from : seg.to;
  const miles = Math.round(pointMiles(best.at, [t.lon, t.lat]) * ROUTE_FACTOR);
  return { junction: { on: [seg.from, seg.to], at: best.at, along }, from, miles };
}

/** A spur surveyed from the road's own line to a city, or null. */
export function surveySpur(network: Network, railroad: Railroad, target: string, spec: BuildSpec = DEFAULT_SPEC, year = 1865, price = 1): (Survey & { junction: Junction; from: string }) | null {
  const j = spurJunction(network, railroad, target);
  const b = network.cities.get(target);
  if (!j || !b) return null;
  const [p, q] = j.junction.on.map((id) => network.cities.get(id)!);
  if (seaBetween({ id: '', lon: j.junction.at[0], lat: j.junction.at[1] }, b)) return null;
  const at: City = { ...network.cities.get(j.from)!, id: `${j.from}~junction`, lon: j.junction.at[0], lat: j.junction.at[1], hilly: !!(p?.hilly && q?.hilly), farBank: undefined, terminal: undefined };
  return { ...surveyBetween(network, at, b, spec, year, price), junction: j.junction, from: j.from };
}

/** Why a spur to this city can't be surveyed for the road, or null if it can. */
export function spurProblem(network: Network, railroad: Railroad, projects: Project[], target: string, year?: number): string | null {
  if (!target) return 'Click the town or city the spur is to reach.';
  if (!railroad.segments.length) return 'The road has no track yet to branch from.';
  if (railroad.segments.some((seg) => seg.from === target || seg.to === target)) return 'The road already reaches it.';
  if (projects.some((p) => p.railroad === railroad.id && (p.to === target || p.from === target))) return 'A line to it is already under way.';
  const far = network.cities.get(target);
  if (far?.inset) return 'In London a line runs from one stop to the next.';
  if (far?.edge) return offMap(network, far);
  const j = spurJunction(network, railroad, target);
  if (!j) return 'Unknown city.';
  const water = seaBetween({ id: '', lon: j.junction.at[0], lat: j.junction.at[1] }, far!);
  if (water) return `${water} lies in the way, and no track can cross it.`;
  const name = (id: string) => network.cities.get(id)?.name ?? id;
  if (Math.min(...j.junction.along) < 4) return `The line comes nearest at ${name(j.from)} itself, so build an ordinary line from there.`;
  if (j.miles > MAX_SPUR_MILES) return `It lies ${j.miles} miles from the nearest of the road's track, and a spur runs to ${MAX_SPUR_MILES} at most.`;
  void year;
  return null;
}

/** Why no line may be built to a far end off the map's edge. */
const offMap = (network: Network, c: City) => offMapReason(network.scenario, c);

const samePair = (a1: string, b1: string, a2: string, b2: string) => (a1 === a2 && b1 === b2) || (a1 === b2 && b1 === a2);

/** Why a line can't be surveyed for this railroad, or null if it can. */
export function surveyProblem(network: Network, railroad: Railroad, projects: Project[], from: string, to: string, year?: number): string | null {
  if (!from || !to) return 'Choose both ends.';
  if (from === to) return 'Choose two different cities.';
  const [a, b] = [network.cities.get(from), network.cities.get(to)];
  const london = !!a?.inset && !!b?.inset;
  const stop = [a, b].find((c) => c?.inset);
  if (stop && !london) return `${stop.name} is a stop in London. Choose another stop there for the other end.`;
  const far = [a, b].find((c) => c?.edge);
  if (far && !london) return offMap(network, far);
  if (!a || !b) return 'Unknown city.';
  const deep = london && year !== undefined ? [a, b].map((c) => londonStop(c.id)).find((s) => (s?.from ?? 0) > year) : undefined;
  if (deep) return `Nobody can dig to ${deep.name} before ${deep.from}.`;
  const water = london ? null : seaBetween(a, b);
  if (water) return `${water} lies in the way, and no track can cross it.`;
  const s = survey(network, from, to, DEFAULT_SPEC, year);
  if (!s) return 'Unknown city.';
  if (s.miles > MAX_SURVEY_MILES) return `That is ${s.miles} miles, and charters run to ${MAX_SURVEY_MILES} at most.`;
  if (railroad.segments.some((seg) => samePair(seg.from, seg.to, from, to))) return 'The line already runs there.';
  if (projects.some((p) => p.railroad === railroad.id && samePair(p.from, p.to, from, to))) return 'That line is already under way.';
  if (railroad.segments.length > 0) {
    const served = new Set(railroad.segments.flatMap((seg) => [seg.from, seg.to]));
    const pending = new Set(projects.filter((p) => p.railroad === railroad.id).flatMap((p) => [p.from, p.to]));
    // A road that comes into London may go on under it, and one that is under it may come out.
    const atLondon = london ? served.has('london') : (from === 'london' || to === 'london') && [...served].some(isLondonStop);
    if (!atLondon && !served.has(from) && !served.has(to) && !pending.has(from) && !pending.has(to)) return 'A new line must start from a city the railroad already reaches.';
  }
  return null;
}

export interface BondOffer {
  rate: number;
  /** Secured on the company's earnings, or on the line being built. */
  security: 'earnings' | 'construction';
}

/** What a road pays over the going rate for bonded debt beyond its share capital, rising to LEVERAGE_PREMIUM at twice the capital. */
export function leveragePremium(capital: number | undefined, debt: number): number {
  if (!capital || capital <= 0) return 0;
  return Math.round(LEVERAGE_PREMIUM * Math.min(1, Math.max(0, debt / capital - 1)) * 10000) / 10000;
}

/** The least an issue pays over the usual rate for being secured on track not yet laid. */
const UNBUILT_RATE = 0.09;

/** A bond issue judged by the one rule of credit (creditRule.ts): the rate the road's earnings, prospects and property call for, or null if no one would take it. */
function offerOnCredit(opts: Parameters<typeof bondOffer>[0] & { credit: RoadCredit }): BondOffer | null {
  const { credit, amount, market } = opts;
  if (amount <= 0 || (opts.room !== undefined && amount > opts.room)) return null;
  const premium = Math.max(-0.0025, Math.min(0.01, 0.02 * (1 - market))) + (opts.premium ?? 0);
  // Judged as if the new bonds were out at the usual coupon, seven percent in America.
  const rate = quoted(yieldWanted(credit, amount * usualCoupon(credit.level), amount) + premium);
  if (coverOf(credit, amount * rate) >= coverWanted(credit)) return { rate, security: 'earnings' };
  const parts = creditParts(credit, amount);
  const unbuilt = quoted((credit.backed ?? UNBUILT_RATE * (credit.level ?? 1)) + premium + (credit.backed !== undefined ? 0 : Math.max(0, parts.pledge)) + parts.floating + parts.money);
  // A road on paper borrows on its promoter's name and its first line, even after a panic, at a price.
  if (opts.charter !== undefined && (opts.debt ?? 0) + amount <= opts.charter) return { rate: unbuilt, security: 'construction' };
  if (credit.crunch) return null;
  if (opts.buildingLeft > 0 && opts.constructionBonds + amount <= (opts.buildingLeft * CONSTRUCTION_BOND_SHARE + Math.max(0, opts.operatingIncome) * 5) * buildingCredit(credit)) return { rate: unbuilt, security: 'construction' };
  return null;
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
  /** Share capital at par, and the bonds already out: debt beyond the capital costs more. */
  capital?: number;
  debt?: number;
  /** In a new road's charter month: the most bonded debt the houses allow on the promoter's credit and the line. */
  charter?: number;
  /** What lenders see in the road, on maps where credit follows earnings. It takes the place of the table of rates and of the charge for debt beyond the capital. */
  credit?: RoadCredit;
}): BondOffer | null {
  if (opts.credit) return offerOnCredit({ ...opts, credit: { ...opts.credit, income: opts.operatingIncome, interest: opts.bondInterest } });
  const { operatingIncome, bondInterest, amount, market, buildingLeft } = opts;
  if (amount <= 0) return null;
  if (opts.room !== undefined && amount > opts.room) return null;
  const premium = (market < 0.95 ? 0.01 : 0) + (opts.premium ?? 0) + leveragePremium(opts.capital, (opts.debt ?? 0) + amount);
  const tighten = opts.crunch ? 1.5 : 1;
  for (const [rate, cover] of [[0.06, 2.5], [0.07, 1.8], [0.08, 1.3]] as const) {
    const r = rate + premium;
    if (operatingIncome > 0 && operatingIncome / (bondInterest + amount * r) >= cover * tighten) return { rate: r, security: 'earnings' };
  }
  // A road on paper borrows on its promoter's name and its first line, even after a panic, at a price.
  if (opts.charter !== undefined && (opts.debt ?? 0) + amount <= opts.charter) return { rate: 0.09 + premium + (opts.crunch ? 0.01 : 0), security: 'construction' };
  if (opts.crunch) return null;
  if (buildingLeft > 0 && opts.constructionBonds + amount <= buildingLeft * CONSTRUCTION_BOND_SHARE + Math.max(0, operatingIncome) * 5) {
    return { rate: 0.09 + premium, security: 'construction' };
  }
  return null;
}
