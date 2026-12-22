import { pickCatalogFace, portraitAgeAt, type CatalogAge } from './portraitCatalog';
import { readPaintedPortrait, type PaintedPortrait } from './portraitDesign';
import { drawOrigin, ORIGINS, originOfName, scenarioStart, unitHash, type Origin } from './peopleOrigins';
import type { Identity } from './officerNames';
import type { Executive } from './executives';
import type { RailGameState } from './railGame';
import type { AgentKind } from './agents';

// Faces for the men you hire. Each face is picked from the portraits whose
// ancestry fits the man's origin, the same origin his name came from, so the
// name and the face agree. Current staff are described as men. Organization
// options depict a fictional representative.
type AgentPost = AgentKind | 'lobby';
const faces = (origin: Origin) => ORIGINS[origin].faces;
/** The first sitters, frozen for fallbacks that must not change when portraits are added. */
const FIRST_EDITION = 60;

/** The face of a man on an agent roster, fixed for the whole game. */
export function agentRosterPortrait(game: Pick<RailGameState,'seed'|'scenarioId'>, post: AgentPost, id: string): PaintedPortrait | undefined {
  if (post==='lobby' && ['ward','weed'].includes(id)) return undefined;
  const age: CatalogAge | undefined = post==='attorney' && id==='nassau' ? 'young' : post==='detective' && id==='captain' ? 'mature' : undefined;
  const key = JSON.stringify(['agent-roster-v2',game.scenarioId,post,id]);
  // Named lobbyists keep the origin of their names; the unnamed agents are drawn from the scenario as it opens.
  const origin = post==='lobby' ? originOfName(id, game.scenarioId) : drawOrigin(game.scenarioId, scenarioStart(game.scenarioId), unitHash(`${game.seed}|${key}`));
  return pickCatalogFace(game.seed, key, 'agent', { gender:'male', age, ancestries: faces(origin) }, 0, FIRST_EDITION);
}

/** A new officer's face, saved on his record. Persist the complete design; no simulation RNG calls. */
export function newOfficerPortrait(scenarioId: string, who: Identity, age: number): PaintedPortrait | undefined {
  return pickCatalogFace(scenarioId, JSON.stringify(['officer-v2',who.faceKey]), 'officer', { gender:'male', age: portraitAgeAt(age,0), ancestries: faces(who.origin) }, who.slot);
}

/**
 * An officer's face. Officers made before faces were saved get a stable one
 * from their name and record, never from their current age or the date.
 * Self-held offices are not NPCs.
 */
export function officerPortrait(e: Executive, scenarioId = ''): PaintedPortrait | undefined {
  if(e.self) return undefined;
  return readPaintedPortrait(e.portrait) ?? pickCatalogFace('legacy-officer-v2', JSON.stringify([e.name,e.hired,e.post]), 'officer',
    { gender:'male', ancestries: faces(originOfName(e.name, scenarioId)) }, 0, FIRST_EDITION);
}
