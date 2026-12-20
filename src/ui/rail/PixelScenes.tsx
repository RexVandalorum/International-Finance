import type { ReactNode } from 'react';

// Little pictures for big news. G1 introduces painted scenes alongside the
// legacy 96 × 56 PNGs; the remaining scenes keep their original treatment.
// Both sets are inlined so the single-file build works offline.

export const PIX_W = 96;
export const PIX_H = 56;

export type SceneId =
  | 'charter' | 'won' | 'lost' | 'opened' | 'panic' | 'strike' | 'wreck' | 'court' | 'election' | 'defected'
  | 'wedding' | 'birth' | 'mansion' | 'jail' | 'warrant' | 'hearing' | 'shot' | 'margin' | 'fortune' | 'richest'
  | 'papers' | 'bribe' | 'fraud' | 'absconded' | 'mine' | 'pinkertons';

const files = import.meta.glob<string>('../../assets/events/*.png', { eager: true, query: '?inline', import: 'default' });

const ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -4), src]),
);

export const PAINTED_W = 1152;
export const PAINTED_H = 672;
const paintedFiles = import.meta.glob<string>('../../assets/events/*.webp', { eager: true, query: '?inline', import: 'default' });
const PAINTED: Record<string, string> = Object.fromEntries(
  Object.entries(paintedFiles).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -5), src]),
);

/** A painted scene takes priority if available; the legacy art stays as fallback. */
export function PixelScene({ scene, label }: { scene: SceneId; label: string }): ReactNode {
  const painted = PAINTED[scene];
  return <img className={painted ? 'pixel-scene painted-scene' : 'pixel-scene'} src={painted ?? ART[scene]} alt={label} width={painted ? PAINTED_W : PIX_W} height={painted ? PAINTED_H : PIX_H} />;
}
