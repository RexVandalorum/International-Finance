import type { Portrait } from '../../sim/rail/player';
import { sitterUrl } from './sitter';

/**
 * A likeness on a card mount, as a carte de visite: the photograph when there is one, fitted as the
 * player set it, or else the drawn face.
 */
export function Likeness({ p, size = 120, label, mount = true }: { p: Portrait; size?: number; label?: string; mount?: boolean }) {
  const ph = p.photo;
  const zoom = Math.max(1, Math.min(3, ph?.zoom || 1));
  return (
    <span className={`likeness${mount ? ' mounted' : ''}${ph ? ' photo' : ''}`} style={{ width: size }}>
      <span className="likeness-window" style={{ height: Math.round((size - (mount ? 10 : 0)) * 1.2) }}>
        {ph
          ? <img src={ph.src} alt={label ?? 'Photograph'} style={{ transform: `translate(${-(ph.x || 0) * 50 * (zoom - 1)}%, ${-(ph.y || 0) * 50 * (zoom - 1)}%) scale(${zoom})` }} />
          : <img src={sitterUrl(p, 240)} alt={label ?? 'Portrait'} />}
      </span>
    </span>
  );
}
