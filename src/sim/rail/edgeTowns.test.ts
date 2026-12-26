import { describe, expect, it } from 'vitest';
import { surveyProblem } from './building';
import { BEYOND, edgeMonth, edgeSide, lineKey, onMapCities } from './edgeTowns';
import { GATEWAY_HISTORY } from './gateway';
import { GERMAN_OPENINGS } from './scenarios/germanCalendar';
import { findRoute, railroadsAt } from './network';
import { getRailScenario, newRailGame, RAIL_SCENARIOS, worldOf } from './railGame';
import { endTurn } from './month';

// Where each scenario's edge towns lie off its map.
const SIDES: Record<string, Record<string, string>> = {
  'trunk-lines-1865': { 'edge-kansas-city': 'west', 'edge-omaha': 'west', 'edge-st-paul': 'west', 'edge-nashville': 'south', 'edge-quebec': 'north' },
  'ny-central-1853': { 'edge-philadelphia': 'south', 'edge-chicago': 'west', 'edge-montreal': 'north' },
  'railway-mania-1844': { 'edge-dublin': 'west', 'edge-paris': 'east', 'edge-aberdeen': 'north' },
  'railway-interest-1848': { 'edge-belfast': 'west', 'edge-dublin': 'west', 'edge-paris': 'east' },
  'pacific-race-1864': { 'edge-new-york': 'east' },
  'south-1865': { 'edge-philadelphia': 'north', 'edge-new-york': 'northeast', 'edge-chicago': 'north', 'edge-monterrey': 'south' },
  'indiana-1840': { 'edge-new-york': 'east', 'edge-baltimore': 'east', 'edge-st-louis': 'west', 'edge-nashville': 'south' },
  'gateway-1847': { 'east-erie': 'east', 'east-central': 'east', 'east-pennsylvania': 'east', 'east-baltimore': 'east', 'edge-nashville': 'south', 'edge-kansas-city': 'west', 'edge-omaha': 'west' },
  // Japan's, Busan and Dalian, come with the ferries of a later part.
  'japan-1881': {},
  'germany-1844': { amsterdam: 'west', antwerp: 'west', paris: 'west', basel: 'south', prague: 'south', vienna: 'south', warsaw: 'east' },
};

// The sandbox's own maps have no edge towns.
describe.each(RAIL_SCENARIOS.filter((s) => !s.sandboxOnly).map((s) => s.id))('the edge towns of %s', (id) => {
  const s = getRailScenario(id);
  // London's stops are drawn in their own frame (railwayLondon.test.ts).
  const edges = s.cities.filter((c) => c.edge && !c.inset);
  const ids = new Set(s.cities.map((c) => c.id));

  it('has edge towns, each off the map on its side and joined to it by a line', () => {
    if (id !== 'japan-1881') expect(edges.length).toBeGreaterThan(0);
    expect(ids.size).toBe(s.cities.length);
    const sides = Object.fromEntries(edges.map((c) => [c.id, edgeSide(s.cities, c)]));
    expect(sides).toEqual(SIDES[id]);
    // Gateway's trunk-line ends come over the edge as its roads' track, or its revivals'. Germany's come on its calendar of openings.
    const revived = new Set([
      ...(id === 'gateway-1847' ? GATEWAY_HISTORY.revivals.flatMap((r) => (r.track ?? []).flatMap((t) => [t.from, t.to])) : []),
      ...(id === 'germany-1844' ? GERMAN_OPENINGS.flatMap((o) => [o[1], o[2]]) : []),
      ...s.railroads.flatMap((r) => r.segments.flatMap((seg) => [seg.from, seg.to])),
    ]);
    for (const c of edges) expect(revived.has(c.id) || (s.edgeLines ?? []).some((l) => l.edge === c.id), c.id).toBe(true);
  });

  it('brings every line in at a town on the map, on a road of the map, within the scenario\'s years', () => {
    for (const l of s.edgeLines ?? []) {
      expect(s.cities.find((c) => c.id === l.edge)?.edge, l.edge).toBe(true);
      expect(onMapCities(s.cities).some((c) => c.id === l.gate), l.gate).toBe(true);
      if (l.road) expect(s.railroads.some((r) => r.id === l.road), l.road).toBe(true);
      else expect(l.by, lineKey(l)).toBeTruthy();
      if (l.opens) {
        expect(l.opens[0]).toBeGreaterThanOrEqual(s.startYear);
        expect(l.opens[0]).toBeLessThanOrEqual(s.endYear);
        expect(l.news, lineKey(l)).toBeTruthy();
      }
      expect(l.miles).toBeGreaterThan(0);
    }
  });

  it('lets no one build to an edge town, and says which way it lies', () => {
    const g = newRailGame(id, 5);
    const w = worldOf(g);
    const rr = w.scenario.railroads.find((r) => r.segments.length)!;
    for (const c of edges) {
      const gate = (s.edgeLines ?? []).find((l) => l.edge === c.id)?.gate ?? onMapCities(s.cities).find((t) => rr.segments.some((seg) => seg.from === t.id || seg.to === t.id))!.id;
      expect(surveyProblem(w.network, rr, [], gate, c.id)).toContain(`off the map to the ${SIDES[id]![c.id]}`);
    }
  });

  it('carries freight to the edge towns over the open lines, and no company is at a town by a line nobody owns', () => {
    const w = worldOf(newRailGame(id, 5));
    for (const l of (s.edgeLines ?? []).filter((x) => !x.opens)) {
      expect(findRoute(w.network, l.gate, l.edge)?.miles, lineKey(l)).toBe(l.miles);
      expect(railroadsAt(w.network, l.edge).some((r) => r.id.startsWith(BEYOND))).toBe(false);
    }
    for (const l of (s.edgeLines ?? []).filter((x) => x.opens)) {
      const r = findRoute(w.network, l.gate, l.edge);
      expect(r === null || r.legs.every((leg) => !leg.railroad.startsWith(BEYOND) || !leg.railroad.endsWith(lineKey(l))), lineKey(l)).toBe(true);
    }
  });
});

