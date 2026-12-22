import { readPaintedPortrait } from '../../sim/rail/portraitDesign';

const files = import.meta.glob<string>('../../assets/portraits/painted/*.webp', { eager: true, query: '?inline', import: 'default' });
const assets = Object.fromEntries(Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf('/') + 1, -5), src]));

/** Do not construct a URL from unchecked save fields. Fall back if an asset is missing. */
export function paintedLayers(value: unknown) {
  const design = readPaintedPortrait(value);
  if (!design) return undefined;
  const sitter = assets['sitter-' + design.sitter];
  const backdrop = assets['background-' + design.backdrop];
  const ornament = design.version >= 2 && design.ornament !== 'none' ? assets['ornament-' + design.ornament] : undefined;
  const hair=design.version===4 && design.grooming ? assets['hair-'+design.grooming.hair] : undefined;
  const beard=design.version===4 && design.grooming ? assets['beard-'+design.grooming.beard] : undefined;
  return sitter && backdrop ? { design, sitter, backdrop, ornament, hair, beard } : undefined;
}


