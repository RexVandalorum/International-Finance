import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { generateCatalogPortrait } from '../../sim/rail/portraitCatalog';
import { Likeness } from './Likeness';

// Historical paintings are commissioned for a specific campaign entry age. Only use an explicit
// scenario/identity match; never infer an age from the running simulation year.
const paintings = import.meta.glob<string>('../../assets/portraits/historical-painted/*.webp', { eager:true, import:'default' });
const TRUNK_LINE_PORTRAITS = new Set(['vanderbilt', 'richmond', 'drew', 'thomson', 'garrett', 'lockwood', 'forbes', 'gould', 'fisk', 'scott', 'wh-vanderbilt']);
const JAPAN_PORTRAITS = new Set(['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto']);
const GERMANY_PORTRAITS = new Set(['borsig', 'hansemann', 'harkort', 'mevissen']);
const BRITAIN_PORTRAITS = new Set(['hudson', 'glyn', 'pease', 'peto', 'moss']);
const CAMPAIGN_PORTRAITS = new Map<string, ReadonlySet<string>>([
  ['trunk-lines-1865', TRUNK_LINE_PORTRAITS],
  ['japan-1881', JAPAN_PORTRAITS],
  ['germany-1844', GERMANY_PORTRAITS],
  ['railway-mania-1844', BRITAIN_PORTRAITS],
]);
export function historicalBaronPainting(id: string, scenarioId?: string) {
  if (!scenarioId || !CAMPAIGN_PORTRAITS.get(scenarioId)?.has(id)) return undefined;
  return paintings[`../../assets/portraits/historical-painted/${id}.webp`];
}

// The American John Murray Forbes and British James Staats Forbes share a game ID.
// Never show a likeness for an ambiguous Forbes on the historical display.
export function unresolvedBaronIdentity(id: string, scenarioId?: string) {
  return id === 'forbes' && !['trunk-lines-1865', 'gateway-1847', 'indiana-1840', 'pacific-race-1864'].includes(scenarioId ?? '');
}

/**
 * The painted face a baron wears when no painting of his own is approved: the one set for him in
 * BARON_PORTRAITS, or a painted stranger for a baron a sandbox makes up. A man of history without
 * either is shown by his initials, never by a stand-in face.
 */
export function baronSitter(id: string): Portrait | undefined {
  const set = BARON_PORTRAITS[id];
  if (set?.painted) return set;
  if (!/^rival-\d+$/.test(id)) return undefined;
  const painted = generateCatalogPortrait('sandbox-baron', id, 'baron', { gender: 'male' });
  return painted ? { ...DEFAULT_PORTRAIT, painted } : undefined;
}

/** Whether a baron has a likeness to show in this scenario. */
export function hasBaronLikeness(id: string, scenarioId?: string) {
  return !unresolvedBaronIdentity(id, scenarioId) && !!(historicalBaronPainting(id, scenarioId) || baronSitter(id));
}

export function BaronPortrait({ id, scenarioId, size = 110, label, mount = true }: { id: string; scenarioId?: string; size?: number; label?: string; mount?: boolean }) {
  if (!hasBaronLikeness(id, scenarioId)) {
    const initials = (label ?? id).split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('') || '?';
    return <span className={`likeness${mount ? ' mounted' : ''}`} style={{ width: size }}><span className="likeness-window bio-photo-empty" style={{ height: Math.round((size - (mount ? 10 : 0)) * 1.2) }} aria-label={label ?? 'Portrait unavailable'}>{initials}</span></span>;
  }
  return <Likeness illustration={historicalBaronPainting(id, scenarioId)} p={baronSitter(id) ?? DEFAULT_PORTRAIT} size={size} label={label} mount={mount} />;
}
