import { useState, type ReactNode } from 'react';
import { Icon, type IconName } from './Icons';

// A row of action tiles, as in the Agents drawer: each tile names one thing
// you can do, with a word on where it stands and the explanation as bullets
// in its tooltip. Click a tile and its options open underneath the row.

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
  /** What opens underneath when the tile is clicked. */
  body: ReactNode;
}

/** Lines as one tooltip of bullets. Empty and false lines are left out. */
export function bullets(...lines: (string | false | null | undefined)[]): string {
  return lines.filter((l): l is string => !!l && l.trim().length > 0).map((l) => `• ${l.trim()}`).join('\n');
}

/** The row of tiles, with the open one's options underneath. */
export function ActionTiles({ tiles, label, start = null, className = '' }: { tiles: ActionTile[]; label: string; start?: string | null; className?: string }) {
  const [open, setOpen] = useState<string | null>(start);
  const shown = tiles.find((t) => t.id === open) ?? null;
  if (!tiles.length) return null;
  return (
    <div className={`action-tiles ${className}`}>
      <div className="agent-tiles" role="group" aria-label={label}>
        {tiles.map((t) => {
          const isOpen = shown?.id === t.id;
          return (
            <section key={t.id} className={`agent-tile action-tile${t.kind ? ` tile-${t.kind}` : ''}${isOpen ? ' open' : ''}${t.done ? ' filled' : ''}${t.off ? ' off' : ''}`}>
              <button type="button" className="agent-tile-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)} data-tip={t.tip || undefined}>
                <Icon name={t.icon} size={16} />
                <span className="agent-tile-title">{t.title}</span>
                <span className="agent-tile-who small">{t.sub ?? ' '}</span>
                {t.flag && <span className="agent-tile-foot small"><span className="agent-flag" data-tip={t.flag}>!</span></span>}
              </button>
            </section>
          );
        })}
      </div>
      {shown && (
        <div className="action-detail" role="region" aria-label={shown.title}>
          <h4>{shown.title}</h4>
          {shown.body}
        </div>
      )}
    </div>
  );
}
