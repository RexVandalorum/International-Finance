/**
 * Where the map's names and resource marks go, so that none lies on another.
 *
 * Every town and city's name tries the spots round its dot (the hand-set spot
 * in LABELS first) and takes the first one that is clear of every name, mark
 * and dot already down, preferring spots off the track. Its resource marks go
 * on the far side of the dot from its name. Bigger places go first. A name or
 * mark with no clear spot is hidden until the map is zoomed in far enough for
 * it to fit. State names, which are never hidden, may shift a little to make room.
 *
 * Everything here is in map units. A town's name and marks are drawn scaled by
 * `ink` about its dot, as RailMap draws them; water, river, state and terrain
 * names are not. mapLabels.test.ts checks every map at several zooms.
 */

export type Anchor = 'start' | 'middle' | 'end';
export interface Spot { dx: number; dy: number; anchor: Anchor }
export interface Box { x0: number; y0: number; x1: number; y1: number }

/** The map's text styles, as styles.css sets them. */
export type TextStyle = 'big' | 'city' | 'town' | 'edge' | 'place' | 'village' | 'state' | 'water' | 'river' | 'terrain';

// Source Serif 4 advance widths in hundredths of an em, measured in Chromium, one per character of GLYPHS.
const GLYPHS = "0123456789 !\"#$%&'()*+,-./:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^`abcdefghijklmnopqrstuvwxyz{|}~éèüöäßÉ’–ñçâôîíáóú";
const REGULAR = [53,53,53,53,53,53,53,53,53,53,24,29,38,52,52,93,73,18,36,36,46,53,30,32,30,34,30,30,53,53,53,41,83,71,65,66,74,64,61,72,81,38,38,71,62,93,77,74,62,74,69,54,63,76,71,100,67,67,59,33,34,33,53,40,54,62,52,61,53,37,56,64,33,30,59,33,95,64,58,62,60,46,46,36,63,58,84,57,59,49,36,29,36,53,53,53,63,58,54,63,64,22,51,64,52,54,58,33,33,54,58,63];
const ITALIC = [54,54,54,54,54,54,54,54,54,54,23,30,46,57,52,93,70,26,38,38,48,53,30,31,30,34,30,30,53,53,53,46,88,68,62,61,70,60,57,67,77,36,36,69,58,93,75,67,57,67,65,50,59,72,65,92,67,59,56,34,33,34,53,40,55,52,43,56,44,32,51,58,32,27,50,30,87,60,53,54,52,43,38,35,60,51,78,56,51,49,39,29,39,53,44,44,60,53,55,55,60,27,51,60,43,55,53,32,32,55,53,60];
const BOLD = [57,57,57,57,57,57,57,57,57,57,22,34,47,57,56,97,75,23,41,41,46,56,31,35,31,39,31,31,56,56,56,45,91,71,69,66,75,63,61,73,80,40,41,74,61,92,75,75,66,75,73,58,67,76,70,104,68,67,60,38,39,38,56,40,57,64,54,63,55,38,59,66,34,33,64,35,97,66,60,64,63,50,49,38,65,58,87,60,60,51,37,31,37,56,55,55,65,60,57,69,63,25,54,66,54,57,60,34,34,57,60,65];
const FACES = { regular: REGULAR, italic: ITALIC, bold: BOLD };

const STYLES: Record<TextStyle, { size: number; face: keyof typeof FACES; upper?: boolean; spacing?: number; halo: number }> = {
  big: { size: 14, face: 'bold', upper: true, spacing: 0.04, halo: 3 },
  city: { size: 12, face: 'regular', halo: 3 },
  town: { size: 10, face: 'italic', halo: 3 },
  edge: { size: 11, face: 'italic', halo: 3 },
  place: { size: 8.5, face: 'italic', halo: 2 },
  village: { size: 7, face: 'italic', halo: 2 },
  state: { size: 10, face: 'regular', upper: true, spacing: 0.35, halo: 2.5 },
  water: { size: 12, face: 'italic', spacing: 0.12, halo: 0 },
  river: { size: 9, face: 'italic', spacing: 0.08, halo: 2 },
  terrain: { size: 11, face: 'italic', upper: true, spacing: 0.3, halo: 2.5 },
};

/** The font size a style's text is drawn at, before any scaling. */
export function fontSize(style: TextStyle): number {
  return STYLES[style].size;
}

