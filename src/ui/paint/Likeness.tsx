import type { Portrait } from '../../sim/rail/player';
import { sitterUrl } from './sitter';
import { HISTORICAL_PHOTOS } from './photos';
import { paintedLayers } from './paintedAssets';

/**
 * A likeness on a card mount, as a carte de visite: a photograph of your own, fitted as you set it; a
 * period photograph from the gallery, printed as you chose; or else the drawn face.
 */
export function Likeness({ p, size = 120, label, mount = true, illustration }: { illustration?: string; p: Portrait; size?: number; label?: string; mount?: boolean }) {
  const ph = illustration ? undefined : p.photo;
  const sitter = !illustration && !ph && p.sitter ? HISTORICAL_PHOTOS[p.sitter] : undefined;
  const painted = !ph && !sitter ? paintedLayers(p.painted) : undefined;
  const zoom = Math.max(1, Math.min(3, ph?.zoom || 1));
  const tone = Math.max(0, Math.min(1, p.print?.tone ?? 0.5));
  const oval = (ph || sitter) && p.print?.oval;
  const flip = p.print?.mirror ? ' scaleX(-1)' : '';
  const h = Math.round((size - (mount ? 10 : 0)) * 1.2);
  const style = { filter: `grayscale(1) sepia(${(0.15 + 0.6 * tone).toFixed(2)}) contrast(1.03)` };
  return (
    <span className={`likeness${mount ? ' mounted' : ''}${ph || sitter ? ' photo' : ''}${oval ? ' oval' : ''}`} style={{ width: size }}>
      <span className="likeness-window" style={{ height: h }}>
        {illustration ? <img src={illustration} alt={label ?? 'Painted likeness'} decoding="async" /> : ph
          ? <img src={ph.src} alt={label ?? 'Photograph'} style={{ ...style, transform: `translate(${-(ph.x || 0) * 50 * (zoom - 1)}%, ${-(ph.y || 0) * 50 * (zoom - 1)}%) scale(${zoom})${flip}` }} />
          : sitter
            ? <img src={sitter} alt={label ?? 'Portrait'} style={{ ...style, transform: flip || undefined }} />
            : painted ? <>
              <img className="painted-portrait-backdrop" src={painted.backdrop} alt="" aria-hidden="true" />
              <span className="painted-portrait-figure" style={{ transform: `scale(${painted.design.framing === 'close' ? 1.18 : 1}) scaleX(${painted.design.mirror ? -1 : 1})` }}>
                <img className="painted-portrait-sitter" decoding="async" loading={size <= 64 ? 'lazy' : 'eager'} src={painted.sitter} alt={label ?? 'Painted portrait'} />
                {painted.design.version === 2 && painted.design.fabric !== 'original' && <img className={`painted-portrait-fabric fabric-${painted.design.fabric}`} src={painted.sitter} alt="" aria-hidden="true" />}
                {painted.ornament && <img className="painted-portrait-ornament" src={painted.ornament} alt="" aria-hidden="true" />}
              </span>
            </> : <img src={sitterUrl(p, 240)} alt={label ?? 'Portrait'} />}
      </span>
    </span>
  );
}
