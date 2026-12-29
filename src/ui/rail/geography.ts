import { eraOf, isGateway, isGermany, isIndiana, isBritain, isInterest, isPacific, isSouth, onEra, refill, stageOf } from '../../sim/rail/era';
import { WORLD_GEOGRAPHY } from './worldGeo';
import { SOUTH_BOUNDS, SOUTH_LABELS, SOUTH_LAKES, SOUTH_MINOR_RIVERS, SOUTH_MOUNTAINS, SOUTH_PRAIRIE, SOUTH_QUIET_STATES, SOUTH_RIVER_LABELS, SOUTH_SEAS, SOUTH_STATE_LINES, SOUTH_STATE_NAMES, SOUTH_TERRAIN_LABELS, SOUTH_WOODS } from './geographySouth';
import { GERMAN_BOUNDS, GERMAN_LABELS, GERMAN_LAKES, GERMAN_MINOR_RIVERS, GERMAN_MOUNTAINS, GERMAN_PRAIRIE, GERMAN_QUIET_STATES, GERMAN_RIVER_LABELS, GERMAN_SEAS, GERMAN_STATE_LINES, GERMAN_STATE_NAMES, GERMAN_STATE_PARTS, GERMAN_TERRAIN_LABELS, GERMAN_WOODS, germanBorders } from './geographyGermany';
import { WEST_BOUNDS, WEST_LABELS, WEST_LAKES, WEST_MINOR_RIVERS, WEST_MOUNTAINS, WEST_PRAIRIE, WEST_RIVER_LABELS, WEST_SEAS, WEST_STATE_LINES, WEST_STATE_NAMES, WEST_TERRAIN_LABELS, WEST_WOODS } from './geographyWest';
import { RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { PLACES, VILLAGES } from '../../sim/rail/towns';
import { INTEREST_BOUNDS, INTEREST_LABELS, INTEREST_LAKES, INTEREST_MINOR_RIVERS, INTEREST_MOUNTAINS, INTEREST_RIVER_LABELS, INTEREST_SEAS, INTEREST_STATE_LINES, INTEREST_STATE_NAMES, INTEREST_STATE_PARTS } from './geographyInterest';
import { BRITISH_BOUNDS, BRITISH_LABELS, BRITISH_LAKES, BRITISH_MINOR_RIVERS, BRITISH_MOUNTAINS, BRITISH_PRAIRIE, BRITISH_RIVER_LABELS, BRITISH_SEAS, BRITISH_STATE_LINES, BRITISH_STATE_NAMES, BRITISH_TERRAIN_LABELS, BRITISH_WOODS } from './geographyBritain';
// Rough outlines of the water on the trunk line map, in [longitude, latitude].
// Drawn by hand at the scale of a period railroad map, not a survey.

type Pt = [number, number];

export const BOUNDS = { west: -91, east: -69.6, south: 36.5, north: 45.9 };

export const LAKES: { name: string; points: Pt[]; label?: Pt }[] = [
  {
    name: 'Lake Erie',
    label: [-81.0, 42.15],
    points: [
      [-83.47, 41.72], [-82.9, 41.55], [-82.7, 41.5], [-82.2, 41.5], [-81.7, 41.56], [-81.2, 41.8], [-80.5, 41.95],
      [-80.08, 42.18], [-79.6, 42.37], [-79.33, 42.52], [-78.9, 42.88], [-79.3, 42.86], [-79.8, 42.82], [-80.2, 42.6],
      [-80.8, 42.62], [-81.2, 42.65], [-81.7, 42.45], [-82.0, 42.25], [-82.5, 42.02], [-83.15, 42.05],
    ],
  },
  {
    name: 'Lake Ontario',
    label: [-77.6, 43.62],
    points: [
      [-79.8, 43.27], [-79.4, 43.63], [-78.9, 43.85], [-78.2, 43.92], [-77.3, 43.98], [-76.8, 44.15], [-76.4, 44.2],
      [-76.2, 43.95], [-76.25, 43.6], [-76.5, 43.45], [-77.0, 43.28], [-77.6, 43.26], [-78.3, 43.35], [-78.8, 43.33],
      [-79.07, 43.26],
    ],
  },
  {
    name: 'Lake Michigan',
    label: [-87.05, 43.3],
    points: [
      [-87.53, 41.69], [-87.2, 41.63], [-86.9, 41.73], [-86.75, 41.8], [-86.5, 42.1], [-86.3, 42.38], [-86.22, 42.75], [-86.26, 43.06],
      [-86.35, 43.25], [-86.45, 43.6], [-86.48, 43.95], [-86.35, 44.25], [-86.26, 44.65], [-86.1, 45.0], [-85.6, 45.15], [-85.0, 45.4],
      [-84.8, 45.75], [-84.75, 46.1], [-86.6, 46.1], [-86.8, 45.45], [-87.05, 45.25], [-87.5, 44.85], [-87.55, 44.2], [-87.66, 44.0],
      [-87.69, 43.75], [-87.86, 43.4], [-87.88, 43.04], [-87.77, 42.73], [-87.8, 42.58], [-87.82, 42.36], [-87.67, 42.05], [-87.61, 41.88],
    ],
  },
  {
    name: 'Lake Huron',
    label: [-82.4, 44.6],
    points: [
      [-82.42, 43.0], [-82.0, 43.25], [-81.72, 43.75], [-81.64, 44.2], [-81.37, 44.5], [-81.25, 44.9], [-81.6, 45.25], [-81.2, 45.2],
      [-80.95, 44.95], [-80.94, 44.6], [-80.6, 44.55], [-80.2, 44.5], [-79.9, 44.75], [-80.05, 45.3], [-80.4, 45.6], [-80.7, 46.1],
      [-84.6, 46.1], [-84.5, 45.65], [-83.43, 45.06], [-83.3, 44.6], [-83.3, 44.2], [-83.9, 43.65], [-83.5, 43.75], [-82.6, 43.9], [-82.5, 43.3],
    ],
  },
  {
    name: 'Lake Champlain',
    label: [-73.1, 44.75],
    points: [[-73.42, 43.6], [-73.38, 44.0], [-73.33, 44.4], [-73.3, 44.8], [-73.35, 45.02], [-73.25, 45.0], [-73.22, 44.6], [-73.24, 44.3], [-73.33, 43.9], [-73.38, 43.6]],
  },
  { name: 'Lake Simcoe', points: [[-79.6, 44.2], [-79.25, 44.25], [-79.2, 44.5], [-79.45, 44.55], [-79.45, 44.35]] },
  {
    name: 'Lake St. Clair',
    points: [[-82.9, 42.37], [-82.6, 42.5], [-82.55, 42.62], [-82.8, 42.65], [-82.95, 42.5]],
  },
];

export const SEAS: { name: string; points: Pt[]; holes?: Pt[][]; label?: Pt }[] = [
  {
    name: 'Atlantic Ocean',
    label: [-72.6, 39.2],
    points: [
      // Down the coast of Maine to Cape Ann and Boston harbor.
      [-69.0, 44.3], [-69.5, 43.85], [-70.0, 43.75], [-70.26, 43.62], [-70.55, 43.3], [-70.7, 43.07], [-70.82, 42.87], [-70.6, 42.65],
      [-70.95, 42.45], [-71.04, 42.35], [-70.9, 42.25], [-70.65, 41.95], [-70.53, 41.77],
      // Round Cape Cod.
      [-70.05, 41.78], [-70.08, 42.0], [-70.2, 42.06], [-69.95, 41.9], [-69.93, 41.67], [-70.3, 41.62], [-70.65, 41.55],
      // Buzzards Bay, Narragansett Bay up to Providence, and the Connecticut shore.
      [-70.75, 41.72], [-70.95, 41.6], [-71.15, 41.5], [-71.25, 41.65], [-71.38, 41.8], [-71.45, 41.6], [-71.5, 41.38],
      [-71.85, 41.32], [-72.1, 41.33], [-72.5, 41.27], [-72.92, 41.27], [-73.2, 41.15], [-73.6, 41.0], [-73.78, 40.88],
      // Long Island Sound, then back along the north shore of Long Island and down its south shore.
      [-73.95, 40.78], [-73.8, 40.83], [-73.4, 40.92], [-72.9, 40.96], [-72.3, 41.1], [-71.86, 41.07], [-72.5, 40.85],
      [-73.2, 40.65], [-73.75, 40.58], [-74.0, 40.57], [-74.03, 40.6], [-74.01, 40.66], [-74.02, 40.685], [-74.06, 40.67], [-74.08, 40.63],
      [-74.1, 40.57], [-74.2, 40.5], [-74.05, 40.45], [-73.98, 40.3], [-74.05, 39.9],
      // The Jersey shore to Cape May, up the Jersey side of Delaware Bay to its head at Salem and
      // Delaware City, and down the Delaware side past Bombay Hook to Cape Henlopen.
      [-74.25, 39.5], [-74.6, 39.2], [-74.92, 38.93], [-74.96, 39.06], [-75.04, 39.19], [-75.17, 39.24], [-75.32, 39.3],
      [-75.4, 39.4], [-75.48, 39.5], [-75.53, 39.6], [-75.58, 39.6], [-75.56, 39.5], [-75.46, 39.36], [-75.41, 39.2],
      [-75.39, 39.06], [-75.3, 38.94], [-75.18, 38.84], [-75.09, 38.78],
      // The Delmarva shore to Cape Charles, then up the Eastern Shore of the Chesapeake to its head.
      [-75.05, 38.6], [-75.15, 38.2], [-75.4, 37.85], [-75.65, 37.5], [-75.95, 37.15], [-75.92, 37.5], [-75.95, 38.1], [-76.15, 38.6],
      [-76.2, 39.0], [-76.0, 39.3], [-76.05, 39.5],
      // Down the western shore past Baltimore to Point Lookout, up the Potomac's Maryland bank to the Long Bridge and down the Virginia bank.
      [-76.4, 39.3], [-76.58, 39.26], [-76.45, 39.05], [-76.5, 38.75], [-76.4, 38.35], [-76.32, 38.04], [-76.52, 38.12], [-76.72, 38.2],
      [-76.92, 38.26], [-77.05, 38.34], [-77.27, 38.36], [-77.24, 38.5], [-77.13, 38.62], [-77.0, 38.72], [-77.03, 38.86], [-77.07, 38.86],
      [-77.08, 38.74], [-77.2, 38.66], [-77.34, 38.5], [-77.34, 38.3], [-77.12, 38.24], [-76.98, 38.16], [-76.8, 38.08], [-76.58, 37.98],
      [-76.24, 37.89],
      // Smith Point to Cape Henry, and down the coast past the map's foot.
      [-76.25, 37.6], [-76.4, 37.25], [-76.3, 37.05], [-76.45, 36.95], [-76.3, 36.9], [-76.03, 36.92], [-75.95, 36.7], [-75.85, 36.3],
      // The Outer Banks to Cape Hatteras: the map's room below the Virginia line runs this far south.
      [-75.72, 35.95], [-75.6, 35.65], [-75.52, 35.25], [-75.75, 35.15], [-76.0, 35.05], [-76.5, 34.6],
      [-69.0, 34.6],
    ],
  },
  // The bay's name, on the water of the Atlantic's outline.
  { name: 'Chesapeake Bay', label: [-76.25, 38.45], points: [] },
];

export { RIVERS } from '../../sim/rail/rivers';

/** Country you have to climb: the Alleghenies and the Adirondacks. */
export const MOUNTAINS: { name: string; points: Pt[]; label?: Pt; rotate?: number }[] = [
  {
    name: 'Allegheny Mountains',
    label: [-78.3, 40.95],
    points: [
      [-74.3, 42.4], [-75.5, 42.6], [-77.5, 42.45], [-79.0, 42.1], [-79.9, 41.6], [-80.4, 40.6], [-80.6, 39.8], [-81.2, 39.0],
      [-82.0, 38.2], [-82.4, 37.3], [-81.7, 36.7], [-80.7, 37.2], [-79.6, 38.1], [-79.4, 38.4], [-78.6, 39.2], [-77.6, 39.7], [-76.6, 40.4], [-75.6, 40.8], [-74.8, 41.3], [-74.0, 41.8],
    ],
  },
  { name: 'Adirondacks', label: [-74.4, 44.0], rotate: 0, points: [[-73.6, 43.5], [-73.7, 44.3], [-74.2, 44.8], [-75.0, 44.6], [-75.4, 44.2], [-75.6, 43.7], [-74.8, 43.2], [-73.9, 43.2]] },
  { name: 'Blue Ridge', label: [-79.2, 37.75], points: [[-77.75, 39.3], [-78.3, 38.9], [-78.9, 38.2], [-79.6, 37.5], [-80.3, 36.9], [-80.6, 36.4], [-80.95, 36.4], [-80.3, 37.2], [-79.4, 38.0], [-78.6, 38.7], [-77.95, 39.3]] },
  { name: 'Green Mountains', label: [-72.85, 43.75], points: [[-73.1, 42.75], [-73.0, 43.4], [-72.9, 44.1], [-72.75, 44.9], [-72.45, 44.9], [-72.6, 44.1], [-72.75, 43.4], [-72.85, 42.75]] },
  { name: 'White Mountains', label: [-71.35, 44.25], points: [[-71.9, 43.9], [-71.7, 44.45], [-71.1, 44.6], [-70.9, 44.2], [-71.3, 43.85]] },
  { name: 'Berkshires', points: [[-73.35, 42.05], [-73.3, 42.7], [-73.0, 42.72], [-73.05, 42.05]] },
];

/** The open prairie west of the Wabash, and the pine woods of northern Michigan. */
export const PRAIRIE: Pt[] = [[-91, 44.6], [-89.5, 44.3], [-88.1, 43.6], [-87.95, 43.0], [-87.6, 41.7], [-86.6, 41.4], [-86.2, 40.5], [-86.9, 39.4], [-88, 38.6], [-90, 37.8], [-91, 37.8]];
export const WOODS: Pt[] = [[-86.3, 44.6], [-85.0, 45.4], [-84.5, 45.7], [-83.4, 45.1], [-83.3, 44.4], [-82.9, 43.6], [-84.5, 43.4], [-86.3, 43.6]];

/** Smaller rivers, drawn for the look of the map; they cost nothing to bridge. */
export const MINOR_RIVERS: { name: string; points: Pt[]; wide?: boolean }[] = [
  // The straits between the lakes, which ferries crossed.
  { name: 'St. Clair River', wide: true, points: [[-82.42, 43.01], [-82.415, 42.97], [-82.45, 42.85], [-82.48, 42.72], [-82.52, 42.62]] },
  { name: 'Detroit River', wide: true, points: [[-82.93, 42.36], [-83.0, 42.335], [-83.05, 42.32], [-83.1, 42.28], [-83.14, 42.18], [-83.13, 42.08], [-83.15, 42.03]] },
  { name: 'Allegheny', points: [[-80.0, 40.44], [-79.6, 40.9], [-79.4, 41.4], [-79.1, 41.85], [-78.7, 42.1]] },
  { name: 'Monongahela', points: [[-80.0, 40.44], [-79.9, 40.1], [-79.95, 39.63]] },
  // From the head of the bay past New Castle, Wilmington, Chester and Philadelphia to the falls at
  // Trenton, then up past Easton and the Water Gap to Port Jervis and Hancock.
  {
    name: 'Delaware',
    points: [
      [-75.555, 39.57], [-75.555, 39.66], [-75.51, 39.74], [-75.42, 39.81], [-75.3, 39.85], [-75.2, 39.88], [-75.135, 39.93],
      [-75.12, 39.99], [-75.03, 40.03], [-74.88, 40.09], [-74.79, 40.15], [-74.775, 40.21], [-74.85, 40.3], [-74.95, 40.38],
      [-75.06, 40.53], [-75.19, 40.69], [-75.1, 40.85], [-75.13, 40.97], [-74.95, 41.12], [-74.82, 41.27], [-74.69, 41.37],
      [-74.95, 41.48], [-75.05, 41.62], [-75.08, 41.8], [-75.28, 41.95], [-75.4, 42.05],
    ],
  },
  { name: 'Potomac', points: [[-77.045, 38.84], [-77.055, 38.875], [-77.08, 38.91], [-77.13, 38.95], [-77.25, 39.0], [-77.54, 39.27], [-77.63, 39.31], [-77.73, 39.32], [-77.8, 39.43], [-77.82, 39.6], [-78.18, 39.69], [-78.46, 39.53], [-78.76, 39.65], [-78.98, 39.44], [-79.2, 39.4]] },
  { name: 'Mohawk', points: [[-73.75, 42.75], [-74.2, 42.85], [-74.9, 43.0], [-75.25, 43.1]] },
  { name: 'Genesee', points: [[-77.61, 43.25], [-77.75, 42.8], [-77.9, 42.3], [-78.0, 42.0]] },
  { name: 'Wabash', points: [[-84.8, 40.6], [-85.5, 40.86], [-86.37, 40.74], [-86.9, 40.43], [-87.42, 39.47], [-87.55, 38.68], [-88.0, 37.9]] },
  { name: 'Illinois', points: [[-88.1, 41.4], [-89.0, 41.3], [-89.59, 40.69], [-90.2, 40.2], [-90.6, 39.3], [-90.2, 38.97]] },
  { name: 'Maumee', points: [[-85.14, 41.08], [-84.4, 41.25], [-83.54, 41.65]] },
  { name: 'Scioto', points: [[-83.0, 40.4], [-83.0, 39.96], [-82.95, 39.3], [-83.01, 38.72]] },
  { name: 'Muskingum', points: [[-81.9, 40.3], [-82.0, 39.95], [-81.6, 39.5], [-81.45, 39.4]] },
  { name: 'Miami', points: [[-84.2, 40.3], [-84.19, 39.76], [-84.5, 39.4], [-84.8, 39.1]] },
  { name: 'Connecticut', points: [[-72.35, 41.27], [-72.65, 41.55], [-72.67, 41.76], [-72.6, 42.1], [-72.55, 42.6], [-72.45, 43.0], [-72.3, 43.6], [-72.0, 44.1], [-71.6, 44.6], [-71.5, 45.0]] },
  { name: 'Merrimack', points: [[-70.85, 42.82], [-71.17, 42.7], [-71.32, 42.65], [-71.47, 42.76], [-71.46, 43.0], [-71.54, 43.21], [-71.65, 43.45]] },
  { name: 'Housatonic', points: [[-73.1, 41.17], [-73.3, 41.5], [-73.4, 41.9], [-73.3, 42.3], [-73.25, 42.5]] },
  { name: 'James', points: [[-76.45, 36.98], [-76.9, 37.2], [-77.25, 37.3], [-77.44, 37.53], [-78.0, 37.6], [-78.5, 37.6], [-79.14, 37.41], [-79.5, 37.6]] },
  { name: 'Rappahannock', points: [[-76.3, 37.6], [-76.85, 37.95], [-77.46, 38.3], [-77.8, 38.5]] },
  { name: 'Kanawha', points: [[-82.12, 38.84], [-81.63, 38.35], [-81.2, 38.2], [-80.9, 37.95]] },
  { name: 'Kentucky', points: [[-85.17, 38.68], [-84.87, 38.2], [-84.5, 37.8], [-84.0, 37.6]] },
  { name: 'Ottawa', points: [[-73.9, 45.45], [-74.4, 45.55], [-75.0, 45.6], [-75.7, 45.42], [-76.4, 45.55]] },
  { name: 'Richelieu', points: [[-73.3, 45.05], [-73.25, 45.4], [-73.1, 46.0]] },
  { name: 'Rock', points: [[-89.0, 43.4], [-89.02, 42.68], [-89.3, 42.2], [-89.7, 41.85], [-90.2, 41.6], [-90.45, 41.5], [-90.62, 41.47]] },
  { name: 'Wisconsin', points: [[-89.45, 44.5], [-89.46, 43.54], [-90.0, 43.2], [-91.0, 43.0]] },
];

export { PLACES, VILLAGES };

/** State lines, as drawn on a period map. Borders along the Ohio and Mississippi follow the rivers already drawn. */
export const STATE_LINES: Pt[][] = [
  [[-79.76, 42.0], [-75.36, 42.0], [-75.08, 41.8], [-75.1, 41.6], [-74.69, 41.36], [-73.9, 41.0]],
  [[-80.52, 42.0], [-80.52, 39.72]],
  [[-80.52, 39.72], [-75.79, 39.72], [-75.6, 39.84], [-75.42, 39.8]],
  [[-75.79, 39.72], [-75.7, 38.46]],
  // Across the peninsula: Delaware's southern line to Fenwick Island, and Maryland's from
  // Virginia, from the ocean below Chincoteague to Pocomoke Sound.
  [[-75.7, 38.46], [-75.07, 38.45]],
  [[-75.29, 38.027], [-75.42, 38.02], [-75.63, 37.96], [-75.9, 37.95]],
  // Maryland's western line, down to the Fairfax Stone and across to the head of the Potomac, which is the line from there.
  [[-79.48, 39.72], [-79.48, 39.2], [-79.2, 39.4]],
  [[-77.73, 39.32], [-78.1, 39.1], [-78.6, 38.9], [-79.3, 38.4], [-79.9, 38.0], [-80.3, 37.8]],
  [[-84.82, 41.76], [-84.82, 39.1]],
  [[-84.82, 41.7], [-83.45, 41.73]],
  [[-84.82, 41.76], [-87.52, 41.76]],
  [[-87.53, 41.76], [-87.53, 39.35], [-87.6, 38.7], [-87.95, 37.9]],
  [[-87.8, 42.5], [-90.64, 42.5]],
  [[-73.35, 45.01], [-73.36, 44.5], [-73.4, 43.6], [-73.25, 42.75], [-73.5, 42.05], [-73.49, 41.1], [-73.66, 41.0]],
  // The Canadian line, the Massachusetts lines, Rhode Island, New Hampshire and Maine.
  [[-74.75, 45.0], [-71.5, 45.01], [-71.08, 45.3], [-70.4, 45.75], [-70.2, 46.1]],
  [[-73.26, 42.75], [-72.45, 42.73], [-71.3, 42.7], [-70.82, 42.87]],
  [[-73.5, 42.05], [-71.8, 42.02], [-71.38, 42.02], [-71.33, 41.75], [-71.12, 41.5]],
  [[-71.8, 42.02], [-71.86, 41.32]],
  [[-70.7, 43.08], [-70.97, 43.35], [-71.0, 44.0], [-71.08, 45.3]],
  // Virginia, Kentucky and the line of North Carolina and Tennessee.
  [[-80.3, 37.8], [-81.0, 37.5], [-81.7, 37.2], [-82.3, 37.3], [-82.6, 38.15], [-82.6, 38.4]],
  [[-82.3, 37.3], [-83.0, 36.85], [-83.7, 36.6]],
  [[-75.87, 36.55], [-83.7, 36.6], [-89.5, 36.5]],
  // The Erie triangle's line to the lake, and the Niagara line between Lake Erie and Lake Ontario.
  [[-79.76, 42.0], [-79.76, 42.27]],
  [[-78.91, 42.9], [-79.0, 43.05], [-79.04, 43.27]],
];

/** State names, spaced out across each state. */
export const STATE_NAMES: { name: string; at: Pt }[] = [
  { name: 'New York', at: [-74.9, 42.55] },
  { name: 'Pennsylvania', at: [-77.6, 41.55] },
  { name: 'Ohio', at: [-82.6, 40.35] },
  { name: 'Indiana', at: [-86.25, 39.95] },
  { name: 'Illinois', at: [-89.4, 40.3] },
  { name: 'Michigan', at: [-84.6, 43.1] },
  { name: 'Maryland', at: [-77.0, 39.15] },
  { name: 'West Virginia', at: [-80.9, 38.75] },
  { name: 'New Jersey', at: [-74.45, 40.05] },
  { name: 'Kentucky', at: [-84.4, 37.35] },
  { name: 'Wisconsin', at: [-89.3, 43.9] },
  { name: 'Massachusetts', at: [-72.15, 42.55] },
  { name: 'Connecticut', at: [-72.3, 41.58] },
  { name: 'Rhode Island', at: [-71.62, 41.58] },
  { name: 'Vermont', at: [-72.75, 44.25] },
  { name: 'New Hampshire', at: [-71.55, 43.65] },
  { name: 'Maine', at: [-70.3, 44.55] },
  { name: 'Virginia', at: [-78.2, 37.1] },
  { name: 'Canada West', at: [-80.6, 43.85] },
  { name: 'Canada East', at: [-72.4, 45.6] },
];

/**
 * Pieces of a state cut off from the land around its name, for the watercolor
 * map's tints: each takes its state's colour. Only the states named on the map
 * in hand count.
 */
const AMERICAN_PARTS: { name: string; at: Pt }[] = [
  { name: 'New York', at: [-72.9, 40.85] },
  { name: 'Virginia', at: [-75.85, 37.55] },
  // Maryland's western panhandle, cut off from the rest at the narrows of Hancock.
  { name: 'Maryland', at: [-79.2, 39.6] },
  { name: 'Maryland', at: [-78.6, 39.66] },
];
export const STATE_PARTS: { name: string; at: Pt }[] = [...AMERICAN_PARTS, ...GERMAN_STATE_PARTS];

/**
 * States with land on the map but no room for their name on it: the strip of
 * Missouri and Iowa west of the Mississippi, and little Delaware. They are
 * tinted and drawn on the legislatures map, but the main map leaves them unnamed.
 */
export const QUIET_STATES: { name: string; at: Pt }[] = [
  { name: 'Missouri', at: [-90.62, 37.75] },
  { name: 'Iowa', at: [-90.8, 42.0] },
  { name: 'Delaware', at: [-75.5, 38.95] },
];

/**
 * The rivers that are state lines, and where along them (a box of west, south,
 * east, north): the watercolor map tints each state up to them. Every other
 * river, and these beyond their boxes, runs through a state and parts nothing.
 */
export const BORDER_RIVERS: { name: string; box?: [number, number, number, number] }[] = [
  // Baden from France and the Palatinate, Nassau from the Rhineland and Mainz, and Hanover from Holstein and Mecklenburg.
  { name: 'Rhine', box: [7.5, 47.5, 8.5, 49.6] },
  { name: 'Lower Elbe' },
  // Below the Pennsylvania line, and below the St. Croix.
  { name: 'Ohio River', box: [-91, 36, -80.52, 41] },
  // Below 31 degrees Louisiana holds both banks.
  { name: 'Mississippi River', box: [-95, 31, -88, 44.76] },
  { name: 'Potomac' },
  // Pennsylvania and Delaware from New Jersey, from the head of the bay to Port Jervis.
  { name: 'Delaware', box: [-75.7, 39.55, -74.6, 41.38] },
  { name: 'Detroit River' },
  { name: 'St. Clair River' },
  // Vermont from New Hampshire, New York from New Jersey and from Canada West.
  { name: 'Connecticut', box: [-73, 42.72, -71, 45.1] },
  { name: 'Hudson River', box: [-74.5, 40.4, -73.5, 41.0] },
  { name: 'St. Lawrence River', box: [-77, 43.9, -74.74, 45.1] },
  // Kansas City to the Dakota line, Oregon from Washington and Idaho, Arizona from Nevada and
  // California, and Texas from the Indian Territory and Arkansas.
  { name: 'Missouri River', box: [-98.6, 39, -94.55, 43.1] },
  { name: 'Columbia River', box: [-124.5, 45.4, -118.97, 46.22] },
  { name: 'Snake River', box: [-117.4, 44.2, -116.4, 46.45] },
  { name: 'Colorado River', box: [-115.5, 31.5, -114.0, 36.2] },
  { name: 'Red River of the South', box: [-100.1, 33, -94.04, 35] },
  // The South: Georgia from South Carolina, from Alabama below West Point, and Texas from the Indian Territory and Louisiana.
  { name: 'Savannah River' },
  { name: 'Chattahoochee River', box: [-85.3, 30.95, -84.8, 32.9] },
  { name: 'Red River', box: [-100.1, 33.5, -94.04, 35] },
  { name: 'Sabine River', box: [-94.1, 29.6, -93.5, 32.0] },
  // Kentucky from West Virginia, up the Big Sandy and the Tug Fork.
  { name: 'Big Sandy' },
];

/** Where each city's name sits relative to its dot. */
export const LABELS: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  'new-york': { dx: -10, dy: 18, anchor: 'end' },
  albany: { dx: -9, dy: -4, anchor: 'end' },
  syracuse: { dx: 0, dy: -9, anchor: 'middle' },
  rochester: { dx: 0, dy: -9, anchor: 'middle' },
  buffalo: { dx: -8, dy: -8, anchor: 'end' },
  binghamton: { dx: 8, dy: 4, anchor: 'start' },
  elmira: { dx: 0, dy: 16, anchor: 'middle' },
  hornellsville: { dx: 0, dy: -8, anchor: 'middle' },
  dunkirk: { dx: 7, dy: -2, anchor: 'start' },
  erie: { dx: 0, dy: 16, anchor: 'middle' },
  cleveland: { dx: 0, dy: 17, anchor: 'middle' },
  toledo: { dx: -8, dy: 14, anchor: 'end' },
  detroit: { dx: 0, dy: -10, anchor: 'middle' },
  chicago: { dx: -10, dy: 4, anchor: 'end' },
  'fort-wayne': { dx: 0, dy: -9, anchor: 'middle' },
  philadelphia: { dx: 4, dy: 22, anchor: 'middle' },
  harrisburg: { dx: 0, dy: -9, anchor: 'middle' },
  pittsburgh: { dx: 9, dy: 4, anchor: 'start' },
  baltimore: { dx: -11, dy: 5, anchor: 'end' },
  alexandria: { dx: -9, dy: 15, anchor: 'end' },
  wheeling: { dx: 8, dy: 5, anchor: 'start' },
  cumberland: { dx: 0, dy: 16, anchor: 'middle' },
  columbus: { dx: 0, dy: 16, anchor: 'middle' },
  cincinnati: { dx: 0, dy: 19, anchor: 'middle' },
  indianapolis: { dx: 0, dy: 17, anchor: 'middle' },
  'st-louis': { dx: 4, dy: 22, anchor: 'middle' },
  schenectady: { dx: 0, dy: -8, anchor: 'middle' },
  utica: { dx: 0, dy: -8, anchor: 'middle' },
  meadville: { dx: -7, dy: 3, anchor: 'end' },
  steubenville: { dx: -7, dy: 10, anchor: 'end' },
  lancaster: { dx: 0, dy: -8, anchor: 'middle' },
  'wilkes-barre': { dx: 0, dy: 14, anchor: 'middle' },
  williamsport: { dx: -7, dy: 3, anchor: 'end' },
  'richmond-in': { dx: -7, dy: 3, anchor: 'end' },
  dayton: { dx: 0, dy: 15, anchor: 'middle' },
  'ann-arbor': { dx: 0, dy: 14, anchor: 'middle' },
  jackson: { dx: 0, dy: -8, anchor: 'middle' },
  altoona: { dx: 0, dy: -8, anchor: 'middle' },
  johnstown: { dx: -7, dy: 10, anchor: 'end' },
  portland: { dx: -9, dy: 4, anchor: 'end' },
  'new-haven': { dx: -4, dy: -9, anchor: 'middle' },
  'new-london': { dx: 6, dy: 12, anchor: 'start' },
  bridgeport: { dx: -7, dy: 10, anchor: 'end' },
  toronto: { dx: 0, dy: -9, anchor: 'middle' },
  hamilton: { dx: -7, dy: 10, anchor: 'end' },
  boston: { dx: 10, dy: 4, anchor: 'start' },
  lowell: { dx: 8, dy: -3, anchor: 'start' },
  worcester: { dx: 0, dy: -8, anchor: 'middle' },
  'springfield-ma': { dx: 0, dy: 14, anchor: 'middle' },
  grafton: { dx: 7, dy: 10, anchor: 'start' },
  louisville: { dx: -9, dy: 4, anchor: 'end' },
  milwaukee: { dx: 9, dy: 4, anchor: 'start' },
  sarnia: { dx: -7, dy: -4, anchor: 'end' },
  montreal: { dx: 9, dy: 4, anchor: 'start' },
};

