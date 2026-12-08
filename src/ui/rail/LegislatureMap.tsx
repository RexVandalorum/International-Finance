import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { opinionTarget, opinionWord } from '../../sim/rail/opinion';
import { hasLaw, LAW_TITLES, roadLawsIn, roadLawTitle, type StateLawId } from '../../sim/rail/stateBills';
import { createPortal } from 'react-dom';
import { GAINS, influence, type GainKind } from '../../sim/rail/lobbying';
import { debates } from '../../sim/rail/lobbyist';
import { CONGRESS, effectiveMood, LEGISLATURES, moodWord } from '../../sim/rail/politics';
import type { RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { stateRegions, type StateRegions } from './mapPaint';
import { mapSize, paintInput, project } from './RailMap';
import { legislatureAnchor } from './LobbyPanel';
import { STATE_NAMES } from './geography';
import type { Selection } from './selection';

// The legislatures drawn as a map of the states, each state coloured by one of
// four overlays: how friendly its legislature is, the laws in force there, how
// many friends you have in it, and the law's hold on you there. The states are
// worked out once for each country, the same way the watercolor map tints them.

type RGB = [number, number, number];
export type Overlay = 'mood' | 'public' | 'laws' | 'influence' | 'warrants';
export const OVERLAYS: { id: Overlay; label: string; tip: string }[] = [
  { id: 'mood', label: 'Mood', tip: 'How friendly each legislature is to the railroads' },
  { id: 'public', label: 'Public', tip: 'How the people feel about you where your roads run: your rates, wrecks, strikes and name. The legislatures lean their way.' },
  { id: 'laws', label: 'Laws', tip: 'Railroad laws in force: aid acts, rate laws, taxes, and what your lobbyist has got through' },
  { id: 'influence', label: 'Influence', tip: 'How many friends you have in each legislature' },
  { id: 'warrants', label: 'Warrants', tip: 'Where there are warrants out for you, suits against you, or judges in your pocket' },
];

// Kept apart from the game, like the other settings of the screen.
const OVERLAY_KEY = 'international-finance:rail:legis-overlay';
const FLOAT_KEY = 'international-finance:rail:legis-float';

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* only a convenience */ } };

const floatSubs = new Set<() => void>();
/** Whether the legislatures map floats over the main map rather than sitting in the Politics drawer. */
export function useLegisFloat(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore((f) => { floatSubs.add(f); return () => floatSubs.delete(f); }, () => read(FLOAT_KEY) === '1');
  return [on, (v: boolean) => { write(FLOAT_KEY, v ? '1' : '0'); floatSubs.forEach((f) => f()); }];
}

/** Short names for the map, as a clerk of the time wrote them. */
const SHORT: Record<string, string> = {
  'New York': 'N.Y.', Pennsylvania: 'Pa.', Ohio: 'Ohio', Indiana: 'Ind.', Illinois: 'Ill.', Michigan: 'Mich.', Maryland: 'Md.',
  'West Virginia': 'W.Va.', 'New Jersey': 'N.J.', Kentucky: 'Ky.', Wisconsin: 'Wis.', Massachusetts: 'Mass.', Connecticut: 'Conn.',
  'Rhode Island': 'R.I.', Vermont: 'Vt.', 'New Hampshire': 'N.H.', Maine: 'Me.', Virginia: 'Va.', 'Canada West': 'C.W.', 'Canada East': 'C.E.',
  Missouri: 'Mo.', Iowa: 'Ia.', Minnesota: 'Minn.', Kansas: 'Kans.', Nebraska: 'Nebr.', Dakota: 'Dak.', Colorado: 'Colo.', Wyoming: 'Wyo.',
  Utah: 'Utah', Nevada: 'Nev.', California: 'Cal.', Oregon: 'Ore.', Washington: 'Wash.', Idaho: 'Ida.', Montana: 'Mont.', 'New Mexico': 'N.M.',
  Arizona: 'Ariz.', 'Indian Territory': 'I.T.', Texas: 'Tex.', Arkansas: 'Ark.', England: 'England', Wales: 'Wales', Scotland: 'Scotland',
};

/** Where a small state's name goes instead, as [longitude, latitude]: out to sea, clear of its neighbours. */
const LABEL_AT: Record<string, [number, number]> = {
  'Rhode Island': [-71.05, 41.2],
  Connecticut: [-72.75, 41.68],
  'New Jersey': [-74.55, 39.75],
  Massachusetts: [-71.9, 42.45],
};

