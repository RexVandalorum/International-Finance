import type { Rng } from '../rng';
import { openShare, variableWinters } from './winter';
import { isGermany, isBritain, isPacific, isJapan } from './era';
import { coin } from './money';
import { findRoute, type Network } from './network';
import { interestLevel } from './regionMarkets';
import { RIVERS } from './rivers';
import { cityNow, monthIndex, stakeWorth, type WorksBond } from './industry';
import { firmKey, payDividend, settleShort } from './firmMarket';
import { crossingsOf } from './bridges';
import { corpAccidentFactor, corpBondDiscount, corpClaimFactor, corpCostFactor, corpMoraleShift, corpOfficeCost, corpSalesFactor, corpStaffSaving, type CorpPost } from './corpOfficers';
import type { Executive } from './executives';
import type { RailGameState, RailNews, World } from './railGame';
import type { City } from './types';
import { onMapCities } from './edgeTowns';
import { hasCompanies, parShares, yourPart, type Shareholding } from './worksCompany';
import { payBaron } from './baronInterests';

// Shipping lines of your own: steamboats on the rivers, propellers and
// schooners on the lakes, steamers and packets on the ocean, and the ferries
// that carry a city's people across its river or its harbour.
//
// A line is a company run the way a railroad is run. You pay in its capital
// and it keeps a treasury of its own: it buys its boats from that, pays its
// crews, its coal, its port dues, its repairs and its underwriters, and every
// half year pays you a dividend from what is left. It can mortgage its fleet
// in bonds and must meet the coupons whatever the season brings, and if its
// treasury runs too far into debt its creditors seize the fleet and sell it.
//
// It earns on the ports it calls at. Every port sends some of its freight and
// its travellers by water, to the other ports of the same waters in proportion
// to their pull and their nearness, and a newcomer can win a share of that
// trade with its rates and the speed of its boats, up to what its fleet can
// carry. Where a railroad runs between two ports it takes most of the
// travellers and much of the freight. The lakes and the northern rivers freeze
// in winter and the fleet lies up; the Ohio runs low in late summer; the
// Atlantic is wild in winter. Boats wear out, the old ones cost more to keep
// and go down more often, and a boat lost uninsured is money gone.

export type LineKind = 'river' | 'lake' | 'ocean' | 'ferry';
export const LINE_KINDS: LineKind[] = ['river', 'lake', 'ocean', 'ferry'];

export type VesselClass =
  | 'packet' | 'towboat'
  | 'schooner' | 'propeller' | 'bulker'
  | 'sailPacket' | 'coaster' | 'paddleLiner' | 'screwLiner'
  | 'ferryboat' | 'ironFerry';

export interface VesselSpec {
  kind: LineKind;
  label: string;
  tip: string;
  /** What one costs new, at the yard. */
  cost: number;
  /** Tons of freight a trip. */
  tons: number;
  /** Passengers a trip. */
  berths: number;
  /** Miles a day under way. */
  speed: number;
  /** Crew wages a year, at work. */
  crew: number;
  /** Tons of coal (or cords of wood) burned a day under way. */
  fuel: number;
  /** Years it lasts in ordinary service. */
  life: number;
  /** Months on the stocks. */
  months: number;
  /** Chance of being lost in a month, new, with ordinary care. */
  risk: number;
  from?: number;
  until?: number;
}

export const VESSELS: Record<VesselClass, VesselSpec> = {
  packet: {
    kind: 'river', label: 'Sidewheel packet', cost: 40_000, tons: 350, berths: 160, speed: 140, crew: 24_000, fuel: 25, life: 6, months: 3, risk: 0.0035,
    tip: 'A floating palace with cabins, a bar and a band, carrying travelers and freight together. Fast, grand and short-lived, snags, fires and bursting boilers take them by the dozen.',
  },
  towboat: {
    kind: 'river', label: 'Towboat and barges', cost: 32_000, tons: 1_200, berths: 0, speed: 60, crew: 14_000, fuel: 14, life: 12, months: 3, risk: 0.001, from: 1855,
    tip: 'A sternwheeler pushing a raft of barges, with coal and grain by the thousand tons, slow and cheap. No passengers.',
  },
  schooner: {
    kind: 'lake', label: 'Lake schooner', cost: 16_000, tons: 400, berths: 0, speed: 90, crew: 5_000, fuel: 0, life: 16, months: 3, risk: 0.003,
    tip: 'A three-master in the grain trade. Cheap to build and to sail, burns nothing, but slow, and the autumn gales wreck them.',
  },
  propeller: {
    kind: 'lake', label: 'Propeller', cost: 55_000, tons: 550, berths: 100, speed: 190, crew: 14_000, fuel: 11, life: 14, months: 4, risk: 0.0015, from: 1841,
    tip: 'A screw steamer with freight below and cabins above, for the packages, the emigrants and the grain.',
  },
  bulker: {
    kind: 'lake', label: 'Iron bulk freighter', cost: 140_000, tons: 1_600, berths: 0, speed: 220, crew: 16_000, fuel: 16, life: 30, months: 6, risk: 0.0007, from: 1869,
    tip: 'A long iron hull with the engines aft and hatches all along, for ore, coal and grain in bulk. Costly to build, cheap to run, and it lasts.',
  },
  sailPacket: {
    kind: 'ocean', label: 'Sailing packet', cost: 70_000, tons: 800, berths: 200, speed: 140, crew: 22_000, fuel: 0, life: 20, months: 6, risk: 0.0018, until: 1875,
    tip: 'A square-rigger sailing on a fixed day, with cotton and goods one way, steerage passengers the other. No coal, but the steamers take the travelers.',
  },
  coaster: {
    kind: 'ocean', label: 'Coastal steamer', cost: 90_000, tons: 700, berths: 120, speed: 220, crew: 22_000, fuel: 18, life: 18, months: 7, risk: 0.001, from: 1835,
    tip: 'A sound steamer for the coastwise trade between the home ports.',
  },
  paddleLiner: {
    kind: 'ocean', label: 'Paddle liner', cost: 450_000, tons: 800, berths: 220, speed: 290, crew: 70_000, fuel: 70, life: 14, months: 12, risk: 0.0012, from: 1838, until: 1862,
    tip: 'A great wooden sidewheeler for the ocean mail. The fastest thing afloat, and it eats coal and money.',
  },
  screwLiner: {
    kind: 'ocean', label: 'Iron screw liner', cost: 380_000, tons: 2_400, berths: 700, speed: 300, crew: 80_000, fuel: 60, life: 28, months: 12, risk: 0.0006, from: 1850,
    tip: 'An iron hull and a screw, with cargo and a steerage full of emigrants at a price the sailing packets cannot touch.',
  },
  ferryboat: {
    kind: 'ferry', label: 'Ferryboat', cost: 35_000, tons: 0, berths: 600, speed: 0, crew: 5_000, fuel: 2, life: 20, months: 3, risk: 0.0003,
    tip: 'A double-ended steam ferry. Walk on at either end, carriages and teams in the middle.',
  },
  ironFerry: {
    kind: 'ferry', label: 'Iron ferry', cost: 60_000, tons: 0, berths: 1_000, speed: 0, crew: 6_500, fuel: 3, life: 30, months: 4, risk: 0.0002, from: 1860,
    tip: 'A larger iron-hulled ferry with saloons for the ladies. Carries more and lasts longer.',
  },
};

export const VESSEL_CLASSES = Object.keys(VESSELS) as VesselClass[];

interface KindSpec {
  label: string;
  blurb: string;
  /** Water miles against a straight line between two ports. */
  circuity: number;
  /** Dollars a ton: at each end, and for each mile. */
  freightRate: [number, number];
  /** Dollars a passenger: at each end, and for each mile. */
  fareRate: [number, number];
  /** Share of a port's freight and travellers that goes by water on these waters, where no railroad competes. */
  waterFreight: number;
  waterPassengers: number;
  /** What the underwriters charge a year against the value of the fleet. */
  premium: number;
  /** The most other ports a line may call at. */
  maxCalls: number;
  /** Days in port at each end of a trip, loading, coaling and waiting on the tide. */
  portDays: number;
  /** How fast a port's pull on the trade falls with distance on these waters. */
  decay: number;
}

