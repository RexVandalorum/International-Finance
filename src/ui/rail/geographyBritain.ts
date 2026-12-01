// The map of Great Britain in the 1840s, drawn freehand from the outline of a
// period map: good enough to read, not to navigate by. Points are
// [longitude, latitude]. The sea is drawn as one sheet with the land cut out
// of it, so the coast is a single line round the island.

type Pt = [number, number];

export const BRITISH_BOUNDS = { west: -5.8, east: 2.0, south: 49.85, north: 56.75 };

/** Great Britain, clockwise from the north-east, closed across the top off the map. */
const GREAT_BRITAIN: Pt[] = [
  // Scotland, the east coast
  [-1.9, 57.8], [-2.2, 57.1], [-2.45, 56.7], [-2.58, 56.56], [-2.75, 56.47], [-2.95, 56.465], [-3.2, 56.39], [-3.38, 56.37],
  [-3.1, 56.36], [-2.85, 56.43], [-2.8, 56.36], [-2.58, 56.27], [-2.75, 56.2], [-3.0, 56.18], [-3.15, 56.12], [-3.4, 56.03],
  [-3.7, 56.06], [-3.82, 56.1], [-3.74, 56.03], [-3.6, 56.01], [-3.4, 55.99], [-3.2, 55.98], [-3.0, 55.95], [-2.85, 56.0],
  [-2.6, 56.06], [-2.5, 56.0], [-2.25, 55.92], [-2.13, 55.88], [-1.98, 55.77],
  // The north-east of England and Yorkshire
  [-1.8, 55.65], [-1.62, 55.6], [-1.58, 55.4], [-1.55, 55.2], [-1.5, 55.08], [-1.42, 55.01], [-1.36, 54.92], [-1.3, 54.78],
  [-1.18, 54.68], [-1.12, 54.62], [-1.05, 54.6], [-0.8, 54.56], [-0.61, 54.49], [-0.45, 54.38], [-0.38, 54.28], [-0.28, 54.2],
  [-0.08, 54.11], [-0.2, 54.08], [-0.12, 53.9], [0.1, 53.65], [0.15, 53.58],
  // The Humber
  [0.0, 53.62], [-0.3, 53.725], [-0.5, 53.71], [-0.7, 53.7], [-0.5, 53.68], [-0.25, 53.65], [-0.05, 53.58],
  // Lincolnshire, the Wash and East Anglia
  [0.1, 53.5], [0.25, 53.35], [0.35, 53.15], [0.2, 52.95], [0.0, 52.88], [0.1, 52.8], [0.35, 52.78], [0.5, 52.95],
  [0.8, 52.97], [1.1, 52.94], [1.3, 52.93], [1.6, 52.78], [1.72, 52.65], [1.75, 52.6], [1.76, 52.47], [1.68, 52.3],
  [1.6, 52.15], [1.45, 52.0], [1.35, 51.96], [1.17, 52.04], [1.25, 51.95], [1.27, 51.92], [1.05, 51.78], [0.95, 51.8],
  [0.9, 51.7], [0.95, 51.6], [0.7, 51.53],
  // The Thames, Kent and the south coast
  [0.45, 51.5], [0.2, 51.48], [0.05, 51.5], [0.3, 51.45], [0.55, 51.42], [0.75, 51.4], [1.0, 51.37], [1.4, 51.38],
  [1.45, 51.33], [1.38, 51.22], [1.35, 51.14], [1.2, 51.07], [1.0, 50.98], [0.97, 50.92], [0.75, 50.93], [0.6, 50.85],
  [0.3, 50.77], [0.24, 50.74], [0.0, 50.79], [-0.14, 50.82], [-0.4, 50.81], [-0.75, 50.78], [-0.8, 50.73], [-0.95, 50.78],
  [-1.05, 50.78], [-1.15, 50.79], [-1.3, 50.84], [-1.39, 50.89], [-1.4, 50.84], [-1.55, 50.73], [-1.75, 50.72], [-1.9, 50.7],
  [-2.0, 50.6], [-2.2, 50.62], [-2.45, 50.6], [-2.46, 50.52], [-2.75, 50.7], [-2.95, 50.71], [-3.25, 50.68], [-3.43, 50.62],
  // Devon and Cornwall
  [-3.5, 50.55], [-3.52, 50.42], [-3.6, 50.32], [-3.75, 50.22], [-3.95, 50.3], [-4.12, 50.35], [-4.3, 50.35], [-4.65, 50.32],
  [-4.8, 50.23], [-5.05, 50.15], [-5.2, 49.96], [-5.4, 50.1], [-5.72, 50.06], [-5.6, 50.2], [-5.4, 50.22], [-5.05, 50.42],
  [-4.85, 50.55], [-4.6, 50.7], [-4.55, 50.85], [-4.53, 51.0], [-4.2, 51.05], [-4.2, 51.2], [-3.85, 51.23], [-3.5, 51.2],
  [-3.1, 51.22], [-3.0, 51.35], [-2.8, 51.48],
  // The Severn and South Wales
  [-2.6, 51.6], [-2.45, 51.73], [-2.65, 51.62], [-2.95, 51.55], [-3.17, 51.46], [-3.27, 51.4], [-3.55, 51.4], [-3.75, 51.53],
  [-3.92, 51.61], [-4.0, 51.56], [-4.3, 51.56], [-4.2, 51.65], [-4.4, 51.72], [-4.7, 51.65], [-5.05, 51.6], [-5.25, 51.73],
  [-5.1, 51.75], [-5.3, 51.85],
  // The west coast of Wales
  [-5.0, 52.0], [-4.7, 52.1], [-4.3, 52.2], [-4.1, 52.4], [-4.05, 52.55], [-4.1, 52.75], [-4.15, 52.9], [-4.4, 52.85],
  [-4.75, 52.79], [-4.6, 52.95], [-4.35, 53.1], [-4.2, 53.2], [-4.12, 53.24], [-3.95, 53.28], [-3.85, 53.32], [-3.6, 53.3],
  [-3.4, 53.35], [-3.3, 53.35],
  // The Dee, the Mersey and Lancashire
  [-3.1, 53.25], [-3.0, 53.22], [-3.15, 53.4], [-3.08, 53.44], [-3.03, 53.38], [-2.8, 53.32], [-2.75, 53.36], [-2.9, 53.37],
  [-2.98, 53.42], [-3.05, 53.55], [-3.0, 53.65], [-2.9, 53.73], [-2.75, 53.75], [-3.0, 53.78], [-3.05, 53.82], [-3.03, 53.93],
  [-2.9, 54.05], [-2.85, 54.08], [-2.82, 54.2], [-2.95, 54.2], [-3.1, 54.1], [-3.25, 54.05],
  // Cumberland and the Solway
  [-3.4, 54.3], [-3.6, 54.5], [-3.55, 54.65], [-3.45, 54.8], [-3.2, 54.95], [-3.05, 54.98], [-3.3, 54.98], [-3.55, 54.97],
  // Galloway, Ayrshire and the Clyde
  [-3.8, 54.87], [-4.05, 54.83], [-4.35, 54.7], [-4.6, 54.85], [-4.9, 54.65], [-5.15, 54.85], [-5.1, 55.0], [-5.0, 55.1],
  [-4.85, 55.3], [-4.66, 55.45], [-4.7, 55.6], [-4.88, 55.75], [-4.85, 55.92], [-4.75, 55.945], [-4.55, 55.925], [-4.4, 55.895],
  [-4.28, 55.865], [-4.5, 55.935], [-4.7, 55.99], [-4.9, 55.97], [-5.0, 55.85], [-5.3, 55.85], [-5.4, 55.6], [-5.6, 55.3],
  [-5.75, 55.5], [-5.65, 55.8], [-5.6, 56.0], [-5.55, 56.3], [-5.7, 56.5], [-5.9, 57.0], [-6.0, 57.8],
];

