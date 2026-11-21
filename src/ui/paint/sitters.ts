import type { Portrait } from '../../sim/rail/player';
import { HISTORICAL_PHOTOS } from './photos';

// The gallery a baron of your own making chooses his face from: period
// photographs of the men of the railroad age. A man who plays in the
// scenario is left out, so you never wear a rival's face.

export const SITTER_NAMES: Record<string, string> = {
  carnegie: 'Andrew Carnegie', cooke: 'Jay Cooke', crocker: 'Charles Crocker', drew: 'Daniel Drew', fisk: 'James Fisk',
  flagler: 'Henry Flagler', forbes: 'John Murray Forbes', 'george-gould': 'George J. Gould', gould: 'Jay Gould',
  harriman: 'Edward H. Harriman', hays: 'Charles M. Hays', hill: 'James J. Hill', holliday: 'Cyrus K. Holliday',
  hopkins: 'Mark Hopkins', huntington: 'Collis P. Huntington', kahn: 'Otto Kahn', lovett: 'Robert S. Lovett',
  morgan: 'J. P. Morgan', phelps: 'Timothy G. Phelps', pullman: 'George Pullman', scott: 'Thomas A. Scott',
  sproule: 'William Sproule', stanford: 'Leland Stanford', stilwell: 'Arthur Stilwell', vanderbilt: 'Cornelius Vanderbilt',
  villard: 'Henry Villard', westinghouse: 'George Westinghouse', 'wh-vanderbilt': 'William H. Vanderbilt',
};

/** The photographs you may sit as, leaving out the men in this scenario. */
export function gallery(exclude: Iterable<string> = []): { id: string; name: string; src: string }[] {
  const out = new Set(exclude);
  return Object.keys(HISTORICAL_PHOTOS)
    .filter((id) => !out.has(id))
    .map((id) => ({ id, name: SITTER_NAMES[id] ?? id, src: HISTORICAL_PHOTOS[id]! }))
    .sort((a, b) => a.name.split(' ').pop()!.localeCompare(b.name.split(' ').pop()!));
}

/** The photograph a portrait shows, if it shows one: your own, or one from the gallery. */
export function photoOf(p: Portrait): string | undefined {
  return p.photo?.src ?? (p.sitter ? HISTORICAL_PHOTOS[p.sitter] : undefined);
}
