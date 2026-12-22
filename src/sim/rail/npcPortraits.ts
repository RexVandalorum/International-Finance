import { generateCatalogPortrait, portraitAgeAt, type CatalogAge } from './portraitCatalog';
import { readPaintedPortrait, type PaintedPortrait } from './portraitDesign';
import type { Executive } from './executives';
import type { RailGameState } from './railGame';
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
