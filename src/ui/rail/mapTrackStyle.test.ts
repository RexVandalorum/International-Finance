import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildNetwork } from '../../sim/rail/network';
import { trunkLines1865 } from '../../sim/rail/scenarios/trunkLines1865';
import { RailMap, drawnLines, lineKey, project, shoreLines } from './RailMap';
import { longestWaterRun } from './waterways';
import { MAX_TRACK_SCREEN_SCALE, trackInk, trackPaint, trackDash, trafficWidth } from './mapTrackStyle';

const ordinary = { selected: false, double: false, broad: false, beyond: false };

describe('M1 cartographic track ink', () => {
  it('preserves overview sizes and caps screen thickness on narrow and wide maps', () => {
    expect(trackInk(1300, 900)).toBe(1);
    expect(trackInk(1300, 1440)).toBe(1);
    for (const screenWidth of [390, 830, 1440, 2560]) {
      for (const viewWidth of [1300, 650, 1300/6]) {
        const ink = trackInk(viewWidth, screenWidth);
        expect(ink).toBeGreaterThan(0);
        expect(ink).toBeLessThanOrEqual(1);
        const screenScale = screenWidth / viewWidth;
        expect(trackPaint({ ...ordinary, ink }).width * screenScale).toBeCloseTo(3 * Math.min(screenScale, MAX_TRACK_SCREEN_SCALE));
      }
    }
    expect(trackInk(0, 900)).toBe(1);
    expect(trackInk(1300, 0)).toBe(1);
    expect(trackInk(NaN, 900)).toBe(1);
  });

  it('retains ownership-map distinctions, rounded solid strokes and intentional dashes', () => {
    const ink = 0.25;
    const single = trackPaint({ ...ordinary, ink });
    expect(single).toMatchObject({ width: 0.75, cap: 'round', routeWidth: 2.25, hitWidth: 3.5 });
    expect(single.dash).toBeUndefined();
    expect(trackPaint({ ...ordinary, ink, double: true }).width).toBe(1);
    expect(trackPaint({ ...ordinary, ink, selected: true }).width).toBe(1.25);
    expect(trackPaint({ ...ordinary, ink, broad: true })).toMatchObject({ width: 1.5, gaugeGap: 0.5, cap: 'round' });
    expect(trackPaint({ ...ordinary, ink, broad: true, selected: true })).toMatchObject({ width: 1.875, gaugeGap: 0.625 });
    const external = trackPaint({ ...ordinary, ink, broad: true, beyond: true });
    expect(external).toMatchObject({ width: 0.75, cap: 'butt', dash: '1.75 1.25' });
    expect(external.gaugeGap).toBeUndefined();
    expect(trackDash(ink, 5, 4)).toBe('1.25 1');
  });

  it('preserves relative traffic encoding and keeps even busy track clickable', () => {
    const ink=0.35;
    const low=trackPaint({...ordinary,ink,trafficTons:10_000});
    const high=trackPaint({...ordinary,ink,trafficTons:1_000_000,selected:true});
    expect(low.width).toBeCloseTo(trafficWidth(10_000)*ink);
    expect(high.width).toBeCloseTo((trafficWidth(1_000_000)+2)*ink);
    expect(high.width).toBeGreaterThan(low.width);
    expect(high.hitWidth).toBeGreaterThanOrEqual(high.width);
    const external=trackPaint({...ordinary,ink,beyond:true,broad:true,trafficTons:0});
    expect(external.cap).toBe('round');
    expect(external.dash).toBeUndefined(); // traffic mode has always been solid
    expect(external.gaugeGap).toBeUndefined();
  });

  it('renders Chicago pilot tracks on their original segment paths and retains broad-gauge and work styling', () => {
    const network=buildNetwork(trunkLines1865);
    const base=renderToStaticMarkup(createElement(RailMap,{network,selection:null,route:null,onSelect:()=>{}}));
    const segments=drawnLines(network);
    const chicago=segments.find(s=>s.key.includes('chicago') && s.gauge==='standard' && !s.beyond)!;
    expect(chicago).toBeDefined();
    const group=(markup:string,key:string)=>{
      const offset=markup.indexOf('data-track-key="'+key+'"');
      expect(offset).toBeGreaterThanOrEqual(0);
      return markup.slice(offset,markup.indexOf('</g>',offset));
    };
    const cityTrack=group(base,chicago.key);
    expect(cityTrack).toContain('d="'+chicago.d+'"');
    expect(cityTrack).toContain('stroke-linecap="round"');
    expect(cityTrack).not.toContain('stroke-dasharray');
    const pick = base.slice(base.indexOf('data-pick-key="' + chicago.key + '"'));
    expect(pick.slice(0, pick.indexOf('</path>'))).toContain('d="' + chicago.d + '"');
    expect(pick.slice(0, pick.indexOf('</path>'))).toContain('pointer-events="stroke"');
    expect(base.indexOf('data-pick-key="' + chicago.key + '"')).toBeLessThan(base.indexOf('data-track-key="' + chicago.key + '"'));
    const broad=segments.find(s=>s.gauge!=='standard'&&!s.beyond)!;
    expect(group(base,broad.key)).toContain('stroke="var(--land)" stroke-width="2"');
    const [from,to]=chicago.key.split('|')[1]!.split('~');
    const works=renderToStaticMarkup(createElement(RailMap,{network,selection:null,route:null,onSelect:()=>{},
      projects:[{id:'m1-work',railroad:chicago.railroad,from:from!,to:to!,stage:'building',upgrade:'double',cost:100,spent:40,miles:1}]}));
    expect(group(works,chicago.key)).toContain('stroke-dasharray="0.4 2"');
    expect(group(works,chicago.key)).toContain('stroke-linecap="butt"');
  });
  it('joins ordinary same-road through tracks on the actual Trunk Line Wars map', () => {
    const network = buildNetwork(trunkLines1865);
    renderToStaticMarkup(createElement(RailMap, { network, selection: null, route: null, onSelect: () => {} }));
    const drawn = new Map(drawnLines(network).map(s => [s.key, s]));
    let checked = 0;
    for (const road of network.scenario.railroads) {
      const incident = new Map<string, { other: string; from: boolean; key: string }[]>();
      for (const s of road.segments) {
        if (!network.cities.has(s.from) || !network.cities.has(s.to)) continue;
        const key = lineKey(road.id, s.from, s.to);
        expect(drawn.has(key)).toBe(true);
        if (s.junction) continue;
        for (const [id, other, from] of [[s.from, s.to, true], [s.to, s.from, false]] as const) {
          const arms = incident.get(id) ?? [];
          arms.push({ other, from, key });
          incident.set(id, arms);
        }
      }
      for (const [id, arms] of incident) {
        const city = network.cities.get(id)!;
        if (arms.length !== 2 || city.edge || city.inset) continue;
        const [a, b] = arms as [typeof arms[number], typeof arms[number]];
        const ca = network.cities.get(a.other)!, cb = network.cities.get(b.other)!;
        if (ca.inset || cb.inset) continue;
        const [x, y] = project(city.lon, city.lat);
        const [ax, ay] = project(ca.lon, ca.lat), [bx, by] = project(cb.lon, cb.lat);
        const cosine = ((ax-x)*(bx-x)+(ay-y)*(by-y))/(Math.hypot(ax-x, ay-y)*Math.hypot(bx-x, by-y));
        if (!Number.isFinite(cosine) || cosine > -.15) continue;
        const endpoint = (arm: typeof a) => {
          const path = drawn.get(arm.key)!.d;
          const points = path.match(/[ML]-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+/g) ?? [];
          expect(points.length, arm.key + ' has drawable coordinates').toBeGreaterThanOrEqual(2);
          expect(points.join(''), arm.key + ' has a valid polyline').toBe(path);
          return (arm.from ? points[0]! : points.at(-1)!).slice(1).split(',').map(Number);
        };
        expect(endpoint(a), road.id + ' at ' + id).toEqual(endpoint(b));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('brings every ordinary Chicago approach to its station marker without merging track keys', () => {
    const network = buildNetwork(trunkLines1865);
    const markup = renderToStaticMarkup(createElement(RailMap, { network, selection: null, route: null, onSelect: () => {} }));
    const city = network.cities.get('chicago')!;
    const center = project(city.lon, city.lat);
    const lines = drawnLines(network);
    const keys = new Set<string>();
    for (const road of network.scenario.railroads) {
      for (const s of road.segments) {
        if (s.junction || (s.from !== city.id && s.to !== city.id)) continue;
        const other = network.cities.get(s.from === city.id ? s.to : s.from);
        if (!other || other.inset) continue;
        const key = lineKey(road.id, s.from, s.to);
        const line = lines.find(l => l.key === key)!;
        expect(line).toBeDefined();
        const points = line.d.match(/[ML]-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+/g) ?? [];
        expect(points.length).toBeGreaterThanOrEqual(2);
        const [x, y] = (s.from === city.id ? points[0]! : points.at(-1)!).slice(1).split(',').map(Number);
        expect(Math.hypot(x! - center[0], y! - center[1]), key).toBeLessThanOrEqual(.08);
        expect(markup).toContain('data-track-key="' + key + '"');
        keys.add(key);
      }
    }
    expect(keys.size).toBeGreaterThanOrEqual(5);
  });

  it('keeps the Chicago ordinary approaches out of broad stretches of rendered water', () => {
    const network = buildNetwork(trunkLines1865);
    renderToStaticMarkup(createElement(RailMap, { network, selection: null, route: null, onSelect: () => {} }));
    const shores = shoreLines();
    const lines = drawnLines(network).filter(s => !s.beyond && s.key.split('|')[1]!.split('~').includes('chicago'));
    expect(lines.length).toBeGreaterThanOrEqual(5);
    for (const line of lines) {
      const points = (line.d.match(/[ML]-?[0-9]+[.][0-9]+,-?[0-9]+[.][0-9]+/g) ?? [])
        .map(p => p.slice(1).split(',').map(Number) as [number, number]);
      expect(points.length).toBeGreaterThanOrEqual(2);
      // Only the historical narrow crossing allowance plus SVG rounding
      // tolerance is allowed: a long lake crossing is a rendering regression.
      expect(longestWaterRun(points, shores), line.key).toBeLessThanOrEqual(6.2);
    }
  });
});

describe('a map drawn larger', () => {
  it('thickens its track zoomed out as far as it is drawn larger, and no further', () => {
    expect(trackInk(1950, 1280, 1.5)).toBe(1.5);
    expect(trackInk(1300, 1280, 1.5)).toBeCloseTo(1.25 * 1300 / 1280);
    expect(trackInk(200, 1280, 1.5)).toBeCloseTo(1.25 * 200 / 1280);
    expect(trackInk(1950, 1280)).toBe(1);
  });
});
