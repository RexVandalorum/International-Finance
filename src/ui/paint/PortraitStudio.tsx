import { COLLARS, HAIR_COLORS, HAIRS, HATS, WHISKERS, type Portrait, type PortraitPrint } from '../../sim/rail/player';
import { HISTORICAL_PHOTOS } from './photos';
import { readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { PaintedPortraitControls } from './PaintedPortraitControls';
import type { ComponentProps } from 'react';

/** A portrait as a short code to copy, without a photograph of your own, which is too long to pass about. */
export const portraitCode = (p: Portrait) => btoa(unescape(encodeURIComponent(JSON.stringify({ ...p, photo: undefined }))));

/** How a print was set, from a code, keeping only what is in range. */
export function readPrint(v: unknown): PortraitPrint | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const f = v as Record<string, unknown>;
  return {
    tone: typeof f.tone === 'number' && f.tone >= 0 && f.tone <= 1 ? f.tone : undefined,
    oval: typeof f.oval === 'boolean' ? f.oval : undefined,
    mirror: typeof f.mirror === 'boolean' ? f.mirror : undefined,
  };
}

export function readCode(code: string, fallback: Portrait): Portrait | null {
  try {
    const v = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (!v || typeof v !== 'object') return null;
    const pick = <T,>(x: unknown, ok: readonly T[], d: T) => (ok.includes(x as T) ? (x as T) : d);
    const painted = readPaintedPortrait(v.painted);
    return {
      painted,
      face: pick(v.face, [0, 1, 2] as const, fallback.face),
      skin: pick(v.skin, [0, 1, 2] as const, fallback.skin),
      hair: pick(v.hair, HAIRS, fallback.hair),
      hairColor: pick(v.hairColor, HAIR_COLORS, fallback.hairColor),
      whiskers: pick(v.whiskers, WHISKERS, fallback.whiskers),
      hat: pick(v.hat, HATS, fallback.hat),
      collar: pick(v.collar, COLLARS, fallback.collar),
      tune: v.tune && typeof v.tune === 'object' ? v.tune : undefined,
      sitter: !painted && typeof v.sitter === 'string' && HISTORICAL_PHOTOS[v.sitter] ? v.sitter : undefined,
      print: readPrint(v.print),
      photo: painted ? undefined : fallback.photo,
    };
  } catch {
    return null;
  }
}

// Existing save/code readers remain available. New characters use only the painted catalog.
export function PortraitStudio(props: ComponentProps<typeof PaintedPortraitControls>) {
  return <PaintedPortraitControls {...props} />;
}
