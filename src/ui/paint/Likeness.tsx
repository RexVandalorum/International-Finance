import type { Portrait } from '../../sim/rail/player';
import { generateCatalogPortrait } from '../../sim/rail/portraitCatalog';
import { paintedLayers } from './paintedAssets';
import { useStudioImage } from './studioImage';

/**
 * A likeness on a card mount, as a carte de visite: a painting, a photograph of your own fitted as you
 * set it, or a painted face. A likeness saved before painted faces (a drawn face or a gallery
 * photograph) is shown as a painted face kept steady by its label.
 */
export function Likeness({ p, size = 120, label, mount = true, illustration }: { illustration?: string; p: Portrait; size?: number; label?: string; mount?: boolean }) {
  const studio = useStudioImage(illustration ? undefined : p.studio);
  const ph = illustration || studio.src ? undefined : p.photo;
  const painted = illustration || ph ? undefined
    : paintedLayers(p.painted) ?? paintedLayers(generateCatalogPortrait('legacy-likeness', label ?? '', 'baron', { gender: 'male' }));
  const zoom = Math.max(1, Math.min(3, ph?.zoom || 1));
  const tone = Math.max(0, Math.min(1, p.print?.tone ?? 0.5));
  const oval = ph && p.print?.oval;
  const flip = p.print?.mirror ? ' scaleX(-1)' : '';
  const h = Math.round((size - (mount ? 10 : 0)) * 1.2);
  const style = { filter: `grayscale(1) sepia(${(0.15 + 0.6 * tone).toFixed(2)}) contrast(1.03)` };
  return (
    <span className={`likeness${mount ? ' mounted' : ''}${ph ? ' photo' : ''}${oval ? ' oval' : ''}`} style={{ width: size }}>
      <span className="likeness-window" style={{ height: h }}>
        {illustration ? <img src={illustration} alt={label ?? 'Painted likeness'} decoding="async" /> : studio.src ? <img className="studio-rendered-portrait" src={studio.src} alt={label ?? 'Custom painted portrait'} decoding="async" /> : ph
          ? <img src={ph.src} alt={label ?? 'Photograph'} style={{ ...style, transform: `translate(${-(ph.x || 0) * 50 * (zoom - 1)}%, ${-(ph.y || 0) * 50 * (zoom - 1)}%) scale(${zoom})${flip}` }} />
          : painted ? <>
              <img className="painted-portrait-backdrop" src={painted.backdrop} alt="" aria-hidden="true" />
              <span className="painted-portrait-figure" style={{ containerType: 'size', transform: `scale(${painted.design.framing === 'close' ? 1.18 : 1}) scaleX(${painted.design.mirror ? -1 : 1})` }}>
                <img className="painted-portrait-sitter" decoding="async" loading={size <= 64 ? 'lazy' : 'eager'} src={painted.sitter} alt={label ?? 'Painted portrait'} />
                {painted.design.version === 2 && painted.design.fabric !== 'original' &&
                  <span aria-hidden="true" className="painted-fabric-source" style={{ position:'absolute', display:'block', top:0, left:'50%', transform:'translateX(-50%)', width:'max(100%, 77.319588cqh)', aspectRatio:'300 / 388', pointerEvents:'none' }}>
                    {/* Fade into shoulders at the sides, protect the central neckline and chin.
                        Source-space mask follows the sitter through crop and mirroring. */}
                    <img className={`painted-portrait-fabric fabric-${painted.design.fabric}`} src={painted.sitter} alt="" style={{
                      maskImage: 'linear-gradient(to bottom, transparent 51%, #000 68%), radial-gradient(ellipse 46% 38% at 50% 35%, transparent 78%, #000 100%)',
                      maskComposite: 'intersect',
                    }} />
                  </span>}
                {painted.ornament && painted.ornamentPosition && (
                  // Match the sitter's cover fit (300:388, centered horizontally and
                  // top aligned) rather than anchoring to the differently cropped mount.
                  <span aria-hidden="true" style={{ position:'absolute', display:'block', top:0, left:'50%', transform:'translateX(-50%)', width:'max(100%, 77.319588cqh)', aspectRatio:'300 / 388', pointerEvents:'none' }}>
                    <img className="painted-portrait-ornament" src={painted.ornament} alt="" aria-hidden="true"
                      style={{left: `${painted.ornamentPosition.x}%`, top: `${painted.ornamentPosition.y * 360 / 388}%`}} />
                  </span>
                )}
              </span>
            </> : null}
      </span>
    </span>
  );
}
