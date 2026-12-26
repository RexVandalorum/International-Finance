// The rivers new track has to bridge. Boats on them also compete for the
// traffic of the river towns (see City.water). Points are [longitude, latitude].

import { eraOf, isGateway, isGermany, isIndiana, isInterest, isBritain, isPacific, isSouth, onEra, refill } from './era';
import { BRITISH_RIVERS, BRITISH_STRAITS } from './riversBritain';
import { WESTERN_RIVERS } from './riversWest';
import { GERMAN_RIVERS, GERMAN_RULES } from './riversGermany';
import { SOUTHERN_RIVERS, SOUTHERN_RULES } from './riversSouth';
import { worldWaters } from './worldMaps';

type Pt = [number, number];

export interface River {
  name: string;
  points: Pt[];
  /** What a railroad bridge over it costs, in dollars; 0 for a canal, which is crossed for nothing. */
  bridge: number;
  /** The navigable waters it belongs to, where shipping.ts does not know it by name. */
  system?: string;
}

export const RIVERS: River[] = [
  {
    name: 'Ohio River',
    bridge: 1_200_000,
    points: [
      [-80.0, 40.44], [-80.4, 40.62], [-80.62, 40.4], [-80.72, 40.06], [-80.9, 39.7], [-81.45, 39.4], [-81.8, 39.1],
      // The bend by Ravenswood and Pomeroy, then past Point Pleasant on the West Virginia bank and Gallipolis on the Ohio.
      [-81.82, 38.98], [-81.95, 39.02], [-82.05, 39.0], [-82.12, 38.92], [-82.17, 38.84], [-82.18, 38.8], [-82.25, 38.7], [-82.32, 38.58],
      [-82.45, 38.41], [-82.68, 38.5], [-83.0, 38.7], [-83.2, 38.65], [-83.7, 38.65], [-84.2, 38.85], [-84.51, 39.1],
      [-84.85, 38.95], [-85.3, 38.7], [-85.68, 38.3], [-85.76, 38.265], [-85.85, 38.27], [-86.3, 38.0], [-86.9, 37.95], [-87.6, 37.9], [-88.0, 37.75],
      // Past Shawneetown, Golconda and Paducah to the Mississippi at Cairo.
      [-88.13, 37.62], [-88.45, 37.4], [-88.6, 37.12], [-88.75, 37.15], [-89.0, 37.08], [-89.17, 36.99],
    ],
  },
  {
    name: 'Mississippi River',
    bridge: 4_000_000,
    // From the Wisconsin's mouth past Dubuque, Clinton and the Rock Island rapids, round the bend to Burlington.
    points: [
      [-91.1, 43.0], [-90.95, 42.7], [-90.63, 42.5], [-90.4, 42.3], [-90.17, 42.1], [-90.16, 41.84], [-90.3, 41.65], [-90.45, 41.56],
      [-90.6, 41.535], [-90.8, 41.48], [-91.05, 41.4], [-91.1, 40.95], [-91.0, 40.6], [-91.1, 40.0],
      [-90.7, 39.5], [-90.45, 39.0], [-90.15, 38.85], [-90.2, 38.63], [-90.3, 38.3], [-90.0, 37.75],
      // Past Chester and Cape Girardeau to Cairo, and down by Columbus and New Madrid.
      [-89.75, 37.6], [-89.52, 37.3], [-89.42, 37.12], [-89.17, 36.99], [-89.12, 36.78], [-89.3, 36.58], [-89.5, 36.45],
    ],
  },
  { name: 'Hudson River', bridge: 1_500_000, points: [[-74.03, 40.69], [-73.95, 41.1], [-73.95, 41.5], [-73.9, 42.0], [-73.78, 42.4], [-73.75, 42.65], [-73.7, 43.1]] },
  { name: 'Susquehanna River', bridge: 500_000, points: [[-76.1, 39.55], [-76.5, 39.9], [-76.88, 40.27], [-76.9, 40.85], [-76.6, 41.2], [-76.4, 41.7], [-75.91, 42.08], [-75.4, 42.4]] },
  { name: 'St. Lawrence River', bridge: 3_000_000, points: [[-76.3, 44.15], [-76.0, 44.3], [-75.5, 44.7], [-74.75, 45.0], [-74.2, 45.25], [-73.55, 45.48], [-73.2, 45.8], [-72.6, 46.2]] },
  { name: 'Erie Canal', bridge: 0, points: [[-73.75, 42.65], [-74.6, 42.9], [-75.2, 43.1], [-76.15, 43.05], [-77.0, 43.08], [-77.61, 43.16], [-78.3, 43.15], [-78.88, 42.89]] },
];

const AMERICAN_RIVERS = [...RIVERS];

