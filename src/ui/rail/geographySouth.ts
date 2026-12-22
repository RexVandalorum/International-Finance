// The map of Reconstruction: the South from the Potomac and the Ohio to the
// Gulf, and west across the Mississippi to the Texas prairie, drawn freehand at
// the scale of a period railroad map. Points are [longitude, latitude]. The
// rivers a line must bridge are drawn from riversSouth.ts; the ones here are
// for the look.

type Pt = [number, number];

export const SOUTH_BOUNDS = { west: -99.0, east: -75.3, south: 27.3, north: 39.45 };

export const SOUTH_LAKES: { name: string; points: Pt[]; label?: Pt }[] = [
  {
    name: 'Lake Pontchartrain',
    label: [-90.1, 30.2],
    points: [[-90.45, 30.06], [-90.42, 30.2], [-90.3, 30.3], [-90.1, 30.36], [-89.9, 30.33], [-89.78, 30.25], [-89.75, 30.12], [-89.85, 30.05], [-90.05, 30.03], [-90.25, 30.03]],
  },
  { name: 'Lake Okeechobee', label: [-80.85, 26.95], points: [[-80.95, 27.2], [-80.7, 27.08], [-80.62, 26.85], [-80.75, 26.68], [-81.0, 26.72], [-81.12, 26.9], [-81.08, 27.1]] },
  { name: 'Lake George', points: [[-81.6, 29.35], [-81.55, 29.25], [-81.58, 29.15], [-81.65, 29.2], [-81.65, 29.3]] },
];