/** The legislature that sits for a state drawn on the map, if any: Canada West and East share one Parliament. */
export function bodyFor(drawn: string): string | undefined {
  if (LEGISLATURES[drawn]) return drawn;
  if (drawn.startsWith('Canada') && LEGISLATURES.Canada) return 'Canada';
  return undefined;
}

// The regions of each country, worked out once.
const REGIONS = new Map<string, { regions: StateRegions | null; seeds: { name: string; at: [number, number] }[]; width: number; height: number }>();
function regionsOf(scenario: string) {
  let r = REGIONS.get(scenario);
  if (!r) {
    const input = paintInput(scenario);
    r = { regions: stateRegions(input, 1), seeds: input.seeds, width: input.width, height: input.height };
    REGIONS.set(scenario, r);
  }
  return r;
}

const PAPER: RGB = [241, 234, 214];
const WATER: RGB = [196, 214, 220];
const BLANK: RGB = [222, 218, 206];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = ([r, g, b]: RGB) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;

const HOSTILE: RGB = [196, 86, 70], NEUTRAL: RGB = [236, 224, 188], FRIENDLY: RGB = [92, 150, 88], OWNED: RGB = [40, 98, 58];
const INFLUENCE: RGB = [62, 78, 150];
const GOOD_LAW: RGB = [92, 150, 88], RATE_LAW: RGB = [196, 86, 70], MIXED: RGB = [214, 150, 64];
const WARRANT: RGB = [192, 58, 48], CONTEMPT: RGB = [120, 26, 30], SUIT: RGB = [222, 168, 84], SHIELD: RGB = [128, 160, 196];

/** Standing laws that work against you. */
const BAD_LAWS: StateLawId[] = ['railTax', 'stockLaw', 'antiPass'];

/** The lobbyist's gains that are laws or favours in force. */
const LAW_GAINS: GainKind[] = ['aidBonds', 'taxRelief', 'rightOfWay', 'granger', 'rivalDelay', 'press', 'judges'];

interface Facts {
  mood: number;
  bought: number;
  inf: number;
  laws: string[];
  rateLaw: boolean;
  /** The public's feeling where your roads run, or null. */
  opinion: number | null;
  opinionWhy: string;
  /** Other laws against the railroads: taxes, stock laws, no free passes. */
  badLaws: string[];
  warrants: { contempt?: boolean; cause: string }[];
  suits: number;
  judgments: number;
  judges: boolean;
  coming: { title: string; mine?: boolean }[];
}

function factsOf(game: RailGameState, name: string, coming: ReturnType<typeof debates>): Facts {
  const l = game.legislatures?.[name];
  const legal = game.legal;
  const act = game.aidActs?.[name] ?? 0;
  const gains = game.lobbyGains?.[name] ?? {};
  const laws = [
    ...(act > 0 ? [`railroad aid act, ${act} months`] : []),
    ...LAW_GAINS.filter((k) => (gains[k] ?? 0) > 0).map((k) => `${GAINS[k].label.toLowerCase()}, ${gains[k]} months`),
    ...(hasLaw(game, name, 'incorporation') ? [LAW_TITLES.incorporation.replace(/^the /, '')] : []),
  ];
  const badLaws = [
    ...BAD_LAWS.filter((k) => hasLaw(game, name, k)).map((k) => LAW_TITLES[k].replace(/^the /, '')),
    ...roadLawsIn(game, name).map((l) => roadLawTitle(l.kind, l.road).replace(/^the /, '')),
  ];
  return {
    mood: effectiveMood(game, name),
    bought: l?.bought ?? 0,
    inf: influence(game, name),
    laws,
    rateLaw: !!l?.granger,
    badLaws,
    opinion: game.opinion?.[name] ?? null,
    opinionWhy: (() => {
      const t = opinionTarget(game, name);
      if (!t) return '';
      const bits = [t.why.rates < -0.05 ? 'your rates are high' : t.why.rates > 0.05 ? 'your rates are low' : '', t.why.name < -0.15 ? 'your name is bad' : '', t.why.strikes ? 'a strike' : ''].filter(Boolean);
      return bits.join(', ');
    })(),
    warrants: legal?.warrants.filter((w) => w.state === name) ?? [],
    suits: legal?.suits.filter((s) => s.state === name).length ?? 0,
    judgments: legal?.judgments?.filter((j) => j.state === name).length ?? 0,
    judges: (gains.judges ?? 0) > 0,
    coming: coming.filter((d) => d.body === name),
  };
}

