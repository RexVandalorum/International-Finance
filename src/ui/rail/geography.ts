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

export const RIVERS: { name: string; points: Pt[] }[] = [
  {
    name: 'Ohio River',
    points: [
      [-80.0, 40.44], [-80.4, 40.62], [-80.62, 40.4], [-80.72, 40.06], [-80.9, 39.7], [-81.45, 39.4], [-81.8, 39.1],
      [-82.1, 38.85], [-82.6, 38.6], [-83.2, 38.65], [-83.7, 38.65], [-84.2, 38.85], [-84.51, 39.1], [-84.85, 38.95],
      [-85.3, 38.7], [-85.75, 38.25], [-86.3, 38.0], [-86.9, 37.95], [-87.6, 37.9], [-88.0, 37.75],
    ],
  },
  {
    name: 'Mississippi River',
    points: [[-91.0, 40.6], [-91.1, 40.0], [-90.7, 39.5], [-90.45, 39.0], [-90.15, 38.85], [-90.2, 38.63], [-90.3, 38.3], [-90.0, 37.75]],
  },
  { name: 'Hudson River', points: [[-74.01, 40.69], [-73.95, 41.1], [-73.95, 41.5], [-73.9, 42.0], [-73.78, 42.4], [-73.75, 42.65], [-73.7, 43.1]] },
  { name: 'Susquehanna River', points: [[-76.1, 39.55], [-76.5, 39.9], [-76.88, 40.27], [-76.9, 40.85], [-76.6, 41.2], [-76.4, 41.7], [-75.91, 42.08], [-75.4, 42.4]] },
  { name: 'Erie Canal', points: [[-73.75, 42.65], [-74.6, 42.9], [-75.2, 43.1], [-76.15, 43.05], [-77.0, 43.08], [-77.61, 43.16], [-78.3, 43.15], [-78.88, 42.89]] },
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
  philadelphia: { dx: -11, dy: 4, anchor: 'end' },
  harrisburg: { dx: 0, dy: -9, anchor: 'middle' },
  pittsburgh: { dx: 9, dy: 4, anchor: 'start' },
  baltimore: { dx: -11, dy: 5, anchor: 'end' },
  wheeling: { dx: 8, dy: 5, anchor: 'start' },
  cumberland: { dx: 0, dy: 16, anchor: 'middle' },
  columbus: { dx: 0, dy: 16, anchor: 'middle' },
  cincinnati: { dx: 0, dy: 19, anchor: 'middle' },
  indianapolis: { dx: 0, dy: 17, anchor: 'middle' },
  'st-louis': { dx: 4, dy: 22, anchor: 'middle' },
};
