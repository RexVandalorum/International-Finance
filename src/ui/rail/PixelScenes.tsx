import type { ReactNode } from 'react';

// Little pictures for big news, drawn by scripts/event-art.py in the same
// early-2000s pixel manner as the Spending tiles: a 96 × 56 grid, a muted
// palette, dithered seams, no smoothing. Inlined so the single-file build
// carries them.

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

/** One scene, drawn at whatever size its box gives it. */
export function PixelScene({ scene, label }: { scene: SceneId; label: string }): ReactNode {
  return <img className="pixel-scene" src={ART[scene]} alt={label} width={PIX_W} height={PIX_H} />;
}