// The Indiana rivers, which matter only on the close map of Railroad Fever, and cost what a wooden Howe truss of the 1840s cost.
// The Ohio is drawn closer here than on the wide map, through the landings on the Indiana shore, so that each river town stands on its river.
const OHIO_IN_INDIANA: Pt[] = [
  [-84.51, 39.095], [-84.62, 39.09], [-84.74, 39.14], [-84.82, 39.1], [-84.85, 39.088], [-84.895, 39.055], [-84.88, 39.0],
  [-84.835, 38.95], [-84.88, 38.86], [-84.95, 38.78], [-85.067, 38.746], [-85.18, 38.69], [-85.28, 38.72], [-85.38, 38.734],
  [-85.47, 38.7], [-85.45, 38.55], [-85.57, 38.4], [-85.66, 38.32], [-85.737, 38.276], [-85.762, 38.258], [-85.824, 38.284],
  [-85.9, 38.22], [-85.96, 38.1], [-86.05, 38.03], [-86.17, 38.0], [-86.25, 38.1], [-86.34, 38.19], [-86.42, 38.1],
  [-86.5, 37.95], [-86.62, 37.88], [-86.74, 37.9], [-86.77, 37.94], [-86.82, 37.98], [-86.95, 37.92], [-87.049, 37.88],
  [-87.11, 37.78], [-87.25, 37.85], [-87.4, 37.94], [-87.5, 37.93], [-87.556, 37.968], [-87.6, 37.85], [-87.75, 37.88],
  [-87.895, 37.928], [-87.98, 37.85], [-88.03, 37.8], [-88.14, 37.7],
];
const INDIANA_RIVERS: River[] = [
  // Nobody bridged the Ohio below Pittsburgh until after the war: it was too wide, the steamboat men fought every bridge in Congress, and none was begun until 1866.
  ...AMERICAN_RIVERS.map((r) => (r.name === 'Ohio River'
    ? { ...r, bridge: 600_000, points: [...r.points.filter(([x]) => x > -84.51), ...OHIO_IN_INDIANA] }
    : r)),
  {
    name: 'Wabash River',
    bridge: 100_000,
    points: [
      [-84.8, 40.38], [-84.95, 40.5], [-85.1, 40.66], [-85.17, 40.735], [-85.3, 40.82], [-85.5, 40.875], [-85.66, 40.82], [-85.82, 40.795],
      [-86.07, 40.75], [-86.22, 40.77], [-86.37, 40.75], [-86.55, 40.67], [-86.69, 40.585], [-86.8, 40.48], [-86.89, 40.42], [-87.05, 40.37],
      [-87.25, 40.29], [-87.29, 40.285], [-87.39, 40.14], [-87.37, 39.95], [-87.37, 39.79], [-87.4, 39.66], [-87.415, 39.465], [-87.52, 39.3], [-87.57, 39.06],
      [-87.5, 38.85], [-87.53, 38.68], [-87.62, 38.55], [-87.74, 38.41], [-87.85, 38.25], [-87.94, 38.13], [-87.97, 37.95], [-88.03, 37.8],
    ],
  },
  {
    // The West Fork, from the Ohio line through Muncie, Anderson and the capital to its meeting with the East Fork and the Wabash.
    name: 'White River',
    bridge: 50_000,
    points: [
      [-85.0, 40.15], [-85.2, 40.17], [-85.39, 40.19], [-85.68, 40.1], [-86.01, 40.05], [-86.1, 39.9], [-86.16, 39.77], [-86.3, 39.6],
      [-86.43, 39.43], [-86.6, 39.35], [-86.76, 39.29], [-86.98, 39.12], [-87.09, 38.88], [-87.2, 38.7], [-87.22, 38.62], [-87.23, 38.51], [-87.45, 38.47], [-87.74, 38.41],
    ],
  },
  {
    name: 'East Fork of White River',
    bridge: 40_000,
    points: [
      [-85.92, 39.2], [-85.88, 39.05], [-85.92, 38.93], [-86.04, 38.875], [-86.17, 38.82], [-86.33, 38.78], [-86.48, 38.72],
      [-86.62, 38.66], [-86.79, 38.67], [-86.95, 38.6], [-87.1, 38.53], [-87.23, 38.51],
    ],
  },
];
// The Gateway to Chicago: Railroad Fever's rivers on to Cairo, and the Mississippi drawn close from Prairie du Chien down, past the Iowa river towns on its west bank and Quincy on its east.
const GATEWAY_RIVERS: River[] = INDIANA_RIVERS.map((r) => {
  // The wider map draws Lafayette smaller: pass it a touch further west so it stays on the east bank.
  if (r.name === 'Wabash River') return { ...r, points: r.points.map(([x, y]) => (x === -86.89 && y === 40.42 ? [-86.92, 40.43] : x === -86.8 && y === 40.48 ? [-86.87, 40.5] : [x, y])) as Pt[] };
  if (r.name === 'Ohio River') return { ...r, points: [...r.points, [-88.45, 37.4], [-88.6, 37.12], [-88.75, 37.15], [-89.0, 37.08], [-89.17, 36.99]] as Pt[] };
  if (r.name === 'Mississippi River') {
    return {
      ...r,
      bridge: 1_500_000,
      points: [
        [-91.22, 43.8], [-91.2, 43.4], [-91.17, 43.05], [-91.05, 42.75], [-90.72, 42.58], [-90.62, 42.48], [-90.4, 42.2], [-90.17, 41.84], [-90.3, 41.62], [-90.58, 41.535],
        [-91.04, 41.4], [-91.1, 41.1], [-91.08, 40.81], [-91.31, 40.6], [-91.39, 40.38], [-91.44, 39.94], [-91.34, 39.71], [-91.05, 39.45],
        [-90.7, 39.2], [-90.18, 38.87], [-90.17, 38.63], [-90.3, 38.3], [-90.05, 37.97], [-89.52, 37.3], [-89.17, 36.99], [-89.12, 36.78], [-89.3, 36.58], [-89.5, 36.45],
      ] as Pt[],
    };
  }
  return r;
});
onEra((id) => refill(RIVERS, worldWaters(id)?.rivers ?? (isBritain(id) ? BRITISH_RIVERS : isGermany(id) ? GERMAN_RIVERS : isPacific(id) ? WESTERN_RIVERS : isSouth(id) ? SOUTHERN_RIVERS : isIndiana(id) ? INDIANA_RIVERS : isGateway(id) ? GATEWAY_RIVERS : AMERICAN_RIVERS)));

