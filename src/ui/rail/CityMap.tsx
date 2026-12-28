import { useMemo } from 'react';
import type { City } from '../../sim/rail/types';
import { lotPlaces } from '../../sim/rail/townLots';
import { WORKS_SPECS, type WorksKind } from '../../sim/rail/industry';
import { FILLED, MARK_GLYPH } from './cityMarks';

// A small plan of one town: its water, its streets cut into blocks, the
// railroads coming in from the directions they really run, the public
// buildings on the square, and every works marked by its kind and coloured by
// whose it is. The open lots on the edge of town can be clicked to buy.

export const MAP_W = 360;
export const MAP_H = 230;

export interface MapWorks {
  key: string;
  kind: WorksKind;
  name: string;
  color: string;
  /** Faint while it is building. */
  building?: boolean;
}

export interface MapRoad { id: string; color: string; name: string; toward: [lon: number, lat: number][] }

export type BlockUse = 'square' | 'commerce' | 'homes' | 'yours' | 'houses' | 'open';

export type MapPick = { kind: 'lot'; index: number; use: BlockUse; spot: number } | { kind: 'works'; key: string } | null;

interface Props {
  city: City;
  people: number;
  blocks: number;
  held: number;
  /** Where your blocks stand among the outer lots (lotPlaces). */
  spots?: number[];
  houses: number;
  open: number;
  roads: MapRoad[];
  works: MapWorks[];
  playerColor: string;
  gov: { capital: boolean; hall: boolean; customs: boolean };
  picked: MapPick;
  onPick: (p: MapPick) => void;
}

