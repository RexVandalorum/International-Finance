import type { City } from '../../sim/rail/types';

/** What a city is known for, as the map marks it. */
export type CityMark = 'oil' | 'coal' | 'iron' | 'lumber' | 'salt' | 'stockyards' | 'manufactures' | 'port' | 'grain' | 'livestock' | 'phosphate' | 'tobacco' | 'resort';

/** The most marks one city carries, so the busiest places stay readable. */
export const MAX_MARKS = 3;

export const MARK_LABEL: Record<CityMark, string> = {
  oil: 'Oil wells', coal: 'Coal mines', iron: 'Iron works', lumber: 'Lumber', salt: 'Salt works', stockyards: 'Stockyards',
  manufactures: 'Mills and manufactories', port: 'Port', grain: 'Grain', livestock: 'Livestock', phosphate: 'Phosphate works', tobacco: 'Tobacco factories', resort: 'Resort hotels',
};

/**
 * Fill for each mark's disc. The two new marks take the map's own inks, so
 * they follow whichever look is chosen: manufactures in printer's ink, ports
 * in the colour of the shore.
 */
export const MARK_COLOR: Record<CityMark, string> = {
  oil: '#1f1a14', coal: '#3b3b3b', iron: '#c2501e', lumber: '#2f8a3a', salt: '#2f86b8', stockyards: '#9a5a22',
  manufactures: 'var(--ink)', port: 'var(--shore)', grain: '#d39a12', livestock: '#9a5a22', phosphate: '#7d6b52', tobacco: '#8a5a1c', resort: '#d0587e',
};

const HORNS = 'M-4.5-3.5c1 2 2.5 2 3 1.5h3c.5.5 2 .5 3-1.5M-1.5-2v4.5l1.5 1.5 1.5-1.5V-2';

/** Each mark drawn on a 10 by 10 grid centred on 0,0, in strokes. */
export const MARK_GLYPH: Record<CityMark, string> = {
  oil: 'M0-4.5L-3 4.5M0-4.5L3 4.5M-2 1.5h4M-1.2-1.5h2.4M-3.5 4.5h7',
  coal: 'M-4 2.5l1.5-4 3-1.5 3 2 .5 3.5-3 1.5z',
  iron: 'M-4.5-2h9l-2 2h-1.5v2.5h2.5v2h-7v-2h2.5V0H-3z',
  lumber: 'M0-5l-4 6h2.2l-2.2 3h8l-2.2-3H4zM0 4v1.5',
  salt: 'M-3-3h6v6h-6zM-3-3l3-1.6 3 1.6',
  stockyards: HORNS,
  // A mill with a sawtooth roof and a tall chimney.
  manufactures: 'M-4.5 4V0l3-2v2l3-2v2l2.5-1.7V-4.5h1.5V4z',
  // An anchor: ring, stock, shank and flukes.
  port: 'M-1.1-4.3a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0-2.2 0M0-3.2v7.7M-2.2-1.4h4.4M-4 1.6c.5 2.2 2 3 4 3s3.5-.8 4-3',
  grain: 'M0 5V-4.5M0-1l-2.2-2M0-1l2.2-2M0 1.6l-2.2-2M0 1.6l2.2-2M0-3.5l-1.6-1.6M0-3.5l1.6-1.6',
  livestock: HORNS,
  // A pick over a heap of rock.
  phosphate: 'M-3.5-3.5c2.5-1.2 5-.6 7 1M.3-3.6L-2.6 1.6M-4.5 4.4l2.2-2.4 2 1.2 2-2.2 2.8 3.4z',
  // A broad leaf and its veins.
  tobacco: 'M0 5V-4.6M0-4.6c-3.6 2-4 5.4 0 7.6c4-2.2 3.6-5.6 0-7.6M0-.6l-2-1.6M0-.6l2-1.6M0 1.6l-2.2-1.6M0 1.6l2.2-1.6',
  // A palm.
  resort: 'M-.6 5c.6-2.6 1-5 .4-7.4M-.2-2.4c-1.6-1.8-3-1.6-4.2-.2M-.2-2.4c-.8-2-2.2-2.4-3.4-2M-.2-2.4c.8-2 2.2-2.4 3.4-2M-.2-2.4c1.6-1.8 3-1.6 4.2-.2M-3.5 5h7',
};

/** Marks drawn filled rather than outlined. */
export const FILLED: ReadonlySet<CityMark> = new Set(['coal']);

/**
 * The yardstick for "a lot" of trade in a scenario: its busiest city's
 * merchandise. Britain in 1844 counts in smaller numbers than America in
 * 1865, so the marks are measured against each map's own leader.
 */
export function tradeScale(cities: readonly City[]): number {
  return Math.max(1, ...cities.map((c) => c.ships?.merchandise ?? 0));
}

/** A city counts as a manufacturing town above this share of the leader's merchandise. */
export const MANUFACTURES_SHARE = 0.12;
/** A sea or lake port counts as major above this share of the leader's merchandise in all its freight. */
export const PORT_SHARE = 0.1;
/** Or above this many people, whatever its freight. */
export const PORT_PEOPLE = 50_000;
/** A river port counts as major only at this size. */
export const RIVER_PORT_PEOPLE = 60_000;

/** Grain and livestock count above these shares (100 and 60 thousand tons against New York's 900 in 1865). */
export const GRAIN_SHARE = 100 / 900;
export const LIVESTOCK_SHARE = 60 / 900;

/** Works whose output is counted as merchandise but are not mills: they keep their own mark. */
const RAW_WORKS = new Set(['oil', 'lumber', 'salt', 'resort']);

function freight(c: City): number {
  const s = c.ships ?? {};
  return (s.merchandise ?? 0) + (s.coal ?? 0) + (s.iron ?? 0) + (s.grain ?? 0) + (s.livestock ?? 0);
}

export function isManufacturing(c: City, scale: number): boolean {
  if (c.industry && RAW_WORKS.has(c.industry)) return false;
  return (c.ships?.merchandise ?? 0) >= scale * MANUFACTURES_SHARE;
}

export function isMajorPort(c: City, scale: number): boolean {
  if (c.port === 'sea' || c.port === 'lake') return freight(c) >= scale * PORT_SHARE || c.population >= PORT_PEOPLE;
  // A river port on open water to the sea or the Mississippi: Pittsburgh, Cincinnati, St. Louis.
  if (c.port === 'river') return !!c.water && c.water !== 'canal' && c.population >= RIVER_PORT_PEOPLE;
  return false;
}

/**
 * What the map marks a city for, most telling first, at most three: its
 * works, its mills, its harbour, then the grain and livestock it ships.
 */
export function marksOf(c: City, scale: number): CityMark[] {
  const out: CityMark[] = [];
  if (c.industry === 'mills') out.push('manufactures');
  else if (c.industry) out.push(c.industry);
  if (!out.includes('manufactures') && isManufacturing(c, scale)) out.push('manufactures');
  if (isMajorPort(c, scale)) out.push('port');
  if ((c.ships?.grain ?? 0) >= scale * GRAIN_SHARE) out.push('grain');
  if ((c.ships?.livestock ?? 0) >= scale * LIVESTOCK_SHARE && c.industry !== 'stockyards') out.push('livestock');
  return out.slice(0, MAX_MARKS);
}

/** The words for a mark on one city, for its tooltip. */
export function markTitle(c: City, k: CityMark): string {
  if (k === 'port') return `${c.name}, ${c.port === 'sea' ? 'seaport' : c.port === 'lake' ? 'lake port' : 'river port'}`;
  return `${c.name}, ${MARK_LABEL[k].toLowerCase()}`;
}
