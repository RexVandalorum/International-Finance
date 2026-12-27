import { describe, expect, it, vi } from 'vitest';
import { cityTrade, regionPrices } from './mapLayers';
import { newRailGame } from '../../sim/rail/railGame';
import type { Flow } from '../../sim/rail/traffic';
import { PLAIN } from '../../testPlainMap';

vi.mock('../../sim/rail/scenarios/marketRegions', async (real) => (await import('../../testPlainMap')).withoutMarkets(await real()));

const flow = (from: string, to: string, freight: Flow['freight'], volume: number): Flow => ({ from, to, freight, volume, water: false, routes: [] });

describe('map trade layers', () => {
  const flows = [flow('a', 'b', 'grain', 10), flow('a', 'c', 'coal', 5), flow('c', 'b', 'merchandise', 2), flow('a', 'b', 'passengers', 100)];
  it('sums what each city sends out, without passengers', () => {
    expect(cityTrade(flows, 'production')).toEqual({ a: 15, c: 2 });
  });
  it('sums what each city takes in', () => {
    expect(cityTrade(flows, 'demand')).toEqual({ b: 12, c: 5 });
  });
  it('can keep to one freight', () => {
    expect(cityTrade(flows, 'demand', undefined, 'coal')).toEqual({ c: 5 });
  });
});

describe('the price layer', () => {
  it('tags each trade center, from the cheapest to the most costly', () => {
    const tags = regionPrices(newRailGame('trunk-lines-1865', 7), 'grain', (id) => id);
    const tones = Object.values(tags).map((t) => t.tone);
    expect(Object.keys(tags)).toHaveLength(12);
    expect(Math.min(...tones)).toBe(-1);
    expect(Math.max(...tones)).toBe(1);
    expect(tags.boston!.tone).toBeGreaterThan(tags.chicago!.tone);
  });
  it('has none on a map without regional markets', () => {
    expect(regionPrices(newRailGame(PLAIN, 7), 'grain', (id) => id)).toEqual({});
  });
});
