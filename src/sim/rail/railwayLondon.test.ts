import { describe, expect, it, vi } from 'vitest';
import { breathe } from './testYield';
import { surveyProblem, surveyRoute, spurProblem, DEFAULT_SPEC } from './building';
import { PLAYER } from './control';
import { calendarNow, monthAt } from './datedHistory';
import { holdersAt, londonPlaces, ringShut, termini, terminiAt, terminusCost, terminusGain, terminusProblem, TERMINUS_MONTHS, undergroundRoads } from './london';
import { absorb } from './merger';
import { railroadsAt } from './network';
import { newRailGame, railStep, routeProblem, worldOf, type RailGameState } from './railGame';
import { makeSave, readSave } from './saveGame';
import { BRITISH_FOUNDINGS, BRITISH_OPENINGS } from './scenarios/britishCalendar';
import { LONDON_FRAME, LONDON_STOPS, LONDON_TERMINI } from './scenarios/londonStops';
import { buildFlows } from './traffic';
import { inLondon, LONDON_FARE, londonProspect, londonTraffic } from './underground';

// Each jump opens years of lines in one month.
vi.setConfig({ testTimeout: 120_000 });

const ID = 'railway-interest-1848';
const month = (g: RailGameState) => railStep(g, { type: 'endTurn' });
const jumps = new Map<string, RailGameState>();
const at = async (year: number, mon: number): Promise<RailGameState> => {
  await breathe();
  const k = `${year}-${mon}`;
  if (!jumps.has(k)) {
    const g = newRailGame(ID, 5, { name: 'John Smith' });
    if (year > 1848) {
      g.year = mon === 1 ? year - 1 : year;
      g.month = mon === 1 ? 12 : mon - 1;
      jumps.set(k, month(g));
    } else jumps.set(k, g);
  }
  return structuredClone(jumps.get(k)!);
};
const chair = (g: RailGameState, id: string) => {
  const c = g.companies[id]!;
  c.controller = PLAYER;
  c.treasury = Math.max(c.treasury, 6_000_000);
  g.holdings[id] = Math.round(c.shares * 0.6);
};
const plain = (text: string) => expect(text, text).not.toMatch(/[;:—–]/);