const ISLANDS: Pt[][] = [
  // The Isle of Wight
  [[-1.58, 50.67], [-1.3, 50.77], [-1.1, 50.72], [-1.18, 50.6], [-1.3, 50.58], [-1.5, 50.66]],
  // Anglesey and Holy Island
  [[-4.7, 53.33], [-4.58, 53.42], [-4.3, 53.42], [-4.05, 53.31], [-4.2, 53.21], [-4.45, 53.15], [-4.68, 53.25]],
  // The Isle of Man
  [[-4.75, 54.42], [-4.35, 54.4], [-4.4, 54.2], [-4.65, 54.06], [-4.8, 54.1], [-4.8, 54.3]],
  // Arran and Bute
  [[-5.3, 55.7], [-5.1, 55.62], [-5.1, 55.45], [-5.3, 55.43], [-5.4, 55.55]],
  [[-5.1, 55.9], [-5.0, 55.85], [-5.03, 55.73], [-5.12, 55.78]],
  // Ireland, the Antrim and Down shore
  [[-7.0, 55.4], [-6.0, 55.25], [-5.75, 54.95], [-5.7, 54.75], [-5.48, 54.55], [-5.45, 54.35], [-5.6, 54.25], [-6.0, 54.0], [-6.3, 53.8], [-6.5, 53.3], [-7.0, 53.0]],
  // France, from Calais to the Somme
  [[2.6, 51.1], [1.85, 50.96], [1.6, 50.85], [1.58, 50.6], [1.6, 50.2], [1.4, 50.1], [1.0, 49.9], [0.2, 49.6], [2.6, 49.4]],
];

