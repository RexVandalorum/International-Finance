import { DEFAULT_PORTRAIT, type PlayerProfile } from '../../sim/rail/player';
import { BaronPortrait } from './BaronPortrait';
import { Likeness } from './Likeness';

/** The player's own face: the baron of history they play, or the likeness they made. */
export function PlayerPortrait({ me, scenarioId, size, mount = false }: { scenarioId?: string; me: Pick<PlayerProfile, 'baron' | 'portrait' | 'name'>; size: number; mount?: boolean }) {
  return (
    <span className="npc-portrait player-portrait">
      {me.baron ? <BaronPortrait scenarioId={scenarioId} id={me.baron} size={size} mount={mount} label={me.name} /> : <Likeness p={me.portrait ?? DEFAULT_PORTRAIT} size={size} mount={mount} label={me.name} />}
    </span>
  );
}
