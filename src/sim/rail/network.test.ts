import { describe, expect, it } from 'vitest';
import { buildNetwork, citiesServed, findRoute, railroadsAt, routeMiles } from './network';
import { trunkLines1865 } from './scenarios/trunkLines1865';

const net = buildNetwork(trunkLines1865);

describe('trunk line scenario data', () => {
  it('has unique ids and only refers to cities and barons that exist', () => {
    const cityIds = trunkLines1865.cities.map((c) => c.id);
    const baronIds = trunkLines1865.barons.map((b) => b.id);
    expect(new Set(cityIds).size).toBe(cityIds.length);
    expect(new Set(trunkLines1865.railroads.map((r) => r.id)).size).toBe(trunkLines1865.railroads.length);
    for (const r of trunkLines1865.railroads) {
      if (r.baron) expect(baronIds).toContain(r.baron);
      for (const s of r.segments) {
        expect(cityIds).toContain(s.from);
        expect(cityIds).toContain(s.to);
        expect(s.miles).toBeGreaterThan(0);
      }
    }
  });

  it('gives each railroad one connected piece of track', () => {
    for (const r of trunkLines1865.railroads) {
      const reached = new Set([r.segments[0]!.from]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const s of r.segments) {
          if (reached.has(s.from) !== reached.has(s.to)) {
            reached.add(s.from);
            reached.add(s.to);
            grew = true;
          }
        }
      }
      expect(reached.size, r.name).toBe(citiesServed(r).length);
    }
  });

  it('connects every city to New York, and leaves the towns and unbridged far banks off the lines for building to', () => {
    const served = new Set(trunkLines1865.railroads.flatMap((r) => r.segments.flatMap((s) => [s.from, s.to])));
    // Edge towns are reached by their lines beyond the map, some only from their dates (edgeTowns.test.ts).
    for (const c of trunkLines1865.cities.filter((t) => !t.edge)) {
      if ((c.town || c.farBank) && !served.has(c.id)) expect(findRoute(net, 'new-york', c.id), c.name).toBeNull();
      else expect(findRoute(net, 'new-york', c.id), c.name).not.toBeNull();
    }
  });

  it('measures the Erie at 459 miles to Dunkirk and 550 miles in all', () => {
    expect(routeMiles(net.railroads.get('erie')!)).toBe(550);
    const route = findRoute(net, 'new-york', 'dunkirk')!;
    expect(route.legs.map((l) => l.railroad)).toEqual(['erie']);
    expect(route.miles).toBe(459);
  });
});

describe('routes', () => {
  it('ships New York to Chicago in about 900 to 1,000 miles without a break of gauge', () => {
    const route = findRoute(net, 'new-york', 'chicago')!;
    expect(route.miles).toBeGreaterThan(850);
    expect(route.miles).toBeLessThan(1000);
    expect(route.gaugeBreaks).toEqual([]);
    expect(route.legs.length).toBeGreaterThan(1);
    expect(route.interchanges.length).toBe(route.legs.length - 1);
    // Legs join end to end.
    for (let i = 1; i < route.legs.length; i++) expect(route.legs[i]!.from).toBe(route.legs[i - 1]!.to);
  });

  it('marks a break of gauge where the broad-gauge Erie meets a standard line', () => {
    const route = findRoute(net, 'binghamton', 'cleveland')!;
    expect(route.legs[0]!.railroad).toBe('erie');
    expect(route.gaugeBreaks.length).toBe(1);
  });

  it('prefers one company over a slightly shorter route with a break of gauge', () => {
    // Cincinnati to East St. Louis: the broad-gauge O&M is direct, so a standard
    // gauge arrival should still take it only if the detour costs more.
    const direct = findRoute(net, 'cincinnati', 'east-st-louis')!;
    expect(direct.legs.map((l) => l.railroad)).toEqual(['ohio-mississippi']);
    expect(direct.miles).toBe(340);
  });

  it('lists the railroads into Chicago', () => {
    const ids = railroadsAt(net, 'chicago').map((r) => r.id).sort();
    expect(ids).toEqual(['chicago-alton', 'chicago-milwaukee', 'chicago-north-western', 'fort-wayne', 'michigan-central', 'michigan-southern']);
  });

  it('returns a zero route to the same city and null for unknown cities', () => {
    expect(findRoute(net, 'albany', 'albany')!.miles).toBe(0);
    expect(findRoute(net, 'albany', 'atlantis')).toBeNull();
  });
});