export const SOUTH_SEAS: { name: string; points: Pt[]; holes?: Pt[][]; label?: Pt }[] = [
  {
    name: 'Atlantic Ocean',
    label: [-77.2, 31.6],
    points: [
      // Off the map to the north-east, down the Jersey shore and into Delaware Bay.
      [-72.5, 40.4], [-74.05, 40.4], [-74.1, 39.75], [-74.42, 39.36], [-74.95, 38.93], [-75.05, 39.15], [-75.28, 39.35], [-75.45, 39.55],
      [-75.5, 39.72], [-75.58, 39.62], [-75.55, 39.45], [-75.38, 39.25], [-75.15, 38.95], [-75.09, 38.78],
      // The ocean side of the peninsula to Cape Charles, and across the mouth of the Chesapeake to Cape Henry.
      [-75.05, 38.45], [-75.22, 38.08], [-75.42, 37.82], [-75.65, 37.48], [-75.88, 37.2], [-75.97, 37.12], [-76.01, 36.93],
      // Currituck, Albemarle and Pamlico Sounds behind the Banks.
      [-75.96, 36.75], [-75.88, 36.5], [-75.78, 36.2], [-75.8, 36.08], [-76.15, 36.1], [-76.55, 36.04], [-76.68, 35.97], [-76.45, 35.93],
      [-76.05, 35.88], [-75.78, 35.8], [-75.82, 35.6], [-76.1, 35.42], [-76.5, 35.42], [-76.95, 35.5], [-76.65, 35.33], [-76.48, 35.12],
      [-76.88, 35.03], [-76.6, 34.94], [-76.45, 34.76], [-76.68, 34.69],
      // Down the Carolina coast past Cape Fear, Charleston and Port Royal.
      [-77.1, 34.64], [-77.4, 34.48], [-77.78, 34.22], [-77.95, 33.88], [-78.4, 33.9], [-78.9, 33.67], [-79.17, 33.32], [-79.38, 33.0],
      [-79.68, 32.85], [-79.86, 32.72], [-80.2, 32.55], [-80.5, 32.35], [-80.72, 32.18], [-80.88, 32.02],
      // The sea islands of Georgia, and Florida to the edge of the map.
      [-81.13, 31.72], [-81.27, 31.38], [-81.4, 31.12], [-81.44, 30.7], [-81.4, 30.4], [-81.29, 29.95], [-81.1, 29.45], [-80.92, 29.02],
      [-80.6, 28.55], [-80.58, 28.1], [-80.4, 27.6], [-80.2, 27.0], [-80.05, 26.4], [-80.1, 25.4],
      [-72.5, 25.4],
    ],
  },
  {
    name: 'Chesapeake Bay',
    label: [-76.2, 37.65],
    points: [
      [-75.97, 37.12], [-75.95, 37.5], [-75.87, 37.92], [-76.0, 38.25], [-76.15, 38.55], [-76.27, 38.85], [-76.2, 39.1], [-76.08, 39.4],
      [-76.1, 39.55], [-76.3, 39.4], [-76.47, 39.32], [-76.54, 39.24], [-76.45, 39.1], [-76.48, 38.92], [-76.42, 38.65], [-76.4, 38.35],
      [-76.32, 38.03], [-76.3, 37.75], [-76.32, 37.5], [-76.37, 37.25], [-76.4, 37.05], [-76.33, 36.97], [-76.2, 36.93], [-76.01, 36.93],
    ],
  },
  {
    name: 'Gulf of Mexico',
    label: [-88.6, 28.4],
    points: [
      // From below the edge of the map up the Florida coast, round Tampa Bay and the Big Bend.
      [-81.3, 25.4], [-81.8, 26.1], [-82.1, 26.5], [-82.25, 26.85], [-82.45, 27.1], [-82.62, 27.45], [-82.72, 27.6], [-82.58, 27.72],
      [-82.5, 27.84], [-82.58, 27.88], [-82.7, 27.8], [-82.8, 27.88], [-82.8, 28.2], [-82.68, 28.6], [-82.72, 28.95], [-83.05, 29.1],
      [-83.2, 29.3], [-83.45, 29.68], [-83.8, 29.95], [-84.15, 30.05], [-84.4, 29.95], [-84.75, 29.8], [-85.0, 29.66], [-85.35, 29.68],
      [-85.45, 29.9], [-85.75, 30.12], [-86.2, 30.35], [-86.6, 30.38], [-87.0, 30.33],
      // Pensacola, Mobile Point and the Mississippi Sound.
      [-87.3, 30.32], [-87.6, 30.26], [-87.95, 30.22], [-88.1, 30.24], [-88.5, 30.34], [-88.9, 30.37], [-89.1, 30.34], [-89.35, 30.28],
      [-89.6, 30.17], [-89.72, 30.06],
      // Lake Borgne, and round the delta's passes.
      [-89.55, 29.9], [-89.4, 29.75], [-89.25, 29.45], [-89.1, 29.2], [-89.25, 29.05], [-89.45, 29.2], [-89.7, 29.3], [-89.95, 29.25],
      [-90.2, 29.1], [-90.6, 29.05], [-90.95, 29.1], [-91.3, 29.3], [-91.6, 29.52], [-91.85, 29.52], [-92.2, 29.55], [-92.6, 29.6],
      // The Louisiana marshes to Sabine Pass, Galveston and the Texas coast.
      [-93.0, 29.72], [-93.35, 29.76], [-93.85, 29.68], [-94.3, 29.53], [-94.72, 29.36], [-94.88, 29.2], [-95.2, 29.0], [-95.6, 28.75],
      [-96.1, 28.58], [-96.45, 28.4], [-96.8, 28.15], [-97.05, 27.9], [-97.25, 27.6], [-97.35, 27.2], [-97.4, 26.8], [-97.4, 25.4],
    ],
  },
  { name: 'Mobile Bay', points: [[-87.97, 30.22], [-87.88, 30.4], [-87.9, 30.58], [-87.97, 30.65], [-88.01, 30.6], [-88.1, 30.45], [-88.12, 30.28], [-88.05, 30.22]] },
  { name: 'Pensacola Bay', points: [[-87.25, 30.32], [-87.12, 30.38], [-87.05, 30.5], [-87.15, 30.55], [-87.2, 30.45], [-87.32, 30.34]] },
  { name: 'Galveston Bay', points: [[-94.73, 29.37], [-94.68, 29.5], [-94.75, 29.68], [-94.92, 29.72], [-95.03, 29.58], [-94.95, 29.42], [-94.85, 29.35]] },
  { name: 'Matagorda Bay', points: [[-95.9, 28.65], [-96.1, 28.72], [-96.45, 28.62], [-96.55, 28.5], [-96.3, 28.45], [-96.0, 28.55]] },
];

