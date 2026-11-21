import type { Portrait, PortraitFit } from '../../sim/rail/player';
import { DONORS } from './donors';
import { compose, DEFAULT_FINISH, H, print, W, type FitDonor, type FitShape } from './fit';

// Between the photofit and the page: load the donors once, in greys, and
// keep every finished print so the same face is put together only once.

let donors: Promise<Map<string, FitDonor>> | null = null;

function loadDonors(): Promise<Map<string, FitDonor>> {
  donors ??= Promise.all(DONORS.map((d) => new Promise<FitDonor>((ok, fail) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(im, 0, 0, W, H);
      const px = g.getImageData(0, 0, W, H).data;
      const data = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) data[i] = (0.299 * px[i * 4]! + 0.587 * px[i * 4 + 1]! + 0.114 * px[i * 4 + 2]!) / 255;
      ok({ id: d.id, img: { data }, points: d.points });
    };
    im.onerror = () => fail(new Error(`The photograph of ${d.name} would not load.`));
    im.src = d.src;
  }))).then((list) => new Map(list.map((d) => [d.id, d])));
  return donors;
}

/** The sliders of the studio that move the face. */
export const shapeOf = (p: Portrait): FitShape => {
  const t = p.tune ?? {};
  return { faceWidth: t.faceWidth, faceLength: t.faceLength, jaw: t.jaw, chin: t.chin, eyeSpacing: t.eyeSpacing, browHeight: t.browHeight, noseLength: t.noseLength, noseWidth: t.noseWidth, mouthWidth: t.mouthWidth };
};

export const fitKey = (fit: PortraitFit, shape: FitShape) => JSON.stringify([fit, shape]);

const done = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

/** The finished print as a data URI. Made one at a time, with a breath between, so the page stays live. */
export function photofitUrl(fit: PortraitFit, shape: FitShape): Promise<string> {
  const key = fitKey(fit, shape);
  const hit = done.get(key);
  if (hit) return hit;
  const job = queue.then(() => new Promise<void>((r) => setTimeout(r, 0))).then(async () => {
    const grey = compose(await loadDonors(), { face: fit.face, hair: fit.hair, whiskers: fit.whiskers, coat: fit.coat, shape });
    const rgba = print(grey, { tone: fit.tone ?? DEFAULT_FINISH.tone, grain: fit.grain ?? DEFAULT_FINISH.grain, oval: fit.oval ?? DEFAULT_FINISH.oval, seed: 1 });
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), W, H), 0, 0);
    return c.toDataURL('image/jpeg', 0.9);
  });
  queue = job.catch(() => undefined);
  if (done.size > 60) done.delete(done.keys().next().value!);
  done.set(key, job);
  job.catch(() => done.delete(key));
  return job;
}
