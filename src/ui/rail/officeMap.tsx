import { useMemo, useRef, useState } from 'react';
import { officeBandWidth, officeCenter, officeNames, OFFICE_LABEL_FONT, OFFICE_ZOOM_MAX, type OfficePoint } from './officeMapReadability';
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

/** Room kept around the lines drawn, as a part of their length. */
const MARGIN = 0.12;
const SHAPE = 0.58;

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
  const [savedZoom, setZoom] = useState(1);
  const [savedCenter, setCenter] = useState<OfficePoint>([0.5, 0.5]);
  const [hover, setHover] = useState<[string, string] | null>(null);
  const drag = useRef<{ x: number; y: number; center: OfficePoint } | null>(null);
  const changeZoom = (next: number) => {
    const z = Math.max(1, Math.min(OFFICE_ZOOM_MAX, next));
    setZoom(z);
    // The first close-up follows the busiest legible station rather than
    // the geographical middle of a sparse or disjoint network.
    const first = names[0];
    setCenter(c => officeCenter(savedZoom === 1 && z > 1 && first
      ? [first.at[0] / innerWidth, first.at[1] / innerHeight] : c, z));
  };
  const tall = height ?? Math.round(Math.min(420, Math.max(200, width * SHAPE)));
  const land = useMemo(bareCountry, [network, stage]);
  const lines = useMemo(() => new Map(drawnLines(network).map((s) => [s.key, s.d])), [network, stage]);

  // The view takes in every stretch drawn, with some country around it.
  const spot = (id: string) => { const c = network.cities.get(id); return c ? project(c.lon, c.lat) : undefined; };
  const ends = [...b.bands, ...b.beyond].flatMap((x) => [spot(x.from), spot(x.to)]).filter((p): p is [number, number] => !!p);
  const zoom = ends.length ? savedZoom : 1;
  const center: OfficePoint = ends.length ? savedCenter : [0.5, 0.5];
  const whole = mapSize();
  const [x0, x1] = ends.length ? [Math.min(...ends.map((p) => p[0])), Math.max(...ends.map((p) => p[0]))] : [0, whole.width];
  const [y0, y1] = ends.length ? [Math.min(...ends.map((p) => p[1])), Math.max(...ends.map((p) => p[1]))] : [0, whole.height];
  const room = Math.max(x1 - x0, y1 - y0, 60) * MARGIN + 14;
  const innerWidth = width - 2, innerHeight = tall - 2;
  const baseW = Math.max(x1 - x0 + 2 * room, ((y1 - y0 + 2 * room) * innerWidth) / innerHeight, whole.width / 9);
  const baseH = (baseW * innerHeight) / innerWidth;
  const w = baseW / zoom, h = baseH / zoom;
  const view = { x: (x0 + x1 - baseW) / 2 + baseW * center[0] - w / 2,
    y: (y0 + y1 - baseH) / 2 + baseH * center[1] - h / 2 };
  /** Map units to a pixel. */
  const px = w / innerWidth;
  const place = ([x, y]: [number, number]): OfficePoint => [(x - view.x) / px, (y - view.y) / px];

  const most = Math.max(...b.bands.map((x) => x.size), 1);
  const wide = (n: number) => officeBandWidth(n, most, innerWidth, innerHeight);
  const drawn = b.bands.map((band) => ({ id: `${band.road}|${band.from}|${band.to}`, band, d: lines.get(lineKey(band.road, band.from, band.to)) })).filter((x) => x.d).sort((x, y) => y.band.size - x.band.size);
  const measure = useMemo(() => {
    if (typeof document === 'undefined') return undefined;
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return undefined;
    context.font = OFFICE_LABEL_FONT;
    return (label: string) => context.measureText(label).width;
  }, []);
  const candidates = new Map(b.towns.map(t => [t.id, t.size]));
  // Route endpoints remain discoverable even if they did not make the normal
  // traffic-ranked overview; hover gives them first choice of label space.
  for (const id of hover ?? []) if (!candidates.has(id)) candidates.set(id, 0);
  const names = officeNames([...candidates].flatMap(([id, size]) => {
    const city = network.cities.get(id), p = spot(id);
    return city && p ? [{ id, size, name: city.name, at: place(p), population: city.population, priority: hover?.includes(id) }] : [];
  }), innerWidth, innerHeight, zoom, measure);
  const tip = (band: Band) => bullets(`${network.cities.get(band.from)?.name ?? band.from} to ${network.cities.get(band.to)?.name ?? band.to}`, sizeWords(b.unit, band.size),
    band.lost >= 1 ? `${sizeWords(b.unit, band.lost)} at a loss` : undefined,
    ...band.top.map((t) => `${laneLabel(network, t.lane)}${b.unit === 'tons' ? `, ${FREIGHT_LABEL[laneOf(t.lane).freight].toLowerCase()}` : ''}, ${count(t.size)}`));
  const mark = roundUnder(most * 0.6);
  const lost = b.bands.some((x) => x.lost >= 1);
  return (
    <div className="office-map" ref={box}>
      {ends.length > 0 && <div className="office-map-tools" role="group" aria-label="Traffic map zoom">
        <button type="button" aria-label="Zoom out traffic map" disabled={zoom === 1} onClick={() => changeZoom(zoom - 1)}>−</button>
        <button type="button" aria-label="Zoom in traffic map" disabled={zoom === OFFICE_ZOOM_MAX} onClick={() => changeZoom(zoom + 1)}>+</button>
        <button type="button" disabled={zoom === 1} onClick={() => { changeZoom(1); setCenter([0.5, 0.5]); }}>Reset</button>
      </div>}
      <svg width={width} height={tall} viewBox={`${view.x} ${view.y} ${w} ${h}`} role="img" aria-label={`${name} on the map. The heaviest stretch has ${sizeWords(b.unit, most)}`}
        data-office-zoom={zoom} tabIndex={zoom > 1 ? 0 : undefined} className={zoom > 1 ? 'office-zoomed' : undefined}
        onKeyDown={e => {
          const delta: Record<string, OfficePoint> = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] };
          const step = delta[e.key];
          if (zoom <= 1 || !step) return;
          e.preventDefault();
          setCenter(c => officeCenter([c[0] + step[0] / zoom, c[1] + step[1] / zoom], zoom));
        }}
        onPointerDown={e => {
          if (zoom <= 1 || e.button !== 0 || (e.target as Element).closest('.office-band')) return;
          drag.current = { x: e.clientX, y: e.clientY, center };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          const start = drag.current;
          if (start) setCenter(officeCenter([start.center[0] - (e.clientX - start.x) / (innerWidth * zoom),
            start.center[1] - (e.clientY - start.y) / (innerHeight * zoom)], zoom));
        }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        onLostPointerCapture={() => { drag.current = null; }}>
        <g className="office-land" aria-hidden="true">
          {land.water.map((d, i) => <path key={i} className="office-water" d={d} fillRule="evenodd" />)}
          {land.rivers.map((d, i) => <path key={i} className="office-river" d={d} />)}
          {land.borders.map((d, i) => <path key={i} className="office-border" d={d} />)}
          {drawnLines(network).map((s) => <path key={s.key} className="office-track" d={s.d} />)}
          {b.beyond.map((s) => { const d = lines.get(lineKey(s.road, s.from, s.to)); return d && <path key={`${s.road}${s.from}${s.to}`} className="office-beyond" d={d} />; })}
        </g>
        {/* All the edges lie under all the bands, so that one band runs into the next without a seam. */}
        <g className="office-bands" aria-hidden="true">
          {drawn.map(({ id, band, d }) => <path key={id} className="edge" d={d} style={{ strokeWidth: wide(band.size) + 1.5 }} />)}
          {drawn.map(({ id, band, d }) => band.lost >= 1 && <path key={id} className="lost" d={d} style={{ strokeWidth: wide(band.size) }} />)}
          {drawn.map(({ id, band, d }) => band.size - band.lost >= 1 && <path key={id} className="paid" d={d} style={{ strokeWidth: band.lost >= 1 ? (wide(band.size) * (band.size - band.lost)) / band.size : wide(band.size) }} />)}
        </g>
        {drawn.map(({ id, band, d }) => <path key={id} className={open ? 'office-band opens' : 'office-band'} d={d} style={{ strokeWidth: Math.max(14, wide(band.size)) }} data-tip={tip(band)} onMouseEnter={() => setHover([band.from, band.to])} onMouseLeave={() => setHover(null)} onClick={open && (() => open(band))} />)}
        <g className="office-names" aria-hidden="true">
          {names.map((n) => (
            <g key={n.id} data-office-town={n.id} transform={`translate(${view.x + n.at[0] * px} ${view.y + n.at[1] * px}) scale(${px})`}>
              <circle r={3} />
              <text x={n.dx} y={n.dy} textAnchor={n.anchor}>{n.name}</text>
            </g>
          ))}
        </g>
      </svg>
      {zoom > 1 && <p className="office-map-hint">Drag the map between routes, or use the arrow keys, to pan.</p>}
      <p className="office-key">
        <span className="office-key-band" aria-hidden="true" style={{ height: wide(mark) }} /> {sizeWords(b.unit, mark)}
        {lost && <><span className="office-key-band lost" aria-hidden="true" /> At a loss</>}
        {note && <span className="office-key-note" data-tip={note.tip}>{note.words}</span>}
      </p>
    </div>
  );
}