/** Mountain and hill country: the Blue Ridge, the Alleghenies and the Cumberland Plateau, the Ozarks and the Ouachitas, and the Texas hills. */
export const SOUTH_MOUNTAINS: { name: string; points: Pt[]; label?: Pt; rotate?: number }[] = [
  {
    name: 'Blue Ridge',
    label: [-80.3, 36.75],
    rotate: -35,
    points: [
      [-77.75, 39.35], [-78.3, 38.9], [-78.8, 38.3], [-79.4, 37.6], [-80.2, 37.1], [-81.2, 36.6], [-82.2, 36.05], [-83.2, 35.55],
      [-84.0, 35.0], [-84.5, 34.6], [-84.3, 34.42], [-83.5, 34.78], [-82.6, 35.2], [-81.7, 35.62], [-80.6, 36.3], [-79.7, 36.9],
      [-79.0, 37.4], [-78.4, 38.0], [-77.95, 38.7], [-77.55, 39.25],
    ],
  },
  {
    name: 'Allegheny Mountains',
    label: [-80.3, 38.35],
    rotate: -45,
    points: [
      [-78.7, 39.8], [-79.6, 39.8], [-80.3, 39.2], [-80.9, 38.6], [-81.6, 38.0], [-82.35, 37.55], [-83.2, 37.2], [-83.7, 36.75],
      [-83.3, 36.6], [-82.5, 36.85], [-81.6, 37.15], [-80.6, 37.55], [-79.9, 38.05], [-79.3, 38.6], [-78.8, 39.2],
    ],
  },
  {
    name: 'Cumberland Plateau',
    label: [-84.85, 35.9],
    rotate: -55,
    points: [
      [-83.7, 36.75], [-84.35, 37.1], [-84.75, 36.7], [-85.25, 36.0], [-85.6, 35.35], [-86.1, 34.8], [-86.6, 34.25], [-86.95, 33.75],
      [-86.7, 33.55], [-86.2, 33.9], [-85.7, 34.4], [-85.3, 34.95], [-84.95, 35.45], [-84.55, 35.95], [-84.15, 36.4],
    ],
  },
  { name: 'Ozark Mountains', label: [-92.6, 36.6], rotate: 0, points: [[-94.6, 37.2], [-93.2, 37.5], [-92.0, 37.6], [-90.85, 37.45], [-90.65, 37.0], [-91.4, 36.3], [-92.6, 35.85], [-93.8, 35.7], [-94.5, 35.85]] },
  { name: 'Ouachita Mountains', label: [-93.8, 34.6], rotate: 0, points: [[-94.6, 34.95], [-93.6, 34.98], [-92.7, 34.75], [-92.8, 34.4], [-93.5, 34.25], [-94.6, 34.3]] },
  { name: 'Hill Country', label: [-98.6, 30.25], rotate: 0, points: [[-99.1, 30.95], [-98.2, 30.9], [-97.85, 30.45], [-98.0, 29.95], [-98.5, 29.68], [-99.1, 29.7]] },
];

