import { describe, expect, it } from 'vitest';
import { buildNetwork, findRoute, routeFinderForOrigin, routeTreeCacheStats, ROUTE_TREE_CACHE_LIMIT, roadPair } from './network';
import { candidateRoutes, planFlows } from './traffic';
import { getRailScenario, worldOf, type BuiltSegment } from './railGame';
import type { Sandbox } from './sandbox';
import type { City, RailScenario, Railroad, Segment } from './types';

const city = (id: string): City => ({ id, name: id, state: 'X', lat: 0, lon: 0, population: 100000, ships: { grain: 100, passengers: 100 } });
const road = (id: string, segments: Segment[], gauge: Railroad['gauge'] = 'standard'): Railroad => ({ id, name: id, short: id, gauge, chartered: 1840, control: 'Board', stock: 1000000, bonds: 0, segments, blurb: '' });
const line = (from: string, to: string, miles: number): Segment => ({ from, to, miles });
const fixture = (railroads: Railroad[], ids = ['a', 'b', 'c', 'd', 'e']): RailScenario => ({ ...getRailScenario('indiana-1840'), cities: ids.map(city), railroads });

describe('route search lifetime', () => {
  it('builds the same routes in a scoped search, preserving ties, exclusions, interchange and spur mileage', () => {
    const scenario = fixture([
      road('first', [line('a', 'b', 30), line('b', 'c', 30), { ...line('b','d',10), junction: { on: ['b','c'], at: [0,0], along: [7,23] } }]),
      road('second', [line('a', 'c', 60)]),
      road('broad', [line('b', 'd', 5)], 'broad'),
    ]);
    const net = buildNetwork(scenario, { [roadPair('first','second')]: -5 });
    const scoped = routeFinderForOrigin(net, 'a');
    for (const to of ['a','b','c','d','e','missing']) {
      for (const excluded of [undefined, new Set(['first']), new Set(['second']), new Set(['broad','first'])]) {
        expect(scoped(to, excluded)).toEqual(findRoute(net, 'a', to, excluded));
      }
    }
    expect(scoped('c')!.legs[0]!.railroad).toBe('second'); // first discovery settles the equal-cost tie
    expect(scoped('d', new Set(['broad']))!.miles).toBe(47);
    expect(scoped('e')).toBeNull();
  });

  it('does not retain planner trees in the ambient network cache and keeps identical reusable books', () => {
    const net = buildNetwork(fixture([road('first',[line('a','b',20),line('b','c',20)]),road('second',[line('a','c',45),line('c','d',25)])]));
    const planned = planFlows(net);
    expect(planned.book.size).toBeGreaterThan(0);
    expect(routeTreeCacheStats(net)).toEqual({ trees: 0, states: 0 });
    for (const [key, routes] of planned.book) {
      const [a,b] = key.split('>') as [string,string];
      expect(routes).toEqual(candidateRoutes(net,a,b));
    }
    const counts = routeTreeCacheStats(net);
    const reused = planFlows(net, planned.book);
    expect(reused.flows).toEqual(planned.flows);
    for (const [k, routes] of reused.book) expect(routes).toBe(planned.book.get(k));
    expect(routeTreeCacheStats(net)).toEqual(counts);
  });

  it('bounds ambient trees and gives identical routes after eviction', () => {
    const ids = Array.from({ length: ROUTE_TREE_CACHE_LIMIT + 5 }, (_, i) => 'c'+i);
    const net = buildNetwork(fixture([road('line', ids.slice(1).map((id,i) => line(ids[i]!, id, 12)))], ids));
    const expected = findRoute(net, ids[0]!, ids[1]!);
    for (const id of ids.slice(1)) findRoute(net, id, ids[0]!);
    expect(routeTreeCacheStats(net).trees).toBe(ROUTE_TREE_CACHE_LIMIT);
    expect(findRoute(net, ids[0]!, ids[1]!)).toEqual(expected);
    expect(routeTreeCacheStats(net).trees).toBe(ROUTE_TREE_CACHE_LIMIT);
    // Route objects returned to a caller cannot mutate a later reconstruction.
    expected!.legs[0]!.cities.push('garbage');
    expect(findRoute(net, ids[0]!, ids[1]!)!.legs[0]!.cities).toEqual(ids.slice(0,2));
  });
});

describe('world route-cache identity', () => {
  const base = getRailScenario('indiana-1840');
  const [a,b,c,d] = base.cities.slice(0,4).map(city => city.id) as [string,string,string,string];
  const sandbox = (madeRoads: Railroad[]): Sandbox => ({ startYear:1840, endYear:null, history:false, closed:base.railroads.map(r => r.id), madeRoads });
  it('separates sandbox layouts with the same generated railroad id', () => {
    const first = { scenarioId:base.id, sandbox:sandbox([road('made-1',[line(a,b,30)])]) };
    const second = { scenarioId:base.id, sandbox:sandbox([road('made-1',[line(a,c,55)])]) };
    const w1 = worldOf(first);
    const w2 = worldOf(second);
    expect(w2).not.toBe(w1);
    expect(w2.flows).not.toBe(w1.flows);
    expect(findRoute(w2.network,a,b)).toBeNull();
    expect(findRoute(w2.network,a,c)!.miles).toBe(55);
    expect(worldOf(first)).toBe(w1);
  });
  it('invalidates an edited track prefix including spur weights; appended track cannot reuse stale routes', () => {
    const built: BuiltSegment[] = [{ railroad:'made-1', ...line(a,b,30) }];
    const state = { scenarioId:base.id, sandbox:sandbox([road('made-1',[])]), built };
    const w1 = worldOf(state);
    expect(findRoute(w1.network,a,b)!.miles).toBe(30);
    built[0]!.miles = 40;
    built.push({ railroad:'made-1', ...line(b,c,10), junction:{ on:[a,b], at:[0,0], along:[5,35] } });
    const w2 = worldOf(state);
    expect(w2).not.toBe(w1);
    expect(findRoute(w2.network,a,c)!.miles).toBe(15);
    expect(w2.flows).toEqual(planFlows(w2.network).flows);
    built[1]!.junction!.along[0] = 8;
    expect(findRoute(worldOf(state).network,a,c)!.miles).toBe(18);
    expect(worldOf(state).flows).toEqual(planFlows(worldOf(state).network).flows);
  });
  it('preserves plans on cosmetic renames but invalidates gauge, contract, cuts and mergers', () => {
    const state = { scenarioId:base.id, sandbox:sandbox([road('made-1',[line(a,b,30)]),road('made-2',[line(b,c,25),line(c,d,20)])]) };
    const original=worldOf(state);
    expect(worldOf({...state,renamed:{'made-1':{name:'Renamed',short:'RN'}}}).flows).toBe(original.flows);
    const gauge=worldOf({...state,gauges:{'made-1':'broad'}});
    expect(gauge.flows).not.toBe(original.flows);
    expect(findRoute(gauge.network,a,c)!.gaugeBreaks).toEqual([b]);
    const agreement=worldOf({...state,trunks:{pairs:{[roadPair('made-1','made-2')]:-10}}});
    expect(agreement.flows).not.toBe(original.flows);
    const cut=worldOf({...state,cut:{'made-2':[[b,c].sort().join('~')]}});
    expect(findRoute(cut.network,a,c)).toBeNull();
    const merged=worldOf({...state,merged:{'made-2':'made-1'}});
    expect(findRoute(merged.network,a,c)!.legs).toHaveLength(1);
  });
});