export const KIND_SPECS: Record<LineKind, KindSpec> = {
  river: {
    label: 'River packets', blurb: 'Steamboats up and down a river system, calling at the river towns.',
    circuity: 1.45, freightRate: [0.3, 0.0018], fareRate: [0.25, 0.006], waterFreight: 0.4, waterPassengers: 0.25, premium: 0.1, maxCalls: 6, portDays: 0.5, decay: 0.7,
  },
  lake: {
    label: 'Lake steamers', blurb: 'Propellers and schooners between the lake ports. Closed by ice in winter.',
    circuity: 1.5, freightRate: [0.3, 0.0015], fareRate: [0.5, 0.006], waterFreight: 0.45, waterPassengers: 0.2, premium: 0.06, maxCalls: 6, portDays: 2, decay: 0.4,
  },
  ocean: {
    label: 'Ocean steamers', blurb: 'Coastwise between the seaports, or across the ocean to the ports abroad.',
    circuity: 1.2, freightRate: [1, 0.0008], fareRate: [2, 0.003], waterFreight: 0.3, waterPassengers: 0.12, premium: 0.045, maxCalls: 4, portDays: 5, decay: 0.4,
  },
  ferry: {
    label: 'Ferries', blurb: 'Steam ferries across a city\'s river or harbor, on a penny or two a head.',
    circuity: 1, freightRate: [0, 0], fareRate: [0.02, 0], waterFreight: 0, waterPassengers: 0, premium: 0.02, maxCalls: 0, portDays: 0, decay: 1,
  },
};

/** A port abroad that an ocean line can sail to: off the map, with what it sends and draws. */
export interface ForeignPort {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Thousands of tons of freight and of passengers a year it trades by sea with the map's ports. */
  freight: number;
  passengers: number;
  from?: number;
  until?: number;
  /** The waters it trades on: a map's ocean coast, or a river system. */
  coast: 'atlantic' | 'pacific' | 'britain' | 'western' | 'germany' | 'japan';
  /** Left off a map that has this town on it already. */
  unless?: string;
}

export const FOREIGN_PORTS: ForeignPort[] = [
  { id: 'abroad:liverpool', name: 'Liverpool', lat: 53.4, lon: -3, freight: 700, passengers: 150, coast: 'atlantic' },
  { id: 'abroad:hamburg', name: 'Hamburg and Bremen', lat: 53.55, lon: 9.99, freight: 300, passengers: 80, coast: 'atlantic' },
  { id: 'abroad:havana', name: 'Havana and the Indies', lat: 23.1, lon: -82.4, freight: 260, passengers: 20, coast: 'atlantic' },
  { id: 'abroad:aspinwall', name: 'Aspinwall, for California', lat: 9.36, lon: -79.9, freight: 80, passengers: 50, from: 1849, until: 1869, coast: 'atlantic' },
  { id: 'abroad:panama', name: 'Panama, for the East', lat: 8.95, lon: -79.5, freight: 90, passengers: 60, until: 1869, coast: 'pacific' },
  { id: 'abroad:honolulu', name: 'Honolulu', lat: 21.3, lon: -157.9, freight: 40, passengers: 6, coast: 'pacific' },
  { id: 'abroad:yokohama', name: 'Yokohama and Hong Kong', lat: 35.4, lon: 139.6, freight: 160, passengers: 40, from: 1867, coast: 'pacific' },
  { id: 'abroad:new-york', name: 'New York', lat: 40.7, lon: -74, freight: 500, passengers: 120, coast: 'britain' },
  { id: 'abroad:dublin', name: 'Dublin', lat: 53.35, lon: -6.25, freight: 260, passengers: 160, coast: 'britain' },
  { id: 'abroad:hamburg-gb', name: 'Hamburg and Rotterdam', lat: 53.55, lon: 9.99, freight: 320, passengers: 40, coast: 'britain' },
  { id: 'abroad:shanghai', name: 'Shanghai', lat: 31.23, lon: 121.47, freight: 300, passengers: 60, coast: 'japan' },
  { id: 'abroad:hong-kong', name: 'Hong Kong', lat: 22.28, lon: 114.16, freight: 320, passengers: 50, coast: 'japan' },
  { id: 'abroad:pusan', name: 'Busan and Inchon', lat: 35.1, lon: 129.04, freight: 90, passengers: 45, coast: 'japan' },
  { id: 'abroad:vladivostok', name: 'Vladivostok', lat: 43.12, lon: 131.89, freight: 70, passengers: 25, coast: 'japan' },
  { id: 'abroad:san-francisco-jp', name: 'San Francisco', lat: 37.79, lon: -122.42, freight: 220, passengers: 90, coast: 'japan' },
  { id: 'abroad:london-jp', name: 'London, by Suez', lat: 51.5, lon: 0, freight: 380, passengers: 30, coast: 'japan' },
  { id: 'abroad:hull', name: 'Hull and London', lat: 53.75, lon: -0.33, freight: 420, passengers: 60, coast: 'germany' },
  { id: 'abroad:new-york-de', name: 'New York', lat: 40.7, lon: -74, freight: 380, passengers: 220, coast: 'germany' },
  { id: 'abroad:st-petersburg', name: 'Riga and St. Petersburg', lat: 59.95, lon: 30.3, freight: 200, passengers: 25, coast: 'germany' },
  { id: 'abroad:copenhagen', name: 'Copenhagen and the Sound', lat: 55.68, lon: 12.6, freight: 120, passengers: 40, coast: 'germany' },
  { id: 'abroad:lisbon', name: 'Lisbon and Gibraltar', lat: 38.7, lon: -9.14, freight: 120, passengers: 15, coast: 'britain' },
  { id: 'abroad:alexandria', name: 'Alexandria, for India', lat: 31.2, lon: 29.9, freight: 120, passengers: 20, coast: 'britain' },
  { id: 'abroad:new-orleans', name: 'New Orleans', lat: 29.95, lon: -90.07, freight: 500, passengers: 60, coast: 'western' },
  { id: 'abroad:pittsburgh', name: 'Pittsburgh', lat: 40.44, lon: -80, freight: 200, passengers: 40, coast: 'western', unless: 'pittsburgh' },
];

export const isAbroad = (id: string) => id.startsWith('abroad:');

export type RateLevel = 'cut' | 'usual' | 'high';
export type Pace = 'easy' | 'usual' | 'hard';
export type CrewPay = 'low' | 'fair' | 'high';
export type Care = 'skimp' | 'ordinary' | 'careful';
export type Payout = 'none' | 'half' | 'all';

export const RATE_LEVELS: Record<RateLevel, { label: string; price: number; pull: number; tip: string }> = {
  cut: { label: 'Cut', price: 0.8, pull: 1.6, tip: 'A fifth under the other lines, so you fill your boats at their expense.' },
  usual: { label: 'Usual', price: 1, pull: 1, tip: 'What the other lines charge.' },
  high: { label: 'High', price: 1.2, pull: 0.6, tip: 'A fifth over the other lines, for more a ton but fewer tons.' },
};
export const PACES: Record<Pace, { label: string; trips: number; fuel: number; wear: number; danger: number; tip: string }> = {
  easy: { label: 'Easy', trips: 0.85, fuel: 0.7, wear: 0.85, danger: 0.8, tip: 'Steam easy, for less coal and wear but fewer trips.' },
  usual: { label: 'Usual', trips: 1, fuel: 1, wear: 1, danger: 1, tip: 'The usual pace.' },
  hard: { label: 'Hard', trips: 1.15, fuel: 1.45, wear: 1.3, danger: 1.8, tip: 'Hang a weight on the safety valve and race, for more trips, far more coal, and burst boilers.' },
};
export const CREW_PAY: Record<CrewPay, { label: string; cost: number; danger: number; tip: string }> = {
  low: { label: 'Low', cost: 0.82, danger: 1.25, tip: 'Ship what the crimps bring you, cheap, drunk and careless.' },
  fair: { label: 'Going rate', cost: 1, danger: 1, tip: 'The going wage.' },
  high: { label: 'High', cost: 1.18, danger: 0.85, tip: 'The best masters, mates and engineers.' },
};
export const CARE: Record<Care, { label: string; upkeep: number; danger: number; tip: string }> = {
  skimp: { label: 'Skimp', upkeep: 0.8, danger: 2, tip: 'Patch the boilers and let the inspector be paid. Repairs fall by a fifth, but boats are lost twice as often, and when they go down the papers name the owner.' },
  ordinary: { label: 'Ordinary', upkeep: 1, danger: 1, tip: 'What the trade does.' },
  careful: { label: 'Every care', upkeep: 1.25, danger: 0.4, tip: 'New boilers on time, good charts, lifeboats and a surveyor of your own.' },
};
export const PAYOUTS: Record<Payout, { label: string; share: number; tip: string }> = {
  none: { label: 'Keep it', share: 0, tip: 'Pay no dividend, so the earnings stay in the treasury to buy boats.' },
  half: { label: 'Half', share: 0.5, tip: 'Pay out half of each half-year\'s earnings.' },
  all: { label: 'All', share: 1, tip: 'Pay out everything earned, keeping only a working reserve.' },
};
/** The same dividend choices for a company that owns works, not boats. */
export const WORKS_PAYOUTS: Record<Payout, { label: string; share: number; tip: string }> = {
  ...PAYOUTS,
  none: { ...PAYOUTS.none, tip: 'Pay no dividend, so the earnings stay in the treasury.' },
};