describe('London in the Railway Interest', () => {
  it('has its stops inside the frame, and history that names real roads and stops', async () => {
    const { network } = worldOf(await at(1848, 1));
    for (const s of LONDON_STOPS) {
      const c = network.cities.get(s.id)!;
      expect(c.edge && !!c.inset, s.id).toBe(true);
      expect(c.lon).toBeGreaterThan(LONDON_FRAME.west);
      expect(c.lon).toBeLessThan(LONDON_FRAME.east);
      expect(c.lat).toBeGreaterThan(LONDON_FRAME.south);
      expect(c.lat).toBeLessThan(LONDON_FRAME.north);
      plain(s.note);
    }
    const known = new Set([...network.railroads.keys(), ...BRITISH_FOUNDINGS.map((f) => f.id)]);
    for (const t of LONDON_TERMINI) {
      expect(known.has(t.road), t.road).toBe(true);
      expect(LONDON_STOPS.find((s) => s.id === t.stop)?.sites, t.stop).toBeGreaterThan(0);
      if (t.text) plain(t.text);
    }
    expect(BRITISH_OPENINGS.filter((o) => inLondon({ from: o[1], to: o[2] })).length).toBeGreaterThan(10);
  });

  it('sends no country traffic to its stops', async () => {
    const { network } = worldOf(await at(1885, 6));
    expect(network.railroads.get('metropolitan')!.segments.length).toBeGreaterThan(4);
    expect(buildFlows(network).some((f) => f.from.startsWith('lon-') || f.to.startsWith('lon-'))).toBe(false);
  });

  it('starts with the companies at the edge of the town, and opens the great stations on their dates', async () => {
    let g = await at(1848, 1);
    expect(termini(g).map((t) => t.name).sort()).toEqual(['Bishopsgate', 'Euston', 'London Bridge', 'Paddington']);
    g = await at(1862, 12);
    expect(termini(g).filter((t) => t.name === 'Victoria').map((t) => t.road).sort()).toEqual(['london-brighton', 'london-chatham']);
    g = await at(1885, 6);
    const names = termini(g).map((t) => t.name);
    for (const n of ['Charing Cross', 'Cannon Street', 'St. Pancras', 'Liverpool Street', 'Broad Street']) expect(names).toContain(n);
    expect(names).not.toContain('Bishopsgate');
  });

  it('gives with one hand what it takes with the other', async () => {
    const g = await at(1866, 6);
    const places = londonPlaces(g, worldOf(g).network);
    expect(places.length).toBeGreaterThan(7);
    const mean = places.reduce((n, p) => n + p.passengers, 0) / places.length;
    expect(mean).toBeGreaterThan(0.98);
    expect(mean).toBeLessThan(1.02);
    const of = (id: string) => places.find((p) => p.road === id)!;
    expect(of('south-eastern').passengers).toBeGreaterThan(of('great-western').passengers);
  });

  it('builds a terminus for a road of yours, and stops you where it should', async () => {
    let g = await at(1856, 3);
    chair(g, 'great-western');
    expect(terminusProblem(g, 'midland', 'lon-victoria')).toBeTruthy();
    expect(terminusProblem(g, 'great-western', 'lon-paddington')).toContain('already');
    expect(ringShut(g, 'lon-charing-cross')).toBe(true);
    expect(terminusProblem(g, 'great-western', 'lon-charing-cross')).toContain('Parliament');
    expect(terminusProblem(g, 'great-western', 'lon-euston')).toBe('The ground is taken.');
    expect(terminusProblem(g, 'great-western', 'lon-victoria')).toBeNull();
    // A company from the south has a river to cross, and one from the north the same river the other way.
    expect(terminusCost(g, 'lon-victoria', 'south-eastern')).toBeGreaterThan(terminusCost(g, 'lon-victoria', 'great-western'));
    const gain = terminusGain(g, 'great-western', 'lon-victoria');
    expect(gain).toBeGreaterThan(0);
    const cost = terminusCost(g, 'lon-victoria', 'great-western');
    g = railStep(g, { type: 'terminus', railroad: 'great-western', stop: 'lon-victoria' });
    expect(holdersAt(g, 'lon-victoria')).toEqual(['great-western']);
    expect(terminusProblem(g, 'great-western', 'lon-waterloo')).toContain('building');
    expect(readSave(JSON.parse(JSON.stringify(makeSave(g))))).toEqual(g);
    const was = g.interest!.london!.works![0]!;
    expect(was.cost).toBe(cost);
    g.interest!.london!.works![0]!.spent = Math.round(cost * 0.95);
    g.interest!.london!.works![0]!.due = calendarNow(g) + 2;
    for (let i = 0; i < 4 && g.interest!.london!.works!.length; i++) { g.companies['great-western']!.treasury = 6_000_000; g = month(g); }
    expect(termini(g).some((t) => t.road === 'great-western' && t.stop === 'lon-victoria')).toBe(true);
    for (const n of g.news) plain(n.text);
  });

  it('leaves a joined company the stations of both', async () => {
    const g = await at(1862, 12);
    absorb(g, 'south-eastern', 'london-chatham', 'shares', g.news);
    expect(termini(g).some((t) => t.road === 'south-eastern' && t.name === 'Victoria')).toBe(true);
    expect(terminiAt(g)['lon-victoria']).toBe(2);
    expect(TERMINUS_MONTHS).toBeGreaterThan(12);
  });

  it('surveys a line from stop to stop, and never from a stop to the country', async () => {
    const g = await at(1856, 3);
    chair(g, 'great-western');
    const { network } = worldOf(g);
    const rr = network.railroads.get('great-western')!;
    expect(surveyProblem(network, rr, [], 'reading', 'lon-paddington')).toContain('stop in London');
    expect(spurProblem(network, rr, [], 'lon-euston')).toContain('one stop to the next');
    const route = ['lon-paddington', 'lon-baker-street', 'lon-euston', 'lon-kings-cross', 'lon-farringdon'];
    expect(routeProblem(g, 'great-western', route)).toBeNull();
    // A road with no way into London has none under it.
    expect(surveyProblem(network, network.railroads.get('lancashire-yorkshire')!, [], route[0]!, route[1]!)).toBeTruthy();
    const s = surveyRoute(network, route, DEFAULT_SPEC, 1856, 1)!;
    expect(s.total.miles).toBeGreaterThanOrEqual(3);
    expect(s.total.miles).toBeLessThanOrEqual(5);
    // It cost £1.3 million.
    expect(s.total.cost).toBeGreaterThan(1_000_000);
    expect(s.total.cost).toBeLessThan(1_700_000);
    expect(s.total.months).toBeGreaterThan(12);
    const p = londonProspect(network, rr, route, 1857);
    expect(p.fares).toBeGreaterThan(60_000);
  });

  it('opens the Metropolitan in January 1863 with about the riders it had, and each new stop brings more', async () => {
    let g = await at(1862, 12);
    g = month(g);
    expect(undergroundRoads(g)).toEqual([]);
    g = month(g);
    const first = undergroundRoads(g)[0]!;
    expect(first.road).toBe('metropolitan');
    // Nine and a half million in the first year.
    expect(first.riders).toBeGreaterThan(8);
    expect(first.riders).toBeLessThan(12);
    g = await at(1866, 6);
    expect(undergroundRoads(g)[0]!.riders).toBeGreaterThan(first.riders * 1.6);
    g = await at(1885, 6);
    const under = undergroundRoads(g);
    expect(under.map((u) => u.road).sort()).toEqual(['district', 'metropolitan']);
    const { network } = worldOf(g);
    const t = londonTraffic(network, g.year, terminiAt(g));
    // Every fare is taken by somebody, once.
    const fares = Object.values(t.fares).flatMap((x) => Object.values(x)).reduce((n, x) => n + x, 0);
    expect(fares).toBeCloseTo(t.trips * 1e6 * LONDON_FARE, 0);
    for (const u of under) expect(u.fares).toBeGreaterThan(0);
    expect(t.trips).toBeGreaterThan(80);
    expect(t.trips).toBeLessThan(260);
    expect(railroadsAt(network, 'lon-farringdon').map((r) => r.id)).toEqual(['metropolitan']);
  });

  it('pays the Metropolitan\'s month from its passengers', async () => {
    let g = await at(1866, 6);
    for (let i = 0; i < 2; i++) g = month(g);
    const r = g.companies.metropolitan!.results.at(-1)!;
    const year = undergroundRoads(g)[0]!.fares;
    expect(r.revenue.local).toBeGreaterThan((year / 12) * 0.6);
    expect(r.revenue.local).toBeLessThan((year / 12) * 1.4);
    expect(r.net).toBeGreaterThan(0);
  });

  it('floats nobody to dig where you have dug', async () => {
    let g = await at(1853, 6);
    chair(g, 'great-western');
    g.built.push({ railroad: 'great-western', from: 'lon-paddington', to: 'lon-baker-street', miles: 1, opened: 1853 });
    while (calendarNow(g) < monthAt(1854, 9)) { g.companies['great-western']!.treasury = 6_000_000; g = month(g); }
    expect(g.companies['great-western']!.controller).toBe(PLAYER);
    expect(g.companies.metropolitan).toBeUndefined();
  });
});
