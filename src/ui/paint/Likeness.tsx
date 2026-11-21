import { useEffect, useState } from 'react';
import type { Portrait } from '../../sim/rail/player';
import { fitKey, photofitUrl, shapeOf } from '../photofit/render';
import { sitterUrl } from './sitter';

/**
 * A likeness on a card mount, as a carte de visite: a photograph when there is one, fitted as the
 * player set it; a face put together from photographs of the period; or else the drawn face.
 */
export function Likeness({ p, size = 120, label, mount = true }: { p: Portrait; size?: number; label?: string; mount?: boolean }) {
  const ph = p.photo;
  const zoom = Math.max(1, Math.min(3, ph?.zoom || 1));
  const fit = !ph ? p.fit : undefined;
  const key = fit ? fitKey(fit, shapeOf(p)) : '';
  const [print, setPrint] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (!fit) return;
    let live = true;
    // A slider dragged makes many faces; wait for it to rest.
    const t = setTimeout(() => photofitUrl(fit, shapeOf(p)).then((url) => { if (live) setPrint({ key, url }); }, () => undefined), print ? 200 : 0);
    return () => { live = false; clearTimeout(t); };
    // The key stands for the fit and the shape.
  }, [key]);
  const h = Math.round((size - (mount ? 10 : 0)) * 1.2);
  return (
    <span className={`likeness${mount ? ' mounted' : ''}${ph || fit ? ' photo' : ''}${fit ? ' fitted' : ''}${fit && print?.key !== key ? ' developing' : ''}`} style={{ width: size }}>
      <span className="likeness-window" style={{ height: h }}>
        {ph
          ? <img src={ph.src} alt={label ?? 'Photograph'} style={{ transform: `translate(${-(ph.x || 0) * 50 * (zoom - 1)}%, ${-(ph.y || 0) * 50 * (zoom - 1)}%) scale(${zoom})` }} />
          : fit
            ? (print ? <img src={print.url} alt={label ?? 'Portrait'} /> : <span className="likeness-blank" aria-label="The print is developing" />)
            : <img src={sitterUrl(p, 240)} alt={label ?? 'Portrait'} />}
      </span>
    </span>
  );
}