/** Where the river names sit, as [longitude, latitude, rotation]. */
export const RIVER_LABELS: Record<string, [number, number, number]> = {
  'Ohio River': [-83.75, 38.53, 0],
  'Mississippi River': [-90.95, 39.3, -70],
  'Hudson River': [-74.15, 41.35, -80],
  'Susquehanna River': [-76.72, 41.0, -70],
  'St. Lawrence River': [-75.2, 44.95, -32],
};

/** Names written across the prairie and the woods. */
export const TERRAIN_LABELS: { name: string; at: Pt; anchor: 'start' | 'middle' }[] = [
  { name: 'Prairie', at: [-89.6, 42.6], anchor: 'start' },
  { name: 'Pine Woods', at: [-85.2, 44.0], anchor: 'middle' },
];

// Each scenario draws its own country. The American tables above are kept as
// they are, and the British ones are put in their place for a game of the
// Railway Mania, and the western ones for the race to the Pacific.
const AMERICA = {
  bounds: { ...BOUNDS }, lakes: [...LAKES], seas: [...SEAS], mountains: [...MOUNTAINS], prairie: [...PRAIRIE], woods: [...WOODS],
  minor: [...MINOR_RIVERS], lines: [...STATE_LINES], names: [...STATE_NAMES], labels: { ...LABELS }, riverLabels: { ...RIVER_LABELS }, terrain: [...TERRAIN_LABELS],
  quiet: [...QUIET_STATES] as { name: string; at: Pt }[],
};
const BRITAIN: typeof AMERICA = {
  bounds: BRITISH_BOUNDS, lakes: BRITISH_LAKES, seas: BRITISH_SEAS, mountains: BRITISH_MOUNTAINS, prairie: BRITISH_PRAIRIE, woods: BRITISH_WOODS,
  minor: BRITISH_MINOR_RIVERS, lines: BRITISH_STATE_LINES, names: BRITISH_STATE_NAMES, labels: BRITISH_LABELS, riverLabels: BRITISH_RIVER_LABELS, terrain: BRITISH_TERRAIN_LABELS, quiet: [],
};
const INTEREST_MAP: typeof AMERICA = {
  ...BRITAIN, bounds: INTEREST_BOUNDS, lakes: INTEREST_LAKES, seas: INTEREST_SEAS, mountains: INTEREST_MOUNTAINS, minor: INTEREST_MINOR_RIVERS, lines: INTEREST_STATE_LINES, names: INTEREST_STATE_NAMES, labels: INTEREST_LABELS, riverLabels: INTEREST_RIVER_LABELS,
};
// Railroad Fever is drawn on the American map, close in on Indiana and its neighbours. At this
// scale the smaller rivers are drawn along their real courses, the lake shores are closer,
// and the hill country of the south and the lake hills of the northeast are shown.
const INDIANA_MINOR: typeof MINOR_RIVERS = [
  ...MINOR_RIVERS.filter((r) => !['Wabash', 'Miami', 'Maumee'].includes(r.name)),
  { name: 'Great Miami', points: [[-84.16, 40.28], [-84.24, 40.15], [-84.2, 40.04], [-84.19, 39.76], [-84.29, 39.64], [-84.3, 39.56], [-84.4, 39.51], [-84.56, 39.4], [-84.66, 39.3], [-84.72, 39.2], [-84.8, 39.13], [-84.82, 39.1]] },
  { name: 'Little Miami', points: [[-83.75, 39.95], [-83.95, 39.7], [-84.05, 39.5], [-84.25, 39.3], [-84.35, 39.15], [-84.43, 39.07]] },
  { name: 'Whitewater', points: [[-85.16, 39.91], [-85.17, 39.81], [-85.14, 39.64], [-85.05, 39.5], [-85.01, 39.42], [-84.92, 39.33], [-84.82, 39.26], [-84.8, 39.15]] },
  { name: 'Maumee', points: [[-85.13, 41.08], [-84.85, 41.17], [-84.6, 41.25], [-84.36, 41.29], [-84.13, 41.39], [-83.9, 41.47], [-83.65, 41.6], [-83.54, 41.65], [-83.47, 41.7]] },
  { name: 'St. Joseph', points: [[-84.55, 41.85], [-84.9, 41.9], [-85.3, 41.85], [-85.63, 41.94], [-85.8, 41.8], [-85.97, 41.69], [-86.11, 41.66], [-86.25, 41.68], [-86.27, 41.83], [-86.36, 41.98], [-86.48, 42.11]] },
  { name: 'Kankakee', points: [[-86.3, 41.63], [-86.55, 41.5], [-86.8, 41.38], [-87.1, 41.25], [-87.4, 41.18], [-87.53, 41.17], [-87.8, 41.15], [-88.1, 41.4]] },
  { name: 'Tippecanoe', points: [[-85.7, 41.3], [-85.95, 41.2], [-86.2, 41.12], [-86.45, 41.03], [-86.62, 40.9], [-86.77, 40.75], [-86.82, 40.6], [-86.84, 40.5]] },
  { name: 'Eel', points: [[-85.3, 41.2], [-85.5, 41.1], [-85.85, 40.95], [-86.2, 40.82], [-86.37, 40.755]] },
  { name: 'Mississinewa', points: [[-84.85, 40.25], [-85.2, 40.35], [-85.5, 40.45], [-85.66, 40.56], [-85.9, 40.72], [-86.04, 40.745]] },
  { name: 'Vermilion', points: [[-87.95, 40.22], [-87.63, 40.12], [-87.42, 39.93]] },
  { name: 'Driftwood', points: [[-85.95, 39.62], [-85.97, 39.4], [-85.92, 39.2]] },
  { name: 'Green', points: [[-86.5, 37.25], [-87.0, 37.45], [-87.3, 37.7], [-87.5, 37.93]] },
];
const INDIANA_LAKES = LAKES.map((l) => {
  // Lake Michigan's south shore by the dunes, and Lake Erie's western end at Maumee Bay and Monroe.
  if (l.name === 'Lake Michigan') {
    const i = l.points.findIndex(([x, y]) => x === -86.3 && y === 42.38);
    return { ...l, points: [[-87.53, 41.69], [-87.42, 41.66], [-87.3, 41.61], [-87.1, 41.65], [-86.9, 41.722], [-86.75, 41.79], [-86.6, 41.9], [-86.48, 42.11], ...l.points.slice(i)] as Pt[] };
  }
  if (l.name === 'Lake Erie') return { ...l, points: [[-83.47, 41.7], ...l.points.slice(1), [-83.25, 42.0], [-83.37, 41.91], [-83.38, 41.84], [-83.43, 41.75]] as Pt[] };
  return l;
});
const INDIANA_MOUNTAINS: typeof MOUNTAINS = [
  ...MOUNTAINS,
  // The knobs and hollows of the south: the Norman Upland and the hills of Brown, Monroe, Lawrence, Orange and Crawford counties, from below Martinsville to the Ohio, between the East Fork country and the West Fork.
  {
    name: 'The Knobs', label: [-86.45, 38.72], rotate: 0,
    points: [[-86.42, 39.38], [-86.1, 39.33], [-85.98, 39.12], [-85.97, 38.85], [-85.88, 38.5], [-85.95, 38.3], [-86.05, 38.15], [-86.2, 38.12], [-86.3, 38.25], [-86.42, 38.2], [-86.55, 38.06], [-86.8, 38.04], [-87.0, 38.15], [-87.02, 38.5], [-86.95, 38.85], [-86.85, 39.12], [-86.7, 39.3]],
  },
  // The moraine and lake hills of DeKalb and Steuben counties.
  { name: 'Lake hills', points: [[-85.25, 41.24], [-85.0, 41.26], [-84.88, 41.45], [-84.92, 41.7], [-85.2, 41.72], [-85.35, 41.5], [-85.32, 41.32]] },
];
const INDIANA_RIVER_LABELS: typeof RIVER_LABELS = {
  'Ohio River': [-86.55, 37.85, -15],
  'Wabash River': [-87.32, 39.85, -85],
  'White River': [-86.62, 39.27, 25],
};
const INDIANA_MAP: typeof AMERICA = {
  ...AMERICA, bounds: { west: -88.8, east: -82.6, south: 37.75, north: 42.5 },
  // Indiana's neighbours, named inside the close map's edges for the legislatures map.
  names: AMERICA.names.filter((n) => !['Illinois', 'Ohio', 'Michigan', 'Kentucky'].includes(n.name)),
  quiet: [...AMERICA.quiet, { name: 'Illinois', at: [-88.35, 40.2] }, { name: 'Ohio', at: [-84.35, 40.0] }, { name: 'Michigan', at: [-85.4, 42.15] }, { name: 'Kentucky', at: [-84.75, 38.35] }],
  // Names moved off their neighbours where the towns stand close.
  labels: {
    ...LABELS,
    louisville: { dx: 9, dy: 12, anchor: 'start' }, 'south-bend': { dx: -7, dy: 4, anchor: 'end' }, 'new-albany': { dx: -7, dy: -5, anchor: 'end' }, jeffersonville: { dx: 7, dy: -5, anchor: 'start' },
    logansport: { dx: -7, dy: -6, anchor: 'end' }, peru: { dx: 6, dy: 11, anchor: 'start' }, delphi: { dx: 0, dy: -8, anchor: 'middle' },
    brookston: { dx: -7, dy: 4, anchor: 'end' }, culver: { dx: -7, dy: 4, anchor: 'end' }, lawrenceburg: { dx: -7, dy: -4, anchor: 'end' },
    'fort-wayne': { dx: 0, dy: 12, anchor: 'middle' }, 'columbia-city': { dx: -7, dy: -5, anchor: 'end' },
  },
  minor: INDIANA_MINOR, lakes: INDIANA_LAKES, mountains: INDIANA_MOUNTAINS, riverLabels: INDIANA_RIVER_LABELS,
};
// The Gateway to Chicago is drawn on Railroad Fever's close map, carried west over Iowa and east to the Alleghenies.
// The trunk lines' far ends stand at its east edge; New York, Pennsylvania's east and Maryland are off it.
const GATEWAY_MAP: typeof AMERICA = {
  ...INDIANA_MAP,
  bounds: { west: -94.0, east: -78.5, south: 36.95, north: 43.65 },
  lines: [
    ...AMERICA.lines,
    // Iowa: the Minnesota line, and the Missouri line from the Des Moines west.
    [[-91.22, 43.5], [-96.45, 43.5]],
    [[-91.42, 40.38], [-91.7, 40.6], [-95.77, 40.58]],
  ],
  names: [
    ...AMERICA.names.filter((n) => ['Ohio', 'Indiana', 'Illinois', 'Michigan', 'Kentucky'].includes(n.name)),
    { name: 'Wisconsin', at: [-89.6, 43.3] }, { name: 'Iowa', at: [-92.7, 42.15] }, { name: 'Missouri', at: [-92.6, 39.4] },
    { name: 'Pennsylvania', at: [-79.35, 41.2] }, { name: 'Virginia', at: [-80.75, 38.75] },
  ],
  quiet: [{ name: 'New York', at: [-78.7, 42.6] }, { name: 'Maryland', at: [-78.6, 39.66] }],
  prairie: [[-94.5, 44.6], [-89.5, 44.3], [-88.1, 43.6], [-87.95, 43.0], [-87.6, 41.7], [-86.6, 41.4], [-86.2, 40.5], [-86.9, 39.4], [-88, 38.6], [-90, 37.8], [-91, 38.6], [-92.5, 39.4], [-94.5, 39.8]],
  minor: [
    // At this scale the Maumee is drawn a little east of its mouth, so Toledo shows on its west bank.
    ...INDIANA_MINOR.map((r) => (r.name === 'Maumee' ? { ...r, points: [...r.points.filter(([x]) => x < -83.7), [-83.6, 41.56], [-83.47, 41.6], [-83.43, 41.69]] as Pt[] } : r)),
    { name: 'Des Moines', points: [[-91.43, 40.33], [-92.0, 40.7], [-92.42, 41.0], [-92.9, 41.2], [-93.6, 41.57], [-94.1, 41.95], [-94.2, 42.5]] },
    { name: 'Cedar', points: [[-91.1, 41.17], [-91.4, 41.5], [-91.66, 41.97], [-92.44, 42.52], [-93.2, 43.5]] },
  ],
  riverLabels: { ...INDIANA_RIVER_LABELS, 'Mississippi River': [-91.3, 40.05, -80] },
  terrain: [{ name: 'Prairie', at: [-92.4, 41.25], anchor: 'middle' }],
  labels: {
    ...INDIANA_MAP.labels,
    davenport: { dx: -7, dy: -5, anchor: 'end' }, 'rock-island': { dx: 7, dy: 10, anchor: 'start' }, wheeling: { dx: 8, dy: -3, anchor: 'start' }, bellaire: { dx: -7, dy: 10, anchor: 'end' },
    'east-st-louis': { dx: 7, dy: 4, anchor: 'start' }, 'st-louis': { dx: -8, dy: 4, anchor: 'end' }, 'east-erie': { dx: 12, dy: 4, anchor: 'start' }, 'east-central': { dx: 12, dy: 4, anchor: 'start' },
    'east-pennsylvania': { dx: 12, dy: 4, anchor: 'start' }, 'east-baltimore': { dx: 12, dy: 4, anchor: 'start' }, buffalo: { dx: -8, dy: -8, anchor: 'end' },
  },
};
const SOUTH: typeof AMERICA = {
  bounds: SOUTH_BOUNDS, lakes: SOUTH_LAKES, seas: SOUTH_SEAS, mountains: SOUTH_MOUNTAINS, prairie: SOUTH_PRAIRIE, woods: SOUTH_WOODS,
  minor: SOUTH_MINOR_RIVERS, lines: SOUTH_STATE_LINES, names: SOUTH_STATE_NAMES, labels: SOUTH_LABELS, riverLabels: SOUTH_RIVER_LABELS, terrain: SOUTH_TERRAIN_LABELS, quiet: SOUTH_QUIET_STATES,
};
const GERMAN_MAP: typeof AMERICA = {
  bounds: GERMAN_BOUNDS, lakes: GERMAN_LAKES, seas: GERMAN_SEAS, mountains: GERMAN_MOUNTAINS, prairie: GERMAN_PRAIRIE, woods: GERMAN_WOODS,
  minor: GERMAN_MINOR_RIVERS, lines: GERMAN_STATE_LINES, names: GERMAN_STATE_NAMES, labels: GERMAN_LABELS, riverLabels: GERMAN_RIVER_LABELS, terrain: GERMAN_TERRAIN_LABELS, quiet: GERMAN_QUIET_STATES,
};
const WEST: typeof AMERICA = {
  bounds: WEST_BOUNDS, lakes: WEST_LAKES, seas: WEST_SEAS, mountains: WEST_MOUNTAINS, prairie: WEST_PRAIRIE, woods: WEST_WOODS,
  minor: WEST_MINOR_RIVERS, lines: WEST_STATE_LINES, names: WEST_STATE_NAMES, labels: WEST_LABELS, riverLabels: WEST_RIVER_LABELS, terrain: WEST_TERRAIN_LABELS, quiet: [],
};
/** Room past the outermost towns, as a share of the map's span, so a town at the edge shows whole with its name. */
/** How much larger than the usual map the map in hand is drawn (WorldGeography.scale). */
export const MAP_SCALE = { value: 1 };

