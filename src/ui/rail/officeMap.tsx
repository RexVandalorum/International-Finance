import { useMemo } from 'react';
import type { Band, Bands } from '../../sim/rail/officeBands';
import { laneLabel } from '../../sim/rail/statistician';
import { laneOf } from '../../sim/rail/carriage';
import type { Network } from '../../sim/rail/network';
import { enterScenario } from '../../sim/rail/railGame';
import { stageOf } from '../../sim/rail/era';
import { FREIGHT_LABEL } from '../../sim/rail/traffic';
import { bullets } from './ActionTiles';
import { useWidth } from './officeChart';
import { count, SAY } from './officeFigures';
import { bareCountry, drawnLines, lineKey, mapSize, project } from './RailMap';

// The Office's third picture: traffic as bands along the lines of the game's
// own map, each as wide as what went over it, the way Minard drew it in the
// 1840s. What goes at a loss is the red edge of a band. All widths are on one
// scale, given under the map.

/** The widest band, in pixels, and the least a stretch with any traffic gets. */
const WIDEST = 24;
/** The widest on a small plate. */
const SMALL = 14;
const THINNEST = 1.5;
/** Room kept around the lines drawn, as a part of their length. */
const MARGIN = 0.12;
const SHAPE = 0.58;
/** Names on one plate. */
const NAMES = 14;

const sizeWords = (unit: Bands['unit'], n: number): string => (unit === 'money' ? SAY.money(n) : `${count(n)} ${unit === 'tons' ? 'tons' : 'passengers'}`);

/** A round figure of a good size to show the scale by. */
function roundUnder(x: number): number {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, x)));
  return ([5, 2, 1].find((k) => k * unit <= x) ?? 1) * unit;
}