describe('lines beyond the map that open on their dates', () => {
  it('opens a line nobody on the map owns, with the news, and freight goes over it', () => {
    const g = newRailGame('ny-central-1853', 7);
    const line = getRailScenario(g.scenarioId).edgeLines!.find((l) => l.gate === 'niagara-falls')!;
    expect(findRoute(worldOf(g).network, 'niagara-falls', 'edge-chicago')).toBeNull();
    g.year = 1854; g.month = 1;
    const news: Parameters<typeof edgeMonth>[2] = [];
    edgeMonth(g, getRailScenario(g.scenarioId), news);
    expect(g.beyond).toContain(lineKey(line));
    expect(news.some((n) => n.text.includes('Great Western'))).toBe(true);
    expect(findRoute(worldOf(g).network, 'niagara-falls', 'edge-chicago')?.miles).toBe(510);
    // Once only.
    edgeMonth(g, getRailScenario(g.scenarioId), news);
    expect(g.beyond!.filter((k) => k === lineKey(line)).length).toBe(1);
  });

  it('gives a road its own line beyond the map as track when it opens', () => {
    const g = newRailGame('trunk-lines-1865', 7);
    const cnw = () => worldOf(g).network.railroads.get('chicago-north-western')!;
    expect(cnw().segments.some((seg) => seg.to === 'edge-omaha')).toBe(false);
    g.year = 1867; g.month = 1;
    edgeMonth(g, getRailScenario(g.scenarioId), []);
    expect(cnw().segments.find((seg) => seg.to === 'edge-omaha')?.miles).toBe(490);
    expect(railroadsAt(worldOf(g).network, 'edge-omaha').map((r) => r.id)).toEqual(['chicago-north-western']);
  });
});

describe('a month with edge towns', () => {
  it('pays the roads that hand freight to the lines beyond the map, and keeps the edge towns out of town picks', () => {
    let g = newRailGame('trunk-lines-1865', 11);
    g = endTurn(g);
    const handed = Object.values(g.companies).some((c) => Object.keys(c.through ?? {}).some((k) => k.startsWith(BEYOND)));
    expect(handed).toBe(true);
    expect(g.personal?.home && worldOf(g).network.cities.get(g.personal.home)?.edge).toBeFalsy();
  }, 120_000);
});
