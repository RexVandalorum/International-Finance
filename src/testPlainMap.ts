import type * as Regions from './sim/rail/scenarios/marketRegions';

/** The map the tests below play without regional markets. */
export const PLAIN = 'world-india';

/**
 * Every map has regional markets now. The rules still allow for one without
 * them, and these tests take India's away to see that such a map plays as it
 * always did. For `vi.mock`.
 */
export const withoutMarkets = (real: typeof Regions): typeof Regions => ({
  ...real,
  marketMapOf: (id) => (id === PLAIN ? undefined : real.marketMapOf(id)),
  withIron: (scenario) => (scenario.id === PLAIN ? scenario : real.withIron(scenario)),
});
