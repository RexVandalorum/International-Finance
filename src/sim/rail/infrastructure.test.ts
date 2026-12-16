import { describe, expect, it } from 'vitest';
import { PLAYER } from './control';
import { groupTotals, infrastructureOf } from './infrastructure';
import { newRailGame, worldOf } from './railGame';
import { operateMonth } from './operations';
import { trunkLines1865 } from './scenarios/trunkLines1865';
import { capacityFactor, typicalCapacity, typicalPlant } from './technology';
import { WORKS, workUpkeep, worksUpkeep } from './works';

describe('what a typical road carries', () => {
  it('is the 1865 standard in 1865, and grows as engines and steel improve', () => {
    expect(typicalCapacity(1865, 1867)).toBeCloseTo(1, 1);
    expect(typicalCapacity(1885, 1867)).toBeGreaterThan(typicalCapacity(1870, 1867));
    expect(typicalCapacity(1845, 1867)).toBeLessThan(1);
  });

  it('lays steel only as it spreads, and never where no mill rolls it', () => {
    expect(typicalPlant(1866, 1867).rails).toBe(2.5);
    expect(typicalPlant(1900, 1867).rails).toBe(4.5);
    expect(typicalPlant(1900, null).rails).toBe(2.5);
    expect(capacityFactor(typicalPlant(1880, 1867).tech, typicalPlant(1880, 1867).rails)).toBe(typicalCapacity(1880, 1867));
  });
});

describe('a road\'s infrastructure', () => {
  const game = () => {
    const g = newRailGame(trunkLines1865.id, 10);
    g.companies.erie!.controller = PLAYER;
    g.facilities = [
      { railroad: 'erie', city: 'buffalo', kind: 'yard' },
      { railroad: 'erie', city: 'elmira', kind: 'housing' },
      { railroad: 'erie', city: 'new-york', kind: 'station' },
    ];
    return g;
  };

  it('lists the works built, kind by kind, with where each stands, its upkeep and what it brings', () => {
    const g = game();
    const groups = infrastructureOf(g, worldOf(g).network, 'erie');
    const yard = groups.find((x) => x.id === 'work-yard')!;
    expect(yard.label).toBe(WORKS.yard.label);
    expect(yard.pieces).toHaveLength(1);
    expect(yard.pieces[0]!.city).toBe('buffalo');
    expect(yard.pieces[0]!.upkeep).toBeGreaterThan(0);
    expect(groups.find((x) => x.id === 'work-station')!.pieces[0]!.where).toBe('New York');
    // The line's own yards and wharves come with it, kept up with the track.
    const yards = groups.find((x) => x.id === 'yards')!;
    expect(yards.pieces.length).toBeGreaterThan(0);
    expect(groupTotals(yards).upkeep).toBeNull();
  });

  it('costs more to keep up in a big city', () => {
    const g = game();
    expect(workUpkeep(g, 'station', 200_000)).toBeGreaterThan(workUpkeep(g, 'station', 5_000));
  });

  it('charges the works\' upkeep to the road each month', () => {
    const g = game();
    const { network } = worldOf(g);
    const monthly = worksUpkeep(g, network, 'erie');
    expect(monthly).toBeGreaterThan(0);
    const base = { network, flows: [], rates: {}, year: 1865, month: 6, years: 0, economy: 1, noise: { grain: 1, livestock: 1, coal: 1, merchandise: 1, passengers: 1 }, costLevel: 1 };
    const without = operateMonth(base).results['erie']!.upkeep;
    const withWorks = operateMonth({ ...base, worksUpkeep: { erie: monthly } }).results['erie']!.upkeep;
    expect(withWorks - without).toBeCloseTo(monthly, 0);
  });
});
