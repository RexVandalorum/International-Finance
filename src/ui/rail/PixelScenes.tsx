import type { ReactNode } from 'react';

// Painted scenes for big news, inlined so the single-file build works offline.

export type SceneId =
  | 'charter' | 'won' | 'lost' | 'opened' | 'panic' | 'strike' | 'wreck' | 'court' | 'election' | 'defected'
  | 'wedding' | 'birth' | 'mansion' | 'jail' | 'warrant' | 'hearing' | 'shot' | 'margin' | 'fortune' | 'richest'
  | 'papers' | 'bribe' | 'fraud' | 'absconded' | 'mine' | 'pinkertons';

export const PAINTED_W = 1152;
export const PAINTED_H = 672;
const files = import.meta.glob<string>('../../assets/events/*.webp', { eager: true, query: '?inline', import: 'default' });
const ART: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -5), src]),
);

export function PixelScene({ scene, label }: { scene: SceneId; label: string }): ReactNode {
  return <img className="pixel-scene painted-scene" src={ART[scene]} alt={label} width={PAINTED_W} height={PAINTED_H} />;
}