/** The Texas blackland prairie, and the longleaf pine barrens from the Carolinas round to Mississippi. */
export const SOUTH_PRAIRIE: Pt[] = [[-99.1, 33.95], [-97.2, 33.95], [-96.4, 33.4], [-96.5, 32.2], [-96.95, 31.2], [-97.45, 30.4], [-98.0, 29.95], [-98.5, 29.68], [-99.1, 29.7]];
export const SOUTH_WOODS: Pt[] = [
  [-84.6, 32.4], [-82.2, 32.75], [-80.6, 33.4], [-79.4, 34.1], [-78.2, 34.75], [-77.2, 35.35], [-77.6, 34.55], [-78.6, 33.75],
  [-80.3, 32.75], [-81.3, 31.7], [-81.8, 30.6], [-82.4, 29.5], [-84.0, 30.2], [-86.0, 30.55], [-88.2, 30.75], [-89.6, 31.0],
  [-89.4, 31.6], [-88.3, 31.9], [-86.6, 31.55],
];

export const SOUTH_TERRAIN_LABELS: { name: string; at: Pt; anchor: 'start' | 'middle' }[] = [
  { name: 'Bluegrass', at: [-84.45, 38.05], anchor: 'middle' },
  { name: 'Black Belt', at: [-87.3, 32.25], anchor: 'middle' },
  { name: 'Yazoo Delta', at: [-90.55, 33.55], anchor: 'middle' },
  { name: 'Pine Barrens', at: [-82.4, 31.35], anchor: 'middle' },
  { name: 'Piney Woods', at: [-94.55, 31.35], anchor: 'middle' },
  { name: 'Blackland Prairie', at: [-96.95, 32.6], anchor: 'middle' },
  { name: 'Everglades', at: [-81.2, 26.4], anchor: 'middle' },
];

