import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { BIOGRAPHIES } from '../rail/biographies';
import { Likeness } from './Likeness';
import { HISTORICAL_PHOTOS } from './photos';
import { madeBaronPhoto } from './strangers';

// Approved historical paintings are named by exact baron ID; never infer an identity from a generic face.
const paintings = import.meta.glob<string>('../../assets/portraits/historical-painted/*.webp', { eager:true, query:'?inline', import:'default' });
export function historicalBaronPainting(id: string) { return paintings[`../../assets/portraits/historical-painted/${id}.webp`]; }

/** A baron of history: his photograph when we have one, or else the drawn face nearest his look. */
export function baronSitter(id: string): Portrait {
  const base = BARON_PORTRAITS[id] ?? DEFAULT_PORTRAIT;
  const photo = BIOGRAPHIES.find((b) => b.id === id)?.photo ?? HISTORICAL_PHOTOS[id] ?? madeBaronPhoto(id);
  return photo ? { ...base, photo: { src: photo, zoom: 1, x: 0, y: 0 } } : base;
}

export function BaronPortrait({ id, size = 110, label, mount = true }: { id: string; size?: number; label?: string; mount?: boolean }) {
  return <Likeness illustration={historicalBaronPainting(id)} p={baronSitter(id)} size={size} label={label} mount={mount} />;
}
