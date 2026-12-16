import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon, type IconName } from './Icons';

// A row of action tiles, as in the Agents drawer: each tile names one thing
// you can do, with a word on where it stands and the explanation as bullets
// in its tooltip. Click a tile and its options open underneath the row, or,
// with `menu`, in a menu beside the tile.

export interface ActionTile {
  id: string;
  /** What sort of thing it is, for its border: 'bill', 'favour', 'suit', 'warrant'. */
  kind?: string;
  icon: IconName;
  title: string;
  /** A short line under the title: the price, the odds, or where it stands. */
  sub?: ReactNode;
  /** The explanation, as bullet lines for the tooltip. */
  tip?: string;
  /** Already done, or in hand: the tile is drawn filled. */
  done?: boolean;
  /** Not open to you now: the tile is drawn grey but still opens, to say why. */
  off?: boolean;
  /** A warning mark in the corner, with its reason. */
  flag?: string | null;
  /** What opens underneath when the tile is clicked; a tile with none only runs `onClick`. */
  body: ReactNode;
  /** Run as the tile is opened, or clicked when it has no body. */
  onClick?: () => void;
}

/** Lines as one tooltip of bullets. Empty and false lines are left out. */
export function bullets(...lines: (string | false | null | undefined)[]): string {
  return lines.filter((l): l is string => !!l && l.trim().length > 0).map((l) => `• ${l.trim()}`).join('\n');
}

/** The row of tiles, with the open one's options underneath or in a menu by the tile. */
export function ActionTiles({ tiles, label, start = null, className = '', menu = false }: { tiles: ActionTile[]; label: string; start?: string | null; className?: string; menu?: boolean }) {
  const [open, setOpen] = useState<string | null>(start);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const shown = tiles.find((t) => t.id === open) ?? null;
  if (!tiles.length) return null;
  return (
    <div className={`action-tiles ${className}`}>
      <div className="agent-tiles" role="group" aria-label={label}>
        {tiles.map((t) => {
          const isOpen = shown?.id === t.id;
          return (
            <section key={t.id} className={`agent-tile action-tile${t.kind ? ` tile-${t.kind}` : ''}${isOpen ? ' open' : ''}${t.done ? ' filled' : ''}${t.off ? ' off' : ''}`}>
              <button type="button" className="agent-tile-head" aria-expanded={isOpen} aria-haspopup={menu ? 'dialog' : undefined} data-tile={t.id}
                onClick={(e) => { if (!isOpen) t.onClick?.(); if (t.body == null) return; setAnchor(e.currentTarget.getBoundingClientRect()); setOpen(isOpen ? null : t.id); }} data-tip={t.tip || undefined}>
                <Icon name={t.icon} size={16} />
                <span className="agent-tile-title">{t.title}</span>
                <span className="agent-tile-who small">{t.sub ?? ' '}</span>
                {t.flag && <span className="agent-tile-foot small"><span className="agent-flag" data-tip={t.flag}>!</span></span>}
              </button>
            </section>
          );
        })}
      </div>
      {shown && !menu && (
        <div className="action-detail" role="region" aria-label={shown.title}>
          <h4>{shown.title}</h4>
          {shown.body}
        </div>
      )}
      {shown && menu && anchor && <TileMenu tile={shown} anchor={anchor} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** A tile's options in a menu beside it, closed by a click away or Escape. */
function TileMenu({ tile, anchor, onClose }: { tile: ActionTile; anchor: DOMRect; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: anchor.right + 6, top: anchor.top });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    // Beside the tile if there is room, else under it; always on the screen.
    const left = anchor.right + 6 + w <= window.innerWidth - 8 ? anchor.right + 6 : anchor.left;
    const top = anchor.right + 6 + w <= window.innerWidth - 8 ? anchor.top : anchor.bottom + 6;
    setPos({ left: Math.max(8, Math.min(left, window.innerWidth - w - 8)), top: Math.max(8, Math.min(top, window.innerHeight - h - 8)) });
  }, [anchor, tile.id]);
  useEffect(() => {
    const away = (e: MouseEvent) => {
      const t = e.target as Element;
      if (ref.current?.contains(t) || t.closest?.(`[data-tile="${CSS.escape(tile.id)}"]`) || t.closest?.('.tooltip')) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key); };
  }, [onClose, tile.id]);
  return createPortal(
    <div ref={ref} className={`legis-menu tile-menu${tile.kind ? ` menu-${tile.kind}` : ''}`} role="dialog" aria-label={tile.title} style={pos}>
      <div className="legis-menu-head">
        <Icon name={tile.icon} size={15} />
        <strong>{tile.title}</strong>
        {tile.sub && <span className="quiet small">{tile.sub}</span>}
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {tile.body}
    </div>,
    document.body,
  );
}
