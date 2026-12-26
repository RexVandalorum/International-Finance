import { PORTRAIT_CATALOG, pickCatalogFace, portraitAgeAt, type CatalogAge } from './portraitCatalog';
import { readPaintedPortrait, type PaintedPortrait, type PaintedSitter } from './portraitDesign';
import { drawOrigin, ORIGINS, originOfName, scenarioStart, unitHash, type Origin } from './peopleOrigins';
import type { Identity } from './officerNames';
import type { Executive } from './executives';
import type { RailGameState, NewsFrom } from './railGame';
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
  const age: CatalogAge | undefined = post==='attorney' && id==='nassau' ? 'young' : (post==='detective' && id==='captain') || (post==='manager' && id==='bookkeeper') ? 'mature' : undefined;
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

/** Snapshot the active contact when a report is generated, never when it is displayed. */
export function reporterPortrait(state: RailGameState, from: NewsFrom): PaintedPortrait | undefined {
  if (from==='broker' || from==='guards') return undefined;
  const id=from==='lobby' ? state.lobbyHire : state.agents?.[from];
  return id ? agentRosterPortrait(state,from,id) : undefined;
}

/** Faces already in use; existing employees and legacy identities are never reassigned. */
export function occupiedOfficerFaces(state: RailGameState): Set<PaintedSitter> {
  const used = new Set<PaintedSitter>();
  const add = (p?: PaintedPortrait) => { if (p) used.add(p.sitter); };
  add(readPaintedPortrait(state.player?.portrait?.painted));
  for (const post of ['press','detective','wire','attorney','manager','lobby'] as const) add(reporterPortrait(state,post));
  for (const c of Object.values(state.companies)) for (const e of Object.values(c.execs ?? {})) if (e) add(officerPortrait(e));
  for (const h of [...(state.industries ?? []), ...(state.industryCos ?? []), ...(state.shippingLines ?? [])]) for (const e of Object.values(h.officers ?? {})) if (e) add(officerPortrait(e));
  return used;
}

/** Best effort within the age cohort and the faces his origin may wear. Preserve all finishes and every non-visual field.
 * Exhaustion repeats the preferred face rather than changing age or origin, or blocking recruitment. */
export function distinctOfficerFace(e: Executive, used: Set<PaintedSitter>): Executive {
  const p=readPaintedPortrait(e.portrait);
  if (!p || e.self) return e;
  let sitter=p.sitter;
  if (used.has(sitter)) {
    const age=portraitAgeAt(e.age ?? 45,0), fits=faces(originOfName(e.name));
    const pool=PORTRAIT_CATALOG.filter(s=>s.gender==='male' && s.age===age && !!s.ancestry && fits.includes(s.ancestry));
    const start=pool.findIndex(s=>s.id===sitter);
    for (let i=1;i<=pool.length;i++) {
      const id=pool[(Math.max(0,start)+i)%pool.length]!.id;
      if (!used.has(id)) { sitter=id; break; }
    }
  }
  used.add(sitter);
  return sitter===p.sitter ? e : {...e,portrait:{...p,sitter}};
}
export function distinctOfficerOffers(state: RailGameState, offers: Executive[]): Executive[] {
  const used=occupiedOfficerFaces(state);
  return offers.map(e=>distinctOfficerFace(e,used));
}