/** A little seeded stream of numbers, so a town's plan is the same every time. */
function seeded(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Side = 'n' | 's' | 'e' | 'w';
const LAKE_EAST = new Set(['Illinois', 'Wisconsin']);

interface Water { coast?: { side: Side; at: number; path: string }; river?: { path: string; width: number; canal: boolean; a: number; px: number; py: number } }

/** The water on a town's plan: a shore along one side for a lake or sea port, or a river or canal through it. */
function waterOf(city: City, rnd: () => number): Water {
  const out: Water = {};
  const sides: Side[] = ['n', 's', 'e', 'w'];
  if (city.port === 'sea' || city.port === 'lake' || city.water === 'lakes') {
    const side: Side = city.port === 'sea' ? (rnd() < 0.7 ? 'e' : 's') : LAKE_EAST.has(city.state) ? 'e' : city.state === 'Michigan' ? 'w' : city.port === 'lake' || city.water === 'lakes' ? 'n' : sides[Math.floor(rnd() * 4)]!;
    const depth = 0.2 + rnd() * 0.06;
    const at = side === 'n' ? MAP_H * depth : side === 's' ? MAP_H * (1 - depth) : side === 'e' ? MAP_W * (1 - depth) : MAP_W * depth;
    const wig = (n: number) => (Math.sin(n * 0.045 + rnd() * 6) * 5 + Math.sin(n * 0.11) * 2).toFixed(1);
    let d = '';
    if (side === 'n' || side === 's') {
      const edge = side === 'n' ? 0 : MAP_H;
      d = `M0 ${edge}`;
      for (let x = 0; x <= MAP_W; x += 20) d += ` L${x} ${(at + Number(wig(x))).toFixed(1)}`;
      d += ` L${MAP_W} ${edge}Z`;
    } else {
      const edge = side === 'w' ? 0 : MAP_W;
      d = `M${edge} 0`;
      for (let y = 0; y <= MAP_H; y += 20) d += ` L${(at + Number(wig(y))).toFixed(1)} ${y}`;
      d += ` L${edge} ${MAP_H}Z`;
    }
    out.coast = { side, at, path: d };
  }
  const river = city.port === 'river' || city.water === 'river' || city.water === 'ohio' || city.water === 'canal';
  if (river && !(out.coast && city.water !== 'canal' && city.port !== 'river')) {
    const canal = city.water === 'canal' && city.port !== 'river';
    const width = canal ? 4 : city.water === 'ohio' ? 20 : 13;
    // A river runs across the plan, a little off the middle, at its own slant.
    const a = (rnd() - 0.5) * 1.2 + (rnd() < 0.5 ? 0 : Math.PI / 2);
    const px = MAP_W / 2 + (rnd() - 0.5) * 40;
    const py = MAP_H / 2 + (rnd() < 0.5 ? -1 : 1) * (24 + rnd() * 16);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let d = '';
    const amp = canal ? 0 : 6;
    for (let t = -260; t <= 260; t += 20) {
      const w = amp * Math.sin(t / 55 + px);
      const x = px + dx * t - dy * w;
      const y = py + dy * t + dx * w;
      d += `${d ? ' L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    out.river = { path: d, width, canal, a, px, py };
  }
  return out;
}

function inWater(w: Water, x: number, y: number, pad: number): boolean {
  if (w.coast) {
    const { side, at } = w.coast;
    if (side === 'n' && y < at + 6 + pad) return true;
    if (side === 's' && y > at - 6 - pad) return true;
    if (side === 'e' && x > at - 6 - pad) return true;
    if (side === 'w' && x < at + 6 + pad) return true;
  }
  if (w.river) {
    const { a, px, py, width, canal } = w.river;
    const off = Math.abs(-(x - px) * Math.sin(a) + (y - py) * Math.cos(a));
    if (off < width / 2 + pad + (canal ? 2 : 7)) return true;
  }
  return false;
}

interface Cell { x: number; y: number; d: number }

/** Works that stand on the water's edge. */
const WATERSIDE = new Set<WorksKind>(['wharves']);

/** The street corner of the grid nearest a point. */
function snapCorner(x: number, y: number, cx: number, cy: number, grid: number, tilt: number): [number, number] {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const gx = Math.round(((x - cx) * c + (y - cy) * s) / grid) * grid;
  const gy = Math.round((-(x - cx) * s + (y - cy) * c) / grid) * grid;
  return [cx + gx * c - gy * s, cy + gx * s + gy * c];
}

/** The plan of a town, worked out once for its size and water. */
function planOf(city: City, people: number, blocks: number, roads: MapRoad[], kinds: WorksKind[], wantCustoms: boolean) {
  const rnd = seeded(city.id);
  const water = waterOf(city, rnd);
  const r = 30 + 22 * Math.log10(Math.max(1000, people) / 1000);
  let cx = MAP_W / 2;
  let cy = MAP_H / 2;
  if (water.coast) {
    // The town crowds down to its waterfront.
    const { side, at } = water.coast;
    const off = r * 0.75;
    if (side === 'n') cy = Math.min(MAP_H - r * 0.8, at + off);
    if (side === 's') cy = Math.max(r * 0.8, at - off);
    if (side === 'e') cx = Math.max(r, at - off);
    if (side === 'w') cx = Math.min(MAP_W - r, at + off);
  }
  const grid = Math.sqrt((Math.PI * r * r) / Math.max(1, blocks));
  const street = Math.max(1.8, grid * 0.18);
  const size = grid - street;
  const tilt = (rnd() - 0.5) * 0.5;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const cells: Cell[] = [];
  const n = Math.ceil((r * 2.2) / grid) + 2;
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const gx = (i + 0.5) * grid;
      const gy = (j + 0.5) * grid;
      const x = cx + gx * cos - gy * sin;
      const y = cy + gx * sin + gy * cos;
      if (x < size || y < size || x > MAP_W - size || y > MAP_H - size) continue;
      if (inWater(water, x, y, size / 2)) continue;
      cells.push({ x, y, d: Math.hypot(gx, gy * 1.15) + rnd() * grid * 0.9 });
    }
  }
  cells.sort((p, q) => p.d - q.d);
  // Each railroad comes in from the way it really runs.
  const here: [number, number] = [city.lon, city.lat];
  const k = Math.cos((city.lat * Math.PI) / 180);
  const lines = roads.flatMap((road) => road.toward.map((p) => {
    const dx = (p[0] - here[0]) * k;
    const dy = -(p[1] - here[1]);
    const len = Math.hypot(dx, dy) || 1;
    return { road, ang: Math.atan2(dy / len, dx / len) };
  }));
  // Roads that leave by the same way run side by side.
  const lanes = new Map<number, number>();
  const tracks = lines.map((l) => {
    const bucket = Math.round(l.ang / (Math.PI / 10));
    const lane = lanes.get(bucket) ?? 0;
    lanes.set(bucket, lane + 1);
    const off = lane * 4;
    const ox = -Math.sin(l.ang) * off;
    const oy = Math.cos(l.ang) * off;
    const far = 500;
    return { ...l, x1: cx + ox + Math.cos(l.ang) * r * 0.2, y1: cy + oy + Math.sin(l.ang) * r * 0.2, x2: cx + ox + Math.cos(l.ang) * far, y2: cy + oy + Math.sin(l.ang) * far };
  });
  // The waterfront: blocks that touch the shore or the river bank.
  const shore = (c: Cell) => inWater(water, c.x, c.y, size / 2 + grid * 0.75);
  const taken = new Set<Cell>();
  const nearestShore = () => cells.find((c) => !taken.has(c) && shore(c));
  // Moved along the street toward the water until its yard runs down to the edge.
  const toWater = (c: Cell): Cell => {
    let best: Cell = c;
    let fewest = Infinity;
    for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const dx = Math.cos(a + tilt);
      const dy = Math.sin(a + tilt);
      for (let step = 1; step <= grid * 1.5; step++) {
        if (inWater(water, c.x + dx * step, c.y + dy * step, -6)) {
          if (step < fewest) { fewest = step; best = { ...c, x: c.x + dx * Math.max(0, step - 7), y: c.y + dy * Math.max(0, step - 7) }; }
          break;
        }
      }
    }
    return best;
  };
  // Wharves and the like stand on the water; the rest by the tracks at the edge of town.
  const site = new Map<number, Cell>();
  kinds.forEach((kind, i) => {
    if (!WATERSIDE.has(kind)) return;
    const c = nearestShore();
    if (c) { taken.add(c); site.set(i, toWater(c)); }
  });
  const customs = wantCustoms ? nearestShore() : undefined;
  if (customs) taken.add(customs);
  const kept = cells.filter((c) => !taken.has(c)).slice(0, blocks);
  for (const c of kept) taken.add(c);
  const toTrack = (c: Cell) => tracks.reduce((m, t) => {
    const dx = Math.cos(t.ang);
    const dy = Math.sin(t.ang);
    const along = (c.x - t.x1) * dx + (c.y - t.y1) * dy;
    return along < 0 ? m : Math.min(m, Math.abs(-(c.x - t.x1) * dy + (c.y - t.y1) * dx));
  }, Infinity);
  const spare = cells.filter((c) => !taken.has(c)).map((c) => ({ c, score: c.d + (tracks.length ? Math.min(toTrack(c), grid * 3) * 0.8 : 0) })).sort((p, q) => p.score - q.score);
  kinds.forEach((_, i) => {
    if (site.has(i)) return;
    const pick = spare.find(({ c }) => !taken.has(c) && ![...site.values()].some((o) => Math.hypot(o.x - c.x, o.y - c.y) < grid * 1.4));
    const c = pick?.c ?? spare.find(({ c }) => !taken.has(c))?.c;
    if (c) { taken.add(c); site.set(i, c); }
  });
  const sites: [number, number][] = kinds.map((_, i) => {
    const c = site.get(i);
    return c ? [c.x, c.y] : [16 + i * 18, MAP_H - 14];
  });
  // The depot sits on the street corner nearest where the tracks come together.
  const depot = tracks.length ? snapCorner(tracks[0]!.x1, tracks[0]!.y1, cx, cy, grid, tilt) : null;
  // Country roads leave along the grid's axes.
  const axes = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a) => a + tilt);
  return { water, cx, cy, r, size, tilt, kept, tracks, sites, axes, customs, depot };
}

/** The town plan. */
export function CityMap(p: Props) {
  const kindKey = p.works.map((w) => w.kind).join(',');
  const plan = useMemo(() => planOf(p.city, p.people, p.blocks, p.roads, kindKey ? (kindKey.split(',') as WorksKind[]) : [], p.gov.customs), [p.city, p.people, p.blocks, p.roads, kindKey, p.gov.customs]);
  const { water, cx, cy, size, tilt, kept, tracks, axes, sites, customs, depot } = plan;
  const total = kept.length;
  const lotsFrom = Math.max(1, total - p.held - p.open);
  const places = lotPlaces(p.held, p.spots, Math.max(0, total - lotsFrom));
  const useOf = (i: number): BlockUse => {
    if (i === 0) return 'square';
    if (i >= lotsFrom) {
      const at = places.indexOf(i - lotsFrom);
      if (at < 0) return 'open';
      return at < p.houses ? 'houses' : 'yours';
    }
    return i < Math.max(2, Math.round(total * 0.14)) ? 'commerce' : 'homes';
  };
  const deg = (tilt * 180) / Math.PI;
  const picked = p.picked;
  return (
    <svg className="city-map" viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label={`Plan of ${p.city.name}`}>
      <rect className="cm-ground" x="0" y="0" width={MAP_W} height={MAP_H} />
      {axes.map((a, i) => (
        <line key={`road${i}`} className="cm-country-road" x1={cx} y1={cy} x2={cx + Math.cos(a) * 500} y2={cy + Math.sin(a) * 500} />
      ))}
      {water.coast && <path className="cm-water" d={water.coast.path} />}
      {water.river && <path className={`cm-river${water.river.canal ? ' canal' : ''}`} d={water.river.path} strokeWidth={water.river.width} />}
      {kept.map((c, i) => {
        const use = useOf(i);
        const lot = use === 'open' || use === 'yours' || use === 'houses';
        const sel = picked?.kind === 'lot' && picked.index === i;
        const click = lot ? () => p.onPick(sel ? null : { kind: 'lot', index: i, use, spot: i - lotsFrom }) : undefined;
        const tip = use === 'open' ? 'Open lot, click to buy or build' : use === 'yours' ? 'Your lot, click to build on it' : use === 'houses' ? 'Your houses to let' : use === 'square' ? (p.gov.capital ? 'The capitol and the public square' : p.gov.hall ? 'Courthouse and city hall' : 'The village green') : use === 'commerce' ? 'Stores, banks and offices' : 'Houses';
        const fill = use === 'yours' || use === 'houses' ? p.playerColor : undefined;
        return (
          <g key={i} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${deg.toFixed(1)})`} data-tip={tip}
            className={`cm-block ${use}${sel ? ' picked' : ''}${lot ? ' clickable' : ''}`} onClick={click}
            role={lot ? 'button' : undefined} aria-label={lot ? tip : undefined} tabIndex={lot ? 0 : undefined}
            onKeyDown={lot ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click!(); } } : undefined}>
            <rect x={-size / 2} y={-size / 2} width={size} height={size} style={fill ? { fill: use === 'houses' ? fill : 'none', stroke: fill } : undefined} />
            {use === 'houses' && size > 6 && <path className="cm-roofs" d={roofs(size)} />}
            {use === 'square' && <Government size={size} gov={p.gov} />}
          </g>
        );
      })}
      {tracks.map((t, i) => (
        <g key={`rail${i}`} className="cm-rail" data-tip={t.road.name}>
          <line className="cm-ties" x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
          <line x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.road.color} />
        </g>
      ))}
      {depot && (
        <g transform={`translate(${depot[0].toFixed(1)} ${depot[1].toFixed(1)}) rotate(${deg.toFixed(1)})`} data-tip="Depot">
          <rect className="cm-depot" x="-5" y="-3.5" width="10" height="7" />
        </g>
      )}
      {p.gov.customs && customs && (
        <g transform={`translate(${customs.x.toFixed(1)} ${customs.y.toFixed(1)}) rotate(${deg.toFixed(1)})`} data-tip="Customs house">
          <rect className="cm-gov" x="-4" y="-3" width="8" height="6" /><path className="cm-gov-roof" d="M-5-3L0-6.5L5-3z" />
        </g>
      )}
      {p.works.map((w, i) => {
        const [x, y] = sites[i]!;
        const mark = WORKS_SPECS[w.kind].mark;
        const sel = picked?.kind === 'works' && picked.key === w.key;
        const click = () => p.onPick(sel ? null : { kind: 'works', key: w.key });
        return (
          <g key={w.key} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} className={`cm-works${sel ? ' picked' : ''}${w.building ? ' building' : ''}`} data-tip={w.name}
            role="button" aria-label={w.name} tabIndex={0} onClick={click} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(); } }}>
            <rect className="cm-yard" x={-size / 2} y={-size / 2} width={size} height={size} transform={`rotate(${deg.toFixed(1)})`} />
            <circle r="8" fill={w.color} />
            <path d={MARK_GLYPH[mark]} transform="scale(0.95)" fill={FILLED.has(mark) ? '#fff' : 'none'} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}

