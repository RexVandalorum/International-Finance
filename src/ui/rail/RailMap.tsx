import { useMemo } from 'react';
import type { Network } from '../../sim/rail/network';
import type { City, Route } from '../../sim/rail/types';
import { BOUNDS, LABELS, LAKES, RIVERS, SEAS } from './geography';
import { baronColor, type Controllers, type Selection } from './selection';

const WIDTH = 1100;
const MID_LAT = (BOUNDS.north + BOUNDS.south) / 2;
const X_SCALE = Math.cos((MID_LAT * Math.PI) / 180);
const K = WIDTH / ((BOUNDS.east - BOUNDS.west) * X_SCALE);
const HEIGHT = Math.round((BOUNDS.north - BOUNDS.south) * K);

export function project(lon: number, lat: number): [number, number] {
  return [(lon - BOUNDS.west) * X_SCALE * K, (BOUNDS.north - lat) * K];
}

const path = (pts: [number, number][], close: boolean) =>
  pts.map(([lon, lat], i) => `${i ? 'L' : 'M'}${project(lon, lat).map((n) => n.toFixed(1)).join(',')}`).join('') + (close ? 'Z' : '');

export type MapMode = 'control' | 'traffic';

interface Props {
  network: Network;
  selection: Selection;
  route: Route | null;
  onSelect: (s: Selection) => void;
  mode?: MapMode;
  /** Tons and passengers over each stretch last month, keyed railroad|from~to. */
  density?: Record<string, number>;
  controllers?: Controllers;
  /** Lines being chartered or built, drawn as dashes. */
  projects?: { id: string; owner?: string; from: string; to: string; stage: 'charter' | 'building'; spent: number; cost: number }[];
}

/** Line width for a month's traffic: 100,000 tons is about 9px. */
export function trafficWidth(tons: number): number {
  return 1 + Math.sqrt(Math.max(tons, 0) / 1000) * 0.8;
}

interface DrawnSegment {
  key: string;
  railroad: string;
  baron?: string;
  gauge: string;
  double: boolean;
  points: string;
}

