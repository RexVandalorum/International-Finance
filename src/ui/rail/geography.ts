// Rough outlines of the water on the trunk line map, in [longitude, latitude].
// Drawn by hand at the scale of a period railroad map, not a survey.

type Pt = [number, number];

export const BOUNDS = { west: -91, east: -72.8, south: 37.8, north: 44.4 };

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
    label: [-77.9, 43.6],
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
      [-87.55, 41.68], [-87.2, 41.62], [-86.85, 41.72], [-86.5, 41.95], [-86.3, 42.35], [-86.2, 42.85], [-86.25, 43.3],
      [-86.45, 43.8], [-86.4, 44.6], [-87.6, 44.6], [-87.75, 43.9], [-87.9, 43.2], [-87.85, 42.6], [-87.75, 42.15],
    ],
  },
  {
    name: 'Lake Huron',
    label: [-82.3, 44.15],
    points: [[-82.42, 43.0], [-82.0, 43.25], [-81.7, 43.6], [-81.6, 44.6], [-83.4, 44.6], [-83.3, 44.2], [-83.9, 43.65], [-83.5, 43.75], [-82.6, 43.9], [-82.5, 43.3]],
  },
  {
    name: 'Lake St. Clair',
    points: [[-82.9, 42.37], [-82.6, 42.5], [-82.55, 42.62], [-82.8, 42.65], [-82.95, 42.5]],
  },
];

export const SEAS: { name: string; points: Pt[]; label?: Pt }[] = [
  {
    name: 'Atlantic Ocean',
    label: [-73.9, 38.5],
    points: [
      [-72.5, 41.25], [-73.0, 41.15], [-73.6, 41.0], [-73.95, 40.75], [-74.05, 40.55], [-73.98, 40.3], [-74.05, 39.9],
      [-74.25, 39.5], [-74.6, 39.2], [-74.92, 38.93], [-75.05, 38.6], [-75.15, 38.2], [-75.25, 37.75], [-72.5, 37.75],
    ],
  },
  {
    name: 'Delaware Bay',
    points: [[-74.92, 38.93], [-75.05, 39.2], [-75.4, 39.4], [-75.55, 39.62], [-75.45, 39.35], [-75.3, 39.0], [-75.1, 38.78]],
  },
  {
    name: 'Chesapeake Bay',
    label: [-76.25, 38.45],
    points: [
      [-76.05, 39.5], [-76.4, 39.3], [-76.58, 39.26], [-76.45, 39.05], [-76.5, 38.75], [-76.4, 38.35], [-76.3, 37.95],
      [-76.3, 37.75], [-75.95, 37.75], [-75.95, 38.1], [-76.15, 38.6], [-76.2, 39.0], [-76.0, 39.3],
    ],
  },
];

export { RIVERS } from '../../sim/rail/rivers';

/** Country you have to climb: the Alleghenies and the Adirondacks. */
export const MOUNTAINS: { name: string; points: Pt[]; label?: Pt }[] = [
  {
    name: 'Allegheny Mountains',
    label: [-78.3, 40.95],
    points: [
      [-74.3, 42.4], [-75.5, 42.6], [-77.5, 42.45], [-79.0, 42.1], [-79.9, 41.6], [-80.4, 40.6], [-80.6, 39.8], [-81.2, 39.0],
      [-82.0, 38.2], [-80.8, 37.8], [-79.4, 38.4], [-78.6, 39.2], [-77.6, 39.7], [-76.6, 40.4], [-75.6, 40.8], [-74.8, 41.3], [-74.0, 41.8],
    ],
  },
  { name: 'Adirondacks', label: [-74.6, 43.85], points: [[-73.6, 43.5], [-74.2, 44.4], [-75.4, 44.4], [-75.6, 43.7], [-74.8, 43.2], [-73.9, 43.2]] },
];

/** The open prairie west of the Wabash, and the pine woods of northern Michigan. */
export const PRAIRIE: Pt[] = [[-91, 44.4], [-87.9, 44.4], [-87.6, 41.7], [-86.6, 41.4], [-86.2, 40.5], [-86.9, 39.4], [-88, 38.6], [-90, 37.8], [-91, 37.8]];
export const WOODS: Pt[] = [[-86.3, 44.4], [-82.6, 44.4], [-82.9, 43.6], [-84.5, 43.4], [-86.3, 43.6]];