/** How wide a line of text is drawn, in units of its font size. */
export function textEms(text: string, style: TextStyle): number {
  const s = STYLES[style];
  const face = FACES[s.face];
  const shown = s.upper ? text.toUpperCase() : text;
  let w = 0;
  for (const ch of shown) {
    const i = GLYPHS.indexOf(ch);
    w += (i < 0 ? 75 : face[i]!) / 100 + (s.spacing ?? 0);
  }
  return w;
}

/**
 * The boxes a line of text covers, halo included. Turned text is covered by a
 * run of small boxes along its baseline rather than one large one.
 */
export function textBoxes(text: string, style: TextStyle, x: number, y: number, anchor: Anchor, scale = 1, rotate = 0): Box[] {
  const s = STYLES[style];
  const size = s.size * scale;
  const w = textEms(text, style) * size;
  const pad = (s.halo / 2) * scale;
  const top = (s.upper ? 0.67 : 0.72) * size + pad;
  const bottom = (s.upper ? 0.02 : 0.24) * size + pad;
  const left = anchor === 'start' ? 0 : anchor === 'middle' ? -w / 2 : -w;
  if (!rotate) return [{ x0: x + left - pad, y0: y - top, x1: x + left + w + pad, y1: y + bottom }];
  // Along the turned baseline, a box per stretch about as long as the text is tall.
  const a = (rotate * Math.PI) / 180;
  const [ux, uy] = [Math.cos(a), Math.sin(a)];
  const [nx, ny] = [-uy, ux];
  const mid = (bottom - top) / 2;
  const half = (top + bottom) / 2;
  const steps = Math.max(1, Math.ceil(w / (2 * half)));
  const out: Box[] = [];
  for (let i = 0; i < steps; i++) {
    const t = left + ((i + 0.5) / steps) * w;
    const cx = x + ux * t + nx * mid;
    const cy = y + uy * t + ny * mid;
    const r = Math.max(w / steps / 2, half);
    out.push({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r });
  }
  return out;
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

/** A resource mark's radius, its white ring included. */
export const MARK_R = 7.6;
/** From one resource mark to the next. */
export const MARK_STEP = 15;

/** Which way a town's row of resource marks runs from its dot. */
export type MarkWay = 'opposite' | 'right' | 'left' | 'above' | 'below' | 'above-right' | 'above-left' | 'below-right' | 'below-left';
const MARK_WAYS: MarkWay[] = ['opposite', 'right', 'left', 'below', 'above', 'above-right', 'below-right', 'above-left', 'below-left'];

/**
 * Where a town's resource marks sit, about its dot, at ink 1. Most often on
 * the far side of the dot from its name, in a row; with no name, on the right.
 */
export function markSpots(r: number, label: Spot | undefined, count: number, way: MarkWay = 'opposite'): [number, number][] {
  const w = way !== 'opposite' ? way : label?.anchor === 'middle' ? (label.dy < 0 ? 'below' : 'above') : label?.anchor === 'start' ? 'left' : 'right';
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const dy = w.startsWith('below') ? r + 10 : -r - 10;
    if (w === 'above' || w === 'below') out.push([(i - (count - 1) / 2) * MARK_STEP, dy]);
    // A row leaning off to one side, its first mark beside the dot.
    else if (w.includes('-')) out.push([(w.endsWith('right') ? 1 : -1) * (r * 0.5 + 5 + i * MARK_STEP), dy]);
    else out.push([(w === 'right' ? 1 : -1) * (r + 10 + i * MARK_STEP), 0]);
  }
  return out;
}

/** A town or city on the map. */
export interface MapTown {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Its dot's radius. */
  r: number;
  style: 'big' | 'city' | 'town';
  /** How many resource marks it carries. */
  marks: number;
  /** Its hand-set label spot (LABELS), tried first. */
  prefer?: Spot;
  /** People: the larger go down first. */
  people: number;
}

/** A small place or village drawn for the look of the map, never built to. */
export interface MapPlace { key: string; name: string; x: number; y: number; tier: 1 | 2 }

/**
 * Text set by hand: states, water, rivers, mountains, edge towns. Movable text
 * stays where it was set if it can, otherwise shifts a little off the towns.
 */