/** The sea, with the land cut out of it, and the names of its waters. */
export const BRITISH_SEAS: { name: string; points: Pt[]; holes?: Pt[][]; label?: Pt }[] = [
  { name: 'North Sea', label: [1.0, 55.2], points: [[-7, 58], [3, 58], [3, 49], [-7, 49]], holes: [GREAT_BRITAIN, ...ISLANDS] },
  { name: 'English Channel', label: [-1.9, 50.2], points: [] },
  { name: 'Irish Sea', label: [-4.6, 53.75], points: [] },
  { name: 'Bristol Channel', label: [-4.1, 51.36], points: [] },
  { name: 'St. George\'s Channel', label: [-5.15, 52.3], points: [] },
  { name: 'The Wash', label: [0.3, 52.9], points: [] },
  { name: 'Solway Firth', label: [-3.6, 54.85], points: [] },
];

export const BRITISH_LAKES: { name: string; points: Pt[]; label?: Pt }[] = [
  { name: 'Windermere', points: [[-2.95, 54.41], [-2.91, 54.4], [-2.93, 54.25], [-2.97, 54.26]] },
  { name: 'Loch Lomond', points: [[-4.62, 56.25], [-4.68, 56.25], [-4.62, 56.05], [-4.52, 56.0]] },
];

export const BRITISH_MOUNTAINS: { name: string; points: Pt[]; label?: Pt; rotate?: number }[] = [
  { name: 'Pennines', label: [-2.12, 54.25], rotate: -80, points: [[-2.4, 55.0], [-2.0, 55.0], [-1.9, 54.5], [-1.85, 54.05], [-1.8, 53.55], [-1.75, 53.15], [-1.95, 53.1], [-2.1, 53.5], [-2.3, 54.0], [-2.45, 54.5]] },
  { name: 'Lake District', label: [-3.12, 54.47], rotate: 0, points: [[-3.4, 54.65], [-2.9, 54.65], [-2.8, 54.4], [-3.0, 54.25], [-3.35, 54.3], [-3.5, 54.45]] },
  { name: 'Cambrian Mountains', label: [-3.75, 52.5], rotate: -75, points: [[-4.1, 53.15], [-3.6, 53.1], [-3.35, 52.6], [-3.3, 52.05], [-3.6, 51.82], [-3.95, 51.95], [-4.0, 52.4], [-4.15, 52.8]] },
  { name: 'Dartmoor', label: [-3.92, 50.6], rotate: 0, points: [[-4.05, 50.7], [-3.8, 50.72], [-3.75, 50.5], [-4.0, 50.45], [-4.1, 50.55]] },
  { name: 'North York Moors', label: [-0.95, 54.4], rotate: 0, points: [[-1.3, 54.45], [-0.7, 54.5], [-0.55, 54.35], [-0.9, 54.25], [-1.25, 54.3]] },
  { name: 'Southern Uplands', label: [-3.4, 55.42], rotate: -10, points: [[-4.5, 55.4], [-3.5, 55.6], [-2.6, 55.7], [-2.3, 55.45], [-3.0, 55.25], [-4.0, 55.15], [-4.6, 55.2]] },
  { name: 'Highlands', label: [-4.4, 56.58], rotate: 0, points: [[-5.4, 56.3], [-4.3, 56.22], [-3.7, 56.55], [-3.0, 56.8], [-3.0, 57.5], [-5.6, 57.5]] },
];

