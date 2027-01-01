import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { opinionTarget, opinionWord } from '../../sim/rail/opinion';
import { hasLaw, houseWords, LAW_TITLES, roadLawsIn, roadLawTitle, type StateLawId } from '../../sim/rail/stateBills';
import { createPortal } from 'react-dom';
import { GAINS, influence, type GainKind } from '../../sim/rail/lobbying';
import { debates, hired, isTarget, lobbyistName, lobbySpend, PRESET_ORDER, PRESETS, presetBodies, projectsFor } from '../../sim/rail/lobbyist';
import { BOSSES, bossesNow, bossPrice } from '../../sim/rail/bosses';
import { inNation, eraOf } from '../../sim/rail/era';
import { formatDollars } from '../format';
import { BossRow } from './BossesPanel';
import { CONGRESS, effectiveMood, LEGISLATURES, moodWord } from '../../sim/rail/politics';
import { worldOf, type RailAction, type RailGameState } from '../../sim/rail/railGame';
import type { Network } from '../../sim/rail/network';
import { controlledBy, PLAYER } from '../../sim/rail/control';
import { stateRegions, type StateRegions } from './mapPaint';
import { mapSize, paintInput, project } from './RailMap';
import { legislatureAnchor, ProjectList } from './LobbyPanel';
import { QUIET_STATES, STATE_NAMES } from './geography';
import type { Selection } from './selection';
import { control, controlWords, houseOf, PARTIES, seatWords } from '../../sim/rail/parties';

// The legislatures drawn as a map of the states, each state coloured by one of
// four overlays: how friendly its legislature is, the laws in force there, how
// many friends you have in it, and the law's hold on you there. The states are
// worked out once for each country, the same way the watercolor map tints them.

