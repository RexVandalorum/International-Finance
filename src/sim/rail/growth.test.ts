import { describe, expect, it } from 'vitest';
import { newRailGame, worldOf, type RailGameState } from './railGame';
import { growCities, growthParts, populationNow, trafficGrowth } from './growth';
import { growthFactor } from './operations';

/** Runs the cities' growth alone, month by month, without the rest of the game. */
function grow(s: RailGameState, years: number): void {
  for (let m = 0; m < years * 12; m++) {
    s.month = (s.month % 12) + 1;
    if (s.month === 1) s.year++;
    growCities(s, []);
  }
}

const pop = (s: RailGameState, id: string) => populationNow(s, worldOf(s).network.cities.get(id)!);

describe('city growth', () => {
  it('keeps the American cities near their 1880 census in a historic game', () => {
    const s = newRailGame('trunk-lines-1865', 7);
    grow(s, 15);
    // Census 1880: New York with Brooklyn and Jersey City 1.89 million, Chicago 503,000, Boston 363,000.
    expect(pop(s, 'new-york')).toBeGreaterThan(1_550_000);
    expect(pop(s, 'new-york')).toBeLessThan(2_000_000);
    expect(pop(s, 'chicago')).toBeGreaterThan(330_000);
    expect(pop(s, 'boston')).toBeGreaterThan(280_000);
    // The West outgrows the East.
    expect(pop(s, 'chicago') / 112_000).toBeGreaterThan(pop(s, 'philadelphia') / 565_000);
  });

  it('brings the famine Irish to Liverpool and leaves Bath standing', () => {
    const s = newRailGame('railway-mania-1844', 7);
    grow(s, 3);
    const famine = growthParts(s, 'liverpool');
    expect(famine.immigrants).toBeGreaterThan(growthParts(s, 'manchester').immigrants);
    grow(s, 7);
    expect(pop(s, 'liverpool') / 286_000).toBeGreaterThan(1.2);
    expect(pop(s, 'bath') / 53_000).toBeLessThan(1.05);
  });

  it('draws people to a place with more railroads than it had, and starves one with none', () => {
    const s = newRailGame('trunk-lines-1865', 7);
    const base = growthParts(s, 'cleveland');
    s.cityGrowth!.lines0.cleveland = Math.max(0, (s.cityGrowth!.lines0.cleveland ?? 1) - 2);
    expect(growthParts(s, 'cleveland').total).toBeGreaterThan(base.total);
    const town = growthParts(s, 'scranton', 0);
    expect(town.railroads).toBeLessThan(0);
  });

  it('gives each city fortunes of its own in a random sandbox, the same for the same seed', () => {
    const a = newRailGame('trunk-lines-1865', 7, { sandbox: { growth: 'random' } });
    const b = newRailGame('trunk-lines-1865', 7, { sandbox: { growth: 'random' } });
    const h = newRailGame('trunk-lines-1865', 7);
    expect(a.sandbox?.growth).toBe('random');
    for (const s of [a, b, h]) grow(s, 10);
    expect(pop(a, 'cincinnati')).toBe(pop(b, 'cincinnati'));
    const ids = ['cleveland', 'cincinnati', 'detroit', 'buffalo', 'milwaukee'];
    expect(ids.some((id) => Math.abs(pop(a, id) / pop(h, id) - 1) > 0.1)).toBe(true);
  });

  it('grows the network\'s traffic about as the old even rates did, so returns stay where they were', () => {
    for (const opts of [undefined, { sandbox: { growth: 'random' as const } }]) {
      const s = newRailGame('trunk-lines-1865', 7, opts);
      const { flows, network } = worldOf(s);
      grow(s, 15);
      const g = trafficGrowth(s)!;
      let now = 0;
      let before = 0;
      for (const f of flows) {
        now += f.volume * Math.sqrt(g[f.from]! * g[f.to]!);
        before += f.volume * Math.sqrt(growthFactor(network.cities.get(f.from)!.west, 15) * growthFactor(network.cities.get(f.to)!.west, 15));
      }
      expect(now / before).toBeGreaterThan(0.93);
      expect(now / before).toBeLessThan(1.07);
    }
  });

  it('carries on from where an old save\'s traffic stood', () => {
    const s = newRailGame('trunk-lines-1865', 7);
    s.year += 5;
    delete s.cityGrowth;
    growCities(s, []);
    const chicago = worldOf(s).network.cities.get('chicago')!;
    expect(trafficGrowth(s)!.chicago).toBeCloseTo(growthFactor(chicago.west, 5), 1);
  });

  it('reports the year\'s immigrants in the Gazette each January', () => {
    const s = newRailGame('trunk-lines-1865', 7);
    const news: { text: string }[] = [];
    s.month = 1;
    s.year++;
    growCities(s, news as never);
    expect(news[0]!.text).toMatch(/immigrants landed last year/);
  });
});