/** The Fens and the New Forest, drawn as the prairie and the woods are on the American map. */
export const BRITISH_PRAIRIE: Pt[] = [[0.4, 52.85], [0.0, 52.9], [-0.22, 52.72], [-0.12, 52.42], [0.2, 52.3], [0.5, 52.45]];
export const BRITISH_WOODS: Pt[] = [[-1.75, 50.95], [-1.45, 50.95], [-1.45, 50.78], [-1.7, 50.75]];
export const BRITISH_TERRAIN_LABELS: { name: string; at: Pt; anchor: 'start' | 'middle' }[] = [
  { name: 'The Fens', at: [0.12, 52.62], anchor: 'middle' },
  { name: 'New Forest', at: [-1.6, 50.86], anchor: 'middle' },
];

export const BRITISH_MINOR_RIVERS: { name: string; points: Pt[] }[] = [
  { name: 'Avon', points: [[-2.7, 51.49], [-2.59, 51.45], [-2.36, 51.38], [-2.12, 51.46], [-1.95, 51.3]] },
  { name: 'Wye', points: [[-2.65, 51.62], [-2.7, 51.85], [-2.72, 52.05], [-3.0, 52.1], [-3.4, 52.25]] },
  { name: 'Ribble', points: [[-2.9, 53.74], [-2.7, 53.76], [-2.4, 53.85], [-2.25, 54.0]] },
  { name: 'Aire', points: [[-0.9, 53.72], [-1.03, 53.69], [-1.25, 53.71], [-1.35, 53.725], [-1.45, 53.76], [-1.55, 53.792], [-1.75, 53.84], [-1.91, 53.87], [-2.1, 53.98]] },
  { name: 'Calder', points: [[-1.35, 53.725], [-1.42, 53.715], [-1.5, 53.676], [-1.63, 53.675], [-1.78, 53.7], [-1.91, 53.71], [-2.1, 53.71]] },
  { name: 'Wear', points: [[-1.37, 54.92], [-1.57, 54.78], [-1.7, 54.7], [-2.0, 54.72]] },
  { name: 'Eden', points: [[-3.05, 54.96], [-2.93, 54.89], [-2.7, 54.7], [-2.4, 54.5]] },
  { name: 'Nith', points: [[-3.58, 54.98], [-3.61, 55.07], [-3.8, 55.25]] },
  { name: 'Nene', points: [[0.15, 52.8], [-0.24, 52.57], [-0.6, 52.35], [-0.9, 52.24]] },
  { name: 'Great Ouse', points: [[0.4, 52.78], [0.3, 52.5], [0.12, 52.3], [-0.2, 52.3], [-0.47, 52.13]] },
  { name: 'Medway', points: [[0.55, 51.42], [0.5, 51.3], [0.27, 51.2]] },
  { name: 'Exe', points: [[-3.44, 50.63], [-3.53, 50.72], [-3.5, 50.9]] },
  { name: 'Tamar', points: [[-4.18, 50.36], [-4.2, 50.6], [-4.4, 50.8]] },
  { name: 'Taff', points: [[-3.17, 51.46], [-3.27, 51.6], [-3.38, 51.75]] },
];

/** Where the river names sit, as [longitude, latitude, rotation]. */
export const BRITISH_RIVER_LABELS: Record<string, [number, number, number]> = {
  Thames: [-0.6, 51.43, 0],
  Severn: [-2.4, 52.3, -75],
  Trent: [-1.0, 53.25, -70],
  Tyne: [-2.0, 54.93, 0],
  Tweed: [-2.6, 55.57, 0],
  Mersey: [-2.5, 53.35, 0],
  Tay: [-3.5, 56.48, -30],
  Clyde: [-3.95, 55.8, -40],
};