const EDGE_ROOM = { x: 0.045, y: 0.035 };

/**
 * The map's edges pushed out where a town stands at or near one, so the map
 * can be scrolled a little beyond the last town. Towns far off the map (the
 * country-wide village list on a corner map) are left off it as before.
 */
export function roomy(bounds: typeof BOUNDS, id: string): typeof BOUNDS {
  const dx = (bounds.east - bounds.west) * EDGE_ROOM.x;
  const dy = (bounds.north - bounds.south) * EDGE_ROOM.y;
  const cities = RAIL_SCENARIOS.find((s) => s.id === id)?.cities ?? [];
  const pts: Pt[] = [...cities.map((c): Pt => [c.lon, c.lat]), ...PLACES.map((p) => p.at), ...VILLAGES.map((v) => v.at)]
    .filter(([lon, lat]) => lon > bounds.west - dx && lon < bounds.east + dx && lat > bounds.south - dy && lat < bounds.north + dy);
  const b = { ...bounds };
  for (const [lon, lat] of pts) {
    b.west = Math.min(b.west, lon - dx);
    b.east = Math.max(b.east, lon + dx);
    b.south = Math.min(b.south, lat - dy);
    b.north = Math.max(b.north, lat + dy);
  }
  return b;
}

onEra((id) => {
  const world = WORLD_GEOGRAPHY[id];
  const g = world ?? (isInterest(id) ? INTEREST_MAP : isBritain(id) ? BRITAIN : isGermany(id) ? GERMAN_MAP : isPacific(id) ? WEST : isSouth(id) ? SOUTH : isIndiana(id) ? INDIANA_MAP : isGateway(id) ? GATEWAY_MAP : AMERICA);
  // A scenario on part of the American map draws only its own corner of it.
  refill(BOUNDS, roomy(RAIL_SCENARIOS.find((s) => s.id === id)?.bounds ?? g.bounds, id));
  MAP_SCALE.value = world?.scale ?? 1;
  refill(LAKES, g.lakes);
  refill(SEAS, g.seas);
  refill(MOUNTAINS, g.mountains);
  refill(PRAIRIE, g.prairie);
  refill(WOODS, g.woods);
  refill(MINOR_RIVERS, g.minor);
  // Germany's borders move twice (germanBorders.ts).
  const b = isGermany(id) ? germanBorders(stageOf()) : { lines: g.lines, names: g.names, quiet: g.quiet, parts: world?.parts ?? (isInterest(id) ? INTEREST_STATE_PARTS : AMERICAN_PARTS) };
  refill(STATE_LINES, b.lines);
  refill(STATE_NAMES, b.names);
  refill(QUIET_STATES, b.quiet);
  refill(STATE_PARTS, b.parts);
  refill(LABELS, g.labels);
  refill(RIVER_LABELS, g.riverLabels);
  refill(TERRAIN_LABELS, g.terrain);
});
// The opening map is drawn before any scenario is entered: give it the same room.
if (eraOf() === 'trunk-lines-1865') refill(BOUNDS, roomy(AMERICA.bounds, 'trunk-lines-1865'));
