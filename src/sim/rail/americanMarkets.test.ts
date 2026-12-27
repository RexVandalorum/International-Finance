import { describe, expect, it } from 'vitest';
import { getRailScenario, newRailGame, railStep, worldOf, type RailGameState } from './railGame';
import { creditOf } from './credit';
import { GOODS, offMap, ordinaryPrice, PRICE_CEILING, PRICE_FLOOR, readyMarkets, regionalFactor, regionOf } from './regionMarkets';
import { marketMapOf, withIron } from './scenarios/marketRegions';
import { instrumentsOf } from './exchange';
import { iceNews } from './winter';
import { shockNews } from './marketShocks';
import { improvementsFor, isOut } from './worksPlant';
import { validateGame } from './saveGame';

const TRUNK = 'trunk-lines-1865';
const NEW = ['ny-central-1853', 'indiana-1840', 'gateway-1847', 'pacific-race-1864', 'south-1865'];

const play = (id: string, months: number): RailGameState => {
  let g = newRailGame(id, 7);
  for (let m = 0; m < months && !g.finished; m++) g = railStep(g, { type: 'endTurn' });
  return g;
};

describe('regional markets on the American maps', () => {
  it('names only towns, roads and commodities the map has', () => {
    for (const id of [TRUNK, ...NEW]) {
      const map = marketMapOf(id)!;
      const s = getRailScenario(id);
      const towns = new Set(s.cities.map((c) => c.id));
      const centers = map.centers.map((c) => c.id);
      const named = [
        ...centers, ...map.centers.flatMap((c) => (c.rail ? [c.rail] : [])), ...Object.keys(map.iron), ...Object.keys(map.pits ?? {}),
        ...map.fields.flatMap((f) => f.towns), ...map.rivers.flatMap((r) => r.towns),
      ];
      expect(named.filter((t) => !towns.has(t)), id).toEqual([]);
      const joined = [...(map.waters ?? []).flatMap((w) => w.centers), ...(map.coast ?? []), ...Object.keys(map.exports?.ports ?? {}), ...Object.values(map.exchange).map((x) => x.at)];
      expect(joined.filter((c) => !centers.includes(c)), id).toEqual([]);
      expect(Object.keys(map.backed ?? {}).filter((r) => !s.railroads.some((x) => x.id === r)), id).toEqual([]);
      expect(Object.keys(map.exchange).filter((c) => !instrumentsOf({ scenarioId: id }).some((x) => x.id === c)), id).toEqual([]);
      if (map.exports) expect(Object.values(map.exports.ports).reduce((a, b) => a + b, 0), id).toBeCloseTo(1, 5);
      expect(map.opens, id).toBe(s.startYear);
      // Every center has a region of its own.
      const g = newRailGame(id, 1);
      for (const c of centers) expect(regionOf(g, c), `${id} ${c}`).toBe(c);
    }
  });

  it('opens with prices that have room to move', () => {
    for (const id of NEW) {
      const g = newRailGame(id, 3);
      for (const good of GOODS) {
        const ref = ordinaryPrice(g, good);
        const fair = Object.values(g.regionMarkets!.goods[good].rows).map((r) => r.fair);
        for (const f of fair) {
          expect(f, `${id} ${good}`).toBeGreaterThan(PRICE_FLOOR * 1.1);
          expect(f, `${id} ${good}`).toBeLessThan(PRICE_CEILING * 0.99);
        }
        expect(ref).toBeGreaterThan(0);
      }
    }
  });

  it('keeps every book to the ton, and saves', () => {
    for (const id of NEW) {
      let g = newRailGame(id, 7);
      for (let m = 0; m < 30 && !g.finished; m++) {
        g = railStep(g, { type: 'endTurn' });
        for (const good of GOODS) for (const [r, x] of Object.entries(g.regionMarkets!.goods[good].rows)) {
          const left = x.opening + x.made + x.inward + x.landed - x.used - x.outward - x.exported;
          expect(Math.abs(left - x.stock), `${id} ${good} ${r} ${g.year}-${g.month}`).toBeLessThan(0.02);
          expect(x.used, `${id} ${good} ${r} ${g.year}-${g.month}`).toBeGreaterThanOrEqual(-0.001);
        }
      }
      expect(() => validateGame(structuredClone(g)), id).not.toThrow();
    }
  }, 120_000);

  it('sends iron as a freight of its own, and takes it off the merchandise', () => {
    for (const id of NEW) {
      const made = getRailScenario(id).cities.filter((c) => c.ships?.iron);
      expect(made.length, id).toBeGreaterThan(2);
    }
    const trunk = getRailScenario(TRUNK);
    expect(withIron(trunk)).toBe(trunk);
    const plain = { id: 'ny-central-1853', cities: [{ id: 'troy', name: 'Troy', state: 'New York', lat: 0, lon: 0, population: 1, ships: { merchandise: 60 } }, { id: 'utica', name: 'Utica', state: 'New York', lat: 0, lon: 0, population: 1, ships: { merchandise: 20 } }] };
    const [troy, utica] = withIron(plain).cities as { ships: Record<string, number> }[];
    expect(troy!.ships.iron).toBe(7);
    expect(troy!.ships.merchandise).toBeLessThan(60);
    expect(utica).toBe(plain.cities[1]);
  });

  it('has the government behind the Pacific roads, and nobody behind the rest', () => {
    const g = newRailGame('pacific-race-1864', 7);
    expect(creditOf(g, 'union-pacific')!.backed).toBeLessThan(0.08);
    expect(creditOf(g, 'northern-pacific')!.backed).toBeLessThan(0.09);
    expect(creditOf(g, 'cbq')!.backed).toBeUndefined();
    expect(creditOf(newRailGame(TRUNK, 7), 'erie')!.backed).toBeUndefined();
    // They lay track across the plains, as they did.
    const later = play('pacific-race-1864', 48);
    const miles = worldOf(later).network.railroads.get('union-pacific')!.segments.reduce((a, s) => a + s.miles, 0);
    expect(miles).toBeGreaterThan(300);
  }, 60_000);

  it('joins the California rivers to one another and not to the Mississippi', () => {
    const { cities } = worldOf(newRailGame('pacific-race-1864', 1)).network;
    expect(cities.get('sacramento')!.waterway).toBe(cities.get('stockton')!.waterway);
    expect(cities.get('sacramento')!.waterway).not.toBe(cities.get('davenport')!.waterway);
    expect(cities.get('portland')!.waterway).not.toBe(cities.get('sacramento')!.waterway);
  });

  it('dates the plant to the map', () => {
    const had = (id: string, year: number) => improvementsFor('farm', id).filter((i) => isOut(i, year, 12)).map((i) => i.id);
    expect(had('gateway-1847', 1847)).toEqual(['reaper']);
    expect(improvementsFor('farm', TRUNK).map((i) => i.id)).not.toContain('reaper');
    expect(had('south-1865', 1894)).toContain('twine');
    expect(had(TRUNK, 1880)).not.toContain('twine');
  });

  it('speaks of the waters and the ways the map has', () => {
    const base = { seed: 1, year: 1870, month: 12 };
    const say = (scenarioId: string) => [11, 12].map((month) => iceNews({ ...base, scenarioId, month })).find((t) => t) ?? '';
    expect(say('pacific-race-1864')).toContain('Missouri');
    expect(say('pacific-race-1864')).not.toContain('Hudson');
    expect(offMap({ scenarioId: TRUNK }, 'grain', 'new-york').from).toBe('Landed from abroad');
    expect(offMap({ scenarioId: 'gateway-1847' }, 'iron', 'buffalo').from).toBe('Brought from off the map');
    expect(offMap({ scenarioId: 'gateway-1847' }, 'grain', 'st-louis').toTip).toBe('Down the river to the South');
    expect(offMap({ scenarioId: 'ny-central-1853' }, 'grain', 'new-york').toTip).toBe('Abroad from the seaports');
    // Denver was under water in May 1864, and no railroad was there to be stopped.
    const flood = shockNews({ ...newRailGame('pacific-race-1864', 1), month: 5 }).map((n) => n.text).join(' ');
    expect(flood).toContain('South Platte River is over its banks around Denver');
    expect(flood).not.toContain('Track is under water around Denver');
  });

  it('price wheat on an exchange by its market alone where its crop is not counted apart', () => {
    const g = newRailGame('ny-central-1853', 7);
    readyMarkets(g);
    const at = regionalFactor(g, 'ny53-wheat')!;
    const link = marketMapOf('ny-central-1853')!.exchange['ny53-wheat']!;
    const row = g.regionMarkets!.goods.grain.rows[link.at]!;
    row.price *= 0.8;
    // Nothing of the harvest is counted twice for a commodity with no crop of its own.
    expect(regionalFactor(g, 'ny53-wheat')! / at).toBeCloseTo(0.8 ** 0.6, 2);
    expect(at).toBeCloseTo((row.price / 0.8 / ordinaryPrice(g, 'grain') / g.regionMarkets!.goods.grain.norm![link.at]![g.regionMarkets!.month - 1]!) ** 0.6, 2);
  });
});