export interface Vessel {
  id: number;
  cls: VesselClass;
  name: string;
  /** Month index it went into service, or will. */
  built: number;
  /** What the line paid for it. */
  cost: number;
  /** Months left on the stocks. */
  building?: number;
}

/** A month of a line's accounts. */
export interface LineMonth {
  year: number;
  month: number;
  tons: number;
  passengers: number;
  freightRevenue: number;
  passengerRevenue: number;
  revenue: number;
  crew: number;
  fuel: number;
  portDues: number;
  repairs: number;
  insurance: number;
  agents: number;
  interest: number;
  /** Boats lost less what the underwriters paid, and damages. */
  losses?: number;
  /** The treasurer's and counsel's salaries, and what goes astray where an office is empty. */
  office?: number;
  net: number;
  /** Paid out to you this month. */
  dividend?: number;
  /** The dividend paid to its other shareholders. */
  others?: number;
  /** Share of what the fleet could carry that it did. */
  load: number;
}

export interface ShippingLine extends Shareholding {
  id: number;
  kind: LineKind;
  name: string;
  /** The home port. */
  home: string;
  /** Other ports it calls at, map ids or abroad: ids. */
  calls: string[];
  founded: [number, number];
  /** Paid in by you, all told. */
  capital: number;
  treasury: number;
  /** Shares out, and yours, on maps where works and lines have them. Without them the line is all yours. */
  shares?: number;
  mine?: number;
  fleet: Vessel[];
  nextVessel: number;
  rates: RateLevel;
  pace: Pace;
  pay: CrewPay;
  care: Care;
  insured: boolean;
  payout: Payout;
  bonds?: WorksBond[];
  books: LineMonth[];
  /** Dividends paid to you, all told. */
  paid: number;
  /** Boats lost since it was founded. */
  lost?: number;
  /** What happened to the line, newest last. */
  log?: { year: number; month: number; text: string }[];
  /** Its treasurer and counsel. */
  officers?: Partial<Record<CorpPost, Executive>>;
  /** Set once its officers' pay is on the company's scale (old saves paid them 40% of a railroad's). */
  officerPay?: number;
  /** You set its ports and its fleet yourself; otherwise its officers do, twice a year (lineOfficers.ts). */
  keepHand?: boolean;
}

const BOOK_MONTHS = 24;
const LOG_MAX = 30;
/** The share of a route's water trade a newcomer can win at usual rates, if it has the boats. */
const ENTRANT = 0.3;
/** The share of a city's ferry trips a new ferry line can win at usual fares. */
const FERRY_SHARE = 0.12;
/** Days a month a boat is under way, the rest loading, coaling and waiting. */
const STEAMING = 30 * 0.6;
/** A boat is full one way and partly full the other. */
const BACKHAUL = 0.6;
/** Crossings a ferry makes a day, each way. */
const CROSSINGS = 36;
/** Dollars a ton of coal at the bunkers, before the cost level. */
const COAL = 3.2;
/** Port dues, pilotage and wharfage, a ton and a passenger. */
const DUES_TON = 0.15;
const DUES_PASSENGER = 0.1;
/** What the agents and brokers take of the gross. */
const AGENTS = 0.05;
/** Crews kept on a laid-up boat, against full. */
const LAID_UP_CREW = 0.25;
/** Floating debt costs this a year. */
export const FLOATING_RATE = 0.1;
/** Share of a boat's value the underwriters pay when it is lost. */
const INSURED_SHARE = 0.85;
/** Dividends leave this many months of expenses in the treasury. */
const RESERVE_MONTHS = 2;
/** Boats sold second-hand fetch this share of their value. */
export const VESSEL_RESALE = 0.85;
export const LINE_SALE_DISCOUNT = 0.9;
/** Mortgage bonds on the fleet: the most against its value, and the terms. */
export const LINE_BOND_SHARE = 0.5;
export const LINE_BOND_YEARS = [5, 10] as const;

// ---- Waters and ports ----

/** The waters a river port is on: the western rivers are one system, the rest each their own. */
const RIVER_SYSTEM: Record<string, string> = {
  'Ohio River': 'western', 'Mississippi River': 'western', 'Missouri River': 'western', 'Wabash River': 'western', 'White River': 'western',
  'Hudson River': 'hudson', 'Sacramento River': 'california', 'San Francisco Bay': 'california', 'Columbia River': 'columbia', 'Snake River': 'columbia',
  Thames: 'thames', Severn: 'severn', 'Severn Estuary': 'severn', Humber: 'humber', 'Yorkshire Ouse': 'humber', Trent: 'humber', Mersey: 'mersey',
  // The South: the Tennessee, the Cumberland, the Red and the Arkansas are the western rivers' own; the rest run to their own ports.
  'Tennessee River': 'western', 'Cumberland River': 'western', 'Red River': 'western', 'Arkansas River': 'western',
  'Alabama River': 'alabama', 'Tombigbee River': 'alabama', 'Chattahoochee River': 'chattahoochee', 'Savannah River': 'savannah',
  'James River': 'james', 'St. Johns River': 'st-johns', 'Potomac': 'potomac',
  Rhine: 'rhine', Main: 'rhine', Neckar: 'rhine', Moselle: 'rhine', Weser: 'weser', Elbe: 'elbe', 'Lower Elbe': 'elbe', Oder: 'oder', Vistula: 'vistula', Danube: 'danube',
  Tees: 'tees', Tyne: 'tyne', Clyde: 'clyde', 'Firth of Forth': 'forth', Forth: 'forth', Tay: 'tay',
};

const ptSeg = (p: [number, number], a: [number, number], b: [number, number]) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

/** Boats have no standing temper of their own, so the marine superintendent's traits that move the men show in how careful the crews are: a crew that trusts him loses fewer boats. */
const crewTemper = (l: ShippingLine) => Math.max(0.5, 1 - 2 * corpMoraleShift(l));

/** The river system a town stands on, if it stands on a navigable one. */
export function riverSystemOf(c: City): string | null {
  if (c.water === 'ohio') return 'western';
  let best: { sys: string; d: number } | null = null;
  for (const r of RIVERS) {
    const sys = r.system ?? RIVER_SYSTEM[r.name];
    if (!sys) continue;
    for (let i = 1; i < r.points.length; i++) {
      const d = ptSeg([c.lon, c.lat], r.points[i - 1]!, r.points[i]!);
      if (d < 0.3 && (!best || d < best.d)) best = { sys, d };
    }
  }
  return best?.sys ?? null;
}

const coastOf = (scenarioId: string): ForeignPort['coast'] => (isBritain(scenarioId) ? 'britain' : isGermany(scenarioId) ? 'germany' : isJapan(scenarioId) ? 'japan' : isPacific(scenarioId) ? 'pacific' : 'atlantic');

/** Which waters a port is on for a kind of line, or null if such a line cannot use it. */
export function watersOf(c: City, kind: LineKind): string | null {
  switch (kind) {
    case 'river': return (c.port || c.water === 'river' || c.water === 'ohio') ? riverSystemOf(c) : null;
    case 'lake': return c.port === 'lake' || (c.port && c.water === 'lakes') ? 'lakes' : null;
    case 'ocean': return c.port === 'sea' ? 'sea' : null;
    case 'ferry': return c.port ? 'harbour' : null;
  }
}

/** The fewest people a city needs for a ferry to pay. */
const FERRY_TOWN = 8_000;

type Book = Pick<RailGameState, 'scenarioId' | 'year'> & { cityGrowth?: RailGameState['cityGrowth']; finds?: RailGameState['finds'] };

/** The ports on this map where a line of this kind could be based now. */
export function homePorts(state: Book, network: Network, kind: LineKind): City[] {
  return network.scenario.cities
    .map((c) => cityNow(state, c))
    .filter((c) => {
      const w = watersOf(c, kind);
      if (!w) return false;
      if (kind === 'ferry') return c.population >= FERRY_TOWN;
      return callable(state, network, kind, c.id).length > 0;
    });
}