/**
 * A great river that tried the engineers: the year its first railroad bridge opened, and what bridging it costs around then.
 * A road may bridge it sooner, at a price and a pace that grow the further it runs ahead of the art; after the first bridge
 * the premium falls to nothing over some years. Rivers with a rule are the ones a road chooses how to cross, and whose
 * bridges floods and steamboats can carry away.
 */
export interface BridgeRule {
  opens: number;
  /** What the first bridge costs, as a multiple of the usual. */
  premium: number;
  /** Years for the premium to fall to the usual price. */
  years: number;
  /** Steamboats work it, and now and then run into the piers. */
  navigable?: boolean;
  /** Ground the army holds: what its towers, gates and mine chambers add to a bridge's cost, and the months its engineers take over the plans. */
  forts?: { cost: number; months: number };
  /** No promoter or baron tries it before the first bridge opens. */
  bar?: boolean;
}

/** Extra price for each year a bridge is begun ahead of the river's first, on top of the premium. */
export const EARLY_COST = 0.06;
/** Extra time for each year ahead. */
export const EARLY_TIME = 0.04;

// The Ohio below Pittsburgh waited for the Steubenville bridge of 1865 and the Louisville bridge of 1870; the Mississippi
// below Rock Island for Quincy in 1868 and Captain Eads at St. Louis in 1874; the Hudson for Albany in 1866.
const AMERICAN_RULES: Record<string, BridgeRule> = {
  'Ohio River': { opens: 1870, premium: 2, years: 8, navigable: true },
  'Mississippi River': { opens: 1868, premium: 2, years: 10, navigable: true },
  'Hudson River': { opens: 1866, premium: 1.5, years: 6, navigable: true },
  'St. Lawrence River': { opens: 1859, premium: 1.5, years: 6, navigable: true },
};
/** The rivers on this map that wait for their first bridge: the trunk line map's until another scenario is in hand. */
export const BRIDGE_RULES: Record<string, BridgeRule> = { ...AMERICAN_RULES };
const INDIANA_RULES: Record<string, BridgeRule> = { 'Ohio River': { opens: 1866, premium: 3, years: 10, navigable: true, bar: true } };
// The Rock Island's bridge at Davenport opened in April 1856, and the steamboat men sued to have it pulled down; Lincoln argued the road's case.
const GATEWAY_RULES: Record<string, BridgeRule> = { ...INDIANA_RULES, 'Mississippi River': { opens: 1856, premium: 2, years: 12, navigable: true } };
const WESTERN_RULES: Record<string, BridgeRule> = {
  'Mississippi River': { opens: 1865, premium: 1.5, years: 6, navigable: true },
  'Missouri River': { opens: 1869, premium: 2, years: 8, navigable: true },
  'Columbia River': { opens: 1908, premium: 3, years: 15, navigable: true },
  'Colorado River': { opens: 1877, premium: 1.5, years: 5 },
  'San Francisco Bay': { opens: 1910, premium: 3, years: 20, navigable: true },
};
// Stephenson's Britannia tubes over the Menai in 1850, the Severn bridge of 1879,
// the Tay in 1878 and the Forth in 1890. The Humber was never bridged by a railway.
const BRITISH_RULES: Record<string, BridgeRule> = {
  'Menai Strait': { opens: 1850, premium: 1.5, years: 6, navigable: true },
  'Severn Estuary': { opens: 1879, premium: 2, years: 8, navigable: true },
  Tay: { opens: 1878, premium: 1.5, years: 6, navigable: true },
  'Firth of Forth': { opens: 1890, premium: 2, years: 10, navigable: true },
  Humber: { opens: 1900, premium: 2, years: 10, navigable: true },
};
/** In the Railway Interest nobody tries the great firths before their day but you. */
const INTEREST_RULES: Record<string, BridgeRule> = Object.fromEntries(Object.entries(BRITISH_RULES).map(([k, r]) => [k, k === 'Menai Strait' ? r : { ...r, bar: true }]));
onEra((id) => refill(BRIDGE_RULES, worldWaters(id)?.rules ?? (isIndiana(id) ? INDIANA_RULES : isGateway(id) ? GATEWAY_RULES : isInterest(id) ? INTEREST_RULES : isBritain(id) ? BRITISH_RULES : isGermany(id) ? GERMAN_RULES : isPacific(id) ? WESTERN_RULES : isSouth(id) ? SOUTHERN_RULES : AMERICAN_RULES)));

