// Paints a map style away from the page, so the map can still be dragged and
// clicked while the picture is made.
import { paintMap, type PaintInput, type PaintStyle } from './mapPaint';

self.onmessage = async (e: MessageEvent<{ id: number; style: PaintStyle; input: PaintInput }>) => {
  const { id, style, input } = e.data;
  let blob: Blob | null = null;
  try {
    blob = await paintMap(style, input);
  } catch {
    // The page paints it instead.
  }
  self.postMessage({ id, blob });
};