/** Ports off the map open to a line on these waters this year: abroad for the ocean, the far ends of the western rivers. */
export function foreignPorts(state: Pick<RailGameState, 'scenarioId' | 'year'>, network: Network, waters: string): ForeignPort[] {
  const coast = waters === 'sea' ? coastOf(state.scenarioId) : waters === 'western' && !isBritain(state.scenarioId) ? 'western' : null;
  if (!coast) return [];
  return FOREIGN_PORTS.filter((f) => f.coast === coast && (!f.from || state.year >= f.from) && (!f.until || state.year < f.until) && !(f.unless && network.cities.has(f.unless)));
}

/** The other ports a line based at home can call at. */
export function callable(state: Pick<RailGameState, 'scenarioId' | 'year'>, network: Network, kind: LineKind, home: string): string[] {
  if (kind === 'ferry') return [];
  const h = network.cities.get(home);
  if (!h) return [];
  const w = watersOf(h, kind);
  if (!w) return [];
  const local = onMapCities(network.scenario.cities).filter((c) => c.id !== home && watersOf(c, kind) === w && milesBetween(h, c) >= 8).map((c) => c.id);
  return [...local, ...foreignPorts(state, network, w).map((f) => f.id)];
}

/** Great-circle miles between two points. */
function greatCircle(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * r) / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(((bLon - aLon) * r) / 2) ** 2;
  return 2 * 3959 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const milesBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => greatCircle(a.lat, a.lon, b.lat, b.lon);

type Place = { id: string; name: string; lat: number; lon: number; freight: number; passengers: number };

function placeOf(state: Book, network: Network, id: string): Place | null {
  if (isAbroad(id)) {
    const f = FOREIGN_PORTS.find((x) => x.id === id);
    return f ? { id, name: f.name, lat: f.lat, lon: f.lon, freight: f.freight, passengers: f.passengers } : null;
  }
  const c0 = network.cities.get(id);
  if (!c0) return null;
  const c = cityNow(state, c0);
  const grown = c.population / Math.max(1, c0.population);
  const ships = c0.ships ?? {};
  const freight = ((ships.grain ?? 0) + (ships.livestock ?? 0) * 0.5 + (ships.coal ?? 0) + (ships.iron ?? 0) + (ships.merchandise ?? 0)) * grown + c.population / 2_000;
  const passengers = (ships.passengers ?? 0) * grown + c.population / 2_000;
  return { id, name: c.name, lat: c.lat, lon: c.lon, freight, passengers };
}

/** Water miles between two ports, for a kind of line. */
export function waterMiles(state: Book, network: Network, kind: LineKind, a: string, b: string): number {
  const pa = placeOf(state, network, a);
  const pb = placeOf(state, network, b);
  if (!pa || !pb) return 0;
  return Math.round(milesBetween(pa, pb) * KIND_SPECS[kind].circuity);
}

const railCache = new WeakMap<Network, Map<string, boolean>>();
/** Whether track joins two map ports, so a railroad competes with the boats. */
export function railJoins(network: Network, a: string, b: string): boolean {
  if (isAbroad(a) || isAbroad(b)) return false;
  let m = railCache.get(network);
  if (!m) railCache.set(network, (m = new Map()));
  const k = a < b ? `${a}|${b}` : `${b}|${a}`;
  let v = m.get(k);
  if (v === undefined) m.set(k, (v = !!findRoute(network, a, b)));
  return v;
}

/** What the railroads leave the boats where track joins two ports. */
const RAIL_LEAVES = { freight: 0.55, passengers: 0.3 };

/** The year's water trade between two ports on a line's waters: tons and passengers each way together. */
export interface Lane {
  to: string;
  miles: number;
  tons: number;
  passengers: number;
  rail: boolean;
}

/**
 * The water trade between a line's ports, pair by pair. Each port sends its
 * share by water to every port on the same waters by pull and distance, so a
 * line takes from a pair what the pair's trade is, whoever else it might call at.
 */
export function lanesOf(state: Book, network: Network, kind: LineKind, home: string, calls: string[]): (Lane & { from: string })[] {
  if (kind === 'ferry') return [];
  const spec = KIND_SPECS[kind];
  const homeCity = network.cities.get(home);
  const w = homeCity ? watersOf(homeCity, kind) : null;
  if (!w) return [];
  const all = [home, ...callable(state, network, kind, home)];
  const places = new Map(all.map((id) => [id, placeOf(state, network, id)!]).filter(([, p]) => p) as [string, Place][]);
  // Each port's spread of its water trade over the rest of its waters.
  const spread = new Map<string, Map<string, number>>();
  const spreadOf = (id: string) => {
    let s = spread.get(id);
    if (s) return s;
    const p = places.get(id)!;
    const weights = new Map<string, number>();
    let total = 0;
    for (const [oid, o] of places) {
      if (oid === id) continue;
      const wt = (o.freight + o.passengers) * Math.pow(Math.max(30, milesBetween(p, o)), -spec.decay);
      weights.set(oid, wt);
      total += wt;
    }
    for (const [k, v] of weights) weights.set(k, total > 0 ? v / total : 0);
    spread.set(id, (s = weights));
    return s;
  };
  const ports = [home, ...calls.filter((c) => places.has(c))];
  const lanes: (Lane & { from: string })[] = [];
  for (let i = 0; i < ports.length; i++) {
    for (let j = i + 1; j < ports.length; j++) {
      const a = places.get(ports[i]!)!;
      const b = places.get(ports[j]!)!;
      const ab = spreadOf(a.id).get(b.id) ?? 0;
      const ba = spreadOf(b.id).get(a.id) ?? 0;
      const rail = railJoins(network, a.id, b.id);
      // A port off the map trades with these waters wholly by boat; a map port sends only its water share.
      const wf = (id: string) => (isAbroad(id) ? 1 : spec.waterFreight * (rail ? RAIL_LEAVES.freight : 1));
      const wp = (id: string) => (isAbroad(id) ? 1 : spec.waterPassengers * (rail ? RAIL_LEAVES.passengers : 1));
      const tons = (a.freight * ab * wf(a.id) + b.freight * ba * wf(b.id)) * 1000;
      const passengers = (a.passengers * ab * wp(a.id) + b.passengers * ba * wp(b.id)) * 1000;
      lanes.push({ from: a.id, to: b.id, miles: Math.round(milesBetween(a, b) * spec.circuity), tons, passengers, rail });
    }
  }
  return lanes;
}

/** Ferry trips a year in a city: its people cross more where a twin town lies over the water, less once a bridge is up. */
export function ferryTrips(state: RailGameState, network: Network, home: string): { trips: number; twin: string | null; bridged: boolean } {
  const c0 = network.cities.get(home);
  if (!c0) return { trips: 0, twin: null, bridged: false };
  const c = cityNow(state, c0);
  const twin = network.scenario.cities.find((o) => o.id !== home && o.port && milesBetween(c0, o) < 9) ?? null;
  const twinPeople = twin ? cityNow(state, twin).population : 0;
  const bridged = Object.keys(state.companies).some((rr) => crossingsOf(state, rr, network).some((x) => (x.from === home || x.to === home) && x.type !== 'ferry' && !x.out));
  const perHead = (twin ? 14 : 8) * (c.port === 'sea' || c.port === 'lake' ? 1.3 : 1);
  // A great city has many ferries already, so a new line wins less of each trip there.
  const people = c.population + twinPeople * 0.7;
  const crowd = people > 500_000 ? Math.pow(people / 500_000, -0.3) : 1;
  return { trips: people * perHead * crowd * (bridged ? 0.6 : 1), twin: twin?.id ?? null, bridged };
}

/** Whether boats run on a kind's waters this month, and how fully. */
export function seasonOf(kind: LineKind, waters: string | null, month: number, ice?: number): number {
  if (kind === 'ocean') return 1;
  if (kind === 'ferry') return month <= 2 ? 0.85 : 1;
  // `ice` is the share of the month the northern waters are open, where the winters vary.
  const open = ice ?? (month === 12 || month <= 3 ? 0 : 1);
  if (kind === 'lake') return open;
  if (waters === 'western') return month === 1 ? 0.5 : month === 8 || month === 9 ? 0.7 : 1;
  if (waters === 'hudson' || waters === 'columbia') return open;
  return 1;
}

