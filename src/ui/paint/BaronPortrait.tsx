import { BARON_PORTRAITS, DEFAULT_PORTRAIT, type Portrait } from '../../sim/rail/player';
import { filterPortraitCatalog, generateCatalogPortrait, type Ancestry } from '../../sim/rail/portraitCatalog';
import { RAIL_SCENARIOS } from '../../sim/rail/railGame';
import { Likeness } from './Likeness';
import { nationOf } from '../../sim/rail/era';

// Historical paintings are commissioned for a specific campaign entry age. Only use an explicit
// scenario/identity match; never infer an age from the running simulation year.
const paintings = import.meta.glob<string>('../../assets/portraits/historical-painted/*.webp', { eager:true, import:'default' });
const TRUNK_LINE_PORTRAITS = new Set(['vanderbilt', 'richmond', 'drew', 'thomson', 'garrett', 'lockwood', 'forbes', 'gould', 'fisk', 'scott', 'wh-vanderbilt']);
const JAPAN_PORTRAITS = new Set(['shibusawa', 'iwasaki', 'yasuda', 'fujita', 'matsumoto', 'amamiya', 'ayukawa', 'goto', 'nezu', 'sengoku', 'tsutsumi', 'yanosuke', 'imamura', 'kobayashi', 'koyata', 'momosuke', 'nakamigawa']);
const GERMANY_PORTRAITS = new Set(['borsig', 'hansemann', 'harkort', 'mevissen', 'adolph', 'gwinner', 'kirdorf', 'krupp', 'siemens', 'strousberg', 'bleichroder', 'furstenberg', 'stinnes', 'thyssen']);
const BRITAIN_PORTRAITS = new Set(['hudson', 'glyn', 'pease', 'peto', 'moss', 'chaplin', 'russell']);
// P5C7 owner-approved dedicated paintings, including expressly speculative stand-ins.
// Provenance documents identify stand-ins and P5C11 records the owner's release of the former source holds.
const BATCH_ONE_PORTRAITS = new Map<string, ReadonlySet<string>>([
  ['indiana-1840', new Set(['fowler', 'hartpence', 'lanier', 'litchfield', 'brooks', 'smith', 'fletcher', 'merrill', 'brough', 'rose'])],
  ['gateway-1847', new Set(['lanier', 'litchfield', 'brooks', 'smith', 'merrill', 'brough', 'rose'])],
  ['ny-central-1853', new Set(['sage', 'schuyler', 'ramsdell'])],
  ['pacific-race-1864', new Set(['hallett', 'mitchell', 'perry', 'pomeroy', 'tracy', 'holliday', 'ames', 'cooke', 'dillon'])],
  ['south-1865', new Set(['flagler', 'inman', 'kimball', 'milton-smith', 'morgan', 'stanton', 'swepson', 'joe-brown', 'littlefield', 'plant', 'sloss'])],
  ['railway-mania-1844', new Set(['denison'])],
  ['railway-interest-1848', new Set(['yerkes', 'denison', 'brassey'])],
]);
const CAMPAIGN_PORTRAITS = new Map<string, ReadonlySet<string>>([
  ['trunk-lines-1865', TRUNK_LINE_PORTRAITS],
  ['japan-1881', JAPAN_PORTRAITS],
  ['germany-1844', GERMANY_PORTRAITS],
  ['railway-mania-1844', BRITAIN_PORTRAITS],
  ['ny-central-1853', new Set(['corning'])],
  ['gateway-1847', new Set(['ogden'])],
  ['pacific-race-1864', new Set(['huntington', 'durant', 'joy', 'blair'])],
  ['south-1865', new Set(['mahone', 'guthrie'])],
  // P5C8 reviewed British Railway Interest paintings (including four speculative stand-ins).
  ['railway-interest-1848', new Set(["allerton","allport","dutton","ellis","gooch","leeman","mangles","saunders","stirling","thompson","watkin","churchill","speyer","chaplin","russell","baldwin","cawdor","colville","dale","davies","henderson","hodgson","huish","laing","moon","packe","paget","scotter","stalbridge","sutherland","tweeddale","claughton"])],
]);
// P5C13 completes the secondary campaign appearances using reviewed entry-age variants or
// an explicitly approved reuse of the original painting. Keys are presentation-only.
const SECONDARY_CAMPAIGN_PORTRAITS = new Map<string, string>([
  ['gateway-1847/drew', 'drew-1853'],
  ['gateway-1847/forbes', 'forbes-1847'],
  ['gateway-1847/garrett', 'garrett-1858'],
  ['gateway-1847/gould', 'gould'],
  ['gateway-1847/thomson', 'thomson-1850'],
  ['gateway-1847/vanderbilt', 'vanderbilt'],
  ['indiana-1840/forbes', 'forbes-1847'],
  ['indiana-1840/garrett', 'garrett-1858'],
  ['indiana-1840/guthrie', 'guthrie-1840'],
  ['indiana-1840/thomson', 'thomson-1850'],
  ['indiana-1840/vanderbilt', 'vanderbilt'],
  ['ny-central-1853/drew', 'drew-1853'],
  ['ny-central-1853/gould', 'gould'],
  ['ny-central-1853/richmond', 'richmond-1853'],
  ['ny-central-1853/vanderbilt', 'vanderbilt-1857'],
  ['pacific-race-1864/forbes', 'forbes'],
  ['pacific-race-1864/gould', 'gould'],
  ['railway-interest-1848/hudson', 'hudson'],
  ['railway-interest-1848/pease', 'pease'],
  ['railway-interest-1848/peto', 'peto'],
  ['south-1865/huntington', 'huntington'],
  ['south-1865/scott', 'scott'],
  ['south-1865/thomson', 'thomson'],
]);
export function historicalBaronPainting(id: string, scenarioId?: string) {
  // James S. Forbes (British) is a different person from John M. Forbes (American).
  // Keep the shared simulation ID for saves and histories; use a separate art key only here.
  if (id === 'forbes' && scenarioId === 'railway-interest-1848') {
    return paintings['../../assets/portraits/historical-painted/forbes-js.webp'];
  }
  // P5C12 alternate portraits use the entry year, never the running year.
  if (id === 'corning' && scenarioId === 'gateway-1847') {
    return paintings['../../assets/portraits/historical-painted/corning-1847.webp'];
  }
  if (id === 'ogden' && scenarioId === 'pacific-race-1864') {
    return paintings['../../assets/portraits/historical-painted/ogden-1864.webp'];
  }
  const secondary = scenarioId && SECONDARY_CAMPAIGN_PORTRAITS.get(`${scenarioId}/${id}`);
  if (secondary) return paintings[`../../assets/portraits/historical-painted/${secondary}.webp`];
  if (!scenarioId || !(CAMPAIGN_PORTRAITS.get(scenarioId)?.has(id) || BATCH_ONE_PORTRAITS.get(scenarioId)?.has(id))) return undefined;
  return paintings[`../../assets/portraits/historical-painted/${id}.webp`];
}

