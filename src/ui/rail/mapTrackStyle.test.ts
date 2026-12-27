import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildNetwork } from '../../sim/rail/network';
import { trunkLines1865 } from '../../sim/rail/scenarios/trunkLines1865';
import { RailMap, drawnLines } from './RailMap';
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
    expect(cityTrack).toContain('class="hit"');
    const broad=segments.find(s=>s.gauge!=='standard'&&!s.beyond)!;
    expect(group(base,broad.key)).toContain('stroke="var(--land)" stroke-width="2"');
    const [from,to]=chicago.key.split('|')[1]!.split('~');
    const works=renderToStaticMarkup(createElement(RailMap,{network,selection:null,route:null,onSelect:()=>{},
      projects:[{id:'m1-work',railroad:chicago.railroad,from:from!,to:to!,stage:'building',upgrade:'double',cost:100,spent:40,miles:1}]}));
    expect(group(works,chicago.key)).toContain('stroke-dasharray="0.4 2"');
    expect(group(works,chicago.key)).toContain('stroke-linecap="butt"');
  });
});