/** How much the trade moves with the times. */
const tradeFactor = (economy: number) => 0.4 + 0.6 * economy;

// ---- The fleet ----

export function vesselOpen(cls: VesselClass, year: number): boolean {
  const v = VESSELS[cls];
  return (!v.from || year >= v.from) && (!v.until || year < v.until);
}

/** The classes of boat a line of this kind can order this year. */
export function classesFor(kind: LineKind, year: number): VesselClass[] {
  return VESSEL_CLASSES.filter((c) => VESSELS[c].kind === kind && vesselOpen(c, year));
}

export function vesselCost(state: Pick<RailGameState, 'costLevel'>, cls: VesselClass): number {
  return Math.round((VESSELS[cls].cost * state.costLevel) / 500) * 500;
}

/** A boat's age in years. */
export const ageOf = (v: Vessel, now: number) => Math.max(0, (now - v.built) / 12);

/** What a boat is worth: its cost, written down over its life to a hulk. */
export function vesselValue(v: Vessel, now: number): number {
  if (v.building) return v.cost;
  const life = VESSELS[v.cls].life;
  return Math.round(v.cost * Math.max(0.12, 1 - (ageOf(v, now) / life) * 0.88));
}

const afloat = (l: Pick<ShippingLine, 'fleet'>) => l.fleet.filter((v) => !v.building);

export function fleetValue(l: Pick<ShippingLine, 'fleet'>, now: number): number {
  return l.fleet.reduce((s, v) => s + vesselValue(v, now), 0);
}

// ---- The month's working ----

export interface LinePlan {
  tons: number;
  passengers: number;
  freightRevenue: number;
  passengerRevenue: number;
  revenue: number;
  crew: number;
  fuel: number;
  portDues: number;
  repairs: number;
  insurance: number;
  agents: number;
  interest: number;
  net: number;
  /** What the fleet could carry, as a share used. */
  load: number;
  /** Season: 0 laid up, 1 open. */
  season: number;
  /** Per lane, what the line carried a month. */
  lanes: (Lane & { from: string; ourTons: number; ourPassengers: number })[];
}

export type LineShape = Pick<ShippingLine, 'kind' | 'home' | 'calls' | 'fleet' | 'rates' | 'pace' | 'pay' | 'care' | 'insured' | 'treasury' | 'bonds'>;

/** The fleet's coupons a month. */
export function lineInterest(l: Pick<ShippingLine, 'bonds'>): number {
  return (l.bonds ?? []).reduce((s, b) => s + (b.amount * b.rate) / 12, 0);
}

export function lineDebt(l: Pick<ShippingLine, 'bonds'>): number {
  return (l.bonds ?? []).reduce((s, b) => s + b.amount, 0);
}

/** A month of a line's work, at this month's season (or the average month, for an estimate). */
export function planLine(state: RailGameState, network: Network, l: LineShape, month = state.month): LinePlan {
  const spec = KIND_SPECS[l.kind];
  const now = monthIndex(state.year, state.month);
  const boats = afloat(l);
  const homeCity = network.cities.get(l.home);
  const waters = homeCity ? watersOf(homeCity, l.kind) : null;
  const season = seasonOf(l.kind, waters, month, variableWinters(state) ? openShare(state, state.year, month) : undefined);
  const pace = PACES[l.pace];
  const rate = RATE_LEVELS[l.rates];
  const trade = tradeFactor(state.economy);
  const price = state.costLevel * (0.85 + 0.15 * state.economy) * rate.price;
  let tons = 0;
  let passengers = 0;
  let freightRevenue = 0;
  let passengerRevenue = 0;
  let load = 0;
  let steamDays = 0;
  const lanesOut: LinePlan['lanes'] = [];

  if (l.kind === 'ferry') {
    const { trips } = ferryTrips(state, network, l.home);
    const capacity = boats.reduce((s, v) => s + VESSELS[v.cls].berths * CROSSINGS * 2 * 30 * pace.trips * 0.35, 0) * season;
    const want = (trips / 12) * trade * FERRY_SHARE * rate.pull;
    passengers = Math.min(capacity, want);
    load = capacity > 0 ? passengers / capacity : 0;
    passengerRevenue = passengers * spec.fareRate[0] * price;
    steamDays = boats.length * 30 * season;
  } else {
    const lanes = lanesOf(state, network, l.kind, l.home, l.calls);
    // What the fleet can do in a month: ton-days and berth-days. A ton carried
    // takes a round trip's share of a boat's days, port time included.
    const speedBest = Math.max(1, ...classesFor(l.kind, state.year).map((c) => VESSELS[c].speed));
    let tonDays = 0;
    let berthDays = 0;
    let fast = 0;
    let speedTons = 0;
    for (const v of boats) {
      const s = VESSELS[v.cls];
      tonDays += s.tons * 30 * pace.trips * season;
      berthDays += s.berths * 30 * pace.trips * season;
      fast += s.berths * s.speed;
      speedTons += (s.tons + s.berths / 10) * s.speed;
    }
    const berths = boats.reduce((s, v) => s + VESSELS[v.cls].berths, 0);
    const weight = boats.reduce((s, v) => s + VESSELS[v.cls].tons + VESSELS[v.cls].berths / 10, 0);
    const speed = weight > 0 ? speedTons / weight : 1;
    // Travellers favour the fast boats.
    const speedPull = berths > 0 ? Math.min(1.2, fast / berths / speedBest) : 0;
    const perTrip = (miles: number) => (2 * (miles / Math.max(1, speed) + Math.min(spec.portDays, 1 + miles / 600))) / (1 + BACKHAUL);
    const wantT = lanes.map((ln) => (ln.tons / 12) * trade * ENTRANT * rate.pull * season);
    const wantP = lanes.map((ln) => (ln.passengers / 12) * trade * ENTRANT * rate.pull * speedPull * season);
    const needT = lanes.reduce((s, ln, i) => s + wantT[i]! * perTrip(ln.miles), 0);
    const needP = lanes.reduce((s, ln, i) => s + wantP[i]! * perTrip(ln.miles), 0);
    const fillT = needT > 0 ? Math.min(1, tonDays / needT) : 0;
    const fillP = needP > 0 ? Math.min(1, berthDays / needP) : 0;
    // The slow boats take what the fast ones leave, at less.
    const quick = Math.min(1, speed / speedBest);
    lanes.forEach((ln, i) => {
      const t = wantT[i]! * fillT;
      const p = wantP[i]! * fillP;
      tons += t;
      passengers += p;
      freightRevenue += t * (spec.freightRate[0] + spec.freightRate[1] * ln.miles) * price * (0.8 + 0.2 * quick);
      passengerRevenue += p * (spec.fareRate[0] + spec.fareRate[1] * ln.miles) * price * (0.5 + 0.5 * quick);
      lanesOut.push({ ...ln, ourTons: t, ourPassengers: p });
    });
    const used = needT * fillT + needP * fillP / 10;
    const cap = tonDays + berthDays / 10;
    load = cap > 0 ? Math.min(1, used / cap) : 0;
    // Boats steam less when there is little to carry.
    steamDays = boats.length * STEAMING * pace.trips * season * (0.4 + 0.6 * load);
  }

  const revenue = freightRevenue + passengerRevenue;
  const laid = season === 0;
  let crew = 0;
  let fuel = 0;
  let repairs = 0;
  let value = 0;
  for (const v of boats) {
    const s = VESSELS[v.cls];
    crew += (s.crew / 12) * CREW_PAY[l.pay].cost * (laid ? LAID_UP_CREW : 1) * state.costLevel;
    const age = ageOf(v, now);
    repairs += ((v.cost * (0.03 + 0.06 * Math.min(1.5, age / s.life))) / 12) * CARE[l.care].upkeep * (laid ? 0.5 : pace.wear);
    value += vesselValue(v, now);
  }
  const perBoat = boats.length ? steamDays / boats.length : 0;
  for (const v of boats) fuel += VESSELS[v.cls].fuel * perBoat * pace.fuel * COAL * state.costLevel * (l.kind === 'ocean' ? 2 : 1);
  const portDues = (tons * DUES_TON + passengers * (l.kind === 'ferry' ? 0.002 : DUES_PASSENGER)) * state.costLevel;
  const insurance = l.insured ? (value * spec.premium) / 12 : 0;
  const agents = revenue * AGENTS;
  const interest = lineInterest(l) + (l.treasury < 0 ? (-l.treasury * FLOATING_RATE * interestLevel(state)) / 12 : 0);
  const net = revenue - crew - fuel - portDues - repairs - insurance - agents - interest;
  return { tons, passengers, freightRevenue, passengerRevenue, revenue, crew, fuel, portDues, repairs, insurance, agents, interest, net, load, season, lanes: lanesOut };
}