/** Smaller rivers, drawn for the look of the map; they cost nothing to bridge. */
export const SOUTH_MINOR_RIVERS: { name: string; points: Pt[]; wide?: boolean }[] = [
  // Virginia and the Carolinas.
  { name: 'Shenandoah', points: [[-77.73, 39.32], [-78.0, 39.05], [-78.3, 38.85], [-78.65, 38.6], [-78.9, 38.3], [-79.05, 38.05]] },
  { name: 'Rapidan', points: [[-77.5, 38.3], [-77.85, 38.35], [-78.2, 38.3], [-78.45, 38.4]] },
  { name: 'York', points: [[-76.38, 37.22], [-76.6, 37.35], [-76.8, 37.55], [-77.05, 37.75], [-77.4, 37.9]] },
  { name: 'Appomattox', points: [[-77.27, 37.31], [-77.4, 37.23], [-77.6, 37.3], [-78.0, 37.35], [-78.5, 37.4], [-78.8, 37.38]] },
  { name: 'Dan', points: [[-78.55, 36.62], [-78.9, 36.62], [-79.2, 36.58], [-79.4, 36.59], [-79.7, 36.48], [-80.1, 36.45]] },
  { name: 'New River', points: [[-81.75, 36.2], [-81.2, 36.6], [-80.75, 36.95], [-80.65, 37.35], [-80.9, 37.6], [-81.1, 38.0], [-81.2, 38.17]] },
  { name: 'Kanawha', points: [[-82.13, 38.84], [-81.9, 38.6], [-81.63, 38.35], [-81.2, 38.17]] },
  { name: 'Big Sandy', points: [[-82.6, 38.41], [-82.6, 38.15], [-82.45, 37.85], [-82.2, 37.6], [-81.95, 37.53]] },
  { name: 'Tar', points: [[-76.95, 35.52], [-77.37, 35.6], [-77.8, 35.9], [-78.2, 36.1]] },
  { name: 'Neuse', points: [[-76.88, 35.05], [-77.04, 35.12], [-77.6, 35.27], [-78.0, 35.4], [-78.45, 35.75], [-78.75, 36.05]] },
  { name: 'Cape Fear', points: [[-77.95, 33.9], [-77.95, 34.2], [-78.25, 34.55], [-78.6, 34.85], [-78.88, 35.05], [-79.05, 35.4]] },
  { name: 'Catawba', points: [[-80.65, 33.75], [-80.7, 34.15], [-80.85, 34.6], [-81.0, 35.0], [-81.05, 35.45], [-81.6, 35.65], [-82.0, 35.65]] },
  { name: 'Broad', points: [[-81.05, 34.0], [-81.3, 34.4], [-81.5, 34.8], [-81.7, 35.2], [-82.0, 35.4]] },
  { name: 'Saluda', points: [[-81.05, 34.0], [-81.4, 34.1], [-81.8, 34.2], [-82.2, 34.5], [-82.5, 34.9]] },
  // Georgia, Florida and Alabama.
  { name: 'Ocmulgee', points: [[-82.4, 31.95], [-82.8, 31.8], [-83.25, 31.95], [-83.5, 32.35], [-83.63, 32.84], [-83.9, 33.2], [-84.05, 33.5]] },
  { name: 'Oconee', points: [[-82.4, 31.95], [-82.6, 32.2], [-82.9, 32.6], [-83.2, 33.05], [-83.4, 33.6], [-83.45, 33.95]] },
  { name: 'Altamaha', points: [[-81.3, 31.33], [-81.6, 31.45], [-81.9, 31.65], [-82.4, 31.95]] },
  { name: 'Flint', points: [[-84.86, 30.7], [-84.55, 31.0], [-84.2, 31.55], [-84.05, 32.0], [-84.1, 32.5], [-84.35, 32.9], [-84.45, 33.4]] },
  { name: 'St. Marys', points: [[-81.47, 30.72], [-81.8, 30.75], [-82.05, 30.55], [-82.2, 30.4]] },
  { name: 'Suwannee', points: [[-83.15, 29.28], [-82.95, 29.6], [-82.95, 30.0], [-83.05, 30.35], [-82.75, 30.75], [-82.4, 31.05]] },
  { name: 'Ochlockonee', points: [[-84.4, 29.98], [-84.55, 30.3], [-84.4, 30.65], [-84.1, 31.0]] },
  { name: 'Coosa', points: [[-86.28, 32.5], [-86.25, 32.9], [-86.2, 33.4], [-85.9, 33.8], [-85.6, 34.1], [-85.17, 34.26]] },
  { name: 'Tallapoosa', points: [[-86.28, 32.5], [-85.9, 32.5], [-85.7, 32.75], [-85.6, 33.2], [-85.4, 33.6]] },
  { name: 'Black Warrior', points: [[-87.85, 32.53], [-87.75, 32.9], [-87.57, 33.2], [-87.2, 33.6], [-86.9, 34.0]] },
  { name: 'Escambia', points: [[-87.18, 30.55], [-87.25, 30.95], [-87.15, 31.4], [-86.75, 31.75]] },
  { name: 'Pascagoula', points: [[-88.55, 30.35], [-88.6, 30.8], [-88.8, 31.2], [-88.95, 31.6]] },
  // Tennessee and Kentucky.
  { name: 'Holston', points: [[-83.85, 35.95], [-83.5, 36.15], [-83.0, 36.35], [-82.5, 36.55], [-82.05, 36.65]] },
  { name: 'French Broad', points: [[-83.85, 35.95], [-83.4, 35.95], [-83.0, 35.85], [-82.6, 35.6], [-82.55, 35.35]] },
  { name: 'Clinch', points: [[-84.5, 35.85], [-84.2, 36.05], [-83.8, 36.3], [-83.3, 36.55], [-82.6, 36.9]] },
  { name: 'Duck', points: [[-87.95, 35.95], [-87.6, 35.8], [-87.05, 35.6], [-86.6, 35.55], [-86.2, 35.5]] },
  { name: 'Elk', points: [[-87.2, 34.8], [-86.9, 35.0], [-86.55, 35.1], [-86.1, 35.25]] },
  { name: 'Kentucky River', points: [[-85.18, 38.68], [-84.95, 38.3], [-84.75, 38.0], [-84.4, 37.75], [-84.0, 37.6], [-83.55, 37.4]] },
  { name: 'Green', points: [[-87.48, 37.92], [-87.2, 37.6], [-86.75, 37.35], [-86.3, 37.2], [-85.85, 37.25], [-85.4, 37.35]] },
  { name: 'Licking', points: [[-84.5, 39.09], [-84.35, 38.8], [-84.25, 38.5], [-83.9, 38.2], [-83.5, 37.95]] },
  // The Mississippi valley.
  { name: 'Yazoo', points: [[-90.9, 32.42], [-90.65, 32.7], [-90.4, 33.0], [-90.2, 33.4], [-90.1, 33.8], [-90.2, 34.2]] },
  { name: 'Big Black', points: [[-91.05, 32.03], [-90.75, 32.3], [-90.35, 32.6], [-89.95, 33.0], [-89.5, 33.4]] },
  { name: 'Pearl', points: [[-89.6, 30.18], [-89.75, 30.6], [-89.73, 31.0], [-89.9, 31.5], [-90.17, 32.3], [-89.75, 32.75], [-89.3, 33.0]] },
  { name: 'White River', points: [[-91.12, 33.95], [-91.3, 34.4], [-91.35, 34.9], [-91.6, 35.4], [-91.8, 35.8], [-92.3, 36.1], [-93.0, 36.4]] },
  { name: 'St. Francis', points: [[-90.6, 34.6], [-90.5, 35.0], [-90.3, 35.5], [-90.15, 36.0], [-90.1, 36.5]] },
  { name: 'Ouachita', points: [[-91.82, 31.0], [-92.0, 31.8], [-92.1, 32.5], [-92.2, 33.0], [-92.7, 33.6], [-93.0, 34.3]] },
  { name: 'Atchafalaya', points: [[-91.25, 29.6], [-91.4, 30.0], [-91.7, 30.5], [-91.77, 31.0]] },
  // Texas.
  { name: 'Neches', points: [[-93.88, 29.95], [-94.05, 30.25], [-94.25, 30.7], [-94.6, 31.3], [-95.15, 31.9]] },
  { name: 'San Jacinto', points: [[-94.98, 29.7], [-95.2, 30.0], [-95.5, 30.35]] },
  { name: 'Guadalupe', points: [[-96.42, 28.56], [-96.8, 28.5], [-97.0, 28.8], [-97.4, 29.15], [-97.9, 29.6], [-98.3, 29.85], [-98.9, 30.0]] },
  { name: 'San Antonio', points: [[-97.0, 28.8], [-97.4, 28.95], [-97.95, 29.15], [-98.49, 29.42]] },
];