/** A river whose crossing a road chooses, and which can take its bridge away. */
export function isMajorRiver(name: string): boolean {
  return name in BRIDGE_RULES;
}

/** The year of the river's first bridge, if that is still to come: a bridge begun now runs ahead of the art. */
export function bridgeOpens(name: string, year: number): number | null {
  const r = BRIDGE_RULES[name];
  return r && year < r.opens ? r.opens : null;
}

/** Whether no promoter or baron will try the river yet. */
export function bridgeBarred(name: string, year: number): boolean {
  const r = BRIDGE_RULES[name];
  return !!r?.bar && year < r.opens;
}

/** What bridging it costs in this year: the usual price, more while the first bridges are new, and more again ahead of them. */
export function bridgeFactor(name: string, year: number): number {
  const r = BRIDGE_RULES[name];
  if (!r) return 1;
  if (year < r.opens) return r.premium * (1 + EARLY_COST * (r.opens - year));
  const left = Math.max(0, 1 - (year - r.opens) / r.years);
  return 1 + (r.premium - 1) * left;
}

/** How much longer a bridge takes to build this year: longer the further ahead of the river's first. */
export function bridgeTimeFactor(name: string, year: number): number {
  const r = BRIDGE_RULES[name];
  return r && year < r.opens ? 1 + EARLY_TIME * (r.opens - year) : 1;
}

const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Whether segment p1–p2 properly crosses q1–q2. Touching at an end (a river town) does not count. */
function intersects(p1: Pt, p2: Pt, q1: Pt, q2: Pt): boolean {
  const d1 = cross(q1, q2, p1);
  const d2 = cross(q1, q2, p2);
  const d3 = cross(p1, p2, q1);
  const d4 = cross(p1, p2, q2);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Near enough to a river to be a town on its bank, in degrees. */
const BANK = 0.06;

export function nearRiver(p: Pt, r: River): boolean {
  return r.points.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < BANK * 2);
}

/** The rivers a straight line from a to b would have to bridge. A town on the bank can reach its own side for free. */
export function riversCrossed(a: Pt, b: Pt): River[] {
  return RIVERS.filter((r) => {
    if (r.bridge === 0) return false;
    let crossings = 0;
    for (let i = 1; i < r.points.length; i++) if (intersects(a, b, r.points[i - 1]!, r.points[i]!)) crossings++;
    // A line between two towns on the same bank can clip a bend: that is not a bridge.
    if (crossings % 2 === 0) return false;
    return !(nearRiver(a, r) && nearRiver(b, r));
  });
}

/** The water a straight line between two places would have to cross where no bridge can be built: a strait, or the open sea. */
export function seaBetween(a: { id: string; lon: number; lat: number }, b: { id: string; lon: number; lat: number }): string | null {
  const w = worldWaters(eraOf()) ?? (isInterest(eraOf()) ? { straits: BRITISH_STRAITS, apart: [] } : undefined);
  if (!w) return null;
  const from: Pt = [a.lon, a.lat];
  const to: Pt = [b.lon, b.lat];
  const strait = w.straits.find((s) => s.points.some((p, i) => i > 0 && intersects(from, to, s.points[i - 1]!, p)));
  if (strait) return strait.name;
  return w.apart.some(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id)) ? 'The sea' : null;
}
