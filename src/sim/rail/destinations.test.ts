import { describe, expect, it } from 'vitest';
import { CENSUS } from './growthData';
import { indiana1840 } from './scenarios/indiana1840';
import { nyCentral1853 } from './scenarios/nyCentral1853';
import { railwayMania1844 } from './scenarios/railwayMania1844';

describe('places to build to', () => {
  it('gives the Mania, the Central and Indiana their towns to build to', () => {
    // Each with its edge towns off the map: three for the Mania and the Central, four for Indiana.
    expect(railwayMania1844.cities.length).toBe(149);
    // Nineteen of its villages grew into towns in December 2026.
    expect(nyCentral1853.cities.length).toBe(146);
    // Most of the Central's added towns lie beyond New York.
    expect(nyCentral1853.cities.filter((c) => c.state !== 'New York').length).toBeGreaterThan(70);
    // Indiana's neighbours have about seven tenths of its towns to the square mile.
    expect(indiana1840.cities.length).toBe(347);
    const indiana = indiana1840.cities.filter((c) => c.state === 'Indiana').length;
    expect(indiana1840.cities.length - indiana).toBeGreaterThan(200);
  });

  it('gives every town a unique id, a census and a place inside the map', () => {
    for (const s of [railwayMania1844, nyCentral1853, indiana1840]) {
      const ids = s.cities.map((c) => c.id);
      expect(new Set(ids).size, s.id).toBe(ids.length);
      for (const c of s.cities) {
        expect(CENSUS[s.id]![c.id], `${s.id} ${c.id}`).toHaveLength(4);
        // Edge towns stand at the border, toward the real place off the map.
        if (s.bounds && !c.edge) {
          expect(c.lon, c.id).toBeGreaterThan(s.bounds.west);
          expect(c.lon, c.id).toBeLessThan(s.bounds.east);
          expect(c.lat, c.id).toBeGreaterThan(s.bounds.south);
          expect(c.lat, c.id).toBeLessThan(s.bounds.north);
        }
      }
    }
  });
});