/** A row of little gables, for a block of houses. */
function roofs(size: number): string {
  const n = Math.max(2, Math.min(4, Math.floor(size / 4)));
  const w = size / n;
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = -size / 2 + i * w;
    d += `M${(x + 0.6).toFixed(1)} ${(size * 0.15).toFixed(1)}L${(x + w / 2).toFixed(1)} ${(-size * 0.22).toFixed(1)}L${(x + w - 0.6).toFixed(1)} ${(size * 0.15).toFixed(1)}`;
  }
  return d;
}

/** The public buildings on the square. */
function Government({ size, gov }: { size: number; gov: Props['gov'] }) {
  const s = Math.max(5, Math.min(9, size * 0.42));
  if (gov.capital) {
    return (
      <g className="cm-capitol">
        <rect x={-s} y={-s * 0.15} width={s * 2} height={s * 0.85} />
        <path d={`M${-s * 0.45} ${-s * 0.15}A${s * 0.45} ${s * 0.55} 0 0 1 ${s * 0.45} ${-s * 0.15}Z`} />
        <line x1="0" y1={-s * 0.7} x2="0" y2={-s * 1.05} />
      </g>
    );
  }
  if (!gov.hall) return <circle className="cm-green" r={s * 0.6} />;
  return (
    <g className="cm-hall">
      <rect x={-s * 0.8} y={-s * 0.3} width={s * 1.6} height={s * 0.9} />
      <path d={`M${-s * 0.95} ${-s * 0.3}L0 ${-s * 0.85}L${s * 0.95} ${-s * 0.3}Z`} />
    </g>
  );
}