/** The borders of England with Wales and with Scotland. */
export const BRITISH_STATE_LINES: Pt[][] = [
  [[-3.05, 54.98], [-2.95, 55.05], [-2.65, 55.15], [-2.35, 55.3], [-2.2, 55.45], [-2.25, 55.62], [-2.04, 55.81]],
  [[-3.08, 53.25], [-2.95, 53.15], [-2.75, 53.0], [-3.0, 52.9], [-3.15, 52.6], [-3.0, 52.4], [-3.15, 52.2], [-2.95, 52.0], [-2.75, 51.85], [-2.65, 51.62]],
];

export const BRITISH_STATE_NAMES: { name: string; at: Pt }[] = [
  { name: 'England', at: [-0.35, 52.35] },
  { name: 'Wales', at: [-4.2, 51.88] },
  { name: 'Scotland', at: [-3.55, 55.8] },
];

/** Where each city's name sits relative to its dot, where the default would crowd. */
export const BRITISH_LABELS: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  london: { dx: 0, dy: 22, anchor: 'middle' },
  liverpool: { dx: -10, dy: -4, anchor: 'end' },
  birkenhead: { dx: -9, dy: 10, anchor: 'end' },
  manchester: { dx: 0, dy: -11, anchor: 'middle' },
  stockport: { dx: 8, dy: 10, anchor: 'start' },
  newton: { dx: 0, dy: -8, anchor: 'middle' },
  wigan: { dx: -8, dy: -3, anchor: 'end' },
  leeds: { dx: 0, dy: -11, anchor: 'middle' },
  bradford: { dx: -9, dy: -3, anchor: 'end' },
  halifax: { dx: -8, dy: 4, anchor: 'end' },
  huddersfield: { dx: -8, dy: 10, anchor: 'end' },
  wakefield: { dx: 8, dy: 10, anchor: 'start' },
  normanton: { dx: 8, dy: 2, anchor: 'start' },
  rochdale: { dx: 0, dy: 14, anchor: 'middle' },
  todmorden: { dx: 0, dy: -8, anchor: 'middle' },
  birmingham: { dx: 0, dy: 19, anchor: 'middle' },
  wolverhampton: { dx: -9, dy: -3, anchor: 'end' },
  coventry: { dx: 8, dy: 10, anchor: 'start' },
  bristol: { dx: -10, dy: -3, anchor: 'end' },
  bath: { dx: 8, dy: 10, anchor: 'start' },
  glasgow: { dx: 0, dy: -11, anchor: 'middle' },
  paisley: { dx: -8, dy: 10, anchor: 'end' },
  greenock: { dx: -8, dy: -3, anchor: 'end' },
  edinburgh: { dx: 0, dy: 18, anchor: 'middle' },
  newcastle: { dx: -9, dy: -4, anchor: 'end' },
  sunderland: { dx: 8, dy: 4, anchor: 'start' },
  durham: { dx: -8, dy: 4, anchor: 'end' },
  stockton: { dx: 8, dy: -2, anchor: 'start' },
  middlesbrough: { dx: 8, dy: 10, anchor: 'start' },
  darlington: { dx: -8, dy: 10, anchor: 'end' },
  auckland: { dx: -8, dy: 0, anchor: 'end' },
  sheffield: { dx: 0, dy: 16, anchor: 'middle' },
  chesterfield: { dx: 8, dy: 4, anchor: 'start' },
  derby: { dx: -8, dy: 4, anchor: 'end' },
  nottingham: { dx: 8, dy: 4, anchor: 'start' },
  portsmouth: { dx: 0, dy: 16, anchor: 'middle' },
  southampton: { dx: -8, dy: 12, anchor: 'end' },
  folkestone: { dx: -6, dy: 14, anchor: 'end' },
  dover: { dx: 8, dy: 4, anchor: 'start' },
  cardiff: { dx: 0, dy: 16, anchor: 'middle' },
  selby: { dx: 8, dy: 10, anchor: 'start' },
  york: { dx: 0, dy: -9, anchor: 'middle' },
  preston: { dx: 8, dy: 4, anchor: 'start' },
  fleetwood: { dx: -8, dy: 4, anchor: 'end' },
};
