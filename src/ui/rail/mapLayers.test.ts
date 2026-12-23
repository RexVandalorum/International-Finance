import { describe, expect, it } from 'vitest';
import { cityTrade } from './mapLayers';
import type { Flow } from '../../sim/rail/traffic';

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
