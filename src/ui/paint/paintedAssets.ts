import { readPaintedPortrait } from '../../sim/rail/portraitDesign';
import { ornamentPosition } from '../../sim/rail/portraitOrnaments';

const files = import.meta.glob<string>('../../assets/portraits/painted/*.webp', { eager: true, import: 'default' });
const assets = Object.fromEntries(Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -5), src]));

/** Do not construct a URL from unchecked save fields. Fall back if an asset is missing. */
export function paintedLayers(value: unknown) {
  const design = readPaintedPortrait(value);
  if (!design) return undefined;
  const sitter = assets['sitter-' + design.sitter];
  const backdrop = assets['background-' + design.backdrop];
  const ornament = design.version === 2 && design.ornament !== 'none' ? assets['ornament-' + design.ornament] : undefined;
  return sitter && backdrop ? { design, sitter, backdrop, ornament, ornamentPosition: ornament ? ornamentPosition(design) : undefined } : undefined;
}