/** State lines as they stood after the war, West Virginia cut off from the Old Dominion. Borders along the great rivers follow the rivers already drawn. */
export const SOUTH_STATE_LINES: Pt[][] = [
  // Mason and Dixon's line, Delaware, and the Eastern Shore.
  [[-80.52, 40.2], [-80.52, 39.72], [-75.79, 39.72], [-75.6, 39.84]],
  [[-75.79, 39.72], [-75.7, 38.46], [-75.07, 38.45]],
  [[-75.29, 38.027], [-75.42, 38.02], [-75.63, 37.96], [-75.9, 37.95]],
  // Maryland's western line down to the Fairfax Stone, where the North Branch of the Potomac takes over.
  [[-79.48, 39.72], [-79.48, 39.2], [-79.3, 39.3]],
  // West Virginia from Virginia: the Blue Ridge, round Winchester, down the Shenandoah and Allegheny ridges to the Tug Fork.
  [
    [-77.73, 39.32], [-77.83, 39.13], [-78.03, 39.24], [-78.23, 39.37], [-78.34, 39.28], [-78.42, 39.15], [-78.56, 39.03],
    [-78.75, 38.9], [-78.87, 38.76], [-79.05, 38.6], [-79.23, 38.48], [-79.48, 38.46], [-79.65, 38.57], [-79.8, 38.35],
    [-79.95, 38.1], [-80.05, 37.95], [-80.2, 37.85], [-80.3, 37.68], [-80.28, 37.55], [-80.55, 37.48], [-80.85, 37.35],
    [-81.1, 37.28], [-81.4, 37.2], [-81.68, 37.2], [-81.85, 37.32], [-81.95, 37.53],
  ],
  // The District, east of the Potomac since Alexandria went back to Virginia in 1846.
  [[-77.11, 38.93], [-77.04, 39.0], [-76.91, 38.89], [-77.04, 38.79]],
  // Kentucky from Virginia along Pine Mountain to the Cumberland Gap.
  [[-81.95, 37.53], [-82.3, 37.3], [-82.6, 37.15], [-83.0, 36.85], [-83.68, 36.6]],
  // The line of Virginia, North Carolina and Kentucky west to the Tennessee and the Mississippi.
  [[-75.87, 36.55], [-81.68, 36.59], [-83.68, 36.6], [-86.5, 36.65], [-87.85, 36.64], [-88.07, 36.68], [-88.05, 36.5], [-89.5, 36.5]],
  // Tennessee from North Carolina along the Smokies, and the line of the thirty-fifth parallel.
  [[-81.68, 36.59], [-81.93, 36.3], [-82.35, 36.1], [-82.6, 35.98], [-83.1, 35.77], [-83.5, 35.56], [-83.95, 35.47], [-84.32, 35.0]],
  [[-83.1, 35.0], [-90.3, 35.0]],
  // The Carolinas, and South Carolina from Georgia down to the Savannah.
  [[-83.1, 35.0], [-82.3, 35.2], [-81.05, 35.15], [-80.93, 35.1], [-80.8, 34.82], [-79.67, 34.8], [-78.55, 33.86]],
  [[-83.1, 35.0], [-82.98, 34.55]],
  // Georgia from Alabama to West Point, Florida from Georgia and Alabama.
  [[-85.6, 34.98], [-85.18, 32.86]],
  [[-84.86, 30.7], [-82.2, 30.58], [-82.05, 30.62], [-82.0, 30.78], [-81.5, 30.72]],
  [[-85.0, 31.0], [-87.6, 31.0], [-87.45, 30.6], [-87.5, 30.3]],
  // Mississippi from Alabama, and Louisiana's line to the Pearl.
  [[-88.2, 35.0], [-88.1, 34.9], [-88.25, 34.0], [-88.47, 31.89], [-88.4, 30.39]],
  [[-91.63, 31.0], [-89.73, 31.0], [-89.75, 30.6], [-89.6, 30.2]],
  // Arkansas from Louisiana, Texas and the Indian Territory; Missouri's line and its bootheel.
  [[-94.04, 33.02], [-91.15, 33.0]],
  [[-94.48, 33.64], [-94.43, 35.4], [-94.62, 36.5]],
  [[-94.62, 36.5], [-90.15, 36.5], [-90.08, 36.0], [-89.7, 36.0]],
  // Texas from Louisiana along the Sabine, and up to Arkansas.
  [[-93.85, 29.7], [-93.72, 30.1], [-93.7, 30.6], [-93.55, 31.2], [-93.85, 31.75], [-94.04, 32.0], [-94.04, 33.55]],
  // Indiana from Illinois along the Wabash.
  [[-87.53, 40.2], [-87.53, 39.35], [-87.6, 38.7], [-87.95, 37.9]],
  [[-84.82, 40.2], [-84.82, 39.1]],
];