/** A period railroad map of the network: water, track coloured by who controls it, and cities. */
export function RailMap({ network, selection, route, onSelect, mode = 'control', density = {}, controllers, projects = [] }: Props) {
  const ctl = (id: string) => controllers?.[id] ?? network.railroads.get(id)?.baron;
  const segments = useMemo(() => layoutSegments(network), [network]);
  const routeKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const leg of route?.legs ?? []) {
      for (let i = 1; i < leg.cities.length; i++) keys.add(`${leg.railroad}|${pairKey(leg.cities[i - 1]!, leg.cities[i]!)}`);
    }
    return keys;
  }, [route]);

  const focusRailroads = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === 'railroad') return new Set([selection.id]);
    if (selection.kind === 'baron') return new Set(network.scenario.railroads.filter((r) => ctl(r.id) === selection.id).map((r) => r.id));
    return new Set((network.edges.get(selection.id) ?? []).map((e) => e.railroad.id));
  }, [selection, network, controllers]);

  const dim = (railroad: string) => (route ? !routeKeysHas(routeKeys, railroad) : focusRailroads ? !focusRailroads.has(railroad) : false);

  return (
    <svg className="rail-map" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label="Map of the railroads between New York and Chicago">
      <defs>
        <pattern id="water-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="var(--water)" />
          <path d="M0 3H6" stroke="var(--water-line)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="var(--land)" onClick={() => onSelect(null)} />
      {[...SEAS, ...LAKES].map((w) => (
        <path key={w.name} d={path(w.points, true)} fill="url(#water-hatch)" stroke="var(--shore)" strokeWidth="1" />
      ))}
      {RIVERS.map((r) => (
        <path key={r.name} d={path(r.points, false)} fill="none" stroke="var(--shore)" strokeWidth={r.name === 'Erie Canal' ? 1 : 1.6} strokeDasharray={r.name === 'Erie Canal' ? '5 3' : undefined} opacity="0.8" />
      ))}
      {[...SEAS, ...LAKES].filter((w) => w.label).map((w) => {
        const [x, y] = project(...w.label!);
        return <text key={w.name} x={x} y={y} className="water-label" textAnchor="middle">{w.name}</text>;
      })}

      <g className="track">
        {segments.map((s) => {
          const color = baronColor(network, ctl(s.railroad));
          const faded = dim(s.railroad);
          const selected = selection?.kind === 'railroad' && selection.id === s.railroad;
          const onRoute = routeKeys.has(s.key);
          const name = network.railroads.get(s.railroad)!.name;
          return (
            <g key={s.key} opacity={faded ? 0.18 : 1} className="segment" onClick={(e) => { e.stopPropagation(); onSelect({ kind: 'railroad', id: s.railroad }); }}>
              <title>{mode === 'traffic' ? `${name}: ${Math.round(density[s.key] ?? 0).toLocaleString('en-US')} tons and passengers last month` : name}</title>
              {onRoute && <polyline points={s.points} fill="none" strokeLinejoin="round" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round" opacity="0.35" />}
              {mode === 'traffic' ? (
                <polyline points={s.points} fill="none" strokeLinejoin="round" strokeLinecap="round" stroke={color} strokeWidth={trafficWidth(density[s.key] ?? 0) + (selected ? 2 : 0)} opacity="0.85" />
              ) : s.gauge !== 'standard' ? (
                <>
                  <polyline points={s.points} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={selected ? 6.5 : 5} />
                  <polyline points={s.points} fill="none" strokeLinejoin="round" stroke="var(--land)" strokeWidth={selected ? 2.5 : 1.8} />
                </>
              ) : (
                <polyline points={s.points} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={selected ? 4.5 : s.double ? 3.2 : 2.4} />
              )}
              {mode === 'control' && <polyline points={s.points} fill="none" strokeLinejoin="round" stroke={color} strokeWidth={selected ? 9 : 7} strokeDasharray="1.2 7" />}
              <polyline points={s.points} fill="none" strokeLinejoin="round" stroke="transparent" strokeWidth="14" className="hit" />
            </g>
          );
        })}
      </g>

      <g className="projects">
        {projects.map((p) => {
          const a = network.cities.get(p.from)!;
          const b = network.cities.get(p.to)!;
          const [ax, ay] = project(a.lon, a.lat);
          const [bx, by] = project(b.lon, b.lat);
          const done = p.stage === 'building' ? p.spent / p.cost : 0;
          const ink = baronColor(network, p.owner ?? 'player');
          return (
            <g key={p.id} className="project-line">
              <title>{p.stage === 'charter' ? 'Awaiting a charter' : `Under construction, ${Math.round(done * 100)}% done`}</title>
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke={ink} strokeWidth="2" strokeDasharray="5 4" opacity={p.stage === 'charter' ? 0.45 : 0.8} />
              {done > 0 && <line x1={ax} y1={ay} x2={ax + (bx - ax) * done} y2={ay + (by - ay) * done} stroke={ink} strokeWidth="3" />}
            </g>
          );
        })}
      </g>

      <g className="cities">
        {network.scenario.cities.map((c) => {
          const [x, y] = project(c.lon, c.lat);
          const r = 2.8 + Math.sqrt(c.population) / 170;
          const label = LABELS[c.id] ?? { dx: 8, dy: 4, anchor: 'start' as const };
          const selected = selection?.kind === 'city' && selection.id === c.id;
          const onRoute = route && (route.from === c.id || route.to === c.id);
          const choose = () => onSelect({ kind: 'city', id: c.id });
          return (
            <g
              key={c.id}
              className={`city${selected ? ' selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${c.name}, ${c.state}`}
              onClick={(e) => { e.stopPropagation(); choose(); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } }}
            >
              <circle cx={x} cy={y} r={Math.max(r + 6, 10)} fill="transparent" />
              <circle cx={x} cy={y} r={r} fill={selected || onRoute ? 'var(--accent)' : 'var(--paper)'} stroke="var(--ink)" strokeWidth="1.5" />
              {c.population > 150_000 && <circle cx={x} cy={y} r={r * 0.4} fill="var(--ink)" />}
              <text x={x + label.dx} y={y + label.dy} textAnchor={label.anchor} className={`city-label${c.population > 100_000 ? ' big' : ''}`}>{c.name}</text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function routeKeysHas(keys: Set<string>, railroad: string) {
  for (const k of keys) if (k.startsWith(`${railroad}|`)) return true;
  return false;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}~${b}` : `${b}~${a}`);

/** Straight track between cities, with lines that share a corridor drawn side by side. */
function layoutSegments(network: Network): DrawnSegment[] {
  const byPair = new Map<string, { railroad: string; baron?: string; gauge: string; double: boolean; from: string; to: string; via?: [number, number][] }[]>();
  for (const r of network.scenario.railroads) {
    for (const s of r.segments) {
      const k = pairKey(s.from, s.to);
      const list = byPair.get(k) ?? [];
      list.push({ railroad: r.id, baron: r.baron, gauge: r.gauge, double: !!s.double, from: s.from, to: s.to, via: s.via });
      byPair.set(k, list);
    }
  }
  const out: DrawnSegment[] = [];
  for (const [k, list] of byPair) {
    const [a, b] = k.split('~').map((id) => network.cities.get(id)!) as [City, City];
    const [ax, ay] = project(a.lon, a.lat);
    const [bx, by] = project(b.lon, b.lat);
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    list.forEach((s, i) => {
      const off = (i - (list.length - 1) / 2) * 7;
      const start = network.cities.get(s.from)!;
      const end = network.cities.get(s.to)!;
      const pts: [number, number][] = [
        project(start.lon, start.lat),
        ...(s.via ?? []).map(([lon, lat]) => project(lon, lat)),
        project(end.lon, end.lat),
      ];
      out.push({
        key: `${s.railroad}|${k}`, railroad: s.railroad, baron: s.baron, gauge: s.gauge, double: s.double,
        points: pts.map(([x, y]) => `${(x + nx * off).toFixed(1)},${(y + ny * off).toFixed(1)}`).join(' '),
      });
    });
  }
  return out;
}
