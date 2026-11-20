// The rivers new track has to bridge. Boats on them also compete for the
// traffic of the river towns (see City.water). Points are [longitude, latitude].

import { isMania, isPacific, onEra, refill } from './era';
import { BRITISH_RIVERS } from './riversBritain';
import { WESTERN_RIVERS } from './riversWest';

type Pt = [number, number];

export interface River {
  name: string;
  points: Pt[];
  /** What a railroad bridge over it costs, in dollars; 0 for a canal, which is crossed for nothing. */
  bridge: number;
}

export const RIVERS: River[] = [
  {
    name: 'Ohio River',
    bridge: 1_200_000,
    points: [
      [-80.0, 40.44], [-80.4, 40.62], [-80.62, 40.4], [-80.72, 40.06], [-80.9, 39.7], [-81.45, 39.4], [-81.8, 39.1],
      [-82.1, 38.85], [-82.6, 38.6], [-83.2, 38.65], [-83.7, 38.65], [-84.2, 38.85], [-84.51, 39.1], [-84.85, 38.95],
      [-85.3, 38.7], [-85.75, 38.25], [-86.3, 38.0], [-86.9, 37.95], [-87.6, 37.9], [-88.0, 37.75],
    ],
  },
  {
    name: 'Mississippi River',
    bridge: 4_000_000,
    points: [[-91.0, 40.6], [-91.1, 40.0], [-90.7, 39.5], [-90.45, 39.0], [-90.15, 38.85], [-90.2, 38.63], [-90.3, 38.3], [-90.0, 37.75]],
  },
  { name: 'Hudson River', bridge: 1_500_000, points: [[-74.01, 40.69], [-73.95, 41.1], [-73.95, 41.5], [-73.9, 42.0], [-73.78, 42.4], [-73.75, 42.65], [-73.7, 43.1]] },
  { name: 'Susquehanna River', bridge: 500_000, points: [[-76.1, 39.55], [-76.5, 39.9], [-76.88, 40.27], [-76.9, 40.85], [-76.6, 41.2], [-76.4, 41.7], [-75.91, 42.08], [-75.4, 42.4]] },
  { name: 'St. Lawrence River', bridge: 3_000_000, points: [[-76.3, 44.15], [-76.0, 44.3], [-75.5, 44.7], [-74.75, 45.0], [-74.2, 45.25], [-73.55, 45.48], [-73.2, 45.8], [-72.6, 46.2]] },
  { name: 'Erie Canal', bridge: 0, points: [[-73.75, 42.65], [-74.6, 42.9], [-75.2, 43.1], [-76.15, 43.05], [-77.0, 43.08], [-77.61, 43.16], [-78.3, 43.15], [-78.88, 42.89]] },
];

const AMERICAN_RIVERS = [...RIVERS];
onEra((id) => refill(RIVERS, isMania(id) ? BRITISH_RIVERS : isPacific(id) ? WESTERN_RIVERS : AMERICAN_RIVERS));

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

function nearRiver(p: Pt, r: River): boolean {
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
