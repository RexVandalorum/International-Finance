import type { Bank } from '../mapShapes';

type Pt = [number, number];

/** What one of the world maps draws: the same tables as geography.ts, with the banks its river towns stand on. */
export interface WorldGeography {
  bounds: { west: number; east: number; south: number; north: number };
  /**
   * How much larger than the usual map this one is drawn: its land is spread
   * over this many times the width, so its towns stand further apart, while
   * names, marks and track keep the size they have on every other map.
   */
  scale?: number;
  seas: { name: string; points: Pt[]; holes?: Pt[][]; label?: Pt }[];
  lakes: { name: string; points: Pt[]; label?: Pt }[];
  mountains: { name: string; points: Pt[]; label?: Pt; rotate?: number }[];
  prairie: Pt[];
  woods: Pt[];
  minor: { name: string; points: Pt[]; wide?: boolean }[];
  lines: Pt[][];
  names: { name: string; at: Pt }[];
  quiet: { name: string; at: Pt }[];
  /** Pieces of a state cut off from its name by water, a neighbor or a narrow place. */
  parts: { name: string; at: Pt }[];
  riverLabels: Record<string, [number, number, number]>;
  /** Town names moved off their neighbors where the towns stand close. */
  labels: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }>;
  terrain: { name: string; at: Pt; anchor: 'start' | 'middle' }[];
  banks: Record<string, Record<string, Bank>>;
}
