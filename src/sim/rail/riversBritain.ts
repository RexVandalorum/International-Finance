import type { River } from './rivers';

// The waters a British railway has to cross, with what a crossing cost in the
// 1840s, in pounds. The great estuaries, the Humber and the Forth, were not
// bridged in the age of the Mania at all, and the price says so.

export const BRITISH_RIVERS: River[] = [
  { name: 'Thames', bridge: 40_000, points: [[0.6, 51.5], [0.3, 51.47], [0.0, 51.5], [-0.12, 51.5], [-0.3, 51.47], [-0.5, 51.45], [-0.72, 51.52], [-0.97, 51.47], [-1.13, 51.6], [-1.26, 51.75], [-1.6, 51.68], [-1.9, 51.67]] },
  { name: 'Severn Estuary', bridge: 1_500_000, points: [[-3.3, 51.35], [-2.95, 51.45], [-2.7, 51.6], [-2.45, 51.73]] },
  { name: 'Severn', bridge: 60_000, points: [[-2.45, 51.73], [-2.25, 51.86], [-2.2, 52.0], [-2.22, 52.19], [-2.3, 52.4], [-2.45, 52.6], [-2.75, 52.71], [-3.1, 52.65], [-3.5, 52.5]] },
  { name: 'Humber', bridge: 2_000_000, points: [[0.15, 53.6], [-0.05, 53.64], [-0.3, 53.71], [-0.7, 53.7]] },
  { name: 'Yorkshire Ouse', bridge: 15_000, points: [[-0.7, 53.7], [-0.87, 53.7], [-1.07, 53.78], [-1.08, 53.96], [-1.3, 54.1], [-1.5, 54.2]] },
  { name: 'Trent', bridge: 25_000, points: [[-0.7, 53.7], [-0.75, 53.4], [-0.8, 53.1], [-1.15, 52.94], [-1.4, 52.87], [-1.7, 52.8], [-2.0, 52.8], [-2.18, 53.05]] },
  { name: 'Mersey', bridge: 300_000, points: [[-3.05, 53.45], [-2.98, 53.4], [-2.8, 53.33], [-2.6, 53.38], [-2.4, 53.42], [-2.24, 53.43], [-2.16, 53.41]] },
  { name: 'Dee', bridge: 20_000, points: [[-3.25, 53.33], [-3.05, 53.24], [-2.89, 53.19], [-2.85, 53.05], [-3.0, 52.95]] },
  { name: 'Tees', bridge: 15_000, points: [[-1.12, 54.62], [-1.23, 54.58], [-1.32, 54.57], [-1.5, 54.5], [-1.7, 54.53], [-2.0, 54.6]] },
  { name: 'Tyne', bridge: 200_000, points: [[-1.42, 55.01], [-1.6, 54.97], [-1.8, 54.96], [-2.1, 54.97], [-2.4, 54.95]] },
  { name: 'Tweed', bridge: 100_000, points: [[-2.0, 55.77], [-2.2, 55.68], [-2.5, 55.62], [-2.8, 55.6], [-3.1, 55.62]] },
  { name: 'Menai Strait', bridge: 500_000, points: [[-4.4, 53.08], [-4.25, 53.17], [-4.13, 53.23], [-4.0, 53.3]] },
  { name: 'Firth of Forth', bridge: 2_000_000, points: [[-2.6, 56.06], [-3.0, 56.02], [-3.3, 56.0], [-3.55, 56.02], [-3.72, 56.07]] },
  { name: 'Forth', bridge: 15_000, points: [[-3.72, 56.07], [-3.94, 56.12], [-4.2, 56.15]] },
  { name: 'Tay', bridge: 400_000, points: [[-2.75, 56.45], [-2.97, 56.45], [-3.2, 56.38], [-3.43, 56.4], [-3.6, 56.5], [-4.0, 56.6]] },
  { name: 'Clyde', bridge: 40_000, points: [[-4.85, 55.95], [-4.75, 55.955], [-4.55, 55.93], [-4.4, 55.9], [-4.25, 55.86], [-4.1, 55.82], [-3.9, 55.72], [-3.75, 55.6]] },
];

/**
 * The open estuaries and firths no railway of 1848 to 1914 was carried over,
 * at the places it might be tried. The Severn is passable above Cardiff by
 * the tunnel, and the Forth and the Tay by their bridges.
 */
export const BRITISH_STRAITS: { name: string; points: [number, number][] }[] = [
  { name: 'The Bristol Channel', points: [[-5.2, 51.35], [-3.1, 51.32], [-2.85, 51.5]] },
  { name: 'The Thames Estuary', points: [[0.42, 51.46], [0.6, 51.5], [1.2, 51.47], [2, 51.5]] },
  { name: 'The Humber', points: [[-0.4, 53.71], [-0.3, 53.71], [-0.05, 53.62], [0.2, 53.55]] },
  { name: 'The Moray Firth', points: [[-4.1, 57.55], [-3.3, 57.75], [-2.5, 57.9]] },
  { name: 'The Solway Firth', points: [[-3.9, 54.75], [-3.4, 54.87], [-3.25, 54.93]] },
  { name: 'Morecambe Bay', points: [[-3.6, 54.03], [-3.15, 54.05], [-3, 54.06]] },
];