// The American John Murray Forbes and British James Staats Forbes share a game ID.
// Never show a likeness for an ambiguous Forbes on the historical display.
export function unresolvedBaronIdentity(id: string, scenarioId?: string) {
  return id === 'forbes' && !['trunk-lines-1865', 'gateway-1847', 'indiana-1840', 'pacific-race-1864', 'railway-interest-1848'].includes(scenarioId ?? '');
}

/**
 * The painted face a baron wears when no painting of his own is approved: the one set for him in
 * BARON_PORTRAITS, or else a stand-in from the painted catalog until his own painting is made
 * (Nick, 2026-12-28). In a scenario no two barons share a face, and each keeps his face every
 * time. A sandbox baron keeps the face he had.
 */
export function baronSitter(id: string, scenarioId?: string): Portrait | undefined {
  if (/^rival-\d+$/.test(id)) {
    // A made-up man in Japan is a Japanese one, and in India or China a man of the country.
    const face = ancestryOf(scenarioId);
    const painted = generateCatalogPortrait('sandbox-baron', id, 'baron', { gender: 'male', ...(face !== 'European' ? { ancestry: face } : {}) });
    return painted ? { ...DEFAULT_PORTRAIT, painted } : undefined;
  }
  // A man with his own painting here needs no stand-in.
  if (ownPainting(id, scenarioId)) return undefined;
  const cast = scenarioId ? castOf(scenarioId) : undefined;
  if (cast?.has(id)) return cast.get(id);
  return BARON_PORTRAITS[id]?.painted ? BARON_PORTRAITS[id] : standIn(id, scenarioId, new Set());
}

