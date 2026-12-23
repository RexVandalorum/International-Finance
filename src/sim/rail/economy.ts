import { abroadOf, cropOf as grainCrop } from './cycle';
import type { RailGameState } from './railGame';

// The country's farms and its trade with the world, as far as the commodity
// pits care: what each crop yields in a year, what goes abroad, and what comes
// in. The figures follow the record from the census and the Treasury's trade
// returns, rounded and drawn straight between the years given, and each
// growing crop has a harvest that is good or bad by the game's own dice. A big
// harvest lowers the price and swells the exports; a short one does the
// opposite. They want checking against the sources.

export type CropId = 'wheat' | 'corn' | 'oats' | 'cotton' | 'pork' | 'coffee' | 'sugar';

export interface Crop {
  id: CropId;
  /** The instrument on the Exchange it moves. */
  instrument: string;
  label: string;
  /** What the figures count. */
  unit: string;
  /** Grown here, so the harvest varies; the rest is bought abroad. */
  grown: boolean;
  production: [number, number][];
  exports: [number, number][];
  imports: [number, number][];
  /** Share of a year's trade in each month, January first. */
  season: number[];
}

const GRAIN_SEASON = [0.05, 0.04, 0.04, 0.06, 0.09, 0.09, 0.08, 0.1, 0.12, 0.13, 0.12, 0.08];
const EVEN = Array(12).fill(1 / 12) as number[];

export const CROPS: Crop[] = [
  { id: 'wheat', instrument: 'wheat', label: 'Wheat', unit: 'bushels', grown: true, season: GRAIN_SEASON,
    production: [[1865, 148e6], [1870, 236e6], [1875, 292e6], [1880, 499e6]], exports: [[1865, 18e6], [1870, 52e6], [1875, 72e6], [1880, 180e6]], imports: [[1865, 1e6], [1880, 1e6]] },
  { id: 'corn', instrument: 'corn', label: 'Corn', unit: 'bushels', grown: true, season: GRAIN_SEASON,
    production: [[1865, 704e6], [1870, 1094e6], [1875, 1321e6], [1880, 1717e6]], exports: [[1865, 10e6], [1870, 10e6], [1875, 50e6], [1880, 99e6]], imports: [[1865, 0], [1880, 0]] },
  { id: 'oats', instrument: 'oats', label: 'Oats', unit: 'bushels', grown: true, season: GRAIN_SEASON,
    production: [[1865, 225e6], [1870, 248e6], [1875, 354e6], [1880, 417e6]], exports: [[1865, 1e6], [1880, 1e6]], imports: [[1865, 0.5e6], [1880, 0.5e6]] },
  { id: 'cotton', instrument: 'cotton', label: 'Cotton', unit: 'bales', grown: true, season: [0.12, 0.11, 0.1, 0.08, 0.06, 0.04, 0.03, 0.03, 0.06, 0.11, 0.13, 0.13],
    production: [[1865, 2.1e6], [1870, 4.4e6], [1875, 4.6e6], [1880, 6.6e6], [1885, 6.6e6], [1890, 8.65e6], [1894, 9.9e6]], exports: [[1865, 1.5e6], [1870, 2.9e6], [1875, 3.0e6], [1880, 4.4e6], [1885, 4.3e6], [1890, 5.8e6], [1894, 7.0e6]], imports: [[1865, 0], [1880, 0]] },
  { id: 'pork', instrument: 'pork', label: 'Hog products', unit: 'pounds', grown: true, season: [0.13, 0.12, 0.1, 0.08, 0.07, 0.07, 0.07, 0.07, 0.07, 0.07, 0.1, 0.15],
    production: [[1865, 1500e6], [1870, 1800e6], [1875, 2500e6], [1880, 3500e6]], exports: [[1865, 100e6], [1870, 70e6], [1875, 400e6], [1880, 1000e6]], imports: [[1865, 0], [1880, 0]] },
  { id: 'coffee', instrument: 'coffee', label: 'Coffee', unit: 'pounds', grown: false, season: EVEN,
    production: [[1865, 0], [1880, 0]], exports: [[1865, 0], [1880, 0]], imports: [[1865, 140e6], [1866, 200e6], [1870, 235e6], [1875, 317e6], [1880, 446e6]] },
  { id: 'sugar', instrument: 'sugar', label: 'Sugar', unit: 'pounds', grown: false, season: EVEN,
    production: [[1865, 20e6], [1870, 160e6], [1875, 230e6], [1880, 270e6]], exports: [[1865, 0], [1880, 0]], imports: [[1865, 800e6], [1870, 1200e6], [1875, 1500e6], [1880, 1800e6]] },
];