export interface FixedText {
  key: string; text: string; style: TextStyle; x: number; y: number; anchor: Anchor; rotate?: number; scale?: number; movable?: boolean;
  /** The other places this text may go, in order, each with its own turn: a river's name along the river. Tried in place of the small shifts. */
  spots?: { x: number; y: number; rotate: number }[];
}

export interface LabelInput {
  towns: MapTown[];
  places: MapPlace[];
  fixed: FixedText[];
  /** Town names and marks are drawn scaled by this about their dots. */
  ink: number;
  /** Drawn track as polylines: names keep off it where they can. */
  tracks?: [number, number][][];
}

export interface TownLabel {
  /** Where its name goes, at ink 1; none while it does not fit. */
  spot?: Spot;
  /** Its resource marks' centres, at ink 1 about its dot; empty while they do not fit. */
  marks: [number, number][];
}

/** One thing drawn, for the test to check. */
export interface Drawn { kind: 'dot' | 'name' | 'mark' | 'fixed'; who: string; box: Box; movable?: boolean }

export interface LabelLayout {
  towns: Map<string, TownLabel>;
  /** A place's name spot, at ink 1 about its dot; missing while it does not fit. */
  places: Map<string, Spot>;
  /** How far each piece of hand-set text was shifted, by its key; missing if not at all. */
  moved: Map<string, [number, number]>;
  /** The turn of hand-set text put at one of its other spots, by its key, where it differs from its own. */
  turned: Map<string, number>;
  /** Hand-set text left off at this zoom, to make room for a town: only ever when zoomed well in. */
  hidden: Set<string>;
  /** Every box drawn: dots, names, marks and the hand-set text. */
  drawn: Drawn[];
}

/** Boxes filed by grid cell, to find the ones near a new box quickly. */
class Grid {
  private cells = new Map<number, Box[]>();
  constructor(private size = 32) {}
  private keys(b: Box): number[] {
    const out: number[] = [];
    const s = this.size;
    for (let i = Math.floor(b.x0 / s); i <= Math.floor(b.x1 / s); i++) {
      for (let j = Math.floor(b.y0 / s); j <= Math.floor(b.y1 / s); j++) out.push((i + 4096) * 8192 + j + 4096);
    }
    return out;
  }
  add(b: Box) {
    for (const k of this.keys(b)) {
      const list = this.cells.get(k);
      if (list) list.push(b);
      else this.cells.set(k, [b]);
    }
  }
  hits(b: Box): boolean {
    for (const k of this.keys(b)) for (const o of this.cells.get(k) ?? []) if (overlaps(o, b)) return true;
    return false;
  }
}

/** Points along the drawn track, a few units apart. */
function trackPoints(tracks: [number, number][][]): { count(b: Box): number } {
  const pts: [number, number][] = [];
  for (const line of tracks) {
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1]!;
      const [bx, by] = line[i]!;
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
      for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
  }
  const cells = new Map<number, [number, number][]>();
  const key = (x: number, y: number) => (Math.floor(x / 32) + 4096) * 8192 + Math.floor(y / 32) + 4096;
  for (const p of pts) {
    const k = key(p[0], p[1]);
    const list = cells.get(k);
    if (list) list.push(p);
    else cells.set(k, [p]);
  }
  const count = (b: Box) => {
    let n = 0;
    for (let i = Math.floor(b.x0 / 32); i <= Math.floor(b.x1 / 32); i++) {
      for (let j = Math.floor(b.y0 / 32); j <= Math.floor(b.y1 / 32); j++) {
        for (const [x, y] of cells.get((i + 4096) * 8192 + j + 4096) ?? []) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) n++;
      }
    }
    return n;
  };
  return { count };
}

/** The spots tried round a dot of radius r, for text of the given size: close round it, then a little further out. */
export function spotsAround(r: number, size: number): Spot[] {
  const ring = (gap: number): Spot[] => {
    const up = -(r + gap) - 0.25 * size;
    const down = r + gap + 0.72 * size;
    const side = r + gap + 1;
    const lean = r * 0.7 + gap - 2;
    return [
      { dx: side, dy: 0.3 * size, anchor: 'start' },
      { dx: -side, dy: 0.3 * size, anchor: 'end' },
      { dx: 0, dy: up, anchor: 'middle' },
      { dx: 0, dy: down, anchor: 'middle' },
      { dx: lean, dy: up + 1, anchor: 'start' },
      { dx: lean, dy: down - 1, anchor: 'start' },
      { dx: -lean, dy: up + 1, anchor: 'end' },
      { dx: -lean, dy: down - 1, anchor: 'end' },
      { dx: side, dy: -0.3 * size, anchor: 'start' },
      { dx: side, dy: 0.9 * size, anchor: 'start' },
      { dx: -side, dy: -0.3 * size, anchor: 'end' },
      { dx: -side, dy: 0.9 * size, anchor: 'end' },
    ];
  };
  return [...ring(3.5), ...ring(9)];
}