function colorOf(f: Facts, overlay: Overlay): RGB {
  switch (overlay) {
    case 'mood':
      if (f.bought > 0) return OWNED;
      return f.mood >= 0 ? mix(NEUTRAL, FRIENDLY, Math.min(1, f.mood / 0.8)) : mix(NEUTRAL, HOSTILE, Math.min(1, -f.mood / 0.6));
    case 'influence':
      return mix(PAPER, INFLUENCE, Math.min(1, f.inf / 2) ** 0.7);
    case 'public':
      if (f.opinion === null) return PAPER;
      return f.opinion >= 0 ? mix(NEUTRAL, FRIENDLY, Math.min(1, f.opinion / 0.5)) : mix(NEUTRAL, HOSTILE, Math.min(1, -f.opinion / 0.5));
    case 'laws': {
      const good = f.laws.length + (f.bought > 0 ? 1 : 0);
      if (f.rateLaw || f.badLaws.length) return good ? MIXED : RATE_LAW;
      return good ? mix(PAPER, GOOD_LAW, Math.min(1, 0.45 + good * 0.2)) : PAPER;
    }
    case 'warrants':
      if (f.warrants.some((w) => w.contempt)) return CONTEMPT;
      if (f.warrants.length) return WARRANT;
      if (f.suits || f.judgments) return SUIT;
      if (f.judges) return SHIELD;
      return PAPER;
  }
}

function tipOf(name: string, f: Facts, overlay: Overlay): string {
  const head = `${name}: ${f.bought > 0 ? `bought for ${f.bought} more months` : moodWord(f.mood).toLowerCase()}.`;
  const coming = f.coming.length ? ` Coming up: ${f.coming.map((d) => d.title).join('; ')}.` : '';
  switch (overlay) {
    case 'mood': return `${head}${coming}`;
    case 'influence': return `${name}: ${influenceWords(f.inf)}.${coming}`;
    case 'public': return f.opinion === null ? `${name}: none of your roads run here.` : `${name}: the public is ${opinionWord(f.opinion)}${f.opinionWhy ? ` (${f.opinionWhy})` : ''}.`;
    case 'laws': {
      const all = [...(f.rateLaw ? ['a rate law caps your rates'] : []), ...f.badLaws, ...f.laws];
      return `${name}: ${all.length ? all.join('; ') : 'no railroad law in force'}.`;
    }
    case 'warrants': {
      const bits = [
        ...f.warrants.map((w) => `${w.contempt ? 'a bench warrant for contempt' : 'a warrant'}: ${w.cause}`),
        ...(f.judgments ? [`${f.judgments} judgment${f.judgments > 1 ? 's' : ''} to pay`] : []),
        ...(f.suits ? [`${f.suits} suit${f.suits > 1 ? 's' : ''} before the courts`] : []),
        ...(f.judges ? ['the judges are friendly'] : []),
      ];
      return `${name}: ${bits.length ? bits.join('; ') : 'nothing against you'}.`;
    }
  }
}

function influenceWords(inf: number): string {
  if (inf >= 2) return 'the state house is yours';
  if (inf >= 1) return 'a good many friends';
  if (inf >= 0.4) return 'some friends';
  if (inf > 0.02) return 'a few friends';
  return 'no friends there';
}

/** The key under the map: a swatch and a word for each colour the overlay uses. */
const KEYS: Record<Overlay, [RGB, string][]> = {
  mood: [[HOSTILE, 'Hostile'], [NEUTRAL, 'Wary'], [FRIENDLY, 'Friendly'], [OWNED, 'Bought']],
  public: [[HOSTILE, 'Angry'], [NEUTRAL, 'Grumbling'], [FRIENDLY, 'Content']],
  laws: [[GOOD_LAW, 'In your favour'], [RATE_LAW, 'Against you'], [MIXED, 'Both']],
  influence: [[mix(PAPER, INFLUENCE, 0.35), 'A few friends'], [INFLUENCE, 'The state house']],
  warrants: [[WARRANT, 'Warrant'], [CONTEMPT, 'Contempt'], [SUIT, 'Suit or judgment'], [SHIELD, 'Friendly judges']],
};

/**
 * The map of the legislatures. Hover a state for its details; click it to
 * open its legislature.
 */