/** The faces of the maps of the wider world that are not European, and the men on them who are not of the country. */
const WORLD_FACES: Record<string, Ancestry> = { 'world-india': 'South Asian', 'world-china': 'East Asian' };
const ABROAD: Record<string, Ancestry> = { sassoon: 'Middle Eastern', keswick: 'European' };
const ancestryOf = (scenarioId?: string, id?: string): Ancestry => (id && ABROAD[id] && scenarioId?.startsWith('world-') ? ABROAD[id]! : scenarioId && nationOf(scenarioId) === 'jp' ? 'East Asian' : WORLD_FACES[scenarioId ?? ''] ?? 'European');

/** A catalog face for a man, the same for the same man, passing over faces already worn. */
function standIn(id: string, scenarioId: string | undefined, worn: Set<string>): Portrait | undefined {
  const base = generateCatalogPortrait('baron-stand-in', id, 'baron', { gender: 'male' });
  if (!base) return undefined;
  let hash = 2166136261;
  for (const c of id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  // Men of his country first, then any man, before a face is worn twice.
  const pools = [filterPortraitCatalog({ gender: 'male', ancestry: ancestryOf(scenarioId, id) }), filterPortraitCatalog({ gender: 'male' })];
  for (const pool of pools) {
    if (!pool.length) continue;
    const start = (hash >>> 0) % pool.length;
    for (let k = 0; k < pool.length; k++) {
      const sitter = pool[(start + k) % pool.length]!.id;
      if (!worn.has(sitter)) return { ...DEFAULT_PORTRAIT, painted: { ...base, sitter } };
    }
  }
  return { ...DEFAULT_PORTRAIT, painted: base };
}

// Each scenario's barons' faces, worked out once: the set face where no earlier baron wears it,
// otherwise a stand-in no one else in the scenario wears.
const CASTS = new Map<string, Map<string, Portrait | undefined>>();
function castOf(scenarioId: string) {
  const known = CASTS.get(scenarioId);
  if (known) return known;
  const scenario = RAIL_SCENARIOS.find((s) => s.id === scenarioId);
  if (!scenario) return undefined;
  const cast = new Map<string, Portrait | undefined>();
  const worn = new Set<string>();
  const barons = scenario.barons.filter((b) => !ownPainting(b.id, scenarioId));
  // The set faces first, so a stand-in never takes one.
  for (const b of barons) {
    const set = BARON_PORTRAITS[b.id];
    const sitter = set?.painted?.sitter;
    if (set?.painted && sitter && !worn.has(sitter)) { cast.set(b.id, set); worn.add(sitter); }
  }
  for (const b of barons) {
    if (cast.has(b.id)) continue;
    const p = standIn(b.id, scenarioId, worn);
    if (p?.painted?.sitter) worn.add(p.painted.sitter);
    cast.set(b.id, p);
  }
  CASTS.set(scenarioId, cast);
  return cast;
}

/** His own painting in this scenario, unless the name is shared by two men of history. */
function ownPainting(id: string, scenarioId?: string) {
  return unresolvedBaronIdentity(id, scenarioId) ? undefined : historicalBaronPainting(id, scenarioId);
}

/** Whether a baron has a likeness to show in this scenario. */
export function hasBaronLikeness(id: string, scenarioId?: string) {
  return !!(ownPainting(id, scenarioId) || baronSitter(id, scenarioId));
}

export function BaronPortrait({ id, scenarioId, size = 110, label, mount = true }: { id: string; scenarioId?: string; size?: number; label?: string; mount?: boolean }) {
  if (!hasBaronLikeness(id, scenarioId)) {
    const initials = (label ?? id).split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('') || '?';
    return <span className={`likeness${mount ? ' mounted' : ''}`} style={{ width: size }}><span className="likeness-window bio-photo-empty" style={{ height: Math.round((size - (mount ? 10 : 0)) * 1.2) }} aria-label={label ?? 'Portrait unavailable'}>{initials}</span></span>;
  }
  return <Likeness illustration={ownPainting(id, scenarioId)} p={baronSitter(id, scenarioId) ?? DEFAULT_PORTRAIT} size={size} label={label} mount={mount} />;
}
