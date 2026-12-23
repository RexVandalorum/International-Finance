import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { randomPaintedPortrait, type PortraitRole, type PortraitGenerationOptions } from '../../sim/rail/portraitDesign';
import { generateCatalogPortrait, type CatalogFilters } from '../../sim/rail/portraitCatalog';
import { Likeness } from './Likeness';

/** For agents, company officers and other fictional NPCs. Pass the game's
 * stable seed and an immutable namespaced person ID, not a display name. */
export function GeneratedCharacterPortrait({ seed, characterId, role = 'npc', generation, catalogFilters, size = 64, label, mount = true }: {
  seed: number | string; characterId: string; role?: PortraitRole; generation?: PortraitGenerationOptions; catalogFilters?: CatalogFilters; size?: number; label?: string; mount?: boolean;
}) {
  const painted = catalogFilters ? generateCatalogPortrait(seed, characterId, role, catalogFilters) : randomPaintedPortrait(seed, characterId, role, generation);
  if (!painted) return <span className="quiet small" aria-label={label ?? 'Portrait unavailable'}>No portrait</span>;
  return <Likeness p={{ ...DEFAULT_PORTRAIT, painted }} size={size} label={label} mount={mount} />;
}

