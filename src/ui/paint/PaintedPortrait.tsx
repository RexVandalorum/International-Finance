import { useEffect, useState } from 'react';
import type { Portrait } from '../../sim/rail/player';
import { paintedUrl, portraitKey } from './raster';
import { sitterUrl } from './sitter';

/**
 * A portrait in oils in a gilt frame. The sitter shows at once; the painting takes its place when the
 * painter is done, a moment later. `delay` waits that long after the last change before painting,
 * so a slider can be dragged without a painting for every step of it.
 */
export function PaintedPortrait({ p, size = 120, label, delay = 0, frame = true }: { p: Portrait; size?: number; label?: string; delay?: number; frame?: boolean }) {
  const key = portraitKey(p);
  const [shown, setShown] = useState<{ key: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    const t = setTimeout(() => {
      paintedUrl(p).then((url) => { if (live) setShown({ key, url }); }, () => { if (live) setFailed(true); });
    }, delay);
    return () => { live = false; clearTimeout(t); };
  }, [key, delay]);
  const fresh = shown?.key === key;
  // Until the first painting is done, the sitter; after it, the last painting, while the next is made.
  const src = shown ? shown.url : p.photo && !failed ? p.photo.src : sitterUrl(p, 240);
  return (
    <span className={`painted${frame ? ' framed' : ''}${fresh ? '' : ' painting'}`} style={{ width: size }}>
      <img src={src} width={size} height={Math.round(size * 1.2)} alt={label ?? 'Portrait'} />
    </span>
  );
}