export function FreightMap({ network, bands: b, name, open, height, note }: { network: Network; bands: Bands; name: string; open?: (band: Band) => void; height?: number; /** What the reader should know of how it was drawn. */ note?: { words: string; tip: string } }) {
  enterScenario(network.scenario.id);
  const stage = stageOf();
  const [box, width] = useWidth();
  const tall = height ?? Math.round(Math.min(420, Math.max(200, width * SHAPE)));
  const land = useMemo(bareCountry, [network, stage]);
  const lines = useMemo(() => new Map(drawnLines(network).map((s) => [s.key, s.d])), [network, stage]);

  // The view takes in every stretch drawn, with some country around it.
  const spot = (id: string) => { const c = network.cities.get(id); return c ? project(c.lon, c.lat) : undefined; };
  const ends = [...b.bands, ...b.beyond].flatMap((x) => [spot(x.from), spot(x.to)]).filter((p): p is [number, number] => !!p);
  const whole = mapSize();
  const [x0, x1] = ends.length ? [Math.min(...ends.map((p) => p[0])), Math.max(...ends.map((p) => p[0]))] : [0, whole.width];
  const [y0, y1] = ends.length ? [Math.min(...ends.map((p) => p[1])), Math.max(...ends.map((p) => p[1]))] : [0, whole.height];
  const room = Math.max(x1 - x0, y1 - y0, 60) * MARGIN + 14;
  const w = Math.max(x1 - x0 + 2 * room, ((y1 - y0 + 2 * room) * width) / tall, whole.width / 9);
  const h = (w * tall) / width;
  const view = { x: (x0 + x1 - w) / 2, y: (y0 + y1 - h) / 2 };
  /** Map units to a pixel. */
  const px = w / width;
  const place = ([x, y]: [number, number]): [number, number] => [(x - view.x) / px, (y - view.y) / px];

  const widest = tall < 200 ? SMALL : WIDEST;
  const most = Math.max(...b.bands.map((x) => x.size), 1);
  const wide = (n: number) => (n > 0 ? Math.max(THINNEST, (n / most) * widest) : 0);
  const drawn = b.bands.map((band) => ({ id: `${band.road}|${band.from}|${band.to}`, band, d: lines.get(lineKey(band.road, band.from, band.to)) })).filter((x) => x.d).sort((x, y) => y.band.size - x.band.size);
  const names = useMemo(() => namesOn(network, b, (id) => { const p = spot(id); return p && place(p); }, width, tall), [network, b, width, tall]);
  const tip = (band: Band) => bullets(`${network.cities.get(band.from)?.name ?? band.from} to ${network.cities.get(band.to)?.name ?? band.to}`, sizeWords(b.unit, band.size),
    band.lost >= 1 ? `${sizeWords(b.unit, band.lost)} at a loss` : undefined,
    ...band.top.map((t) => `${laneLabel(network, t.lane)}${b.unit === 'tons' ? `, ${FREIGHT_LABEL[laneOf(t.lane).freight].toLowerCase()}` : ''}, ${count(t.size)}`));
  const mark = roundUnder(most * 0.6);
  const lost = b.bands.some((x) => x.lost >= 1);
  return (
    <div className="office-map" ref={box}>
      <svg width={width} height={tall} viewBox={`${view.x} ${view.y} ${w} ${h}`} role="img" aria-label={`${name} on the map. The heaviest stretch has ${sizeWords(b.unit, most)}`}>
        <g className="office-land" aria-hidden="true">
          {land.water.map((d, i) => <path key={i} className="office-water" d={d} fillRule="evenodd" />)}
          {land.rivers.map((d, i) => <path key={i} className="office-river" d={d} />)}
          {land.borders.map((d, i) => <path key={i} className="office-border" d={d} />)}
          {drawnLines(network).map((s) => <path key={s.key} className="office-track" d={s.d} />)}
          {b.beyond.map((s) => { const d = lines.get(lineKey(s.road, s.from, s.to)); return d && <path key={`${s.road}${s.from}${s.to}`} className="office-beyond" d={d} />; })}
        </g>
        {/* All the edges lie under all the bands, so that one band runs into the next without a seam. */}
        <g className="office-bands" aria-hidden="true">
          {drawn.map(({ id, band, d }) => <path key={id} className="edge" d={d} style={{ strokeWidth: wide(band.size) + 2.5 }} />)}
          {drawn.map(({ id, band, d }) => band.lost >= 1 && <path key={id} className="lost" d={d} style={{ strokeWidth: wide(band.size) }} />)}
          {drawn.map(({ id, band, d }) => band.size - band.lost >= 1 && <path key={id} className="paid" d={d} style={{ strokeWidth: band.lost >= 1 ? (wide(band.size) * (band.size - band.lost)) / band.size : wide(band.size) }} />)}
        </g>
        {drawn.map(({ id, band, d }) => <path key={id} className={open ? 'office-band opens' : 'office-band'} d={d} style={{ strokeWidth: Math.max(14, wide(band.size)) }} data-tip={tip(band)} onClick={open && (() => open(band))} />)}
        <g className="office-names" aria-hidden="true">
          {names.map((n) => (
            <g key={n.id} transform={`translate(${view.x + n.at[0] * px} ${view.y + n.at[1] * px}) scale(${px})`}>
              <circle r={3} />
              <text x={n.dx} y={n.dy} textAnchor={n.anchor}>{n.name}</text>
            </g>
          ))}
        </g>
      </svg>
      <p className="office-key">
        <span className="office-key-band" aria-hidden="true" style={{ height: wide(mark) }} /> {sizeWords(b.unit, mark)}
        {lost && <><span className="office-key-band lost" aria-hidden="true" /> At a loss</>}
        {note && <span className="office-key-note" data-tip={note.tip}>{note.words}</span>}
      </p>
    </div>
  );
}

interface Name { id: string; name: string; at: [number, number]; dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }

/** The names of the busiest towns, each on a side where it runs into no other. */
function namesOn(network: Network, b: Bands, place: (id: string) => [number, number] | undefined, width: number, height: number): Name[] {
  const taken: [number, number, number, number][] = [];
  const out: Name[] = [];
  const clear = (r: [number, number, number, number]) => r[0] >= 2 && r[1] >= 2 && r[2] <= width - 2 && r[3] <= height - 2 && taken.every((t) => r[2] < t[0] || r[0] > t[2] || r[3] < t[1] || r[1] > t[3]);
  for (const { id } of b.towns) {
    if (out.length >= NAMES) break;
    const at = place(id);
    const name = network.cities.get(id)?.name;
    if (!at || !name) continue;
    const long = name.length * 6.1;
    const [x, y] = at;
    const sides: [Name['anchor'], number, number, [number, number, number, number]][] = [
      ['start', 9, 4, [x + 7, y - 7, x + 11 + long, y + 7]],
      ['end', -9, 4, [x - 11 - long, y - 7, x - 7, y + 7]],
      ['middle', 0, -12, [x - long / 2, y - 23, x + long / 2, y - 9]],
      ['middle', 0, 20, [x - long / 2, y + 9, x + long / 2, y + 23]],
    ];
    const side = sides.find(([, , , box]) => clear(box));
    if (!side) continue;
    taken.push(side[3], [x - 4, y - 4, x + 4, y + 4]);
    out.push({ id, name, at, dx: side[1], dy: side[2], anchor: side[0] });
  }
  return out;
}