/** A year's working of a line, month by month through the seasons. */
export function estimateLineYear(state: RailGameState, network: Network, l: LineShape): LinePlan {
  const sum: LinePlan = { tons: 0, passengers: 0, freightRevenue: 0, passengerRevenue: 0, revenue: 0, crew: 0, fuel: 0, portDues: 0, repairs: 0, insurance: 0, agents: 0, interest: 0, net: 0, load: 0, season: 0, lanes: [] };
  let open = 0;
  for (let m = 1; m <= 12; m++) {
    const p = planLine(state, network, l, m);
    for (const k of ['tons', 'passengers', 'freightRevenue', 'passengerRevenue', 'revenue', 'crew', 'fuel', 'portDues', 'repairs', 'insurance', 'agents', 'interest', 'net'] as const) sum[k] += p[k];
    if (p.season > 0) { sum.load += p.load; open += 1; }
    sum.season += p.season / 12;
    if (m === 7) sum.lanes = p.lanes.map((ln) => ({ ...ln, ourTons: ln.ourTons * 12, ourPassengers: ln.ourPassengers * 12 }));
  }
  sum.load = open ? sum.load / open : 0;
  return sum;
}

// ---- Founding and running ----

export function linesOf(state: Pick<RailGameState, 'shippingLines'>): ShippingLine[] {
  return state.shippingLines ?? [];
}

/** Lines other men run: ones you have lost the chair of, and the barons' own. */
export function otherLinesOf(state: Pick<RailGameState, 'otherLines'>): ShippingLine[] {
  return state.otherLines ?? [];
}

export function lineOf(state: Pick<RailGameState, 'shippingLines'>, id: number): ShippingLine | undefined {
  return linesOf(state).find((l) => l.id === id);
}

const VESSEL_NAMES: Record<LineKind, string[]> = {
  river: ['Eclipse', 'Natchez', 'Belle of the West', 'Queen City', 'Sultana', 'Ben Franklin', 'Telegraph', 'Fashion', 'Peerless', 'Magnolia', 'J. M. White', 'Kate Adams', 'Golden Eagle', 'Paragon'],
  lake: ['Western World', 'Plymouth Rock', 'Empire State', 'City of Buffalo', 'Lady Elgin', 'Mohawk', 'Vandalia', 'Michigan', 'Northern Light', 'Morning Star', 'Wolverine', 'Huron', 'Iron Age', 'Superior'],
  ocean: ['Atlantic', 'Pacific', 'Arctic', 'Baltic', 'Adriatic', 'City of Glasgow', 'Golden Gate', 'Oregon', 'Columbia', 'Great Republic', 'Star of the West', 'Ocean Queen', 'Western Metropolis', 'Commonwealth'],
  ferry: ['Fulton', 'Union', 'Commerce', 'Hoboken', 'Pavonia', 'Columbia', 'Enterprise', 'Excelsior', 'Fairfield', 'Liberty', 'Independence', 'Mayflower'],
};

function vesselName(l: Pick<ShippingLine, 'kind' | 'fleet' | 'nextVessel'>, homeName: string): string {
  const pool = VESSEL_NAMES[l.kind];
  const taken = new Set(l.fleet.map((v) => v.name));
  const free = pool.filter((n) => !taken.has(n));
  if (free.length) return free[(l.nextVessel * 7) % free.length]!;
  return `${homeName} No. ${l.nextVessel}`;
}

export function foundLineProblem(state: RailGameState, network: Network, kind: LineKind, home: string, calls: string[], cls: VesselClass, capital: number, stake = 1): string | null {
  if (state.finished) return 'The game is over.';
  const c = network.cities.get(home);
  if (!c) return 'Pick a home port.';
  if (!homePorts(state, network, kind).some((p) => p.id === home)) return kind === 'ferry' ? 'Ferries want a port city of some size.' : 'No other port on these waters.';
  if (linesOf(state).some((l) => l.kind === kind && l.home === home)) return 'You already run one from here.';
  const ok = new Set(callable(state, network, kind, home));
  if (kind !== 'ferry' && !calls.length) return 'Pick at least one port to call at.';
  if (calls.some((x) => !ok.has(x))) return 'A port it cannot reach.';
  if (calls.length > KIND_SPECS[kind].maxCalls) return `No more than ${KIND_SPECS[kind].maxCalls} ports of call.`;
  if (VESSELS[cls].kind !== kind || !vesselOpen(cls, state.year)) return 'No such boat for this line.';
  if (capital < vesselCost(state, cls)) return 'The capital must at least pay for the first boat.';
  if (capital * stake > state.cash) return 'You have not the cash.';
  return null;
}

/** Found a line: pay in its capital and order its first boat. Mutates the state. */
export function foundLine(state: RailGameState, network: Network, a: { kind: LineKind; home: string; calls: string[]; cls: VesselClass; capital: number; name?: string; stake?: number }): boolean {
  const stake = hasCompanies(state.scenarioId) ? a.stake ?? 1 : 1;
  if (foundLineProblem(state, network, a.kind, a.home, a.calls, a.cls, a.capital, stake)) return false;
  const line = newLine(state, network, a);
  const { shares } = line;
  if (shares) {
    line.mine = Math.min(shares, Math.round(shares * stake));
    line.cost = Math.round((line.capital * line.mine) / shares);
  }
  state.cash -= shares ? line.cost! : line.capital;
  (state.shippingLines ??= []).push(line);
  orderFor(state, line, a.cls, network);
  return true;
}

/** A line with its capital paid in and no boats yet, whoever is to run it. Mutates the state for its number only: the caller pays for it and puts it in a list. */
export function newLine(state: RailGameState, network: Network, a: { kind: LineKind; home: string; calls: string[]; capital: number; name?: string }): ShippingLine {
  const id = state.nextLine ?? 1;
  state.nextLine = id + 1;
  const homeName = network.cities.get(a.home)!.name;
  const capital = Math.round(a.capital);
  const line: ShippingLine = {
    id, kind: a.kind, home: a.home, calls: [...new Set(a.calls)],
    name: (a.name?.trim() || defaultLineName(a.kind, homeName)).slice(0, 48),
    founded: [state.year, state.month], capital, treasury: capital, fleet: [], nextVessel: 1,
    rates: 'usual', pace: 'usual', pay: 'fair', care: 'ordinary', insured: true, payout: 'half', books: [], paid: 0, ...(hasCompanies(state.scenarioId) ? { shares: parShares(capital), mine: 0 } : {}),
  };
  logLine(line, state, `Founded at ${homeName} with ${money(capital)} of capital.`);
  return line;
}

export function defaultLineName(kind: LineKind, homeName: string): string {
  return kind === 'river' ? `${homeName} Packet Company` : kind === 'lake' ? `${homeName} Lake Transportation Company` : kind === 'ocean' ? `${homeName} Steamship Company` : `${homeName} Ferry Company`;
}

const money = (n: number) => `${coin(Math.abs(n))}`;

export function logLine(l: ShippingLine, state: Pick<RailGameState, 'year' | 'month'>, text: string): void {
  (l.log ??= []).push({ year: state.year, month: state.month, text });
  if (l.log.length > LOG_MAX) l.log.splice(0, l.log.length - LOG_MAX);
}

export function orderProblem(state: RailGameState, id: number, cls: VesselClass): string | null {
  const l = lineOf(state, id);
  if (!l) return 'No such line.';
  if (VESSELS[cls].kind !== l.kind || !vesselOpen(cls, state.year)) return 'The yards do not build that for this line.';
  if (vesselCost(state, cls) > l.treasury) return 'The treasury has not the money, so pay in more capital or sell bonds.';
  return null;
}

/** Order a boat from the yard, paid from the line's treasury. */
export function orderVessel(state: RailGameState, id: number, cls: VesselClass, network?: Network): boolean {
  if (orderProblem(state, id, cls)) return false;
  orderFor(state, lineOf(state, id)!, cls, network);
  return true;
}

