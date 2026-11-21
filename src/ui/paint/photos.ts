// Photographs of the barons and the men of their day, from public-domain
// originals: cropped to head and shoulders, in greys, and small enough to
// travel inside the game. Each file is named by the figure's id, so a baron
// with a photograph here is shown from it.

const files = import.meta.glob<string>('../../assets/portraits/*.jpg', { eager: true, query: '?inline', import: 'default' });

export const HISTORICAL_PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -4), src]),
);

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