/** Small shifts for hand-set text, nearest first; turned text slides mostly along its own line. */
function shiftsFor(rotate: number): [number, number][] {
  const a = (rotate * Math.PI) / 180;
  const along: [number, number] = [Math.cos(a), Math.sin(a)];
  const across: [number, number] = [-along[1], along[0]];
  const out: [number, number][] = [[0, 0]];
  const steps: [number, number][] = rotate
    ? [[8, 0], [-8, 0], [16, 0], [-16, 0], [0, 5], [0, -5], [24, 0], [-24, 0], [32, 0], [-32, 0], [16, 5], [-16, 5], [16, -5], [-16, -5], [44, 0], [-44, 0], [0, 10], [0, -10], [56, 0], [-56, 0], [24, 10], [-24, 10], [24, -10], [-24, -10], [70, 0], [-70, 0], [0, 16], [0, -16]]
    : [[0, -6], [0, 6], [0, -12], [0, 12], [-16, 0], [16, 0], [0, -18], [0, 18], [-28, 0], [28, 0], [-16, -12], [16, -12], [-16, 12], [16, 12], [0, -26], [0, 26], [-40, 0], [40, 0], [0, -34], [0, 34], [-28, -20], [28, -20], [-28, 20], [28, 20], [-56, 0], [56, 0], [0, -44], [0, 44]];
  for (const [u, v] of steps) out.push([along[0] * u + across[0] * v, along[1] * u + across[1] * v]);
  return out;
}

const same = (a: Spot, b: Spot) => a.anchor === b.anchor && Math.abs(a.dx - b.dx) < 0.5 && Math.abs(a.dy - b.dy) < 0.5;

/** A dot's box, for names and marks to keep off. */
export function dotBox(x: number, y: number, r: number): Box {
  return { x0: x - r, y0: y - r, x1: x + r, y1: y + r };
}

/** Each town's mark boxes in map units, at the given ink. */
export function markBoxes(t: { x: number; y: number }, marks: [number, number][], ink: number): Box[] {
  return marks.map(([mx, my]) => dotBox(t.x + mx * ink, t.y + my * ink, MARK_R * ink));
}

/** Hand-set text may make way for any town only this far zoomed in (ink 0.65 is zoom 2.5 and closer); for a great city's name, at any zoom. */
const HIDE_TEXT_INK = 0.65;

/**
 * Lay out every name and mark on the map. A town left without its name or
 * marks only because hand-set text is in the way gets that room kept for it,
 * and the layout is made again with the text shifted off it.
 */
export function layoutLabels(input: LabelInput): LabelLayout {
  const people = new Map(input.towns.map((t) => [t.id, t.people]));
  // Kept only if it leaves fewer people's towns short: a great city before many villages.
  const missed = (l: LabelLayout) => input.towns.reduce((n, t) => { const g = l.towns.get(t.id)!; return n + (!g.spot ? 4 : g.marks.length < t.marks ? 1 : 0) * t.people; }, 0);
  let best = place(input, [], new Set());
  let last = best;
  const keep: Box[] = [];
  for (let round = 0; round < 3; round++) {
    const short = new Set<string>();
    const room: Box[] = [];
    for (const t of input.towns) {
      const got = last.towns.get(t.id)!;
      // A great city named keeps its room in the next round.
      if (got.spot && t.style === 'big') room.push(...textBoxes(t.name, t.style, t.x + got.spot.dx * input.ink, t.y + got.spot.dy * input.ink, got.spot.anchor, input.ink).map((b) => ({ ...b, big: true })));
      if (got.spot && got.marks.length >= t.marks) continue;
      short.add(t.id);
      // What stood in its way when its turn came: not the names and marks of the smaller towns after it.
      const near = (b: Box) => b.x1 > t.x - 120 && b.x0 < t.x + 120 && b.y1 > t.y - 60 && b.y0 < t.y + 60;
      const others = last.drawn.filter((d) => near(d.box) && d.who !== t.id && !((d.kind === 'name' || d.kind === 'mark') && (people.get(d.who) ?? Infinity) < t.people));
      const free = (boxes: Box[]) => {
        const hits = others.filter((d) => boxes.some((b) => overlaps(d.box, b)));
        return hits.length > 0 && hits.every((d) => d.movable);
      };
      // Room for its name and marks, or failing that its name alone.
      const options = townOptions(t, input.ink);
      const found = options.find((o) => free([...o.name, ...o.markBoxes])) ?? options.map((o) => ({ ...o, markBoxes: [] })).find((o) => free(o.name));
      if (found) room.push(...found.name.map((b) => (t.style === 'big' ? { ...b, big: true } : b)), ...found.markBoxes);
    }
    if (!short.size) break;
    keep.push(...room);
    // Made again with the room kept; and zoomed well in, also with the towns left short going first.
    last = place(input, keep, input.ink <= HIDE_TEXT_INK && round > 0 ? short : new Set());
    if (missed(last) < missed(best)) best = last;
  }
  return best;
}

