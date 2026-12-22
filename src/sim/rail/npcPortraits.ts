import { generateCatalogPortrait, portraitAgeAt, catalogRevisionOne, type CatalogAge } from './portraitCatalog';
import { readPaintedPortrait, type PaintedPortrait, type PaintedSitter } from './portraitDesign';
import type { Executive } from './executives';
import type { RailGameState, NewsFrom } from './railGame';
import type { AgentKind } from './agents';
// Current staff are described as men. Organization options depict fictional representatives.
type AgentPost = AgentKind | 'lobby';
export function agentRosterPortrait(game: Pick<RailGameState,'seed'|'scenarioId'>, post: AgentPost, id: string): PaintedPortrait | undefined {
  if (post==='lobby' && ['ward','weed'].includes(id)) return undefined;
  const age: CatalogAge | undefined = post==='attorney' && id==='nassau' ? 'young' : post==='detective' && id==='captain' ? 'mature' : undefined;
  return generateCatalogPortrait(game.seed,JSON.stringify(['agent-roster-v1',game.scenarioId,post,id]),'agent',{gender:'male',age});
}
// The existing candidate key includes campaign seed, employer, post, year and index.
// Persist the complete design; no simulation RNG calls.
export function newOfficerPortrait(scenarioId: string, key: string, age: number): PaintedPortrait | undefined {
  return generateCatalogPortrait(scenarioId,JSON.stringify(['officer-v1',key]),'officer',{gender:'male',age:portraitAgeAt(age,0)});
}
// Legacy saves have no candidate key. Stable fallback from saved identity fields,
// not current age or current date. Self-held offices are not NPCs.
export function officerPortrait(e: Executive): PaintedPortrait | undefined {
  if(e.self) return undefined;
  return readPaintedPortrait(e.portrait) ?? generateCatalogPortrait('legacy-officer-v1',JSON.stringify([e.name,e.hired,e.post]),'officer',{gender:'male'});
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
  for (const post of ['press','detective','wire','attorney','lobby'] as const) add(reporterPortrait(state,post));
  for (const c of Object.values(state.companies)) for (const e of Object.values(c.execs ?? {})) if (e) add(officerPortrait(e));
  for (const h of [...(state.industries ?? []), ...(state.shippingLines ?? [])]) for (const e of Object.values(h.officers ?? {})) if (e) add(officerPortrait(e));
  return used;
}

/** Best effort within the age cohort. Preserve all finishes and every non-visual field.
 * Exhaustion repeats the preferred face rather than changing age or blocking recruitment. */
export function distinctOfficerFace(e: Executive, used: Set<PaintedSitter>): Executive {
  const p=readPaintedPortrait(e.portrait);
  if (!p || e.self) return e;
  let sitter=p.sitter;
  if (used.has(sitter)) {
    const pool=catalogRevisionOne({gender:'male',age:portraitAgeAt(e.age ?? 45,0)});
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
