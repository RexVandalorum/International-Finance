// Photographs for the plungers. A man of history wears his own photograph,
// plungers/<key>.jpg, when there is one (or his photograph in the barons'
// gallery, where the figure names it). An invented man wears one of the
// strangers, plungers/stranger-*.jpg, and so does a man of history of whom no
// picture survives. No plunger ever wears a face that a baron in this game
// wears, or that you wear, and no two plungers on the Street share one: when
// there is no free face, he is shown by his initials.

import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { figureOf } from '../../sim/rail/plungerCharacter';
import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import type { Speculator } from '../../sim/rail/speculators';
import { baronSitter } from './BaronPortrait';
import { HISTORICAL_PHOTOS } from './photos';

const files = import.meta.glob<string>('../../assets/portraits/plungers/*.jpg', { eager: true, query: '?inline', import: 'default' });
const byName: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -4), src]));

/** The strangers, in a fixed order. */
export const STRANGERS: string[] = Object.keys(byName).filter((k) => k.startsWith('stranger-')).sort().map((k) => byName[k]!);
/** Men of history, by their key. */
export const NAMED_PLUNGERS: Record<string, string> = Object.fromEntries(Object.entries(byName).filter(([k]) => !k.startsWith('stranger-')));

/** Every face a baron in this game wears, and yours. */
export function baronFaces(game: RailGameState): Set<string> {
  const out = new Set<string>();
  const add = (src?: string) => { if (src) out.add(src); };
  for (const b of worldOf(game).scenario.barons) add(baronSitter(b.id).photo?.src);
  if (game.playingAs) add(baronSitter(game.playingAs).photo?.src);
  const me = game.player;
  if (me?.baron) add(baronSitter(me.baron).photo?.src);
  const p = me?.portrait ?? DEFAULT_PORTRAIT;
  add(p.photo?.src);
  if (p.sitter) add(HISTORICAL_PHOTOS[p.sitter]);
  return out;
}

/** Which photograph each plunger on the Street wears, by his id: none when there is no free face for him. */
export function plungerFaces(game: RailGameState, list: Speculator[] = game.speculators ?? []): Map<number, string | undefined> {
  const barred = baronFaces(game);
  const taken = new Set<string>();
  const out = new Map<number, string | undefined>();
  const men = [...list].sort((a, b) => a.id - b.id);
  // History's men first: their faces are their own.
  for (const s of men) {
    const fig = s.note ? figureOf(s.name) : undefined;
    if (!fig) continue;
    const src = NAMED_PLUNGERS[fig.key] ?? (fig.photo ? HISTORICAL_PHOTOS[fig.photo] : undefined);
    if (!src || barred.has(src) || taken.has(src)) continue;
    taken.add(src);
    out.set(s.id, src);
  }
  // Then the strangers, the longest on the Street first, so a newcomer never takes an old face.
  const free = STRANGERS.filter((src) => !barred.has(src));
  for (const s of men) {
    if (out.has(s.id)) continue;
    let pick: string | undefined;
    if (free.length) {
      const start = (s.face ?? s.id * 7) % free.length;
      for (let k = 0; k < free.length && !pick; k++) {
        const src = free[(start + k) % free.length]!;
        if (!taken.has(src)) pick = src;
      }
    }
    if (pick) taken.add(pick);
    out.set(s.id, pick);
  }
  return out;
}
