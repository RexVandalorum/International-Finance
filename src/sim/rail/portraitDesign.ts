// Versioned, cosmetic-only portrait selections. IDs are append-only; existing saves
// and NPC keys must continue to resolve to the same artwork.
export const PAINTED_SITTERS = [
  { id: '01', label: 'Young, dark hair, clean-shaven' },
  { id: '02', label: 'Mature, swept hair, sideburns' },
  { id: '03', label: 'Senior, white beard' },
  { id: '04', label: 'Mature, curled mustache' },
  { id: '05', label: 'Young, parted hair, clean-shaven' },
  { id: '06', label: 'Mature, auburn mustache' },
  { id: '07', label: 'Senior, white sideburns' },
  { id: '08', label: 'Mature, dark beard' },
  { id: '09', label: 'Young, short hair, clean-shaven' },
  { id: '10', label: 'Senior, grey beard' },
  { id: '11', label: 'Mature, broad face, bow tie' },
  { id: '12', label: 'Senior, grey goatee' },
] as const;
export const PAINTED_BACKDROPS = [
  { id: 'walnut', label: 'Walnut studio' },
  { id: 'slate', label: 'Slate studio' },
  { id: 'olive', label: 'Olive drapery' },
  { id: 'library', label: 'Library' },
  { id: 'works', label: 'Industrial office' },
  { id: 'boardroom', label: 'Boardroom' },
] as const;
export type PaintedSitter = typeof PAINTED_SITTERS[number]['id'];
export type PaintedBackdrop = typeof PAINTED_BACKDROPS[number]['id'];
export type PortraitRole = 'baron' | 'agent' | 'officer' | 'npc';
export interface PaintedPortrait {
  version: 1;
  sitter: PaintedSitter;
  backdrop: PaintedBackdrop;
  framing: 'bust' | 'close';
  mirror: boolean;
}
export const DEFAULT_PAINTED_PORTRAIT: PaintedPortrait = {
  version: 1, sitter: '01', backdrop: 'walnut', framing: 'bust', mirror: false,
};

export function readPaintedPortrait(value: unknown): PaintedPortrait | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const v = value as Record<string, unknown>;
  if (v.version !== 1 || !PAINTED_SITTERS.some(s => s.id === v.sitter)
    || !PAINTED_BACKDROPS.some(b => b.id === v.backdrop)
    || (v.framing !== 'bust' && v.framing !== 'close') || typeof v.mirror !== 'boolean') return undefined;
  return { version: 1, sitter: v.sitter as PaintedSitter, backdrop: v.backdrop as PaintedBackdrop, framing: v.framing, mirror: v.mirror };
}

// Freeze this v1 mapping even when future painted assets are appended. Keep the
// character key stable (not the name, job title or position in a list).
const V1_SITTER_IDS = ['01','02','03','04','05','06','07','08','09','10','11','12'] as const;
const V1_BACKDROPS: Record<PortraitRole, readonly PaintedBackdrop[]> = {
  baron: ['walnut','slate','olive','library','works','boardroom'],
  agent: ['walnut','slate','olive','library'],
  officer: ['walnut','slate','library','works','boardroom'],
  npc: ['walnut','slate','olive','library','works','boardroom'],
};
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
/** A pure cosmetic generator; never touches the simulation's random stream. */
export function randomPaintedPortrait(seed: number | string, characterKey: string, role: PortraitRole = 'npc'): PaintedPortrait {
  const key = JSON.stringify(['portrait-v1', seed, characterKey]);
  const choose = (field: string, length: number) => hash(key + ':' + field) % length;
  const backgrounds = V1_BACKDROPS[role];
  return {
    version: 1,
    sitter: V1_SITTER_IDS[choose('sitter', V1_SITTER_IDS.length)]!,
    backdrop: backgrounds[choose('backdrop', backgrounds.length)]!,
    framing: choose('framing', 2) ? 'bust' : 'close',
    mirror: !!choose('mirror', 2),
  };
}