interface TownOption { spot: Spot; marks: [number, number][]; name: Box[]; markBoxes: Box[]; rank: number }

/** Every way a town's name and marks could go, with marks clear of the name, ranked by how usual a place it is. */
function townOptions(t: MapTown, ink: number): TownOption[] {
  const tried = spotsAround(t.r, fontSize(t.style));
  const spots = t.prefer ? [t.prefer, ...tried.filter((s) => !same(s, t.prefer!))] : tried;
  const out: TownOption[] = [];
  spots.forEach((spot, i) => {
    const name = textBoxes(t.name, t.style, t.x + spot.dx * ink, t.y + spot.dy * ink, spot.anchor, ink);
    (t.marks ? MARK_WAYS : (['opposite'] as MarkWay[])).forEach((w, j) => {
      const marks = t.marks ? markSpots(t.r, spot, t.marks, w) : [];
      const boxes = markBoxes(t, marks, ink);
      if (!boxes.some((b) => name.some((n) => overlaps(b, n)))) out.push({ spot, marks, name, markBoxes: boxes, rank: i * 0.75 + j * 0.5 });
    });
  });
  return out.sort((a, b) => a.rank - b.rank);
}

function place(input: LabelInput, keep: Box[], first: Set<string>): LabelLayout {
  const { ink } = input;
  const taken = new Grid();
  const drawn: Drawn[] = [];
  const track = trackPoints(input.tracks ?? []);
  const put = (kind: Drawn['kind'], who: string, boxes: Box[], movable?: boolean) => {
    for (const box of boxes) {
      taken.add(box);
      drawn.push({ kind, who, box, movable });
    }
  };

  // The dots first: nothing is written over a town.
  for (const t of input.towns) put('dot', t.id, [dotBox(t.x, t.y, (t.r + 1.5) * ink)]);
  for (const p of input.places) put('dot', p.key, [dotBox(p.x, p.y, (p.tier === 1 ? 2 : 1.5) * ink)]);

  // Room kept for towns that had none, then room each town would want in its usual places, for hand-set text to keep off.
  const kept = new Grid();
  const keptBig = new Grid();
  for (const b of keep) {
    kept.add(b);
    if ((b as Box & { big?: boolean }).big) keptBig.add(b);
  }
  const wanted = new Grid();
  for (const t of input.towns) {
    const s = t.prefer ?? spotsAround(t.r, fontSize(t.style))[0]!;
    for (const b of [...textBoxes(t.name, t.style, t.x + s.dx * ink, t.y + s.dy * ink, s.anchor, ink), ...markBoxes(t, markSpots(t.r, s, t.marks), ink)]) wanted.add(b);
  }
  // Hand-set text: unmovable first, then the rest where set, or shifted a little off the towns.
  const moved = new Map<string, [number, number]>();
  const turned = new Map<string, number>();
  const hidden = new Set<string>();
  const fixed = [...input.fixed].sort((a, b) => Number(!!a.movable) - Number(!!b.movable));
  for (const f of fixed) {
    // Each way the text may go: a shift from where it was set, and its turn there.
    type Way = [number, number, number];
    const own = f.rotate ?? 0;
    const at = ([dx, dy, turn]: Way) => textBoxes(f.text, f.style, f.x + dx, f.y + dy, f.anchor, f.scale ?? 1, turn);
    let d: Way = [0, 0, own];
    if (f.movable) {
      let ways: Way[] = shiftsFor(own).map(([dx, dy]): Way => [dx, dy, own]);
      if (f.spots?.length) {
        // Spots of its own, best first, though any clear of the track before one on it.
        const listed: Way[] = [[0, 0, own], ...f.spots.map((p): Way => [p.x - f.x, p.y - f.y, p.rotate])];
        const onTrack = (w: Way) => at(w).some((b) => track.count(b) > 0);
        ways = [...listed.filter((w) => !onTrack(w)), ...listed.filter(onTrack)];
      }
      const off = (grids: Grid[]) => ways.find((w) => !at(w).some((b) => grids.some((g) => g.hits(b))));
      const found = off([taken, kept, wanted]) ?? off([taken, kept]);
      d = found ?? off([taken]) ?? [0, 0, own];
      // Text that would cover the room kept for a town is left off: when zoomed well in, or to name a great city.
      if (!found && at(d).some((b) => (ink <= HIDE_TEXT_INK ? kept : keptBig).hits(b))) {
        hidden.add(f.key);
        continue;
      }
      if (d[0] || d[1]) moved.set(f.key, [d[0], d[1]]);
      if (d[2] !== own) turned.set(f.key, d[2]);
    }
    put('fixed', f.text, at(d), f.movable);
  }

  const towns = new Map<string, TownLabel>();
  const order = [...input.towns].sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)) || b.people - a.people);
  for (const t of order) {
    const clear = (boxes: Box[]) => !boxes.some((b) => taken.hits(b));
    const onTrack = (boxes: Box[]) => boxes.reduce((n, b) => n + track.count(b), 0);
    const options = townOptions(t, ink);
    // The name and its marks together, nearest their usual places and off the track.
    let best: TownOption | undefined;
    let cost = Infinity;
    for (const o of options) {
      if (o.rank >= cost || !clear(o.name) || !clear(o.markBoxes)) continue;
      const c = o.rank + onTrack(o.name) * 2 + onTrack(o.markBoxes);
      if (c < cost) [best, cost] = [o, c];
    }
    let spot = best?.spot;
    let marks = best?.marks ?? [];
    // No room for both: the name, then its marks wherever they fit beside it.
    if (!best) {
      const named = options.filter((o) => clear(o.name)).sort((a, b) => a.rank + onTrack(a.name) * 2 - (b.rank + onTrack(b.name) * 2))[0];
      spot = named?.spot;
      const name = named?.name ?? [];
      marks = (t.marks ? MARK_WAYS : []).map((w) => markSpots(t.r, spot, t.marks, w))
        .find((m) => { const b = markBoxes(t, m, ink); return clear(b) && !b.some((x) => name.some((n) => overlaps(x, n))); }) ?? [];
    }
    if (spot) put('name', t.id, textBoxes(t.name, t.style, t.x + spot.dx * ink, t.y + spot.dy * ink, spot.anchor, ink));
    put('mark', t.id, markBoxes(t, marks, ink));
    towns.set(t.id, { spot, marks });
  }

  const places = new Map<string, Spot>();
  const placeOrder = [...input.places].sort((a, b) => a.tier - b.tier);
  for (const p of placeOrder) {
    const style = p.tier === 1 ? 'place' : 'village';
    const size = fontSize(style);
    const r = p.tier === 1 ? 1.6 : 1.1;
    const tried = [{ dx: 3.5, dy: 2.5, anchor: 'start' as const }, ...spotsAround(r, size).slice(1)];
    let best: { spot: Spot; cost: number } | undefined;
    tried.forEach((s, i) => {
      const boxes = textBoxes(p.name, style, p.x + s.dx * ink, p.y + s.dy * ink, s.anchor, ink);
      if (boxes.some((b) => taken.hits(b))) return;
      const cost = i * 0.75 + boxes.reduce((n, b) => n + track.count(b), 0) * 2;
      if (!best || cost < best.cost) best = { spot: s, cost };
    });
    if (!best) continue;
    places.set(p.key, best.spot);
    put('name', p.key, textBoxes(p.name, style, p.x + best.spot.dx * ink, p.y + best.spot.dy * ink, best.spot.anchor, ink));
  }
  return { towns, places, moved, turned, hidden, drawn };
}
