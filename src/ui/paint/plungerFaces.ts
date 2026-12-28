// Painted faces for the plungers. Every plunger, a man of history or one made
// up, wears one of the first painted sitters, always the same one for the
// same man. No plunger ever wears a face that a baron in this game wears, or
// that you wear, and no two plungers on the Street share one: when there is
// no free face, he is shown by his initials.

import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { catalogRevisionOne } from '../../sim/rail/portraitCatalog';
import { randomPaintedPortrait, readPaintedPortrait, type PaintedPortrait, type PaintedSitter } from '../../sim/rail/portraitDesign';
import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import type { Speculator } from '../../sim/rail/speculators';
import { baronSitter } from './BaronPortrait';

/** The painted sitters a plunger may wear, in a fixed order. */
export const PLUNGER_SITTERS: PaintedSitter[] = catalogRevisionOne({ gender: 'male' }).map((s) => s.id);

/** Every painted sitter a baron in this game wears, and yours. */
export function baronFaces(game: RailGameState): Set<PaintedSitter> {
  const out = new Set<PaintedSitter>();
  const add = (p?: PaintedPortrait) => { const d = readPaintedPortrait(p); if (d) out.add(d.sitter); };
  const scenarioId = worldOf(game).scenario.id;
  for (const b of worldOf(game).scenario.barons) add(baronSitter(b.id, scenarioId)?.painted);
  if (game.playingAs) add(baronSitter(game.playingAs, scenarioId)?.painted);
  const me = game.player;
  if (me?.baron) add(baronSitter(me.baron, scenarioId)?.painted);
  add((me?.portrait ?? DEFAULT_PORTRAIT).painted);
  return out;
}

/** Which painted face each plunger on the Street wears, by his id: none when there is no free face for him. */
export function plungerFaces(game: RailGameState, list: Speculator[] = game.speculators ?? []): Map<number, PaintedPortrait | undefined> {
  const barred = baronFaces(game);
  const free = PLUNGER_SITTERS.filter((id) => !barred.has(id));
  const taken = new Set<PaintedSitter>();
  const out = new Map<number, PaintedPortrait | undefined>();
  // The longest on the Street first, so a newcomer never takes an old face.
  for (const s of [...list].sort((a, b) => a.id - b.id)) {
    let pick: PaintedSitter | undefined;
    if (free.length) {
      const start = (s.face ?? s.id * 7) % free.length;
      for (let k = 0; k < free.length && !pick; k++) {
        const id = free[(start + k) % free.length]!;
        if (!taken.has(id)) pick = id;
      }
    }
    if (pick) taken.add(pick);
    out.set(s.id, pick ? { ...randomPaintedPortrait('plunger', s.name, 'npc', { version: 2 }), sitter: pick } : undefined);
  }
  return out;
}
