import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { BIOGRAPHIES } from '../rail/biographies';
import { Likeness } from './Likeness';
import { HISTORICAL_PHOTOS } from './photos';
import { madeBaronPhoto } from './strangers';

// Historical paintings are commissioned for a specific campaign entry age. Only use an explicit
// scenario/identity match; never infer an age from the running simulation year.
const paintings = import.meta.glob<string>('../../assets/portraits/historical-painted/*.webp', { eager:true, import:'default' });
const TRUNK_LINE_PORTRAITS = new Set(['vanderbilt', 'richmond', 'drew', 'thomson', 'garrett', 'lockwood', 'forbes', 'gould', 'fisk', 'scott', 'wh-vanderbilt']);
const JAPAN_PORTRAITS = new Set(['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto']);
const GERMANY_PORTRAITS = new Set(['borsig', 'hansemann', 'harkort', 'mevissen']);
const CAMPAIGN_PORTRAITS = new Map<string, ReadonlySet<string>>([
  ['trunk-lines-1865', TRUNK_LINE_PORTRAITS],
  ['japan-1881', JAPAN_PORTRAITS],
  ['germany-1844', GERMANY_PORTRAITS],
]);
export function historicalBaronPainting(id: string, scenarioId?: string) {
  if (!scenarioId || !CAMPAIGN_PORTRAITS.get(scenarioId)?.has(id)) return undefined;
  return paintings[`../../assets/portraits/historical-painted/${id}.webp`];
}

// The American John Murray Forbes and British James Staats Forbes share a game ID.
// Keep the legacy photo/gallery and plunger reservation intact, but never use that photo or
// drawing to identify an ambiguous Forbes on the historical display.
export function unresolvedBaronIdentity(id: string, scenarioId?: string) {
  return id === 'forbes' && !['trunk-lines-1865', 'gateway-1847', 'indiana-1840', 'pacific-race-1864'].includes(scenarioId ?? '');
}

/** A baron of history: his photograph when we have one, or else the drawn face nearest his look. */
export function baronSitter(id: string): Portrait {
  const base = BARON_PORTRAITS[id] ?? DEFAULT_PORTRAIT;
  const photo = BIOGRAPHIES.find((b) => b.id === id)?.photo ?? HISTORICAL_PHOTOS[id] ?? madeBaronPhoto(id);
  return photo ? { ...base, photo: { src: photo, zoom: 1, x: 0, y: 0 } } : base;
}

export function BaronPortrait({ id, scenarioId, size = 110, label, mount = true }: { id: string; scenarioId?: string; size?: number; label?: string; mount?: boolean }) {
  if (unresolvedBaronIdentity(id, scenarioId)) {
    const initials = (label ?? id).split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('') || '?';
    return <span className={`likeness${mount ? ' mounted' : ''}`} style={{ width: size }}><span className="likeness-window bio-photo-empty" style={{ height: Math.round((size - (mount ? 10 : 0)) * 1.2) }} aria-label={label ?? 'Portrait unavailable'}>{initials}</span></span>;
  }
  return <Likeness illustration={historicalBaronPainting(id, scenarioId)} p={baronSitter(id)} size={size} label={label} mount={mount} />;
}
