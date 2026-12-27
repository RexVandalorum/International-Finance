import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEC, spurJunction, surveySpur } from './building';
import { worldOf } from './railGame';
import type { Railroad } from './types';

const GATEWAY = 'gateway-1847';

describe('a spur leaving a line near a great city', () => {
  it('pays no terminal into the city it does not enter, and names no made-up place', () => {
    const { network } = worldOf({ scenarioId: GATEWAY });
    expect(network.cities.get('chicago')?.terminal).toBeGreaterThan(0);
    // A road running south out of Chicago, as when the crash was found (a spur to Kankakee).
    const rr = { id: 'test-road', segments: [{ from: 'chicago', to: 'lafayette', miles: 120 }] } as unknown as Railroad;
    const target = ['kankakee', ...network.cities.keys()].find((id) => {
      const j = spurJunction(network, rr, id);
      return j?.from === 'chicago' && Math.min(...j.junction.along) >= 4 && j.miles < 40;
    })!;
    expect(target).toBeDefined();
    const s = surveySpur(network, rr, target, { ...DEFAULT_SPEC, stops: 'direct' }, 1850)!;
    expect(s).toBeTruthy();
    expect(s.terminal).toBeUndefined();
    expect(s.parts?.terminal).toBeUndefined();
  });
});