export const cropOf = (instrument: string): Crop | undefined => CROPS.find((c) => c.instrument === instrument);

/** A value by year from a short table, drawn straight between the years and held flat past its ends. */
function along(table: [number, number][], year: number): number {
  if (year <= table[0]![0]) return table[0]![1];
  const last = table[table.length - 1]!;
  if (year >= last[0]) return last[1];
  const k = table.findIndex(([y]) => y > year);
  const [y0, v0] = table[k - 1]!;
  const [y1, v1] = table[k]!;
  return v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
}

/** A number near a standard normal, fixed for this game, crop and year. */
function dice(seed: number, what: string): number {
  let h = (seed ^ 0x5bd1e995) >>> 0;
  for (let k = 0; k < what.length; k++) h = Math.imul(h ^ what.charCodeAt(k), 16777619) >>> 0;
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    h ^= h >>> 15;
    h = Math.imul(h, 2246822519) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 3266489917) >>> 0;
    sum += (h >>> 0) / 2 ** 32;
  }
  return (sum - 2) * Math.sqrt(3);
}

/** The crop year a month belongs to: the harvest is in by September, and until then the trade lives on last year's. */
export function cropYear(year: number, month: number): number {
  return month >= 9 ? year : year - 1;
}

/** How the harvest of a crop year came out against an ordinary one: 1 is ordinary, 1.15 a bumper crop. */
export function harvest(state: Pick<RailGameState, 'seed' | 'year' | 'sandbox'>, crop: Crop, year: number): number {
  if (!crop.grown) return 1;
  const own = 1 + 0.08 * dice(state.seed, `${crop.id}|${year}`);
  // The grains ride the same western season the crop reports follow; the rest have their own.
  const h = crop.id === 'wheat' ? grainCrop(state.seed, year) : crop.id === 'corn' || crop.id === 'oats' ? 0.6 * grainCrop(state.seed, year) + 0.4 * own : own;
  return Math.max(0.7, Math.min(1.3, h));
}

/** What a big or short harvest does to the price: a tenth more grain, about a twentieth off the price. */
export function harvestPriceFactor(state: Pick<RailGameState, 'seed' | 'year' | 'month' | 'sandbox'>, instrument: string): number {
  const crop = cropOf(instrument);
  if (!crop?.grown) return 1;
  const h = harvest(state, crop, cropYear(state.year, state.month));
  return 1 - 0.5 * (h - 1);
}

export interface CropYear {
  year: number;
  harvest: number;
  production: number;
  exports: number;
  imports: number;
  /** What the country keeps for itself. */
  consumption: number;
}

/** A crop's year in figures, by the game's calendar. */
export function cropFigures(state: Pick<RailGameState, 'seed' | 'year' | 'month' | 'sandbox'>, crop: Crop, year: number): CropYear {
  const y = year - (state.sandbox?.shift ?? 0);
  const h = harvest(state, crop, year);
  const production = along(crop.production, y) * h;
  // A surplus goes abroad: exports swing far more than the harvest does.
  // Europe's own harvest decides how much of ours it wants.
  const abroad = crop.id === 'wheat' || crop.id === 'corn' ? abroadOf(state.seed, year) : 1;
  const exports = along(crop.exports, y) * Math.max(0.2, 1 + 2.5 * (h - 1)) * abroad;
  const imports = along(crop.imports, y) * (crop.grown ? Math.max(0.2, 1 - 2.5 * (h - 1)) : 1);
  return { year, harvest: h, production, exports, imports, consumption: Math.max(0, production + imports - exports) };
}

/** Tons of wheat and corn the country sent abroad in an ordinary year, by the record, before the harvests here and in Europe. */
export function exportTrend(state: Pick<RailGameState, 'year' | 'month' | 'sandbox'>): number {
  const y = state.year - (state.sandbox?.shift ?? 0) + (state.month - 1) / 12;
  const of = (id: CropId, pounds: number) => (along(CROPS.find((c) => c.id === id)!.exports, y) * pounds) / 2000;
  return of('wheat', 60) + of('corn', 56);
}

/** One month's exports and imports of a crop. */
export function cropMonth(state: Pick<RailGameState, 'seed' | 'year' | 'month' | 'sandbox'>, crop: Crop, year: number, month: number): { exports: number; imports: number } {
  const f = cropFigures(state, crop, cropYear(year, month));
  const w = crop.season[month - 1]!;
  return { exports: f.exports * w, imports: f.imports * w };
}

/** The current crop year's figures for every crop, for the Agriculture panel. */
export function agricultureNow(state: RailGameState): CropYear[] {
  const y = cropYear(state.year, state.month);
  return CROPS.map((c) => cropFigures(state, c, y));
}

