import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { BIOGRAPHIES } from '../rail/biographies';
import { PaintedPortrait } from './PaintedPortrait';

/**
 * A baron of history as the painter sees him: from his photograph when there is one (a public-domain
 * likeness, coloured and painted in the game), or else from the kit of parts nearest his look.
 */
export function baronSitter(id: string): Portrait {
  const base = BARON_PORTRAITS[id] ?? DEFAULT_PORTRAIT;
  const photo = BIOGRAPHIES.find((b) => b.id === id)?.photo;
  return photo ? { ...base, photo: { src: photo, zoom: 1, x: 0, y: 0, face: { x: 0.5, y: 0.38, r: 0.24 }, colour: 0.85 } } : base;
}

export function BaronPortrait({ id, size = 110, label }: { id: string; size?: number; label?: string }) {
  return <PaintedPortrait p={baronSitter(id)} size={size} label={label} />;
}