type RGB = [number, number, number];
export type Overlay = 'mood' | 'party' | 'public' | 'laws' | 'influence' | 'lobbyist' | 'warrants';
export const OVERLAYS: { id: Overlay; label: string; tip: string }[] = [
  { id: 'mood', label: 'Mood', tip: 'How friendly each house is to the railroads' },
  { id: 'party', label: 'Party', tip: 'Which party holds each house, paler where its hold is narrow.' },
  { id: 'public', label: 'Public', tip: 'How the people feel about you where your roads run, by your rates, wrecks, strikes and name. The houses lean their way.' },
  { id: 'laws', label: 'Laws', tip: 'Railroad laws in force, such as aid acts, rate laws, taxes, and what your lobbyist has got through' },
  { id: 'influence', label: 'Influence', tip: 'How many friends you have in each house' },
  { id: 'lobbyist', label: 'Lobbyist', tip: 'Where your lobbyist works, darker where he has done more. Click a state to send him there or call him off. The drop-down sets broad selections.' },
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
  Arizona: 'Ariz.', 'Indian Territory': 'I.T.', Delaware: 'Del.', Texas: 'Tex.', Arkansas: 'Ark.', England: 'England', Wales: 'Wales', Scotland: 'Scotland',
  Hokkaido: 'Hokk.', Aomori: 'Aom.', Iwate: 'Iwa.', Miyagi: 'Miy.', Akita: 'Aki.', Yamagata: 'Ygt.', Fukushima: 'Fsm.', Ibaraki: 'Ibr.',
  Tochigi: 'Toc.', Gunma: 'Gun.', Saitama: 'Sai.', Chiba: 'Chi.', Tokyo: 'Tok.', Kanagawa: 'Kan.', Niigata: 'Nii.', Toyama: 'Toy.', Ishikawa: 'Ish.',
  Fukui: 'Fki.', Yamanashi: 'Yns.', Nagano: 'Nag.', Gifu: 'Gif.', Shizuoka: 'Shz.', Aichi: 'Aic.', Mie: 'Mie', Shiga: 'Shg.', Kyoto: 'Kyo.',
  Osaka: 'Osa.', Hyogo: 'Hyo.', Nara: 'Nar.', Wakayama: 'Wak.', Tottori: 'Tot.', Shimane: 'Shm.', Okayama: 'Oka.', Hiroshima: 'Hir.',
  Yamaguchi: 'Ygc.', Tokushima: 'Tks.', Kagawa: 'Kag.', Ehime: 'Ehi.', Kochi: 'Koc.', Fukuoka: 'Fkk.', Saga: 'Sag.', Nagasaki: 'Ngs.',
  Kumamoto: 'Kum.', Oita: 'Oit.', Miyazaki: 'Myz.', Kagoshima: 'Kgs.',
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
const regionKey = (scenario: string, stage: number) => `${scenario}|${stage}`;
function regionsOf(scenario: string, stage: number) {
  let r = REGIONS.get(regionKey(scenario, stage));
  if (!r) {
    const input = paintInput(scenario, false, stage);
    r = { regions: stateRegions(input, 1), seeds: input.seeds, width: input.width, height: input.height };
    REGIONS.set(regionKey(scenario, stage), r);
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
const LOBBY_LIGHT: RGB = [184, 214, 160], LOBBY_DARK: RGB = [30, 92, 44];
const WARRANT: RGB = [192, 58, 48], CONTEMPT: RGB = [120, 26, 30], SUIT: RGB = [222, 168, 84], SHIELD: RGB = [128, 160, 196];

/** Standing laws that work against you. */
const BAD_LAWS: StateLawId[] = ['railTax', 'stockLaw', 'antiPass'];

/** The lobbyist's gains that are laws or favours in force. */
const LAW_GAINS: GainKind[] = ['aidBonds', 'taxRelief', 'rightOfWay', 'granger', 'rivalDelay', 'press', 'judges'];

interface Facts {
  mood: number;
  /** The party holding the house, how firmly, and its seats in words. */
  party: { key: string; margin: number; plurality: boolean; words: string; seats: string } | null;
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
  coming: ReturnType<typeof debates>;
  /** Whether your lobbyist works here. */
  target: boolean;
  /** The bosses of this house: yours, free, or a rival's. */
  bosses: { id: string; stand: BossStand; rival?: string }[];
}

type BossStand = 'mine' | 'free' | 'rival';

function factsOf(game: RailGameState, name: string, coming: ReturnType<typeof debates>): Facts {
  const l = game.legislatures?.[name];
  const legal = game.legal;
  const act = game.aidActs?.[name] ?? 0;
  const gains = game.lobbyGains?.[name] ?? {};
  const laws = [
    ...(act > 0 ? [`railroad aid act, ${act} months`] : []),
    ...LAW_GAINS.filter((k) => (gains[k] ?? 0) > 0).map((k) => `${GAINS[k].label.toLowerCase()}, ${gains[k]} months`),
    ...(['incorporation', 'taxToBudget'] as const).filter((k) => hasLaw(game, name, k)).map((k) => LAW_TITLES[k].replace(/^the /, '')),
  ];
  const badLaws = [
    ...BAD_LAWS.filter((k) => hasLaw(game, name, k)).map((k) => LAW_TITLES[k].replace(/^the /, '')),
    ...roadLawsIn(game, name).map((l) => roadLawTitle(l.kind, l.road).replace(/^the /, '')),
  ];
  const house = houseOf(game, name);
  const c = house ? control(house) : null;
  return {
    party: house && c ? { key: c.party, margin: c.margin, plurality: c.plurality, words: controlWords(house), seats: `${seatWords(house)}${house.black ? `, ${house.black} of them Black` : ''}` } : null,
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
    target: isTarget(game, name),
    bosses: bossesNow(game).filter((id) => BOSSES[id]!.body === name).map((id) => {
      if (game.bosses?.mine[id]) return { id, stand: 'mine' as const };
      const sold = game.bosses?.sold[id];
      if (sold) return { id, stand: 'rival' as const, rival: worldOf(game).scenario.barons.find((b) => b.id === sold.baron)?.name };
      return { id, stand: 'free' as const };
    }),
  };
}

function colorOf(f: Facts, overlay: Overlay): RGB {
  switch (overlay) {
    case 'mood':
      if (f.bought > 0) return OWNED;
      return f.mood >= 0 ? mix(NEUTRAL, FRIENDLY, Math.min(1, f.mood / 0.8)) : mix(NEUTRAL, HOSTILE, Math.min(1, -f.mood / 0.6));
    case 'party':
      if (!f.party) return PAPER;
      return mix(PAPER, rgbOf(PARTIES[f.party.key]?.color ?? '#9a9a9a'), f.party.plurality ? 0.3 : Math.min(0.95, 0.45 + f.party.margin * 1.5));
    case 'influence':
      return mix(PAPER, INFLUENCE, Math.min(1, f.inf / 2) ** 0.7);
    case 'lobbyist':
      return f.target ? mix(LOBBY_LIGHT, LOBBY_DARK, Math.min(1, f.inf / 2) ** 0.8) : PAPER;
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

function tipOf(name: string, f: Facts, overlay: Overlay, game: RailGameState): string {
  const head = `${name} ${f.bought > 0 ? `is bought for ${f.bought} more months` : `is ${moodWord(f.mood).toLowerCase()}`}.`;
  const coming = f.coming.length ? ` Coming up soon, ${f.coming.map((d) => d.title).join(', ')}.` : '';
  switch (overlay) {
    case 'mood': return `${head}${coming}`;
    case 'party': return f.party ? `${name} — ${f.party.words}. ${f.party.seats}.` : `No record for ${name}.`;
    case 'influence': return `${name} — ${influenceWords(f.inf)}.${coming}`;
    case 'lobbyist': {
      const who = lobbyistName(game);
      const spend = lobbySpend(game, name);
      return `${name} — ${f.target ? `${who} works here${spend ? `, ${formatDollars(spend)} a month` : ''}` : `${who} does not work here`}, ${influenceWords(f.inf)}.`;
    }
    case 'public': return f.opinion === null ? `None of your roads run in ${name}.` : `In ${name} the public is ${opinionWord(f.opinion)}${f.opinionWhy ? ` (${f.opinionWhy})` : ''}.`;
    case 'laws': {
      const all = [...(f.rateLaw ? ['a rate law caps your rates'] : []), ...f.badLaws, ...f.laws];
      return `${name} — ${all.length ? all.join(', ') : 'no railroad law in force'}.`;
    }
    case 'warrants': {
      const bits = [
        ...f.warrants.map((w) => `${w.contempt ? 'a bench warrant for contempt' : 'a warrant'} (${w.cause})`),
        ...(f.judgments ? [`${f.judgments} judgment${f.judgments > 1 ? 's' : ''} to pay`] : []),
        ...(f.suits ? [`${f.suits} suit${f.suits > 1 ? 's' : ''} before the courts`] : []),
        ...(f.judges ? ['the judges are friendly'] : []),
      ];
      return `${name} — ${bits.length ? bits.join(', ') : 'nothing against you'}.`;
    }
  }
}

function influenceWords(inf: number): string {
  if (inf >= 2) return inNation(eraOf(), 'the state house is yours', 'the committees are yours', 'the ministry is yours', 'the governor is yours');
  if (inf >= 1) return 'a good many friends';
  if (inf >= 0.4) return 'some friends';
  if (inf > 0.02) return 'a few friends';
  return 'no friends there';
}

/** The key under the map: a swatch and a word for each colour the overlay uses. */
const KEYS: Record<Overlay, [RGB, string][]> = {
  party: [],
  mood: [[HOSTILE, 'Hostile'], [NEUTRAL, 'Wary'], [FRIENDLY, 'Friendly'], [OWNED, 'Bought']],
  public: [[HOSTILE, 'Angry'], [NEUTRAL, 'Grumbling'], [FRIENDLY, 'Content']],
  laws: [[GOOD_LAW, 'In your favor'], [RATE_LAW, 'Against you'], [MIXED, 'Both']],
  influence: [[mix(PAPER, INFLUENCE, 0.35), 'A few friends'], [INFLUENCE, 'The house is yours']],
  lobbyist: [[PAPER, 'Not worked'], [LOBBY_LIGHT, 'He works here'], [LOBBY_DARK, 'Much done']],
  warrants: [[WARRANT, 'Warrant'], [CONTEMPT, 'Contempt'], [SUIT, 'Suit or judgment'], [SHIELD, 'Friendly judges']],
};

const rgbOf = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** The Party key: the parties that hold a house on the map, most houses first. */
function partyKey(facts: Map<string, Facts>): [RGB, string][] {
  const n = new Map<string, number>();
  for (const f of facts.values()) if (f.party) n.set(f.party.key, (n.get(f.party.key) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => [rgbOf(PARTIES[k]?.color ?? '#9a9a9a'), PARTIES[k]?.name ?? k]);
}

/** Where a boss stands with you, by the colour of his hat. */
const BOSS_WORD: Record<BossStand, string> = { mine: 'on your retainer', free: 'to be had', rival: 'working for a rival' };

/** A rolled scroll: a bill before the house. Drawn in a 16-unit box. */
function ScrollGlyph() {
  return (
    <>
      <path d="M4.2 3.2h8.3a1.6 1.6 0 0 1 0 3.2h-1.4v6.2a1.6 1.6 0 0 1-1.6 1.6H3.4" className="sheet" />
      <path d="M4.2 3.2a1.6 1.6 0 0 0-1.6 1.6v6.6h3.2v1.6a1.6 1.6 0 0 1-3.2 0" className="sheet" />
      <path d="M6.4 6.6h3M6.4 9h3M6.4 11.4h2" className="lines" />
    </>
  );
}

/** A top hat: a boss. Drawn in a 16-unit box. */
function HatGlyph() {
  return (
    <>
      <path d="M5 2.5h6v8.2H5z" className="crown" />
      <path d="M1.8 12.2c2-1 4.1-1.5 6.2-1.5s4.2.5 6.2 1.5" fill="none" />
      <path d="M5 8.6h6" className="band" />
    </>
  );
}

/** What the map tooltip is showing: a state, its bills, or one of its bosses. */
type Hover = { kind: 'state' | 'bills'; name: string; x: number; y: number } | { kind: 'boss'; name: string; boss: string; x: number; y: number };

/** The state menu opened by a left click: where, and on which body. */
interface Menu { body: string; x: number; y: number }

/**
 * Where on the map the national body's tile goes: a corner of open water big
 * enough for it, bottom right first. As fractions of the map, or null.
 */
function waterCorner(reg: StateRegions, wFrac: number, hFrac: number): { left: number; top: number } | null {
  const pad = 0.012;
  const corners: [number, number][] = [[1 - pad - wFrac, 1 - pad - hFrac], [pad, 1 - pad - hFrac], [1 - pad - wFrac, pad], [pad, pad]];
  for (const [left, top] of corners) {
    let wet = 0, all = 0;
    for (let j = 0; j <= 10; j++) {
      for (let i = 0; i <= 14; i++) {
        const x = Math.floor((left + (wFrac * i) / 14) * (reg.W - 1)), y = Math.floor((top + (hFrac * j) / 10) * (reg.H - 1));
        all++;
        if (reg.water[y * reg.W + x]) wet++;
      }
    }
    if (wet / all >= 0.97) return { left, top };
  }
  return null;
}

/**
 * The map of the legislatures. Hover a state for its details; left-click it
 * for its special projects, its bosses and whether your lobbyist works there;
 * right-click it to open its own page. Under each name a scroll marks bills
 * before the house and a hat marks each boss. Congress sits in a tile out at
 * sea where the map has room for it.
 */
export function LegislatureMap({ network, game, act, onSelect, head }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; onSelect: (s: Selection) => void;
  head?: ReactNode;
}) {
  const [overlay, setOverlayState] = useState<Overlay>(() => (OVERLAYS.find((o) => o.id === read(OVERLAY_KEY))?.id ?? 'lobbyist'));
  const setOverlay = (o: Overlay) => { setOverlayState(o); write(OVERLAY_KEY, o); };
  const stage = game.germany?.stage ?? 0;
  const [r, setR] = useState<ReturnType<typeof regionsOf> | null>(() => REGIONS.get(regionKey(game.scenarioId, stage)) ?? null);
  // Worked out after the first paint, so opening the drawer never waits on it.
  useEffect(() => {
    if (r && REGIONS.get(regionKey(game.scenarioId, stage)) === r) return;
    const t = window.setTimeout(() => setR(regionsOf(game.scenarioId, stage)), 0);
    return () => window.clearTimeout(t);
  }, [game.scenarioId, stage, r]);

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

  const facts = useMemo(() => {
    const coming = debates(game);
    const out = new Map<string, Facts>();
    for (const name of Object.keys(LEGISLATURES)) if (game.legislatures?.[name]) out.set(name, factsOf(game, name, coming));
    return out;
    // The game state is replaced each tick, so this follows it.
  }, [game]);
  const [hover, setHover] = useState<Hover | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);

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
  const hoverName = hover?.name;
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
    const lit = menu?.body ?? hoverName;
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
          else if (lit && lab && bodies[lab] === lit) c = mix(c, [255, 255, 255], 0.3);
        }
        out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [r, cssWidth, overlay, facts, hoverName, menu?.body]);

  const at = (e: { clientX: number; clientY: number }) => {
    const rect = box.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  // The glyphs under the names and the Congress tile keep their own tooltips.
  const onGlyph = (e: { target: EventTarget }) => e.target instanceof Element && !!e.target.closest('.legis-glyph, .legis-congress');
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (onGlyph(e)) return;
    const p = at(e);
    const name = bodyAt(p.x, p.y);
    setHover(name ? { kind: 'state', name, x: e.clientX, y: e.clientY } : null);
  };
  const open = (body: string, x: number, y: number) => { setHover(null); setMenu(menu?.body === body ? null : { body, x, y }); };
  const click = (e: MouseEvent<HTMLDivElement>) => {
    if (onGlyph(e)) return;
    const p = at(e);
    const name = bodyAt(p.x, p.y);
    if (name) open(name, e.clientX, e.clientY);
    else setMenu(null);
  };
  const context = (e: MouseEvent<HTMLDivElement>) => {
    if (onGlyph(e)) return;
    const p = at(e);
    const name = bodyAt(p.x, p.y);
    if (!name) return;
    e.preventDefault();
    setMenu(null);
    setHover(null);
    onSelect({ kind: 'state', id: name });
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
  const labels = (r?.seeds ?? []).filter((s) => s.at[0] >= 0 && s.at[1] >= 0 && s.at[0] <= width && s.at[1] <= height).filter((s, i, all) => all.findIndex((o) => o.name === s.name) === i);

  // Congress is a chip above the map on every American map, always in the same place.
  // Another country's national body sits in its tile out at sea, if the map has the room; otherwise a chip too.
  const cssHeight = cssWidth * (height / width);
  const atSea = CONGRESS !== 'Congress';
  const tile = useMemo(() => (atSea && r?.regions && cssWidth ? waterCorner(r.regions, Math.min(0.4, 96 / cssWidth), Math.min(0.4, 44 / Math.max(1, cssHeight))) : null), [atSea, r, cssWidth, cssHeight]);
  const congress = facts.get(CONGRESS);
  const chips = offMap(game).filter((n) => !(n === CONGRESS && tile && congress));

  const keyDown = (e: KeyboardEvent, body: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const rect = (e.currentTarget as Element).getBoundingClientRect();
      open(body, rect.left + rect.width / 2, rect.bottom);
    } else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) {
      e.preventDefault();
      onSelect({ kind: 'state', id: body });
    }
  };
  const glyphHover = (kind: 'bills' | 'boss', name: string, boss?: string) => (e: PointerEvent<Element>) => {
    e.stopPropagation();
    setHover(kind === 'boss' ? { kind, name, boss: boss!, x: e.clientX, y: e.clientY } : { kind, name, x: e.clientX, y: e.clientY });
  };
  const glyphClick = (body: string) => (e: MouseEvent<Element>) => { e.stopPropagation(); open(body, e.clientX, e.clientY); };
  const glyphContext = (body: string) => (e: MouseEvent<Element>) => { e.preventDefault(); e.stopPropagation(); setMenu(null); onSelect({ kind: 'state', id: body }); };

  /** The scroll and hats under a name, in map units, centred on 0. */
  const glyphs = (body: string, f: Facts, size: number) => {
    const n = (f.coming.length ? 1 : 0) + f.bosses.length;
    if (!n) return null;
    const gap = size * 0.15;
    let x = -(n * size + (n - 1) * gap) / 2;
    const out: ReactNode[] = [];
    if (f.coming.length) {
      out.push(
        <svg key="bills" className={`legis-glyph legis-scroll${f.coming.some((d) => d.mine) ? ' mine' : ''}`} x={x} y={0} width={size} height={size} viewBox="0 0 16 16"
          onPointerMove={glyphHover('bills', body)} onPointerLeave={() => setHover(null)} onClick={glyphClick(body)} onContextMenu={glyphContext(body)}>
          <rect width="16" height="16" fill="transparent" stroke="none" />
          <ScrollGlyph />
        </svg>,
      );
      x += size + gap;
    }
    for (const b of f.bosses) {
      out.push(
        <svg key={b.id} className={`legis-glyph legis-hat ${b.stand}`} x={x} y={0} width={size} height={size} viewBox="0 0 16 16"
          onPointerMove={glyphHover('boss', body, b.id)} onPointerLeave={() => setHover(null)} onClick={glyphClick(body)} onContextMenu={glyphContext(body)}>
          <rect width="16" height="16" fill="transparent" stroke="none" />
          <HatGlyph />
        </svg>,
      );
      x += size + gap;
    }
    return out;
  };

  /** The same glyphs in a line of text, for the Congress tile and the chips. */
  const inline = (body: string, f: Facts, live: boolean) => (
    <span className="legis-inline-glyphs" aria-hidden="true">
      {f.coming.length > 0 && (
        <svg className={`legis-glyph legis-scroll inline${f.coming.some((d) => d.mine) ? ' mine' : ''}`} width="18" height="18" viewBox="0 0 16 16"
          onPointerMove={live ? glyphHover('bills', body) : undefined} onPointerLeave={live ? () => setHover(null) : undefined}><ScrollGlyph /></svg>
      )}
      {f.bosses.map((b) => (
        <svg key={b.id} className={`legis-glyph legis-hat inline ${b.stand}`} width="16" height="16" viewBox="0 0 16 16"
          onPointerMove={live ? glyphHover('boss', body, b.id) : undefined} onPointerLeave={live ? () => setHover(null) : undefined}><HatGlyph /></svg>
      ))}
    </span>
  );

  const tipFor = (h: Hover): ReactNode => {
    const f = facts.get(h.name);
    if (!f) return null;
    if (h.kind === 'state') return tipOf(h.name, f, overlay, game);
    if (h.kind === 'boss') {
      const b = f.bosses.find((x) => x.id === h.boss);
      if (!b) return null;
      const spec = BOSSES[b.id]!;
      return <><strong>{spec.name}</strong>, {spec.machine}: {b.stand === 'rival' ? `working for ${b.rival ?? 'a rival'}` : BOSS_WORD[b.stand]}{b.stand === 'free' ? `, ${formatDollars(bossPrice(game, b.id))} a month` : ''}.</>;
    }
    return (
      <>
        <strong>Before {houseWords(h.name)}</strong>
        {f.coming.map((d, i) => (
          <div key={i} className="legis-tip-bill">
            {d.title}{d.mine ? ' (yours)' : ''}: {d.waiting ? 'waits for the bill before it' : d.odds !== undefined ? `about ${Math.round(d.odds * 100)} in 100 to pass` : d.detail}
          </div>
        ))}
      </>
    );
  };

  const chip = (name: string) => {
    const f = facts.get(name);
    if (!f) return null;
    const warrant = f.warrants.length > 0;
    return (
      <button key={name} id={legislatureAnchor(name)} className={`state-chip${name === CONGRESS ? ' congress' : ''}${warrant ? ' warrant' : ''}`} aria-label={`${tipOf(name, f, overlay, game)} Click for its projects, or right-click for its page.`}
        onClick={(e) => { const rc = e.currentTarget.getBoundingClientRect(); open(name, rc.left + rc.width / 2, rc.bottom); }}
        onContextMenu={(e) => { e.preventDefault(); onSelect({ kind: 'state', id: name }); }}
        onPointerMove={(e) => { if (!(e.target as Element).closest('.legis-glyph')) setHover({ kind: 'state', name, x: e.clientX, y: e.clientY }); }} onPointerLeave={() => setHover(null)}>
        <span className="legis-swatch" style={{ background: css(colorOf(f, overlay)) }} aria-hidden="true" />
        <span className="state-name">{name.replace(/^the /, 'The ')}</span>
        {inline(name, f, true)}
      </button>
    );
  };

  return (
    <div className="legis-map-wrap">
      {chips.length > 0 && <div className="state-chips">{chips.map(chip)}</div>}
      <div className="legis-overlay-row">
        <div className="segmented legis-overlays" role="radiogroup" aria-label="Show on the map">
          {OVERLAYS.map((o) => (
            <button key={o.id} role="radio" aria-checked={overlay === o.id} className={overlay === o.id ? 'active' : ''} data-tip={o.tip} onClick={() => setOverlay(o.id)}>{o.label}</button>
          ))}
        </div>
        {overlay === 'lobbyist' && <PresetMenu game={game} act={act} />}
        {head}
      </div>
      <div ref={box} className="legis-map" style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc(70vh * ${(width / height).toFixed(3)})` }}
        onPointerMove={move} onPointerLeave={() => setHover(null)} onClick={click} onContextMenu={context}>
        <canvas ref={cv} aria-hidden="true" />
        {!r && <span className="legis-map-wait quiet small">Drawing the states…</span>}
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="group" aria-label="The states">
          {roads.map((d, i) => <path key={i} d={d} className="legis-road" />)}
          {labels.map((s) => {
            const body = bodyFor(s.name);
            const f = body ? facts.get(body) : undefined;
            const dark = f && overlay !== 'laws' ? luminance(colorOf(f, overlay)) < 0.45 : false;
            const g = body && f ? glyphs(body, f, font * 1.4625) : null;
            const markY = g ? font * 2.7 : font * 1.05;
            return (
              <g key={s.name} id={body && s.name === labels.find((o) => bodyFor(o.name) === body)?.name ? legislatureAnchor(body) : undefined}
                className={`legis-label${dark ? ' on-dark' : ''}${f ? '' : ' none'}`} transform={`translate(${LABEL_AT[s.name] ? project(...LABEL_AT[s.name]!).join(',') : `${s.at[0]},${s.at[1]}`})`}
                tabIndex={f ? 0 : undefined} role={f ? 'button' : undefined} aria-label={f && body ? `${SHORT[s.name] ?? s.name}. ${tipOf(body, f, overlay, game)} Enter for its projects.` : undefined}
                onKeyDown={body && f ? (e) => keyDown(e, body) : undefined}>
                <text fontSize={font} textAnchor="middle" dominantBaseline="middle">{SHORT[s.name] ?? s.name}</text>
                {g && <g transform={`translate(0,${font * 0.7})`}>{g}</g>}
                {overlay === 'laws' && f?.rateLaw && <text className="legis-mark rate" fontSize={font * 0.85} y={markY} textAnchor="middle" dominantBaseline="middle">R</text>}
                {overlay === 'warrants' && (f?.warrants.length ?? 0) > 0 && <text className="legis-mark" fontSize={font * 0.85} y={markY} textAnchor="middle" dominantBaseline="middle">{'✶'.repeat(Math.min(3, f!.warrants.length))}</text>}
              </g>
            );
          })}
        </svg>
        {tile && congress && (
          <button id={legislatureAnchor(CONGRESS)} className={`legis-congress${menu?.body === CONGRESS ? ' open' : ''}`} style={{ left: `${tile.left * 100}%`, top: `${tile.top * 100}%`, background: css(colorOf(congress, overlay)) }}
            aria-label={`${tipOf(CONGRESS, congress, overlay, game)} Click for its projects, or right-click for its page.`}
            onClick={(e) => { e.stopPropagation(); open(CONGRESS, e.clientX, e.clientY); }}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setMenu(null); onSelect({ kind: 'state', id: CONGRESS }); }}
            onPointerMove={(e) => { if (!(e.target as Element).closest('.legis-glyph')) setHover({ kind: 'state', name: CONGRESS, x: e.clientX, y: e.clientY }); }}
            onPointerLeave={() => setHover(null)}>
            <span className={luminance(colorOf(congress, overlay)) < 0.45 ? 'on-dark' : ''}>{CONGRESS.replace(/^the /, 'The ')}</span>
            {inline(CONGRESS, congress, true)}
          </button>
        )}
      </div>
      <div className="legis-key quiet small" aria-label="Key">
        {(overlay === 'party' ? partyKey(facts) : KEYS[overlay]).map(([c, word]) => <span key={word}><i style={{ background: css(c) }} />{word}</span>)}
        <span className="legis-key-road"><i />Your roads</span>
        <span className="legis-key-glyph"><svg className="legis-scroll inline" width="13" height="13" viewBox="0 0 16 16"><ScrollGlyph /></svg>Bills</span>
        <span className="legis-key-glyph" data-tip="Green is yours, gold is to be had, and red is a rival's.">
          <svg className="legis-hat inline mine" width="12" height="12" viewBox="0 0 16 16"><HatGlyph /></svg>
          <svg className="legis-hat inline free" width="12" height="12" viewBox="0 0 16 16"><HatGlyph /></svg>
          <svg className="legis-hat inline rival" width="12" height="12" viewBox="0 0 16 16"><HatGlyph /></svg>Bosses
        </span>
      </div>
      {hover && !menu && facts.get(hover.name) && createPortal(
        <LegisTip x={hover.x} y={hover.y}>{tipFor(hover)}</LegisTip>,
        document.body,
      )}
      {menu && facts.get(menu.body) && (
        <StateMenu network={network} game={game} act={act} body={menu.body} x={menu.x} y={menu.y} facts={facts.get(menu.body)!} onClose={() => setMenu(null)}
          onPage={() => { setMenu(null); onSelect({ kind: 'state', id: menu.body }); }} />
      )}
    </div>
  );
}

/** The broad selections of where the lobbyist works, as a drop-down of checkboxes. */
function PresetMenu({ game, act }: { game: RailGameState; act: (a: RailAction) => void }) {
  const presets = game.lobbyPresets ?? [];
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const away = (e: globalThis.MouseEvent) => { if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false; };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);
  return (
    <details ref={ref} className="legis-presets">
      <summary data-tip="Broad selections of where he works. Click a state to add or drop it by hand.">{presets.length ? `${presets.length} selection${presets.length > 1 ? 's' : ''}` : 'Where he works'}</summary>
      <div className="legis-presets-pop">
        {PRESET_ORDER.map((p) => {
          const on = presets.includes(p);
          const list = presetBodies(game, p);
          return (
            <label key={p} className="check" data-tip={`${PRESETS[p].blurb} (${list.join(', ') || 'none just now'})`}>
              <input type="checkbox" checked={on} onChange={() => act({ type: 'lobbyPreset', preset: p, on: !on })} /> {PRESETS[p].label}
            </label>
          );
        })}
      </div>
    </details>
  );
}

/**
 * A state's menu: whether your lobbyist works there, every special project
 * with its price and odds, and its bosses. Choosing a project opens its order
 * right under it, to pick a charter or a bill and pay for it.
 */
function StateMenu({ network, game, act, body, x, y, facts, onClose, onPage }: {
  network: Network; game: RailGameState; act: (a: RailAction) => void; body: string; x: number; y: number; facts: Facts;
  onClose: () => void; onPage: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x + 8, top: y + 8 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    setPos({ left: Math.max(8, Math.min(x + 8, window.innerWidth - w - 8)), top: Math.max(8, Math.min(y + 8, window.innerHeight - h - 8)) });
  }, [x, y, body]);
  useEffect(() => {
    const away = (e: globalThis.MouseEvent) => {
      const t = e.target as Element;
      if (ref.current?.contains(t) || t.closest?.('.legis-map, .state-chip')) return;
      onClose();
    };
    const key = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key); };
  }, [onClose]);
  const l = hired(game);
  const who = lobbyistName(game);
  const on = isTarget(game, body);
  const spend = lobbySpend(game, body);
  const kinds = projectsFor(body);
  const bosses = facts.bosses;
  return createPortal(
    <div ref={ref} className="legis-menu" role="dialog" aria-label={`${body} special projects`} style={pos}>
      <div className="legis-menu-head">
        <strong>{body.replace(/^the /, 'The ')}</strong>
        <span className="quiet small">{facts.bought > 0 ? `bought, ${facts.bought} mo.` : moodWord(facts.mood).toLowerCase()}</span>
        <button className="link small" onClick={onPage} data-tip="Its people, officials, roads and laws (or right-click the state)">Open page</button>
        <button className="close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      <label className="check legis-menu-works" data-tip={l ? `${who} spends his budget where he works. ${influenceWords(facts.inf)}.` : 'Hire a lobbyist from your agents, and he will start here'}>
        <input type="checkbox" checked={on} onChange={(e) => act({ type: 'lobbyTarget', body, on: e.target.checked })} />
        {who} works here{on && spend ? <span className="quiet small"> · {formatDollars(spend)}/mo</span> : null}
      </label>
      <h4 className="label">Special projects</h4>
      <ProjectList network={network} game={game} act={act} body={body} kinds={kinds} />
      {facts.coming.length > 0 && (
        <>
          <h4 className="label">Before the house</h4>
          <ul className="plain small legis-menu-bills">
            {facts.coming.map((d, i) => <li key={i}>{d.title}{d.mine ? ' (yours)' : ''}: <span className="quiet">{d.waiting ? 'waits' : d.odds !== undefined ? `about ${Math.round(d.odds * 100)} in 100 to pass` : d.detail}</span></li>)}
          </ul>
        </>
      )}
      {bosses.length > 0 && (
        <>
          <h4 className="label">{inNation(game.scenarioId, 'Bosses', 'Election agents', 'Friends at court', 'Friends in office')}</h4>
          <ul className="plain legis-menu-bosses">{bosses.map((b) => <BossRow key={b.id} game={game} act={act} id={b.id} />)}</ul>
        </>
      )}
    </div>,
    document.body,
  );
}

/** A body's short name, as the map writes it. */
export const shortName = (body: string): string => SHORT[body] ?? body;

const luminance = ([r, g, b]: RGB) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** The national body, and any legislature with no state on the map, which the map cannot show. */
export function offMap(game: RailGameState): string[] {
  const { width, height } = mapSize();
  const drawn = new Set([...STATE_NAMES, ...QUIET_STATES].filter((s) => { const [x, y] = project(...s.at); return x >= 0 && y >= 0 && x <= width && y <= height; }).map((s) => bodyFor(s.name)).filter(Boolean));
  return Object.keys(LEGISLATURES).filter((n) => game.legislatures?.[n] && (n === CONGRESS || !drawn.has(n)));
}

/** The map's hover tip, centred above the cursor so it never hides the state pointed at; below only where the top of the window leaves no room. */
function LegisTip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.max(6, Math.min(x - w / 2, window.innerWidth - w - 6));
    const above = y - h - 16;
    const top = above >= 6 ? above : Math.min(y + 20, window.innerHeight - h - 6);
    setPos((p) => (p && p.left === left && p.top === top ? p : { left, top }));
  }, [x, y, children]);
  return (
    <div ref={ref} className="tooltip legis-tip" role="tooltip" style={pos ?? { left: x, top: y, visibility: 'hidden' }}>{children}</div>
  );
}