export const SOUTH_STATE_NAMES: { name: string; at: Pt }[] = [
  { name: 'Virginia', at: [-78.4, 37.35] },
  { name: 'West Virginia', at: [-80.75, 38.55] },
  { name: 'Kentucky', at: [-85.4, 37.35] },
  { name: 'Tennessee', at: [-86.6, 35.8] },
  { name: 'North Carolina', at: [-79.4, 35.6] },
  { name: 'South Carolina', at: [-80.85, 33.75] },
  { name: 'Georgia', at: [-83.5, 32.55] },
  { name: 'Florida', at: [-81.9, 28.75] },
  { name: 'Alabama', at: [-86.75, 32.95] },
  { name: 'Mississippi', at: [-89.65, 32.65] },
  { name: 'Louisiana', at: [-92.45, 30.85] },
  { name: 'Arkansas', at: [-92.45, 35.1] },
  { name: 'Texas', at: [-97.6, 31.7] },
  { name: 'Maryland', at: [-77.05, 39.4] },
];

/** States with land on the map but no room for their name: the Ohio shore, Missouri's corner, the Indian Territory and little Delaware. */
export const SOUTH_QUIET_STATES: { name: string; at: Pt }[] = [
  { name: 'Ohio', at: [-83.5, 39.3] },
  { name: 'Indiana', at: [-86.3, 38.6] },
  { name: 'Illinois', at: [-88.6, 38.3] },
  { name: 'Missouri', at: [-91.8, 37.4] },
  { name: 'Indian Territory', at: [-96.3, 34.6] },
  { name: 'Delaware', at: [-75.5, 38.95] },
  { name: 'District of Columbia', at: [-77.0, 38.9] },
];

