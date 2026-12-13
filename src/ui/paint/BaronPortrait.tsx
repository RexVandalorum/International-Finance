import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { BIOGRAPHIES } from '../rail/biographies';
import { Likeness } from './Likeness';
import { HISTORICAL_PHOTOS } from './photos';
import { madeBaronPhoto } from './strangers';

/** A baron of history: his photograph when we have one, or else the drawn face nearest his look. */
export function baronSitter(id: string): Portrait {
  const base = BARON_PORTRAITS[id] ?? DEFAULT_PORTRAIT;
  const photo = BIOGRAPHIES.find((b) => b.id === id)?.photo ?? HISTORICAL_PHOTOS[id] ?? madeBaronPhoto(id);
  return photo ? { ...base, photo: { src: photo, zoom: 1, x: 0, y: 0 } } : base;
}

export function BaronPortrait({ id, size = 110, label, mount = true }: { id: string; size?: number; label?: string; mount?: boolean }) {
  return <Likeness p={baronSitter(id)} size={size} label={label} mount={mount} />;
}
