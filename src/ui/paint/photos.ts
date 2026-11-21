import carnegie from '../../assets/portraits/carnegie.jpg?inline';
import gould from '../../assets/portraits/gould.jpg?inline';
import morgan from '../../assets/portraits/morgan.jpg?inline';
import vanderbilt from '../../assets/portraits/vanderbilt.jpg?inline';

// Photographs of the barons, from public-domain originals: cropped to head
// and shoulders, in greys, and small enough to travel inside the game.
// Morgan and Carnegie wait here for the scenarios that bring them in.

export const HISTORICAL_PHOTOS: Record<string, string> = { gould, vanderbilt, morgan, carnegie };

/** Shrink a photograph the player gives to a small JPEG, so it fits in a saved game. */
export async function shrinkPhoto(file: Blob, longest = 360): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => fail(new Error('The picture would not load.'));
      i.src = url;
    });
    const k = Math.min(1, longest / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k);
    c.height = Math.round(im.height * k);
    c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
