import { familyName } from '../../sim/rail/era';
import { useRef } from 'react';
import { Icon, type IconName } from './Icons';
import { worldOf, type RailGameState } from '../../sim/rail/railGame';
import { Swatch } from './RailDetail';
import { baronActive } from '../../sim/rail/rivals';
import { baronColor, INDEPENDENT_COLOR, PLAYER_COLOR, playerColor, setBaronColor } from './selection';

// The map's tool buttons and its key of barons' colors.

/** One of the map's controls: an icon, its name in the tooltip. */
export function MapTool({ icon, on, label, tip, onClick }: { icon: IconName; on: boolean; label: string; tip: string; onClick: () => void }) {
  return (
    <button type="button" className={on ? 'active' : ''} aria-pressed={on} aria-label={label} data-tip={`${label}. ${tip}`} onClick={onClick}>
      <Icon name={icon} size={18} />
    </button>
  );
}

export function MapKey({ game }: { game: RailGameState }) {
  const { scenario, network } = worldOf(game);
  return (
    <ul className="map-key" aria-label="Map key">
      {scenario.barons.filter((b) => baronActive(game, b) && Object.values(game.companies).some((c) => c.controller === b.id)).map((b) => (
        <li key={b.id}><ColorPick id={b.id} color={baronColor(network, b.id)} own={b.color} name={b.name} />{b.firm?.short ?? familyName(b.name)}</li>
      ))}
      <li><ColorPick id="player" color={playerColor()} own={PLAYER_COLOR} name="your roads" />You</li>
      <li><Swatch color={INDEPENDENT_COLOR} />Independent</li>
      <li><span className="key-broad" aria-hidden="true" />Non-standard gauge</li>
    </ul>
  );
}

/** A key's colour circle: double-click it to pick another colour for that baron's roads. */
export function ColorPick({ id, color, own, name }: { id: string; color: string; own: string; name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const changed = color.toLowerCase() !== own.toLowerCase();
  return (
    <span className="color-pick" data-tip={`Double-click to recolor ${name}${changed ? ', or right-click for the original' : ''}`}
      onDoubleClick={() => input.current?.click()}
      onContextMenu={(e) => { if (!changed) return; e.preventDefault(); setBaronColor(id, null); }}>
      <Swatch color={color} />
      <input ref={input} type="color" className="sr-only" tabIndex={-1} aria-label={`Color for ${name}`} value={hex(color)}
        onChange={(e) => setBaronColor(id, e.target.value.toLowerCase() === own.toLowerCase() ? null : e.target.value)} />
    </span>
  );
}

/** A colour input takes only #rrggbb. */
export function hex(c: string): string {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}` : '#000000';
}