/** Order a boat for a line, whoever runs it, out of its treasury. The caller sees that the money is there. Mutates the state. */
export function orderFor(state: RailGameState, l: ShippingLine, cls: VesselClass, network?: Network): void {
  const cost = vesselCost(state, cls);
  const s = VESSELS[cls];
  l.treasury -= cost;
  const name = vesselName(l, network?.cities.get(l.home)?.name ?? 'Line');
  l.fleet.push({ id: l.nextVessel, cls, name, cost, built: monthIndex(state.year, state.month) + s.months, building: s.months });
  l.nextVessel += 1;
  logLine(l, state, `Orders the ${s.label.toLowerCase()} ${name} for ${money(cost)}.`);
}

export function sellVesselProblem(state: RailGameState, id: number, vessel: number): string | null {
  const l = lineOf(state, id);
  const v = l?.fleet.find((x) => x.id === vessel);
  if (!l || !v) return 'No such boat.';
  if (v.building) return 'It is still on the stocks.';
  return null;
}

/** Sell a boat second-hand into the line's treasury. */
export function sellVessel(state: RailGameState, id: number, vessel: number): boolean {
  if (sellVesselProblem(state, id, vessel)) return false;
  const l = lineOf(state, id)!;
  const v = l.fleet.find((x) => x.id === vessel)!;
  const got = Math.round(vesselValue(v, monthIndex(state.year, state.month)) * VESSEL_RESALE);
  l.treasury += got;
  l.fleet = l.fleet.filter((x) => x.id !== vessel);
  logLine(l, state, `Sells the ${v.name} for ${money(got)}.`);
  return true;
}

export function setCalls(state: RailGameState, network: Network, id: number, calls: string[]): boolean {
  const l = lineOf(state, id);
  if (!l || l.kind === 'ferry') return false;
  const ok = new Set(callable(state, network, l.kind, l.home));
  const next = [...new Set(calls)].filter((c) => ok.has(c));
  if (!next.length || next.length > KIND_SPECS[l.kind].maxCalls) return false;
  l.calls = next;
  return true;
}

export interface LineLevers { rates?: RateLevel; pace?: Pace; pay?: CrewPay; care?: Care; insured?: boolean; payout?: Payout; keepHand?: boolean }

export function setLineLevers(state: RailGameState, id: number, lv: LineLevers): boolean {
  const l = lineOf(state, id);
  if (!l) return false;
  if (lv.rates) l.rates = lv.rates;
  if (lv.pace) l.pace = lv.pace;
  if (lv.pay) l.pay = lv.pay;
  if (lv.care) l.care = lv.care;
  if (lv.insured !== undefined) l.insured = lv.insured;
  if (lv.payout) l.payout = lv.payout;
  if (lv.keepHand !== undefined) l.keepHand = lv.keepHand;
  return true;
}

/** Pay more of your cash into the line's treasury, as capital. */
export function payIn(state: RailGameState, id: number, amount: number): boolean {
  const l = lineOf(state, id);
  const n = Math.round(amount);
  if (!l || n <= 0 || n > state.cash) return false;
  state.cash -= n;
  l.capital += n;
  l.treasury += n;
  return true;
}

// ---- Bonds ----

/** A year's earnings before interest, on the last twelve months of books. */
export function lineEarnings(l: Pick<ShippingLine, 'books'>): number {
  const recent = l.books.slice(-12);
  return recent.length ? (recent.reduce((s, b) => s + b.net + b.interest, 0) * 12) / recent.length : 0;
}

/** The most the line can still borrow on its fleet. */
export function lineBondRoom(state: Pick<RailGameState, 'year' | 'month'>, l: ShippingLine): number {
  return Math.max(0, Math.floor((fleetValue(l, monthIndex(state.year, state.month)) * LINE_BOND_SHARE - lineDebt(l)) / 1000) * 1000);
}

/** The rate the bankers ask on new fleet bonds: more costly for a new line, cheaper for one that earns its coupons well. */
export function lineBondRate(state: Pick<RailGameState, 'scenarioId' | 'year' | 'month' | 'sandbox'>, l: ShippingLine): number {
  const level = interestLevel(state);
  const base = l.books.length < 6 ? 0.09 : (() => {
    const cover = lineEarnings(l) / Math.max(1, (lineDebt(l) + 1) * 0.07);
    return cover > 3 ? 0.065 : cover > 1.5 ? 0.075 : 0.085;
  })();
  return Math.round(Math.max(0.04 * Math.min(1, level), base + 0.06 * (level - 1) - corpBondDiscount(l)) * 10000) / 10000;
}

export function issueLineBonds(state: RailGameState, id: number, amount: number, years: number): boolean {
  const l = lineOf(state, id);
  if (!l || amount < 1000 || amount > lineBondRoom(state, l) || !(LINE_BOND_YEARS as readonly number[]).includes(years)) return false;
  const rate = lineBondRate(state, l);
  const bonds = (l.bonds ??= []);
  const bid = bonds.reduce((m, b) => Math.max(m, b.id), 0) + 1;
  bonds.push({ id: bid, amount: Math.round(amount), rate, due: monthIndex(state.year, state.month) + years * 12, issued: [state.year, state.month] });
  l.treasury += Math.round(amount);
  logLine(l, state, `Sells ${money(amount)} of ${years}-year fleet bonds at ${(rate * 100).toFixed(1)}%.`);
  return true;
}

export function retireLineBonds(state: RailGameState, id: number, bond: number): boolean {
  const l = lineOf(state, id);
  const b = l?.bonds?.find((x) => x.id === bond);
  if (!l || !b || l.treasury < b.amount * 1.02) return false;
  l.treasury -= Math.round(b.amount * 1.02);
  l.bonds = l.bonds!.filter((x) => x.id !== bond);
  logLine(l, state, `Calls in ${money(b.amount)} of bonds at 2% over par.`);
  return true;
}

// ---- Worth and sale ----

/** What the line would fetch, before its bonds: its treasury, its boats, and a few years of what it earns. */
export function lineValue(l: ShippingLine, now: number): number {
  const fleet = fleetValue(l, now);
  return Math.round(l.treasury + fleet + Math.max(0, 2.5 * lineEarnings(l)));
}

/** What a line is worth to its shareholders: its value less its bonds. */
export function lineWorth(l: ShippingLine, now: number): number {
  return lineValue(l, now) - lineDebt(l);
}

export function shippingWorth(state: Pick<RailGameState, 'shippingLines' | 'year' | 'month'>): number {
  const now = monthIndex(state.year, state.month);
  return linesOf(state).reduce((s, l) => s + stakeWorth(l, lineWorth(l, now)), 0);
}

export function lineSalePrice(l: ShippingLine, now: number): number {
  return Math.round(lineValue(l, now) * LINE_SALE_DISCOUNT - lineDebt(l));
}

export function sellLineProblem(state: RailGameState, id: number): string | null {
  const l = lineOf(state, id);
  if (!l) return 'No such line.';
  const got = lineSalePrice(l, monthIndex(state.year, state.month));
  if (got < 0 && state.cash < -got) return `Its debts are more than a buyer would pay, so you would have to put up ${money(-got)} to be rid of it.`;
  return null;
}

export function sellLine(state: RailGameState, id: number): number {
  if (sellLineProblem(state, id)) return 0;
  const l = lineOf(state, id)!;
  const got = lineSalePrice(l, monthIndex(state.year, state.month));
  // The other shareholders take their part of what it brings, and none of what it owes.
  state.cash += got > 0 ? Math.round(got * yourPart(l)) : got;
  state.shippingLines = linesOf(state).filter((x) => x.id !== id);
  return got;
}

/** How far into floating debt a line may run before its creditors seize the fleet. */
export function creditLimit(l: ShippingLine, now: number): number {
  return Math.round(25_000 + fleetValue(l, now) * 0.3);
}

// ---- Monthly ----

function lossNews(l: ShippingLine, v: Vessel, rng: Rng, insured: boolean, paid: number, skimped: boolean): { text: string; dead: number } {
  const s = VESSELS[v.cls];
  const souls = s.berths > 0 ? Math.round(s.berths * (0.1 + rng.next() * 0.35)) : 0;
  const crew = 4 + Math.floor(rng.next() * 12);
  const dead = souls + crew;
  const how = l.kind === 'river'
    ? (rng.chance(0.5) ? `bursts her boilers` : rng.chance(0.5) ? 'strikes a snag and sinks' : 'takes fire and burns to the water')
    : l.kind === 'lake' ? (rng.chance(0.6) ? 'founders in a gale' : 'goes ashore in a snowstorm and breaks up')
    : l.kind === 'ocean' ? (rng.chance(0.5) ? 'is lost at sea' : 'strikes a reef and goes down')
    : 'is run down in the fog and sinks';
  const cover = insured ? ` The underwriters pay ${money(paid)}.` : ' She was not insured.';
  const blame = skimped ? ' The inspectors find her boilers patched and her boats rotten, and the papers print your name.' : '';
  return { text: `The ${v.name} of the ${l.name} ${how}, with ${dead} lives lost.${cover}${blame}`, dead };
}