/** Smaller rivers, drawn for the look of the map; they cost nothing to bridge. */
export const MINOR_RIVERS: { name: string; points: Pt[] }[] = [
  { name: 'Allegheny', points: [[-80.0, 40.44], [-79.6, 40.9], [-79.4, 41.4], [-79.1, 41.85], [-78.7, 42.1]] },
  { name: 'Monongahela', points: [[-80.0, 40.44], [-79.9, 40.1], [-79.95, 39.63]] },
  { name: 'Delaware', points: [[-75.55, 39.4], [-75.17, 39.95], [-74.75, 40.22], [-75.05, 40.6], [-75.1, 41.0], [-74.8, 41.35], [-75.1, 41.9], [-75.3, 42.2]] },
  { name: 'Potomac', points: [[-77.0, 38.4], [-77.05, 38.9], [-77.5, 39.2], [-77.8, 39.5], [-78.4, 39.6], [-78.76, 39.65], [-79.2, 39.4]] },
  { name: 'Mohawk', points: [[-73.75, 42.75], [-74.2, 42.85], [-74.9, 43.0], [-75.25, 43.1]] },
  { name: 'Genesee', points: [[-77.61, 43.25], [-77.75, 42.8], [-77.9, 42.3], [-78.0, 42.0]] },
  { name: 'Wabash', points: [[-84.8, 40.6], [-85.5, 40.8], [-86.88, 40.42], [-87.4, 39.47], [-87.55, 38.7], [-88.0, 37.9]] },
  { name: 'Illinois', points: [[-88.1, 41.4], [-89.0, 41.3], [-89.59, 40.69], [-90.2, 40.2], [-90.6, 39.3], [-90.2, 38.97]] },
  { name: 'Maumee', points: [[-85.14, 41.08], [-84.4, 41.25], [-83.54, 41.65]] },
  { name: 'Scioto', points: [[-83.0, 40.4], [-83.0, 39.96], [-82.95, 39.3], [-83.0, 38.75]] },
  { name: 'Muskingum', points: [[-81.9, 40.3], [-82.0, 39.95], [-81.6, 39.5], [-81.45, 39.4]] },
  { name: 'Miami', points: [[-84.2, 40.3], [-84.19, 39.76], [-84.5, 39.4], [-84.8, 39.1]] },
];

export { PLACES, VILLAGES } from '../../sim/rail/towns';

/** State lines, as drawn on a period map. Borders along the Ohio and Mississippi follow the rivers already drawn. */
export const STATE_LINES: Pt[][] = [
  [[-79.76, 42.0], [-75.36, 42.0], [-75.08, 41.8], [-75.1, 41.6], [-74.69, 41.36], [-73.9, 41.0]],
  [[-80.52, 42.0], [-80.52, 39.72]],
  [[-80.52, 39.72], [-75.79, 39.72], [-75.6, 39.84], [-75.42, 39.8]],
  [[-75.79, 39.72], [-75.79, 38.46]],
  [[-79.48, 39.72], [-79.48, 39.2], [-78.77, 39.65], [-78.34, 39.58], [-77.72, 39.32]],
  [[-77.72, 39.32], [-78.1, 39.1], [-78.6, 38.9], [-79.3, 38.4], [-79.9, 38.0], [-80.3, 37.8]],
  [[-74.69, 41.36], [-75.1, 40.95], [-74.95, 40.4], [-74.76, 40.22], [-75.14, 39.88], [-75.55, 39.6], [-75.55, 39.3]],
  [[-84.82, 41.7], [-84.82, 39.1]],
  [[-84.82, 41.7], [-83.45, 41.73]],
  [[-84.82, 41.76], [-87.52, 41.76]],
  [[-87.53, 41.76], [-87.53, 39.35], [-87.6, 38.7], [-87.95, 37.9]],
  [[-87.8, 42.5], [-90.64, 42.5]],
  [[-73.4, 44.4], [-73.4, 43.6], [-73.25, 42.75], [-73.5, 42.05], [-73.49, 41.1], [-73.66, 41.0]],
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
  { name: 'Kentucky', at: [-85.2, 38.0] },
  { name: 'Wisconsin', at: [-89.3, 43.3] },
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
};
