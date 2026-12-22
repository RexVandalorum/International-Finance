import { DEFAULT_PORTRAIT } from '../../sim/rail/player';
import { randomPaintedPortrait, type PortraitRole } from '../../sim/rail/portraitDesign';
import { Likeness } from './Likeness';

/** For agents, company officers and other fictional NPCs. Pass the game's
 * stable seed and an immutable namespaced person ID, not a display name. */
export function GeneratedCharacterPortrait({ seed, characterId, role = 'npc', size = 64, label, mount = true }: {
  seed: number | string; characterId: string; role?: PortraitRole; size?: number; label?: string; mount?: boolean;
}) {
  return <Likeness p={{ ...DEFAULT_PORTRAIT, painted: randomPaintedPortrait(seed, characterId, role) }} size={size} label={label} mount={mount} />;
}