/** Where each city's name sits relative to its dot, where the default would crowd a neighbour. */
export const SOUTH_LABELS: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  washington: { dx: 8, dy: -3, anchor: 'start' },
  'alexandria-va': { dx: -8, dy: 8, anchor: 'end' },
  baltimore: { dx: 8, dy: 0, anchor: 'start' },
  'richmond-va': { dx: 8, dy: -2, anchor: 'start' },
  petersburg: { dx: 8, dy: 8, anchor: 'start' },
  norfolk: { dx: -8, dy: 10, anchor: 'end' },
  cincinnati: { dx: 8, dy: -4, anchor: 'start' },
  louisville: { dx: -8, dy: -4, anchor: 'end' },
  'st-louis': { dx: -8, dy: 4, anchor: 'end' },
  cairo: { dx: 8, dy: 0, anchor: 'start' },
  'columbus-ky': { dx: -8, dy: 8, anchor: 'end' },
  memphis: { dx: 8, dy: 4, anchor: 'start' },
  'new-orleans': { dx: 8, dy: 10, anchor: 'start' },
  mobile: { dx: -8, dy: 0, anchor: 'end' },
  atlanta: { dx: 8, dy: -4, anchor: 'start' },
  chattanooga: { dx: 8, dy: 6, anchor: 'start' },
  charleston: { dx: 8, dy: 8, anchor: 'start' },
  savannah: { dx: 8, dy: 4, anchor: 'start' },
  galveston: { dx: 8, dy: 8, anchor: 'start' },
  houston: { dx: -8, dy: -2, anchor: 'end' },
  'fort-worth': { dx: -8, dy: 4, anchor: 'end' },
  dallas: { dx: 8, dy: 4, anchor: 'start' },
  vicksburg: { dx: -8, dy: 4, anchor: 'end' },
  'jackson-ms': { dx: 8, dy: 4, anchor: 'start' },
};

/** Where the river names sit, as [longitude, latitude, rotation]. */
export const SOUTH_RIVER_LABELS: Record<string, [number, number, number]> = {
  'Mississippi River': [-91.25, 33.1, -80],
  'Ohio River': [-86.75, 38.05, -10],
  'Tennessee River': [-87.6, 35.55, -85],
  'Cumberland River': [-87.05, 36.35, -25],
  'Red River': [-95.9, 34.0, -5],
  'Arkansas River': [-93.1, 35.33, -15],
  'Alabama River': [-87.35, 31.8, -60],
  'Tombigbee River': [-88.25, 32.25, -75],
  'Chattahoochee River': [-85.15, 31.75, -85],
  'Savannah River': [-81.75, 33.0, -55],
  'James River': [-78.3, 37.65, -5],
  'Brazos River': [-96.4, 30.5, -60],
  'Trinity River': [-95.55, 31.0, -55],
};