/** Each of your lines' month: boats launched, the work done, losses, coupons, dividends and creditors. Mutates the state. */
export function shippingMonth(state: RailGameState, world: Pick<World, 'network'>, rng: Rng, news: RailNews[]): void {
  const lines = [...linesOf(state), ...otherLinesOf(state)];
  if (!lines.length) return;
  const network = world.network;
  const now = monthIndex(state.year, state.month);
  for (const l of lines) {
    // A line other men run has its own month, and you hear only of its dividends and its end.
    const yours = linesOf(state).includes(l);
    const say: RailNews[] = yours ? news : [];
    for (const v of l.fleet) {
      if (!v.building) continue;
      v.building -= 1;
      if (v.building <= 0) {
        delete v.building;
        v.built = now;
        say.push({ kind: 'personal', tab: 'industry', text: `The ${v.name} is launched and joins the ${l.name}.` });
        logLine(l, state, `The ${v.name} goes into service.`);
      }
    }
    const p = planLine(state, network, l);
    const book: LineMonth = {
      year: state.year, month: state.month, tons: Math.round(p.tons), passengers: Math.round(p.passengers),
      freightRevenue: Math.round(p.freightRevenue), passengerRevenue: Math.round(p.passengerRevenue), revenue: Math.round(p.revenue),
      crew: Math.round(p.crew), fuel: Math.round(p.fuel), portDues: Math.round(p.portDues), repairs: Math.round(p.repairs), insurance: Math.round(p.insurance),
      agents: Math.round(p.agents), interest: Math.round(p.interest), net: Math.round(p.net), load: Math.round(p.load * 100) / 100,
    };
    // The president fills the boats or lets them run light; the marine superintendent runs them cheaper or more costly.
    const sales = corpSalesFactor(l) - 1;
    if (sales) {
      const f = Math.round(book.freightRevenue * sales);
      const pax = Math.round(book.passengerRevenue * sales);
      book.freightRevenue += f;
      book.passengerRevenue += pax;
      book.revenue += f + pax;
      book.net += f + pax;
      l.treasury += f + pax;
    }
    const run = corpCostFactor(l);
    if (run !== 1) {
      for (const k of ['crew', 'fuel', 'repairs'] as const) {
        const d = Math.round(book[k] * (run - 1));
        book[k] += d;
        book.net -= d;
        l.treasury -= d;
      }
    }
    // Each officer replaces a shore clerk or a superintending master on the crew bill.
    const staff = Math.min(book.crew, Math.round(corpStaffSaving(l, state.costLevel)));
    if (staff > 0) {
      book.crew -= staff;
      book.net += staff;
      l.treasury += staff;
    }
    const office = Math.round(corpOfficeCost(l, book.revenue));
    if (office > 0) {
      book.office = office;
      book.net -= office;
      l.treasury -= office;
    }

    // Losses: the old boats, the hard-driven and the skimped go first.
    const storm = l.kind === 'ocean' && (state.month >= 11 || state.month <= 2) ? 1.6 : l.kind === 'lake' && (state.month === 11 || state.month === 4) ? 1.8 : 1;
    for (const v of afloat(l)) {
      if (p.season === 0) continue;
      const s = VESSELS[v.cls];
      const age = ageOf(v, now) / s.life;
      const odds = s.risk * CARE[l.care].danger * PACES[l.pace].danger * CREW_PAY[l.pay].danger * (age > 1 ? 2 : 1 + age * 0.5) * storm * corpAccidentFactor(l) * crewTemper(l);
      if (!rng.chance(odds)) continue;
      const worth = vesselValue(v, now);
      const paid = l.insured ? Math.round(worth * INSURED_SHARE) : 0;
      const skimped = l.care === 'skimp';
      const n = lossNews(l, v, rng, l.insured, paid, skimped);
      const damages = Math.round(n.dead * 150 * state.costLevel * corpClaimFactor(l));
      l.treasury += paid;
      book.losses = (book.losses ?? 0) + worth - paid + damages;
      book.net -= worth - paid + damages;
      // The boat's value comes off the line's books; only the cash part reaches the treasury below.
      l.treasury -= damages;
      l.fleet = l.fleet.filter((x) => x.id !== v.id);
      l.lost = (l.lost ?? 0) + 1;
      if (skimped && yours) state.notoriety = Math.min(100, state.notoriety + 4);
      say.push({ kind: skimped ? 'scandal' : 'personal', tab: 'industry', text: n.text });
      logLine(l, state, n.text);
    }
    // The working: the book's net, before the written-off hull, moves the treasury.
    l.treasury += Math.round(p.net);

    // Coupons are in the plan; bonds falling due are paid off or renewed at a higher rate.
    for (const b of [...(l.bonds ?? [])]) {
      if (b.due > now) continue;
      if (l.treasury >= b.amount) {
        l.treasury -= b.amount;
        l.bonds = l.bonds!.filter((x) => x.id !== b.id);
        say.push({ kind: 'finance', tab: 'industry', text: `The ${l.name}'s ${money(b.amount)} of bonds fall due and are paid off.` });
      } else {
        b.due = now + 60;
        b.rate = Math.round((b.rate + 0.02) * 10000) / 10000;
        say.push({ kind: 'finance', tab: 'industry', text: `The ${l.name} cannot meet its ${money(b.amount)} of bonds as they fall due. The holders renew them for five years at ${(b.rate * 100).toFixed(1)}%.` });
      }
    }

    // Dividends at the half year.
    if (state.month === 6 || state.month === 12) {
      const half = [...l.books.slice(-5), book].reduce((s, b) => s + b.net, 0);
      const monthly = l.books.slice(-6).reduce((s, b) => s + b.revenue - b.net, 0) / Math.max(1, Math.min(6, l.books.length));
      const reserve = RESERVE_MONTHS * Math.max(0, monthly);
      const div = Math.round(Math.max(0, Math.min(half * PAYOUTS[l.payout].share, l.treasury - reserve)) / 100) * 100;
      if (div > 0) {
        const { mine, others } = payDividend(state, 'line', l, div);
        book.dividend = mine;
        if (others) book.others = others;
        (mine > 0 ? news : say).push({ kind: 'dividend', tab: 'industry', text: mine < div ? `The ${l.name} pays a dividend of ${coin(div / l.shares!, 2)} a share, ${money(mine)} of it to you.` : `The ${l.name} pays you a dividend of ${money(div)}.` });
        logLine(l, state, `Pays a dividend of ${money(div)} (${((div / Math.max(1, l.capital)) * 100).toFixed(1)}% on the capital).`);
      }
    }

    l.books.push(book);
    if (l.books.length > BOOK_MONTHS) l.books.splice(0, l.books.length - BOOK_MONTHS);

    // Creditors.
    if (l.treasury < 0) {
      const limit = creditLimit(l, now);
      if (-l.treasury > limit) {
        const fleet = Math.round(fleetValue(l, now) * 0.6);
        const over = Math.max(0, fleet + l.treasury - lineDebt(l));
        const left = Math.round(over * yourPart(l));
        state.cash += left;
        if (l.baron) payBaron(state, l.baron, Math.round((over * (l.block ?? 0)) / Math.max(1, l.shares ?? 1)));
        if (yours) state.shippingLines = linesOf(state).filter((x) => x !== l);
        else state.otherLines = otherLinesOf(state).filter((x) => x !== l);
        settleShort(state, firmKey('line', l.id), `the ${l.name}`, news);
        const told = yours || (l.mine ?? 0) > 0;
        (told || l.baron ? news : say).push({ kind: 'finance', tab: 'industry', text: `${l.baron && !yours ? `${l.owner}'s line of boats fails. ` : ''}The ${l.name}'s creditors go to the admiralty court, seize the fleet and sell it at auction.${told ? ` ${left > 0 ? `${money(left)} is left over for you.` : 'Nothing is left over for you.'}` : ''}` });
        continue;
      }
      if (-l.treasury > limit * 0.6 && state.month % 3 === 1) {
        say.push({ kind: 'finance', tab: 'industry', text: `The ${l.name} owes ${money(-l.treasury)} on its notes. Past ${money(limit)} its creditors will seize the fleet, so pay in capital, sell bonds or sell boats.` });
      }
    }
  }
}