export function LegislatureMap({ network, game, onSelect }: { network: Network; game: RailGameState; onSelect: (s: Selection) => void }) {
  const [overlay, setOverlayState] = useState<Overlay>(() => (OVERLAYS.find((o) => o.id === read(OVERLAY_KEY))?.id ?? 'mood'));
  const setOverlay = (o: Overlay) => { setOverlayState(o); write(OVERLAY_KEY, o); };
  const [r, setR] = useState<ReturnType<typeof regionsOf> | null>(() => REGIONS.get(game.scenarioId) ?? null);
  // Worked out after the first paint, so opening the drawer never waits on it.
  useEffect(() => {
    if (r && REGIONS.get(game.scenarioId) === r) return;
    const t = window.setTimeout(() => setR(regionsOf(game.scenarioId)), 0);
    return () => window.clearTimeout(t);
  }, [game.scenarioId, r]);

  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [cssWidth, setCssWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCssWidth(el.clientWidth));
    ro.observe(el);
    setCssWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const coming = debates(game);
  const facts = useMemo(() => {
    const out = new Map<string, Facts>();
    for (const name of Object.keys(LEGISLATURES)) if (game.legislatures?.[name]) out.set(name, factsOf(game, name, coming));
    return out;
    // The game state is replaced each tick, so this follows it.
  }, [game]);
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null);

  /** The body under a point of the canvas, in CSS pixels. */
  const bodyAt = (x: number, y: number): string | undefined => {
    const reg = r?.regions;
    if (!reg || !cssWidth) return undefined;
    const k = reg.W / cssWidth;
    const px = Math.floor(x * k), py = Math.floor(y * k);
    if (px < 0 || py < 0 || px >= reg.W || py >= reg.H) return undefined;
    const lab = reg.label[py * reg.W + px]!;
    const drawn = lab ? reg.names[lab - 1] : undefined;
    const body = drawn ? bodyFor(drawn) : undefined;
    return body && facts.has(body) ? body : undefined;
  };

  // Paint the states at the size the map is shown, sharp on any screen.
  useEffect(() => {
    const reg = r?.regions, el = cv.current;
    if (!reg || !el || !cssWidth) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cssWidth * dpr)), h = Math.max(1, Math.round((cssWidth * reg.H) / reg.W * dpr));
    el.width = w;
    el.height = h;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    const out = img.data;
    const sx = reg.W / w, sy = reg.H / h;
    // Each label's colour, worked out once.
    const colors: (RGB | null)[] = [null];
    const bodies: (string | undefined)[] = [undefined];
    reg.names.forEach((n, i) => {
      const body = n ? bodyFor(n) : undefined;
      const f = body ? facts.get(body) : undefined;
      colors[i + 1] = f ? colorOf(f, overlay) : BLANK;
      bodies[i + 1] = f ? body : undefined;
    });
    const labelAt = new Int32Array(w * h);
    for (let y = 0; y < h; y++) {
      const ry = Math.min(reg.H - 1, Math.floor(y * sy)) * reg.W;
      for (let x = 0; x < w; x++) {
        const i = ry + Math.min(reg.W - 1, Math.floor(x * sx));
        labelAt[y * w + x] = reg.water[i] ? -1 : reg.label[i]!;
      }
    }
    const edge = Math.max(1, Math.round(dpr));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x, lab = labelAt[i]!;
        let c: RGB = lab < 0 ? WATER : (colors[lab] ?? BLANK);
        if (lab >= 0) {
          // A line where one state meets another, or the shore.
          let border = false;
          for (let d = 1; d <= edge && !border; d++) {
            if ((x + d < w && labelAt[i + d] !== lab) || (y + d < h && labelAt[i + d * w] !== lab)) border = true;
          }
          if (border) c = mix(c, [60, 52, 40], 0.75);
          else if (hover && lab && bodies[lab] === hover.name) c = mix(c, [255, 255, 255], 0.3);
        }
        out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [r, cssWidth, overlay, facts, hover?.name]);

  const at = (e: { clientX: number; clientY: number }) => {
    const rect = box.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    const name = bodyAt(p.x, p.y);
    setHover(name ? { name, x: e.clientX, y: e.clientY } : null);
  };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    const p = at(e);
    const name = bodyAt(p.x, p.y);
    if (name) onSelect({ kind: 'state', id: name });
  };

  // The roads you control, drawn over the states so you can see where you stand.
  const roads = useMemo(() => {
    const out: string[] = [];
    for (const id of controlledBy(game, PLAYER)) {
      const rr = network.railroads.get(id);
      for (const s of rr?.segments ?? []) {
        const a = network.cities.get(s.from), b = network.cities.get(s.to);
        if (!a || !b) continue;
        const pts = [[a.lon, a.lat], ...(s.via ?? []), [b.lon, b.lat]].map(([lon, lat]) => project(lon!, lat!));
        out.push(pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(''));
      }
    }
    return out;
  }, [game, network, r]);

  const width = r?.width ?? 1300, height = r?.height ?? 760;
  const scale = cssWidth ? cssWidth / width : 0.35;
  const font = 10.5 / scale;
  // One name for each state, where its name is written; the pieces cut off from it go unnamed.
  const labels = (r?.seeds ?? []).filter((s, i, all) => all.findIndex((o) => o.name === s.name) === i && s.at[0] >= 0 && s.at[1] >= 0 && s.at[0] <= width && s.at[1] <= height);
  const key = (e: KeyboardEvent, body: string) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect({ kind: 'state', id: body }); } };

  return (
    <div className="legis-map-wrap">
      <div className="segmented legis-overlays" role="radiogroup" aria-label="Show on the map">
        {OVERLAYS.map((o) => (
          <button key={o.id} role="radio" aria-checked={overlay === o.id} className={overlay === o.id ? 'active' : ''} data-tip={o.tip} onClick={() => setOverlay(o.id)}>{o.label}</button>
        ))}
      </div>
      <div ref={box} className="legis-map" style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc(70vh * ${(width / height).toFixed(3)})` }} onPointerMove={move} onPointerLeave={() => setHover(null)} onClick={click}>
        <canvas ref={cv} aria-hidden="true" />
        {!r && <span className="legis-map-wait quiet small">Drawing the states…</span>}
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="group" aria-label="The states">
          {roads.map((d, i) => <path key={i} d={d} className="legis-road" />)}
          {labels.map((s) => {
            const body = bodyFor(s.name);
            const f = body ? facts.get(body) : undefined;
            const dark = f && overlay !== 'laws' ? luminance(colorOf(f, overlay)) < 0.45 : false;
            const up = f?.coming.length ?? 0;
            return (
              <g key={s.name} id={body && s.name === labels.find((o) => bodyFor(o.name) === body)?.name ? legislatureAnchor(body) : undefined}
                className={`legis-label${dark ? ' on-dark' : ''}${f ? '' : ' none'}`} transform={`translate(${LABEL_AT[s.name] ? project(...LABEL_AT[s.name]!).join(',') : `${s.at[0]},${s.at[1]}`})`}
                tabIndex={f ? 0 : undefined} role={f ? 'button' : undefined} aria-label={f && body ? tipOf(body, f, overlay) : undefined}
                onKeyDown={body && f ? (e) => key(e, body) : undefined}>
                <text fontSize={font} textAnchor="middle" dominantBaseline="middle">{SHORT[s.name] ?? s.name}</text>
                {up > 0 && (
                  <svg className={`legis-bell${f?.coming.some((d) => d.mine) ? ' mine' : ''}`} x={-font * 0.5} y={-font * 1.6} width={font} height={font} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 11.5V7.5a4 4 0 0 1 8 0v4l1.5 1.5h-11z" /><path d="M6.8 14.2a1.4 1.4 0 0 0 2.4 0" />
                  </svg>
                )}
                {overlay === 'laws' && f?.rateLaw && <text className="legis-mark rate" fontSize={font * 0.85} y={font * 1.05} textAnchor="middle" dominantBaseline="middle">R</text>}
                {overlay === 'warrants' && (f?.warrants.length ?? 0) > 0 && <text className="legis-mark" fontSize={font * 0.85} y={font * 1.05} textAnchor="middle" dominantBaseline="middle">{'✶'.repeat(Math.min(3, f!.warrants.length))}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="legis-key quiet small" aria-label="Key">
        {KEYS[overlay].map(([c, word]) => <span key={word}><i style={{ background: css(c) }} />{word}</span>)}
        <span className="legis-key-road"><i />Your roads</span>
      </div>
      {hover && facts.get(hover.name) && createPortal(
        <div className="tooltip" role="tooltip" style={{ left: Math.min(Math.max(hover.x, 130), window.innerWidth - 130), top: hover.y - 14 }}>{tipOf(hover.name, facts.get(hover.name)!, overlay)}</div>,
        document.body,
      )}
    </div>
  );
}

const luminance = ([r, g, b]: RGB) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** The national body, and any legislature with no state on the map, which the map cannot show. */
export function offMap(game: RailGameState): string[] {
  const { width, height } = mapSize();
  const drawn = new Set(STATE_NAMES.filter((s) => { const [x, y] = project(...s.at); return x >= 0 && y >= 0 && x <= width && y <= height; }).map((s) => bodyFor(s.name)).filter(Boolean));
  return Object.keys(LEGISLATURES).filter((n) => game.legislatures?.[n] && (n === CONGRESS || !drawn.has(n)));
}
